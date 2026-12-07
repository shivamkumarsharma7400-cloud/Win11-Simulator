import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, FileText, Folder, X } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { AppIcon } from '../AppIcons';

interface NotepadProps {
  initialFileId?: string;
  windowId?: string;
}

type MenuKey = 'file' | 'edit' | 'format' | 'view' | 'help' | null;
type LineEnding = 'Windows (CRLF)' | 'Unix (LF)' | 'Macintosh (CR)';

interface FontConfig {
  family: string;
  style: 'Regular' | 'Italic' | 'Bold' | 'Bold Italic';
  size: number;
}

const FONT_FAMILIES = [
  { label: 'Consolas', css: "'Consolas', 'Cascadia Mono', 'Courier New', monospace" },
  { label: 'Lucida Console', css: "'Lucida Console', 'Courier New', monospace" },
  { label: 'Courier New', css: "'Courier New', monospace" },
  { label: 'Segoe UI', css: "'Segoe UI', system-ui, sans-serif" },
  { label: 'Arial', css: "Arial, Helvetica, sans-serif" },
  { label: 'Calibri', css: "Calibri, 'Segoe UI', sans-serif" },
];

const FONT_STYLES: FontConfig['style'][] = ['Regular', 'Italic', 'Bold', 'Bold Italic'];
const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48];

const SAVE_FOLDERS = [
  { id: 'root-desktop', label: 'Desktop' },
  { id: 'root-documents', label: 'Documents' },
  { id: 'root-downloads', label: 'Downloads' },
  { id: 'root-code', label: 'Projects (D:)' },
];

export const NotepadApp: React.FC<NotepadProps> = ({ initialFileId, windowId }) => {
  const {
    fsItems,
    createFSItem,
    updateFSItem,
    pushNotification,
    updateWindowTitle,
    closeWindow,
  } = useOS();

  const initialFile = useMemo(
    () => (initialFileId ? fsItems.find((f) => f.id === initialFileId) : undefined),
    [fsItems, initialFileId]
  );

  const [fileId, setFileId] = useState<string | null>(initialFile?.id || null);
  const [fileName, setFileName] = useState<string>(initialFile?.name || 'Untitled');
  const [content, setContent] = useState<string>(initialFile?.content || '');
  const [savedContent, setSavedContent] = useState<string>(initialFile?.content || '');
  const [history, setHistory] = useState<string[]>([initialFile?.content || '']);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Authentic Notepad view & format state
  const [wordWrap, setWordWrap] = useState<boolean>(true);
  const [showStatusBar, setShowStatusBar] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(100);
  const [lineEnding, setLineEnding] = useState<LineEnding>('Windows (CRLF)');
  const [fontConfig, setFontConfig] = useState<FontConfig>({
    family: 'Consolas',
    style: 'Regular',
    size: 11,
  });

  // Cursor Ln, Col tracking
  const [cursorPos, setCursorPos] = useState<{ ln: number; col: number }>({ ln: 1, col: 1 });

  // Active Menu & Dialogs
  const [activeMenu, setActiveMenu] = useState<MenuKey>(null);
  const [showFindBar, setShowFindBar] = useState<boolean>(false);
  const [showReplaceRow, setShowReplaceRow] = useState<boolean>(false);
  const [findQuery, setFindQuery] = useState<string>('');
  const [replaceQuery, setReplaceQuery] = useState<string>('');
  const [matchCase, setMatchCase] = useState<boolean>(false);
  const [currentMatchIdx, setCurrentMatchIdx] = useState<number>(0);

  // Modals: Open, Save As, Font, Go To, About
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [saveAsModal, setSaveAsModal] = useState<boolean>(false);
  const [saveAsName, setSaveAsName] = useState<string>('New Text Document.txt');
  const [saveAsFolderId, setSaveAsFolderId] = useState<string>('root-documents');

  const [fontModal, setFontModal] = useState<boolean>(false);
  const [draftFont, setDraftFont] = useState<FontConfig>(fontConfig);

  const [goToModal, setGoToModal] = useState<boolean>(false);
  const [goToLineInput, setGoToLineInput] = useState<string>('1');

  const [aboutModal, setAboutModal] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  // Editor right-click menu
  const [editorCtx, setEditorCtx] = useState<{ x: number; y: number } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  const isDirty = content !== savedContent;

  const showTransientStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setStatusMessage(''), 2200);
  }, []);

  // Load initialFile when opened via File Explorer / Desktop
  useEffect(() => {
    if (initialFile) {
      setFileId(initialFile.id);
      setFileName(initialFile.name);
      const nextContent = initialFile.content || '';
      setContent(nextContent);
      setSavedContent(nextContent);
      setHistory([nextContent]);
      setHistoryIndex(0);
    }
  }, [initialFile?.id]);

  // Sync authentic title bar: "New Text Document.txt - Notepad" (with * when modified)
  useEffect(() => {
    if (!windowId) return;
    const displayName = fileName.replace(/\.txt$/i, '') || 'Untitled';
    const prefix = isDirty ? '*' : '';
    updateWindowTitle(windowId, `${prefix}${displayName} - Notepad`);
  }, [fileName, isDirty, updateWindowTitle, windowId]);

  // Close menus on outside click
  useEffect(() => {
    const closeAll = () => {
      setActiveMenu(null);
      setEditorCtx(null);
    };
    window.addEventListener('pointerdown', closeAll);
    return () => window.removeEventListener('pointerdown', closeAll);
  }, []);

  const updateCursorPosition = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart ?? 0;
    const before = el.value.slice(0, pos);
    const lines = before.split('\n');
    setCursorPos({
      ln: lines.length,
      col: lines[lines.length - 1].length + 1,
    });
  }, []);

  const commitContent = useCallback(
    (next: string) => {
      setContent(next);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        if (sliced[sliced.length - 1] === next) return sliced;
        const updated = [...sliced, next].slice(-50);
        setHistoryIndex(updated.length - 1);
        return updated;
      });
    },
    [historyIndex]
  );

  // File Operations
  const handleNew = useCallback(() => {
    setFileId(null);
    setFileName('Untitled');
    setContent('');
    setSavedContent('');
    setHistory(['']);
    setHistoryIndex(0);
    setCursorPos({ ln: 1, col: 1 });
    setActiveMenu(null);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  }, []);

  const openSaveAsDialog = useCallback(() => {
    const suggested = fileName === 'Untitled' ? 'New Text Document.txt' : fileName.endsWith('.txt') ? fileName : `${fileName}.txt`;
    setSaveAsName(suggested);
    setSaveAsModal(true);
    setActiveMenu(null);
  }, [fileName]);

  const handleSave = useCallback(() => {
    setActiveMenu(null);
    if (fileId) {
      updateFSItem(fileId, { content });
      setSavedContent(content);
      showTransientStatus(`Saved "${fileName}"`);
      return;
    }
    openSaveAsDialog();
  }, [content, fileId, fileName, openSaveAsDialog, showTransientStatus, updateFSItem]);

  const confirmSaveAs = useCallback(() => {
    let clean = saveAsName.trim() || 'New Text Document.txt';
    if (!/\.[a-z0-9]+$/i.test(clean)) clean += '.txt';

    const existingInFolder = fsItems.find(
      (item) =>
        !item.inTrash &&
        item.parentId === saveAsFolderId &&
        item.name.toLowerCase() === clean.toLowerCase() &&
        item.type !== 'folder'
    );

    if (existingInFolder) {
      updateFSItem(existingInFolder.id, { content });
      setFileId(existingInFolder.id);
      setFileName(existingInFolder.name);
    } else {
      const created = createFSItem(saveAsFolderId, clean, 'text', content);
      setFileId(created.id);
      setFileName(created.name);
    }
    setSavedContent(content);
    setSaveAsModal(false);
    const folderLabel = SAVE_FOLDERS.find((f) => f.id === saveAsFolderId)?.label || 'Documents';
    pushNotification('Notepad', `Saved "${clean}" to ${folderLabel}.`, 'notepad');
    showTransientStatus(`Saved to ${folderLabel}`);
  }, [content, createFSItem, fsItems, pushNotification, saveAsFolderId, saveAsName, showTransientStatus, updateFSItem]);

  const handleDownloadTxt = useCallback(() => {
    setActiveMenu(null);
    const exportName = fileName === 'Untitled' ? 'Untitled.txt' : fileName.endsWith('.txt') ? fileName : `${fileName}.txt`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportName;
    a.click();
    URL.revokeObjectURL(url);
    showTransientStatus(`Downloaded "${exportName}"`);
  }, [content, fileName, showTransientStatus]);

  const handleOpenFileItem = useCallback((id: string) => {
    const target = fsItems.find((i) => i.id === id);
    if (!target) return;
    setFileId(target.id);
    setFileName(target.name);
    const next = target.content || '';
    setContent(next);
    setSavedContent(next);
    setHistory([next]);
    setHistoryIndex(0);
    setCursorPos({ ln: 1, col: 1 });
    setOpenModal(false);
    window.setTimeout(() => textareaRef.current?.focus(), 30);
  }, [fsItems]);

  // Edit Operations
  const handleUndo = useCallback(() => {
    setActiveMenu(null);
    setEditorCtx(null);
    if (historyIndex > 0) {
      const nextIdx = historyIndex - 1;
      setHistoryIndex(nextIdx);
      setContent(history[nextIdx]);
    }
  }, [history, historyIndex]);

  const handleCut = useCallback(async () => {
    setActiveMenu(null);
    setEditorCtx(null);
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start === end) return;
    const selected = content.slice(start, end);
    try {
      await navigator.clipboard.writeText(selected);
    } catch {
      // Ignore clipboard permission errors
    }
    const next = content.slice(0, start) + content.slice(end);
    commitContent(next);
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(start, start);
      updateCursorPosition();
    }, 10);
  }, [commitContent, content, updateCursorPosition]);

  const handleCopy = useCallback(async () => {
    setActiveMenu(null);
    setEditorCtx(null);
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start === end) return;
    try {
      await navigator.clipboard.writeText(content.slice(start, end));
    } catch {
      // Ignore
    }
  }, [content]);

  const handlePaste = useCallback(async () => {
    setActiveMenu(null);
    setEditorCtx(null);
    const el = textareaRef.current;
    if (!el) return;
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = content.slice(0, start) + clip + content.slice(end);
      commitContent(next);
      const nextPos = start + clip.length;
      window.setTimeout(() => {
        el.focus();
        el.setSelectionRange(nextPos, nextPos);
        updateCursorPosition();
      }, 10);
    } catch {
      showTransientStatus('Use Ctrl+V to paste');
    }
  }, [commitContent, content, showTransientStatus, updateCursorPosition]);

  const handleDeleteSelection = useCallback(() => {
    setActiveMenu(null);
    setEditorCtx(null);
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start === end) return;
    const next = content.slice(0, start) + content.slice(end);
    commitContent(next);
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(start, start);
      updateCursorPosition();
    }, 10);
  }, [commitContent, content, updateCursorPosition]);

  const handleSelectAll = useCallback(() => {
    setActiveMenu(null);
    setEditorCtx(null);
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(0, el.value.length);
  }, []);

  const handleInsertTimeDate = useCallback(() => {
    setActiveMenu(null);
    const el = textareaRef.current;
    const now = new Date();
    const stamp = `${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} ${now.toLocaleDateString()}`;
    if (!el) {
      commitContent(content + stamp);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = content.slice(0, start) + stamp + content.slice(end);
    commitContent(next);
    const nextPos = start + stamp.length;
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(nextPos, nextPos);
      updateCursorPosition();
    }, 10);
  }, [commitContent, content, updateCursorPosition]);

  // Find & Replace
  const findMatches = useMemo(() => {
    if (!findQuery) return [];
    const results: { start: number; end: number }[] = [];
    const haystack = matchCase ? content : content.toLowerCase();
    const needle = matchCase ? findQuery : findQuery.toLowerCase();
    let pos = 0;
    while (pos <= haystack.length - needle.length) {
      const idx = haystack.indexOf(needle, pos);
      if (idx === -1) break;
      results.push({ start: idx, end: idx + needle.length });
      pos = idx + Math.max(1, needle.length);
    }
    return results;
  }, [content, findQuery, matchCase]);

  const jumpToMatch = useCallback(
    (index: number) => {
      if (findMatches.length === 0) return;
      const wrapped = ((index % findMatches.length) + findMatches.length) % findMatches.length;
      setCurrentMatchIdx(wrapped);
      const match = findMatches[wrapped];
      const el = textareaRef.current;
      if (el && match) {
        el.focus();
        el.setSelectionRange(match.start, match.end);
        updateCursorPosition();
      }
    },
    [findMatches, updateCursorPosition]
  );

  const handleReplaceCurrent = useCallback(() => {
    if (!findQuery || findMatches.length === 0) return;
    const target = findMatches[Math.min(currentMatchIdx, findMatches.length - 1)];
    if (!target) return;
    const next = content.slice(0, target.start) + replaceQuery + content.slice(target.end);
    commitContent(next);
  }, [commitContent, content, currentMatchIdx, findMatches, findQuery, replaceQuery]);

  const handleReplaceAll = useCallback(() => {
    if (!findQuery || findMatches.length === 0) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, matchCase ? 'g' : 'gi');
    const count = findMatches.length;
    commitContent(content.replace(regex, replaceQuery));
    showTransientStatus(`Replaced ${count} occurrence${count === 1 ? '' : 's'}`);
  }, [commitContent, content, findMatches.length, findQuery, matchCase, replaceQuery, showTransientStatus]);

  // Go To Line
  const handleGoToLine = useCallback(() => {
    const targetLine = Math.max(1, parseInt(goToLineInput, 10) || 1);
    const lines = content.split('\n');
    const clampedLine = Math.min(targetLine, lines.length);
    let offset = 0;
    for (let i = 0; i < clampedLine - 1; i++) {
      offset += lines[i].length + 1;
    }
    setGoToModal(false);
    window.setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(offset, offset);
      updateCursorPosition();
    }, 20);
  }, [content, goToLineInput, updateCursorPosition]);

  // Keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'F5') {
      e.preventDefault();
      handleInsertTimeDate();
      return;
    }
    if (!e.ctrlKey) return;
    const key = e.key.toLowerCase();
    if (key === 's') {
      e.preventDefault();
      if (e.shiftKey) openSaveAsDialog();
      else handleSave();
    } else if (key === 'n') {
      e.preventDefault();
      handleNew();
    } else if (key === 'o') {
      e.preventDefault();
      setOpenModal(true);
    } else if (key === 'f') {
      e.preventDefault();
      setShowFindBar(true);
      setShowReplaceRow(false);
      window.setTimeout(() => findInputRef.current?.focus(), 20);
    } else if (key === 'h') {
      e.preventDefault();
      setShowFindBar(true);
      setShowReplaceRow(true);
      window.setTimeout(() => findInputRef.current?.focus(), 20);
    } else if (key === 'g') {
      e.preventDefault();
      setGoToLineInput(String(cursorPos.ln));
      setGoToModal(true);
    } else if (key === '=' || key === '+') {
      e.preventDefault();
      setZoom((z) => Math.min(500, z + 10));
    } else if (key === '-') {
      e.preventDefault();
      setZoom((z) => Math.max(50, z - 10));
    } else if (key === '0') {
      e.preventDefault();
      setZoom(100);
    }
  };

  // Text files available for File > Open
  const openableFiles = useMemo(() => {
    return fsItems
      .filter((item) => !item.inTrash && (item.type === 'text' || item.type === 'code'))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [fsItems]);

  const activeFontCss = useMemo(() => {
    const found = FONT_FAMILIES.find((f) => f.label === fontConfig.family) || FONT_FAMILIES[0];
    return found.css;
  }, [fontConfig.family]);

  const computedFontPx = Math.max(8, Math.round(((fontConfig.size * 4) / 3) * (zoom / 100)));

  const cycleLineEnding = () => {
    const order: LineEnding[] = ['Windows (CRLF)', 'Unix (LF)', 'Macintosh (CR)'];
    const next = order[(order.indexOf(lineEnding) + 1) % order.length];
    setLineEnding(next);
  };

  const handleEditorContextMenu = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = Math.min(rect.width - 170, Math.max(6, e.clientX - rect.left));
    const relY = Math.min(rect.height - 190, Math.max(30, e.clientY - rect.top));
    setActiveMenu(null);
    setEditorCtx({ x: relX, y: relY });
  };

  const menuBtnClass = (key: MenuKey) =>
    `px-2.5 py-0.5 text-[12px] leading-[22px] select-none transition-colors ${
      activeMenu === key
        ? 'bg-[#cce8ff] dark:bg-[#0078d4]/30 border border-[#99d1ff] dark:border-[#0078d4]/60 text-slate-950 dark:text-white'
        : 'border border-transparent text-[#1a1a1a] dark:text-[#e5e5e5] hover:bg-[#e5f3ff] dark:hover:bg-white/10 hover:border-[#cce8ff] dark:hover:border-white/10'
    }`;

  const dropdownPanelClass =
    'absolute left-0 top-full z-50 min-w-[215px] border border-[#cccccc] dark:border-[#454545] bg-[#f2f2f2] dark:bg-[#2c2c2c] py-1 shadow-[2px_3px_8px_rgba(0,0,0,0.2)] text-[12px] text-[#1a1a1a] dark:text-[#f0f0f0]';

  const dropdownItemClass =
    'flex w-full items-center justify-between px-3 py-[4px] text-left hover:bg-[#91c9f7]/60 dark:hover:bg-[#0078d4]/45 transition-colors disabled:opacity-40';

  return (
    <div
      ref={rootRef}
      onKeyDown={handleKeyDown}
      className="relative flex h-full flex-col bg-white dark:bg-[#1f1f1f] text-[#111111] dark:text-[#f3f3f3] select-none"
    >
      {/* Authentic Windows Notepad Menu Bar: File | Edit | Format | View | Help */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="relative z-40 flex h-[27px] shrink-0 items-center border-b border-[#e5e5e5] dark:border-[#333333] bg-white dark:bg-[#272727] px-1"
      >
        {/* FILE */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setActiveMenu((m) => (m === 'file' ? null : 'file'))}
            onMouseEnter={() => activeMenu && setActiveMenu('file')}
            className={menuBtnClass('file')}
          >
            File
          </button>
          {activeMenu === 'file' && (
            <div className={dropdownPanelClass}>
              <button type="button" onClick={handleNew} className={dropdownItemClass}>
                <span>New</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+N</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenModal(true);
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span>Open...</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+O</span>
              </button>
              <button type="button" onClick={handleSave} className={dropdownItemClass}>
                <span>Save</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+S</span>
              </button>
              <button type="button" onClick={openSaveAsDialog} className={dropdownItemClass}>
                <span>Save As...</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+Shift+S</span>
              </button>
              <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
              <button type="button" onClick={handleDownloadTxt} className={dropdownItemClass}>
                <span>Download as .txt</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  window.print();
                }}
                className={dropdownItemClass}
              >
                <span>Print...</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+P</span>
              </button>
              <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  if (windowId) closeWindow(windowId);
                }}
                className={dropdownItemClass}
              >
                <span>Exit</span>
              </button>
            </div>
          )}
        </div>

        {/* EDIT */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setActiveMenu((m) => (m === 'edit' ? null : 'edit'))}
            onMouseEnter={() => activeMenu && setActiveMenu('edit')}
            className={menuBtnClass('edit')}
          >
            Edit
          </button>
          {activeMenu === 'edit' && (
            <div className={dropdownPanelClass}>
              <button
                type="button"
                disabled={historyIndex === 0}
                onClick={handleUndo}
                className={dropdownItemClass}
              >
                <span>Undo</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+Z</span>
              </button>
              <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
              <button type="button" onClick={handleCut} className={dropdownItemClass}>
                <span>Cut</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+X</span>
              </button>
              <button type="button" onClick={handleCopy} className={dropdownItemClass}>
                <span>Copy</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+C</span>
              </button>
              <button type="button" onClick={handlePaste} className={dropdownItemClass}>
                <span>Paste</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+V</span>
              </button>
              <button type="button" onClick={handleDeleteSelection} className={dropdownItemClass}>
                <span>Delete</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Del</span>
              </button>
              <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
              <button
                type="button"
                onClick={() => {
                  setShowFindBar(true);
                  setShowReplaceRow(false);
                  setActiveMenu(null);
                  window.setTimeout(() => findInputRef.current?.focus(), 20);
                }}
                className={dropdownItemClass}
              >
                <span>Find...</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+F</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFindBar(true);
                  setShowReplaceRow(true);
                  setActiveMenu(null);
                  window.setTimeout(() => findInputRef.current?.focus(), 20);
                }}
                className={dropdownItemClass}
              >
                <span>Replace...</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+H</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGoToLineInput(String(cursorPos.ln));
                  setGoToModal(true);
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span>Go To...</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+G</span>
              </button>
              <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
              <button type="button" onClick={handleSelectAll} className={dropdownItemClass}>
                <span>Select All</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+A</span>
              </button>
              <button type="button" onClick={handleInsertTimeDate} className={dropdownItemClass}>
                <span>Time/Date</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">F5</span>
              </button>
            </div>
          )}
        </div>

        {/* FORMAT */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setActiveMenu((m) => (m === 'format' ? null : 'format'))}
            onMouseEnter={() => activeMenu && setActiveMenu('format')}
            className={menuBtnClass('format')}
          >
            Format
          </button>
          {activeMenu === 'format' && (
            <div className={dropdownPanelClass}>
              <button
                type="button"
                onClick={() => {
                  setWordWrap((w) => !w);
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span className="flex items-center gap-2">
                  <span className="inline-flex w-3.5 justify-center">
                    {wordWrap && <Check className="w-3.5 h-3.5 text-[#0067c0] dark:text-[#60cdff]" />}
                  </span>
                  <span>Word Wrap</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftFont(fontConfig);
                  setFontModal(true);
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span className="pl-5">Font...</span>
              </button>
            </div>
          )}
        </div>

        {/* VIEW */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setActiveMenu((m) => (m === 'view' ? null : 'view'))}
            onMouseEnter={() => activeMenu && setActiveMenu('view')}
            className={menuBtnClass('view')}
          >
            View
          </button>
          {activeMenu === 'view' && (
            <div className={dropdownPanelClass}>
              <button
                type="button"
                onClick={() => {
                  setZoom((z) => Math.min(500, z + 10));
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span className="pl-5">Zoom In</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+Plus</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom((z) => Math.max(50, z - 10));
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span className="pl-5">Zoom Out</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+Minus</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(100);
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span className="pl-5">Restore Default Zoom</span>
                <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+0</span>
              </button>
              <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
              <button
                type="button"
                onClick={() => {
                  setShowStatusBar((s) => !s);
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span className="flex items-center gap-2">
                  <span className="inline-flex w-3.5 justify-center">
                    {showStatusBar && <Check className="w-3.5 h-3.5 text-[#0067c0] dark:text-[#60cdff]" />}
                  </span>
                  <span>Status Bar</span>
                </span>
              </button>
            </div>
          )}
        </div>

        {/* HELP */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setActiveMenu((m) => (m === 'help' ? null : 'help'))}
            onMouseEnter={() => activeMenu && setActiveMenu('help')}
            className={menuBtnClass('help')}
          >
            Help
          </button>
          {activeMenu === 'help' && (
            <div className={dropdownPanelClass}>
              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  pushNotification(
                    'Notepad Tips',
                    'Shortcuts: Ctrl+S Save, Ctrl+F Find, Ctrl+H Replace, Ctrl+G Go To Line, F5 Insert Time/Date.',
                    'notepad'
                  );
                }}
                className={dropdownItemClass}
              >
                <span>View Help</span>
              </button>
              <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
              <button
                type="button"
                onClick={() => {
                  setAboutModal(true);
                  setActiveMenu(null);
                }}
                className={dropdownItemClass}
              >
                <span>About Notepad</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Floating Find / Replace Bar (Ctrl+F / Ctrl+H) */}
      {showFindBar && (
        <div className="z-30 flex flex-col gap-1.5 border-b border-[#d9d9d9] dark:border-[#383838] bg-[#f3f3f3] dark:bg-[#2b2b2b] px-3 py-2 text-[12px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={findInputRef}
              type="text"
              value={findQuery}
              onChange={(e) => {
                setFindQuery(e.target.value);
                setCurrentMatchIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  jumpToMatch(e.shiftKey ? currentMatchIdx - 1 : currentMatchIdx + 1);
                } else if (e.key === 'Escape') {
                  setShowFindBar(false);
                }
              }}
              placeholder="Find"
              className="w-48 sm:w-60 border border-[#b8b8b8] dark:border-[#555] bg-white dark:bg-[#1f1f1f] px-2 py-1 text-[12px] outline-none focus:border-[#0078d4]"
            />
            <button
              type="button"
              onClick={() => jumpToMatch(currentMatchIdx - 1)}
              disabled={findMatches.length === 0}
              title="Previous match"
              className="border border-[#c6c6c6] dark:border-[#505050] bg-white dark:bg-[#333] p-1 hover:bg-[#e5f1fb] dark:hover:bg-white/10 disabled:opacity-40"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => jumpToMatch(currentMatchIdx + 1)}
              disabled={findMatches.length === 0}
              title="Next match"
              className="border border-[#c6c6c6] dark:border-[#505050] bg-white dark:bg-[#333] p-1 hover:bg-[#e5f1fb] dark:hover:bg-white/10 disabled:opacity-40"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <label className="ml-1 flex items-center gap-1 text-[11px] text-[#444] dark:text-[#ccc]">
              <input
                type="checkbox"
                checked={matchCase}
                onChange={(e) => setMatchCase(e.target.checked)}
              />
              <span>Match case</span>
            </label>
            <span className="ml-1 text-[11px] text-[#666] dark:text-[#aaa] tabular-nums">
              {findQuery
                ? findMatches.length > 0
                  ? `${Math.min(currentMatchIdx + 1, findMatches.length)} of ${findMatches.length}`
                  : 'No matches'
                : ''}
            </span>
            <button
              type="button"
              onClick={() => setShowFindBar(false)}
              title="Close"
              className="ml-auto p-1 text-[#555] dark:text-[#ccc] hover:bg-black/8 dark:hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {showReplaceRow && (
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                placeholder="Replace with"
                className="w-48 sm:w-60 border border-[#b8b8b8] dark:border-[#555] bg-white dark:bg-[#1f1f1f] px-2 py-1 text-[12px] outline-none focus:border-[#0078d4]"
              />
              <button
                type="button"
                onClick={handleReplaceCurrent}
                disabled={findMatches.length === 0}
                className="border border-[#adadad] dark:border-[#555] bg-[#e1e1e1] dark:bg-[#383838] px-2.5 py-0.5 text-[11px] hover:bg-[#e5f1fb] dark:hover:bg-[#4a4a4a] disabled:opacity-40"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={handleReplaceAll}
                disabled={findMatches.length === 0}
                className="border border-[#adadad] dark:border-[#555] bg-[#e1e1e1] dark:bg-[#383838] px-2.5 py-0.5 text-[11px] hover:bg-[#e5f1fb] dark:hover:bg-[#4a4a4a] disabled:opacity-40"
              >
                Replace All
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Crisp Notepad Document Surface */}
      <div className="relative flex-1 min-h-0 bg-white dark:bg-[#1f1f1f]">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            commitContent(e.target.value);
            updateCursorPosition();
          }}
          onClick={updateCursorPosition}
          onKeyUp={updateCursorPosition}
          onSelect={updateCursorPosition}
          onContextMenu={handleEditorContextMenu}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              e.preventDefault();
              const el = e.currentTarget;
              const start = el.selectionStart;
              const end = el.selectionEnd;
              const next = content.slice(0, start) + '    ' + content.slice(end);
              commitContent(next);
              window.setTimeout(() => {
                el.setSelectionRange(start + 4, start + 4);
                updateCursorPosition();
              }, 0);
            }
          }}
          spellCheck={false}
          style={{
            fontFamily: activeFontCss,
            fontSize: `${computedFontPx}px`,
            fontWeight: fontConfig.style.includes('Bold') ? 700 : 400,
            fontStyle: fontConfig.style.includes('Italic') ? 'italic' : 'normal',
          }}
          className={`h-full w-full resize-none border-0 bg-white dark:bg-[#1f1f1f] px-2 py-1.5 text-[#111111] dark:text-[#f3f3f3] leading-[1.4] outline-none select-text overflow-y-scroll ${
            wordWrap ? 'whitespace-pre-wrap overflow-x-hidden' : 'whitespace-pre overflow-x-scroll'
          }`}
        />
      </div>

      {/* Authentic Windows Notepad Bottom Status Bar */}
      {showStatusBar && (
        <div className="flex h-[24px] shrink-0 items-center justify-between border-t border-[#d7d7d7] dark:border-[#333333] bg-[#f0f0f0] dark:bg-[#2b2b2b] text-[11px] text-[#333333] dark:text-[#cccccc] tabular-nums">
          <div className="flex-1 truncate px-2.5 text-[11px] text-[#555555] dark:text-[#aaaaaa]">
            {statusMessage}
          </div>

          <div className="flex h-full items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setGoToLineInput(String(cursorPos.ln));
                setGoToModal(true);
              }}
              title="Go To Line (Ctrl+G)"
              className="flex h-full min-w-[116px] items-center border-l border-[#d7d7d7] dark:border-[#3e3e3e] px-2.5 text-left hover:bg-black/5 dark:hover:bg-white/8"
            >
              Ln {cursorPos.ln}, Col {cursorPos.col}
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              title="Click to reset zoom to 100%"
              className="flex h-full min-w-[54px] items-center border-l border-[#d7d7d7] dark:border-[#3e3e3e] px-2.5 text-left hover:bg-black/5 dark:hover:bg-white/8"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={cycleLineEnding}
              title="Click to switch line ending"
              className="flex h-full min-w-[114px] items-center border-l border-[#d7d7d7] dark:border-[#3e3e3e] px-2.5 text-left hover:bg-black/5 dark:hover:bg-white/8"
            >
              {lineEnding}
            </button>
            <div className="flex h-full min-w-[74px] items-center border-l border-[#d7d7d7] dark:border-[#3e3e3e] px-2.5">
              UTF-8
            </div>
          </div>
        </div>
      )}

      {/* Editor Right-Click Context Menu */}
      {editorCtx && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{ left: editorCtx.x, top: editorCtx.y }}
          className="absolute z-50 w-44 border border-[#cccccc] dark:border-[#454545] bg-[#f2f2f2] dark:bg-[#2c2c2c] py-1 shadow-md text-[12px] text-[#1a1a1a] dark:text-[#f0f0f0]"
        >
          <button type="button" disabled={historyIndex === 0} onClick={handleUndo} className={dropdownItemClass}>
            <span>Undo</span>
            <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+Z</span>
          </button>
          <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
          <button type="button" onClick={handleCut} className={dropdownItemClass}>
            <span>Cut</span>
            <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+X</span>
          </button>
          <button type="button" onClick={handleCopy} className={dropdownItemClass}>
            <span>Copy</span>
            <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+C</span>
          </button>
          <button type="button" onClick={handlePaste} className={dropdownItemClass}>
            <span>Paste</span>
            <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+V</span>
          </button>
          <button type="button" onClick={handleDeleteSelection} className={dropdownItemClass}>
            <span>Delete</span>
          </button>
          <div className="my-1 border-t border-[#d7d7d7] dark:border-[#404040]" />
          <button type="button" onClick={handleSelectAll} className={dropdownItemClass}>
            <span>Select All</span>
            <span className="text-[11px] text-[#666] dark:text-[#aaa]">Ctrl+A</span>
          </button>
        </div>
      )}

      {/* Open File Dialog */}
      {openModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md border border-[#999] dark:border-[#555] bg-[#f0f0f0] dark:bg-[#2b2b2b] shadow-xl text-[12px] text-[#111] dark:text-[#f0f0f0]">
            <div className="flex items-center justify-between border-b border-[#d5d5d5] dark:border-[#404040] bg-white dark:bg-[#202020] px-3 py-2">
              <span className="font-medium">Open</span>
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                className="p-0.5 hover:bg-[#e81123] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3">
              <div className="mb-2 text-[11px] text-[#555] dark:text-[#aaa]">
                Select a text document from your PC:
              </div>
              <div className="max-h-52 overflow-y-auto border border-[#c6c6c6] dark:border-[#444] bg-white dark:bg-[#1c1c1c]">
                {openableFiles.length === 0 ? (
                  <div className="p-4 text-center text-[#777]">No text documents found.</div>
                ) : (
                  openableFiles.map((f) => {
                    const parent = fsItems.find((p) => p.id === f.parentId);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleOpenFileItem(f.id)}
                        className="flex w-full items-center justify-between px-2.5 py-1.5 text-left hover:bg-[#cce8ff] dark:hover:bg-[#0078d4]/40"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <FileText className="w-3.5 h-3.5 shrink-0 text-[#0078d4]" />
                          <span className="truncate">{f.name}</span>
                        </span>
                        <span className="ml-2 shrink-0 text-[10px] text-[#666] dark:text-[#aaa]">
                          {parent?.name || 'This PC'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setOpenModal(false)}
                  className="border border-[#adadad] dark:border-[#555] bg-[#e1e1e1] dark:bg-[#3a3a3a] px-4 py-1 hover:bg-[#e5f1fb] dark:hover:bg-[#4a4a4a]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save As Dialog */}
      {saveAsModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md border border-[#999] dark:border-[#555] bg-[#f0f0f0] dark:bg-[#2b2b2b] shadow-xl text-[12px] text-[#111] dark:text-[#f0f0f0]">
            <div className="flex items-center justify-between border-b border-[#d5d5d5] dark:border-[#404040] bg-white dark:bg-[#202020] px-3 py-2">
              <span className="font-medium">Save As</span>
              <button
                type="button"
                onClick={() => setSaveAsModal(false)}
                className="p-0.5 hover:bg-[#e81123] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-3 p-3">
              <div>
                <div className="mb-1 text-[11px] text-[#555] dark:text-[#aaa]">Save in:</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {SAVE_FOLDERS.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setSaveAsFolderId(folder.id)}
                      className={`flex items-center gap-1.5 border px-2.5 py-1.5 text-left ${
                        saveAsFolderId === folder.id
                          ? 'border-[#0078d4] bg-[#cce8ff] dark:bg-[#0078d4]/35'
                          : 'border-[#c6c6c6] dark:border-[#444] bg-white dark:bg-[#1f1f1f] hover:bg-[#e5f3ff] dark:hover:bg-white/5'
                      }`}
                    >
                      <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{folder.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="w-20 shrink-0 text-[#333] dark:text-[#ccc]">File name:</label>
                <input
                  type="text"
                  value={saveAsName}
                  onChange={(e) => setSaveAsName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') confirmSaveAs();
                  }}
                  autoFocus
                  className="flex-1 border border-[#7a7a7a] dark:border-[#555] bg-white dark:bg-[#1c1c1c] px-2 py-1 outline-none focus:border-[#0078d4]"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-20 shrink-0 text-[#333] dark:text-[#ccc]">Save as type:</span>
                <div className="flex-1 border border-[#c6c6c6] dark:border-[#444] bg-[#fafafa] dark:bg-[#222] px-2 py-1 text-[#555] dark:text-[#aaa]">
                  Text Documents (*.txt)
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={confirmSaveAs}
                  className="border border-[#0078d4] bg-[#e1e1e1] dark:bg-[#0078d4] px-5 py-1 font-medium text-[#111] dark:text-white hover:bg-[#cce8ff] dark:hover:bg-[#106ebe]"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setSaveAsModal(false)}
                  className="border border-[#adadad] dark:border-[#555] bg-[#e1e1e1] dark:bg-[#3a3a3a] px-4 py-1 hover:bg-[#e5f1fb] dark:hover:bg-[#4a4a4a]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Authentic Classic Notepad Font Dialog */}
      {fontModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md border border-[#999] dark:border-[#555] bg-[#f0f0f0] dark:bg-[#2b2b2b] shadow-xl text-[12px] text-[#111] dark:text-[#f0f0f0]">
            <div className="flex items-center justify-between border-b border-[#d5d5d5] dark:border-[#404040] bg-white dark:bg-[#202020] px-3 py-2">
              <span className="font-medium">Font</span>
              <button
                type="button"
                onClick={() => setFontModal(false)}
                className="p-0.5 hover:bg-[#e81123] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-3 p-3">
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-5">
                  <div className="mb-1">Font:</div>
                  <div className="h-32 overflow-y-auto border border-[#adadad] dark:border-[#505050] bg-white dark:bg-[#1c1c1c]">
                    {FONT_FAMILIES.map((f) => (
                      <button
                        key={f.label}
                        type="button"
                        onClick={() => setDraftFont((d) => ({ ...d, family: f.label }))}
                        style={{ fontFamily: f.css }}
                        className={`block w-full px-2 py-1 text-left ${
                          draftFont.family === f.label
                            ? 'bg-[#0078d4] text-white'
                            : 'hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="col-span-4">
                  <div className="mb-1">Font style:</div>
                  <div className="h-32 overflow-y-auto border border-[#adadad] dark:border-[#505050] bg-white dark:bg-[#1c1c1c]">
                    {FONT_STYLES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDraftFont((d) => ({ ...d, style: st }))}
                        className={`block w-full px-2 py-1 text-left ${
                          draftFont.style === st
                            ? 'bg-[#0078d4] text-white'
                            : 'hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="col-span-3">
                  <div className="mb-1">Size:</div>
                  <div className="h-32 overflow-y-auto border border-[#adadad] dark:border-[#505050] bg-white dark:bg-[#1c1c1c] tabular-nums">
                    {FONT_SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setDraftFont((d) => ({ ...d, size: sz }))}
                        className={`block w-full px-2 py-0.5 text-left ${
                          draftFont.size === sz
                            ? 'bg-[#0078d4] text-white'
                            : 'hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border border-[#cccccc] dark:border-[#444] p-2">
                <div className="mb-1 text-[11px] text-[#555] dark:text-[#aaa]">Sample</div>
                <div
                  style={{
                    fontFamily:
                      FONT_FAMILIES.find((f) => f.label === draftFont.family)?.css ||
                      FONT_FAMILIES[0].css,
                    fontSize: `${Math.min(28, Math.round((draftFont.size * 4) / 3))}px`,
                    fontWeight: draftFont.style.includes('Bold') ? 700 : 400,
                    fontStyle: draftFont.style.includes('Italic') ? 'italic' : 'normal',
                  }}
                  className="flex h-12 items-center justify-center overflow-hidden bg-white dark:bg-[#1c1c1c]"
                >
                  AaBbYyZz
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFontConfig(draftFont);
                    setFontModal(false);
                  }}
                  className="border border-[#0078d4] bg-[#e1e1e1] dark:bg-[#0078d4] px-5 py-1 font-medium text-[#111] dark:text-white hover:bg-[#cce8ff] dark:hover:bg-[#106ebe]"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => setFontModal(false)}
                  className="border border-[#adadad] dark:border-[#555] bg-[#e1e1e1] dark:bg-[#3a3a3a] px-4 py-1 hover:bg-[#e5f1fb] dark:hover:bg-[#4a4a4a]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Go To Line Dialog */}
      {goToModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-72 border border-[#999] dark:border-[#555] bg-[#f0f0f0] dark:bg-[#2b2b2b] shadow-xl text-[12px] text-[#111] dark:text-[#f0f0f0]">
            <div className="flex items-center justify-between border-b border-[#d5d5d5] dark:border-[#404040] bg-white dark:bg-[#202020] px-3 py-2">
              <span className="font-medium">Go To Line</span>
              <button
                type="button"
                onClick={() => setGoToModal(false)}
                className="p-0.5 hover:bg-[#e81123] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-3 p-3">
              <div>
                <label className="mb-1 block">Line number:</label>
                <input
                  type="number"
                  min={1}
                  value={goToLineInput}
                  onChange={(e) => setGoToLineInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleGoToLine();
                  }}
                  autoFocus
                  className="w-full border border-[#7a7a7a] dark:border-[#555] bg-white dark:bg-[#1c1c1c] px-2 py-1 outline-none focus:border-[#0078d4] tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleGoToLine}
                  className="border border-[#0078d4] bg-[#e1e1e1] dark:bg-[#0078d4] px-4 py-1 font-medium text-[#111] dark:text-white hover:bg-[#cce8ff] dark:hover:bg-[#106ebe]"
                >
                  Go To
                </button>
                <button
                  type="button"
                  onClick={() => setGoToModal(false)}
                  className="border border-[#adadad] dark:border-[#555] bg-[#e1e1e1] dark:bg-[#3a3a3a] px-4 py-1 hover:bg-[#e5f1fb] dark:hover:bg-[#4a4a4a]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* About Notepad Dialog */}
      {aboutModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-80 border border-[#999] dark:border-[#555] bg-[#f0f0f0] dark:bg-[#2b2b2b] shadow-xl text-[12px] text-[#111] dark:text-[#f0f0f0]">
            <div className="flex items-center justify-between border-b border-[#d5d5d5] dark:border-[#404040] bg-white dark:bg-[#202020] px-3 py-2">
              <span className="font-medium">About Notepad</span>
              <button
                type="button"
                onClick={() => setAboutModal(false)}
                className="p-0.5 hover:bg-[#e81123] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <AppIcon appId="notepad" className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-[14px] font-semibold">Windows Notepad</div>
                  <div className="text-[11px] text-[#555] dark:text-[#aaa]">Version 11.2409 (Build 22631)</div>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-[#444] dark:text-[#ccc]">
                © Microsoft Corporation. All rights reserved. Supports UTF-8 plain text editing, Find &amp; Replace, Word Wrap, custom Fonts, and virtual PC file saving.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setAboutModal(false)}
                  className="border border-[#0078d4] bg-[#e1e1e1] dark:bg-[#0078d4] px-5 py-1 font-medium text-[#111] dark:text-white hover:bg-[#cce8ff] dark:hover:bg-[#106ebe]"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
