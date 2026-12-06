import { useState } from 'react'
import { Overview, suppliers, categories } from './Overview'
import historical from './dashboard-summary.json'
import './executive.css'

const sampleOrder = {
  Supplier: 'Alpha_Inc',
  Item_Category: 'Electronics',
  Quantity: '10',
  Unit_Price: '100',
  Negotiated_Price: '90',
}

const formatAED = value => Number.isFinite(value)
  ? 'AED ' + value.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  : '—'

function BrandMark() {
  return <svg className="ps-product-mark" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M32 5 55 13v18c0 14-8 22-23 28C17 53 9 45 9 31V13Z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
    <path d="M20 30h12l4-8 5 16 4-8h4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="19" cy="17" r="3" fill="currentColor"/>
    <circle cx="31" cy="17" r="3" fill="currentColor"/>
  </svg>
}

export default function App() {
  const [view, setView] = useState('overview')
  const views = [
    ['overview', 'Historical Intelligence'],
    ['screener', 'AI Risk Screener'],
    ['monitoring', 'Review & Monitoring'],
  ]

  return <div className="ps">
    <header className="ps-header">
      <div className="ps-brand">
        <BrandMark />
        <div>
          <strong>ProcureSight<span>-AI</span></strong>
          <small>PROCUREMENT INTELLIGENCE</small>
        </div>
      </div>
      <div className="ps-enterprise">
        <svg className="ps-etisalat-logo" viewBox="70 152 374 208" role="img" aria-label="Etisalat logo"><path d="M177,292 L177,353 L187,354 L190,353 L190,292Z M354,295 L349,300 L346,310 L358,310 L359,305 L364,300 L372,298 L383,302 L386,307 L386,314 L384,316 L365,318 L348,326 L344,332 L344,342 L348,349 L357,354 L372,355 L380,352 L387,345 L389,354 L400,354 L399,309 L393,296 L381,290 L365,290Z M387,325 L385,338 L379,344 L375,346 L365,346 L358,341 L357,334 L361,329 L372,325Z M265,296 L261,301 L258,310 L270,310 L275,301 L284,298 L290,299 L296,303 L299,314 L297,316 L274,319 L260,326 L256,333 L256,341 L258,346 L269,354 L285,355 L294,351 L299,345 L301,348 L301,353 L312,354 L311,308 L307,298 L303,294 L293,290 L278,290Z M299,325 L297,339 L290,345 L277,346 L271,342 L269,335 L275,328 L291,324Z M219,290 L206,295 L201,300 L199,307 L200,314 L204,320 L211,324 L235,330 L239,334 L240,338 L231,346 L221,346 L216,344 L210,335 L198,335 L203,347 L208,351 L220,355 L232,355 L239,353 L248,347 L252,337 L251,330 L247,324 L240,320 L214,313 L211,309 L211,305 L217,300 L227,299 L235,302 L239,308 L251,307 L243,295 L230,290Z M99,290 L88,294 L78,304 L74,315 L74,329 L80,344 L86,350 L98,355 L111,355 L124,349 L130,342 L132,336 L120,336 L112,344 L101,345 L97,344 L90,338 L87,332 L87,327 L133,326 L133,315 L129,304 L121,295 L113,291Z M87,311 L94,302 L104,299 L113,302 L118,307 L120,316 L88,317Z M412,275 L412,290 L410,292 L403,292 L403,300 L412,301 L412,345 L416,352 L437,354 L437,344 L428,344 L425,341 L424,336 L424,302 L426,300 L437,300 L437,292 L425,291 L424,275Z M144,275 L144,290 L142,292 L134,292 L134,300 L144,301 L144,346 L148,352 L168,354 L169,344 L160,344 L156,339 L156,301 L169,300 L169,292 L158,292 L156,290 L156,275Z M322,269 L322,354 L335,354 L335,270Z M177,270 L177,282 L190,282 L190,270Z M314,223 L292,234 L263,241 L240,242 L210,237 L223,248 L238,255 L257,258 L269,257 L282,253 L295,246 L306,236Z M315,172 L306,162 L292,157 L275,156 L248,162 L231,170 L221,177 L212,186 L204,202 L221,187 L238,179 L256,174 L272,172 L279,173 L284,176 L286,180 L285,184 L278,192 L270,197 L242,208 L205,216 L181,218 L195,224 L221,226 L243,223 L268,216 L290,206 L303,197 L311,189 L315,181Z" fill="currentColor" fillRule="evenodd"/></svg>
        <small>Executive design concept · demo</small>
      </div>
    </header>
    <nav className="ps-nav" aria-label="Dashboard views">
      {views.map(([id, label]) => <button
        type="button"
        key={id}
        aria-pressed={view === id}
        onClick={() => setView(id)}
      >{label}{id === 'monitoring' ? <small>Planned</small> : null}</button>)}
    </nav>
    <div hidden={view !== 'overview'}><Overview /></div>
    <div hidden={view !== 'screener'}><OrderScreener /></div>
    <div hidden={view !== 'monitoring'}><ReviewMonitoring /></div>
    <footer className="ps-footer">ProcureSight-AI · Demonstration environment · AED values are illustrative (the source dataset does not specify currency). AI flags require human review.</footer>
  </div>
}

function OrderScreener() {
  const [values, setValues] = useState(sampleOrder)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState([])

  const quantity = Number(values.Quantity)
  const unit = Number(values.Unit_Price)
  const negotiated = Number(values.Negotiated_Price)
  const validPreview = [quantity, unit, negotiated].every(x => Number.isFinite(x) && x > 0)
  const orderValue = validPreview ? quantity * negotiated : NaN
  const discount = validPreview ? 100 * (unit - negotiated) / unit : NaN

  const comparisonRows = historical.filter(row => row[1] === values.Supplier)
  const supplierOrders = comparisonRows.reduce((sum, row) => sum + row[3], 0)
  const supplierNoncompliant = comparisonRows.reduce((sum, row) => sum + row[4], 0)
  const supplierRate = supplierOrders ? (supplierNoncompliant * 100 / supplierOrders).toFixed(1) + '%' : '—'

  function change(key, value) {
    setValues(previous => ({ ...previous, [key]: value }))
    setResult(null)
    setError('')
  }

  async function analyze(event) {
    event.preventDefault()
    const order = {
      Supplier: values.Supplier,
      Item_Category: values.Item_Category,
      Quantity: Number(values.Quantity),
      Unit_Price: Number(values.Unit_Price),
      Negotiated_Price: Number(values.Negotiated_Price),
    }
    if (![order.Quantity, order.Unit_Price, order.Negotiated_Price].every(x => Number.isFinite(x) && x > 0)) {
      setError('Enter positive numbers for quantity and prices.')
      return
    }
    setBusy(true)
    setResult(null)
    setError('')
    try {
      const response = await fetch('/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      })
      if (response.status === 422) {
        setError('Enter a supplier and category, and use positive numbers for quantity and prices.')
        return
      }
      if (!response.ok) throw new Error('Prediction request failed')
      const prediction = await response.json()
      setResult(prediction)
      setHistory(previous => [{
        id: Date.now(),
        supplier: order.Supplier,
        category: order.Item_Category,
        value: order.Quantity * order.Negotiated_Price,
        compliance: prediction.compliance.risk_score,
        anomaly: prediction.anomaly.score,
        flagged: prediction.compliance.review_flag || prediction.anomaly.review_flag,
      }, ...previous].slice(0, 10))
    } catch {
      setError('Could not analyze the order. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const anyFlag = result && (result.compliance.review_flag || result.anomaly.review_flag)
  const riskThreshold = result?.compliance.review_threshold ?? 0.15
  const anomalyThreshold = result?.anomaly.review_threshold ?? 0.5561563177616418
  const riskScore = result?.compliance.risk_score ?? 0
  const riskFill = Math.max(0, Math.min(100, riskScore * 100))

  return <main className="ps-main ps-screener">
    <p className="ps-kicker">LIVE · ON-DEMAND MACHINE LEARNING</p>
    <h1>AI Risk Screener</h1>
    <p className="ps-subtitle">Assess a proposed order using two trained models. A review flag is not a final compliance decision.</p>

    <div className="ps-cockpit">
      <section className="ps-card ps-input-card">
        <div className="ps-card-heading">
          <div><h2>Purchase order details</h2><p>Enter or adjust the values to screen an order.</p></div>
          <button type="button" className="ps-secondary" disabled={busy} onClick={() => { setValues({ ...sampleOrder }); setResult(null); setError('') }}>Load sample</button>
        </div>
        <form onSubmit={analyze} className="ps-order-form">
          <label>Supplier
            <select value={values.Supplier} disabled={busy} required onChange={e => change('Supplier', e.target.value)}>
              {suppliers.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label>Item category
            <select value={values.Item_Category} disabled={busy} required onChange={e => change('Item_Category', e.target.value)}>
              {categories.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label>Quantity
            <input type="number" step="any" min="0.000001" value={values.Quantity} disabled={busy} required onChange={e => change('Quantity', e.target.value)}/>
          </label>
          <label>Unit price (AED · demo)
            <input type="number" step="any" min="0.000001" value={values.Unit_Price} disabled={busy} required onChange={e => change('Unit_Price', e.target.value)}/>
          </label>
          <label>Negotiated price (AED · demo)
            <input type="number" step="any" min="0.000001" value={values.Negotiated_Price} disabled={busy} required onChange={e => change('Negotiated_Price', e.target.value)}/>
          </label>
          <button className="ps-action" type="submit" disabled={busy}>{busy ? 'Analyzing order…' : 'Analyze order with AI'}</button>
        </form>
        {error && <p role="alert" className="ps-error">{error}</p>}
      </section>

      <section className="ps-card ps-result-card" aria-live="polite">
        <div className="ps-card-heading"><div><h2>AI assessment</h2><p>Two independent review signals.</p></div></div>
        {!result ? <div className="ps-empty-result">
          <span aria-hidden="true">◈</span>
          <h3>Ready to screen an order</h3>
          <p>Enter order details and select <strong>Analyze order with AI</strong> to see risk and unusualness scores.</p>
        </div> : <>
          <div className={anyFlag ? 'ps-verdict ps-verdict-review' : 'ps-verdict ps-verdict-clear'}>
            <strong>{anyFlag ? 'Review recommended' : 'No model review flags'}</strong>
            <small>{anyFlag ? 'At least one model exceeded its review threshold.' : 'Neither model exceeded its threshold. This does not guarantee compliance.'}</small>
          </div>
          <div className="ps-assessment-grid">
            <article className="ps-assessment">
              <h3>Compliance model · CatBoost</h3>
              <strong>{(riskScore * 100).toFixed(2)}%</strong>
              <p className={result.compliance.review_flag ? 'ps-flag' : 'ps-pass'}>{result.compliance.review_flag ? 'Compliance review recommended' : 'Not flagged by compliance model'}</p>
              <div className="ps-meter" role="img" aria-label="Model score as a percentage compared with the review threshold">
                <span style={{ width: riskFill + '%' }}/>
                <i style={{ left: (riskThreshold * 100) + '%' }}/>
              </div>
              <small>Review threshold: {(riskThreshold * 100).toFixed(0)}% model score</small>
              <p className="ps-fineprint">Not a calibrated probability of non-compliance.</p>
            </article>
            <article className="ps-assessment">
              <h3>Anomaly model · Isolation Forest</h3>
              <strong>{result.anomaly.score.toFixed(4)}</strong>
              <p className={result.anomaly.review_flag ? 'ps-flag' : 'ps-pass'}>{result.anomaly.review_flag ? 'Unusual purchasing pattern detected' : 'Not flagged by anomaly model'}</p>
              <div className="ps-anomaly-threshold">Historical cutoff: <strong>{anomalyThreshold.toFixed(4)}</strong></div>
              <p className="ps-fineprint">Raw unusualness score, not a percentage or fraud probability.</p>
            </article>
          </div>
          <div className="ps-review-guidance"><strong>Recommended next step</strong><p>{anyFlag ? 'Check pricing, order details and relevant purchasing records before making a decision.' : 'Proceed with standard procurement checks. No automatic approval is provided.'}</p></div>
        </>}
      </section>
    </div>

    <div className="ps-insight-grid">
      <article className="ps-card"><h2>Proposed order value</h2><strong className="ps-insight-value">{formatAED(orderValue)}</strong><p>Quantity × negotiated unit price</p></article>
      <article className="ps-card"><h2>Negotiated discount</h2><strong className="ps-insight-value">{Number.isFinite(discount) ? discount.toFixed(2) + '%' : '—'}</strong><p>(Unit price − negotiated price) ÷ unit price</p></article>
      <article className="ps-card"><h2>Selected supplier · historical context</h2><strong className="ps-insight-value">{supplierRate}</strong><p>{supplierNoncompliant} of {supplierOrders} historical orders recorded non-compliant. Context only, not the reason for this prediction.</p></article>
    </div>

    <section className="ps-card ps-session-card">
      <div className="ps-card-heading"><div><h2>Recent screenings</h2><p>Current browser session only · not saved to a database.</p></div><span className="ps-count">{history.length} screened</span></div>
      {history.length === 0 ? <p className="ps-empty-small">Screen an order to see its result here. Batch screening and saved reviews are planned.</p> :
        <div className="ps-table-scroll"><table className="ps-session-table">
          <thead><tr><th>Supplier</th><th>Category</th><th>Order value</th><th>Risk model score</th><th>Anomaly score</th><th>Assessment</th></tr></thead>
          <tbody>{history.map(item => <tr key={item.id}>
            <td>{item.supplier}</td><td>{item.category}</td><td>{formatAED(item.value)}</td>
            <td>{(item.compliance * 100).toFixed(2)}%</td><td>{item.anomaly.toFixed(4)}</td>
            <td className={item.flagged ? 'ps-flag' : 'ps-pass'}>{item.flagged ? 'Review' : 'Not flagged'}</td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  </main>
}

function ReviewMonitoring() {
  return <main className="ps-main ps-coming-soon">
    <p className="ps-kicker">FUTURE CAPABILITY</p>
    <h1>Review & Monitoring</h1>
    <p className="ps-subtitle">A planned workspace for tracking screened purchase orders and human review outcomes.</p>
    <div className="ps-coming-banner"><strong>Coming soon · planned enhancement</strong><p>This page is a roadmap preview. It does not currently ingest live ERP data or save compliance decisions.</p></div>
    <div className="ps-insight-grid">
      <article className="ps-card"><h2>Batch AI screening</h2><p>Upload multiple orders and assess them using both models, with validation of all required fields.</p><small>Planned</small></article>
      <article className="ps-card"><h2>Live procurement feed</h2><p>Connect an approved procurement system to submit new orders for screening.</p><small>Planned</small></article>
      <article className="ps-card"><h2>Review and audit history</h2><p>Store screening results and record the procurement team's final decision with an audit trail.</p><small>Planned</small></article>
    </div>
  </main>
}
