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

function decodeHtmlEntities(input: string): string {
  return input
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
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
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
}

interface SearchPayload {
  query: string;
  overview: string;
  results: SearchSource[];
  relatedQueries: string[];
  notice?: string;
}

interface PagePayload {
  url: string;
  domain: string;
  title: string;
  content: string;
  notice?: string;
}

// Simple bounded in-memory TTL cache to reduce redundant upstream API calls
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 80;
const searchServerCache = new Map<string, { expiresAt: number; data: SearchPayload }>();
const pageServerCache = new Map<string, { expiresAt: number; data: PagePayload }>();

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

function unwrapSearchRedirectUrl(rawHref: string): string {
  const cleaned = decodeHtmlEntities(rawHref).trim();
  const withProto = cleaned.startsWith('//') ? `https:${cleaned}` : cleaned;
  try {
    const parsed = new URL(withProto);
    const uddg = parsed.searchParams.get('uddg');
    if (uddg && isSafePublicHttpUrl(uddg)) {
      return uddg;
    }
  } catch {
    // ignore
  }
  return withProto;
}

async function fetchLiveWebSearchFallback(
  rawQuery: string,
  tab: string
): Promise<{ overview: string; results: SearchSource[]; relatedQueries: string[] }> {
  const effectiveQuery =
    tab === 'news'
      ? `${rawQuery} news`
      : tab === 'videos'
        ? `${rawQuery} video`
        : tab === 'shopping'
          ? `${rawQuery} buy price`
          : rawQuery;

  const results: SearchSource[] = [];
  const seenUrls = new Set<string>();
  let overview = '';
  const relatedQueries: string[] = [];

  // 1. Live DuckDuckGo HTML web search
  try {
    const ddgController = new AbortController();
    const ddgTimer = setTimeout(() => ddgController.abort(), 7000);
    const ddgRes = await fetch(
      `https://html.duckduckgo.com/html/?q=${encodeURIComponent(effectiveQuery)}`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: ddgController.signal,
      }
    );
    clearTimeout(ddgTimer);

    if (ddgRes.ok) {
      const html = await ddgRes.text();
      const titleLinkRe =
        /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
      const snippetRe = /<(?:a|div)[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/(?:a|div)>/gi;

      const links: Array<{ url: string; title: string }> = [];
      let m: RegExpExecArray | null;
      while ((m = titleLinkRe.exec(html)) !== null && links.length < 10) {
        const unwrapped = unwrapSearchRedirectUrl(m[1]);
        const title = stripTagsToText(m[2]);
        if (title && isSafePublicHttpUrl(unwrapped) && !seenUrls.has(unwrapped)) {
          seenUrls.add(unwrapped);
          links.push({ url: unwrapped, title });
        }
      }

      const snippets: string[] = [];
      let s: RegExpExecArray | null;
      while ((s = snippetRe.exec(html)) !== null && snippets.length < 10) {
        snippets.push(stripTagsToText(s[1]));
      }

      links.forEach((link, idx) => {
        const domain = extractDomain(link.url);
        results.push({
          title: link.title,
          url: link.url,
          domain,
          snippet:
            snippets[idx] || `Live web result from ${domain} for "${rawQuery}".`,
        });
      });
    }
  } catch (err) {
    console.error('DuckDuckGo HTML fallback error:', err);
  }

  // 2. Instant Answer summary + related topics from DuckDuckGo JSON API
  try {
    const iaController = new AbortController();
    const iaTimer = setTimeout(() => iaController.abort(), 4500);
    const iaRes = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(rawQuery)}&format=json&no_html=1&skip_disambig=1`,
      {
        headers: { Accept: 'application/json' },
        signal: iaController.signal,
      }
    );
    clearTimeout(iaTimer);

    if (iaRes.ok) {
      const ia = (await iaRes.json()) as {
        AbstractText?: string;
        AbstractURL?: string;
        Heading?: string;
        RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
      };
      if (ia.AbstractText && ia.AbstractText.trim()) {
        overview = ia.AbstractText.trim();
        if (ia.AbstractURL && isSafePublicHttpUrl(ia.AbstractURL) && !seenUrls.has(ia.AbstractURL)) {
          seenUrls.add(ia.AbstractURL);
          results.unshift({
            title: ia.Heading || rawQuery,
            url: ia.AbstractURL,
            domain: extractDomain(ia.AbstractURL),
            snippet: ia.AbstractText.trim(),
          });
        }
      }
      if (Array.isArray(ia.RelatedTopics)) {
        for (const topic of ia.RelatedTopics.slice(0, 4)) {
          if (topic.Text) {
            const label = topic.Text.split(' - ')[0].trim();
            if (label && label.length <= 60) relatedQueries.push(label);
          }
        }
      }
    }
  } catch {
    // non-fatal
  }

  // 3. Wikipedia OpenSearch supplement if fewer than 3 results came back
  if (results.length < 3) {
    try {
      const wikiController = new AbortController();
      const wikiTimer = setTimeout(() => wikiController.abort(), 4500);
      const wikiRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(rawQuery)}&limit=5&namespace=0&format=json`,
        { signal: wikiController.signal }
      );
      clearTimeout(wikiTimer);
      if (wikiRes.ok) {
        const data = (await wikiRes.json()) as [string, string[], string[], string[]];
        const titles = Array.isArray(data?.[1]) ? data[1] : [];
        const descs = Array.isArray(data?.[2]) ? data[2] : [];
        const urls = Array.isArray(data?.[3]) ? data[3] : [];
        titles.forEach((title, i) => {
          const url = urls[i];
          if (url && isSafePublicHttpUrl(url) && !seenUrls.has(url)) {
            seenUrls.add(url);
            results.push({
              title,
              url,
              domain: 'en.wikipedia.org',
              snippet: descs[i] || `Wikipedia article about ${title}.`,
            });
          }
        });
      }
    } catch {
      // non-fatal
    }
  }

  return {
    overview,
    results: results.slice(0, 10),
    relatedQueries: relatedQueries.slice(0, 5),
  };
}

async function fetchSafeWebPageFallback(
  rawUrl: string,
  fallbackTitle: string
): Promise<PagePayload> {
  let currentUrl = rawUrl;
  let finalRes: Response | null = null;

  for (let hop = 0; hop < 4; hop++) {
    if (!isSafePublicHttpUrl(currentUrl)) {
      throw new Error('Blocked unsafe redirect target.');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(currentUrl, {
      redirect: 'manual',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,text/plain;q=0.9,*/*;q=0.5',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) break;
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    finalRes = res;
    break;
  }

  if (!finalRes || !finalRes.ok) {
    throw new Error('Unable to fetch webpage content.');
  }

  const contentType = (finalRes.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
    throw new Error('This link points to a non-text file.');
  }

  const rawText = (await finalRes.text()).slice(0, 400_000);
  const titleMatch = rawText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch ? stripTagsToText(titleMatch[1]) : fallbackTitle || extractDomain(currentUrl);

  const cleanedHtml = rawText
    .replace(/<(script|style|noscript|svg|iframe|nav|footer|header)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|h1|h2|h3|h4|li|section|article|br)>/gi, '\n');

  const paragraphs = cleanedHtml
    .split('\n')
    .map((chunk) => stripTagsToText(chunk))
    .filter((line) => line.length >= 30)
    .slice(0, 28);

  const content =
    paragraphs.length > 0
      ? paragraphs.join('\n\n')
      : 'Readable summary was limited on this page. Switch to "Live Web Frame" above to view the site directly.';

  return {
    url: currentUrl,
    domain: extractDomain(currentUrl),
    title: pageTitle || fallbackTitle || extractDomain(currentUrl),
    content,
  };
}

async function runGeminiSearch(
  ai: GoogleGenAI,
  rawQuery: string,
  tab: string
): Promise<SearchPayload> {
  const tabHint =
    tab === 'news'
      ? 'Focus on the latest news, recent updates, and current headlines.'
      : tab === 'videos'
        ? 'Focus on popular videos, tutorials, and media coverage.'
        : tab === 'shopping'
          ? 'Focus on products, pricing, key specs, and where to buy.'
          : 'Provide a clear, accurate Google Search overview and relevant information.';

  const prompt = `Search query: "${rawQuery}"
${tabHint}

Instructions:
1. Give a crisp, helpful, well-structured Google AI Overview (2 to 4 short paragraphs or bullet points, plain readable text without raw HTML).
2. If the query is a company, brand, website, person, place, or technical topic, clearly explain what it is, what services/products it offers, location or official website if known, and key facts found via Google Search.
3. Match the language of the user's query (English or Hindi).`;

  const modelAttempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-3.1-flash-lite' },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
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
        seenUrls.add(uri);
        const domain = extractDomain(uri);
        results.push({
          title: title || domain,
          url: uri,
          domain,
          snippet:
            snippetMap.get(index) ||
            `View live web information from ${domain} related to "${rawQuery}".`,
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

  // Live Google Search Endpoint (Gemini Search Grounding + Resilient Live Web Search Fallback)
  app.post('/api/search', async (req, res) => {
    try {
      const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      const allowedTabs = new Set(['all', 'news', 'videos', 'shopping']);
      const tab =
        typeof req.body?.tab === 'string' && allowedTabs.has(req.body.tab) ? req.body.tab : 'all';

      if (!rawQuery || rawQuery.length > 300) {
        res.status(400).json({ error: 'Please enter a valid search query (1-300 characters).' });
        return;
      }

      const cacheKey = `${tab}::${rawQuery.toLowerCase()}`;
      const cached = getCached(searchServerCache, cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const ai = getGeminiClient();
      let geminiQuotaHit = false;

      if (ai) {
        try {
          const payload = await runGeminiSearch(ai, rawQuery, tab);
          setCached(searchServerCache, cacheKey, payload);
          res.json(payload);
          return;
        } catch (err) {
          geminiQuotaHit = isQuotaError(err);
          console.error('Gemini search attempt failed, switching to live web search:', err);
        }
      }

      // Live web search fallback so Chrome Search stays smooth and functional even on 429 quota limits
      const fallback = await fetchLiveWebSearchFallback(rawQuery, tab);
      if (fallback.results.length > 0 || fallback.overview) {
        const payload: SearchPayload = {
          query: rawQuery,
          overview: fallback.overview,
          results: fallback.results,
          relatedQueries: fallback.relatedQueries,
          notice: geminiQuotaHit
            ? 'Live web results loaded. AI Overview is temporarily paused because the Gemini API quota limit was reached (you can add a billing-enabled key in Settings > Secrets).'
            : undefined,
        };
        setCached(searchServerCache, cacheKey, payload);
        res.json(payload);
        return;
      }

      if (geminiQuotaHit) {
        res.status(429).json({
          error:
            'Gemini API quota exceeded. You can select a billing-enabled API key in Settings > Secrets or try again shortly.',
        });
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

  // Safe Webpage Reader View Endpoint (Gemini URL Context + Safe Public Reader Fallback)
  app.post('/api/page', async (req, res) => {
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      const fallbackTitle =
        typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 180) : '';

      if (!rawUrl || rawUrl.length > 1000 || !isSafePublicHttpUrl(rawUrl)) {
        res.status(400).json({ error: 'Invalid or unsupported web URL.' });
        return;
      }

      const cached = getCached(pageServerCache, rawUrl);
      if (cached) {
        res.json(cached);
        return;
      }

      const ai = getGeminiClient();
      let geminiQuotaHit = false;

      if (ai) {
        const modelAttempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
          { model: 'gemini-3.1-flash-lite' },
          { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        ];
        for (const attempt of modelAttempts) {
          try {
            const response = await ai.models.generateContent({
              model: attempt.model,
              contents: `Visit and summarize the main content of this webpage clearly as a clean desktop browser Reader View article: ${rawUrl}${fallbackTitle ? ` (Title: ${fallbackTitle})` : ''}. Include the page title, key sections, services/details, and important takeaways in clean plain text paragraphs and bullet points.`,
              config: {
                tools: [{ urlContext: {} }, { googleSearch: {} }],
                ...(attempt.thinkingLevel
                  ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
                  : {}),
              },
            });

            const domain = extractDomain(rawUrl);
            const payload: PagePayload = {
              url: rawUrl,
              domain,
              title: fallbackTitle || domain,
              content: (response.text || 'Unable to extract readable text for this page.').trim(),
            };
            setCached(pageServerCache, rawUrl, payload);
            res.json(payload);
            return;
          } catch (err) {
            geminiQuotaHit = isQuotaError(err);
            if (!geminiQuotaHit) break;
          }
        }
      }

      // Safe public webpage Reader View fallback
      const fallbackPage = await fetchSafeWebPageFallback(rawUrl, fallbackTitle);
      if (geminiQuotaHit) {
        fallbackPage.notice =
          'Loaded direct Reader View (AI summary paused due to Gemini API quota).';
      }
      setCached(pageServerCache, rawUrl, fallbackPage);
      res.json(fallbackPage);
    } catch (err: unknown) {
      console.error('Page reader endpoint error:', err);
      res.status(502).json({
        error: 'Unable to load this webpage in Reader View. Try switching to Live Web Frame.',
      });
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
