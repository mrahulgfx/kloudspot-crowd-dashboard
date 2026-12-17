/** Kloudspot wordmark: a white disc with the teal pin, as in the design. */
export function Logo({ size = 28, compact = false }: { size?: number; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-white">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
        <circle cx="16" cy="16" r="15" fill="#fff" />
        <path
          d="M16 7a7 7 0 0 0-7 7c0 5 7 11 7 11s7-6 7-11a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z"
          fill="#1e6f6a"
        />
      </svg>
      {!compact && <span className="text-lg font-bold tracking-tight">kloudspot</span>}
    </span>
  )
}
