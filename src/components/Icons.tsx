import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const HomeIcon = (p: P) => (
  <svg {...base} {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h5v-6h4v6h5V9.5" /></svg>
)
export const EntriesIcon = (p: P) => (
  <svg {...base} {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="2" /><path d="m3.5 3.5 17 17" /><path d="M8 20.5v-5h-4.5" /></svg>
)
export const LogoutIcon = (p: P) => (
  <svg {...base} {...p}><path d="M12 3v8" /><path d="M6.3 6.8a8 8 0 1 0 11.4 0" /></svg>
)
export const MenuIcon = (p: P) => (
  <svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
)
export const PinIcon = (p: P) => (
  <svg {...base} {...p}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>
)
export const BellIcon = (p: P) => (
  <svg {...base} {...p}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg>
)
export const CalendarIcon = (p: P) => (
  <svg {...base} {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
)
export const EyeIcon = (p: P) => (
  <svg {...base} {...p}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
)
export const EyeOffIcon = (p: P) => (
  <svg {...base} {...p}><path d="M3 3l18 18" /><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
)
export const TrendUpIcon = (p: P) => (
  <svg {...base} width={18} height={18} {...p}><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></svg>
)
export const TrendDownIcon = (p: P) => (
  <svg {...base} width={18} height={18} {...p}><path d="m3 7 6 6 4-4 8 8" /><path d="M15 17h6v-6" /></svg>
)
export const ChevronLeft = (p: P) => (
  <svg {...base} width={16} height={16} {...p}><path d="m15 6-6 6 6 6" /></svg>
)
export const ChevronRight = (p: P) => (
  <svg {...base} width={16} height={16} {...p}><path d="m9 6 6 6-6 6" /></svg>
)
export const MaleIcon = (p: P) => (
  <svg width={14} height={22} viewBox="0 0 14 22" fill="currentColor" aria-hidden {...p}><circle cx="7" cy="3" r="2.6" /><path d="M3 7.5h8l1 7h-2.2l-.6 7H4.8l-.6-7H2z" /></svg>
)
export const FemaleIcon = (p: P) => (
  <svg width={14} height={22} viewBox="0 0 14 22" fill="currentColor" aria-hidden {...p}><circle cx="7" cy="3" r="2.6" /><path d="M4 7.5h6l3 8h-3l-.6 6H4.6l-.6-6H1z" /></svg>
)

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="#fff" />
        <path d="M16 7a7 7 0 0 0-7 7c0 5 7 11 7 11s7-6 7-11a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z" fill="#1e6f6a" />
      </svg>
      <span className="logo-text">kloudspot</span>
    </span>
  )
}
