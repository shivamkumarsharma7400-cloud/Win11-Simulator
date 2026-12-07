import React, { useEffect, useState } from 'react';
import { CloudSun, Plus, Check, Trash2, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../../context/OSContext';
import { t } from '../../data/initialData';

interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

const TODO_KEY = 'win11_sim_todos_v1';

export const WidgetsBoard: React.FC = () => {
  const { widgetsOpen, settings, openApp } = useOS();
  const [todos, setTodos] = useState<TodoItem[]>(() => {
    try {
      const saved = localStorage.getItem(TODO_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [
      { id: 't1', text: 'Try Virtual Touchpad Mouse Mode', done: false },
      { id: 't2', text: 'Create artwork in Paint & set as wallpaper', done: false },
      { id: 't3', text: 'Explore Terminal commands', done: true },
    ];
  });
  const [newTodo, setNewTodo] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(TODO_KEY, JSON.stringify(todos));
    } catch {
      // ignore
    }
  }, [todos]);

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    setTodos((prev) => [{ id: `td_${Date.now()}`, text: newTodo.trim(), done: false }, ...prev]);
    setNewTodo('');
  };

  const toggleTodo = (id: string) => {
    setTodos((prev) => prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it)));
  };

  const removeTodo = (id: string) => {
    setTodos((prev) => prev.filter((it) => it.id !== id));
  };

  const stories = [
    {
      source: 'Technology',
      title: 'Web-native desktop interfaces bring full productivity to smartphones',
      time: '2h ago',
      query: 'Operating system',
    },
    {
      source: 'Design',
      title: 'Fluent Mica materials balance contrast and depth across light and dark modes',
      time: '4h ago',
      query: 'Fluent Design System',
    },
    {
      source: 'Science',
      title: 'Next-generation battery efficiency extends mobile workstation endurance',
      time: '6h ago',
      query: 'Lithium-ion battery',
    },
  ];

  return (
    <AnimatePresence>
      {widgetsOpen && (
        <motion.aside
          initial={{ opacity: 0, x: -36 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -36 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="win-acrylic win-window-shadow absolute bottom-[58px] left-3 top-3 z-[75] flex w-[390px] max-w-[calc(100%-24px)] flex-col overflow-hidden rounded-xl border border-slate-300/70 dark:border-white/14 text-slate-900 dark:text-slate-100"
        >
          <div className="flex items-center justify-between border-b border-slate-300/50 dark:border-white/10 px-5 py-3.5">
            <div>
              <h2 className="font-display text-sm font-semibold">{t(settings.language, 'widgets')}</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {new Date().toLocaleDateString(settings.language === 'hi' ? 'hi-IN' : 'en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openApp('clock')}
              className="rounded-lg bg-white/60 dark:bg-white/8 px-3 py-1.5 text-xs font-medium hover:bg-white dark:hover:bg-white/14"
            >
              Clock
            </button>
          </div>

          <div className="win-scroll flex-1 overflow-y-auto p-4 space-y-4">
            {/* Weather Widget */}
            <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium opacity-85">New Delhi, IN</div>
                  <div className="mt-1 font-display text-3xl font-bold tabular-nums">28°C</div>
                  <div className="text-xs opacity-90">Mostly sunny · H: 31° L: 19°</div>
                </div>
                <CloudSun className="w-12 h-12 text-amber-200" />
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/20 pt-3 text-center text-[11px] tabular-nums">
                <div>
                  <div className="opacity-75">Now</div>
                  <div className="font-semibold">28°</div>
                </div>
                <div>
                  <div className="opacity-75">3 PM</div>
                  <div className="font-semibold">30°</div>
                </div>
                <div>
                  <div className="opacity-75">6 PM</div>
                  <div className="font-semibold">26°</div>
                </div>
                <div>
                  <div className="opacity-75">9 PM</div>
                  <div className="font-semibold">22°</div>
                </div>
              </div>
            </div>

            {/* Interactive To-Do Widget */}
            <div className="rounded-2xl border border-slate-300/60 dark:border-white/10 bg-white/65 dark:bg-white/6 p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold">To Do</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {todos.filter((i) => i.done).length}/{todos.length} done
                </span>
              </div>

              <form onSubmit={addTodo} className="mb-3 flex gap-2">
                <input
                  type="text"
                  value={newTodo}
                  onChange={(e) => setNewTodo(e.target.value)}
                  placeholder="Add a task..."
                  className="flex-1 rounded-lg border border-slate-300/70 dark:border-white/12 bg-white/80 dark:bg-slate-900/60 px-3 py-1.5 text-xs outline-none focus:border-win-accent"
                />
                <button
                  type="submit"
                  aria-label="Add task"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-win-accent text-white dark:text-slate-950"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              <div className="space-y-1.5">
                {todos.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/6"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTodo(item.id)}
                      className="flex flex-1 items-center gap-2 text-left text-xs"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          item.done
                            ? 'bg-win-accent border-transparent text-white dark:text-slate-950'
                            : 'border-slate-400 dark:border-slate-500'
                        }`}
                      >
                        {item.done && <Check className="w-3 h-3" />}
                      </span>
                      <span className={item.done ? 'line-through opacity-55' : ''}>{item.text}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTodo(item.id)}
                      aria-label="Delete task"
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Discover Feed */}
            <div className="space-y-2">
              <div className="text-xs font-semibold px-1">Discover</div>
              {stories.map((st, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => openApp('edge', { initialUrl: `google://${st.query}` })}
                  className="flex w-full items-start justify-between gap-3 rounded-xl border border-slate-300/60 dark:border-white/10 bg-white/65 dark:bg-white/6 p-3.5 text-left hover:bg-white/90 dark:hover:bg-white/10 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {st.source} · {st.time}
                    </div>
                    <div className="mt-1 text-xs font-semibold leading-snug">{st.title}</div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 shrink-0 opacity-60 mt-0.5" />
                </button>
              ))}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
