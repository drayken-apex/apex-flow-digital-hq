/**
 * Yui presence — the living avatar for Apex Mind.
 *
 * A navigation-pilot style core: a luminous nucleus, counter-rotating
 * gyroscopic rings, a breathing halo and a thinking state. Used both as the
 * floating launcher and as the assistant's face inside the panel, so the
 * assistant reads as a present companion rather than a chat icon.
 */
type Props = {
  /** Pixel diameter of the core. */
  size?: number;
  /** Ring spin accelerates and the nucleus flares while she is thinking. */
  thinking?: boolean;
  className?: string;
};

export function YuiPresence({ size = 44, thinking = false, className = "" }: Props) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* breathing halo */}
      <span
        className="absolute inset-[-28%] rounded-full opacity-70 blur-xl animate-pulse"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, hsl(var(--primary) / 0.55), transparent 68%)",
          animationDuration: thinking ? "1.1s" : "3.6s",
        }}
      />
      {/* gyroscopic rings */}
      <span
        className="absolute inset-0 rounded-full border border-primary/50 animate-spin"
        style={{
          animationDuration: thinking ? "2.4s" : "9s",
          transform: "rotateX(68deg)",
          borderTopColor: "transparent",
        }}
      />
      <span
        className="absolute inset-[8%] rounded-full border border-white/25 animate-spin"
        style={{
          animationDuration: thinking ? "3.1s" : "13s",
          animationDirection: "reverse",
          transform: "rotateY(64deg)",
          borderBottomColor: "transparent",
        }}
      />
      {/* nucleus */}
      <span
        className="relative rounded-full"
        style={{
          width: size * 0.48,
          height: size * 0.48,
          background:
            "radial-gradient(circle at 34% 28%, #ffffff, hsl(var(--primary) / 0.95) 46%, hsl(var(--primary) / 0.35) 78%, transparent 100%)",
          boxShadow: `0 0 ${size * 0.4}px hsl(var(--primary) / ${thinking ? 0.95 : 0.6})`,
        }}
      />
    </span>
  );
}
