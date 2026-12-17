import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DemographicsBucket, OccupancyBucket } from '../api/types'
import { formatHour } from '../utils/time'
import { ChartBarIcon, GenderFemaleIcon, GenderMaleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext'

const COLORS = {
  occupancy: '#4f9a94',
  male: '#4f9a94',
  female: '#a9dcd6',
  grid: '#e6ecee',
  axis: '#475569',
  live: '#c0392b',
}

const axisProps = {
  tick: { fill: COLORS.axis, fontSize: 13 },
  tickLine: false,
  axisLine: { stroke: COLORS.grid },
} as const

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="grid min-h-52 place-content-center justify-items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
      <ChartBarIcon size={28} weight="regular" className="text-slate-400" />
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  )
}

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200/70">
          <i className="size-2 rounded-full" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  )
}

export function OccupancyLegend() {
  const { t } = useI18n()
  return <Legend items={[{ label: t('chart.occupancy'), color: COLORS.occupancy }]} />
}
export function GenderLegend() {
  const { t } = useI18n()
  return (
    <Legend
      items={[
        { label: t('chart.male'), color: COLORS.male },
        { label: t('chart.female'), color: COLORS.female },
      ]}
    />
  )
}

const HOUR = 3_600_000

export interface TimeDomain {
  from: number
  to: number
}

/** Round the y-axis up to a readable maximum with ~5 evenly spaced ticks (0, 50, 100, ...). */
function niceScale(maxValue: number) {
  if (maxValue <= 0) return { max: 10, ticks: [0, 2, 4, 6, 8, 10] }
  const rough = maxValue / 5
  const mag = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? 10 * mag
  const max = Math.ceil((maxValue * 1.05) / step) * step
  const ticks: number[] = []
  for (let v = 0; v <= max + step / 2; v += step) ticks.push(Math.round(v * 100) / 100)
  return { max, ticks }
}

/** Hour ticks across the domain, every `stepHours`, starting at the domain start (local midnight). */
function hourTicks({ from, to }: TimeDomain, stepHours: number) {
  const ticks: number[] = []
  for (let t = from; t <= to; t += stepHours * HOUR) ticks.push(t)
  return ticks
}

function timeAxisProps(domain: TimeDomain, firstPoint: number, timeZone: string, timeLabel: string) {
  const lo = Math.min(domain.from, firstPoint)
  return {
    dataKey: 't',
    type: 'number' as const,
    scale: 'time' as const,
    domain: [lo, domain.to],
    ticks: hourTicks(domain, 2),
    tickFormatter: (t: number) => formatHour(t, timeZone),
    label: { value: timeLabel, position: 'insideBottom' as const, offset: -12, fill: COLORS.axis, fontSize: 13, fontWeight: 500 },
    allowDataOverflow: true,
    ...axisProps,
  }
}

interface TipItem {
  name?: string | number
  value?: unknown
  color?: string
  payload?: { color?: string; fill?: string }
}

/** Readable tooltip: dark text, a colour dot per series, the value in bold. */
function ChartTooltip({ active, payload, label, title, format }: {
  active?: boolean
  payload?: TipItem[]
  label?: unknown
  title?: (label: unknown) => string
  format?: (value: number) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-36 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-lg shadow-slate-900/10">
      {title && <p className="mb-1.5 text-xs font-medium text-slate-500 tabular-nums">{title(label)}</p>}
      <ul className="grid gap-1">
        {payload.map((p) => (
          <li key={String(p.name)} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 text-slate-600">
              <i className="size-2.5 rounded-full ring-1 ring-black/10" style={{ background: p.payload?.color ?? p.color ?? p.payload?.fill }} />
              {p.name}
            </span>
            <strong className="font-semibold text-ink tabular-nums">{format ? format(Number(p.value)) : String(Math.round(Number(p.value)))}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Red vertical "LIVE" tag at the top of the now-line, as in the design. */
function LiveTag({ viewBox }: { viewBox?: { x?: number; y?: number } }) {
  const { t } = useI18n()
  const x = viewBox?.x ?? 0
  const y = viewBox?.y ?? 0
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x={-8} y={-22} width={16} height={34} rx={3} fill={COLORS.live} />
      <text x={0} y={-5} fill="#fff" fontSize={9} fontWeight={700} textAnchor="middle" dominantBaseline="middle" transform="rotate(-90 0 -5)">
        {t('chart.live')}
      </text>
    </g>
  )
}

interface OccupancyChartProps {
  buckets: OccupancyBucket[]
  timeZone: string
  /** The full x-axis range (the selected day), so "today" shows the rest of the day ahead. */
  domain: TimeDomain
  liveAt?: number | null
}

export function OccupancyChart({ buckets, timeZone, domain, liveAt }: OccupancyChartProps) {
  const { t } = useI18n()
  if (!buckets.length) return <EmptyChart message={t('chart.noOccupancy')} />
  const data = buckets.map((b) => ({ t: b.utc, value: b.avg }))
  const y = niceScale(Math.max(...data.map((d) => d.value)))
  const xAxis = timeAxisProps(domain, data[0].t, timeZone, t('chart.time'))
  return (
    <div dir="ltr">
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 28, right: 16, bottom: 18, left: 4 }}>
        <defs>
          <linearGradient id="occFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.occupancy} stopOpacity={0.22} />
            <stop offset="100%" stopColor={COLORS.occupancy} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={COLORS.grid} vertical />
        <XAxis {...xAxis} />
        <YAxis
          domain={[0, y.max]}
          ticks={y.ticks}
          width={48}
          label={{ value: t('chart.count'), angle: -90, position: 'insideLeft', fill: COLORS.axis, fontSize: 13, fontWeight: 500 }}
          {...axisProps}
        />
        <Tooltip cursor={{ stroke: COLORS.axis, strokeDasharray: '3 3' }} content={<ChartTooltip title={(l) => formatHour(Number(l), timeZone)} />} />
        <Area type="monotone" dataKey="value" name={t('chart.occupancy')} stroke={COLORS.occupancy} strokeWidth={2} fill="url(#occFill)" isAnimationActive={false} />
        {liveAt != null && liveAt <= domain.to && (
          <ReferenceLine x={liveAt} stroke={COLORS.live} strokeDasharray="4 3" label={<LiveTag />} />
        )}
      </AreaChart>
    </ResponsiveContainer>
    </div>
  )
}

export function DemographicsTimeline({ buckets, timeZone, domain }: { buckets: DemographicsBucket[]; timeZone: string; domain: TimeDomain }) {
  const { t } = useI18n()
  if (!buckets.length) return <EmptyChart message={t('chart.noDemographics')} />
  const data = buckets.map((b) => ({ t: b.utc, male: b.male, female: b.female }))
  const y = niceScale(Math.max(...data.map((d) => Math.max(d.male, d.female))))
  const xAxis = timeAxisProps(domain, data[0].t, timeZone, t('chart.time'))
  return (
    <div dir="ltr">
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 12, right: 16, bottom: 18, left: 4 }}>
        <defs>
          <linearGradient id="maleFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.male} stopOpacity={0.2} />
            <stop offset="100%" stopColor={COLORS.male} stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="femaleFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.female} stopOpacity={0.25} />
            <stop offset="100%" stopColor={COLORS.female} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={COLORS.grid} vertical />
        <XAxis {...xAxis} />
        <YAxis
          domain={[0, y.max]}
          ticks={y.ticks}
          width={48}
          label={{ value: t('chart.count'), angle: -90, position: 'insideLeft', fill: COLORS.axis, fontSize: 13, fontWeight: 500 }}
          {...axisProps}
        />
        <Tooltip cursor={{ stroke: COLORS.axis, strokeDasharray: '3 3' }} content={<ChartTooltip title={(l) => formatHour(Number(l), timeZone)} />} />
        <Area type="monotone" dataKey="male" name={t('chart.male')} stroke={COLORS.male} strokeWidth={2} fill="url(#maleFill)" isAnimationActive={false} />
        <Area type="monotone" dataKey="female" name={t('chart.female')} stroke={COLORS.female} strokeWidth={2} fill="url(#femaleFill)" isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
    </div>
  )
}

export function DemographicsDonut({ male, female }: { male: number; female: number }) {
  const { t } = useI18n()
  // Hovering a segment shows its figures in the middle of the ring (a floating tooltip would cover them).
  const [active, setActive] = useState<number | null>(null)
  const total = male + female
  if (!total) return <EmptyChart message={t('chart.noVisitors')} />
  const malePct = Math.round((male / total) * 100)
  const data = [
    { name: t('chart.male'), value: male, color: COLORS.male },
    { name: t('chart.female'), value: female, color: COLORS.female },
  ]
  return (
    <div className="grid gap-5">
      <div className="relative">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              innerRadius={64}
              outerRadius={88}
              paddingAngle={3}
              cornerRadius={6}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
              stroke="none"
              onMouseEnter={(_, i) => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              {data.map((d, i) => (
                <Cell key={d.name} fill={d.color} fillOpacity={active == null || active === i ? 1 : 0.35} className="cursor-pointer transition-[fill-opacity]" />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <small className="text-xs text-slate-500">{active == null ? t('chart.totalCrowd') : data[active].name}</small>
          <strong className="text-xl font-semibold tabular-nums">{active == null ? 100 : Math.round((data[active].value / total) * 100)}%</strong>
          <small className="text-xs text-slate-500">{t('chart.visitors', { n: (active == null ? total : data[active].value).toLocaleString() })}</small>
        </div>
      </div>
      <ul className="grid gap-2.5">
        {[
          { label: t('chart.males'), pct: malePct, count: male, Icon: GenderMaleIcon, chip: 'text-brand-600', bar: COLORS.male },
          { label: t('chart.females'), pct: 100 - malePct, count: female, Icon: GenderFemaleIcon, chip: 'text-brand-400', bar: COLORS.female },
        ].map(({ label, pct, count, Icon: G, chip, bar }) => (
          <li key={label} className="flex items-center gap-3">
            <span className={`grid size-7 shrink-0 place-items-center ${chip}`}>
              <G size={22} weight="regular" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-slate-600">{label}</span>
                <span>
                  <strong className="font-semibold">{pct}%</strong>
                  <span className="ms-1.5 text-xs text-slate-500">{count.toLocaleString()}</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: bar }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
