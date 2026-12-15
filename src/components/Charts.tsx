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
import { FemaleIcon, MaleIcon } from './Icons'

const COLORS = {
  occupancy: '#4f9a94',
  male: '#4f9a94',
  female: '#a9dcd6',
  grid: '#eef1f2',
  axis: '#6b7678',
  live: '#c0392b',
}

const axisProps = {
  tick: { fill: COLORS.axis, fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: COLORS.grid },
} as const

function EmptyChart({ message }: { message: string }) {
  return <div className="chart-empty">{message}</div>
}

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label}>
          <i style={{ background: i.color }} />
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

interface OccupancyChartProps {
  buckets: OccupancyBucket[]
  timeZone: string
  liveAt?: number | null
}

export function OccupancyChart({ buckets, timeZone, liveAt }: OccupancyChartProps) {
  if (!buckets.length) return <EmptyChart message="No occupancy data for this period." />
  const data = buckets.map((b) => ({ t: b.utc, value: b.avg }))
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 24, right: 16, bottom: 18, left: 4 }}>
        <defs>
          <linearGradient id="occFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.occupancy} stopOpacity={0.22} />
            <stop offset="100%" stopColor={COLORS.occupancy} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={COLORS.grid} vertical />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          tickFormatter={(t: number) => formatHour(t, timeZone)}
          label={{ value: 'Time', position: 'insideBottom', offset: -12, fill: COLORS.axis, fontSize: 12 }}
          {...axisProps}
        />
        <YAxis
          allowDecimals={false}
          width={48}
          label={{ value: 'Count', angle: -90, position: 'insideLeft', fill: COLORS.axis, fontSize: 12 }}
          {...axisProps}
        />
        <Tooltip
          labelFormatter={(t) => formatHour(Number(t), timeZone)}
          formatter={(v) => [Math.round(Number(v)), 'Occupancy']}
        />
        <Area type="monotone" dataKey="value" stroke={COLORS.occupancy} strokeWidth={2} fill="url(#occFill)" isAnimationActive={false} />
        {liveAt != null && (
          <ReferenceLine
            x={Math.min(liveAt, data[data.length - 1].t)}
            stroke={COLORS.live}
            strokeDasharray="4 3"
            label={{ value: 'LIVE', position: 'top', fill: COLORS.live, fontSize: 10, fontWeight: 700 }}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function DemographicsTimeline({ buckets, timeZone }: { buckets: DemographicsBucket[]; timeZone: string }) {
  if (!buckets.length) return <EmptyChart message="No demographics data for this period." />
  const data = buckets.map((b) => ({ t: b.utc, male: b.male, female: b.female }))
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
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          tickFormatter={(t: number) => formatHour(t, timeZone)}
          label={{ value: 'Time', position: 'insideBottom', offset: -12, fill: COLORS.axis, fontSize: 12 }}
          {...axisProps}
        />
        <YAxis
          allowDecimals={false}
          width={48}
          label={{ value: 'Count', angle: -90, position: 'insideLeft', fill: COLORS.axis, fontSize: 12 }}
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
    <div className="donut">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={58} outerRadius={80} paddingAngle={3} cornerRadius={6} startAngle={90} endAngle={-270} isAnimationActive={false} stroke="none">
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v, n) => [`${v} (${Math.round((Number(v) / total) * 100)}%)`, n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <small>Total Crowd</small>
          <strong>100%</strong>
        </div>
      </div>
      <ul className="donut-legend">
        <li>
          <MaleIcon style={{ color: COLORS.male }} />
          <strong>{malePct}%</strong> Males
        </li>
        <li>
          <FemaleIcon style={{ color: COLORS.female }} />
          <strong>{100 - malePct}%</strong> Females
        </li>
      </ul>
    </div>
  )
}
