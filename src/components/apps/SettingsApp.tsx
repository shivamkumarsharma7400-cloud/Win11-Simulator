import React, { useMemo, useState } from 'react';
import {
  Home,
  Monitor,
  Bluetooth,
  Wifi,
  Palette,
  LayoutGrid,
  User,
  Globe,
  Gamepad2,
  Accessibility,
  ShieldCheck,
  RefreshCw,
  Search,
  ChevronRight,
  Sun,
  Moon,
  Check,
  Volume2,
  BatteryCharging,
  HardDrive,
  Smartphone,
  MousePointer2,
  Lock,
  RotateCcw,
  Trash2,
  ExternalLink,
  Plane,
  Cloud,
  CheckCircle2,
  Camera,
  Mic,
  MapPin,
  Sliders,
  Sparkles,
  Maximize2,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { ACCENT_PRESETS, APP_CATALOG, WALLPAPERS } from '../../data/initialData';
import { AppIcon, OneDriveIcon } from '../AppIcons';

interface SettingsProps {
  initialTab?: string;
}

type SettingsTab =
  | 'home'
  | 'system'
  | 'bluetooth'
  | 'network'
  | 'personalization'
  | 'apps'
  | 'accounts'
  | 'time'
  | 'gaming'
  | 'accessibility'
  | 'privacy'
  | 'update';

function normalizeInitialTab(raw?: string): SettingsTab {
  if (!raw) return 'home';
  if (raw === 'mobile') return 'bluetooth';
  if (raw === 'language') return 'time';
  if (raw === 'storage') return 'system';
  const valid: SettingsTab[] = [
    'home',
    'system',
    'bluetooth',
    'network',
    'personalization',
    'apps',
    'accounts',
    'time',
    'gaming',
    'accessibility',
    'privacy',
    'update',
  ];
  return valid.includes(raw as SettingsTab) ? (raw as SettingsTab) : 'home';
}

interface SearchEntry {
  label: string;
  desc: string;
  tab: SettingsTab;
  keywords: string;
}

const SEARCH_INDEX: SearchEntry[] = [
  { label: 'Light & Dark Mode', desc: 'Personalization > Colors', tab: 'personalization', keywords: 'theme dark light white mode color' },
  { label: 'Desktop Wallpaper & Background', desc: 'Personalization > Background', tab: 'personalization', keywords: 'wallpaper background image theme' },
  { label: 'Accent Color', desc: 'Personalization > Colors', tab: 'personalization', keywords: 'accent color blue green' },
  { label: 'Taskbar alignment', desc: 'Personalization > Taskbar', tab: 'personalization', keywords: 'taskbar center left align' },
  { label: 'Display brightness & Night light', desc: 'System > Display', tab: 'system', keywords: 'brightness display screen night light' },
  { label: 'Sound & Volume', desc: 'System > Sound', tab: 'system', keywords: 'sound volume audio speaker' },
  { label: 'Storage & Local Disks', desc: 'System > Storage', tab: 'system', keywords: 'storage disk space c drive' },
  { label: 'Automatic Landscape Mode', desc: 'System > Display', tab: 'system', keywords: 'landscape rotate mobile phone' },
  { label: 'Bluetooth & Virtual Touchpad', desc: 'Bluetooth & devices', tab: 'bluetooth', keywords: 'bluetooth mouse touchpad cursor tap mobile' },
  { label: 'Wi-Fi & Airplane mode', desc: 'Network & internet', tab: 'network', keywords: 'wifi internet network airplane hotspot' },
  { label: 'Installed apps & Uninstall', desc: 'Apps > Installed apps', tab: 'apps', keywords: 'apps uninstall chrome notepad' },
  { label: 'User profile & Account name', desc: 'Accounts > Your info', tab: 'accounts', keywords: 'account profile name user lock' },
  { label: 'Language (English / Hindi) & Clock', desc: 'Time & language', tab: 'time', keywords: 'language hindi english time clock 24 hour' },
  { label: 'Game Mode & Game Bar', desc: 'Gaming', tab: 'gaming', keywords: 'gaming game mode xbox bar' },
  { label: 'Accessibility & Icon size', desc: 'Accessibility', tab: 'accessibility', keywords: 'accessibility vision icon size contrast' },
  { label: 'Windows Security & Privacy', desc: 'Privacy & security', tab: 'privacy', keywords: 'privacy security camera mic location' },
  { label: 'Windows Update & Reset PC', desc: 'Windows Update', tab: 'update', keywords: 'update recovery reset factory' },
];

export const SettingsApp: React.FC<SettingsProps> = ({ initialTab }) => {
  const {
    settings,
    updateSettings,
    activeWallpaperUrl,
    fsItems,
    installedApps,
    uninstallApp,
    openApp,
    setPowerState,
    touchpadOpen,
    setTouchpadOpen,
    isFullscreen,
    toggleFullscreen,
    resetSimulator,
    pushNotification,
  } = useOS();

  const [tab, setTab] = useState<SettingsTab>(() => normalizeInitialTab(initialTab));
  const [searchQuery, setSearchQuery] = useState('');
  const [appFilter, setAppFilter] = useState('');

  // Local interactive states for realistic Windows 11 settings controls
  const [gameMode, setGameMode] = useState(true);
  const [gameBar, setGameBar] = useState(true);
  const [hotspot, setHotspot] = useState(false);
  const [permLocation, setPermLocation] = useState(true);
  const [permCamera, setPermCamera] = useState(true);
  const [permMic, setPermMic] = useState(true);
  const [autoTime, setAutoTime] = useState(true);
  const [captions, setCaptions] = useState(false);
  const [pairedMouse, setPairedMouse] = useState(true);
  const [pairedBuds, setPairedBuds] = useState(false);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [lastChecked, setLastChecked] = useState('Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  const navItems: Array<{
    id: SettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
  }> = [
    { id: 'home', label: 'Home', icon: Home, color: 'text-sky-600 dark:text-sky-400' },
    { id: 'system', label: 'System', icon: Monitor, color: 'text-blue-600 dark:text-blue-400' },
    { id: 'bluetooth', label: 'Bluetooth & devices', icon: Bluetooth, color: 'text-indigo-600 dark:text-indigo-400' },
    { id: 'network', label: 'Network & internet', icon: Wifi, color: 'text-cyan-600 dark:text-cyan-400' },
    { id: 'personalization', label: 'Personalization', icon: Palette, color: 'text-violet-600 dark:text-violet-400' },
    { id: 'apps', label: 'Apps', icon: LayoutGrid, color: 'text-sky-600 dark:text-sky-400' },
    { id: 'accounts', label: 'Accounts', icon: User, color: 'text-blue-600 dark:text-blue-400' },
    { id: 'time', label: 'Time & language', icon: Globe, color: 'text-teal-600 dark:text-teal-400' },
    { id: 'gaming', label: 'Gaming', icon: Gamepad2, color: 'text-emerald-600 dark:text-emerald-400' },
    { id: 'accessibility', label: 'Accessibility', icon: Accessibility, color: 'text-sky-600 dark:text-sky-400' },
    { id: 'privacy', label: 'Privacy & security', icon: ShieldCheck, color: 'text-emerald-600 dark:text-emerald-400' },
    { id: 'update', label: 'Windows Update', icon: RefreshCw, color: 'text-blue-600 dark:text-blue-400' },
  ];

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SEARCH_INDEX.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  const installedAppObjects = useMemo(() => {
    const q = appFilter.trim().toLowerCase();
    return APP_CATALOG.filter(
      (a) => installedApps.includes(a.id) && (!q || a.name.toLowerCase().includes(q))
    );
  }, [appFilter, installedApps]);

  const handleCheckUpdates = () => {
    setCheckingUpdates(true);
    window.setTimeout(() => {
      setCheckingUpdates(false);
      const tStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastChecked(`Today, ${tStr}`);
      pushNotification('Windows Update', 'Your device is up to date (Windows 11, version 24H2).', 'settings');
    }, 1500);
  };

  const userInitial = (settings.userName || 'W').trim().charAt(0).toUpperCase();
  const userEmailSlug = `${(settings.userName || 'user').toLowerCase().replace(/[^a-z0-9]/g, '')}@outlook.com`;

  // Authentic Windows 11 Setting Card Row with On/Off label + fluent pill switch
  const SettingToggleCard = ({
    icon: Icon,
    title,
    desc,
    checked,
    onChange,
  }: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    desc: string;
    checked: boolean;
    onChange: () => void;
  }) => (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] px-4 py-3.5 transition-colors hover:bg-white dark:hover:bg-white/[0.06]">
      <div className="flex items-center gap-3.5 min-w-0">
        <Icon className="w-4 h-4 shrink-0 text-slate-600 dark:text-slate-300" />
        <div className="min-w-0">
          <div className="text-[13px] font-medium leading-snug">{title}</div>
          <div className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug">{desc}</div>
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="text-[11.5px] text-slate-600 dark:text-slate-300 w-6 text-right">
          {checked ? 'On' : 'Off'}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={onChange}
          className={`relative h-[20px] w-[40px] rounded-full border transition-colors ${
            checked
              ? 'border-transparent bg-win-accent'
              : 'border-slate-400 dark:border-slate-500 bg-transparent'
          }`}
        >
          <span
            className={`block h-3 w-3 rounded-full transition-transform ${
              checked
                ? 'translate-x-[22px] bg-white dark:bg-slate-950'
                : 'translate-x-[3px] bg-slate-600 dark:bg-slate-300'
            }`}
          />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-full bg-[#f3f3f3] dark:bg-[#202020] text-slate-900 dark:text-slate-100 select-none">
      {/* AUTHENTIC WINDOWS 11 LEFT NAVIGATION RAIL */}
      <aside className="flex w-[236px] shrink-0 flex-col border-r border-black/[0.06] dark:border-white/[0.07] bg-[#f3f3f3] dark:bg-[#202020] px-3 py-3">
        {/* Top User Profile Header (clickable -> Accounts) */}
        <button
          type="button"
          onClick={() => setTab('accounts')}
          className="mb-3 flex items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0078d4] to-[#005a9e] text-base font-bold text-white shadow-xs">
            {userInitial}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold leading-tight">
              {settings.userName}
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {userEmailSlug}
            </div>
          </div>
        </button>

        {/* "Find a setting" Search Box */}
        <div className="relative mb-3">
          <div className="flex items-center gap-2 rounded-md border border-slate-300/80 dark:border-white/12 border-b-slate-400 dark:border-b-white/30 bg-white dark:bg-[#2b2b2b] px-2.5 py-1.5 text-[12px] focus-within:border-b-2 focus-within:border-b-[var(--win-accent)]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find a setting"
              className="w-full bg-transparent outline-none placeholder:text-slate-500 dark:placeholder:text-slate-400"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          </div>

          {searchMatches.length > 0 && (
            <div className="win-acrylic win-window-shadow absolute left-0 right-0 top-full mt-1 z-40 rounded-lg border border-slate-300/70 dark:border-white/15 p-1">
              {searchMatches.map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => {
                    setTab(m.tab);
                    setSearchQuery('');
                  }}
                  className="flex w-full flex-col rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <span className="text-[12px] font-medium">{m.label}</span>
                  <span className="text-[10.5px] text-slate-500 dark:text-slate-400">{m.desc}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 12 Authentic Windows 11 Navigation Categories */}
        <nav className="win-scroll flex-1 space-y-0.5 overflow-y-auto pr-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-md px-3 py-2 text-[12.5px] transition-colors ${
                  active
                    ? 'bg-black/[0.06] dark:bg-white/[0.08] font-semibold text-slate-950 dark:text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-[var(--win-accent)]" />
                )}
                <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* MAIN CONTENT VIEWPORT */}
      <main className="win-scroll flex-1 overflow-y-auto px-6 py-5 sm:px-8 sm:py-6">
        <div className="mx-auto max-w-[820px] space-y-4">
          {/* 1. AUTHENTIC WINDOWS 11 HOME PAGE */}
          {tab === 'home' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Home</h1>

              {/* Top Device & Quick Status Hero Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4">
                <div className="flex items-center gap-4">
                  <div className="relative h-14 w-24 overflow-hidden rounded-md border-[3px] border-slate-800 dark:border-slate-600 shadow-sm">
                    <img
                      src={activeWallpaperUrl}
                      alt="PC screen"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/80 dark:bg-slate-900/80" />
                  </div>
                  <div>
                    <div className="text-[15px] font-semibold">WINDOWS11-PC</div>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400">
                      Windows 11 Pro · Version 24H2
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('accounts')}
                      className="mt-0.5 text-[11.5px] font-medium text-win-accent hover:underline"
                    >
                      Rename this PC
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => openApp('explorer', { folderId: 'root-onedrive' })}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                  >
                    <OneDriveIcon className="w-6 h-6 shrink-0" />
                    <div>
                      <div className="text-[12px] font-medium">OneDrive</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Cloud synced</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('update')}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                  >
                    <RefreshCw className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-[12px] font-medium">Windows Update</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Up to date</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* 2-Column Authentic Windows 11 Home Bento Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Recommended Settings Card */}
                <section className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4">
                  <div className="mb-1 text-[14px] font-semibold">Recommended settings</div>
                  <div className="mb-3 text-[11.5px] text-slate-500 dark:text-slate-400">
                    Recent and commonly used settings
                  </div>
                  <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {(
                      [
                        { label: 'Display & Brightness', icon: Monitor, target: 'system' },
                        { label: 'Sound & Volume', icon: Volume2, target: 'system' },
                        { label: 'Themes & Light/Dark mode', icon: Palette, target: 'personalization' },
                        { label: 'Installed apps', icon: LayoutGrid, target: 'apps' },
                        { label: 'Language & Region', icon: Globe, target: 'time' },
                      ] as const
                    ).map((row) => {
                      const RowIcon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={() => setTab(row.target)}
                          className="flex w-full items-center justify-between py-2.5 text-left text-[12.5px] hover:text-win-accent"
                        >
                          <span className="flex items-center gap-2.5">
                            <RowIcon className="w-4 h-4 opacity-75" />
                            <span>{row.label}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Personalize Your Device Card */}
                <section className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4 flex flex-col justify-between">
                  <div>
                    <div className="mb-1 text-[14px] font-semibold">Personalize your device</div>
                    <div className="mb-3 text-[11.5px] text-slate-500 dark:text-slate-400">
                      Choose a theme and color mode
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {WALLPAPERS.map((wp) => {
                        const active = !settings.customWallpaperUrl && settings.wallpaperId === wp.id;
                        return (
                          <button
                            key={wp.id}
                            type="button"
                            onClick={() => updateSettings({ wallpaperId: wp.id, customWallpaperUrl: null })}
                            className={`overflow-hidden rounded-lg border-2 transition-all ${
                              active ? 'border-[var(--win-accent)]' : 'border-transparent hover:border-slate-300'
                            }`}
                          >
                            <img
                              src={wp.url}
                              alt={wp.name}
                              referrerPolicy="no-referrer"
                              className="h-14 w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] dark:border-white/[0.08] pt-3">
                    <span className="text-[12px] font-medium">Color mode</span>
                    <div className="flex rounded-md border border-slate-300 dark:border-white/15 p-0.5 text-[11.5px]">
                      <button
                        type="button"
                        onClick={() => updateSettings({ theme: 'light' })}
                        className={`flex items-center gap-1 rounded px-2.5 py-0.5 ${
                          settings.theme === 'light'
                            ? 'bg-win-accent text-white font-medium'
                            : 'hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <Sun className="w-3 h-3" /> Light
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSettings({ theme: 'dark' })}
                        className={`flex items-center gap-1 rounded px-2.5 py-0.5 ${
                          settings.theme === 'dark'
                            ? 'bg-win-accent text-slate-950 font-medium'
                            : 'hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <Moon className="w-3 h-3" /> Dark
                      </button>
                    </div>
                  </div>
                </section>

                {/* Cloud & Local Storage Card */}
                <section className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-[14px] font-semibold">Storage</div>
                    <button
                      type="button"
                      onClick={() => setTab('system')}
                      className="text-[11.5px] font-medium text-win-accent hover:underline"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="text-[12px] text-slate-500 dark:text-slate-400 mb-2">
                    Local Disk (C:) · 99 GB used of 200 GB
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className="h-full w-[49.5%] rounded-full bg-win-accent" />
                  </div>
                  <div className="mt-2.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                    {fsItems.length} files & folders stored locally
                  </div>
                </section>

                {/* Bluetooth & Touch Devices Quick Card */}
                <section className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-[14px] font-semibold">Bluetooth & devices</div>
                    <button
                      type="button"
                      onClick={() => setTab('bluetooth')}
                      className="text-[11.5px] font-medium text-win-accent hover:underline"
                    >
                      All devices
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="flex items-center gap-2">
                      <Bluetooth className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>Bluetooth</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => updateSettings({ bluetooth: !settings.bluetooth })}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                        settings.bluetooth
                          ? 'bg-win-accent text-white dark:text-slate-950'
                          : 'bg-slate-200 dark:bg-white/10'
                      }`}
                    >
                      {settings.bluetooth ? 'On' : 'Off'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="flex items-center gap-2">
                      <MousePointer2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>Virtual Touchpad</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setTouchpadOpen((v) => !v)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                        touchpadOpen
                          ? 'bg-win-accent text-white dark:text-slate-950'
                          : 'bg-slate-200 dark:bg-white/10'
                      }`}
                    >
                      {touchpadOpen ? 'Active' : 'Open'}
                    </button>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* 2. SYSTEM */}
          {tab === 'system' && (
            <>
              <h1 className="font-display text-2xl font-semibold">System</h1>

              <div className="rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4 space-y-4">
                <div className="flex items-center gap-2 text-[13px] font-semibold">
                  <Monitor className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>Display & Sound</span>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-[12px]">
                    <span>Brightness</span>
                    <span className="tabular-nums font-medium">{settings.brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={35}
                    max={100}
                    value={settings.brightness}
                    onChange={(e) => updateSettings({ brightness: Number(e.target.value) })}
                    className="w-full accent-[var(--win-accent)]"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-[12px]">
                    <span>System Volume</span>
                    <span className="tabular-nums font-medium">{settings.volume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.volume}
                    onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
                    className="w-full accent-[var(--win-accent)]"
                  />
                </div>
              </div>

              <SettingToggleCard
                icon={Sun}
                title="Night light"
                desc="Use warmer colors to help block blue light"
                checked={settings.nightLight}
                onChange={() => updateSettings({ nightLight: !settings.nightLight })}
              />

              <SettingToggleCard
                icon={Smartphone}
                title="Automatic Landscape Desktop Mode"
                desc="Keep Windows 11 automatically in widescreen landscape on mobile phones"
                checked={settings.autoLandscape}
                onChange={() => updateSettings({ autoLandscape: !settings.autoLandscape })}
              />

              <SettingToggleCard
                icon={Maximize2}
                title="Fullscreen Display"
                desc="Expand desktop edge-to-edge on your screen"
                checked={isFullscreen}
                onChange={toggleFullscreen}
              />

              <SettingToggleCard
                icon={BatteryCharging}
                title="Battery saver"
                desc="Extend battery life by limiting background activity"
                checked={settings.batterySaver}
                onChange={() => updateSettings({ batterySaver: !settings.batterySaver })}
              />

              {/* Storage & About */}
              <div className="rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[13px] font-semibold">
                    <HardDrive className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>Storage</span>
                  </div>
                  <span className="text-[11.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {fsItems.length} virtual files & folders
                  </span>
                </div>
                <div className="space-y-2 text-[12px]">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Local Disk (C:)</span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">101 GB free of 200 GB</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="h-full w-[49.5%] bg-win-accent" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Local Disk (D:)</span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">389 GB free of 512 GB</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="h-full w-[24%] bg-win-accent" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4 space-y-1.5 text-[12px]">
                <div className="text-[13px] font-semibold mb-2">Device specifications</div>
                <div className="grid grid-cols-2 gap-y-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Device name</span>
                  <span className="font-medium">WINDOWS11-PC</span>
                  <span className="text-slate-500 dark:text-slate-400">Processor</span>
                  <span className="font-medium">Intel(R) Core(TM) i7-13700H @ 2.40GHz</span>
                  <span className="text-slate-500 dark:text-slate-400">Installed RAM</span>
                  <span className="font-medium">16.0 GB</span>
                  <span className="text-slate-500 dark:text-slate-400">Edition</span>
                  <span className="font-medium">Windows 11 Pro (Version 24H2)</span>
                </div>
              </div>
            </>
          )}

          {/* 3. BLUETOOTH & DEVICES */}
          {tab === 'bluetooth' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Bluetooth & devices</h1>

              <SettingToggleCard
                icon={Bluetooth}
                title="Bluetooth"
                desc={settings.bluetooth ? 'Discoverable as "WINDOWS11-PC"' : 'Turn on Bluetooth to connect wireless devices'}
                checked={settings.bluetooth}
                onChange={() => updateSettings({ bluetooth: !settings.bluetooth })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-3.5">
                  <div>
                    <div className="text-[13px] font-medium">Surface Precision Mouse</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {settings.bluetooth && pairedMouse ? 'Connected · Battery 92%' : 'Paired'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPairedMouse((p) => !p)}
                    className="rounded-md border border-slate-300 dark:border-white/15 px-2.5 py-1 text-[11.5px] hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    {pairedMouse ? 'Disconnect' : 'Connect'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-3.5">
                  <div>
                    <div className="text-[13px] font-medium">Wireless Earbuds Pro</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {settings.bluetooth && pairedBuds ? 'Connected audio · 84%' : 'Paired'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPairedBuds((p) => !p)}
                    className="rounded-md border border-slate-300 dark:border-white/15 px-2.5 py-1 text-[11.5px] hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    {pairedBuds ? 'Disconnect' : 'Connect'}
                  </button>
                </div>
              </div>

              <div className="pt-1 text-[13px] font-semibold">Touchpad, Mouse & Mobile</div>

              <SettingToggleCard
                icon={MousePointer2}
                title="Virtual Laptop Touchpad & Cursor"
                desc="Floating laptop trackpad with Windows arrow cursor, Left/Right click, and scroll"
                checked={touchpadOpen}
                onChange={() => setTouchpadOpen((v) => !v)}
              />

              <SettingToggleCard
                icon={Smartphone}
                title="Single-Tap Desktop Icons on Mobile"
                desc="Open desktop icons with a single tap on phone touchscreens"
                checked={settings.singleTapDesktop}
                onChange={() => updateSettings({ singleTapDesktop: !settings.singleTapDesktop })}
              />

              <SettingToggleCard
                icon={Sliders}
                title="Auto-Maximize New Windows on Mobile"
                desc="Automatically open apps full-width on compact phone screens"
                checked={settings.autoMaximizeMobile}
                onChange={() => updateSettings({ autoMaximizeMobile: !settings.autoMaximizeMobile })}
              />
            </>
          )}

          {/* 4. NETWORK & INTERNET */}
          {tab === 'network' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Network & internet</h1>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-win-accent-soft text-win-accent">
                    <Wifi className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold">
                      {settings.wifi && !settings.airplaneMode ? 'Home-Fiber-5G' : 'Not connected'}
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400">
                      {settings.wifi && !settings.airplaneMode
                        ? 'Private network · Connected, secured'
                        : 'Turn on Wi-Fi to browse the web'}
                    </div>
                  </div>
                </div>
                <span className="rounded-md bg-emerald-500/12 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 dark:text-emerald-300">
                  {settings.wifi && !settings.airplaneMode ? 'IPv4 · 192.168.1.104' : 'Offline'}
                </span>
              </div>

              <SettingToggleCard
                icon={Wifi}
                title="Wi-Fi"
                desc="Connect, manage known networks, metered network"
                checked={settings.wifi && !settings.airplaneMode}
                onChange={() => updateSettings({ wifi: !settings.wifi, airplaneMode: false })}
              />

              <SettingToggleCard
                icon={Plane}
                title="Airplane mode"
                desc="Stop all wireless communication"
                checked={settings.airplaneMode}
                onChange={() =>
                  updateSettings({
                    airplaneMode: !settings.airplaneMode,
                    wifi: settings.airplaneMode ? true : false,
                  })
                }
              />

              <SettingToggleCard
                icon={Smartphone}
                title="Mobile hotspot"
                desc="Share your internet connection with other devices"
                checked={hotspot}
                onChange={() => setHotspot((h) => !h)}
              />
            </>
          )}

          {/* 5. PERSONALIZATION */}
          {tab === 'personalization' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Personalization</h1>

              {/* Authentic Windows 11 Live Desktop Preview + Theme Strip */}
              <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4">
                <div className="relative h-36 overflow-hidden rounded-lg border border-slate-300 dark:border-white/15 shadow-sm">
                  <img
                    src={activeWallpaperUrl}
                    alt="Current desktop preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  {/* Mini live window preview */}
                  <div
                    className={`absolute left-4 top-4 h-16 w-28 rounded-md border p-2 shadow-md ${
                      settings.theme === 'dark'
                        ? 'border-white/15 bg-[#202020]/90 text-white'
                        : 'border-black/10 bg-white/90 text-slate-900'
                    }`}
                  >
                    <div className="h-1.5 w-10 rounded bg-[var(--win-accent)]" />
                    <div className="mt-2 h-1.5 w-16 rounded bg-current opacity-20" />
                    <div className="mt-1.5 h-1.5 w-12 rounded bg-current opacity-15" />
                  </div>
                  {/* Mini live taskbar preview */}
                  <div
                    className={`absolute inset-x-0 bottom-0 flex h-4 items-center gap-1 px-2 ${
                      settings.taskbarAlign === 'center' ? 'justify-center' : 'justify-start'
                    } ${settings.theme === 'dark' ? 'bg-[#1c1c1c]/90' : 'bg-white/85'}`}
                  >
                    <span className="h-2 w-2 rounded-[1px] bg-[#0078d4]" />
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  </div>
                </div>

                <div>
                  <div className="text-[13px] font-semibold mb-2">Select a theme to apply</div>
                  <div className="grid grid-cols-2 gap-2">
                    {WALLPAPERS.map((wp) => {
                      const selected = !settings.customWallpaperUrl && settings.wallpaperId === wp.id;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => updateSettings({ wallpaperId: wp.id, customWallpaperUrl: null })}
                          className={`group relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                            selected ? 'border-[var(--win-accent)]' : 'border-transparent hover:border-slate-300'
                          }`}
                        >
                          <img
                            src={wp.url}
                            alt={wp.name}
                            referrerPolicy="no-referrer"
                            className="h-14 w-full object-cover"
                          />
                          <div className="bg-black/60 px-2 py-0.5 text-[10.5px] font-medium text-white truncate">
                            {wp.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Choose your mode (Light / Dark) */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] px-4 py-3.5">
                <div className="flex items-center gap-3">
                  {settings.theme === 'light' ? (
                    <Sun className="w-4 h-4 text-amber-500" />
                  ) : (
                    <Moon className="w-4 h-4 text-sky-400" />
                  )}
                  <div>
                    <div className="text-[13px] font-medium">Choose your mode</div>
                    <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                      Switch Windows 11 between Light (White) and Dark mode
                    </div>
                  </div>
                </div>
                <div className="flex rounded-md border border-slate-300 dark:border-white/15 p-0.5 text-[12px]">
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'light' })}
                    className={`flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                      settings.theme === 'light'
                        ? 'bg-win-accent text-white'
                        : 'hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> Light
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'dark' })}
                    className={`flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                      settings.theme === 'dark'
                        ? 'bg-win-accent text-slate-950'
                        : 'hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" /> Dark
                  </button>
                </div>
              </div>

              {/* Accent Colors */}
              <div className="rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] px-4 py-3.5">
                <div className="mb-2.5 text-[13px] font-medium">Accent color</div>
                <div className="flex flex-wrap gap-2">
                  {ACCENT_PRESETS.map((ac) => {
                    const active = settings.accentId === ac.id;
                    const hex = settings.theme === 'dark' ? ac.darkHex : ac.lightHex;
                    return (
                      <button
                        key={ac.id}
                        type="button"
                        onClick={() => updateSettings({ accentId: ac.id })}
                        style={{ backgroundColor: hex }}
                        title={ac.name}
                        className="flex h-9 w-9 items-center justify-center rounded-md text-white dark:text-slate-950 shadow-xs transition-transform active:scale-95"
                      >
                        {active && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Taskbar Alignment & Desktop Icon Size */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] px-4 py-3.5">
                <div>
                  <div className="text-[13px] font-medium">Taskbar alignment</div>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    Center (Windows 11 default) or Left
                  </div>
                </div>
                <div className="flex rounded-md border border-slate-300 dark:border-white/15 p-0.5 text-[12px]">
                  {(['center', 'left'] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => updateSettings({ taskbarAlign: al })}
                      className={`rounded px-3 py-1 capitalize font-medium ${
                        settings.taskbarAlign === al ? 'bg-win-accent text-white dark:text-slate-950' : ''
                      }`}
                    >
                      {al}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] px-4 py-3.5">
                <div>
                  <div className="text-[13px] font-medium">Desktop icon size</div>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    Adjust icon scale on your Windows desktop
                  </div>
                </div>
                <div className="flex rounded-md border border-slate-300 dark:border-white/15 p-0.5 text-[12px]">
                  {(
                    [
                      { id: 'sm', label: 'Small' },
                      { id: 'md', label: 'Medium' },
                      { id: 'lg', label: 'Large' },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => updateSettings({ desktopIconSize: sz.id })}
                      className={`rounded px-2.5 py-1 font-medium ${
                        settings.desktopIconSize === sz.id ? 'bg-win-accent text-white dark:text-slate-950' : ''
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 6. APPS */}
          {tab === 'apps' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Apps &gt; Installed apps</h1>

              <div className="flex items-center gap-2 rounded-md border border-slate-300/80 dark:border-white/12 bg-white dark:bg-[#2b2b2b] px-3 py-1.5 text-[12.5px]">
                <Search className="w-4 h-4 opacity-60 shrink-0" />
                <input
                  type="text"
                  value={appFilter}
                  onChange={(e) => setAppFilter(e.target.value)}
                  placeholder="Search installed apps"
                  className="w-full bg-transparent outline-none"
                />
              </div>

              <div className="space-y-1.5">
                {installedAppObjects.map((app) => {
                  const isCore = ['explorer', 'settings', 'store', 'terminal', 'taskmgr'].includes(app.id);
                  return (
                    <div
                      key={app.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AppIcon appId={app.id} className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium">{app.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {app.category} · {app.sizeLabel}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openApp(app.id)}
                          className="flex items-center gap-1 rounded-md border border-slate-300 dark:border-white/15 px-2.5 py-1 text-[11.5px] hover:bg-black/5 dark:hover:bg-white/10"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open</span>
                        </button>
                        {!isCore && (
                          <button
                            type="button"
                            onClick={() => uninstallApp(app.id)}
                            className="flex items-center gap-1 rounded-md border border-rose-300 dark:border-rose-500/30 px-2.5 py-1 text-[11.5px] text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Uninstall</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* 7. ACCOUNTS */}
          {tab === 'accounts' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Accounts</h1>

              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0078d4] to-[#005a9e] text-2xl font-bold text-white shadow-sm">
                  {userInitial}
                </div>
                <div className="flex-1 min-w-[200px]">
                  <div className="text-lg font-semibold">{settings.userName}</div>
                  <div className="text-[12px] text-slate-500 dark:text-slate-400">
                    {userEmailSlug} · Administrator
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPowerState('locked')}
                  className="flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-white/15 px-3 py-1.5 text-[12px] font-medium hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock screen</span>
                </button>
              </div>

              <div className="rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4 space-y-2">
                <div className="text-[13px] font-medium">Display Name</div>
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                  Shown in Start menu, Lock screen, Settings, and Command Prompt path
                </div>
                <input
                  type="text"
                  value={settings.userName}
                  onChange={(e) => updateSettings({ userName: e.target.value })}
                  className="mt-1 w-full max-w-xs rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#2b2b2b] px-3 py-1.5 text-[13px] outline-none focus:border-[var(--win-accent)]"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <Cloud className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <div>
                    <div className="text-[13px] font-medium">Windows backup</div>
                    <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                      Settings, files, and installed apps are automatically saved locally
                    </div>
                  </div>
                </div>
                <span className="text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400">Active</span>
              </div>
            </>
          )}

          {/* 8. TIME & LANGUAGE */}
          {tab === 'time' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Time & language</h1>

              <div className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4">
                <div className="text-2xl font-semibold tabular-nums">
                  {new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: !settings.clock24h,
                  })}
                </div>
                <div className="text-[12px] text-slate-500 dark:text-slate-400">
                  {new Date().toLocaleDateString([], {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}{' '}
                  · (UTC+05:30) Chennai, Kolkata, Mumbai, New Delhi
                </div>
              </div>

              <div className="rounded-lg border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-4">
                <div className="text-[13px] font-medium mb-2.5">Windows display language / भाषा</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateSettings({ language: 'en' })}
                    className={`rounded-lg border px-3 py-2.5 text-[12.5px] font-medium ${
                      settings.language === 'en'
                        ? 'border-[var(--win-accent)] bg-win-accent-soft text-win-accent'
                        : 'border-slate-200 dark:border-white/10 hover:bg-black/4 dark:hover:bg-white/6'
                    }`}
                  >
                    English (United States)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ language: 'hi' })}
                    className={`rounded-lg border px-3 py-2.5 text-[12.5px] font-medium ${
                      settings.language === 'hi'
                        ? 'border-[var(--win-accent)] bg-win-accent-soft text-win-accent'
                        : 'border-slate-200 dark:border-white/10 hover:bg-black/4 dark:hover:bg-white/6'
                    }`}
                  >
                    हिन्दी (भारत)
                  </button>
                </div>
              </div>

              <SettingToggleCard
                icon={Globe}
                title="Set time automatically"
                desc="Sync clock with internet time server"
                checked={autoTime}
                onChange={() => setAutoTime((v) => !v)}
              />

              <SettingToggleCard
                icon={Sparkles}
                title="24-hour clock format"
                desc="Display time in 24-hour format on the taskbar and lock screen"
                checked={settings.clock24h}
                onChange={() => updateSettings({ clock24h: !settings.clock24h })}
              />
            </>
          )}

          {/* 9. GAMING */}
          {tab === 'gaming' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Gaming</h1>
              <SettingToggleCard
                icon={Gamepad2}
                title="Game Mode"
                desc="Optimize your PC for play by turning background tasks off"
                checked={gameMode}
                onChange={() => setGameMode((v) => !v)}
              />
              <SettingToggleCard
                icon={Monitor}
                title="Xbox Game Bar"
                desc="Record game clips, screenshots, and monitor FPS performance"
                checked={gameBar}
                onChange={() => setGameBar((v) => !v)}
              />
            </>
          )}

          {/* 10. ACCESSIBILITY */}
          {tab === 'accessibility' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Accessibility</h1>
              <SettingToggleCard
                icon={Sun}
                title="Night light (Eye comfort)"
                desc="Reduce blue light emission with warmer screen colors"
                checked={settings.nightLight}
                onChange={() => updateSettings({ nightLight: !settings.nightLight })}
              />
              <SettingToggleCard
                icon={Accessibility}
                title="Live captions"
                desc="Generate real-time captions for spoken audio"
                checked={captions}
                onChange={() => setCaptions((v) => !v)}
              />
              <SettingToggleCard
                icon={Smartphone}
                title="Single-tap touch accessibility"
                desc="Open desktop items with a single tap on mobile screens"
                checked={settings.singleTapDesktop}
                onChange={() => updateSettings({ singleTapDesktop: !settings.singleTapDesktop })}
              />
            </>
          )}

          {/* 11. PRIVACY & SECURITY */}
          {tab === 'privacy' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Privacy & security</h1>

              <div className="flex items-center gap-3.5 rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-4">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div>
                  <div className="text-[14px] font-semibold">Windows Security</div>
                  <div className="text-[12px] text-slate-600 dark:text-slate-300">
                    Virus & threat protection, firewall, and device security — No actions needed.
                  </div>
                </div>
              </div>

              <div className="pt-1 text-[13px] font-semibold">App permissions</div>

              <SettingToggleCard
                icon={MapPin}
                title="Location services"
                desc="Allow apps like Weather and Maps to access your region"
                checked={permLocation}
                onChange={() => setPermLocation((v) => !v)}
              />
              <SettingToggleCard
                icon={Camera}
                title="Camera access"
                desc="Let desktop and store apps request camera access"
                checked={permCamera}
                onChange={() => setPermCamera((v) => !v)}
              />
              <SettingToggleCard
                icon={Mic}
                title="Microphone access"
                desc="Let desktop apps request microphone access"
                checked={permMic}
                onChange={() => setPermMic((v) => !v)}
              />
            </>
          )}

          {/* 12. WINDOWS UPDATE & RECOVERY */}
          {tab === 'update' && (
            <>
              <h1 className="font-display text-2xl font-semibold">Windows Update</h1>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.045] p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                    <RefreshCw className={`w-6 h-6 ${checkingUpdates ? 'animate-spin' : ''}`} />
                  </div>
                  <div>
                    <div className="text-[16px] font-semibold">
                      {checkingUpdates ? 'Checking for updates...' : "You're up to date"}
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400">
                      Last checked: {lastChecked} · Windows 11, version 24H2
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={checkingUpdates}
                  onClick={handleCheckUpdates}
                  className="rounded-md bg-win-accent px-4 py-2 text-[12.5px] font-medium text-white dark:text-slate-950 disabled:opacity-60"
                >
                  Check for updates
                </button>
              </div>

              <div className="rounded-xl border border-rose-500/25 bg-rose-500/6 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[13.5px] font-semibold text-rose-700 dark:text-rose-400">
                    Recovery · Reset this PC
                  </div>
                  <div className="text-[11.5px] text-slate-600 dark:text-slate-300">
                    Restore factory default wallpapers, settings, and sample files
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetSimulator}
                  className="flex items-center gap-1.5 rounded-md bg-rose-600 px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-rose-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset PC</span>
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
