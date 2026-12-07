import React, { useEffect, useState } from 'react';
import { Power, User, Wifi, BatteryCharging } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { LOCK_WALLPAPER_URL, t } from '../../data/initialData';
import { Win11StartIcon } from '../AppIcons';
import { playWinChime } from '../../utils/sounds';

export const LockAndPowerScreens: React.FC = () => {
  const { powerState, setPowerState, settings } = useOS();
  const [showSignIn, setShowSignIn] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (powerState === 'locked') {
      setShowSignIn(false);
    }
  }, [powerState]);

  if (powerState === 'desktop') return null;

  if (powerState === 'restarting') {
    return (
      <div className="absolute inset-0 z-[200] flex flex-col items-center justify-center bg-[#00040b] text-white">
        <Win11StartIcon className="w-16 h-16 mb-10" />
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-white/20 border-t-sky-400" />
        <p className="mt-5 text-sm font-medium text-slate-300">Restarting Windows 11...</p>
      </div>
    );
  }

  if (powerState === 'sleeping') {
    return (
      <button
        type="button"
        onClick={() => setPowerState('locked')}
        className="absolute inset-0 z-[200] flex flex-col items-center justify-center bg-black text-slate-400 cursor-pointer"
      >
        <span className="text-xs tracking-wide opacity-60">Tap or click anywhere to wake</span>
      </button>
    );
  }

  if (powerState === 'shutdown') {
    return (
      <div className="absolute inset-0 z-[200] flex flex-col items-center justify-center bg-[#060910] text-white p-6 text-center">
        <button
          type="button"
          onClick={() => {
            setPowerState('restarting');
            window.setTimeout(() => {
              playWinChime('startup', settings.volume);
              setPowerState('desktop');
            }, 1800);
          }}
          className="flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/8 text-sky-400 transition-all hover:bg-sky-500 hover:text-white active:scale-95"
          aria-label="Power On Windows 11"
        >
          <Power className="w-9 h-9" />
        </button>
        <p className="mt-5 text-sm font-medium text-slate-300">PC is powered off</p>
        <p className="mt-1 text-xs text-slate-500">Tap the power button to boot Windows 11</p>
      </div>
    );
  }

  return (
    <div
      onClick={() => !showSignIn && setShowSignIn(true)}
      className="absolute inset-0 z-[190] flex flex-col items-center justify-between overflow-hidden bg-slate-950 text-white"
    >
      <img
        src={LOCK_WALLPAPER_URL}
        alt="Windows Spotlight Lock Screen"
        referrerPolicy="no-referrer"
        className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
          showSignIn ? 'scale-105 blur-2xl brightness-75' : 'scale-100 brightness-90'
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/65" />

      {!showSignIn ? (
        <>
          <div className="relative z-10 mt-14 text-center px-4">
            <div className="font-display text-7xl font-semibold tracking-tight tabular-nums drop-shadow-md">
              {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: !settings.clock24h })}
            </div>
            <div className="mt-2 text-lg font-medium text-white/95 drop-shadow">
              {now.toLocaleDateString(settings.language === 'hi' ? 'hi-IN' : 'en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </div>
          </div>

          <div className="relative z-10 mb-8 flex flex-col items-center gap-3">
            <span className="rounded-full bg-black/35 px-4 py-1.5 text-xs font-medium backdrop-blur-md">
              {t(settings.language, 'clickToUnlock')}
            </span>
            <div className="flex items-center gap-4 text-white/85">
              <Wifi className="w-4 h-4" />
              <BatteryCharging className="w-4 h-4" />
            </div>
          </div>
        </>
      ) : (
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 my-auto flex flex-col items-center px-6 text-center"
        >
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/30 bg-white/15 backdrop-blur-md shadow-xl">
            <User className="w-14 h-14 text-white" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-semibold">{settings.userName}</h2>
          <button
            type="button"
            onClick={() => {
              playWinChime('startup', settings.volume);
              setPowerState('desktop');
            }}
            className="mt-5 rounded-md bg-white/20 border border-white/30 px-8 py-2 text-sm font-medium backdrop-blur-md transition-all hover:bg-white/30 active:scale-95"
          >
            {t(settings.language, 'signIn')}
          </button>
          <button
            type="button"
            onClick={() => setShowSignIn(false)}
            className="mt-3 text-xs text-white/75 hover:text-white"
          >
            Back to lock screen
          </button>
        </div>
      )}
    </div>
  );
};
