import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { getIcon3DClasses, type Icon3DSize, type Icon3DTone } from "@/lib/iconThemes";

interface Icon3DProps {
  icon: LucideIcon;
  tone?: Icon3DTone;
  size?: Icon3DSize;
  active?: boolean;
  raised?: boolean;
  className?: string;
  iconClassName?: string;
}

export function Icon3D({
  icon: Icon,
  tone = "primary",
  size = "sm",
  active = false,
  raised = false,
  className,
  iconClassName,
}: Icon3DProps) {
  const styles = getIcon3DClasses(tone, size, active || raised);
  return (
    <span className={cn(styles.container, "overflow-hidden", className)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-[inherit] bg-gradient-to-b from-white/30 to-transparent"
      />
      <Icon className={cn(styles.icon, iconClassName)} />
    </span>
  );
}

interface MenuButton3DProps {
  onClick: () => void;
  ariaLabel?: string;
  className?: string;
  tone?: Icon3DTone;
}

export function MenuButton3D({
  onClick,
  ariaLabel = "Open menu",
  className,
  tone = "primary",
}: MenuButton3DProps) {
  const styles = getIcon3DClasses(tone, "md", true);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn(
        "group relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-all duration-150 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        styles.container,
        "h-11 w-11 rounded-2xl",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0.5 top-0.5 h-1/2 rounded-t-xl bg-gradient-to-b from-white/35 to-transparent"
      />
      <span className="relative z-10 flex flex-col items-start justify-center gap-[4px] w-[18px]">
        <span className="h-[2.5px] w-[18px] rounded-full bg-white shadow-[0_1px_1px_rgba(0,0,0,0.3)] transition-all duration-200 group-hover:w-3.5" />
        <span className="h-[2.5px] w-3.5 rounded-full bg-amber-200 shadow-[0_1px_1px_rgba(0,0,0,0.3)] transition-all duration-200 group-hover:w-[18px]" />
        <span className="h-[2.5px] w-[18px] rounded-full bg-white shadow-[0_1px_1px_rgba(0,0,0,0.3)] transition-all duration-200 group-hover:w-3" />
      </span>
    </button>
  );
}
