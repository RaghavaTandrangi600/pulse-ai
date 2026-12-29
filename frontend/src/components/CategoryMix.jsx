import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { styleFor } from '../lib/format.js'

export default function CategoryMix({ trending, total }) {
  if (!trending) return <div className="skeleton" style={{ height: 268 }} />
  const cats = trending.categories.slice(0, 6)
  const data = cats.map((c) => ({ name: c.category, value: c.count, color: styleFor(c.category).color }))
  const peak = Math.max(...cats.map((c) => c.count), 1)
  return (
    <>
      <div className="panel-head">
        <h3>Coverage mix</h3>
        <span className="hint">by category</span>
      </div>
      <div className="donut-wrap" style={{ position: 'relative', height: 150 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={44} outerRadius={66} paddingAngle={2} stroke="none" isAnimationActive={false}>
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#0b1019', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 10, fontSize: 12 }}
              itemStyle={{ color: '#e9eef8' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <div style={{ textAlign: 'center' }}>
            <div className="n">{total ?? data.reduce((s, d) => s + d.value, 0)}</div>
            <div className="t">stories</div>
          </div>
        </div>
      </div>
      <div className="cat-list" style={{ padding: '4px 0 12px' }}>
        {cats.map((c) => (
          <div className="cat-row" key={c.category}>
            <span style={{ width: 74 }}>{c.category}</span>
            <span className="bar"><i style={{ width: `${Math.round((c.count / peak) * 100)}%`, background: styleFor(c.category).color }} /></span>
            <span className="n">{c.count}</span>
          </div>
        ))}
      </div>
    </>
  )
}
