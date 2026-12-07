import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  Plus,
  X,
  Search,
  Globe,
  Lock,
  Star,
  BookOpen,
  Layout,
  Sparkles,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';

type SearchTabKind = 'all' | 'news' | 'videos' | 'shopping';

interface SearchResultItem {
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

interface SearchResponse {
  query: string;
  overview: string;
  results: SearchResultItem[];
  relatedQueries: string[];
  notice?: string;
}

interface PageReaderResponse {
  url: string;
  domain: string;
  title: string;
  content: string;
  notice?: string;
}

interface BrowserTab {
  id: string;
  title: string;
  url: string; // 'chrome://newtab' | 'google://<query>' | 'https://...'
  searchTab: SearchTabKind;
  history: string[];
  historyIndex: number;
  pageTitleHint?: string;
}

interface Bookmark {
  id: string;
  label: string;
  url: string;
}

interface EdgeBrowserProps {
  initialUrl?: string;
}

const DEFAULT_BOOKMARKS: Bookmark[] = [
  { id: 'bm-google', label: 'Google', url: 'chrome://newtab' },
  { id: 'bm-news', label: 'India News', url: 'google://latest India news today' },
  { id: 'bm-cricket', label: 'Cricket Scores', url: 'google://live cricket match score today' },
  { id: 'bm-wiki', label: 'Wikipedia', url: 'https://en.m.wikipedia.org' },
  { id: 'bm-tech', label: 'Tech News', url: 'google://latest technology news' },
  { id: 'bm-weather', label: 'Weather', url: 'google://weather in New Delhi today' },
];

const SHORTCUTS = [
  { label: 'YouTube', color: '#FF0000', letter: 'Y', target: 'google://YouTube trending videos' },
  { label: 'Wikipedia', color: '#3366CC', letter: 'W', target: 'https://en.m.wikipedia.org' },
  { label: 'India News', color: '#1A73E8', letter: 'N', target: 'google://India top headlines today' },
  { label: 'Cricket', color: '#188038', letter: 'C', target: 'google://live cricket scores' },
  { label: 'GitHub', color: '#24292F', letter: 'G', target: 'google://GitHub trending repositories' },
  { label: 'Weather', color: '#F29900', letter: '☀', target: 'google://weather forecast today' },
  { label: 'Maps', color: '#34A853', letter: 'M', target: 'https://www.openstreetmap.org/export/embed.html' },
  { label: 'Translate', color: '#4285F4', letter: 'अ', target: 'google://English to Hindi translation' },
];

function isSafeHttpUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeInitialUrl(raw?: string): string {
  if (!raw) return 'chrome://newtab';
  if (raw.startsWith('wiki://')) return `google://${raw.replace('wiki://', '')}`;
  return raw;
}

function formatDisplayAddress(url: string): string {
  if (url === 'chrome://newtab') return '';
  if (url.startsWith('google://')) {
    const q = url.slice('google://'.length);
    return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
  }
  return url;
}

function renderFormattedText(text: string) {
  const safeText = typeof text === 'string' ? text : '';
  const lines = safeText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div className="space-y-2.5 text-[13.5px] leading-relaxed text-[#202124] dark:text-[#e8eaed]">
      {lines.map((line, idx) => {
        const cleaned = line.replace(/\*\*(.*?)\*\*/g, '$1').replace(/^#+\s*/, '');
        if (/^[-*•]\s+/.test(cleaned)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1a73e8] dark:bg-[#8ab4f8]" />
              <span>{cleaned.replace(/^[-*•]\s+/, '')}</span>
            </div>
          );
        }
        return <p key={idx}>{cleaned}</p>;
      })}
    </div>
  );
}

const GoogleLogo: React.FC<{ size?: 'lg' | 'sm' }> = ({ size = 'lg' }) => {
  const cls = size === 'lg' ? 'text-[52px] tracking-[-2px]' : 'text-[22px] tracking-[-1px]';
  return (
    <span className={`font-display font-bold select-none ${cls}`} aria-label="Google">
      <span className="text-[#4285F4]">G</span>
      <span className="text-[#EA4335]">o</span>
      <span className="text-[#FBBC05]">o</span>
      <span className="text-[#4285F4]">g</span>
      <span className="text-[#34A853]">l</span>
      <span className="text-[#EA4335]">e</span>
    </span>
  );
};

export const EdgeBrowserApp: React.FC<EdgeBrowserProps> = ({ initialUrl }) => {
  const startUrl = normalizeInitialUrl(initialUrl);
  const [tabs, setTabs] = useState<BrowserTab[]>(() => [
    {
      id: 'tab-1',
      title: startUrl.startsWith('google://')
        ? `${startUrl.slice(9)} - Google Search`
        : startUrl === 'chrome://newtab'
          ? 'New Tab'
          : startUrl.replace(/^https?:\/\//, '').split('/')[0],
      url: startUrl,
      searchTab: 'all',
      history: [startUrl],
      historyIndex: 0,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [omnibox, setOmnibox] = useState(() => formatDisplayAddress(startUrl));
  const [homeQuery, setHomeQuery] = useState('');
  const [resultsQuery, setResultsQuery] = useState(() =>
    startUrl.startsWith('google://') ? startUrl.slice('google://'.length) : ''
  );
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(DEFAULT_BOOKMARKS);

  // Live Google Search cache & state
  const searchCacheRef = useRef<Map<string, SearchResponse>>(new Map());
  const [searchData, setSearchData] = useState<SearchResponse | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Live Page Reader cache & state
  const pageCacheRef = useRef<Map<string, PageReaderResponse>>(new Map());
  const [pageData, setPageData] = useState<PageReaderResponse | null>(null);
  const [pageLoading, setPageLoading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [pageViewMode, setPageViewMode] = useState<'reader' | 'frame'>('reader');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const updateActiveTab = (
    nextUrl: string,
    nextTitle: string,
    options?: { pushHistory?: boolean; searchTab?: SearchTabKind; pageTitleHint?: string }
  ) => {
    const pushHistory = options?.pushHistory !== false;
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTab.id) return tab;
        const nextHistory = pushHistory
          ? [...tab.history.slice(0, tab.historyIndex + 1), nextUrl]
          : tab.history;
        return {
          ...tab,
          url: nextUrl,
          title: nextTitle,
          searchTab: options?.searchTab ?? tab.searchTab,
          pageTitleHint: options?.pageTitleHint,
          history: nextHistory,
          historyIndex: pushHistory ? nextHistory.length - 1 : tab.historyIndex,
        };
      })
    );
  };

  const navigate = (rawInput: string, titleHint?: string, searchTabOverride?: SearchTabKind) => {
    const trimmed = rawInput.trim();
    if (!trimmed || trimmed === 'chrome://newtab' || trimmed === 'https://www.google.com' || trimmed === 'google.com') {
      updateActiveTab('chrome://newtab', 'New Tab', { searchTab: 'all' });
      setHomeQuery('');
      return;
    }

    if (trimmed.startsWith('google://')) {
      const q = trimmed.slice('google://'.length).trim();
      if (!q) {
        updateActiveTab('chrome://newtab', 'New Tab');
        return;
      }
      updateActiveTab(`google://${q}`, `${q} - Google Search`, {
        searchTab: searchTabOverride ?? 'all',
      });
      return;
    }

    // Parse pasted google search URLs cleanly
    if (/^https?:\/\/(www\.)?google\.[a-z.]+\/search/i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        const q = parsed.searchParams.get('q');
        if (q) {
          updateActiveTab(`google://${q}`, `${q} - Google Search`, { searchTab: 'all' });
          return;
        }
      } catch {
        // continue
      }
    }

    const looksLikeDomain =
      /^https?:\/\//i.test(trimmed) ||
      (!trimmed.includes(' ') && /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed));

    if (looksLikeDomain) {
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      if (!isSafeHttpUrl(normalized)) {
        updateActiveTab(`google://${trimmed}`, `${trimmed} - Google Search`);
        return;
      }
      const host = normalized.replace(/^https?:\/\//, '').split('/')[0];
      // Embeddable well-known interactive pages default to frame; other sites default to fast Reader View
      const preferFrame =
        host.includes('wikipedia.org') || host.includes('openstreetmap.org');
      setPageViewMode(preferFrame ? 'frame' : 'reader');
      updateActiveTab(normalized, titleHint || host, { pageTitleHint: titleHint });
    } else {
      updateActiveTab(`google://${trimmed}`, `${trimmed} - Google Search`, {
        searchTab: searchTabOverride ?? 'all',
      });
    }
  };

  // Sync Omnibox & trigger live Google Search / Page Reader on URL change
  useEffect(() => {
    setOmnibox(formatDisplayAddress(activeTab.url));

    if (activeTab.url.startsWith('google://')) {
      const q = activeTab.url.slice('google://'.length);
      setResultsQuery(q);
      const cacheKey = `${activeTab.searchTab}::${q.toLowerCase()}`;
      const cached = reloadTick === 0 ? searchCacheRef.current.get(cacheKey) : undefined;
      if (cached) {
        setSearchData(cached);
        setSearchError('');
        setSearchLoading(false);
        return;
      }

      const controller = new AbortController();
      setSearchLoading(true);
      setSearchError('');

      fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, tab: activeTab.searchTab }),
        signal: controller.signal,
      })
        .then(async (res) => {
          const contentType = res.headers.get('content-type') || '';
          const body = contentType.includes('application/json')
            ? await res.json().catch(() => null)
            : null;
          if (!res.ok) {
            throw new Error(
              (body && typeof body.error === 'string' && body.error) ||
                'Google Search request failed.'
            );
          }
          if (!body || typeof body !== 'object') {
            throw new Error('Unexpected search server response.');
          }
          const normalized: SearchResponse = {
            query: typeof body.query === 'string' ? body.query : q,
            overview: typeof body.overview === 'string' ? body.overview : '',
            results: Array.isArray(body.results)
              ? body.results.filter(
                  (item: unknown): item is SearchResultItem =>
                    Boolean(item) &&
                    typeof (item as SearchResultItem).url === 'string' &&
                    typeof (item as SearchResultItem).title === 'string'
                )
              : [],
            relatedQueries: Array.isArray(body.relatedQueries)
              ? body.relatedQueries.filter((x: unknown): x is string => typeof x === 'string')
              : [],
            notice: typeof body.notice === 'string' ? body.notice : undefined,
          };
          return normalized;
        })
        .then((data) => {
          searchCacheRef.current.set(cacheKey, data);
          setSearchData(data);
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          setSearchData(null);
          setSearchError(err?.message || 'Unable to load Google Search results right now.');
        })
        .finally(() => setSearchLoading(false));

      return () => controller.abort();
    }

    if (isSafeHttpUrl(activeTab.url) && pageViewMode === 'reader') {
      const cached = reloadTick === 0 ? pageCacheRef.current.get(activeTab.url) : undefined;
      if (cached) {
        setPageData(cached);
        setPageError('');
        setPageLoading(false);
        return;
      }

      const controller = new AbortController();
      setPageLoading(true);
      setPageError('');

      fetch('/api/page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: activeTab.url, title: activeTab.pageTitleHint }),
        signal: controller.signal,
      })
        .then(async (res) => {
          const contentType = res.headers.get('content-type') || '';
          const body = contentType.includes('application/json')
            ? await res.json().catch(() => null)
            : null;
          if (!res.ok) {
            throw new Error(
              (body && typeof body.error === 'string' && body.error) || 'Could not load webpage.'
            );
          }
          if (!body || typeof body !== 'object') {
            throw new Error('Unexpected webpage reader response.');
          }
          const normalized: PageReaderResponse = {
            url: typeof body.url === 'string' ? body.url : activeTab.url,
            domain: typeof body.domain === 'string' ? body.domain : activeTab.title,
            title: typeof body.title === 'string' ? body.title : activeTab.title,
            content: typeof body.content === 'string' ? body.content : '',
            notice: typeof body.notice === 'string' ? body.notice : undefined,
          };
          return normalized;
        })
        .then((data) => {
          pageCacheRef.current.set(activeTab.url, data);
          setPageData(data);
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          setPageData(null);
          setPageError(err?.message || 'Unable to load webpage reader view.');
        })
        .finally(() => setPageLoading(false));

      return () => controller.abort();
    }
  }, [activeTab.id, activeTab.url, activeTab.searchTab, pageViewMode, reloadTick]);

  const goBack = () => {
    if (activeTab.historyIndex <= 0) return;
    const nextIdx = activeTab.historyIndex - 1;
    const prevUrl = activeTab.history[nextIdx];
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTab.id
          ? {
              ...tab,
              url: prevUrl,
              historyIndex: nextIdx,
              title:
                prevUrl === 'chrome://newtab'
                  ? 'New Tab'
                  : prevUrl.startsWith('google://')
                    ? `${prevUrl.slice(9)} - Google Search`
                    : prevUrl.replace(/^https?:\/\//, '').split('/')[0],
            }
          : tab
      )
    );
  };

  const goForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const nextUrl = activeTab.history[nextIdx];
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTab.id
          ? {
              ...tab,
              url: nextUrl,
              historyIndex: nextIdx,
              title:
                nextUrl === 'chrome://newtab'
                  ? 'New Tab'
                  : nextUrl.startsWith('google://')
                    ? `${nextUrl.slice(9)} - Google Search`
                    : nextUrl.replace(/^https?:\/\//, '').split('/')[0],
            }
          : tab
      )
    );
  };

  const addNewTab = () => {
    const id = `tab_${Date.now()}`;
    setTabs((prev) => [
      ...prev,
      { id, title: 'New Tab', url: 'chrome://newtab', searchTab: 'all', history: ['chrome://newtab'], historyIndex: 0 },
    ]);
    setActiveTabId(id);
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      navigate('chrome://newtab');
      return;
    }
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) setActiveTabId(remaining[remaining.length - 1].id);
  };

  const isBookmarked = bookmarks.some((b) => b.url === activeTab.url);
  const toggleBookmark = () => {
    if (activeTab.url === 'chrome://newtab') return;
    if (isBookmarked) {
      setBookmarks((prev) => prev.filter((b) => b.url !== activeTab.url));
    } else {
      setBookmarks((prev) => [
        ...prev,
        {
          id: `bm_${Date.now()}`,
          label: activeTab.title.replace(' - Google Search', '').slice(0, 18),
          url: activeTab.url,
        },
      ]);
    }
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-[#202124] text-[#202124] dark:text-[#e8eaed]">
      {/* Authentic Google Chrome Tab Strip */}
      <div className="flex items-end gap-1 overflow-x-auto no-scrollbar bg-[#dee1e6] dark:bg-[#202124] px-2 pt-1.5">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              onClick={() => setActiveTabId(tab.id)}
              className={`group flex h-[32px] max-w-[200px] min-w-[120px] cursor-pointer items-center justify-between gap-2 rounded-t-[9px] px-3 text-[12px] transition-colors ${
                isActive
                  ? 'bg-white dark:bg-[#35363a] font-medium text-[#202124] dark:text-white shadow-xs'
                  : 'text-[#5f6368] dark:text-[#9aa0a6] hover:bg-black/5 dark:hover:bg-white/8'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {tab.url === 'chrome://newtab' || tab.url.startsWith('google://') ? (
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#4285F4] shadow-2xs">
                    G
                  </span>
                ) : (
                  <Globe className="w-3.5 h-3.5 shrink-0 text-[#5f6368] dark:text-[#9aa0a6]" />
                )}
                <span className="truncate">{tab.title}</span>
              </div>
              <button
                type="button"
                aria-label="Close tab"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className="rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/15"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={addNewTab}
          aria-label="New tab"
          className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#5f6368] dark:text-[#9aa0a6] hover:bg-black/8 dark:hover:bg-white/10"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Authentic Chrome Omnibox Navigation Bar */}
      <div className="flex items-center gap-1.5 border-b border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#35363a] px-2.5 py-1.5">
        <button
          type="button"
          onClick={goBack}
          disabled={activeTab.historyIndex <= 0}
          aria-label="Back"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-35"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={goForward}
          disabled={activeTab.historyIndex >= activeTab.history.length - 1}
          aria-label="Forward"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-35"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setReloadTick((n) => n + 1)}
          aria-label="Reload"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/6 dark:hover:bg-white/10"
        >
          <RotateCw className={`w-3.5 h-3.5 ${searchLoading || pageLoading ? 'animate-spin' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => navigate('chrome://newtab')}
          aria-label="Home"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/6 dark:hover:bg-white/10"
        >
          <Home className="w-4 h-4" />
        </button>

        {/* Rounded Chrome Omnibox */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(omnibox);
          }}
          className="flex flex-1 items-center gap-2 rounded-full border border-transparent bg-[#f1f3f4] dark:bg-[#202124] px-3.5 py-1 text-[12.5px] focus-within:border-[#1a73e8] focus-within:bg-white dark:focus-within:bg-[#202124] transition-colors"
        >
          {activeTab.url === 'chrome://newtab' ? (
            <Search className="w-3.5 h-3.5 text-[#5f6368] dark:text-[#9aa0a6] shrink-0" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-[#188038] dark:text-[#81c995] shrink-0" />
          )}
          <input
            type="text"
            value={omnibox}
            onChange={(e) => setOmnibox(e.target.value)}
            placeholder="Search Google or type a URL"
            className="w-full bg-transparent outline-none placeholder:text-[#5f6368] dark:placeholder:text-[#9aa0a6]"
          />
          {activeTab.url !== 'chrome://newtab' && (
            <button
              type="button"
              onClick={toggleBookmark}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark this tab'}
              className="shrink-0 text-[#5f6368] dark:text-[#9aa0a6] hover:text-[#1a73e8]"
            >
              <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-[#1a73e8] text-[#1a73e8]' : ''}`} />
            </button>
          )}
        </form>
      </div>

      {/* Chrome Bookmarks Bar */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#35363a] px-3 py-1 text-[11.5px]">
        {bookmarks.map((bm) => (
          <button
            key={bm.id}
            type="button"
            onClick={() => navigate(bm.url, bm.label)}
            className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[#3c4043] dark:text-[#e8eaed] hover:bg-black/6 dark:hover:bg-white/10 whitespace-nowrap transition-colors"
          >
            <Globe className="w-3 h-3 text-[#1a73e8] dark:text-[#8ab4f8]" />
            <span>{bm.label}</span>
          </button>
        ))}
      </div>

      {/* Browser Viewport */}
      <div className="win-scroll flex-1 overflow-y-auto bg-white dark:bg-[#202124]">
        {/* 1. AUTHENTIC GOOGLE HOMEPAGE */}
        {activeTab.url === 'chrome://newtab' && (
          <div className="mx-auto flex max-w-[640px] flex-col items-center px-6 pt-10 pb-8">
            <GoogleLogo size="lg" />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (homeQuery.trim()) navigate(`google://${homeQuery.trim()}`);
              }}
              className="mt-6 flex w-full items-center gap-3 rounded-full border border-[#dfe1e5] dark:border-[#5f6368] bg-white dark:bg-[#303134] px-4 py-2.5 shadow-sm hover:shadow-md focus-within:shadow-md transition-shadow"
            >
              <Search className="w-4 h-4 text-[#9aa0a6] shrink-0" />
              <input
                type="text"
                autoFocus
                value={homeQuery}
                onChange={(e) => setHomeQuery(e.target.value)}
                placeholder="Search Google or type a URL"
                className="w-full bg-transparent text-sm outline-none placeholder:text-[#5f6368] dark:placeholder:text-[#9aa0a6]"
              />
              {homeQuery && (
                <button
                  type="button"
                  onClick={() => setHomeQuery('')}
                  aria-label="Clear search"
                  className="text-[#5f6368] hover:text-[#202124] dark:text-[#9aa0a6]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => homeQuery.trim() && navigate(`google://${homeQuery.trim()}`)}
                className="rounded-md bg-[#f8f9fa] dark:bg-[#303134] border border-transparent hover:border-[#dadce0] dark:hover:border-[#5f6368] px-4 py-2 text-xs font-medium text-[#3c4043] dark:text-[#e8eaed]"
              >
                Google Search
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    homeQuery.trim()
                      ? `google://${homeQuery.trim()}`
                      : 'google://trending technology news today'
                  )
                }
                className="rounded-md bg-[#f8f9fa] dark:bg-[#303134] border border-transparent hover:border-[#dadce0] dark:hover:border-[#5f6368] px-4 py-2 text-xs font-medium text-[#3c4043] dark:text-[#e8eaed]"
              >
                I&apos;m Feeling Lucky
              </button>
            </div>

            {/* Desktop Chrome Shortcut Circles */}
            <div className="mt-8 grid w-full max-w-[520px] grid-cols-4 gap-3">
              {SHORTCUTS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => navigate(sc.target, sc.label)}
                  className="flex flex-col items-center gap-2 rounded-xl p-2.5 hover:bg-black/5 dark:hover:bg-white/8 transition-colors"
                >
                  <span
                    style={{ backgroundColor: sc.color }}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-base font-bold text-white shadow-xs"
                  >
                    {sc.letter}
                  </span>
                  <span className="text-[11.5px] font-medium text-[#202124] dark:text-[#e8eaed]">
                    {sc.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 2. AUTHENTIC LIVE GOOGLE SEARCH RESULTS PAGE */}
        {activeTab.url.startsWith('google://') && (
          <div className="min-h-full">
            {/* Google Search Sticky Header */}
            <div className="sticky top-0 z-10 border-b border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#202124] px-5 pt-3">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => navigate('chrome://newtab')}
                  className="shrink-0"
                >
                  <GoogleLogo size="sm" />
                </button>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (resultsQuery.trim()) navigate(`google://${resultsQuery.trim()}`);
                  }}
                  className="flex max-w-[540px] flex-1 items-center gap-2 rounded-full border border-[#dfe1e5] dark:border-[#5f6368] bg-white dark:bg-[#303134] px-4 py-1.5 shadow-xs"
                >
                  <input
                    type="text"
                    value={resultsQuery}
                    onChange={(e) => setResultsQuery(e.target.value)}
                    placeholder="Search Google"
                    className="w-full bg-transparent text-[13px] outline-none"
                  />
                  {resultsQuery && (
                    <button
                      type="button"
                      onClick={() => setResultsQuery('')}
                      aria-label="Clear search"
                      className="text-[#5f6368] hover:text-[#202124] dark:text-[#9aa0a6]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    aria-label="Search"
                    className="text-[#4285F4] dark:text-[#8ab4f8]"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Google Category Tabs */}
              <div className="mt-2.5 flex items-center gap-5 pl-[94px] text-xs font-medium">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'news', label: 'News' },
                    { id: 'videos', label: 'Videos' },
                    { id: 'shopping', label: 'Shopping' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setReloadTick(0);
                      updateActiveTab(activeTab.url, activeTab.title, {
                        pushHistory: false,
                        searchTab: item.id,
                      });
                    }}
                    className={`border-b-[3px] pb-2 transition-colors ${
                      activeTab.searchTab === item.id
                        ? 'border-[#1a73e8] dark:border-[#8ab4f8] text-[#1a73e8] dark:text-[#8ab4f8]'
                        : 'border-transparent text-[#5f6368] dark:text-[#9aa0a6] hover:text-[#202124] dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Body */}
            <div className="max-w-[740px] px-5 sm:pl-[114px] py-5 space-y-5">
              {searchLoading && (
                <div className="space-y-4 animate-pulse">
                  <div className="rounded-2xl bg-[#f1f3f4] dark:bg-[#303134] p-5 space-y-2.5">
                    <div className="h-3.5 w-28 rounded bg-slate-300 dark:bg-slate-600" />
                    <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-700" />
                    <div className="h-3 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
                    <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
                  </div>
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="space-y-1.5">
                      <div className="h-3 w-40 rounded bg-slate-200 dark:bg-slate-700" />
                      <div className="h-4 w-72 rounded bg-sky-200/70 dark:bg-sky-900/60" />
                      <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-700" />
                    </div>
                  ))}
                </div>
              )}

              {!searchLoading && searchError && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-2">
                    <p className="font-medium text-rose-800 dark:text-rose-200">{searchError}</p>
                    <button
                      type="button"
                      onClick={() => setReloadTick((n) => n + 1)}
                      className="rounded-md bg-[#1a73e8] px-3 py-1 text-xs font-medium text-white"
                    >
                      Retry Search
                    </button>
                  </div>
                </div>
              )}

              {!searchLoading && !searchError && searchData && (
                <>
                  {searchData.notice && (
                    <div className="rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#28292c] px-3.5 py-2.5 text-[11.5px] text-[#5f6368] dark:text-[#9aa0a6]">
                      {searchData.notice}
                    </div>
                  )}

                  {/* Google AI Overview Card */}
                  {searchData.overview && (
                    <section className="rounded-2xl border border-[#d2e3fc] dark:border-[#3c4043] bg-[#f8fbff] dark:bg-[#28292c] p-4 sm:p-5">
                      <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-[#1a73e8] dark:text-[#8ab4f8]">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Google Overview</span>
                      </div>
                      {renderFormattedText(searchData.overview)}
                    </section>
                  )}

                  {/* Grounded Web Results */}
                  <div className="space-y-5">
                    {(Array.isArray(searchData.results) ? searchData.results : []).map((item, idx) => (
                      <article key={`${item.url}_${idx}`} className="group">
                        <button
                          type="button"
                          onClick={() => navigate(item.url, item.title)}
                          className="text-left block w-full"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f1f3f4] dark:bg-[#303134] text-xs font-semibold text-[#3c4043] dark:text-[#e8eaed] uppercase">
                              {(item.domain || 'W').charAt(0)}
                            </span>
                            <div className="min-w-0 leading-tight">
                              <div className="truncate text-[12.5px] font-medium text-[#202124] dark:text-[#dadce0]">
                                {item.domain}
                              </div>
                              <div className="truncate text-[11px] text-[#5f6368] dark:text-[#9aa0a6]">
                                {item.url}
                              </div>
                            </div>
                          </div>
                          <h3 className="mt-1.5 text-[16.5px] font-medium text-[#1a0dab] dark:text-[#8ab4f8] group-hover:underline leading-snug">
                            {item.title}
                          </h3>
                        </button>
                        <p className="mt-1 text-[13px] leading-relaxed text-[#4d5156] dark:text-[#bdc1c6]">
                          {item.snippet}
                        </p>
                      </article>
                    ))}

                    {(!Array.isArray(searchData.results) || searchData.results.length === 0) &&
                      !searchData.overview && (
                        <div className="rounded-xl border border-[#dadce0] dark:border-[#3c4043] p-5 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
                          No matching web results found for &quot;{searchData.query}&quot;. Try a different search term.
                        </div>
                      )}
                  </div>

                  {/* People also search for */}
                  {Array.isArray(searchData.relatedQueries) && searchData.relatedQueries.length > 0 && (
                    <div className="border-t border-[#dadce0] dark:border-[#3c4043] pt-4">
                      <div className="mb-2.5 text-xs font-semibold text-[#5f6368] dark:text-[#9aa0a6]">
                        People also search for
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {searchData.relatedQueries.map((rq) => (
                          <button
                            key={rq}
                            type="button"
                            onClick={() => {
                              setResultsQuery(rq);
                              navigate(`google://${rq}`);
                            }}
                            className="flex items-center gap-1.5 rounded-full bg-[#f1f3f4] dark:bg-[#303134] px-3.5 py-1.5 text-xs font-medium text-[#202124] dark:text-[#e8eaed] hover:bg-[#e8eaed] dark:hover:bg-[#3c4043]"
                          >
                            <Search className="w-3 h-3 opacity-60" />
                            <span>{rq}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* 3. BUILT-IN WEBPAGE VIEWER (READER VIEW + LIVE FRAME TOGGLE) */}
        {isSafeHttpUrl(activeTab.url) && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#292a2d] px-4 py-1.5 text-[11.5px]">
              <div className="flex items-center gap-1 rounded-md bg-black/5 dark:bg-white/8 p-0.5">
                <button
                  type="button"
                  onClick={() => setPageViewMode('reader')}
                  className={`flex items-center gap-1 rounded px-2.5 py-1 font-medium ${
                    pageViewMode === 'reader'
                      ? 'bg-white dark:bg-[#3c4043] text-[#1a73e8] dark:text-[#8ab4f8] shadow-2xs'
                      : 'text-[#5f6368] dark:text-[#9aa0a6]'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Fast Reader View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPageViewMode('frame')}
                  className={`flex items-center gap-1 rounded px-2.5 py-1 font-medium ${
                    pageViewMode === 'frame'
                      ? 'bg-white dark:bg-[#3c4043] text-[#1a73e8] dark:text-[#8ab4f8] shadow-2xs'
                      : 'text-[#5f6368] dark:text-[#9aa0a6]'
                  }`}
                >
                  <Layout className="w-3 h-3" />
                  <span>Live Web Frame</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeTab.url).catch(() => {});
                  setCopiedUrl(true);
                  window.setTimeout(() => setCopiedUrl(false), 1500);
                }}
                className="flex items-center gap-1 rounded px-2 py-1 text-[#5f6368] dark:text-[#9aa0a6] hover:bg-black/6 dark:hover:bg-white/10"
              >
                {copiedUrl ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
              </button>
            </div>

            {pageViewMode === 'frame' ? (
              <iframe
                src={activeTab.url}
                title={activeTab.title}
                sandbox="allow-scripts allow-same-origin allow-forms"
                className="flex-1 w-full border-0 bg-white"
              />
            ) : (
              <div className="win-scroll flex-1 overflow-y-auto px-6 py-6">
                <div className="mx-auto max-w-[700px]">
                  {pageLoading && (
                    <div className="space-y-3 animate-pulse">
                      <div className="h-6 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
                      <div className="h-3 w-48 rounded bg-slate-200 dark:bg-slate-700" />
                      <div className="pt-3 space-y-2">
                        <div className="h-3.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
                        <div className="h-3.5 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
                        <div className="h-3.5 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
                      </div>
                    </div>
                  )}

                  {!pageLoading && pageError && (
                    <div className="rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-4 text-xs space-y-2">
                      <p>{pageError}</p>
                      <button
                        type="button"
                        onClick={() => navigate(`google://${activeTab.title}`)}
                        className="rounded-md bg-[#1a73e8] px-3 py-1.5 font-medium text-white"
                      >
                        Search &quot;{activeTab.title}&quot; on Google
                      </button>
                    </div>
                  )}

                  {!pageLoading && !pageError && pageData && (
                    <article>
                      <div className="text-xs text-[#5f6368] dark:text-[#9aa0a6] mb-1">
                        {pageData.domain} · Chrome Reader View
                      </div>
                      <h1 className="font-display text-2xl font-bold mb-4 text-[#202124] dark:text-white">
                        {pageData.title}
                      </h1>
                      {renderFormattedText(pageData.content)}
                    </article>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
