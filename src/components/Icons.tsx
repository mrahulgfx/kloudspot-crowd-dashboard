/** Kloudspot wordmark: the white location pin with signal arcs, as in the design. */
export function Logo({ size = 30, compact = false }: { size?: number; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-white">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0 drop-shadow-sm">
        <path d="M16 1.5C9.4 1.5 4 6.8 4 13.4c0 8.3 10.4 16.9 11.2 17.5a1.3 1.3 0 0 0 1.6 0C17.6 30.3 28 21.7 28 13.4 28 6.8 22.6 1.5 16 1.5Z" fill="#fff" />
        <circle cx="12.6" cy="17.2" r="2" fill="#1e6f6a" />
        <path d="M12.6 11.6a5.6 5.6 0 0 1 5.6 5.6" fill="none" stroke="#1e6f6a" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M12.6 7a10.2 10.2 0 0 1 10.2 10.2" fill="none" stroke="#1e6f6a" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      {!compact && <span className="text-[19px] font-bold tracking-tight">kloudspot</span>}
    </span>
  )
}
