import type { Role } from '../api/types';

/** Lane pictograms drawn on the map's own geometry: a lane is the edge of the square it follows. */
const ROLE_PATHS: Record<Role, { main: string; ghost?: string }> = {
  TOP: { main: 'M3 3h18l-4 4H7v10l-4 4z', ghost: 'M12 12h9v9h-9z' },
  JUNGLE: { main: 'M12 22c-.8-5.200-3.600-8.700-8-10.500 3.500 0 5.900 1.200 7.300 3.200C11 9.500 9.400 5.700 6.500 2c4.400 2.500 6.600 6.300 7.100 10.600C14.700 9 17 6.300 20.500 4.500 17.600 8.700 16 13.200 15.500 18z' },
  MID: { main: 'M3 21v-5L16 3h5v5L8 21z', ghost: 'M3 3h8L3 11zM21 21h-8l8-8z' },
  BOTTOM: { main: 'M21 21H3l4-4h10V7l4-4z', ghost: 'M3 3h9v9H3z' },
  SUPPORT: { main: 'M12 2l8.500 3v6.500c0 5-3.600 8.300-8.500 10.500-4.900-2.200-8.500-5.500-8.500-10.500V5zM10.500 7v3.500H7v3h3.500V17h3v-3.500H17v-3h-3.500V7z' },
};

export function RoleIcon({ role, size = 18 }: { role: Role; size?: number }) {
  const p = ROLE_PATHS[role];
  return (
    <svg className="role-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      {p.ghost && <path d={p.ghost} opacity="0.32" />}
      <path d={p.main} fillRule="evenodd" />
    </svg>
  );
}

const ICONS = {
  team: 'M8.500 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.600 2.500-6 6-6s6 2.400 6 6M15.500 4.500a3.200 3.200 0 0 1 0 6M17.500 14.500c2.400.7 4 2.700 4 5.500',
  draft: 'M4 4l11 11M4 4v4l9 9M4 4h4l9 9M14 18l4-4M16.500 16.500L20 20M20 4l-5.500 5.500M20 4h-4l-4 4M20 4v4l-4 4M9.500 14.500L4 20M6 14l4 4',
  compos: 'M4 4h4v16H4zM10 4h4v16h-4zM16 4h4v16h-4z',
  matchup: 'M10 5L4 12l6 7M14 5l6 7-6 7',
  meta: 'M4 20V11M10 20V4M16 20v-7M21 20H3',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  unlock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 6.700-1.500',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  back: 'M14.500 5L8 12l6.500 7',
  down: 'M6 9.500l6 6 6-6',
  up: 'M6 14.500l6-6 6 6',
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3.2 : 2} strokeLinecap="round" strokeLinejoin="round"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}
