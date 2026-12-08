import { useState } from 'react'
import { Overview, suppliers, categories } from './Overview'
import { Monitoring } from './Monitoring'
import historical from './dashboard-summary.json'
import brandLogo from './brand-logo'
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

function Status({ flagged, children }) {
  return <span className={flagged ? 'ps-status ps-status-review' : 'ps-status ps-status-clear'}><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{flagged ? <><path d="M12 3 22 20H2Z"/><path d="M12 9v4m0 3h.01"/></> : <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>}</svg>{children}</span>
}

function SignalMeter({score, threshold, flagged, label}) {
  return <div className={'ps-meter ' + (flagged ? 'ps-meter-review' : 'ps-meter-clear')} role="img" aria-label={label}>
    <span style={{width: Math.max(0, Math.min(100, score)) + '%'}}/>
    <i style={{left: Math.max(0, Math.min(100, threshold)) + '%'}}/>
  </div>
}

export default function App() {
  const [view, setView] = useState('overview')
  const views = [
    ['overview', 'Historical Intelligence'],
    ['screener', 'AI Risk Screener'],
    ['monitoring', 'Review & Monitoring'],
    ['about', 'About ProcureSight-AI'],
  ]

  return <div className="ps">
    <header className="ps-header">
      <button type="button" className="ps-brand ps-brand-home" onClick={() => { setView('overview'); window.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-label="ProcureSight-AI — go to Historical Intelligence home">
        <img className="ps-brand-artwork" src={brandLogo} alt="ProcureSight-AI — Procurement Intelligence" />
      </button>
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
      >{label}</button>)}
    </nav>
    <div hidden={view !== 'overview'}><Overview /></div>
    <div hidden={view !== 'screener'}><OrderScreener /></div>
    <div hidden={view !== 'monitoring'}><Monitoring /></div>
    <div hidden={view !== 'about'}><About onNavigate={setView} /></div>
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
  const riskFill = riskScore * 100
  const anomalyIndex = (result?.anomaly.score ?? 0) * 100

  return <main className="ps-main ps-screener">
    <p className="ps-kicker">LIVE ORDER SCREENING</p>
    <h1>AI Risk Screener</h1>
    <p className="ps-subtitle">Screen a proposed purchase order for potential compliance concerns and unusual purchasing patterns.</p>

    <div className="ps-cockpit">
      <section className="ps-card ps-input-card">
        <div className="ps-card-heading">
          <div><h2>Purchase order details</h2><p>Enter order details, or load an example to start.</p></div>
          <button type="button" className="ps-secondary" disabled={busy} onClick={() => { setValues({ ...sampleOrder }); setResult(null); setError('') }}>Load example order</button>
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
        <div className="ps-card-heading"><div><h2>AI assessment</h2><p>Two complementary risk indicators.</p></div></div>
        {!result ? <div className="ps-empty-result">
          <span aria-hidden="true">◈</span>
          <h3>Ready to screen an order</h3>
          <p>Enter order details and select <strong>Analyze order with AI</strong> to see risk and unusualness scores.</p>
        </div> : <>
          <div className={anyFlag ? 'ps-verdict ps-verdict-review' : 'ps-verdict ps-verdict-clear'}>
            <strong>{anyFlag ? 'Review recommended' : 'No AI review flags'}</strong>
            <small>{anyFlag ? 'At least one risk indicator reached its review threshold.' : 'Neither risk indicator reached its review threshold.'}</small>
          </div>
          <div className="ps-assessment-grid">
            <article className="ps-assessment">
              <h3>Compliance Risk</h3>
              <strong>{(riskScore * 100).toFixed(2)}%</strong>
              <Status flagged={result.compliance.review_flag}>{result.compliance.review_flag ? 'Potential non-compliance' : 'No compliance flag'}</Status>
              <SignalMeter score={riskFill} threshold={riskThreshold * 100} flagged={result.compliance.review_flag} label={'Compliance risk score ' + riskFill.toFixed(2) + ' percent; review threshold ' + (riskThreshold * 100).toFixed(0) + ' percent'} />
              <small>Review threshold: {(riskThreshold * 100).toFixed(0)}%</small>
              <p className="ps-fineprint">AI risk score, not a confirmed probability.</p>
            </article>
            <article className="ps-assessment">
              <h3>Purchasing Pattern</h3>
              <strong className={result.anomaly.review_flag ? 'ps-pattern-review' : 'ps-pattern-clear'}>{result.anomaly.review_flag ? 'Unusual pattern' : 'No unusual pattern flagged'}</strong>
              <Status flagged={result.anomaly.review_flag}>{result.anomaly.review_flag ? 'Review recommended' : 'Within review threshold'}</Status>
              <SignalMeter score={anomalyIndex} threshold={anomalyThreshold * 100} flagged={result.anomaly.review_flag} label={'Anomaly score ' + anomalyIndex.toFixed(2) + '; review threshold ' + (anomalyThreshold * 100).toFixed(2)} />
              <div className="ps-score-detail"><small>Anomaly score: <b>{anomalyIndex.toFixed(2)}</b></small><small>Review threshold: <b>{(anomalyThreshold * 100).toFixed(2)}</b></small></div>
              <p className="ps-fineprint">Higher scores mean more unusual purchasing patterns. The score is not a probability.</p>
            </article>
          </div>
          <div className="ps-review-guidance"><strong>Recommended next step</strong><p>{anyFlag ? 'Review order details and relevant purchasing records before deciding.' : 'Proceed with standard procurement checks.'}</p></div>
          <p className="ps-guidance-note">AI flags indicate potential concerns, not confirmed violations; unflagged orders still require standard procurement checks.</p>
        </>}
      </section>
    </div>

    <div className="ps-insight-grid">
      <article className="ps-card"><h2>Proposed order value</h2><strong className="ps-insight-value">{formatAED(orderValue)}</strong><p>Quantity × negotiated unit price</p></article>
      <article className="ps-card"><h2>Negotiated discount</h2><strong className="ps-insight-value">{Number.isFinite(discount) ? discount.toFixed(2) + '%' : '—'}</strong><p>(Unit price − negotiated price) ÷ unit price × 100</p></article>
      <article className="ps-card"><h2>Selected supplier · historical context</h2><strong className="ps-insight-value">{supplierRate}</strong><p>{supplierNoncompliant} of {supplierOrders} historical orders recorded non-compliant. Historical context, not an explanation of the AI result.</p></article>
    </div>

    <section className="ps-card ps-session-card">
      <div className="ps-card-heading"><div><h2>Recent screenings</h2><p>Current browser session only · not saved to a database.</p></div><span className="ps-count">{history.length} screened</span></div>
      {history.length === 0 ? <p className="ps-empty-small">Screen an order to see its result here. Batch screening and saved reviews are planned.</p> :
        <div className="ps-table-scroll"><table className="ps-session-table">
          <thead><tr><th>Supplier</th><th>Category</th><th>Order value</th><th>Compliance risk</th><th>Anomaly score</th><th>Assessment</th></tr></thead>
          <tbody>{history.map(item => <tr key={item.id}>
            <td>{item.supplier}</td><td>{item.category}</td><td>{formatAED(item.value)}</td>
            <td>{(item.compliance * 100).toFixed(2)}%</td><td>{(item.anomaly * 100).toFixed(2)}</td>
            <td><Status flagged={item.flagged}>{item.flagged ? 'Review' : 'Not flagged'}</Status></td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  </main>
}

const aboutCards = [
  ['01', 'Pain Point', 'Manual checks across many purchase orders make it difficult to prioritize potential issues and understand their financial significance.', 'pain'],
  ['02', 'Our Solution', 'Combine historical compliance and cost insights with AI screening of individual orders or entire batches.', 'solution'],
  ['03', 'Business Value', 'Prioritize investigations, quantify the order value requiring attention and share actionable review reports.', 'value'],
  ['04', 'Future Potential', 'Expand supplier intelligence, compare purchasing scenarios and connect verified outcomes to a secure, growing historical dataset.', 'future'],
]
function AboutIcon({kind}) {
  const paths = {pain:'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',solution:'M12 2v4m0 12v4M2 12h4m12 0h4M7 7h10v10H7zM10 10h4v4h-4z',value:'M4 19V5m0 14h16M8 15l4-4 3 2 5-7m-5 0h5v5',future:'M4 18l5-5 4 3 7-9m-5 0h5v5',upload:'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',erp:'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',queue:'M4 5h16M4 12h16M4 19h16M8 3v4m5 3v4m3 3v4',history:'M4 12a8 8 0 1 0 2-5M4 4v5h5m3-2v5l4 2',document:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7',predict:'M12 3l8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6zM12 8v5m0 3h.01',detect:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',people:'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6m8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20v-3a6 6 0 0 1 12 0v3m1-6a5 5 0 0 1 7 4v2'}
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>
}
function About({onNavigate}) {
  return <main className="ps-main ps-about">
    <p className="ps-kicker">EXECUTIVE BRIEF · PROOF OF CONCEPT</p>
    <h1>About ProcureSight-AI</h1>
    <p className="ps-subtitle">From manual procurement checks to intelligent risk-based review.</p>
    <div className="ps-about-hero"><div><h2>Procurement Intelligence</h2><p>One platform for historical business intelligence, financial visibility, AI-assisted purchase order screening and prioritized operational review.</p><div className="ps-batch-actions"><button type="button" onClick={()=>onNavigate('overview')}>Explore historical intelligence</button><button type="button" onClick={()=>onNavigate('monitoring')}>Explore batch screening</button></div></div><div className="ps-about-proof"><span>PROOF OF CONCEPT</span><strong>Analyze · Predict · Detect · Review</strong><p>A digital-transformation concept for procurement.</p></div></div>
    <div className="ps-about-grid">{aboutCards.map(([n,title,body,kind])=><article key={n} className={'ps-card ps-about-card ps-about-'+kind}><div className="ps-about-icon"><AboutIcon kind={kind}/></div><h2>{title}</h2><p>{body}</p></article>)}</div>
    <section className="ps-card ps-roadmap">
      <h2>Two complementary intelligence capabilities</h2>
      <p>Understand what has happened and assess which new orders may need attention.</p>
      <div className="ps-flow-split">
        <div className="ps-flow-node"><AboutIcon kind="value"/><h3>Historical Intelligence</h3><p>Recorded historical orders → compliance trends, financial KPIs and dynamic executive insights</p><small>Descriptive analytics · changes with filters, not live model predictions</small><button type="button" className="ps-secondary" onClick={()=>onNavigate('overview')}>Explore historical data</button></div>
        <div className="ps-flow-node"><AboutIcon kind="solution"/><h3>Operational AI Intelligence</h3><p>New order inputs → AI compliance risk and anomaly detection → screening dashboard, review queue and Excel reports</p><small>Actual model inference · results change with submitted orders</small><button type="button" className="ps-secondary" onClick={()=>onNavigate('monitoring')}>Explore batch results</button></div>
      </div>
      <p className="ps-guidance-note">Historical and operational datasets remain separate in the current proof of concept. Verified outcomes may enrich historical intelligence in a future secure release.</p>
    </section>
    <section className="ps-card ps-workflow">
      <h2>Executive Workflow</h2>
      <p>Where the procurement challenge begins and where ProcureSight-AI supports the process.</p>
      <div className="ps-exec-flow">
        <div className="ps-flow-node"><AboutIcon kind="document"/><h3>New Purchase Orders</h3><p>Individual order entry or validated CSV batch (up to 500 orders)</p></div>
        <div className="ps-flow-arrow" aria-hidden="true">↓</div>
        <div className="ps-flow-node ps-flow-pain"><AboutIcon kind="pain"/><h3>Manual Procurement Checks</h3><p>Business pain point — review effort and issue detection</p></div>
        <div className="ps-flow-arrow" aria-hidden="true">↓</div>
        <div className="ps-flow-ai"><h3><AboutIcon kind="solution"/>ProcureSight-AI Screening</h3><div className="ps-flow-split"><div className="ps-flow-node"><AboutIcon kind="predict"/><h3>Predict</h3><p>Potential non-compliance</p></div><div className="ps-flow-node"><AboutIcon kind="detect"/><h3>Detect</h3><p>Unusual purchasing patterns</p></div></div></div>
        <div className="ps-flow-arrow" aria-hidden="true">↓</div>
        <div className="ps-flow-split"><div className="ps-flow-node ps-flow-clear"><Status flagged={false}>No AI flags</Status><p>Standard procurement checks</p></div><div className="ps-flow-node ps-flow-review"><Status flagged={true}>Review recommended</Status><p>Prioritized investigation</p></div></div>
        <div className="ps-flow-arrow" aria-hidden="true">↓</div>
        <div className="ps-flow-node"><AboutIcon kind="queue"/><h3>Review &amp; Monitoring</h3><p>Filter and prioritize flagged orders, inspect financial value and export Excel reports</p></div>
        <div className="ps-flow-arrow" aria-hidden="true">↓</div>
        <div className="ps-flow-node"><AboutIcon kind="people"/><h3>Procurement Team Decision</h3><p>Record demonstration review outcomes in the browser session</p></div>
        <div className="ps-flow-arrow" aria-hidden="true">↓</div>
        <div className="ps-flow-node" style={{borderStyle:'dashed'}}><span className="ps-planned">Future capability</span><AboutIcon kind="history"/><h3>Verified Outcomes &amp; Historical Feedback</h3><p>Secure storage, validated compliance outcomes and controlled model retraining — not yet connected</p></div>
      </div>
      <p className="ps-guidance-note">AI supports review prioritization; it does not automatically approve or reject orders.</p>
    </section>
    <section className="ps-card ps-roadmap"><h2>Development roadmap</h2>
      <div className="ps-about-grid ps-roadmap-grid">
        <article><Status flagged={false}>Available · Phase 1</Status><h3>AI proof of concept</h3><p>Historical compliance dashboard, individual AI screening and two complementary risk indicators.</p></article>
        <article><Status flagged={false}>Available · Phase 2</Status><h3>Operational intelligence</h3><p>CSV batch screening, 250 fictional demo orders, review filters, order-level assessments, session review outcomes and native Excel report export.</p></article>
        <article><Status flagged={false}>Available · Phase 3</Status><h3>Cost &amp; executive intelligence</h3><p>Filter-aware negotiated order value, price reductions, non-compliant order value and automatic descriptive insights.</p></article>
        <article><span className="ps-planned">Next patch · Phase 3</span><h3>Supplier 360° intelligence</h3><p>Supplier profiles, qualified delivery lead times and quality indicators, subject to data availability.</p></article>
        <article><span className="ps-planned">Planned · Phase 4</span><h3>Intelligent decision support</h3><p>What-if comparisons, risk explanations, pricing comparisons and further model validation.</p></article>
        <article><span className="ps-planned">Planned · Phase 5</span><h3>Enterprise expansion</h3><p>Native Excel upload, flexible column mapping, new supplier onboarding, ERP integration, secure data storage and verified historical feedback.</p></article>
      </div>
      <p className="ps-guidance-note">Proof of concept only. Use non-confidential demonstration data. Business benefits have not yet been measured in an operational pilot; no official Etisalat deployment is implied.</p>
    </section>
  </main>
}
