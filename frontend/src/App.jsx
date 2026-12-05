import { useState } from 'react'
import { Overview, suppliers, categories } from './Overview'
import './executive.css'

const fields = [
  ['Supplier', 'Supplier', 'Alpha_Inc'],
  ['Item_Category', 'Item category', 'Electronics'],
  ['Quantity', 'Quantity', '10', true],
  ['Unit_Price', 'Unit price', '100', true],
  ['Negotiated_Price', 'Negotiated price', '90', true],
]

export default function App() {
  const [view, setView] = useState('overview')
  const [red, setRed] = useState(true)
  return <div className="ps" data-theme={red ? 'red' : 'blue'}>
    <header className="ps-header">
      <div className="ps-brand"><svg viewBox="0 0 32 36" aria-hidden="true"><path d="M16 2 30 7v10c0 8-6 13-14 17C8 30 2 25 2 17V7z" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M7 18h5l3-6 4 10 3-4h3" fill="none" stroke="currentColor" strokeWidth="2"/></svg><div><strong>ProcureSight-AI</strong><small>PROCUREMENT INTELLIGENCE</small></div></div>
      <button type="button" onClick={() => setRed(!red)}>{red ? 'Switch to Classic Blue' : 'Switch to Executive Red'}</button>
    </header>
    <nav className="ps-nav" aria-label="Dashboard views">{[['overview','Executive Overview'],['screener','Order Screener']].map(([id,label]) => <button key={id} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}</nav>
    <div hidden={view !== 'overview'}><Overview /></div>
    <div hidden={view !== 'screener'}><OrderScreener /></div>
  </div>
}

function OrderScreener() {
  const [sample, setSample] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function analyze(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const order = Object.fromEntries(
      fields.map(([key, , , numeric]) => [
        key,
        numeric ? Number(form.get(key)) : form.get(key).trim(),
      ]),
    )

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
      setResult(await response.json())
    } catch {
      setError('Could not analyze the order. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main style={{ maxWidth: 680, margin: '2rem auto', padding: '0 1rem', textAlign: 'left' }}>
      <h1>Order Screener</h1>
      <p>Screen a purchase order for compliance risk and unusual purchasing patterns.</p>

      <button type="button" disabled={busy} onClick={() => { setSample(sample + 1); setResult(null); setError('') }}>Load sample order</button>
      <form key={sample} onChange={() => { setResult(null); setError('') }} onSubmit={analyze} style={{ display: 'grid', gap: '0.75rem' }}>
        {fields.map(([key, label, value, numeric]) => (
          <label key={key} style={{ display: 'grid', gap: '0.25rem' }}>
            {label}
            {numeric ? <input name={key} type="number" step="any" min="0" defaultValue={value} required disabled={busy} /> :
              <select name={key} defaultValue={value} required disabled={busy}>
                {(key === 'Supplier' ? suppliers : categories).map(option => <option key={option}>{option}</option>)}
              </select>}
          </label>
        ))}
        <button type="submit" disabled={busy}>
          {busy ? 'Analyzing…' : 'Analyze order'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {result && (
        <section aria-label="Review results" aria-live="polite">
          <h2>Review results</h2>
          <div className="ps-grid">{[
            ['Compliance risk', result.compliance.risk_score, result.compliance.review_flag, 'Patterns learned from labeled historical orders.'],
            ['Unusualness', result.anomaly.score, result.anomaly.review_flag, 'How unusual this order looks compared with past purchasing patterns.'],
          ].map(([label, score, flag, explanation]) => <article className="ps-card" key={label}><h3>{label}</h3><strong>{score.toFixed(4)}</strong><p className={flag ? 'ps-flag' : ''}>{flag ? 'Flagged for review' : 'Not flagged'}</p><small>{explanation}</small></article>)}</div>
          <p>Flags help prioritize human review. The anomaly score measures unusualness.</p>
        </section>
      )}
    </main>
  )
}