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
      <span className="grid size-11 place-items-center rounded-xl bg-white text-slate-500 shadow-xs ring-1 ring-slate-200">
        <ChartBarIcon size={22} weight="duotone" />
      </span>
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
  return <Legend items={[{ label: 'Occupancy', color: COLORS.occupancy }]} />
}
export function GenderLegend() {
  return (
    <Legend
      items={[
        { label: 'Male', color: COLORS.male },
        { label: 'Female', color: COLORS.female },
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

function timeAxisProps(domain: TimeDomain, firstPoint: number, timeZone: string) {
  const lo = Math.min(domain.from, firstPoint)
  return {
    dataKey: 't',
    type: 'number' as const,
    scale: 'time' as const,
    domain: [lo, domain.to],
    ticks: hourTicks(domain, 2),
    tickFormatter: (t: number) => formatHour(t, timeZone),
    label: { value: 'Time', position: 'insideBottom' as const, offset: -12, fill: COLORS.axis, fontSize: 13, fontWeight: 500 },
    allowDataOverflow: true,
    ...axisProps,
  }
}

/** Red vertical "LIVE" tag at the top of the now-line, as in the design. */
function LiveTag({ viewBox }: { viewBox?: { x?: number; y?: number } }) {
  const x = viewBox?.x ?? 0
  const y = viewBox?.y ?? 0
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x={-8} y={-22} width={16} height={34} rx={3} fill={COLORS.live} />
      <text x={0} y={-5} fill="#fff" fontSize={9} fontWeight={700} textAnchor="middle" dominantBaseline="middle" transform="rotate(-90 0 -5)">
        LIVE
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
  if (!buckets.length) return <EmptyChart message="No occupancy data for this period." />
  const data = buckets.map((b) => ({ t: b.utc, value: b.avg }))
  const y = niceScale(Math.max(...data.map((d) => d.value)))
  const xAxis = timeAxisProps(domain, data[0].t, timeZone)
  return (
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
          label={{ value: 'Count', angle: -90, position: 'insideLeft', fill: COLORS.axis, fontSize: 13, fontWeight: 500 }}
          {...axisProps}
        />
        <Tooltip
          labelFormatter={(t) => formatHour(Number(t), timeZone)}
          formatter={(v) => [Math.round(Number(v)), 'Occupancy']}
        />
        <Area type="monotone" dataKey="value" stroke={COLORS.occupancy} strokeWidth={2} fill="url(#occFill)" isAnimationActive={false} />
        {liveAt != null && liveAt <= domain.to && (
          <ReferenceLine x={liveAt} stroke={COLORS.live} strokeDasharray="4 3" label={<LiveTag />} />
        )}
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function DemographicsTimeline({ buckets, timeZone, domain }: { buckets: DemographicsBucket[]; timeZone: string; domain: TimeDomain }) {
  if (!buckets.length) return <EmptyChart message="No demographics data for this period." />
  const data = buckets.map((b) => ({ t: b.utc, male: b.male, female: b.female }))
  const y = niceScale(Math.max(...data.map((d) => Math.max(d.male, d.female))))
  const xAxis = timeAxisProps(domain, data[0].t, timeZone)
  return (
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
          label={{ value: 'Count', angle: -90, position: 'insideLeft', fill: COLORS.axis, fontSize: 13, fontWeight: 500 }}
          {...axisProps}
        />
        <Tooltip labelFormatter={(t) => formatHour(Number(t), timeZone)} />
        <Area type="monotone" dataKey="male" name="Male" stroke={COLORS.male} strokeWidth={2} fill="url(#maleFill)" isAnimationActive={false} />
        <Area type="monotone" dataKey="female" name="Female" stroke={COLORS.female} strokeWidth={2} fill="url(#femaleFill)" isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function DemographicsDonut({ male, female }: { male: number; female: number }) {
  const total = male + female
  if (!total) return <EmptyChart message="No visitors recorded for this period." />
  const malePct = Math.round((male / total) * 100)
  const data = [
    { name: 'Male', value: male, color: COLORS.male },
    { name: 'Female', value: female, color: COLORS.female },
  ]
  return (
    <div className="grid gap-5">
      <div className="relative">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={64} outerRadius={88} paddingAngle={3} cornerRadius={6} startAngle={90} endAngle={-270} isAnimationActive={false} stroke="none">
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v, n) => [`${v} (${Math.round((Number(v) / total) * 100)}%)`, n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <small className="text-xs text-slate-500">Total Crowd</small>
          <strong className="text-xl font-semibold">100%</strong>
          <small className="text-xs text-slate-500">{total.toLocaleString()} visitors</small>
        </div>
      </div>
      <ul className="grid gap-2.5">
        {[
          { label: 'Males', pct: malePct, count: male, Icon: GenderMaleIcon, chip: 'bg-brand-50 text-brand-600', bar: COLORS.male },
          { label: 'Females', pct: 100 - malePct, count: female, Icon: GenderFemaleIcon, chip: 'bg-brand-100/60 text-brand-500', bar: COLORS.female },
        ].map(({ label, pct, count, Icon: G, chip, bar }) => (
          <li key={label} className="flex items-center gap-3">
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${chip}`}>
              <G size={20} weight="bold" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-slate-600">{label}</span>
                <span>
                  <strong className="font-semibold">{pct}%</strong>
                  <span className="ml-1.5 text-xs text-slate-500">{count.toLocaleString()}</span>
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
