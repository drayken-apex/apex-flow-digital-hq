import logoAsset from "@/assets/apex-logo.png.asset.json";
import { Link } from "@tanstack/react-router";

export function Logo({
  showWordmark = true,
  className,
}: {
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <Link
      to="/"
      className={`flex items-center gap-3 group ${className ?? ""}`}
      aria-label="Apex Flow Solutions — home"
    >
      <img
        src={logoAsset.url}
        alt=""
        className="h-9 w-9 rounded-md object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[0.95rem] font-semibold tracking-tight text-silver-bright">
            Apex Flow
          </span>
          <span className="text-[0.65rem] font-medium uppercase tracking-[0.18em] text-silver-dim">
            Solutions
          </span>
        </span>
      )}
    </Link>
  );
}
