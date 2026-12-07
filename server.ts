import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '::' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^(fc|fd|fe80)/i.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function decodeXmlAndHtml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : '';
    });
}

function stripTagsToText(html: string): string {
  return decodeXmlAndHtml(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('quota')
  );
}

interface SearchSource {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  publishedAt?: string;
}

interface SearchPayload {
  query: string;
  overview: string;
  results: SearchSource[];
  relatedQueries: string[];
}

// Short TTL cache (90s) so live news & current queries always stay fresh
const CACHE_TTL_MS = 90 * 1000;
const MAX_CACHE_ENTRIES = 80;
const searchServerCache = new Map<string, { expiresAt: number; data: SearchPayload }>();

function getCached<T>(cache: Map<string, { expiresAt: number; data: T }>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached<T>(cache: Map<string, { expiresAt: number; data: T }>, key: string, data: T): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function formatPublishedLabel(rawDate?: string): string | undefined {
  if (!rawDate) return undefined;
  const parsed = Date.parse(rawDate);
  if (Number.isNaN(parsed)) return undefined;
  const diffMs = Date.now() - parsed;
  if (diffMs < 0) {
    return new Date(parsed).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(parsed).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function unwrapFeedUrl(rawHref: string): string {
  const cleaned = decodeXmlAndHtml(rawHref).trim();
  const withProto = cleaned.startsWith('//') ? `https:${cleaned}` : cleaned;
  try {
    const parsed = new URL(withProto);
    // Bing News redirect links carry the real destination in ?url=
    const realUrl = parsed.searchParams.get('url') || parsed.searchParams.get('uddg');
    if (realUrl && isSafePublicHttpUrl(realUrl)) {
      return realUrl;
    }
  } catch {
    // ignore
  }
  return withProto;
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? match[1] : '';
}

function parseRssItems(xml: string, limit = 10): SearchSource[] {
  const items: SearchSource[] = [];
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;

  while ((m = itemRe.exec(xml)) !== null && items.length < limit) {
    const block = m[1];
    const title = stripTagsToText(extractTag(block, 'title'));
    const rawLink = decodeXmlAndHtml(extractTag(block, 'link')).trim();
    const url = unwrapFeedUrl(rawLink);
    const description = stripTagsToText(extractTag(block, 'description'));
    const pubDate = stripTagsToText(extractTag(block, 'pubDate'));
    const sourceTag = stripTagsToText(extractTag(block, 'News:Source') || extractTag(block, 'source'));

    if (!title || !url || !isSafePublicHttpUrl(url)) continue;

    const domain = extractDomain(url);
    items.push({
      title,
      url,
      domain: sourceTag && domain.includes('news.google.com') ? sourceTag : domain,
      snippet: description || title,
      publishedAt: formatPublishedLabel(pubDate),
    });
  }

  return items;
}

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36',
};

async function fetchRssFeed(url: string, timeoutMs = 6000, limit = 10): Promise<SearchSource[]> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { headers: BROWSER_HEADERS, signal: controller.signal });
      if (!res.ok) continue;
      const xml = await res.text();
      const parsed = parseRssItems(xml, limit);
      if (parsed.length > 0) return parsed;
    } catch {
      // retry once
    } finally {
      clearTimeout(timer);
    }
  }
  return [];
}

async function fetchLiveRealTimeWebSearch(
  rawQuery: string,
  tab: string
): Promise<{ results: SearchSource[]; relatedQueries: string[] }> {
  const effectiveQuery =
    tab === 'videos'
      ? `${rawQuery} video youtube`
      : tab === 'shopping'
        ? `${rawQuery} price buy online`
        : rawQuery;

  const isNewsIntent =
    tab === 'news' ||
    /\b(news|today|latest|live|score|weather|update|breaking|price|2025|2026|current|now|match)\b/i.test(
      rawQuery
    );

  // Query fresh real-time Bing Web RSS + Bing News RSS + Google News RSS + Google Suggest in parallel
  const [bingWeb, bingNews, gNews, suggestRes] = await Promise.all([
    tab === 'news'
      ? Promise.resolve<SearchSource[]>([])
      : fetchRssFeed(
          `https://www.bing.com/search?q=${encodeURIComponent(effectiveQuery)}&format=rss`,
          6000,
          10
        ),
    isNewsIntent || tab === 'all'
      ? fetchRssFeed(
          `https://www.bing.com/news/search?q=${encodeURIComponent(rawQuery)}&format=rss`,
          6000,
          tab === 'news' ? 10 : 4
        )
      : Promise.resolve<SearchSource[]>([]),
    isNewsIntent
      ? fetchRssFeed(
          `https://news.google.com/rss/search?q=${encodeURIComponent(rawQuery)}&hl=en-IN&gl=IN&ceid=IN:en`,
          5500,
          tab === 'news' ? 10 : 4
        )
      : Promise.resolve<SearchSource[]>([]),
    fetch(
      `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(rawQuery)}`,
      { headers: BROWSER_HEADERS }
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const merged: SearchSource[] = [];
  const seenUrls = new Set<string>();
  const addItems = (list: SearchSource[]) => {
    for (const item of list) {
      const normUrl = item.url.replace(/\/$/, '').toLowerCase();
      if (seenUrls.has(normUrl)) continue;
      seenUrls.add(normUrl);
      merged.push(item);
    }
  };

  if (tab === 'news') {
    addItems(bingNews);
    addItems(gNews);
  } else if (isNewsIntent) {
    // Prioritize latest live news at top + live web results right below
    addItems(bingNews.slice(0, 3));
    addItems(bingWeb);
    addItems(gNews.slice(0, 3));
    addItems(bingNews.slice(3));
  } else {
    addItems(bingWeb);
    addItems(bingNews.slice(0, 2));
  }

  // Last-resort Wikipedia supplement only if fewer than 3 live results came back
  if (merged.length < 3) {
    try {
      const wikiRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(rawQuery)}&limit=5&namespace=0&format=json`,
        { headers: BROWSER_HEADERS }
      );
      if (wikiRes.ok) {
        const data = (await wikiRes.json()) as [string, string[], string[], string[]];
        const titles = Array.isArray(data?.[1]) ? data[1] : [];
        const descs = Array.isArray(data?.[2]) ? data[2] : [];
        const urls = Array.isArray(data?.[3]) ? data[3] : [];
        titles.forEach((title, i) => {
          const url = urls[i];
          if (url && isSafePublicHttpUrl(url)) {
            addItems([
              {
                title,
                url,
                domain: 'en.wikipedia.org',
                snippet: descs[i] || `Wikipedia article about ${title}.`,
              },
            ]);
          }
        });
      }
    } catch {
      // non-fatal
    }
  }

  // Extract clean Google autocomplete related queries
  const relatedQueries: string[] = [];
  if (Array.isArray(suggestRes) && Array.isArray(suggestRes[1])) {
    for (const item of suggestRes[1]) {
      if (
        typeof item === 'string' &&
        item.trim().toLowerCase() !== rawQuery.toLowerCase() &&
        relatedQueries.length < 5
      ) {
        relatedQueries.push(item.trim());
      }
    }
  }

  return {
    results: merged.slice(0, 10),
    relatedQueries,
  };
}

async function runGeminiSearch(
  ai: GoogleGenAI,
  rawQuery: string,
  tab: string
): Promise<SearchPayload> {
  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const tabHint =
    tab === 'news'
      ? 'Focus on the latest breaking news, recent updates, and current headlines as of today.'
      : tab === 'videos'
        ? 'Focus on popular recent videos, tutorials, and media coverage.'
        : tab === 'shopping'
          ? 'Focus on current products, latest pricing, key specs, and where to buy.'
          : 'Provide a clear, up-to-date Google Search overview with the latest current facts.';

  const prompt = `Today's date is ${todayStr}.
Search query: "${rawQuery}"
${tabHint}

Instructions:
1. Always use live Google Search to fetch the most recent, up-to-date information available right now.
2. Give a crisp, helpful, well-structured Google Overview (2 to 3 short paragraphs or bullet points, plain readable text without raw HTML).
3. Match the language of the user's query (English or Hindi).`;

  const modelAttempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.1-flash-lite' },
  ];

  let lastErr: unknown = null;
  for (const attempt of modelAttempts) {
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          ...(attempt.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
            : {}),
        },
      });

      const overview = (response.text || '').trim();
      const metadata = response.candidates?.[0]?.groundingMetadata;
      const chunks = metadata?.groundingChunks || [];
      const supports = metadata?.groundingSupports || [];
      const webSearchQueries: string[] = metadata?.webSearchQueries || [];

      const snippetMap = new Map<number, string>();
      for (const sup of supports) {
        const segText = sup.segment?.text?.trim();
        const indices = sup.groundingChunkIndices || [];
        if (segText) {
          for (const idx of indices) {
            if (!snippetMap.has(idx)) {
              snippetMap.set(idx, segText);
            }
          }
        }
      }

      const seenUrls = new Set<string>();
      const results: SearchSource[] = [];

      chunks.forEach((chunk, index) => {
        const uri = chunk.web?.uri;
        const title = chunk.web?.title;
        if (!uri || !isSafePublicHttpUrl(uri) || seenUrls.has(uri)) return;
        // Skip opaque Vertex redirect URLs if we already get clean real publisher URLs
        if (uri.includes('vertexaisearch.cloud.google.com')) return;
        seenUrls.add(uri);
        const domain = extractDomain(uri);
        results.push({
          title: title || domain,
          url: uri,
          domain,
          snippet:
            snippetMap.get(index) ||
            `Live web information from ${domain} related to "${rawQuery}".`,
        });
      });

      return {
        query: rawQuery,
        overview,
        results,
        relatedQueries: webSearchQueries.slice(0, 5),
      };
    } catch (err) {
      lastErr = err;
      if (!isQuotaError(err)) {
        break;
      }
    }
  }

  throw lastErr;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Live Google Search Endpoint (Real-Time Web & News Search + Gemini Grounded Overview)
  app.post('/api/search', async (req, res) => {
    try {
      const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      const forceRefresh = Boolean(req.body?.forceRefresh);
      const allowedTabs = new Set(['all', 'news', 'videos', 'shopping']);
      const tab =
        typeof req.body?.tab === 'string' && allowedTabs.has(req.body.tab) ? req.body.tab : 'all';

      if (!rawQuery || rawQuery.length > 300) {
        res.status(400).json({ error: 'Please enter a valid search query (1-300 characters).' });
        return;
      }

      const cacheKey = `${tab}::${rawQuery.toLowerCase()}`;
      if (!forceRefresh) {
        const cached = getCached(searchServerCache, cacheKey);
        if (cached) {
          res.json(cached);
          return;
        }
      }

      const ai = getGeminiClient();

      // Run real-time live web search and Gemini Google Search grounding concurrently
      const [liveWeb, geminiResult] = await Promise.all([
        fetchLiveRealTimeWebSearch(rawQuery, tab),
        ai
          ? runGeminiSearch(ai, rawQuery, tab).catch((err) => {
              console.error('Gemini search skipped:', err instanceof Error ? err.message : err);
              return null;
            })
          : Promise.resolve(null),
      ]);

      // Merge direct live web results with any clean Gemini grounded URLs
      const mergedResults: SearchSource[] = [];
      const seenUrls = new Set<string>();
      const pushUnique = (list: SearchSource[]) => {
        for (const item of list) {
          const norm = item.url.replace(/\/$/, '').toLowerCase();
          if (seenUrls.has(norm)) continue;
          seenUrls.add(norm);
          mergedResults.push(item);
        }
      };

      pushUnique(liveWeb.results);
      if (geminiResult?.results?.length) {
        pushUnique(geminiResult.results);
      }

      const relatedQueries =
        liveWeb.relatedQueries.length > 0
          ? liveWeb.relatedQueries
          : geminiResult?.relatedQueries || [];

      const overview = geminiResult?.overview || '';

      if (mergedResults.length > 0 || overview) {
        const payload: SearchPayload = {
          query: rawQuery,
          overview,
          results: mergedResults.slice(0, 10),
          relatedQueries: relatedQueries.slice(0, 5),
        };
        setCached(searchServerCache, cacheKey, payload);
        res.json(payload);
        return;
      }

      res.status(502).json({
        error: 'Unable to fetch search results right now. Please try again.',
      });
    } catch (err: unknown) {
      console.error('Search endpoint error:', err);
      res.status(502).json({ error: 'Unable to fetch search results right now. Please try again.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Win11 Simulator server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
