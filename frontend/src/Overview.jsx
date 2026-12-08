import { useState } from 'react'
import data from './dashboard-summary.json'
import financial from './financial-summary.json'

const options = i => [...new Set(data.map(row => row[i]))].sort()
const months = options(0)
const years = [...new Set(months.map(month => month.slice(0, 4)))]
export const suppliers = options(1)
export const categories = options(2)
const pct = (n, total) => total ? (100 * n / total).toFixed(2) + '%' : '—'
function group(rows, key) {
  const groups = new Map()
  for (const row of rows) {
    const [total, flagged] = groups.get(row[key]) ?? [0, 0]
    groups.set(row[key], [total + row[3], flagged + row[4]])
  }
  return groups
}
export function Overview() {
  const [filters, setFilters] = useState(['', '', ''])
  const [month, setMonth] = useState('')
  const rows = data.filter(r => (!filters[0] || r[0].startsWith(filters[0])) && (!filters[1] || r[1] === filters[1]) && (!filters[2] || r[2] === filters[2]))
  const total = rows.reduce((n, r) => n + r[3], 0)
  const flagged = rows.reduce((n, r) => n + r[4], 0)
  const trend = group(rows, 0)
  const select = (i, v) => { setFilters(filters.map((x, j) => j === i ? v : x)); setMonth('') }
  const financeRows=financial.filter(r=>(!filters[0]||r[0]===filters[0])&&(!filters[1]||r[1]===filters[1])&&(!filters[2]||r[2]===filters[2]))
  const sumAt=i=>financeRows.reduce((n,r)=>n+r[i],0)
  const financialCount=sumAt(3), orderValue=sumAt(4), reductions=sumAt(5), noncompliantValue=sumAt(6), financialBad=sumAt(7)
  const supplierStats=[...group(rows,1)].sort((a,b)=>b[1][1]-a[1][1]||a[0].localeCompare(b[0]))
  const largest=supplierStats[0]
  const strongest=[...supplierStats].sort((a,b)=>a[1][1]/a[1][0]-b[1][1]/b[1][0]||b[1][0]-a[1][0])[0]
  const financeSuppliers=[...new Set(financeRows.map(r=>r[1]))].map(s=>[s,financeRows.filter(r=>r[1]===s).reduce((n,r)=>n+r[4],0)]).sort((a,b)=>b[1]-a[1])
  const money=n=>'AED '+n.toLocaleString('en-AE',{minimumFractionDigits:2,maximumFractionDigits:2})
  const compact=n=>Math.abs(n)>=1000000?'AED '+(n/1000000).toFixed(2)+'M':money(n)
  const detail = trend.get(month)
  const visibleMonths = months.filter(m => !filters[0] || m.startsWith(filters[0]))
  return <main className="ps-main">
    <p className="ps-kicker">HISTORICAL PURCHASE ORDERS</p><h1>Executive Overview</h1>
    <p>Review historical compliance trends, then screen a new purchase order live.</p>
    <div className="ps-filters">{[['Year', years], ['Supplier', suppliers], ['Category', categories]].map(([label, values], i) => <label key={label}>{label}<select value={filters[i]} onChange={e => select(i, e.target.value)}><option value="">All</option>{values.map(v => <option key={v}>{v}</option>)}</select></label>)}<button onClick={() => { setFilters(['','','']); setMonth('') }}>Reset filters</button></div>
    <div className="ps-grid">{[['Purchase orders', total], ['Suppliers', group(rows, 1).size], ['Non-compliant orders', flagged], ['Non-compliance rate', pct(flagged, total)]].map(([label, value]) => <article className="ps-card" key={label}>{label}<strong>{value}</strong></article>)}</div>
    {!total ? <p>No orders match these filters.</p> : <>
      <section className="ps-card ps-executive-insights">
        <div className="ps-card-heading"><div><h2>Executive Insights</h2><p>Automatically calculated from the selected historical records.</p></div><span className="ps-insights-label">Dynamic insights</span></div>
        <div className="ps-insights-grid">
          <article className="ps-insight-risk"><span className="ps-insight-symbol" aria-hidden="true">!</span><h3>Compliance concentration</h3><p>{flagged&&largest?largest[0]+' accounts for '+largest[1][1]+' of '+flagged+' recorded non-compliant orders ('+pct(largest[1][1],flagged)+').':'No recorded non-compliance in the current selection.'}</p></article>
          <article className="ps-insight-good"><span className="ps-insight-symbol" aria-hidden="true">✓</span><h3>{supplierStats.length>1?'Strongest recorded compliance':'Selected supplier compliance'}</h3><p>{strongest?strongest[0]+' has '+pct(strongest[1][0]-strongest[1][1],strongest[1][0])+' recorded compliance across '+strongest[1][0]+' orders.':'No supplier data available.'}</p></article>
          <article className="ps-insight-finance"><span className="ps-insight-symbol" aria-hidden="true">AED</span><h3>Financial visibility</h3><p>{financialCount?compact(noncompliantValue)+' in negotiated value is associated with '+financialBad+' recorded non-compliant, non-cancelled orders.':'No non-cancelled orders in this selection.'}</p></article>
        </div>
        <p className="ps-guidance-note">These are descriptive, rule-based insights, not new AI predictions. Consider order counts when comparing suppliers.</p>
      </section>
      <div className="ps-grid ps-charts">
        <article className="ps-card"><h2>Monthly non-compliance rate</h2><p aria-live="polite">{detail ? month + ': ' + detail[1] + ' of ' + detail[0] + ' (' + pct(detail[1], detail[0]) + ')' : 'Select a month to see its count and rate. Bars show the share of non-compliant orders.'}</p>
          <div className="ps-trend">{visibleMonths.map(m => {
            const [n, f] = trend.get(m) ?? [0,0]
            const label = m + ': ' + (n ? f + ' of ' + n + ' (' + pct(f, n) + ')' : 'No orders')
            return <button key={m} title={label} aria-label={label} aria-pressed={month === m} onClick={() => setMonth(m)}><span style={{height: n ? pct(f,n) : 0}}/><small>{m.slice(2)}</small></button>
          })}</div>
        </article>
        <article className="ps-card ps-breakdown"><h2>Compliance breakdown</h2><p>Recorded historical outcomes</p><div className="ps-donut" role="img" aria-label={pct(total-flagged,total) + ' compliant; ' + pct(flagged,total) + ' non-compliant'} style={{'--share': pct(flagged,total)}}><div className="ps-donut-center"><strong>{pct(total-flagged,total)}</strong><small>Compliant</small></div></div><div className="ps-donut-legend"><div><span className="ps-legend-dot ps-legend-green" aria-hidden="true">✓</span><span>Compliant <small>{total-flagged} orders</small></span><strong>{pct(total-flagged,total)}</strong></div><div><span className="ps-legend-dot ps-legend-red" aria-hidden="true">!</span><span>Non-compliant <small>{flagged} orders</small></span><strong>{pct(flagged,total)}</strong></div></div></article>
      </div>
      <div className="ps-grid">{[[1,'By supplier'],[2,'By category']].map(([i,label]) => <article className="ps-card" key={i}><h2>{label}</h2>{[...group(rows,i)].sort((a,b) => b[1][1]/b[1][0] - a[1][1]/a[1][0]).map(([name,[n,f]]) => <button className="ps-rank" key={name} aria-pressed={filters[i] === name} onClick={() => select(i, filters[i] === name ? '' : name)}><span>{name}</span><span>{pct(f,n)} · {f} of {n}</span><span className="ps-track" aria-hidden="true"><i style={{width:pct(f,n)}}/></span></button>)}</article>)}</div>
      <section className="ps-card ps-financial">
        <div className="ps-card-heading"><div><h2>Cost Intelligence</h2><p>Connect historical purchasing performance with financial value. Excludes cancelled orders.</p></div><span className="ps-insights-label">AED · demo assumption</span></div>
        <div className="ps-grid ps-financial-kpis">
          <article className="ps-card ps-kpi-value"><span>Negotiated order value</span><strong title={money(orderValue)}>{compact(orderValue)}</strong><small>{financialCount} non-cancelled orders</small></article>
          <article className="ps-card ps-kpi-good"><span>Negotiated price reductions</span><strong title={money(reductions)}>{compact(reductions)}</strong><small>Compared with original unit prices</small></article>
          <article className="ps-card ps-kpi-risk"><span>Non-compliant order value</span><strong title={money(noncompliantValue)}>{compact(noncompliantValue)}</strong><small>{financialBad} recorded non-compliant orders</small></article>
          <article className="ps-card ps-kpi-risk"><span>Non-compliant value share</span><strong>{pct(noncompliantValue,orderValue)}</strong><small>Of negotiated order value</small></article>
        </div>
        <h3>Negotiated order value by supplier</h3>
        {financeSuppliers.map(([name,value])=><div className="ps-financial-row" key={name}><span>{name}</span><b title={money(value)}>{compact(value)}</b><div className="ps-track"><i style={{width:pct(value,financeSuppliers[0][1])}}/></div></div>)}
        {!financialCount&&<p>No non-cancelled orders match the selected filters.</p>}
        <p className="ps-guidance-note">Order value is not necessarily paid spend. Price reductions are not verified realized savings; non-compliant order value is not confirmed financial loss. Currency is not specified in the source dataset.</p>
      </section>
    </>}
  </main>
}
