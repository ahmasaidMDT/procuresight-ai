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
        <span className="ps-enterprise-title">etisalat</span>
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
