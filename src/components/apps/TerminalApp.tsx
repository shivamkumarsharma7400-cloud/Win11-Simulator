import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, X } from 'lucide-react';
import { useOS } from '../../context/OSContext';

type ShellProfile = 'cmd' | 'powershell' | 'ubuntu';

interface TermLine {
  id: string;
  text: string;
  color?: string;
}

interface TermTab {
  id: string;
  profile: ShellProfile;
  title: string;
  cwdId: string; // 'user-home' | 'drive-c' | 'drive-d' | any folder FSItem id
  lines: TermLine[];
  history: string[];
  bgHex: string;
  fgHex: string;
}

const CMD_COLOR_MAP: Record<string, string> = {
  '0': '#0c0c0c',
  '1': '#0037da',
  '2': '#13a10e',
  '3': '#3a96dd',
  '4': '#c50f1f',
  '5': '#881798',
  '6': '#c19c00',
  '7': '#cccccc',
  '8': '#767676',
  '9': '#3b78ff',
  a: '#16c60c',
  b: '#61d6d6',
  c: '#e74856',
  d: '#b4009e',
  e: '#f9f1a5',
  f: '#f2f2f2',
};

function createBannerLines(profile: ShellProfile): TermLine[] {
  const ts = Date.now();
  if (profile === 'powershell') {
    return [
      { id: `b_${ts}_1`, text: 'Windows PowerShell' },
      { id: `b_${ts}_2`, text: 'Copyright (C) Microsoft Corporation. All rights reserved.' },
      { id: `b_${ts}_3`, text: '' },
      {
        id: `b_${ts}_4`,
        text: 'Install the latest PowerShell for new features and improvements! https://aka.ms/PSWindows',
      },
      { id: `b_${ts}_5`, text: '' },
    ];
  }
  if (profile === 'ubuntu') {
    return [
      {
        id: `b_${ts}_1`,
        text: 'Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 5.15.153.1-microsoft-standard-WSL2 x86_64)',
      },
      { id: `b_${ts}_2`, text: '' },
      { id: `b_${ts}_3`, text: ' * Documentation:  https://help.ubuntu.com' },
      { id: `b_${ts}_4`, text: ' * Management:     https://landscape.canonical.com' },
      { id: `b_${ts}_5`, text: '' },
    ];
  }
  return [
    { id: `b_${ts}_1`, text: 'Microsoft Windows [Version 10.0.22631.4460]' },
    { id: `b_${ts}_2`, text: '(c) Microsoft Corporation. All rights reserved.' },
    { id: `b_${ts}_3`, text: '' },
  ];
}

function createTab(profile: ShellProfile): TermTab {
  return {
    id: `term_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    profile,
    title:
      profile === 'cmd'
        ? 'Command Prompt'
        : profile === 'powershell'
          ? 'Windows PowerShell'
          : 'Ubuntu',
    cwdId: 'user-home',
    lines: createBannerLines(profile),
    history: [],
    bgHex: '#0c0c0c',
    fgHex: '#cccccc',
  };
}

const ProfileGlyph: React.FC<{ profile: ShellProfile }> = ({ profile }) => {
  if (profile === 'powershell') {
    return (
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] bg-[#012456] text-[9px] font-bold text-white border border-sky-400/40">
        &gt;_
      </span>
    );
  }
  if (profile === 'ubuntu') {
    return (
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#e95420] text-[9px] font-bold text-white">
        U
      </span>
    );
  }
  return (
    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] bg-[#0c0c0c] text-[8px] font-bold text-white border border-white/35">
      C:\
    </span>
  );
};

export const TerminalApp: React.FC = () => {
  const { fsItems, createFSItem, updateFSItem, moveToTrash, openApp, windows, settings } = useOS();

  const [tabs, setTabs] = useState<TermTab[]>(() => [createTab('cmd')]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [input, setInput] = useState('');
  const [histIdx, setHistIdx] = useState(-1);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(true);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const userSlug = (settings.userName || 'User').replace(/\s+/g, '');

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [activeTab.lines.length, activeTab.id]);

  // Build authentic Windows path string from cwdId
  const getWindowsPath = (cwdId: string): string => {
    if (cwdId === 'user-home') return `C:\\Users\\${userSlug}`;
    if (cwdId === 'drive-c') return 'C:\\';
    if (cwdId === 'drive-d') return 'D:\\';
    if (
      ['root-desktop', 'root-documents', 'root-downloads', 'root-music', 'root-pictures', 'root-videos', 'root-3d'].includes(
        cwdId
      )
    ) {
      const f = fsItems.find((i) => i.id === cwdId);
      return `C:\\Users\\${userSlug}\\${f?.name || ''}`;
    }

    const segments: string[] = [];
    let cur = fsItems.find((i) => i.id === cwdId);
    let guard = 0;
    while (cur && guard < 12) {
      if (cur.id === 'drive-c') {
        segments.unshift('C:');
        break;
      }
      if (cur.id === 'drive-d') {
        segments.unshift('D:');
        break;
      }
      if (
        ['root-desktop', 'root-documents', 'root-downloads', 'root-music', 'root-pictures', 'root-videos', 'root-3d'].includes(
          cur.id
        )
      ) {
        segments.unshift(`C:\\Users\\${userSlug}\\${cur.name}`);
        break;
      }
      segments.unshift(cur.name);
      cur = cur.parentId ? fsItems.find((i) => i.id === cur!.parentId) : undefined;
      guard += 1;
    }
    if (segments.length === 0) return `C:\\Users\\${userSlug}`;
    return segments.join('\\');
  };

  const getPrompt = (tab: TermTab): string => {
    const winPath = getWindowsPath(tab.cwdId);
    if (tab.profile === 'powershell') return `PS ${winPath}>`;
    if (tab.profile === 'ubuntu') {
      const linuxPath =
        tab.cwdId === 'user-home'
          ? '~'
          : winPath
              .replace(/^C:\\Users\\[^\\]+/, '~')
              .replace(/^C:\\/, '/mnt/c/')
              .replace(/^D:\\/, '/mnt/d/')
              .replace(/\\/g, '/');
      return `${userSlug.toLowerCase()}@WINDOWS11:${linuxPath}$`;
    }
    return `${winPath}>`;
  };

  const getChildrenOf = (cwdId: string) => {
    if (cwdId === 'user-home') {
      return fsItems.filter(
        (i) =>
          !i.inTrash &&
          ['root-3d', 'root-desktop', 'root-documents', 'root-downloads', 'root-music', 'root-pictures', 'root-videos'].includes(
            i.id
          )
      );
    }
    return fsItems.filter((i) => i.parentId === cwdId && !i.inTrash);
  };

  const updateActiveTab = (updater: (tab: TermTab) => TermTab) => {
    setTabs((prev) => prev.map((t) => (t.id === activeTab.id ? updater(t) : t)));
  };

  const appendLinesToTab = (tabId: string, entries: Array<{ text: string; color?: string }>) => {
    const stamp = Date.now();
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId
          ? {
              ...t,
              lines: [
                ...t.lines,
                ...entries.map((e, i) => ({
                  ...e,
                  id: `ln_${stamp}_${i}_${Math.random().toString(36).slice(2, 5)}`,
                })),
              ],
            }
          : t
      )
    );
  };

  const addNewTab = (profile: ShellProfile) => {
    const next = createTab(profile);
    setTabs((prev) => [...prev, next]);
    setActiveTabId(next.id);
    setInput('');
    setHistIdx(-1);
    setProfileMenuOpen(false);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      const fresh = createTab('cmd');
      setTabs([fresh]);
      setActiveTabId(fresh.id);
      return;
    }
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) setActiveTabId(remaining[remaining.length - 1].id);
  };

  const runCommand = (raw: string) => {
    const prompt = getPrompt(activeTab);
    const trimmed = raw.trim();

    if (!trimmed) {
      appendLinesToTab(activeTab.id, [{ text: prompt }]);
      return;
    }

    updateActiveTab((tab) => ({
      ...tab,
      history: [trimmed, ...tab.history].slice(0, 50),
      lines: [
        ...tab.lines,
        {
          id: `cmd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          text: `${prompt}${tab.profile === 'cmd' ? '' : ' '}${trimmed}`,
        },
      ],
    }));
    setHistIdx(-1);

    const tabId = activeTab.id;
    const cwdId = activeTab.cwdId;
    const winPath = getWindowsPath(cwdId);

    // Handle drive switching directly (C: or D:)
    if (/^[cd]:$/i.test(trimmed)) {
      const nextDrive = trimmed.toLowerCase() === 'd:' ? 'drive-d' : 'drive-c';
      updateActiveTab((tab) => ({ ...tab, cwdId: nextDrive }));
      appendLinesToTab(tabId, [{ text: '' }]);
      return;
    }

    // Handle echo redirection: echo hello > note.txt
    const echoRedir = trimmed.match(/^echo\s+(.+?)\s*>\s*([^\s]+)$/i);
    if (echoRedir) {
      const content = echoRedir[1].replace(/^["']|["']$/g, '');
      const fileName = echoRedir[2];
      const targetDir = cwdId === 'user-home' ? 'root-documents' : cwdId;
      const existing = fsItems.find(
        (i) => i.parentId === targetDir && !i.inTrash && i.name.toLowerCase() === fileName.toLowerCase()
      );
      if (existing) {
        updateFSItem(existing.id, { content });
      } else {
        createFSItem(targetDir, fileName, 'text', content);
      }
      appendLinesToTab(tabId, [{ text: '' }]);
      return;
    }

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    switch (cmd) {
      case 'cls':
      case 'clear':
        updateActiveTab((tab) => ({ ...tab, lines: [] }));
        break;

      case 'exit':
        closeTab(tabId);
        break;

      case 'help':
        appendLinesToTab(tabId, [
          { text: 'For more information on a specific command, type HELP command-name' },
          { text: 'CD             Displays the name of or changes the current directory.' },
          { text: 'CLS            Clears the screen.' },
          { text: 'COLOR          Sets the default console foreground and background colors.' },
          { text: 'DATE           Displays the current date.' },
          { text: 'DEL            Deletes one or more files.' },
          { text: 'DIR            Displays a list of files and subdirectories in a directory.' },
          { text: 'ECHO           Displays messages, or writes text to a file (echo hi > a.txt).' },
          { text: 'EXIT           Quits the CMD.EXE program (command interpreter).' },
          { text: 'HOSTNAME       Prints the name of the current host.' },
          { text: 'IPCONFIG       Displays current TCP/IP network configuration values.' },
          { text: 'MKDIR          Creates a directory.' },
          { text: 'PING           Sends ICMP echo requests to a network host.' },
          { text: 'SYSTEMINFO     Displays machine specific properties and configuration.' },
          { text: 'TASKLIST       Displays all currently running tasks.' },
          { text: 'TIME           Displays the system time.' },
          { text: 'TITLE          Sets the window title for a CMD.EXE session.' },
          { text: 'TREE           Graphically displays the directory structure of a path.' },
          { text: 'TYPE           Displays the contents of a text file.' },
          { text: 'VER            Displays the Windows version.' },
          { text: 'WHOAMI         Displays user and group information.' },
          { text: '' },
        ]);
        break;

      case 'dir':
      case 'ls': {
        const children = getChildrenOf(cwdId);
        const driveLetter = winPath.startsWith('D:') ? 'D' : 'C';
        const volumeName = driveLetter === 'D' ? 'Local Disk' : 'Windows';
        let fileCount = 0;
        let dirCount = 0;
        let totalBytes = 0;

        const out: Array<{ text: string }> = [
          { text: ` Volume in drive ${driveLetter} is ${volumeName}` },
          { text: ' Volume Serial Number is 8A4F-21C9' },
          { text: '' },
          { text: ` Directory of ${winPath}` },
          { text: '' },
        ];

        const nowFmt = new Date().toLocaleDateString('en-GB').replace(/\//g, '-') + '  10:15 AM';
        out.push({ text: `${nowFmt}    <DIR>          .` });
        out.push({ text: `${nowFmt}    <DIR>          ..` });
        dirCount += 2;

        children
          .sort((a, b) => a.name.localeCompare(b.name))
          .forEach((item) => {
            const d = new Date(item.updatedAt);
            const dateStr = d.toLocaleDateString('en-GB').replace(/\//g, '-');
            const timeStr = d
              .toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
              .padStart(8, ' ');
            if (item.type === 'folder') {
              dirCount += 1;
              out.push({ text: `${dateStr}  ${timeStr}    <DIR>          ${item.name}` });
            } else {
              fileCount += 1;
              totalBytes += item.sizeBytes;
              const sizeCol = item.sizeBytes.toLocaleString().padStart(14, ' ');
              out.push({ text: `${dateStr}  ${timeStr}    ${sizeCol} ${item.name}` });
            }
          });

        out.push({
          text: `${String(fileCount).padStart(16, ' ')} File(s) ${totalBytes.toLocaleString().padStart(14, ' ')} bytes`,
        });
        out.push({
          text: `${String(dirCount).padStart(16, ' ')} Dir(s)  101,428,912,128 bytes free`,
        });
        out.push({ text: '' });
        appendLinesToTab(tabId, out);
        break;
      }

      case 'pwd':
        appendLinesToTab(tabId, [{ text: winPath }, { text: '' }]);
        break;

      case 'cd': {
        const cleanArg = arg.replace(/^["']|["']$/g, '').trim();
        if (!cleanArg) {
          appendLinesToTab(tabId, [{ text: winPath }, { text: '' }]);
          break;
        }
        if (cleanArg === '\\' || cleanArg === '/') {
          const rootDrive = winPath.startsWith('D:') ? 'drive-d' : 'drive-c';
          updateActiveTab((tab) => ({ ...tab, cwdId: rootDrive }));
          appendLinesToTab(tabId, [{ text: '' }]);
          break;
        }
        if (cleanArg === '~') {
          updateActiveTab((tab) => ({ ...tab, cwdId: 'user-home' }));
          appendLinesToTab(tabId, [{ text: '' }]);
          break;
        }
        if (cleanArg === '..') {
          if (cwdId === 'user-home') {
            updateActiveTab((tab) => ({ ...tab, cwdId: 'c-users' }));
          } else if (
            ['root-3d', 'root-desktop', 'root-documents', 'root-downloads', 'root-music', 'root-pictures', 'root-videos'].includes(
              cwdId
            )
          ) {
            updateActiveTab((tab) => ({ ...tab, cwdId: 'user-home' }));
          } else {
            const curItem = fsItems.find((i) => i.id === cwdId);
            if (curItem?.parentId) {
              updateActiveTab((tab) => ({ ...tab, cwdId: curItem.parentId! }));
            }
          }
          appendLinesToTab(tabId, [{ text: '' }]);
          break;
        }

        const children = getChildrenOf(cwdId);
        const directMatch = children.find(
          (c) => c.type === 'folder' && c.name.toLowerCase() === cleanArg.toLowerCase()
        );
        const globalMatch =
          directMatch ||
          fsItems.find(
            (f) =>
              f.type === 'folder' &&
              !f.inTrash &&
              (f.name.toLowerCase() === cleanArg.toLowerCase() || f.id === `root-${cleanArg.toLowerCase()}`)
          );

        if (globalMatch) {
          updateActiveTab((tab) => ({ ...tab, cwdId: globalMatch.id }));
          appendLinesToTab(tabId, [{ text: '' }]);
        } else {
          appendLinesToTab(tabId, [
            { text: 'The system cannot find the path specified.' },
            { text: '' },
          ]);
        }
        break;
      }

      case 'mkdir':
      case 'md': {
        const name = arg.replace(/^["']|["']$/g, '').trim();
        if (!name) {
          appendLinesToTab(tabId, [{ text: 'The syntax of the command is incorrect.' }, { text: '' }]);
        } else {
          const targetDir = cwdId === 'user-home' ? 'root-desktop' : cwdId;
          createFSItem(targetDir, name, 'folder');
          appendLinesToTab(tabId, [{ text: '' }]);
        }
        break;
      }

      case 'touch': {
        const name = arg.replace(/^["']|["']$/g, '').trim();
        if (!name) {
          appendLinesToTab(tabId, [{ text: 'The syntax of the command is incorrect.' }, { text: '' }]);
        } else {
          const targetDir = cwdId === 'user-home' ? 'root-documents' : cwdId;
          createFSItem(targetDir, name, 'text', '');
          appendLinesToTab(tabId, [{ text: '' }]);
        }
        break;
      }

      case 'type':
      case 'cat': {
        const name = arg.replace(/^["']|["']$/g, '').trim();
        const file = getChildrenOf(cwdId).find((f) => f.name.toLowerCase() === name.toLowerCase());
        if (!file) {
          appendLinesToTab(tabId, [{ text: 'The system cannot find the file specified.' }, { text: '' }]);
        } else if (file.type === 'folder') {
          appendLinesToTab(tabId, [{ text: 'Access is denied.' }, { text: '' }]);
        } else {
          appendLinesToTab(tabId, [{ text: file.content || '' }, { text: '' }]);
        }
        break;
      }

      case 'del':
      case 'rm':
      case 'rmdir':
      case 'rd': {
        const name = arg.replace(/^["']|["']$/g, '').trim();
        const item = getChildrenOf(cwdId).find((f) => f.name.toLowerCase() === name.toLowerCase());
        if (!item) {
          appendLinesToTab(tabId, [{ text: `Could Not Find ${winPath}\\${name}` }, { text: '' }]);
        } else if (item.isSystem) {
          appendLinesToTab(tabId, [{ text: 'Access is denied.' }, { text: '' }]);
        } else {
          moveToTrash(item.id);
          appendLinesToTab(tabId, [{ text: '' }]);
        }
        break;
      }

      case 'ver':
        appendLinesToTab(tabId, [
          { text: '' },
          { text: 'Microsoft Windows [Version 10.0.22631.4460]' },
          { text: '' },
        ]);
        break;

      case 'whoami':
        appendLinesToTab(tabId, [{ text: `windows11-pc\\${userSlug.toLowerCase()}` }, { text: '' }]);
        break;

      case 'hostname':
        appendLinesToTab(tabId, [{ text: 'WINDOWS11-PC' }, { text: '' }]);
        break;

      case 'date':
        appendLinesToTab(tabId, [
          { text: `The current date is: ${new Date().toLocaleDateString('en-GB')}` },
          { text: '' },
        ]);
        break;

      case 'time':
        appendLinesToTab(tabId, [
          { text: `The current time is: ${new Date().toLocaleTimeString('en-GB')}` },
          { text: '' },
        ]);
        break;

      case 'echo':
        appendLinesToTab(tabId, [{ text: arg || 'ECHO is on.' }, { text: '' }]);
        break;

      case 'title':
        if (arg.trim()) {
          updateActiveTab((tab) => ({ ...tab, title: arg.trim() }));
        }
        appendLinesToTab(tabId, [{ text: '' }]);
        break;

      case 'color': {
        const hex = arg.trim().toLowerCase();
        if (!hex) {
          updateActiveTab((tab) => ({ ...tab, bgHex: '#0c0c0c', fgHex: '#cccccc' }));
          appendLinesToTab(tabId, [{ text: '' }]);
        } else if (/^[0-9a-f]{2}$/.test(hex) && hex[0] !== hex[1]) {
          updateActiveTab((tab) => ({
            ...tab,
            bgHex: CMD_COLOR_MAP[hex[0]] || '#0c0c0c',
            fgHex: CMD_COLOR_MAP[hex[1]] || '#cccccc',
          }));
          appendLinesToTab(tabId, [{ text: '' }]);
        } else {
          appendLinesToTab(tabId, [
            { text: 'Sets the default console foreground and background colors.' },
            { text: 'Example: COLOR 0A (Green on Black), COLOR 07 (Default), COLOR 1F (White on Blue)' },
            { text: '' },
          ]);
        }
        break;
      }

      case 'ipconfig':
        appendLinesToTab(tabId, [
          { text: '' },
          { text: 'Windows IP Configuration' },
          { text: '' },
          { text: 'Wireless LAN adapter Wi-Fi:' },
          { text: '' },
          { text: '   Connection-specific DNS Suffix  . : home.local' },
          { text: '   Link-local IPv6 Address . . . . . : fe80::4c2b:81a0:9d14:7e21%12' },
          { text: '   IPv4 Address. . . . . . . . . . . : 192.168.1.104' },
          { text: '   Subnet Mask . . . . . . . . . . . : 255.255.255.0' },
          { text: '   Default Gateway . . . . . . . . . : 192.168.1.1' },
          { text: '' },
        ]);
        break;

      case 'ping': {
        const host = arg.trim() || 'google.com';
        const ip = host === 'localhost' || host === '127.0.0.1' ? '127.0.0.1' : '142.250.190.78';
        appendLinesToTab(tabId, [
          { text: '' },
          { text: `Pinging ${host} [${ip}] with 32 bytes of data:` },
        ]);
        const times = [14, 12, 16, 13];
        times.forEach((ms, i) => {
          window.setTimeout(() => {
            appendLinesToTab(tabId, [
              { text: `Reply from ${ip}: bytes=32 time=${ms}ms TTL=57` },
            ]);
            if (i === times.length - 1) {
              appendLinesToTab(tabId, [
                { text: '' },
                { text: `Ping statistics for ${ip}:` },
                { text: '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),' },
                { text: 'Approximate round trip times in milli-seconds:' },
                { text: '    Minimum = 12ms, Maximum = 16ms, Average = 13ms' },
                { text: '' },
              ]);
            }
          }, (i + 1) * 320);
        });
        break;
      }

      case 'systeminfo':
        appendLinesToTab(tabId, [
          { text: '' },
          { text: 'Host Name:                 WINDOWS11-PC' },
          { text: 'OS Name:                   Microsoft Windows 11 Pro' },
          { text: 'OS Version:                10.0.22631 N/A Build 22631' },
          { text: 'OS Manufacturer:           Microsoft Corporation' },
          { text: 'System Type:               x64-based PC' },
          { text: 'Processor(s):              1 Processor(s) Installed. [01]: Intel64 Family 6 Model 154' },
          { text: 'Total Physical Memory:     16,128 MB' },
          { text: 'Available Physical Memory: 11,490 MB' },
          { text: 'Network Card(s):           1 NIC(s) Installed. [01]: Intel(R) Wi-Fi 6E AX211 160MHz' },
          { text: '' },
        ]);
        break;

      case 'tasklist': {
        const rows = [
          { text: '' },
          { text: 'Image Name                     PID Session Name        Session#    Mem Usage' },
          { text: '========================= ======== ================ =========== ============' },
          { text: 'System Idle Process              0 Services                   0          8 K' },
          { text: 'explorer.exe                  4120 Console                    1    118,420 K' },
          { text: 'WindowsTerminal.exe           6844 Console                    1     64,128 K' },
          ...windows.map((w, idx) => ({
            text: `${`${w.appId}.exe`.padEnd(25)} ${String(7200 + idx * 144).padStart(8)} Console                    1 ${`${48 + idx * 19},320 K`.padStart(12)}`,
          })),
          { text: '' },
        ];
        appendLinesToTab(tabId, rows);
        break;
      }

      case 'tree': {
        const children = getChildrenOf(cwdId).filter((c) => c.type === 'folder');
        const treeLines: Array<{ text: string }> = [
          { text: `Folder PATH listing for volume Windows` },
          { text: `${winPath}` },
        ];
        if (children.length === 0) {
          treeLines.push({ text: 'No subfolders exist' });
        } else {
          children.forEach((folder, idx) => {
            const isLast = idx === children.length - 1;
            treeLines.push({ text: `${isLast ? '└───' : '├───'}${folder.name}` });
            const subs = fsItems.filter((s) => s.parentId === folder.id && s.type === 'folder' && !s.inTrash);
            subs.forEach((sub, sIdx) => {
              const sLast = sIdx === subs.length - 1;
              treeLines.push({
                text: `${isLast ? '    ' : '│   '}${sLast ? '└───' : '├───'}${sub.name}`,
              });
            });
          });
        }
        treeLines.push({ text: '' });
        appendLinesToTab(tabId, treeLines);
        break;
      }

      case 'calc':
        openApp('calculator');
        appendLinesToTab(tabId, [{ text: '' }]);
        break;

      case 'notepad':
        openApp('notepad');
        appendLinesToTab(tabId, [{ text: '' }]);
        break;

      case 'chrome':
        openApp('edge');
        appendLinesToTab(tabId, [{ text: '' }]);
        break;

      case 'explorer':
        openApp('explorer');
        appendLinesToTab(tabId, [{ text: '' }]);
        break;

      case 'mspaint':
      case 'paint':
        openApp('paint');
        appendLinesToTab(tabId, [{ text: '' }]);
        break;

      case 'taskmgr':
        openApp('taskmgr');
        appendLinesToTab(tabId, [{ text: '' }]);
        break;

      default:
        appendLinesToTab(tabId, [
          {
            text: `'${parts[0]}' is not recognized as an internal or external command,`,
          },
          { text: 'operable program or batch file.' },
          { text: '' },
        ]);
    }
  };

  const handleTabAutocomplete = () => {
    const parts = input.split(' ');
    if (parts.length < 2) return;
    const prefix = parts[parts.length - 1].toLowerCase();
    const match = getChildrenOf(activeTab.cwdId).find((item) =>
      item.name.toLowerCase().startsWith(prefix)
    );
    if (match) {
      parts[parts.length - 1] = match.name.includes(' ') ? `"${match.name}"` : match.name;
      setInput(parts.join(' '));
    }
  };

  const promptText = getPrompt(activeTab);

  return (
    <div
      onClick={() => {
        setProfileMenuOpen(false);
        inputRef.current?.focus();
      }}
      className="flex h-full flex-col bg-[#0c0c0c] select-text"
    >
      {/* Authentic Windows 11 Terminal Tab Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-[34px] items-end gap-1 bg-[#202020] px-2 pt-1 text-[12px] text-slate-200 select-none"
      >
        <div className="flex items-end gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                onClick={() => {
                  setActiveTabId(tab.id);
                  setInput('');
                  setHistIdx(-1);
                  window.setTimeout(() => inputRef.current?.focus(), 10);
                }}
                className={`flex h-[28px] max-w-[200px] min-w-[130px] cursor-pointer items-center justify-between gap-2 rounded-t-[7px] px-2.5 transition-colors ${
                  isActive
                    ? 'bg-[#0c0c0c] text-white'
                    : 'bg-transparent text-slate-400 hover:bg-white/8 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ProfileGlyph profile={tab.profile} />
                  <span className="truncate text-[11.5px]">{tab.title}</span>
                </div>
                <button
                  type="button"
                  aria-label="Close tab"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(tab.id);
                  }}
                  className="rounded p-0.5 opacity-60 hover:bg-white/15 hover:opacity-100"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* + New Tab & Profile Dropdown */}
        <div className="mb-1 ml-0.5 flex items-center">
          <button
            type="button"
            title="New Command Prompt tab"
            onClick={() => addNewTab('cmd')}
            className="flex h-6 w-6 items-center justify-center rounded-l-md hover:bg-white/10"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <div className="relative">
            <button
              type="button"
              title="Open profile menu"
              onClick={() => setProfileMenuOpen((o) => !o)}
              className="flex h-6 w-5 items-center justify-center rounded-r-md border-l border-white/10 hover:bg-white/10"
            >
              <ChevronDown className="w-3 h-3" />
            </button>

            {profileMenuOpen && (
              <div className="win-window-shadow absolute left-0 top-full mt-1 z-40 w-48 rounded-lg border border-white/15 bg-[#2b2b2b] p-1 text-[12px] text-slate-100">
                <button
                  type="button"
                  onClick={() => addNewTab('cmd')}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-white/10"
                >
                  <ProfileGlyph profile="cmd" />
                  <span>Command Prompt</span>
                </button>
                <button
                  type="button"
                  onClick={() => addNewTab('powershell')}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-white/10"
                >
                  <ProfileGlyph profile="powershell" />
                  <span>Windows PowerShell</span>
                </button>
                <button
                  type="button"
                  onClick={() => addNewTab('ubuntu')}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-white/10"
                >
                  <ProfileGlyph profile="ubuntu" />
                  <span>Ubuntu (WSL)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pure Authentic Console Buffer */}
      <div
        style={{
          backgroundColor: activeTab.bgHex,
          color: activeTab.fgHex,
          fontFamily: '"Cascadia Mono", Consolas, "Courier New", monospace',
        }}
        className="flex-1 overflow-y-auto px-3 py-2 text-[13px] leading-[1.38]"
      >
        {activeTab.lines.map((line) => (
          <pre
            key={line.id}
            style={line.color ? { color: line.color } : undefined}
            className="whitespace-pre-wrap break-words font-inherit min-h-[1.38em]"
          >
            {line.text}
          </pre>
        ))}

        {/* Authentic Live Prompt Line with Blinking Underscore Cursor */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(input);
            setInput('');
          }}
          className="flex items-center"
        >
          <span className="shrink-0 whitespace-pre">
            {promptText}
            {activeTab.profile === 'cmd' ? '' : ' '}
          </span>
          <div className="relative flex flex-1 items-center">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  e.preventDefault();
                  handleTabAutocomplete();
                } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
                  e.preventDefault();
                  appendLinesToTab(activeTab.id, [
                    { text: `${promptText}${activeTab.profile === 'cmd' ? '' : ' '}${input}^C` },
                    { text: '' },
                  ]);
                  setInput('');
                } else if (e.key === 'ArrowUp' && activeTab.history.length > 0) {
                  e.preventDefault();
                  const next = Math.min(activeTab.history.length - 1, histIdx + 1);
                  setHistIdx(next);
                  setInput(activeTab.history[next]);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  if (histIdx <= 0) {
                    setHistIdx(-1);
                    setInput('');
                  } else {
                    const next = histIdx - 1;
                    setHistIdx(next);
                    setInput(activeTab.history[next]);
                  }
                }
              }}
              autoFocus
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              style={{ color: activeTab.fgHex }}
              className="w-full bg-transparent caret-white outline-none font-inherit"
            />
            {isFocused && input.length === 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 bottom-[1px] h-[2px] w-[8px] animate-pulse bg-[#cccccc]"
              />
            )}
          </div>
        </form>
        <div ref={endRef} />
      </div>
    </div>
  );
};
