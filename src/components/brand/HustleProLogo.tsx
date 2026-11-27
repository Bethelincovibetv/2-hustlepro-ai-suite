import { cn } from "@/lib/utils";

const logo = "/favicon.jpg";

interface HustleProLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  compactText?: boolean;
  darkText?: boolean;
  className?: string;
}

export function HustleProLogo({
  size = "md",
  showText = true,
  compactText = false,
  darkText = false,
  className,
}: HustleProLogoProps) {
  const iconBoxClasses =
    size === "lg"
      ? "h-14 w-14 rounded-2xl p-[3px]"
      : size === "sm"
      ? "h-9 w-9 rounded-xl p-[2px]"
      : "h-10 w-10 rounded-xl p-[2.5px]";

  const titleClasses =
    size === "lg"
      ? "text-xl"
      : size === "sm"
      ? "text-base"
      : "text-base";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          "relative shrink-0 bg-gradient-to-br from-rose-400 via-primary to-amber-500 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.65),0_4px_0_0_hsl(0_77%_30%),0_8px_18px_-3px_rgba(220,38,38,0.45)] ring-1 ring-white/25 transition-transform duration-200",
          iconBoxClasses
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0.5 top-0.5 h-1/2 rounded-t-[inherit] bg-gradient-to-b from-white/35 to-transparent z-10"
        />
        <img
          src={logo}
          alt="HustlePro AI"
          className="h-full w-full rounded-[inherit] bg-[#0b1220] object-contain ring-1 ring-black/20"
        />
      </div>

      {showText && (
        <div className="flex items-center gap-1.5 leading-none">
          <span
            className={cn(
              "font-display font-extrabold tracking-tight whitespace-nowrap",
              titleClasses,
              darkText ? "text-white" : "text-current"
            )}
          >
            Hustle<span className="text-primary">Pro</span>
          </span>
          {!compactText && (
            <span className="inline-flex items-center rounded-md bg-gradient-to-b from-amber-400 to-orange-500 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_2px_0_0_rgb(180,83,9)]">
              AI
            </span>
          )}
        </div>
      )}
    </div>
  );
}
