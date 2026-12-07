import React from 'react';
import { AppId } from '../types/os';

interface IconProps {
  className?: string;
}

export function Win11StartIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="winStartGrad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60CDFF" />
          <stop offset="50%" stopColor="#28A0F0" />
          <stop offset="100%" stopColor="#0067C0" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="9.3" height="9.3" rx="1.2" fill="url(#winStartGrad)" />
      <rect x="12.7" y="2" width="9.3" height="9.3" rx="1.2" fill="url(#winStartGrad)" opacity="0.92" />
      <rect x="2" y="12.7" width="9.3" height="9.3" rx="1.2" fill="url(#winStartGrad)" opacity="0.92" />
      <rect x="12.7" y="12.7" width="9.3" height="9.3" rx="1.2" fill="url(#winStartGrad)" opacity="0.82" />
    </svg>
  );
}

export function ThisPCIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <rect x="5" y="8" width="38" height="26" rx="3.5" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="1.5" />
      <rect x="7.5" y="10.5" width="33" height="21" rx="2" fill="url(#pcScreen)" />
      <path d="M18 34H30L32 40H16L18 34Z" fill="#94A3B8" />
      <rect x="14" y="39" width="20" height="2.5" rx="1.25" fill="#CBD5E1" />
      <defs>
        <linearGradient id="pcScreen" x1="7.5" y1="10.5" x2="40.5" y2="31.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="0.55" stopColor="#2563EB" />
          <stop offset="1" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function RecycleBinIcon({ className = 'w-10 h-10', hasItems = false }: IconProps & { hasItems?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path d="M11 14H37L34.5 40C34.3 41.7 32.9 43 31.2 43H16.8C15.1 43 13.7 41.7 13.5 40L11 14Z" fill="url(#binBody)" stroke="#CBD5E1" strokeWidth="1.5" />
      {hasItems && (
        <>
          <rect x="16" y="11" width="9" height="8" rx="1.5" transform="rotate(-12 16 11)" fill="#F8FAFC" />
          <rect x="23" y="10" width="9" height="9" rx="1.5" transform="rotate(14 23 10)" fill="#E2E8F0" />
        </>
      )}
      <rect x="8.5" y="11" width="31" height="4" rx="2" fill="#E2E8F0" />
      <path d="M19 11V8.5C19 7.4 19.9 6.5 21 6.5H27C28.1 6.5 29 7.4 29 8.5V11" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 21L19 36M24 21V36M30 21L29 36" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
      <defs>
        <linearGradient id="binBody" x1="11" y1="14" x2="37" y2="43" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E2E8F0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#94A3B8" stopOpacity="0.88" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function FolderIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path d="M4 12C4 9.8 5.8 8 8 8H18.2C19.4 8 20.5 8.5 21.3 9.4L24 12.5H40C42.2 12.5 44 14.3 44 16.5V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#D97706" />
      <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="url(#folderFront)" />
      <rect x="4" y="34" width="40" height="3" fill="#B45309" opacity="0.2" />
      <defs>
        <linearGradient id="folderFront" x1="4" y1="13" x2="44" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FCD34D" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function TextFileIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path d="M10 6C10 4.9 10.9 4 12 4H29L38 13V42C38 43.1 37.1 44 36 44H12C10.9 44 10 43.1 10 42V6Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
      <path d="M29 4V13H38" fill="#E2E8F0" />
      <rect x="15" y="18" width="18" height="2.4" rx="1.2" fill="#3B82F6" />
      <rect x="15" y="24" width="15" height="2.4" rx="1.2" fill="#94A3B8" />
      <rect x="15" y="30" width="18" height="2.4" rx="1.2" fill="#94A3B8" />
      <rect x="15" y="36" width="11" height="2.4" rx="1.2" fill="#CBD5E1" />
    </svg>
  );
}

export function AppIcon({ appId, className = 'w-8 h-8' }: { appId: AppId; className?: string }) {
  switch (appId) {
    case 'explorer':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 13C4 10.8 5.8 9 8 9H18.5L22.5 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V13Z" fill="#CA8A04" />
          <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="url(#expGold)" />
          <rect x="16" y="32" width="16" height="8" rx="1.5" fill="#0284C7" />
          <rect x="19" y="34.5" width="10" height="3" rx="1" fill="#BAE6FD" />
          <defs>
            <linearGradient id="expGold" x1="4" y1="13" x2="44" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE047" />
              <stop offset="1" stopColor="#EAB308" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'edge':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          {/* Authentic 4-color Google Chrome emblem */}
          <circle cx="24" cy="24" r="20" fill="#FBBC05" />
          <path d="M24 4C15.5 4 8.2 9.3 5.3 16.8L15.4 34.3L24 24H43.9C42.9 12.8 34.4 4 24 4Z" fill="#EA4335" />
          <path d="M5.3 16.8C4.4 19 4 21.4 4 24C4 34.5 12.1 43.1 22.4 43.9L32.6 26.3L24 24L15.4 34.3L5.3 16.8Z" fill="#34A853" />
          <path d="M24 24L32.6 26.3L22.4 43.9C22.9 44 23.5 44 24 44C35 44 44 35 44 24C44 22.3 43.8 20.6 43.4 19H24V24Z" fill="#FBBC05" />
          <circle cx="24" cy="24" r="9.6" fill="#FFFFFF" />
          <circle cx="24" cy="24" r="7.4" fill="#1A73E8" />
        </svg>
      );

    case 'notepad':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="8" width="32" height="34" rx="4" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="8" y="8" width="32" height="10" rx="4" fill="url(#npTop)" />
          <rect x="13" y="5" width="3" height="7" rx="1.5" fill="#0369A1" />
          <rect x="22.5" y="5" width="3" height="7" rx="1.5" fill="#0369A1" />
          <rect x="32" y="5" width="3" height="7" rx="1.5" fill="#0369A1" />
          <rect x="14" y="23" width="20" height="2.4" rx="1.2" fill="#38BDF8" />
          <rect x="14" y="29" width="16" height="2.4" rx="1.2" fill="#94A3B8" />
          <rect x="14" y="35" width="12" height="2.4" rx="1.2" fill="#94A3B8" />
          <defs>
            <linearGradient id="npTop" x1="8" y1="8" x2="40" y2="18" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" />
              <stop offset="1" stopColor="#0284C7" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'calculator':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="5" width="32" height="38" rx="5" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <rect x="13" y="10" width="22" height="8" rx="2" fill="#38BDF8" opacity="0.9" />
          <rect x="13" y="22" width="6" height="5" rx="1.2" fill="#64748B" />
          <rect x="21" y="22" width="6" height="5" rx="1.2" fill="#64748B" />
          <rect x="29" y="22" width="6" height="5" rx="1.2" fill="#64748B" />
          <rect x="13" y="29" width="6" height="5" rx="1.2" fill="#64748B" />
          <rect x="21" y="29" width="6" height="5" rx="1.2" fill="#64748B" />
          <rect x="29" y="29" width="6" height="10" rx="1.4" fill="#0EA5E9" />
          <rect x="13" y="36" width="14" height="3.5" rx="1.2" fill="#94A3B8" />
        </svg>
      );

    case 'terminal':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="5" y="8" width="38" height="32" rx="4.5" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
          <path d="M5 12.5C5 10 7 8 9.5 8H38.5C41 8 43 10 43 12.5V16H5V12.5Z" fill="#1E293B" />
          <circle cx="10" cy="12" r="1.4" fill="#64748B" />
          <circle cx="15" cy="12" r="1.4" fill="#64748B" />
          <path d="M13 23L19 28L13 33" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M23 33H33" stroke="#E2E8F0" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'paint':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M24 6C13.5 6 5 14 5 24C5 33.8 13.2 42 23 42C26.5 42 28.5 39.8 28.5 37.5C28.5 36.2 28 35.1 27.3 34.3C26.7 33.5 27.3 32.2 28.4 32.2H32.5C38.8 32.2 43 27.6 43 22C43 13 34.5 6 24 6Z" fill="url(#paintPal)" />
          <circle cx="15" cy="21" r="3" fill="#EF4444" />
          <circle cx="21" cy="14" r="3" fill="#F59E0B" />
          <circle cx="30" cy="14.5" r="3" fill="#10B981" />
          <circle cx="35.5" cy="21" r="3" fill="#3B82F6" />
          <circle cx="17.5" cy="30" r="3" fill="#8B5CF6" />
          <defs>
            <linearGradient id="paintPal" x1="5" y1="6" x2="43" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F8FAFC" />
              <stop offset="1" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'photos':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="5" y="9" width="38" height="30" rx="5" fill="url(#photoSky)" />
          <circle cx="15.5" cy="18" r="3.5" fill="#FDE047" />
          <path d="M5 33L16 22L25 31L33 23L43 33V34C43 36.8 40.8 39 38 39H10C7.2 39 5 36.8 5 34V33Z" fill="#0F766E" />
          <path d="M18 39L32 24L43 35V34C43 36.8 40.8 39 38 39H18Z" fill="#14B8A6" opacity="0.85" />
          <defs>
            <linearGradient id="photoSky" x1="5" y1="9" x2="43" y2="39" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" />
              <stop offset="1" stopColor="#2563EB" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'settings':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M20.5 6H27.5L28.8 11.2C30.3 11.7 31.7 12.5 32.9 13.5L37.9 11.8L41.4 17.8L37.6 21.5C37.9 23.1 37.9 24.9 37.6 26.5L41.4 30.2L37.9 36.2L32.9 34.5C31.7 35.5 30.3 36.3 28.8 36.8L27.5 42H20.5L19.2 36.8C17.7 36.3 16.3 35.5 15.1 34.5L10.1 36.2L6.6 30.2L10.4 26.5C10.1 24.9 10.1 23.1 10.4 21.5L6.6 17.8L10.1 11.8L15.1 13.5C16.3 12.5 17.7 11.7 19.2 11.2L20.5 6Z" fill="url(#gearGrad)" />
          <circle cx="24" cy="24" r="7" fill="#0F172A" />
          <circle cx="24" cy="24" r="4" fill="#38BDF8" />
          <defs>
            <linearGradient id="gearGrad" x1="7" y1="6" x2="41" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#CBD5E1" />
              <stop offset="1" stopColor="#64748B" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'store':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M16 14V11C16 7.7 18.7 5 22 5H26C29.3 5 32 7.7 32 11V14" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          <rect x="7" y="13" width="34" height="29" rx="4.5" fill="url(#storeBg)" />
          <rect x="17" y="20" width="6" height="6" rx="0.8" fill="#F87171" />
          <rect x="25" y="20" width="6" height="6" rx="0.8" fill="#4ADE80" />
          <rect x="17" y="28" width="6" height="6" rx="0.8" fill="#38BDF8" />
          <rect x="25" y="28" width="6" height="6" rx="0.8" fill="#FACC15" />
          <defs>
            <linearGradient id="storeBg" x1="7" y1="13" x2="41" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F8FAFC" />
              <stop offset="1" stopColor="#E2E8F0" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'clock':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="19" fill="url(#clockGrad)" />
          <circle cx="24" cy="24" r="15" fill="#0F172A" />
          <path d="M24 14V24L31 28" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="2.2" fill="#F8FAFC" />
          <defs>
            <linearGradient id="clockGrad" x1="5" y1="5" x2="43" y2="43" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" />
              <stop offset="1" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'codestudio':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" rx="7" fill="url(#codeGrad)" />
          <path d="M19 17L12 24L19 31" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 17L36 24L29 31" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 14L22 34" stroke="#BAE6FD" strokeWidth="2.6" strokeLinecap="round" />
          <defs>
            <linearGradient id="codeGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0284C7" />
              <stop offset="1" stopColor="#1E40AF" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'game2048':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" rx="7" fill="url(#g2048)" />
          <rect x="11" y="11" width="11" height="11" rx="2.5" fill="#FEF3C7" />
          <rect x="26" y="11" width="11" height="11" rx="2.5" fill="#FDBA74" />
          <rect x="11" y="26" width="11" height="11" rx="2.5" fill="#FB923C" />
          <rect x="26" y="26" width="11" height="11" rx="2.5" fill="#EA580C" />
          <defs>
            <linearGradient id="g2048" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F59E0B" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'taskmgr':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="5" y="8" width="38" height="32" rx="4.5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
          <path d="M5 13C5 10.2 7.2 8 10 8H38C40.8 8 43 10.2 43 13V15H5V13Z" fill="#1E293B" />
          <path d="M9 31H15L19 21L24 34L28 24L32 28H39" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function Win11TaskViewIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="6" width="13" height="12" rx="2.2" fill="currentColor" opacity="0.35" />
      <rect x="8" y="6" width="13" height="12" rx="2.2" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </svg>
  );
}

export type SpecialFolderKind =
  | 'desktop'
  | 'documents'
  | 'downloads'
  | 'music'
  | 'pictures'
  | 'videos'
  | '3d-objects'
  | 'projects';

export function SpecialFolderIcon({
  kind,
  className = 'w-10 h-10',
}: {
  kind: SpecialFolderKind;
  className?: string;
}) {
  switch (kind) {
    case 'desktop':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 12C4 9.8 5.8 8 8 8H18.2L22 12H40C42.2 12 44 13.8 44 16V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#0284C7" />
          <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="#38BDF8" />
          <rect x="13" y="19" width="22" height="13" rx="2" fill="#0C4A6E" stroke="#E0F2FE" strokeWidth="1.4" />
          <rect x="15" y="21" width="18" height="9" rx="1" fill="#0EA5E9" />
          <rect x="19" y="34" width="10" height="2" rx="1" fill="#E0F2FE" />
        </svg>
      );

    case 'documents':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 12C4 9.8 5.8 8 8 8H18.2L22 12H40C42.2 12 44 13.8 44 16V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#D97706" />
          <rect x="13" y="11" width="22" height="22" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
          <rect x="17" y="16" width="14" height="2" rx="1" fill="#3B82F6" />
          <rect x="17" y="20" width="11" height="2" rx="1" fill="#94A3B8" />
          <path d="M4 21C4 18.8 5.8 17 8 17H40C42.2 17 44 18.8 44 21V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V21Z" fill="#FBBF24" />
          <rect x="15" y="25" width="18" height="2.4" rx="1.2" fill="#FFFBEB" opacity="0.9" />
          <rect x="15" y="30" width="12" height="2.4" rx="1.2" fill="#FFFBEB" opacity="0.75" />
        </svg>
      );

    case 'downloads':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 12C4 9.8 5.8 8 8 8H18.2L22 12H40C42.2 12 44 13.8 44 16V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#0369A1" />
          <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="#2563EB" />
          <path d="M24 19V31M24 31L18.5 25.5M24 31L29.5 25.5" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="16" y="34" width="16" height="2.4" rx="1.2" fill="#BFDBFE" />
        </svg>
      );

    case 'music':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 12C4 9.8 5.8 8 8 8H18.2L22 12H40C42.2 12 44 13.8 44 16V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#BE185D" />
          <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="#EC4899" />
          <path d="M21 31V20.5L31 18.5V29" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18.5" cy="31.5" r="3" fill="#FFFFFF" />
          <circle cx="28.5" cy="29.5" r="3" fill="#FFFFFF" />
        </svg>
      );

    case 'pictures':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 12C4 9.8 5.8 8 8 8H18.2L22 12H40C42.2 12 44 13.8 44 16V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#0F766E" />
          <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="#14B8A6" />
          <rect x="13" y="19" width="22" height="15" rx="2" fill="#E0F2FE" />
          <circle cx="18.5" cy="23.5" r="2" fill="#F59E0B" />
          <path d="M13 32L20 25L25.5 30L29.5 26.5L35 32V33C35 33.6 34.6 34 34 34H14C13.4 34 13 33.6 13 33V32Z" fill="#0D9488" />
        </svg>
      );

    case 'videos':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 12C4 9.8 5.8 8 8 8H18.2L22 12H40C42.2 12 44 13.8 44 16V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#6D28D9" />
          <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="#8B5CF6" />
          <rect x="13" y="19" width="22" height="15" rx="2.2" fill="#EDE9FE" />
          <path d="M22 23L29 26.5L22 30V23Z" fill="#6D28D9" />
        </svg>
      );

    case '3d-objects':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 12C4 9.8 5.8 8 8 8H18.2L22 12H40C42.2 12 44 13.8 44 16V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#0E7490" />
          <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="#06B6D4" />
          <path d="M24 18L33 22.5V31.5L24 36L15 31.5V22.5L24 18Z" fill="#ECFEFF" stroke="#0891B2" strokeWidth="1.4" />
          <path d="M24 18V27M24 27L33 22.5M24 27L15 22.5M24 27V36" stroke="#0891B2" strokeWidth="1.4" />
        </svg>
      );

    case 'projects':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M4 12C4 9.8 5.8 8 8 8H18.2L22 12H40C42.2 12 44 13.8 44 16V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V12Z" fill="#1D4ED8" />
          <path d="M4 17C4 14.8 5.8 13 8 13H40C42.2 13 44 14.8 44 17V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V17Z" fill="#3B82F6" />
          <path d="M20 23L15.5 27L20 31M28 23L32.5 27L28 31M25.5 22L22.5 32" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function DriveIcon({
  isSystem = false,
  className = 'w-11 h-11',
}: IconProps & { isSystem?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      {/* Drive top metallic perspective plate */}
      <path d="M8 22L14 14H34L40 22H8Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
      {/* Front drive bezel */}
      <rect x="6" y="22" width="36" height="12" rx="2.2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
      <rect x="9" y="25.5" width="18" height="3" rx="1.2" fill="#475569" />
      <circle cx="35.5" cy="27" r="2" fill="#10B981" />
      {/* Authentic Windows badge on Local Disk (C:) */}
      {isSystem && (
        <g transform="translate(2, 5)">
          <rect x="0" y="0" width="6.5" height="6.5" rx="0.8" fill="#0078D4" />
          <rect x="7.5" y="0" width="6.5" height="6.5" rx="0.8" fill="#00A4EF" />
          <rect x="0" y="7.5" width="6.5" height="6.5" rx="0.8" fill="#0078D4" />
          <rect x="7.5" y="7.5" width="6.5" height="6.5" rx="0.8" fill="#00A4EF" />
        </g>
      )}
    </svg>
  );
}

export function OneDriveIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M9.5 18H18.2C20.3 18 22 16.4 22 14.4C22 12.6 20.6 11.1 18.8 10.9C18.3 8.1 15.9 6 13 6C10.5 6 8.4 7.5 7.5 9.7C5 10 3 12 3 14.5C3 16.5 4.6 18 6.8 18H9.5Z" fill="#0078D4" />
      <path d="M13 6C10.5 6 8.4 7.5 7.5 9.7C9.6 9.9 11.3 11.1 12.2 12.8L18.8 10.9C18.3 8.1 15.9 6 13 6Z" fill="#28A8EA" />
      <path d="M7.5 9.7C5 10 3 12 3 14.5C3 16.5 4.6 18 6.8 18H14.5L12.2 12.8C11.3 11.1 9.6 9.9 7.5 9.7Z" fill="#0364B8" />
    </svg>
  );
}

export function NetworkIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="6.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.2" />
      <ellipse cx="10" cy="10" rx="3" ry="6.5" stroke="#E0F2FE" strokeWidth="1" />
      <path d="M3.8 10H16.2" stroke="#E0F2FE" strokeWidth="1" />
      <rect x="12.5" y="12.5" width="9" height="6.5" rx="1.2" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.1" />
      <rect x="14" y="14" width="6" height="3.5" fill="#60A5FA" />
      <rect x="15" y="19.5" width="4" height="1.4" rx="0.6" fill="#94A3B8" />
    </svg>
  );
}

