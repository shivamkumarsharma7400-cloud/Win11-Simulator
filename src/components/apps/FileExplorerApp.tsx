import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderPlus,
  FilePlus,
  Trash2,
  RotateCcw,
  LayoutGrid,
  List,
  Search,
  ChevronRight,
  ChevronDown,
  Pencil,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCw,
  Home,
  Plus,
  X,
  Scissors,
  Copy,
  ClipboardPaste,
  Share2,
  ArrowUpDown,
  Eye,
  Pin,
  PanelRight,
  Image as ImageIcon,
  FileCode2,
  Link2,
  Star,
  Check,
  Info,
  FolderOpen,
  Wifi,
  Laptop,
  Rows3,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import {
  AppIcon,
  DriveIcon,
  FolderIcon,
  NetworkIcon,
  OneDriveIcon,
  RecycleBinIcon,
  SpecialFolderIcon,
  SpecialFolderKind,
  TextFileIcon,
  ThisPCIcon,
} from '../AppIcons';
import { FSItem } from '../../types/os';

interface FileExplorerProps {
  initialFolderId?: string;
}

type SpecialLocation = 'home' | 'gallery' | 'this-pc' | 'network' | 'recycle-bin' | string;
type ViewLayout = 'xl' | 'lg' | 'md' | 'sm' | 'list' | 'details';
type SortField = 'name' | 'date' | 'type' | 'size';

interface ExplorerTab {
  id: string;
  history: SpecialLocation[];
  histIdx: number;
}

interface ClipboardState {
  mode: 'cut' | 'copy';
  itemId: string;
}

interface ExplorerContextMenu {
  x: number;
  y: number;
  itemId?: string;
}

const THIS_PC_FOLDER_SPECS: Array<{ id: string; label: string; kind: SpecialFolderKind }> = [
  { id: 'root-3d', label: '3D Objects', kind: '3d-objects' },
  { id: 'root-desktop', label: 'Desktop', kind: 'desktop' },
  { id: 'root-documents', label: 'Documents', kind: 'documents' },
  { id: 'root-downloads', label: 'Downloads', kind: 'downloads' },
  { id: 'root-music', label: 'Music', kind: 'music' },
  { id: 'root-pictures', label: 'Pictures', kind: 'pictures' },
  { id: 'root-videos', label: 'Videos', kind: 'videos' },
];

const QUICK_ACCESS_SPECS: Array<{ id: string; label: string; kind: SpecialFolderKind }> = [
  { id: 'root-desktop', label: 'Desktop', kind: 'desktop' },
  { id: 'root-downloads', label: 'Downloads', kind: 'downloads' },
  { id: 'root-documents', label: 'Documents', kind: 'documents' },
  { id: 'root-pictures', label: 'Pictures', kind: 'pictures' },
  { id: 'root-music', label: 'Music', kind: 'music' },
  { id: 'root-videos', label: 'Videos', kind: 'videos' },
];

const SPECIAL_FOLDER_KIND_MAP: Record<string, SpecialFolderKind> = {
  'root-3d': '3d-objects',
  'root-desktop': 'desktop',
  'root-documents': 'documents',
  'root-downloads': 'downloads',
  'root-music': 'music',
  'root-pictures': 'pictures',
  'root-videos': 'videos',
  'root-code': 'projects',
};

function getItemTypeLabel(item: FSItem): string {
  if (item.id === 'drive-c' || item.id === 'drive-d') return 'Local Disk';
  if (item.type === 'folder') return 'File folder';
  if (item.type === 'text') return 'Text Document';
  if (item.type === 'image') return 'Image File';
  if (item.type === 'code') return 'HTML Document';
  if (item.type === 'shortcut') return 'Shortcut';
  return 'File';
}

function formatBytes(b: number, isFolder = false): string {
  if (isFolder && b === 0) return '';
  if (b === 0) return '0 KB';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  return `${d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' })} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function getUniqueName(existingNames: string[], base: string, ext = ''): string {
  const lower = new Set(existingNames.map((n) => n.toLowerCase()));
  const first = `${base}${ext}`;
  if (!lower.has(first.toLowerCase())) return first;
  let n = 2;
  while (lower.has(`${base} (${n})${ext}`.toLowerCase())) {
    n += 1;
  }
  return `${base} (${n})${ext}`;
}

export const FileExplorerApp: React.FC<FileExplorerProps> = ({ initialFolderId }) => {
  const {
    fsItems,
    createFSItem,
    updateFSItem,
    moveToTrash,
    restoreFromTrash,
    deletePermanently,
    emptyTrash,
    openFSItem,
    pushNotification,
  } = useOS();

  const initialLoc: SpecialLocation = initialFolderId || 'this-pc';
  const [tabs, setTabs] = useState<ExplorerTab[]>(() => [
    { id: 'exp-tab-1', history: [initialLoc], histIdx: 0 },
  ]);
  const [activeTabId, setActiveTabId] = useState('exp-tab-1');

  const [viewLayout, setViewLayout] = useState<ViewLayout>('md');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [clipboard, setClipboard] = useState<ClipboardState | null>(null);
  const [showDetailsPane, setShowDetailsPane] = useState(false);
  const [refreshFlash, setRefreshFlash] = useState(false);

  // Collapsible sections in sidebar & This PC
  const [quickAccessOpen, setQuickAccessOpen] = useState(true);
  const [thisPcTreeOpen, setThisPcTreeOpen] = useState(true);
  const [foldersSectionOpen, setFoldersSectionOpen] = useState(true);
  const [drivesSectionOpen, setDrivesSectionOpen] = useState(true);

  // Command bar dropdowns & in-window context menu
  const [openDropdown, setOpenDropdown] = useState<'new' | 'sort' | 'view' | null>(null);
  const [ctxMenu, setCtxMenu] = useState<ExplorerContextMenu | null>(null);
  const [ctxSubmenu, setCtxSubmenu] = useState<'new' | 'view' | 'sort' | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const renameStartedAtRef = useRef<number>(0);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const location = activeTab.history[activeTab.histIdx] || 'this-pc';

  const closeMenus = useCallback(() => {
    setOpenDropdown(null);
    setCtxMenu(null);
    setCtxSubmenu(null);
  }, []);

  // Auto-focus & select filename (before extension) when renaming
  useEffect(() => {
    if (!renamingId) return;
    const raf = window.requestAnimationFrame(() => {
      const el = renameInputRef.current;
      if (!el) return;
      el.focus();
      const dotIdx = el.value.lastIndexOf('.');
      if (dotIdx > 0) el.setSelectionRange(0, dotIdx);
      else el.select();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [renamingId]);

  const navigateTo = useCallback(
    (nextLoc: SpecialLocation) => {
      closeMenus();
      setSearch('');
      setSelectedId(null);
      setRenamingId(null);
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== activeTab.id) return tab;
          const cur = tab.history[tab.histIdx];
          if (cur === nextLoc) return tab;
          const nextHist = [...tab.history.slice(0, tab.histIdx + 1), nextLoc];
          return { ...tab, history: nextHist, histIdx: nextHist.length - 1 };
        })
      );
    },
    [activeTab.id, closeMenus]
  );

  const goBack = () => {
    if (activeTab.histIdx <= 0) return;
    closeMenus();
    setSelectedId(null);
    setTabs((prev) =>
      prev.map((tab) => (tab.id === activeTab.id ? { ...tab, histIdx: tab.histIdx - 1 } : tab))
    );
  };

  const goForward = () => {
    if (activeTab.histIdx >= activeTab.history.length - 1) return;
    closeMenus();
    setSelectedId(null);
    setTabs((prev) =>
      prev.map((tab) => (tab.id === activeTab.id ? { ...tab, histIdx: tab.histIdx + 1 } : tab))
    );
  };

  const goUp = () => {
    if (location === 'this-pc' || location === 'home') return;
    if (location === 'gallery' || location === 'network' || location === 'recycle-bin') {
      navigateTo('this-pc');
      return;
    }
    const cur = fsItems.find((i) => i.id === location);
    if (cur?.parentId) navigateTo(cur.parentId);
    else navigateTo('this-pc');
  };

  const addNewTab = () => {
    const id = `exp_tab_${Date.now()}`;
    setTabs((prev) => [...prev, { id, history: ['this-pc'], histIdx: 0 }]);
    setActiveTabId(id);
    setSelectedId(null);
    closeMenus();
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      navigateTo('this-pc');
      return;
    }
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) setActiveTabId(remaining[remaining.length - 1].id);
  };

  const triggerRefresh = () => {
    closeMenus();
    setRefreshFlash(true);
    window.setTimeout(() => setRefreshFlash(false), 140);
  };

  const getLocationTitle = useCallback(
    (loc: SpecialLocation): string => {
      if (loc === 'this-pc') return 'This PC';
      if (loc === 'home') return 'Home';
      if (loc === 'gallery') return 'Gallery';
      if (loc === 'network') return 'Network';
      if (loc === 'recycle-bin') return 'Recycle Bin';
      return fsItems.find((i) => i.id === loc)?.name || 'Folder';
    },
    [fsItems]
  );

  // Full breadcrumb chain (e.g., This PC > Local Disk (C:) > Windows > System32)
  const breadcrumbs = useMemo(() => {
    if (location === 'this-pc') return [{ id: 'this-pc', label: 'This PC' }];
    if (location === 'home') return [{ id: 'home', label: 'Home' }];
    if (location === 'gallery') return [{ id: 'gallery', label: 'Gallery' }];
    if (location === 'network') return [{ id: 'network', label: 'Network' }];
    if (location === 'recycle-bin') return [{ id: 'recycle-bin', label: 'Recycle Bin' }];

    const chain: Array<{ id: string; label: string }> = [];
    let cursor = fsItems.find((i) => i.id === location);
    let safety = 0;
    while (cursor && safety < 12) {
      chain.unshift({ id: cursor.id, label: cursor.name });
      cursor = cursor.parentId ? fsItems.find((i) => i.id === cursor!.parentId) : undefined;
      safety += 1;
    }
    return [{ id: 'this-pc', label: 'This PC' }, ...chain];
  }, [fsItems, location]);

  const trashCount = useMemo(() => fsItems.filter((i) => i.inTrash).length, [fsItems]);

  // Compute visible items for folder/search/gallery/recycle-bin views
  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list: FSItem[] = [];

    if (q) {
      // Search inside current folder, or across entire PC if in Home / This PC
      const searchEverywhere = location === 'this-pc' || location === 'home' || location === 'gallery';
      list = fsItems.filter((i) => {
        if (i.inTrash) return false;
        if (!searchEverywhere && i.parentId !== location) return false;
        return i.name.toLowerCase().includes(q);
      });
    } else if (location === 'recycle-bin') {
      list = fsItems.filter((i) => i.inTrash);
    } else if (location === 'gallery') {
      list = fsItems.filter((i) => !i.inTrash && i.type === 'image');
    } else if (location === 'home') {
      list = fsItems
        .filter((i) => !i.inTrash && i.type !== 'folder')
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 10);
    } else if (location === 'this-pc' || location === 'network') {
      list = [];
    } else {
      list = fsItems.filter((i) => i.parentId === location && !i.inTrash);
    }

    const dir = sortAsc ? 1 : -1;
    return [...list].sort((a, b) => {
      if (a.type === 'folder' && b.type !== 'folder') return -1;
      if (a.type !== 'folder' && b.type === 'folder') return 1;
      if (sortField === 'date') return (a.updatedAt - b.updatedAt) * dir;
      if (sortField === 'size') return (a.sizeBytes - b.sizeBytes) * dir;
      if (sortField === 'type') return getItemTypeLabel(a).localeCompare(getItemTypeLabel(b)) * dir;
      return a.name.localeCompare(b.name) * dir;
    });
  }, [fsItems, location, search, sortAsc, sortField]);

  const selectedItem = useMemo(
    () => fsItems.find((i) => i.id === selectedId) || null,
    [fsItems, selectedId]
  );

  const canCreateHere =
    location !== 'recycle-bin' && location !== 'network' && location !== 'gallery';

  const resolveWritableParent = () => {
    if (location === 'this-pc' || location === 'home') return 'root-documents';
    return location;
  };

  const startRenameForItem = useCallback((item: FSItem) => {
    if (item.isSystem) return;
    renameStartedAtRef.current = Date.now();
    setSelectedId(item.id);
    setRenamingId(item.id);
    setRenameVal(item.name);
    closeMenus();
  }, [closeMenus]);

  const commitRename = useCallback(() => {
    if (!renamingId) return;
    if (Date.now() - renameStartedAtRef.current < 120) {
      renameInputRef.current?.focus();
      return;
    }
    const target = fsItems.find((i) => i.id === renamingId);
    const cleaned = renameVal.trim().replace(/[\\/:*?"<>|]/g, '');
    if (target && cleaned && cleaned !== target.name) {
      updateFSItem(target.id, { name: cleaned });
    }
    setRenamingId(null);
  }, [fsItems, renameVal, renamingId, updateFSItem]);

  const createNewInCurrentDir = (kind: 'folder' | 'text' | 'bitmap' | 'html' | 'shortcut') => {
    closeMenus();
    const targetParent = resolveWritableParent();
    const siblingNames = fsItems
      .filter((i) => i.parentId === targetParent && !i.inTrash)
      .map((i) => i.name);

    let created: FSItem;
    if (kind === 'folder') {
      created = createFSItem(targetParent, getUniqueName(siblingNames, 'New folder'), 'folder');
    } else if (kind === 'shortcut') {
      created = createFSItem(
        targetParent,
        getUniqueName(siblingNames, 'New Shortcut'),
        'shortcut',
        'chrome://newtab'
      );
    } else if (kind === 'bitmap') {
      created = createFSItem(
        targetParent,
        getUniqueName(siblingNames, 'New Bitmap Image', '.bmp'),
        'image',
        '',
        '/src/assets/images/win11_bloom_light_1796587283058.jpg'
      );
    } else if (kind === 'html') {
      created = createFSItem(
        targetParent,
        getUniqueName(siblingNames, 'New Web Page', '.html'),
        'code',
        '<!DOCTYPE html>\n<html>\n<body>\n  <h1>Hello from Windows 11</h1>\n</body>\n</html>'
      );
    } else {
      created = createFSItem(
        targetParent,
        getUniqueName(siblingNames, 'New Text Document', '.txt'),
        'text',
        ''
      );
    }

    if (location !== targetParent) {
      navigateTo(targetParent);
    }
    window.setTimeout(() => startRenameForItem(created), 20);
  };

  const handlePaste = useCallback(() => {
    if (!clipboard || !canCreateHere) return;
    const source = fsItems.find((i) => i.id === clipboard.itemId && !i.inTrash);
    if (!source) {
      setClipboard(null);
      return;
    }
    const targetParent = resolveWritableParent();
    if (source.id === targetParent) return;

    if (clipboard.mode === 'cut') {
      if (source.isSystem) return;
      updateFSItem(source.id, { parentId: targetParent });
      setClipboard(null);
      setSelectedId(source.id);
    } else {
      const siblingNames = fsItems
        .filter((i) => i.parentId === targetParent && !i.inTrash)
        .map((i) => i.name);
      const dot = source.name.lastIndexOf('.');
      const base = dot > 0 ? source.name.slice(0, dot) : source.name;
      const ext = dot > 0 ? source.name.slice(dot) : '';
      const copyName = getUniqueName(siblingNames, `${base} - Copy`, ext);
      const dup = createFSItem(targetParent, copyName, source.type, source.content, source.imageUrl);
      setSelectedId(dup.id);
    }
    closeMenus();
  }, [canCreateHere, clipboard, closeMenus, createFSItem, fsItems, updateFSItem]);

  const handleOpenItem = (item: FSItem) => {
    if (item.inTrash) return;
    if (item.type === 'folder') {
      navigateTo(item.id);
    } else {
      openFSItem(item);
    }
  };

  const renderFileItemIcon = (item: FSItem, sizeClass: string) => {
    const specialKind = SPECIAL_FOLDER_KIND_MAP[item.id];
    if (item.id === 'drive-c') return <DriveIcon isSystem className={sizeClass} />;
    if (item.id === 'drive-d') return <DriveIcon className={sizeClass} />;
    if (item.id === 'root-onedrive') return <OneDriveIcon className={sizeClass} />;
    if (specialKind) return <SpecialFolderIcon kind={specialKind} className={sizeClass} />;
    if (item.type === 'folder') return <FolderIcon className={sizeClass} />;
    if (item.type === 'shortcut') {
      return (
        <div className="relative inline-flex items-center justify-center">
          <AppIcon appId="edge" className={sizeClass} />
          <span className="absolute -bottom-0.5 -left-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-[3px] bg-white text-[#0067c0] shadow-xs">
            <Link2 className="h-2.5 w-2.5" />
          </span>
        </div>
      );
    }
    if (item.type === 'image' && item.imageUrl) {
      return (
        <img
          src={item.imageUrl}
          alt={item.name}
          referrerPolicy="no-referrer"
          className={`${sizeClass} rounded object-cover border border-slate-300/70 dark:border-white/15`}
        />
      );
    }
    return <TextFileIcon className={sizeClass} />;
  };

  const renderLocationSmallIcon = (loc: SpecialLocation) => {
    if (loc === 'this-pc') return <ThisPCIcon className="w-3.5 h-3.5 shrink-0" />;
    if (loc === 'home') return <Home className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />;
    if (loc === 'gallery') return <ImageIcon className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />;
    if (loc === 'network') return <NetworkIcon className="w-3.5 h-3.5 shrink-0" />;
    if (loc === 'recycle-bin') return <RecycleBinIcon className="w-3.5 h-3.5 shrink-0" hasItems={trashCount > 0} />;
    if (loc === 'drive-c') return <DriveIcon isSystem className="w-4 h-4 shrink-0" />;
    if (loc === 'drive-d') return <DriveIcon className="w-4 h-4 shrink-0" />;
    if (loc === 'root-onedrive') return <OneDriveIcon className="w-3.5 h-3.5 shrink-0" />;
    const kind = SPECIAL_FOLDER_KIND_MAP[loc];
    if (kind) return <SpecialFolderIcon kind={kind} className="w-3.5 h-3.5 shrink-0" />;
    return <FolderIcon className="w-3.5 h-3.5 shrink-0" />;
  };

  const openExplorerContextMenu = (e: React.MouseEvent, itemId?: string) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenDropdown(null);
    setCtxSubmenu(null);
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    // Scale-independent relative coords inside the File Explorer window
    const relX = ((e.clientX - rect.left) / rect.width) * containerRef.current!.offsetWidth;
    const relY = ((e.clientY - rect.top) / rect.height) * containerRef.current!.offsetHeight;
    const maxW = containerRef.current!.offsetWidth - 210;
    const maxH = containerRef.current!.offsetHeight - 230;
    setCtxMenu({
      x: Math.max(8, Math.min(relX, maxW)),
      y: Math.max(8, Math.min(relY, maxH)),
      itemId,
    });
    if (itemId) setSelectedId(itemId);
  };

  // Keyboard shortcuts when File Explorer is focused
  const handleContainerKeyDown = (e: React.KeyboardEvent) => {
    if (renamingId) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === 'F2' && selectedItem && !selectedItem.isSystem) {
      e.preventDefault();
      startRenameForItem(selectedItem);
    } else if (e.key === 'Delete' && selectedItem && !selectedItem.isSystem && !selectedItem.inTrash) {
      e.preventDefault();
      moveToTrash(selectedItem.id);
      setSelectedId(null);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      goUp();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedItem && !selectedItem.inTrash) {
      e.preventDefault();
      setClipboard({ mode: 'copy', itemId: selectedItem.id });
    } else if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === 'x' &&
      selectedItem &&
      !selectedItem.isSystem &&
      !selectedItem.inTrash
    ) {
      e.preventDefault();
      setClipboard({ mode: 'cut', itemId: selectedItem.id });
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboard) {
      e.preventDefault();
      handlePaste();
    }
  };

  const handleSortClick = (field: SortField) => {
    if (sortField === field) setSortAsc((prev) => !prev);
    else {
      setSortField(field);
      setSortAsc(field !== 'date');
    }
    closeMenus();
  };

  const statusItemCount =
    location === 'this-pc' && !search.trim()
      ? 9
      : location === 'network' && !search.trim()
        ? 2
        : visibleItems.length;

  const gridConfig = useMemo(() => {
    if (viewLayout === 'xl') return { cols: 'grid-cols-3 sm:grid-cols-4', icon: 'w-16 h-16', text: 'text-xs' };
    if (viewLayout === 'lg') return { cols: 'grid-cols-4 sm:grid-cols-5', icon: 'w-12 h-12', text: 'text-[11.5px]' };
    if (viewLayout === 'sm') return { cols: 'grid-cols-5 sm:grid-cols-6', icon: 'w-7 h-7', text: 'text-[11px]' };
    return { cols: 'grid-cols-4 sm:grid-cols-5', icon: 'w-10 h-10', text: 'text-[11.5px]' };
  }, [viewLayout]);

  const ctxItem = ctxMenu?.itemId ? fsItems.find((i) => i.id === ctxMenu.itemId) || null : null;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleContainerKeyDown}
      onClick={closeMenus}
      className="relative flex h-full flex-col bg-[#f9fafc] dark:bg-[#191919] text-slate-900 dark:text-slate-100 outline-none select-none"
    >
      {/* ROW 1: Authentic Windows 11 File Explorer Tab Strip */}
      <div className="flex items-end gap-1 overflow-x-auto no-scrollbar border-b border-slate-200/90 dark:border-white/10 bg-[#eef3f9] dark:bg-[#202020] px-2 pt-1.5">
        {tabs.map((tab) => {
          const loc = tab.history[tab.histIdx] || 'this-pc';
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              onClick={() => {
                setActiveTabId(tab.id);
                setSelectedId(null);
                closeMenus();
              }}
              className={`group flex h-[30px] max-w-[195px] min-w-[118px] cursor-pointer items-center justify-between gap-2 rounded-t-[8px] px-2.5 text-[11.5px] transition-colors ${
                isActive
                  ? 'bg-white dark:bg-[#2c2c2c] font-medium text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/8'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {renderLocationSmallIcon(loc)}
                <span className="truncate">{getLocationTitle(loc)}</span>
              </div>
              <button
                type="button"
                aria-label="Close tab"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className="rounded p-0.5 opacity-65 hover:bg-black/10 dark:hover:bg-white/15 hover:opacity-100"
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
          className="mb-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-black/8 dark:hover:bg-white/10"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* ROW 2: Authentic Windows 11 Navigation + Interactive Breadcrumb Address Bar + Search */}
      <div className="flex items-center gap-1.5 border-b border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#2c2c2c] px-2.5 py-1.5">
        <button
          type="button"
          onClick={goBack}
          disabled={activeTab.histIdx <= 0}
          aria-label="Back"
          title="Back"
          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={goForward}
          disabled={activeTab.histIdx >= activeTab.history.length - 1}
          aria-label="Forward"
          title="Forward"
          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={goUp}
          disabled={location === 'this-pc' || location === 'home'}
          aria-label="Up"
          title="Up one level"
          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={triggerRefresh}
          aria-label="Refresh"
          title="Refresh"
          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>

        {/* Interactive Windows 11 Breadcrumb Address Bar */}
        <div className="flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar rounded-md border border-slate-200 dark:border-white/12 bg-[#f5f7fa] dark:bg-[#202020] px-2.5 py-1 text-[12px] min-w-0">
          {renderLocationSmallIcon(location)}
          <div className="flex items-center gap-0.5 min-w-0">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.id}>
                {idx > 0 && <ChevronRight className="w-3 h-3 opacity-45 shrink-0" />}
                <button
                  type="button"
                  onClick={() => navigateTo(crumb.id)}
                  className={`rounded px-1.5 py-0.5 whitespace-nowrap hover:bg-black/6 dark:hover:bg-white/10 ${
                    idx === breadcrumbs.length - 1 ? 'font-medium' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {crumb.label}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Search Box */}
        <div className="flex w-44 sm:w-52 items-center gap-1.5 rounded-md border border-slate-200 dark:border-white/12 bg-[#f5f7fa] dark:bg-[#202020] px-2.5 py-1 text-[12px] focus-within:border-[#0067c0] dark:focus-within:border-[#4cc2ff]">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${getLocationTitle(location)}`}
            className="w-full bg-transparent outline-none placeholder:text-slate-400"
          />
          {search ? (
            <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
              <X className="w-3.5 h-3.5 opacity-60" />
            </button>
          ) : (
            <Search className="w-3.5 h-3.5 opacity-55 shrink-0" />
          )}
        </div>
      </div>

      {/* ROW 3: Authentic Windows 11 Command Bar (+ New ▾ | Cut Copy Paste Rename Share Delete | Sort ▾ | View ▾ | Details) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-20 flex items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/10 bg-[#f6f8fb] dark:bg-[#242424] px-2.5 py-1.5"
      >
        <div className="flex items-center gap-0.5 flex-wrap">
          {location !== 'recycle-bin' ? (
            <>
              {/* + New ▾ dropdown */}
              <div className="relative">
                <button
                  type="button"
                  disabled={!canCreateHere}
                  onClick={() => setOpenDropdown((d) => (d === 'new' ? null : 'new'))}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-35"
                >
                  <Plus className="w-3.5 h-3.5 text-[#0067c0] dark:text-[#4cc2ff]" />
                  <span>New</span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
                {openDropdown === 'new' && (
                  <div className="win-acrylic win-window-shadow absolute left-0 top-full mt-1 z-30 w-48 rounded-lg border border-slate-300/70 dark:border-white/14 p-1 text-[12px]">
                    <button
                      type="button"
                      onClick={() => createNewInCurrentDir('folder')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <FolderPlus className="w-4 h-4 text-amber-500" />
                      <span>Folder</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => createNewInCurrentDir('shortcut')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <Link2 className="w-4 h-4 text-sky-500" />
                      <span>Shortcut</span>
                    </button>
                    <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />
                    <button
                      type="button"
                      onClick={() => createNewInCurrentDir('bitmap')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <ImageIcon className="w-4 h-4 text-emerald-500" />
                      <span>Bitmap image</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => createNewInCurrentDir('text')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <FilePlus className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>Text Document</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => createNewInCurrentDir('html')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <FileCode2 className="w-4 h-4 text-indigo-500" />
                      <span>HTML Document</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="mx-1 h-4 w-px bg-slate-300 dark:bg-white/14" />

              {/* Cut / Copy / Paste / Rename / Share / Delete icon buttons */}
              <button
                type="button"
                title="Cut (Ctrl+X)"
                disabled={!selectedItem || selectedItem.isSystem}
                onClick={() => {
                  if (selectedItem) setClipboard({ mode: 'cut', itemId: selectedItem.id });
                }}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <Scissors className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Copy (Ctrl+C)"
                disabled={!selectedItem || selectedItem.id === 'drive-c' || selectedItem.id === 'drive-d'}
                onClick={() => {
                  if (selectedItem) setClipboard({ mode: 'copy', itemId: selectedItem.id });
                }}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Paste (Ctrl+V)"
                disabled={!clipboard || !canCreateHere}
                onClick={handlePaste}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Rename (F2)"
                disabled={!selectedItem || selectedItem.isSystem}
                onClick={() => selectedItem && startRenameForItem(selectedItem)}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Share"
                disabled={!selectedItem}
                onClick={() => {
                  if (selectedItem) {
                    pushNotification('Share', `Ready to share "${selectedItem.name}".`, 'explorer');
                  }
                }}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Delete"
                disabled={!selectedItem || selectedItem.isSystem}
                onClick={() => {
                  if (selectedItem) {
                    moveToTrash(selectedItem.id);
                    setSelectedId(null);
                  }
                }}
                className="flex h-7 w-7 items-center justify-center rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 disabled:opacity-30"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <div className="mx-1 h-4 w-px bg-slate-300 dark:bg-white/14" />

              {/* Sort ▾ dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((d) => (d === 'sort' ? null : 'sort'))}
                  className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 opacity-80" />
                  <span>Sort</span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
                {openDropdown === 'sort' && (
                  <div className="win-acrylic win-window-shadow absolute left-0 top-full mt-1 z-30 w-44 rounded-lg border border-slate-300/70 dark:border-white/14 p-1 text-[12px]">
                    {(
                      [
                        { id: 'name', label: 'Name' },
                        { id: 'date', label: 'Date modified' },
                        { id: 'type', label: 'Type' },
                        { id: 'size', label: 'Size' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSortClick(opt.id)}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                      >
                        <span className="flex h-3 w-3 items-center justify-center">
                          {sortField === opt.id && (
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-white" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                    <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setSortAsc(true);
                        closeMenus();
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <span className="flex h-3 w-3 items-center justify-center">
                        {sortAsc && <Check className="w-3 h-3" />}
                      </span>
                      <span>Ascending</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSortAsc(false);
                        closeMenus();
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <span className="flex h-3 w-3 items-center justify-center">
                        {!sortAsc && <Check className="w-3 h-3" />}
                      </span>
                      <span>Descending</span>
                    </button>
                  </div>
                )}
              </div>

              {/* View ▾ dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((d) => (d === 'view' ? null : 'view'))}
                  className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <Eye className="w-3.5 h-3.5 opacity-80" />
                  <span>View</span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
                {openDropdown === 'view' && (
                  <div className="win-acrylic win-window-shadow absolute left-0 top-full mt-1 z-30 w-44 rounded-lg border border-slate-300/70 dark:border-white/14 p-1 text-[12px]">
                    {(
                      [
                        { id: 'xl', label: 'Extra large icons' },
                        { id: 'lg', label: 'Large icons' },
                        { id: 'md', label: 'Medium icons' },
                        { id: 'sm', label: 'Small icons' },
                        { id: 'list', label: 'List' },
                        { id: 'details', label: 'Details' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setViewLayout(opt.id);
                          closeMenus();
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                      >
                        <span className="flex h-3 w-3 items-center justify-center">
                          {viewLayout === opt.id && (
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-white" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  emptyTrash();
                  setSelectedId(null);
                  pushNotification('Recycle Bin', 'Recycle Bin has been emptied.', 'explorer');
                }}
                disabled={visibleItems.length === 0}
                className="flex items-center gap-1.5 rounded-md bg-rose-600 px-3 py-1 text-xs font-medium text-white disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Empty Recycle Bin</span>
              </button>
              {selectedItem && selectedItem.inTrash && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      restoreFromTrash(selectedItem.id);
                      setSelectedId(null);
                    }}
                    className="flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-white/12 px-2.5 py-1 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deletePermanently(selectedItem.id);
                      setSelectedId(null);
                    }}
                    className="rounded-md px-2.5 py-1 text-xs text-rose-500 hover:bg-rose-500/10"
                  >
                    Delete permanently
                  </button>
                </>
              )}
            </>
          )}
        </div>

        {/* Right: Authentic Windows 11 Details Pane Toggle */}
        <button
          type="button"
          onClick={() => setShowDetailsPane((s) => !s)}
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] transition-colors ${
            showDetailsPane
              ? 'bg-win-accent-soft text-win-accent font-medium'
              : 'hover:bg-black/6 dark:hover:bg-white/10'
          }`}
        >
          <PanelRight className="w-3.5 h-3.5" />
          <span>Details</span>
        </button>
      </div>

      {/* MAIN SPLIT: Left Navigation Tree + Content Area + Optional Right Details Pane */}
      <div className="flex flex-1 min-h-0">
        {/* Authentic Windows 11 Collapsible Navigation Pane */}
        <aside className="win-scroll flex w-[192px] shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-slate-200 dark:border-white/10 bg-[#f6f8fb] dark:bg-[#1e1e1e] p-2 text-[12px]">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
              location === 'home'
                ? 'bg-black/8 dark:bg-white/12 font-semibold'
                : 'hover:bg-black/5 dark:hover:bg-white/7'
            }`}
          >
            <Home className="w-4 h-4 text-[#0067c0] dark:text-[#4cc2ff] shrink-0" />
            <span className="truncate">Home</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('gallery')}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
              location === 'gallery'
                ? 'bg-black/8 dark:bg-white/12 font-semibold'
                : 'hover:bg-black/5 dark:hover:bg-white/7'
            }`}
          >
            <ImageIcon className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="truncate">Gallery</span>
          </button>

          <div className="my-1.5 h-px bg-slate-200 dark:bg-white/10" />

          {/* Quick access (collapsible with Pin indicators!) */}
          <div>
            <div className="flex items-center rounded-md hover:bg-black/5 dark:hover:bg-white/7">
              <button
                type="button"
                aria-label="Toggle Quick access"
                onClick={() => setQuickAccessOpen((o) => !o)}
                className="p-1 opacity-60 hover:opacity-100"
              >
                {quickAccessOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="flex flex-1 items-center gap-2 py-1 pr-2 text-left"
              >
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                <span className="truncate font-medium">Quick access</span>
              </button>
            </div>

            {quickAccessOpen && (
              <div className="mt-0.5 space-y-0.5 pl-4">
                {QUICK_ACCESS_SPECS.map((qa) => (
                  <button
                    key={qa.id}
                    type="button"
                    onClick={() => navigateTo(qa.id)}
                    className={`flex w-full items-center justify-between gap-1.5 rounded-md px-2 py-1 text-left transition-colors ${
                      location === qa.id
                        ? 'bg-black/8 dark:bg-white/12 font-semibold'
                        : 'hover:bg-black/5 dark:hover:bg-white/7'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <SpecialFolderIcon kind={qa.kind} className="w-4 h-4 shrink-0" />
                      <span className="truncate">{qa.label}</span>
                    </span>
                    <Pin className="w-2.5 h-2.5 shrink-0 opacity-40 rotate-45" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="my-1.5 h-px bg-slate-200 dark:bg-white/10" />

          {/* OneDrive */}
          <button
            type="button"
            onClick={() => navigateTo('root-onedrive')}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
              location === 'root-onedrive'
                ? 'bg-black/8 dark:bg-white/12 font-semibold'
                : 'hover:bg-black/5 dark:hover:bg-white/7'
            }`}
          >
            <OneDriveIcon className="w-4 h-4 shrink-0" />
            <span className="truncate">OneDrive</span>
          </button>

          {/* This PC expandable tree */}
          <div>
            <div
              className={`flex items-center rounded-md transition-colors ${
                location === 'this-pc'
                  ? 'bg-black/8 dark:bg-white/12 font-semibold'
                  : 'hover:bg-black/5 dark:hover:bg-white/7'
              }`}
            >
              <button
                type="button"
                aria-label="Toggle This PC tree"
                onClick={() => setThisPcTreeOpen((o) => !o)}
                className="p-1 opacity-60 hover:opacity-100"
              >
                {thisPcTreeOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('this-pc')}
                className="flex flex-1 items-center gap-2 py-1.5 pr-2 text-left"
              >
                <ThisPCIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">This PC</span>
              </button>
            </div>

            {thisPcTreeOpen && (
              <div className="mt-0.5 space-y-0.5 pl-4">
                {THIS_PC_FOLDER_SPECS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => navigateTo(f.id)}
                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors ${
                      location === f.id
                        ? 'bg-black/8 dark:bg-white/12 font-semibold'
                        : 'hover:bg-black/5 dark:hover:bg-white/7'
                    }`}
                  >
                    <SpecialFolderIcon kind={f.kind} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{f.label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => navigateTo('drive-c')}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors ${
                    location === 'drive-c'
                      ? 'bg-black/8 dark:bg-white/12 font-semibold'
                      : 'hover:bg-black/5 dark:hover:bg-white/7'
                  }`}
                >
                  <DriveIcon isSystem className="w-4 h-4 shrink-0" />
                  <span className="truncate">Local Disk (C:)</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('drive-d')}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors ${
                    location === 'drive-d'
                      ? 'bg-black/8 dark:bg-white/12 font-semibold'
                      : 'hover:bg-black/5 dark:hover:bg-white/7'
                  }`}
                >
                  <DriveIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">Local Disk (D:)</span>
                </button>
              </div>
            )}
          </div>

          {/* Network */}
          <button
            type="button"
            onClick={() => navigateTo('network')}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
              location === 'network'
                ? 'bg-black/8 dark:bg-white/12 font-semibold'
                : 'hover:bg-black/5 dark:hover:bg-white/7'
            }`}
          >
            <NetworkIcon className="w-4 h-4 shrink-0" />
            <span className="truncate">Network</span>
          </button>

          {/* Recycle Bin */}
          <button
            type="button"
            onClick={() => navigateTo('recycle-bin')}
            className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
              location === 'recycle-bin'
                ? 'bg-black/8 dark:bg-white/12 font-semibold'
                : 'hover:bg-black/5 dark:hover:bg-white/7'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <RecycleBinIcon className="w-4 h-4 shrink-0" hasItems={trashCount > 0} />
              <span className="truncate">Recycle Bin</span>
            </span>
            {trashCount > 0 && (
              <span className="rounded bg-slate-200 dark:bg-white/15 px-1.5 text-[10px] font-semibold">
                {trashCount}
              </span>
            )}
          </button>
        </aside>

        {/* CENTER CONTENT CANVAS */}
        <main
          onClick={() => setSelectedId(null)}
          onContextMenu={(e) => openExplorerContextMenu(e)}
          className={`win-scroll flex-1 overflow-y-auto bg-white dark:bg-[#191919] p-4 transition-opacity duration-150 ${
            refreshFlash ? 'opacity-30' : 'opacity-100'
          }`}
        >
          {/* 1. AUTHENTIC "THIS PC" VIEW (Folders (7) first, Devices and drives (2) below!) */}
          {location === 'this-pc' && !search.trim() && (
            <div className="space-y-5">
              {/* Collapsible Folders (7) */}
              <section>
                <button
                  type="button"
                  onClick={() => setFoldersSectionOpen((o) => !o)}
                  className="mb-2.5 flex w-full items-center gap-1.5 text-[12.5px] font-semibold text-[#1e3a8a] dark:text-[#7cc4ff]"
                >
                  {foldersSectionOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>Folders ({THIS_PC_FOLDER_SPECS.length})</span>
                  <span className="ml-2 h-px flex-1 bg-slate-200 dark:bg-white/10" />
                </button>

                {foldersSectionOpen && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                    {THIS_PC_FOLDER_SPECS.map((f) => {
                      const isSel = selectedId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isSel) navigateTo(f.id);
                            else setSelectedId(f.id);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            navigateTo(f.id);
                          }}
                          className={`flex items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors ${
                            isSel
                              ? 'bg-[#cce8ff] dark:bg-[#0067c0]/35 ring-1 ring-[#99d1ff] dark:ring-[#4cc2ff]/50'
                              : 'hover:bg-[#e5f3ff] dark:hover:bg-white/8'
                          }`}
                        >
                          <SpecialFolderIcon kind={f.kind} className="w-10 h-10 shrink-0" />
                          <span className="truncate text-[12.5px] font-normal text-slate-900 dark:text-slate-100">
                            {f.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Collapsible Devices and drives (2) */}
              <section>
                <button
                  type="button"
                  onClick={() => setDrivesSectionOpen((o) => !o)}
                  className="mb-2.5 flex w-full items-center gap-1.5 text-[12.5px] font-semibold text-[#1e3a8a] dark:text-[#7cc4ff]"
                >
                  {drivesSectionOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>Devices and drives (2)</span>
                  <span className="ml-2 h-px flex-1 bg-slate-200 dark:bg-white/10" />
                </button>

                {drivesSectionOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {/* Local Disk (C:) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (selectedId === 'drive-c') navigateTo('drive-c');
                        else setSelectedId('drive-c');
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        navigateTo('drive-c');
                      }}
                      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                        selectedId === 'drive-c'
                          ? 'bg-[#cce8ff] dark:bg-[#0067c0]/35 ring-1 ring-[#99d1ff] dark:ring-[#4cc2ff]/50'
                          : 'hover:bg-[#e5f3ff] dark:hover:bg-white/8'
                      }`}
                    >
                      <DriveIcon isSystem className="w-11 h-11 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="truncate text-[12.5px] font-medium">Local Disk (C:)</div>
                        <div className="mt-1 h-[12px] w-full overflow-hidden border border-slate-300 dark:border-white/20 bg-[#e6e6e6] dark:bg-slate-800">
                          <div className="h-full w-[49.5%] bg-[#26a0da]" />
                        </div>
                        <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                          101 GB free of 200 GB
                        </div>
                      </div>
                    </button>

                    {/* Local Disk (D:) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (selectedId === 'drive-d') navigateTo('drive-d');
                        else setSelectedId('drive-d');
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        navigateTo('drive-d');
                      }}
                      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                        selectedId === 'drive-d'
                          ? 'bg-[#cce8ff] dark:bg-[#0067c0]/35 ring-1 ring-[#99d1ff] dark:ring-[#4cc2ff]/50'
                          : 'hover:bg-[#e5f3ff] dark:hover:bg-white/8'
                      }`}
                    >
                      <DriveIcon className="w-11 h-11 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="truncate text-[12.5px] font-medium">Local Disk (D:)</div>
                        <div className="mt-1 h-[12px] w-full overflow-hidden border border-slate-300 dark:border-white/20 bg-[#e6e6e6] dark:bg-slate-800">
                          <div className="h-full w-[24%] bg-[#26a0da]" />
                        </div>
                        <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                          389 GB free of 512 GB
                        </div>
                      </div>
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 2. AUTHENTIC "HOME" VIEW (Quick Access + Recent Files) */}
          {location === 'home' && !search.trim() && (
            <div className="space-y-6">
              <section>
                <div className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1e3a8a] dark:text-[#7cc4ff]">
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  <span>Quick access ({QUICK_ACCESS_SPECS.length})</span>
                  <span className="ml-2 h-px flex-1 bg-slate-200 dark:bg-white/10" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {QUICK_ACCESS_SPECS.map((qa) => (
                    <button
                      key={qa.id}
                      type="button"
                      onClick={() => navigateTo(qa.id)}
                      className="flex items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-[#e5f3ff] dark:hover:bg-white/8"
                    >
                      <SpecialFolderIcon kind={qa.kind} className="w-9 h-9 shrink-0" />
                      <div className="min-w-0">
                        <div className="truncate text-[12.5px] font-medium">{qa.label}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">Pinned folder</div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1e3a8a] dark:text-[#7cc4ff]">
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  <span>Recent ({visibleItems.length})</span>
                  <span className="ml-2 h-px flex-1 bg-slate-200 dark:bg-white/10" />
                </div>
                <div className="divide-y divide-slate-100 dark:divide-white/8">
                  {visibleItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (selectedId === item.id) handleOpenItem(item);
                        else setSelectedId(item.id);
                      }}
                      onDoubleClick={() => handleOpenItem(item)}
                      className={`flex w-full items-center justify-between gap-3 rounded px-2.5 py-1.5 text-left text-xs ${
                        selectedId === item.id
                          ? 'bg-[#cce8ff] dark:bg-[#0067c0]/35'
                          : 'hover:bg-[#e5f3ff] dark:hover:bg-white/6'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {renderFileItemIcon(item, 'w-5 h-5 shrink-0')}
                        <span className="truncate font-medium">{item.name}</span>
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {formatDateTime(item.updatedAt)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* 3. AUTHENTIC "NETWORK" VIEW */}
          {location === 'network' && !search.trim() && (
            <div className="space-y-5">
              <section>
                <div className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1e3a8a] dark:text-[#7cc4ff]">
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  <span>Computer (1)</span>
                  <span className="ml-2 h-px flex-1 bg-slate-200 dark:bg-white/10" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('this-pc')}
                    className="flex items-center gap-3 rounded-md px-3 py-2.5 text-left hover:bg-[#e5f3ff] dark:hover:bg-white/8"
                  >
                    <Laptop className="w-9 h-9 text-sky-600 dark:text-sky-400 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium">WINDOWS11-PC</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Local computer</div>
                    </div>
                  </button>
                </div>
              </section>
              <section>
                <div className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1e3a8a] dark:text-[#7cc4ff]">
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  <span>Network Infrastructure (1)</span>
                  <span className="ml-2 h-px flex-1 bg-slate-200 dark:bg-white/10" />
                </div>
                <div className="flex items-center gap-3 rounded-md px-3 py-2.5 max-w-xs hover:bg-[#e5f3ff] dark:hover:bg-white/8">
                  <Wifi className="w-9 h-9 text-emerald-500 shrink-0" />
                  <div>
                    <div className="text-[12.5px] font-medium">Home-Gateway-5G</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Connected · IPv4</div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* 4. FOLDER / DRIVE / GALLERY / RECYCLE BIN / SEARCH RESULTS VIEW */}
          {((location !== 'this-pc' && location !== 'home' && location !== 'network') || search.trim()) && (
            <>
              {visibleItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center text-slate-500 dark:text-slate-400">
                  {location === 'recycle-bin' ? (
                    <RecycleBinIcon className="w-12 h-12 opacity-45 mb-2" />
                  ) : (
                    <FolderIcon className="w-12 h-12 opacity-45 mb-2" />
                  )}
                  <p className="text-xs">
                    {search.trim()
                      ? `No items match "${search.trim()}".`
                      : 'This folder is empty.'}
                  </p>
                </div>
              ) : viewLayout === 'details' ? (
                /* Authentic Windows Details Table View with Clickable Sortable Column Headers */
                <div className="min-w-full text-[12px]">
                  <div className="grid grid-cols-[minmax(160px,1.8fr)_135px_110px_80px] items-center border-b border-slate-200 dark:border-white/10 px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {(
                      [
                        { id: 'name', label: 'Name', align: 'text-left' },
                        { id: 'date', label: 'Date modified', align: 'text-left' },
                        { id: 'type', label: 'Type', align: 'text-left' },
                        { id: 'size', label: 'Size', align: 'text-right' },
                      ] as const
                    ).map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => handleSortClick(col.id)}
                        className={`${col.align} rounded px-1.5 py-0.5 hover:bg-black/5 dark:hover:bg-white/8`}
                      >
                        {col.label} {sortField === col.id ? (sortAsc ? '▴' : '▾') : ''}
                      </button>
                    ))}
                  </div>

                  <div className="mt-0.5 space-y-0.5">
                    {visibleItems.map((item) => {
                      const isSel = selectedId === item.id;
                      const isCut = clipboard?.mode === 'cut' && clipboard.itemId === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (renamingId === item.id) return;
                            if (isSel) handleOpenItem(item);
                            else setSelectedId(item.id);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            handleOpenItem(item);
                          }}
                          onContextMenu={(e) => openExplorerContextMenu(e, item.id)}
                          className={`grid cursor-pointer grid-cols-[minmax(160px,1.8fr)_135px_110px_80px] items-center rounded px-2 py-1.5 transition-colors ${
                            isSel
                              ? 'bg-[#cce8ff] dark:bg-[#0067c0]/35'
                              : 'hover:bg-[#e5f3ff] dark:hover:bg-white/6'
                          } ${isCut ? 'opacity-50' : ''}`}
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            {renderFileItemIcon(item, 'w-4 h-4 shrink-0')}
                            {renamingId === item.id ? (
                              <input
                                ref={renameInputRef}
                                type="text"
                                value={renameVal}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => setRenameVal(e.target.value)}
                                onBlur={commitRename}
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (e.key === 'Enter') commitRename();
                                  if (e.key === 'Escape') setRenamingId(null);
                                }}
                                className="w-full rounded border border-[#0067c0] bg-white dark:bg-[#1f1f1f] px-1.5 py-0.5 text-xs outline-none"
                              />
                            ) : (
                              <span className="truncate font-normal">{item.name}</span>
                            )}
                          </div>
                          <span className="truncate text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatDateTime(item.updatedAt)}
                          </span>
                          <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {getItemTypeLabel(item)}
                          </span>
                          <span className="text-right text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatBytes(item.sizeBytes, item.type === 'folder')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : viewLayout === 'list' ? (
                /* Compact List View */
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                  {visibleItems.map((item) => {
                    const isSel = selectedId === item.id;
                    const isCut = clipboard?.mode === 'cut' && clipboard.itemId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (renamingId === item.id) return;
                          if (isSel) handleOpenItem(item);
                          else setSelectedId(item.id);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          handleOpenItem(item);
                        }}
                        onContextMenu={(e) => openExplorerContextMenu(e, item.id)}
                        className={`flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-[12px] ${
                          isSel
                            ? 'bg-[#cce8ff] dark:bg-[#0067c0]/35'
                            : 'hover:bg-[#e5f3ff] dark:hover:bg-white/6'
                        } ${isCut ? 'opacity-50' : ''}`}
                      >
                        {renderFileItemIcon(item, 'w-4 h-4 shrink-0')}
                        {renamingId === item.id ? (
                          <input
                            ref={renameInputRef}
                            type="text"
                            value={renameVal}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setRenameVal(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === 'Enter') commitRename();
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                            className="w-full rounded border border-[#0067c0] bg-white dark:bg-[#1f1f1f] px-1 text-xs outline-none"
                          />
                        ) : (
                          <span className="truncate">{item.name}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Icon Grid Views (Extra Large / Large / Medium / Small) */
                <div className={`grid ${gridConfig.cols} gap-1.5`}>
                  {visibleItems.map((item) => {
                    const isSel = selectedId === item.id;
                    const isCut = clipboard?.mode === 'cut' && clipboard.itemId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (renamingId === item.id) return;
                          if (isSel) handleOpenItem(item);
                          else setSelectedId(item.id);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          handleOpenItem(item);
                        }}
                        onContextMenu={(e) => openExplorerContextMenu(e, item.id)}
                        className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-md p-2 text-center transition-colors ${
                          isSel
                            ? 'bg-[#cce8ff] dark:bg-[#0067c0]/35 ring-1 ring-[#99d1ff] dark:ring-[#4cc2ff]/50'
                            : 'hover:bg-[#e5f3ff] dark:hover:bg-white/6'
                        } ${isCut ? 'opacity-50' : ''}`}
                      >
                        {renderFileItemIcon(item, gridConfig.icon)}
                        {renamingId === item.id ? (
                          <input
                            ref={renameInputRef}
                            type="text"
                            value={renameVal}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setRenameVal(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === 'Enter') commitRename();
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                            className="w-full rounded border border-[#0067c0] bg-white dark:bg-[#1f1f1f] px-1 py-0.5 text-center text-[11px] outline-none"
                          />
                        ) : (
                          <span className={`w-full line-clamp-2 break-words leading-tight ${gridConfig.text}`}>
                            {item.name}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </main>

        {/* RIGHT DETAILS / PREVIEW PANE (Authentic Windows 11 23H2 Details Pane) */}
        {showDetailsPane && (
          <aside className="win-scroll flex w-56 shrink-0 flex-col gap-3 overflow-y-auto border-l border-slate-200 dark:border-white/10 bg-[#f6f8fb] dark:bg-[#1e1e1e] p-3.5 text-xs">
            {selectedItem ? (
              <>
                <div className="flex flex-col items-center rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-white/5 p-4 text-center">
                  {renderFileItemIcon(selectedItem, 'w-14 h-14')}
                  <div className="mt-2.5 w-full break-words font-semibold text-slate-900 dark:text-white">
                    {selectedItem.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {getItemTypeLabel(selectedItem)}
                  </div>
                </div>

                <div className="space-y-2 text-[11.5px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Size</span>
                    <span className="font-medium tabular-nums">
                      {selectedItem.type === 'folder'
                        ? `${fsItems.filter((i) => i.parentId === selectedItem.id && !i.inTrash).length} items`
                        : formatBytes(selectedItem.sizeBytes)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Modified</span>
                    <span className="font-medium tabular-nums">
                      {new Date(selectedItem.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Location</span>
                    <span className="truncate font-medium">
                      {getLocationTitle(selectedItem.parentId || 'this-pc')}
                    </span>
                  </div>
                </div>

                <div className="mt-1 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenItem(selectedItem)}
                    className="flex-1 rounded-md bg-win-accent px-2.5 py-1.5 text-[11.5px] font-medium text-white dark:text-slate-950"
                  >
                    Open
                  </button>
                  {!selectedItem.isSystem && (
                    <button
                      type="button"
                      onClick={() => startRenameForItem(selectedItem)}
                      className="rounded-md border border-slate-300 dark:border-white/15 px-2.5 py-1.5 text-[11.5px] hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      Rename
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center text-slate-500 dark:text-slate-400">
                <ThisPCIcon className="w-12 h-12 mb-2 opacity-80" />
                <div className="font-medium text-slate-700 dark:text-slate-200">
                  {getLocationTitle(location)}
                </div>
                <p className="mt-1 text-[11px]">Select a file or folder to view its details.</p>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* AUTHENTIC BOTTOM STATUS BAR (Item count on left + Details / Large Icons toggles on right) */}
      <div className="flex items-center justify-between border-t border-slate-200 dark:border-white/10 bg-[#f6f8fb] dark:bg-[#202020] px-3 py-1 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
        <div className="flex items-center gap-3">
          <span>
            {statusItemCount} {statusItemCount === 1 ? 'item' : 'items'}
          </span>
          {selectedItem && (
            <>
              <span className="h-3 w-px bg-slate-300 dark:bg-white/15" />
              <span>
                1 item selected
                {selectedItem.sizeBytes > 0 ? `  ${formatBytes(selectedItem.sizeBytes)}` : ''}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Details view"
            onClick={() => setViewLayout('details')}
            className={`rounded p-1 transition-colors ${
              viewLayout === 'details'
                ? 'bg-[#cce8ff] dark:bg-white/15 text-[#0067c0] dark:text-[#4cc2ff]'
                : 'hover:bg-black/6 dark:hover:bg-white/10'
            }`}
          >
            <Rows3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Large thumbnails"
            onClick={() => setViewLayout('lg')}
            className={`rounded p-1 transition-colors ${
              viewLayout === 'lg' || viewLayout === 'xl'
                ? 'bg-[#cce8ff] dark:bg-white/15 text-[#0067c0] dark:text-[#4cc2ff]'
                : 'hover:bg-black/6 dark:hover:bg-white/10'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* IN-EXPLORER RIGHT-CLICK CONTEXT MENU */}
      {ctxMenu && (
        <div
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
          onClick={(e) => e.stopPropagation()}
          className="win-acrylic win-window-shadow absolute z-50 w-52 rounded-xl border border-slate-300/70 dark:border-white/15 p-1.5 text-[12px]"
        >
          {ctxItem ? (
            <>
              <button
                type="button"
                onClick={() => {
                  handleOpenItem(ctxItem);
                  closeMenus();
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left font-medium hover:bg-black/6 dark:hover:bg-white/10"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Open</span>
              </button>
              {!ctxItem.isSystem && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setClipboard({ mode: 'cut', itemId: ctxItem.id });
                      closeMenus();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <Scissors className="w-3.5 h-3.5 opacity-75" />
                    <span>Cut</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClipboard({ mode: 'copy', itemId: ctxItem.id });
                      closeMenus();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <Copy className="w-3.5 h-3.5 opacity-75" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startRenameForItem(ctxItem)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2.5">
                      <Pencil className="w-3.5 h-3.5 opacity-75" />
                      <span>Rename</span>
                    </span>
                    <span className="text-[10px] opacity-50">F2</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      moveToTrash(ctxItem.id);
                      setSelectedId(null);
                      closeMenus();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </>
              )}
              <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />
              <button
                type="button"
                onClick={() => {
                  setShowDetailsPane(true);
                  closeMenus();
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <Info className="w-3.5 h-3.5 opacity-75" />
                <span>Properties</span>
              </button>
            </>
          ) : (
            <>
              {/* View > */}
              <div className="relative" onMouseEnter={() => setCtxSubmenu('view')}>
                <button
                  type="button"
                  onClick={() => setCtxSubmenu((s) => (s === 'view' ? null : 'view'))}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <span className="flex items-center gap-2.5">
                    <List className="w-3.5 h-3.5 opacity-75" />
                    <span>View</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>
                {ctxSubmenu === 'view' && (
                  <div className="win-acrylic win-window-shadow absolute left-full top-0 ml-1 w-40 rounded-lg border border-slate-300/70 dark:border-white/15 p-1">
                    {(
                      [
                        { id: 'lg', label: 'Large icons' },
                        { id: 'md', label: 'Medium icons' },
                        { id: 'sm', label: 'Small icons' },
                        { id: 'list', label: 'List' },
                        { id: 'details', label: 'Details' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setViewLayout(opt.id);
                          closeMenus();
                        }}
                        className="flex w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-black/6 dark:hover:bg-white/10"
                      >
                        <span className="flex h-3 w-3 items-center justify-center">
                          {viewLayout === opt.id && (
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-white" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Sort by > */}
              <div className="relative" onMouseEnter={() => setCtxSubmenu('sort')}>
                <button
                  type="button"
                  onClick={() => setCtxSubmenu((s) => (s === 'sort' ? null : 'sort'))}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <span className="flex items-center gap-2.5">
                    <ArrowUpDown className="w-3.5 h-3.5 opacity-75" />
                    <span>Sort by</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>
                {ctxSubmenu === 'sort' && (
                  <div className="win-acrylic win-window-shadow absolute left-full top-0 ml-1 w-40 rounded-lg border border-slate-300/70 dark:border-white/15 p-1">
                    {(
                      [
                        { id: 'name', label: 'Name' },
                        { id: 'date', label: 'Date modified' },
                        { id: 'type', label: 'Type' },
                        { id: 'size', label: 'Size' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSortClick(opt.id)}
                        className="flex w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-black/6 dark:hover:bg-white/10"
                      >
                        <span className="flex h-3 w-3 items-center justify-center">
                          {sortField === opt.id && (
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-white" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={triggerRefresh}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <RotateCw className="w-3.5 h-3.5 opacity-75" />
                <span>Refresh</span>
              </button>

              {clipboard && canCreateHere && (
                <button
                  type="button"
                  onClick={handlePaste}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 opacity-75" />
                  <span>Paste</span>
                </button>
              )}

              {canCreateHere && (
                <>
                  <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />
                  <div className="relative" onMouseEnter={() => setCtxSubmenu('new')}>
                    <button
                      type="button"
                      onClick={() => setCtxSubmenu((s) => (s === 'new' ? null : 'new'))}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2.5">
                        <Plus className="w-3.5 h-3.5 opacity-75" />
                        <span>New</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </button>
                    {ctxSubmenu === 'new' && (
                      <div className="win-acrylic win-window-shadow absolute left-full top-0 ml-1 w-44 rounded-lg border border-slate-300/70 dark:border-white/15 p-1">
                        <button
                          type="button"
                          onClick={() => createNewInCurrentDir('folder')}
                          className="flex w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-black/6 dark:hover:bg-white/10"
                        >
                          <FolderPlus className="w-3.5 h-3.5 text-amber-500" />
                          <span>Folder</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => createNewInCurrentDir('text')}
                          className="flex w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-black/6 dark:hover:bg-white/10"
                        >
                          <FilePlus className="w-3.5 h-3.5 text-sky-500" />
                          <span>Text Document</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => createNewInCurrentDir('html')}
                          className="flex w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-black/6 dark:hover:bg-white/10"
                        >
                          <FileCode2 className="w-3.5 h-3.5 text-indigo-500" />
                          <span>HTML Document</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
