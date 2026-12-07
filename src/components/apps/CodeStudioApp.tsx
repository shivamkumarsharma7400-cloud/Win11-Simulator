import React, { useMemo, useState } from 'react';
import { Play, Save, Eye, Code2, Check } from 'lucide-react';
import { useOS } from '../../context/OSContext';

interface CodeStudioProps {
  initialFileId?: string;
}

const DEFAULT_HTML = `<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: system-ui, sans-serif;
      background: linear-gradient(135deg, #0f172a, #1d4ed8);
      color: #f8fafc;
    }
    .box {
      padding: 2rem;
      border-radius: 16px;
      background: rgba(255,255,255,0.1);
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="box">
    <h1>Win11 Code Studio</h1>
    <p>Write HTML, CSS & JS and run it live!</p>
  </div>
</body>
</html>`;

export const CodeStudioApp: React.FC<CodeStudioProps> = ({ initialFileId }) => {
  const { fsItems, updateFSItem, createFSItem, pushNotification } = useOS();

  const codeFiles = useMemo(
    () => fsItems.filter((f) => f.type === 'code' && !f.inTrash),
    [fsItems]
  );

  const initialFile =
    (initialFileId ? fsItems.find((f) => f.id === initialFileId) : codeFiles[0]) || null;

  const [fileId, setFileId] = useState<string | null>(initialFile?.id || null);
  const [fileName, setFileName] = useState(initialFile?.name || 'index.html');
  const [code, setCode] = useState(initialFile?.content || DEFAULT_HTML);
  const [previewDoc, setPreviewDoc] = useState(initialFile?.content || DEFAULT_HTML);
  const [mobilePane, setMobilePane] = useState<'code' | 'preview'>('code');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (fileId) {
      updateFSItem(fileId, { name: fileName, content: code });
    } else {
      const created = createFSItem('root-code', fileName, 'code', code);
      setFileId(created.id);
    }
    setPreviewDoc(code);
    setSaved(true);
    pushNotification('Code Studio', `Saved "${fileName}" to Projects.`, 'codestudio');
    window.setTimeout(() => setSaved(false), 1600);
  };

  return (
    <div className="flex h-full flex-col bg-[#0f131c] text-slate-100">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#161b26] px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-sky-400" />
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="w-36 rounded bg-white/8 px-2 py-1 font-mono text-xs outline-none focus:ring-1 focus:ring-sky-400"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {/* Mobile pane toggle */}
          <div className="flex sm:hidden rounded-lg bg-white/8 p-0.5">
            <button
              type="button"
              onClick={() => setMobilePane('code')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${mobilePane === 'code' ? 'bg-sky-500 text-slate-950' : ''}`}
            >
              Code
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewDoc(code);
                setMobilePane('preview');
              }}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${mobilePane === 'preview' ? 'bg-sky-500 text-slate-950' : ''}`}
            >
              Preview
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setPreviewDoc(code);
              setMobilePane('preview');
            }}
            className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Run</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/16"
          >
            {saved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Split Editor & Live Preview */}
      <div className="grid flex-1 min-h-0 grid-cols-1 sm:grid-cols-2">
        <div
          className={`flex flex-col border-r border-white/10 ${
            mobilePane === 'preview' ? 'hidden sm:flex' : 'flex'
          }`}
        >
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="win-scroll flex-1 w-full resize-none bg-[#0d1118] p-3.5 font-mono text-xs leading-relaxed text-sky-100 outline-none"
          />
        </div>

        <div
          className={`flex flex-col bg-white ${
            mobilePane === 'code' ? 'hidden sm:flex' : 'flex'
          }`}
        >
          <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
            <Eye className="w-3.5 h-3.5" />
            <span>Live Output</span>
          </div>
          <iframe
            srcDoc={previewDoc}
            title="Code Studio Live Preview"
            sandbox="allow-scripts"
            className="flex-1 w-full border-0"
          />
        </div>
      </div>
    </div>
  );
};
