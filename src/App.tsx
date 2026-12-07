import React, { useMemo } from 'react';
import { AnimatePresence } from 'motion/react';
import { OSProvider, useOS } from './context/OSContext';
import { Desktop } from './components/shell/Desktop';
import { Taskbar } from './components/shell/Taskbar';
import { WindowFrame } from './components/shell/WindowFrame';
import { StartMenu } from './components/shell/StartMenu';
import { QuickSettings } from './components/shell/QuickSettings';
import { NotificationCenter } from './components/shell/NotificationCenter';
import { WidgetsBoard } from './components/shell/WidgetsBoard';
import { TaskView } from './components/shell/TaskView';
import { VirtualTouchpad } from './components/shell/VirtualTouchpad';
import { LockAndPowerScreens } from './components/shell/LockAndPowerScreens';
import { RunDialog } from './components/shell/RunDialog';
import { FileExplorerApp } from './components/apps/FileExplorerApp';
import { EdgeBrowserApp } from './components/apps/EdgeBrowserApp';
import { NotepadApp } from './components/apps/NotepadApp';
import { CalculatorApp } from './components/apps/CalculatorApp';
import { TerminalApp } from './components/apps/TerminalApp';
import { PaintApp } from './components/apps/PaintApp';
import { PhotosApp } from './components/apps/PhotosApp';
import { SettingsApp } from './components/apps/SettingsApp';
import { StoreApp } from './components/apps/StoreApp';
import { ClockApp } from './components/apps/ClockApp';
import { Game2048App } from './components/apps/Game2048App';
import { CodeStudioApp } from './components/apps/CodeStudioApp';
import { TaskManagerApp } from './components/apps/TaskManagerApp';
import { WindowInstance } from './types/os';

function renderAppBody(win: WindowInstance) {
  switch (win.appId) {
    case 'explorer':
      return <FileExplorerApp initialFolderId={win.payload?.folderId} />;
    case 'edge':
      return <EdgeBrowserApp initialUrl={win.payload?.initialUrl} />;
    case 'notepad':
      return <NotepadApp initialFileId={win.payload?.fileId} windowId={win.id} />;
    case 'calculator':
      return <CalculatorApp />;
    case 'terminal':
      return <TerminalApp />;
    case 'paint':
      return <PaintApp />;
    case 'photos':
      return <PhotosApp initialFileId={win.payload?.fileId} />;
    case 'settings':
      return <SettingsApp initialTab={win.payload?.settingsTab} />;
    case 'store':
      return <StoreApp />;
    case 'clock':
      return <ClockApp />;
    case 'game2048':
      return <Game2048App />;
    case 'codestudio':
      return <CodeStudioApp initialFileId={win.payload?.fileId} />;
    case 'taskmgr':
      return <TaskManagerApp />;
  }
}

const Win11Workspace: React.FC = () => {
  const { windows, settings, viewport } = useOS();

  const stageStyle = useMemo<React.CSSProperties>(() => {
    if (viewport.isRotatedLandscape) {
      return {
        position: 'fixed',
        top: 0,
        left: 0,
        width: viewport.stageWidth,
        height: viewport.stageHeight,
        transformOrigin: 'top left',
        transform: `translate(${viewport.vw}px, 0px) rotate(90deg) scale(${viewport.stageScale})`,
      };
    }
    if (viewport.stageScale < 1) {
      return {
        position: 'fixed',
        top: 0,
        left: 0,
        width: viewport.stageWidth,
        height: viewport.stageHeight,
        transformOrigin: 'top left',
        transform: `scale(${viewport.stageScale})`,
      };
    }
    return {
      position: 'fixed',
      inset: 0,
      width: '100%',
      height: '100%',
    };
  }, [viewport]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      {/* Automatic Landscape Widescreen Windows 11 Stage */}
      <div style={stageStyle} className="overflow-hidden">
        {/* Desktop Wallpaper, Icons, Marquee Selection & Context Menu */}
        <Desktop />

        {/* Open Application Windows */}
        <AnimatePresence>
          {windows.map((win) => (
            <WindowFrame key={win.id} win={win}>
              {renderAppBody(win)}
            </WindowFrame>
          ))}
        </AnimatePresence>

        {/* Authentic Windows 11 Overlays & Dialogs */}
        <StartMenu />
        <QuickSettings />
        <NotificationCenter />
        <WidgetsBoard />
        <TaskView />
        <RunDialog />

        {/* Exact 48px Centered Windows 11 Taskbar */}
        <Taskbar />

        {/* Floating Laptop Touchpad & Movable Windows Cursor */}
        <VirtualTouchpad />

        {/* Lock Screen, Restart Boot Spinner, Sleep & Shutdown */}
        <LockAndPowerScreens />

        {/* Hardware Display Brightness Overlay */}
        {settings.brightness < 100 && (
          <div
            style={{ opacity: (100 - settings.brightness) / 115 }}
            className="pointer-events-none absolute inset-0 z-[250] bg-black transition-opacity duration-200"
          />
        )}

        {/* Hardware Night Light Warm Amber Tint */}
        {settings.nightLight && (
          <div className="pointer-events-none absolute inset-0 z-[249] bg-amber-500/16 mix-blend-multiply" />
        )}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <OSProvider>
      <Win11Workspace />
    </OSProvider>
  );
}
