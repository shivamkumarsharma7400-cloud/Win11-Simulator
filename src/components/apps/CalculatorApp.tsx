import React, { useState } from 'react';
import { Delete, History } from 'lucide-react';

export const CalculatorApp: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [pendingOp, setPendingOp] = useState<string | null>(null);
  const [storedValue, setStoredValue] = useState<number | null>(null);
  const [scientific, setScientific] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<{ expr: string; res: string }[]>([]);

  const formatNum = (n: number) => {
    if (!Number.isFinite(n)) return 'Cannot divide by 0';
    return Number(n.toPrecision(12)).toString();
  };

  const inputDigit = (digit: string) => {
    if (waitingForOperand || display === '0' || display.startsWith('Cannot')) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display.length < 16 ? display + digit : display);
    }
  };

  const inputDot = () => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes('.')) setDisplay(display + '.');
  };

  const clearAll = () => {
    setDisplay('0');
    setExpression('');
    setPendingOp(null);
    setStoredValue(null);
    setWaitingForOperand(false);
  };

  const backspace = () => {
    if (waitingForOperand) return;
    setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
  };

  const compute = (a: number, b: number, op: string): number => {
    switch (op) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '×':
        return a * b;
      case '÷':
        return b === 0 ? Infinity : a / b;
      case '^':
        return Math.pow(a, b);
      default:
        return b;
    }
  };

  const handleOperator = (op: string) => {
    const val = parseFloat(display);
    if (Number.isNaN(val)) return;

    if (storedValue === null) {
      setStoredValue(val);
      setExpression(`${formatNum(val)} ${op}`);
    } else if (pendingOp && !waitingForOperand) {
      const nextVal = compute(storedValue, val, pendingOp);
      setStoredValue(nextVal);
      setDisplay(formatNum(nextVal));
      setExpression(`${formatNum(nextVal)} ${op}`);
    } else {
      setExpression(`${formatNum(storedValue)} ${op}`);
    }
    setPendingOp(op);
    setWaitingForOperand(true);
  };

  const handleEquals = () => {
    const val = parseFloat(display);
    if (storedValue === null || !pendingOp || Number.isNaN(val)) return;
    const result = compute(storedValue, val, pendingOp);
    const exprText = `${formatNum(storedValue)} ${pendingOp} ${formatNum(val)} =`;
    const resText = formatNum(result);
    setHistory((prev) => [{ expr: exprText, res: resText }, ...prev].slice(0, 15));
    setExpression(exprText);
    setDisplay(resText);
    setStoredValue(null);
    setPendingOp(null);
    setWaitingForOperand(true);
  };

  const applyUnary = (fn: (v: number) => number, label: string) => {
    const val = parseFloat(display);
    if (Number.isNaN(val)) return;
    const res = fn(val);
    setExpression(`${label}(${formatNum(val)})`);
    setDisplay(formatNum(res));
    setWaitingForOperand(true);
  };

  const btnBase =
    'flex items-center justify-center rounded-lg border border-slate-200/80 dark:border-white/8 text-sm font-semibold transition-all active:scale-95 select-none min-h-[44px]';
  const numBtn = `${btnBase} bg-white dark:bg-white/10 hover:bg-slate-100 dark:hover:bg-white/16`;
  const opBtn = `${btnBase} bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/12`;

  return (
    <div className="flex h-full flex-col bg-slate-50 dark:bg-[#191d26] p-3 text-slate-900 dark:text-slate-100">
      {/* Header Mode Switcher */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-white/6 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setScientific(false)}
            className={`rounded-md px-2.5 py-1 font-medium ${!scientific ? 'bg-white dark:bg-white/15 shadow-xs' : 'opacity-70'}`}
          >
            Standard
          </button>
          <button
            type="button"
            onClick={() => setScientific(true)}
            className={`rounded-md px-2.5 py-1 font-medium ${scientific ? 'bg-white dark:bg-white/15 shadow-xs' : 'opacity-70'}`}
          >
            Scientific
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          aria-label="Toggle History"
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
            showHistory ? 'bg-win-accent text-white dark:text-slate-950' : 'hover:bg-black/6 dark:hover:bg-white/10'
          }`}
        >
          <History className="w-4 h-4" />
        </button>
      </div>

      {/* Display */}
      <div className="mb-3 flex flex-col items-end justify-end rounded-xl bg-white/60 dark:bg-black/25 px-4 py-3 min-h-[84px]">
        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums min-h-[16px]">
          {expression}
        </div>
        <div className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight tabular-nums truncate max-w-full">
          {display}
        </div>
      </div>

      {showHistory ? (
        <div className="win-scroll flex-1 overflow-y-auto space-y-2 p-1">
          {history.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              There&apos;s no history yet.
            </p>
          ) : (
            history.map((h, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setDisplay(h.res);
                  setShowHistory(false);
                }}
                className="flex w-full flex-col items-end rounded-lg bg-white/60 dark:bg-white/5 p-2.5 text-right hover:bg-white dark:hover:bg-white/10"
              >
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{h.expr}</span>
                <span className="text-base font-bold tabular-nums">{h.res}</span>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-1.5">
          {scientific && (
            <div className="grid grid-cols-5 gap-1.5">
              <button type="button" onClick={() => applyUnary((v) => Math.sin((v * Math.PI) / 180), 'sin')} className={opBtn}>
                sin
              </button>
              <button type="button" onClick={() => applyUnary((v) => Math.cos((v * Math.PI) / 180), 'cos')} className={opBtn}>
                cos
              </button>
              <button type="button" onClick={() => applyUnary((v) => Math.tan((v * Math.PI) / 180), 'tan')} className={opBtn}>
                tan
              </button>
              <button type="button" onClick={() => applyUnary((v) => Math.log10(v), 'log')} className={opBtn}>
                log
              </button>
              <button type="button" onClick={() => handleOperator('^')} className={opBtn}>
                xʸ
              </button>
            </div>
          )}

          <div className="grid flex-1 grid-cols-4 gap-1.5">
            <button type="button" onClick={() => applyUnary((v) => v / 100, '%')} className={opBtn}>
              %
            </button>
            <button type="button" onClick={() => setDisplay('0')} className={opBtn}>
              CE
            </button>
            <button type="button" onClick={clearAll} className={opBtn}>
              C
            </button>
            <button type="button" onClick={backspace} aria-label="Backspace" className={opBtn}>
              <Delete className="w-4 h-4" />
            </button>

            <button type="button" onClick={() => applyUnary((v) => 1 / v, '1/')} className={opBtn}>
              1/x
            </button>
            <button type="button" onClick={() => applyUnary((v) => v * v, 'sqr')} className={opBtn}>
              x²
            </button>
            <button type="button" onClick={() => applyUnary((v) => Math.sqrt(v), '√')} className={opBtn}>
              √x
            </button>
            <button type="button" onClick={() => handleOperator('÷')} className={opBtn}>
              ÷
            </button>

            {['7', '8', '9'].map((d) => (
              <button key={d} type="button" onClick={() => inputDigit(d)} className={numBtn}>
                {d}
              </button>
            ))}
            <button type="button" onClick={() => handleOperator('×')} className={opBtn}>
              ×
            </button>

            {['4', '5', '6'].map((d) => (
              <button key={d} type="button" onClick={() => inputDigit(d)} className={numBtn}>
                {d}
              </button>
            ))}
            <button type="button" onClick={() => handleOperator('-')} className={opBtn}>
              −
            </button>

            {['1', '2', '3'].map((d) => (
              <button key={d} type="button" onClick={() => inputDigit(d)} className={numBtn}>
                {d}
              </button>
            ))}
            <button type="button" onClick={() => handleOperator('+')} className={opBtn}>
              +
            </button>

            <button type="button" onClick={() => applyUnary((v) => -v, 'neg')} className={numBtn}>
              +/−
            </button>
            <button type="button" onClick={() => inputDigit('0')} className={numBtn}>
              0
            </button>
            <button type="button" onClick={inputDot} className={numBtn}>
              .
            </button>
            <button
              type="button"
              onClick={handleEquals}
              className={`${btnBase} bg-win-accent border-transparent text-white dark:text-slate-950`}
            >
              =
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
