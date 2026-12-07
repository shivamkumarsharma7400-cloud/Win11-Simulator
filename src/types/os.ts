export type AppId =
  | 'explorer'
  | 'edge'
  | 'notepad'
  | 'calculator'
  | 'terminal'
  | 'paint'
  | 'photos'
  | 'settings'
  | 'store'
  | 'clock'
  | 'game2048'
  | 'codestudio'
  | 'taskmgr';

export type SnapZone =
  | 'none'
  | 'left'
  | 'right'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'left-wide'
  | 'right-narrow';

export interface WindowPayload {
  fileId?: string;
  folderId?: string;
  initialUrl?: string;
  settingsTab?: string;
}

export interface WindowInstance {
  id: string;
  appId: AppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  snapZone: SnapZone;
  payload?: WindowPayload;
}

export type FSItemType = 'folder' | 'text' | 'image' | 'code' | 'shortcut';

export interface FSItem {
  id: string;
  parentId: string | null;
  name: string;
  type: FSItemType;
  content?: string;
  imageUrl?: string;
  createdAt: number;
  updatedAt: number;
  sizeBytes: number;
  inTrash?: boolean;
  originalParentId?: string | null;
  isSystem?: boolean;
}

export interface AppMeta {
  id: AppId;
  name: string;
  nameHi: string;
  description: string;
  category: 'System' | 'Productivity' | 'Utilities' | 'Creative' | 'Entertainment' | 'Developer';
  defaultWidth: number;
  defaultHeight: number;
  pinnedToTaskbar?: boolean;
  pinnedToStart?: boolean;
  showOnDesktop?: boolean;
  preinstalled?: boolean;
  sizeLabel: string;
  rating: string;
}

export interface WallpaperItem {
  id: string;
  name: string;
  url: string;
  fallbackGradient: string;
  mode: 'light' | 'dark' | 'both';
}

export interface AccentPreset {
  id: string;
  name: string;
  lightHex: string;
  darkHex: string;
}

export type UILanguage = 'en' | 'hi';

export type PowerState = 'desktop' | 'locked' | 'sleeping' | 'restarting' | 'shutdown';

export interface OSNotification {
  id: string;
  title: string;
  message: string;
  appId?: AppId;
  timestamp: number;
  read?: boolean;
}

export interface OSSettings {
  theme: 'light' | 'dark';
  wallpaperId: string;
  customWallpaperUrl: string | null;
  accentId: string;
  brightness: number; // 35 - 100
  volume: number; // 0 - 100
  nightLight: boolean;
  wifi: boolean;
  bluetooth: boolean;
  airplaneMode: boolean;
  batterySaver: boolean;
  taskbarAlign: 'center' | 'left';
  language: UILanguage;
  clock24h: boolean;
  desktopIconSize: 'sm' | 'md' | 'lg';
  desktopSortBy: 'name' | 'size' | 'type' | 'date';
  desktopSortAsc: boolean;
  showDesktopIcons: boolean;
  autoArrangeIcons: boolean;
  singleTapDesktop: boolean;
  autoMaximizeMobile: boolean;
  autoLandscape: boolean;
  userName: string;
}

export interface ContextMenuState {
  x: number;
  y: number;
  type: 'desktop' | 'icon';
  targetId?: string;
}
