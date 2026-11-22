import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts';

const PRIORITY_COLORS = { P1: '#dc2626', P2: '#ea580c', P3: '#ca8a04', P4: '#64748b' };

const STATUS_COLORS = {
  NEW: '#94a3b8',
  CLASSIFIED: '#64748b',
  ASSIGNED: '#2563eb',
  ACKNOWLEDGED: '#7c3aed',
  IN_PROGRESS: '#d97706',
  RESOLVED: '#16a34a',
  VERIFIED: '#0891b2',
  CLOSED: '#475569',
};

const tooltipStyle = {
  contentStyle: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 8,
    color: 'var(--color-text)',
    fontSize: 13,
  },
  itemStyle: { color: 'var(--color-text)' },
  labelStyle: { color: 'var(--color-text)' },
};

const pct = (value, total) => (total === 0 ? 0 : Math.round((value / total) * 100));

export function PriorityDonut({ incidents, size = 200, onSelect }) {
  const data = Object.keys(PRIORITY_COLORS).map((p) => ({
    name: p,
    value: incidents.filter((i) => i.priority === p).length,
  }));
  const total = incidents.length;
  const plotted = total === 0 ? [{ name: 'none', value: 1 }] : data;

  return (
    <div className="chart-with-legend">
      <div className="donut-wrap" style={{ width: size, height: size }}>
        <PieChart width={size} height={size}>
          <Pie
            data={plotted}
            dataKey="value"
            innerRadius={size * 0.3}
            outerRadius={size * 0.46}
            paddingAngle={total === 0 ? 0 : 2}
            stroke="none"
            isAnimationActive={false}
            onClick={(slice) => total > 0 && onSelect && onSelect(slice.name)}
            style={{ cursor: onSelect && total > 0 ? 'pointer' : 'default' }}
          >
            {plotted.map((d) => (
              <Cell
                key={d.name}
                fill={PRIORITY_COLORS[d.name] || 'var(--color-border)'}
                style={d.name === 'none' ? { fill: 'var(--color-border)' } : undefined}
              />
            ))}
          </Pie>
          {total > 0 && <Tooltip {...tooltipStyle} />}
        </PieChart>
        <div className="donut-center">
          <strong>{total}</strong>
          <span>incidents</span>
        </div>
      </div>

      <ul className="chart-legend">
        {data.map((d) => (
          <li
            key={d.name}
            onClick={() => onSelect && onSelect(d.name)}
            style={{ cursor: onSelect ? 'pointer' : 'default' }}
          >
            <span className="legend-dot" style={{ background: PRIORITY_COLORS[d.name] }} />
            <span className="legend-label">{d.name}</span>
            <strong className="legend-value">{d.value}</strong>
            <em className="legend-pct">{pct(d.value, total)}%</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StatusBar({ incidents, onSelect }) {
  const data = Object.keys(STATUS_COLORS).map((s) => ({
    name: s,
    label: s.replace('_', ' '),
    value: incidents.filter((i) => i.status === s).length,
  }));
  const total = incidents.length;

  return (
    <div className="chart-with-legend chart-with-legend-wide">
      <div className="bar-wrap">
        <ResponsiveContainer width="100%" height={data.length * 34 + 10}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="label"
              width={104}
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
            />
            <Tooltip cursor={{ fill: 'rgba(100,116,139,0.12)' }} {...tooltipStyle} />
            <Bar
              dataKey="value"
              name="Incidents"
              radius={[0, 6, 6, 0]}
              barSize={18}
              isAnimationActive={false}
              onClick={(bar) => onSelect && onSelect(bar.name)}
              style={{ cursor: onSelect ? 'pointer' : 'default' }}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={STATUS_COLORS[d.name]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ul className="chart-legend">
        {data.map((d) => (
          <li
            key={d.name}
            onClick={() => onSelect && onSelect(d.name)}
            style={{ cursor: onSelect ? 'pointer' : 'default' }}
          >
            <span className="legend-dot" style={{ background: STATUS_COLORS[d.name] }} />
            <span className="legend-label">{d.label}</span>
            <strong className="legend-value">{d.value}</strong>
            <em className="legend-pct">{pct(d.value, total)}%</em>
          </li>
        ))}
      </ul>
    </div>
  );
}
