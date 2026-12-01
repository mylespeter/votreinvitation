import type { SVGProps } from "react";
import { cn } from "./lib/utils";

/* Icônes du kit : trait 1,8, coins arrondis, 24 × 24. */
const PATHS = {
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  download: <path d="M12 4v12M7 11l5 5 5-5M4 20h16" />,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
  eye: (<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  "eye-off": <path d="M3 3l18 18M10.6 6.1A10 10 0 0112 6c6.5 0 10 6 10 6a17 17 0 01-3.3 4M6.6 6.6A17 17 0 002 12s3.5 6 10 6a9.7 9.7 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />,
  down: <path d="M6 9l6 6 6-6" />,
  left: <path d="M15 6l-6 6 6 6" />,
  right: <path d="M9 6l6 6-6 6" />,
  search: (<><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>),
  calendar: (<><rect x="4" y="5" width="16" height="16" rx="1" /><path d="M4 10h16M8 3v4M16 3v4" /></>),
  x: <path d="M6 6l12 12M18 6L6 18" />,
  "arrow-up": <path d="M7 17L17 7M8 7h9v9" />,
  "arrow-down": <path d="M7 7l10 10M17 8v9H8" />,
  info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.5" /></>),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  alert: <path d="M12 4l9 16H3zM12 10v4M12 17.5v.5" />,
  table: (<><circle cx="12" cy="12" r="4.5" /><path d="M10 3.5h4M10 20.5h4M3.5 10v4M20.5 10v4" /></>),
  board: <path d="M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  sort: <path d="M8 4v16M4 8l4-4 4 4M16 20V4M20 16l-4 4-4-4" />,
  sliders: <path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4" />,
  users: <path d="M9 4a4 4 0 110 8 4 4 0 010-8zM2 21c0-4 3-7 7-7s7 3 7 7M17 4.5a3.5 3.5 0 010 7M22 20c0-3-1.7-5.2-4-6" />,
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>),
  grid: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
  clipboard: <path d="M9 4h6v3H9zM7 5H6a1 1 0 00-1 1v14a1 1 0 001 1h12a1 1 0 001-1V6a1 1 0 00-1-1h-1M9 14l2 2 4-4" />,
  cash: (<><rect x="3" y="6" width="18" height="12" rx="1" /><circle cx="12" cy="12" r="3" /></>),
  message: <path d="M4 5h16v11H9l-5 4z" />,
  bell: <path d="M6 16v-5a6 6 0 1112 0v5l2 2H4zM10 21h4" />,
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  chart: <path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  edit: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />,
  print: <path d="M7 8V3h10v5M7 17H4v-7h16v7h-3M7 14h10v7H7z" />,
  trash: <path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" />,
  copy: (<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M4 16V4h12" /></>),
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" />,
  pin: (<><path d="M12 21s-7-6.5-7-12a7 7 0 1114 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2" /></>),
  book: <path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4zM20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z" />,
  panel: (<><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 4v16" /></>),
  link: <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />,
  sun: (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
  moon: <path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />,
  monitor: (<><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>),
  "wifi-off": <path d="M3 3l18 18M8.5 16.5a5 5 0 017 0M5 12.9a10 10 0 015.2-2.7M14.5 10.4A10 10 0 0119 12.9M2 9a15 15 0 014.3-2.8M11 5.1A15 15 0 0122 9M12 20h.01" />,
  lock: (<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></>),
  mail: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>),
  wrench: <path d="M14.7 6.3a4 4 0 005 5L21 13l-2 2-1.3-1.3a4 4 0 00-5-5L7 15.4V18H4.6L4 17.4 10.7 10.6a4 4 0 004-4.3z" />,
  home: <path d="M4 11l8-7 8 7M6 9.5V20h4v-6h4v6h4V9.5" />,
  refresh: <path d="M20 11a8 8 0 00-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0014.3 4.9L20 16M20 20v-4h-4" />,
  send: <path d="M4 12l16-8-6 16-3-7zM11 13l9-9" />,
  paperclip: <path d="M20 11.5l-8.3 8.3a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.4 17.4a1.7 1.7 0 01-2.4-2.4l7.8-7.8" />,
  grip: <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth={3} />,
  shield: <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2 2 4-4" />,
  key: (<><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M17 6l3 3M15 8l2 2" /></>),
  "check-double": <path d="M2 12.5l4.5 4.5L15 8.5M10 16l1 1 9.5-9.5" />,
  settings: (<><path d="M10.3 5.0 L10.4 2.6 L13.6 2.6 L13.7 5.0 L15.7 5.8 L17.5 4.3 L19.7 6.5 L18.2 8.3 L19.0 10.3 L21.4 10.4 L21.4 13.6 L19.0 13.7 L18.2 15.7 L19.7 17.5 L17.5 19.7 L15.7 18.2 L13.7 19.0 L13.6 21.4 L10.4 21.4 L10.3 19.0 L8.3 18.2 L6.5 19.7 L4.3 17.5 L5.8 15.7 L5.0 13.7 L2.6 13.6 L2.6 10.4 L5.0 10.3 L5.8 8.3 L4.3 6.5 L6.5 4.3 L8.3 5.8Z" /><circle cx="12" cy="12" r="2.8" /></>),
  rocket: <path d="M12 15l-3-3c1.5-4.5 5-8 10-9-1 5-4.5 8.5-9 10zM9 12H5l2-4h4M12 15v4l4-2v-4M6 18c-1 0-2 1-2 2 1 0 2-1 2-2z" />,
  id: (<><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M6 16c.5-1.5 1.6-2.2 3-2.2s2.5.7 3 2.2M14 10h4M14 13h3" /></>),
  file: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />,
  palette: (<><path d="M12 3a9 9 0 100 18c1.1 0 1.5-.8 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 1.8-1.5H17a4 4 0 004-4c0-4.7-4-8.5-9-8.5z" /><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01" strokeWidth={3} /></>),
} as const;

export type IconName = keyof typeof PATHS;
export const iconNames = Object.keys(PATHS) as IconName[];

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
  /** Texte lu par les lecteurs d'écran. Sans lui, l'icône est décorative. */
  label?: string;
}

export function Icon({ name, size = 16, label, className, strokeWidth = 1.8, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("flex-none", className)}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
      focusable="false"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
