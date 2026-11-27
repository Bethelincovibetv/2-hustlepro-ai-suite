export type Icon3DTone =
  | "primary"
  | "amber"
  | "blue"
  | "emerald"
  | "purple"
  | "pink"
  | "cyan"
  | "orange"
  | "indigo"
  | "slate";

export type Icon3DSize = "xs" | "sm" | "md" | "lg";

interface ToneStyles {
  active: string;
  idle: string;
  iconActive: string;
  iconIdle: string;
}

const TONE_MAP: Record<Icon3DTone, ToneStyles> = {
  primary: {
    active:
      "bg-gradient-to-b from-rose-500 to-red-600 text-white border border-rose-300/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_3px_0_0_rgb(153,27,27),0_6px_14px_-2px_rgba(220,38,38,0.45)]",
    idle:
      "bg-gradient-to-b from-rose-500/20 to-red-600/15 text-rose-600 dark:text-rose-400 border border-rose-400/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(220,38,38,0.25),0_4px_10px_-2px_rgba(220,38,38,0.18)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-rose-600 dark:text-rose-400",
  },
  amber: {
    active:
      "bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border border-amber-200/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),0_3px_0_0_rgb(180,83,9),0_6px_14px_-2px_rgba(245,158,11,0.45)]",
    idle:
      "bg-gradient-to-b from-amber-400/25 to-orange-500/15 text-amber-600 dark:text-amber-400 border border-amber-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(217,119,6,0.25),0_4px_10px_-2px_rgba(245,158,11,0.18)]",
    iconActive: "text-slate-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]",
    iconIdle: "text-amber-600 dark:text-amber-400",
  },
  blue: {
    active:
      "bg-gradient-to-b from-sky-400 to-blue-600 text-white border border-sky-200/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_3px_0_0_rgb(29,78,216),0_6px_14px_-2px_rgba(37,99,235,0.45)]",
    idle:
      "bg-gradient-to-b from-sky-400/20 to-blue-600/15 text-blue-600 dark:text-sky-400 border border-sky-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(37,99,235,0.25),0_4px_10px_-2px_rgba(59,130,246,0.18)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-blue-600 dark:text-sky-400",
  },
  emerald: {
    active:
      "bg-gradient-to-b from-emerald-400 to-teal-600 text-white border border-emerald-200/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_3px_0_0_rgb(15,118,110),0_6px_14px_-2px_rgba(16,185,129,0.45)]",
    idle:
      "bg-gradient-to-b from-emerald-400/20 to-teal-600/15 text-emerald-600 dark:text-emerald-400 border border-emerald-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(16,185,129,0.25),0_4px_10px_-2px_rgba(16,185,129,0.18)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-emerald-600 dark:text-emerald-400",
  },
  purple: {
    active:
      "bg-gradient-to-b from-violet-400 to-purple-600 text-white border border-violet-200/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_3px_0_0_rgb(107,33,168),0_6px_14px_-2px_rgba(147,51,234,0.45)]",
    idle:
      "bg-gradient-to-b from-violet-400/20 to-purple-600/15 text-purple-600 dark:text-violet-400 border border-violet-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(147,51,234,0.25),0_4px_10px_-2px_rgba(147,51,234,0.18)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-purple-600 dark:text-violet-400",
  },
  pink: {
    active:
      "bg-gradient-to-b from-pink-400 to-fuchsia-600 text-white border border-pink-200/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_3px_0_0_rgb(162,28,175),0_6px_14px_-2px_rgba(236,72,153,0.45)]",
    idle:
      "bg-gradient-to-b from-pink-400/20 to-fuchsia-600/15 text-pink-600 dark:text-pink-400 border border-pink-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(236,72,153,0.25),0_4px_10px_-2px_rgba(236,72,153,0.18)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-pink-600 dark:text-pink-400",
  },
  cyan: {
    active:
      "bg-gradient-to-b from-cyan-400 to-sky-600 text-white border border-cyan-200/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_3px_0_0_rgb(3,105,161),0_6px_14px_-2px_rgba(6,182,212,0.45)]",
    idle:
      "bg-gradient-to-b from-cyan-400/20 to-sky-600/15 text-cyan-700 dark:text-cyan-400 border border-cyan-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(6,182,212,0.25),0_4px_10px_-2px_rgba(6,182,212,0.18)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-cyan-700 dark:text-cyan-400",
  },
  orange: {
    active:
      "bg-gradient-to-b from-orange-400 to-red-500 text-white border border-orange-200/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_3px_0_0_rgb(194,65,12),0_6px_14px_-2px_rgba(249,115,22,0.45)]",
    idle:
      "bg-gradient-to-b from-orange-400/20 to-red-500/15 text-orange-600 dark:text-orange-400 border border-orange-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(249,115,22,0.25),0_4px_10px_-2px_rgba(249,115,22,0.18)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-orange-600 dark:text-orange-400",
  },
  indigo: {
    active:
      "bg-gradient-to-b from-indigo-400 to-blue-700 text-white border border-indigo-200/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_3px_0_0_rgb(55,48,163),0_6px_14px_-2px_rgba(99,102,241,0.45)]",
    idle:
      "bg-gradient-to-b from-indigo-400/20 to-blue-700/15 text-indigo-600 dark:text-indigo-400 border border-indigo-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_0_0_rgba(99,102,241,0.25),0_4px_10px_-2px_rgba(99,102,241,0.18)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-indigo-600 dark:text-indigo-400",
  },
  slate: {
    active:
      "bg-gradient-to-b from-slate-600 to-slate-800 text-white border border-slate-400/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_3px_0_0_rgb(15,23,42),0_6px_14px_-2px_rgba(15,23,42,0.35)]",
    idle:
      "bg-gradient-to-b from-slate-500/15 to-slate-700/10 text-slate-600 dark:text-slate-300 border border-slate-400/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3),0_2px_0_0_rgba(71,85,105,0.2),0_4px_10px_-2px_rgba(15,23,42,0.12)]",
    iconActive: "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    iconIdle: "text-slate-600 dark:text-slate-300",
  },
};

const SIZE_MAP: Record<Icon3DSize, { box: string; icon: string }> = {
  xs: { box: "h-7 w-7 rounded-lg", icon: "h-3.5 w-3.5" },
  sm: { box: "h-8 w-8 rounded-xl", icon: "h-4 w-4" },
  md: { box: "h-10 w-10 rounded-xl", icon: "h-5 w-5" },
  lg: { box: "h-12 w-12 rounded-2xl", icon: "h-6 w-6" },
};

export function getIcon3DClasses(
  tone: Icon3DTone = "primary",
  size: Icon3DSize = "sm",
  active = false
) {
  const palette = TONE_MAP[tone] ?? TONE_MAP.primary;
  const dims = SIZE_MAP[size] ?? SIZE_MAP.sm;

  return {
    container: `relative inline-flex shrink-0 items-center justify-center transition-all duration-200 ${dims.box} ${
      active ? palette.active : palette.idle
    }`,
    icon: `relative z-10 transition-transform duration-200 ${dims.icon} ${
      active ? palette.iconActive : palette.iconIdle
    }`,
  };
}

const ROUTE_TONE_LIST: Array<{ match: string; tone: Icon3DTone }> = [
  { match: "/ai", tone: "purple" },
  { match: "/executor", tone: "indigo" },
  { match: "/missions", tone: "orange" },
  { match: "/academy", tone: "blue" },
  { match: "/analytics", tone: "cyan" },
  { match: "/tools/ad-copy", tone: "primary" },
  { match: "/tools/graphic-design", tone: "pink" },
  { match: "/tools/proposal", tone: "blue" },
  { match: "/tools/email", tone: "emerald" },
  { match: "/tools/captions", tone: "purple" },
  { match: "/tools/strategy", tone: "orange" },
  { match: "/tools/pricing", tone: "amber" },
  { match: "/tools/business-ideas", tone: "amber" },
  { match: "/tools/sales-page", tone: "pink" },
  { match: "/tools/video-script", tone: "primary" },
  { match: "/tools/money-guide", tone: "emerald" },
  { match: "/tools/invoice", tone: "emerald" },
  { match: "/tools/linktree", tone: "cyan" },
  { match: "/tools", tone: "amber" },
  { match: "/community", tone: "emerald" },
  { match: "/collabs", tone: "indigo" },
  { match: "/store", tone: "pink" },
  { match: "/vendors", tone: "cyan" },
  { match: "/ads", tone: "orange" },
  { match: "/profile/sales-pages", tone: "pink" },
  { match: "/my-website", tone: "blue" },
  { match: "/notifications", tone: "amber" },
  { match: "/docs", tone: "cyan" },
  { match: "/profile", tone: "purple" },
  { match: "/chat", tone: "emerald" },
  { match: "/admin", tone: "amber" },
  { match: "/vendor-portal", tone: "pink" },
  { match: "/privacy", tone: "slate" },
  { match: "/terms", tone: "slate" },
];

export function getToneForRoute(route: string): Icon3DTone {
  if (route === "/") return "primary";
  const matched = ROUTE_TONE_LIST.find((entry) => route.startsWith(entry.match));
  return matched ? matched.tone : "primary";
}
