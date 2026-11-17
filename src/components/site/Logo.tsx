import logoAsset from "@/assets/apex-logo.png.asset.json";
import { useState } from "react";
import { Link } from "@tanstack/react-router";

export function Logo({
  showWordmark = true,
  className,
}: {
  showWordmark?: boolean;
  className?: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Link
      to="/"
      className={`flex items-center gap-3 group ${className ?? ""}`}
      aria-label="Apex Flow Solutions — home"
    >
      {imageFailed ? (
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-primary/30 bg-primary/10 text-xs font-semibold text-silver-bright">
          AF
        </span>
      ) : (
        <img
          src={logoAsset.url}
          alt=""
          onError={() => setImageFailed(true)}
          ref={(image) => {
            if (image?.complete && image.naturalWidth === 0) setImageFailed(true);
          }}
          className="h-9 w-9 shrink-0 rounded-md object-cover transition-transform duration-500 group-hover:scale-105"
        />
      )}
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
