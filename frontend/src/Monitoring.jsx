import { useMemo, useState } from 'react'
import { suppliers, categories } from './Overview'
import { downloadWorkbook } from './xlsx-export'

const columns = ['PO_ID','Supplier','Item_Category','Quantity','Unit_Price','Negotiated_Price']
const MAX_ORDERS = 500
const money = n => Number(n).toLocaleString('en-AE',{style:'currency',currency:'AED',maximumFractionDigits:2})
const pct = (n,d) => d ? (100*n/d).toFixed(1)+'%' : '—'
const flagged = r => r.prediction.compliance.review_flag || r.prediction.anomaly.review_flag
const score = r => r.prediction.compliance.risk_score * 100
const anomaly = r => r.prediction.anomaly.score * 100

// CSV with quoted fields, escaped quotes, CRLF and embedded line breaks.
export function parseCSV(text) {
  const input = text.replace(/^\uFEFF/,'')
  const rows = []
  let row = [], field = '', quoted = false, closed = false
  function finishField(){row.push(field);field='';closed=false}
  function finishRow(){finishField();if(row.some(v=>v.trim()!==''))rows.push(row);row=[]}
  for(let i=0;i<input.length;i++){
    const ch=input[i]
    if(quoted){
      if(ch==='"'){
        if(input[i+1]==='"'){field+='"';i++}
        else {quoted=false;closed=true}
      }else field+=ch
    }else if(ch===',')finishField()
    else if(ch==='\n'||ch==='\r'){
      if(ch==='\r'&&input[i+1]==='\n')i++
      finishRow()
    }else if(ch==='"'){
      if(field.length||closed)throw Error('Invalid quotation in CSV.')
      quoted=true
    }else{
      if(closed)throw Error('Unexpected text after a quoted CSV field.')
      field+=ch
    }
  }
  if(quoted)throw Error('Unclosed quoted field in CSV.')
  if(field.length||row.length||closed)finishRow()
  return rows
}
export function validateCSV(text){
  const rows=parseCSV(text)
  if(rows.length<2)throw Error('The CSV must contain a header and at least one order.')
  if(rows.length-1>MAX_ORDERS)throw Error('Maximum 500 orders per batch. Split larger files.')
  const header=rows[0].map(v=>v.trim())
  if(new Set(header).size!==header.length)throw Error('Duplicate column names are not allowed.')
  const missing=columns.filter(c=>!header.includes(c))
  if(missing.length)throw Error('Missing required columns: '+missing.join(', '))
  const errors=[], orders=[], ids=new Set()
  for(let i=1;i<rows.length;i++){
    const row=rows[i]
    const issue=[]
    if(row.length!==header.length){errors.push('Record '+i+': column count does not match header.');continue}
    const get=c=>row[header.indexOf(c)].trim()
    const id=get('PO_ID'), supplier=get('Supplier'), category=get('Item_Category')
    if(!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(id))issue.push('invalid PO_ID (letters, digits, dot, underscore or hyphen; max 80)')
    if(ids.has(id))issue.push('duplicate PO_ID')
    ids.add(id)
    if(!suppliers.includes(supplier))issue.push('unknown supplier')
    if(!categories.includes(category))issue.push('unknown category')
    const order={Supplier:supplier,Item_Category:category}
    for(const k of columns.slice(3)){
      const raw=get(k), v=Number(raw)
      if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)||!Number.isFinite(v)||v<=0)issue.push(k+' must be a positive number')
      order[k]=v
    }
    if(!Number.isFinite(order.Quantity*order.Negotiated_Price)||!Number.isFinite(100*(order.Unit_Price-order.Negotiated_Price)/order.Unit_Price))issue.push('derived values must be finite')
    if(issue.length)errors.push('Record '+i+' ('+id.slice(0,80)+'): '+issue.join('; ')+'.')
    else orders.push({id,order})
  }
  if(errors.length)throw Error(errors.slice(0,10).join('\n')+(errors.length>10?'\n…and '+(errors.length-10)+' more invalid records.':''))
  return {orders,ignored:header.filter(c=>!columns.includes(c))}
}
function encodeCSV(rows){
  return rows.map(row=>row.map(value=>{
    let s=String(value??'')
    // Prevent spreadsheet formula execution for any exported text.
    if(typeof value==='string'&&/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s
    return '"'+s.replace(/"/g,'""')+'"'
  }).join(',')).join('\r\n')
}
function download(name,rows){
  const url=URL.createObjectURL(new Blob(['\uFEFF',encodeCSV(rows)],{type:'text/csv;charset=utf-8;'}))
  const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function demoRows(){
  let seed=20261208
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const rows=[['DEMO-0001','Alpha_Inc','Electronics',10,100,90],['DEMO-0002','Gamma_Co','MRO',10,90,90]]
  for(let i=2;i<250;i++){
    const supplier=suppliers[Math.floor(rand()*suppliers.length)]
    const category=categories[Math.floor(rand()*categories.length)]
    const unusual=i%13===0
    const q=unusual?Math.round(3500+rand()*3000):Math.round(70+rand()*2000)
    const unit=Math.round((unusual?120+rand()*65:12+rand()*94)*100)/100
    const negotiated=Math.round(unit*(1-(unusual?rand()*.4:rand()*.17))*100)/100
    rows.push(['DEMO-'+String(i+1).padStart(4,'0'),supplier,category,q,unit,negotiated])
  }
  return rows
}
const templateRows=[columns,['DEMO-0001','Alpha_Inc','Electronics',10,100,90],['DEMO-0002','Gamma_Co','MRO',10,90,90]]
function Status({review,children}){
  return <span className={'ps-status '+(review?'ps-status-review':'ps-status-clear')}><span aria-hidden="true">{review?'⚠':'✓'}</span>{children}</span>
}
export function Monitoring(){
  const [source,setSource]=useState('')
  const [orders,setOrders]=useState([])
  const [ignored,setIgnored]=useState([])
  const [results,setResults]=useState([])
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [supplier,setSupplier]=useState('')
  const [category,setCategory]=useState('')
  const [assessment,setAssessment]=useState('')
  const [reviewFilter,setReviewFilter]=useState('')
  const [selected,setSelected]=useState('')
  const [decisions,setDecisions]=useState({})
  const [page,setPage]=useState(0)
  function load(text,name){
    setResults([]);setOrders([]);setSelected('');setDecisions({});setSource('');setIgnored([]);setError('');setSupplier('');setCategory('');setAssessment('');setReviewFilter('');setPage(0)
    try{const validated=validateCSV(text);setOrders(validated.orders);setIgnored(validated.ignored);setSource(name)}
    catch(e){setError(e.message)}
  }
  async function upload(event){
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    setBusy(true)
    try{
      if(!file.name.toLowerCase().endsWith('.csv'))throw Error('This release accepts CSV. In Excel, choose Save As → CSV UTF-8.')
      if(file.size>1024*1024)throw Error('Maximum file size is 1 MB.')
      load(await file.text(),'Uploaded demonstration CSV: '+file.name)
    }catch(e){setOrders([]);setResults([]);setSource('');setIgnored([]);setDecisions({});setSelected('');setError(e.message)}
    finally{setBusy(false)}
  }
  async function run(){
    if(!orders.length||busy)return
    setBusy(true);setError('');setResults([]);setDecisions({});setSelected('');setPage(0)
    try{
      const response=await fetch('/predict/batch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orders:orders.map(r=>r.order)})})
      if(!response.ok)throw Error('Batch screening failed (HTTP '+response.status+'). Check the file and try again.')
      const data=await response.json()
      if(!Array.isArray(data.results)||data.results.length!==orders.length)throw Error('Incomplete batch response. No results retained.')
      const next=orders.map((r,i)=>({...r,prediction:data.results[i]}))
      setResults(next)
      setSelected((next.find(flagged)||next[0]).id)
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  const filtered=useMemo(()=>results.filter(r=>(!supplier||r.order.Supplier===supplier)&&(!category||r.order.Item_Category===category)&&(!assessment||(assessment==='review'?flagged(r):assessment==='clear'?!flagged(r):assessment==='both'?r.prediction.compliance.review_flag&&r.prediction.anomaly.review_flag:assessment==='compliance'?r.prediction.compliance.review_flag:r.prediction.anomaly.review_flag))&&(!reviewFilter||(decisions[r.id]||'Pending review')===reviewFilter)).sort((a,b)=>Number(flagged(b))-Number(flagged(a))||b.prediction.order_metrics.negotiated_order_value-a.prediction.order_metrics.negotiated_order_value),[results,supplier,category,assessment,reviewFilter,decisions])
  const reviews=filtered.filter(flagged)
  const clear=filtered.length-reviews.length
  const exposure=reviews.reduce((s,r)=>s+r.prediction.order_metrics.negotiated_order_value,0)
  const total=filtered.reduce((s,r)=>s+r.prediction.order_metrics.negotiated_order_value,0)
  const active=filtered.find(r=>r.id===selected)
  const pageCount=Math.max(1,Math.ceil(filtered.length/12))
  const currentPage=Math.min(page,pageCount-1)
  function exportRows(items,name){
    downloadWorkbook(name,[ [...columns,'Negotiated_Order_Value_AED','Discount_Percent','Compliance_Risk_Score_Percent','Compliance_Flag','Anomaly_Score','Anomaly_Flag','AI_Assessment','Session_Review_Outcome','Source'],...items.map(r=>[r.id,...columns.slice(1).map(k=>r.order[k]),r.prediction.order_metrics.negotiated_order_value,r.prediction.order_metrics.discount_percent,Number(score(r).toFixed(4)),r.prediction.compliance.review_flag?'Yes':'No',Number(anomaly(r).toFixed(4)),r.prediction.anomaly.review_flag?'Yes':'No',flagged(r)?'Review recommended':'No AI flags',decisions[r.id]||'Pending review',source])])
  }
  return <main className="ps-main ps-monitoring">
    <p className="ps-kicker">OPERATIONAL INTELLIGENCE · DEMONSTRATION</p><h1>Review &amp; Monitoring</h1>
    <p className="ps-subtitle">Screen multiple purchase orders, prioritize review and understand the associated order value.</p>
    <div className="ps-batch-upload ps-card">
      <div><h2>Batch purchase order screening</h2><p>Use the standard CSV template or try a synthetic batch of 250 orders. Both trained AI models score every order.</p><p className="ps-guidance-note">Public demonstration: use fictional or non-confidential data only. Results remain in this browser session; they are not added to historical records.</p></div>
      <div className="ps-batch-actions"><button className="ps-secondary" type="button" onClick={()=>download('procuresight-upload-template.csv',templateRows)} disabled={busy}>↓ CSV template</button><button className="ps-secondary" type="button" onClick={()=>download('procuresight-synthetic-250.csv',[columns,...demoRows()])} disabled={busy}>↓ Demo CSV (250)</button><button type="button" onClick={()=>load(encodeCSV([columns,...demoRows()]),'Synthetic demonstration · 250 fictional orders')} disabled={busy}>Load 250 demo orders</button><label className="ps-upload-button">Upload CSV<input type="file" accept=".csv,text/csv" onChange={upload} disabled={busy}/></label></div>
      <small>Required: PO_ID, Supplier, Item_Category, Quantity, Unit_Price, Negotiated_Price. 1–500 records, up to 1 MB. Excel users: Save As CSV UTF-8.</small>
      {source&&<div className="ps-batch-ready"><div><b>{source}</b><span>{orders.length} validated orders ready{ignored.length?' · Ignored additional columns: '+ignored.join(', '):''}</span></div><button type="button" disabled={busy||!orders.length} onClick={run}>{busy?'Processing…':'Screen '+orders.length+' orders with AI'}</button></div>}
      {error&&<p className="ps-error ps-batch-error" role="alert">{error}</p>}
    </div>
    {!!results.length&&<>
      <div className="ps-filters ps-batch-filters">
        <label>Supplier<select value={supplier} onChange={e=>{setSupplier(e.target.value);setPage(0)}}><option value="">All</option>{suppliers.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Category<select value={category} onChange={e=>{setCategory(e.target.value);setPage(0)}}><option value="">All</option>{categories.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>AI assessment<select value={assessment} onChange={e=>{setAssessment(e.target.value);setPage(0)}}>{[['','All orders'],['review','Review recommended'],['clear','No AI flags'],['both','Both signals'],['compliance','Compliance flag'],['anomaly','Anomaly flag']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label>Review outcome<select value={reviewFilter} onChange={e=>{setReviewFilter(e.target.value);setPage(0)}}><option value="">All</option>{['Pending review','Compliant','Non-compliant','Needs more evidence'].map(s=><option key={s}>{s}</option>)}</select></label>
        <button onClick={()=>{setSupplier('');setCategory('');setAssessment('');setReviewFilter('');setPage(0)}}>Reset filters</button>
      </div>
      <div className="ps-grid ps-batch-kpis">
        <article className="ps-card">Orders screened<strong>{filtered.length}</strong><small>of {results.length} in current batch</small></article>
        <article className="ps-card ps-kpi-risk">Review recommended<strong>{reviews.length}</strong><small>{pct(reviews.length,filtered.length)} of filtered orders</small></article>
        <article className="ps-card ps-kpi-good">No AI flags<strong>{clear}</strong><small>{pct(clear,filtered.length)} of filtered orders</small></article>
        <article className="ps-card ps-kpi-value">Flagged order value<strong>{money(exposure)}</strong><small>{pct(exposure,total)} of negotiated order value</small></article>
      </div>
      <div className="ps-batch-charts">
        <article className="ps-card"><h2>Screening breakdown</h2>{filtered.length?<div className="ps-batch-breakdown"><div className="ps-donut" role="img" aria-label={pct(reviews.length,filtered.length)+' review recommended'} style={{'--share':pct(reviews.length,filtered.length)}}><div className="ps-donut-center"><strong className="ps-flag">{pct(reviews.length,filtered.length)}</strong><small>Review</small></div></div><div><p><Status review={true}>Review recommended</Status> <b>{reviews.length}</b></p><p><Status review={false}>No AI flags</Status> <b>{clear}</b></p><p className="ps-guidance-note">Flagged order value is not confirmed loss.</p></div></div>:<p>No matching orders.</p>}</article>
        <article className="ps-card"><h2>Review signals by supplier</h2><div className="ps-supplier-signals">{suppliers.filter(s=>filtered.some(r=>r.order.Supplier===s)).map(s=>{const a=filtered.filter(r=>r.order.Supplier===s),n=a.filter(flagged).length;return <div className="ps-signal-row" key={s}><span>{s}</span><b>{n} / {a.length}</b><div className="ps-track"><i style={{width:pct(n,a.length)}}/></div></div>})}</div><p className="ps-guidance-note">AI flags, not confirmed compliance outcomes.</p></article>
      </div>
      <section className="ps-card ps-batch-table-card">
        <div className="ps-card-heading"><div><h2>Purchase order review queue</h2><p>Select an order to inspect its assessment. Flagged orders are listed first, then by value.</p></div><div className="ps-batch-actions"><button className="ps-secondary" disabled={!filtered.length} onClick={()=>exportRows(filtered,'procuresight-screening-results.xlsx')}>↓ Excel: filtered results</button><button className="ps-secondary" disabled={!reviews.length} onClick={()=>exportRows(reviews,'procuresight-review-queue.xlsx')}>↓ Excel: flagged orders</button></div></div>
        <div className="ps-table-scroll"><table className="ps-session-table ps-batch-table"><thead><tr><th>PO ID</th><th>Supplier</th><th>Category</th><th>Order value</th><th>Compliance risk</th><th>Purchasing pattern</th><th>Assessment</th><th>Review outcome</th></tr></thead><tbody>{filtered.slice(currentPage*12,currentPage*12+12).map(r=><tr key={r.id} className={r.id===selected?'ps-selected-row':''}><td><button className="ps-link" onClick={()=>setSelected(r.id)}>{r.id}</button></td><td>{r.order.Supplier}</td><td>{r.order.Item_Category}</td><td>{money(r.prediction.order_metrics.negotiated_order_value)}</td><td className={r.prediction.compliance.review_flag?'ps-flag':'ps-pass'}>{score(r).toFixed(2)}%</td><td>{r.prediction.anomaly.review_flag?'Unusual':'Not flagged'}</td><td><Status review={flagged(r)}>{flagged(r)?'Review':'No AI flags'}</Status></td><td>{decisions[r.id]||'Pending review'}</td></tr>)}</tbody></table></div>
        {!filtered.length&&<p>No results match these filters.</p>}
        <div className="ps-pagination"><button className="ps-secondary" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</button><small>Page {currentPage+1} of {pageCount} · {filtered.length} results</small><button className="ps-secondary" disabled={currentPage>=pageCount-1} onClick={()=>setPage(currentPage+1)}>Next</button></div>
      </section>
      {active&&<section className="ps-card ps-batch-detail">
        <div className="ps-card-heading"><div><h2>{active.id} — AI assessment</h2><p>{active.order.Supplier} · {active.order.Item_Category} · {money(active.prediction.order_metrics.negotiated_order_value)} · {active.order.Quantity} units</p></div><Status review={flagged(active)}>{flagged(active)?'Review recommended':'No AI flags'}</Status></div>
        <div className="ps-insight-grid"><article><h3>Compliance risk</h3><strong>{score(active).toFixed(2)}%</strong><small>Review threshold: {(active.prediction.compliance.review_threshold*100).toFixed(0)}%</small></article><article><h3>Purchasing pattern</h3><strong>{active.prediction.anomaly.review_flag?'Unusual':'Not flagged'}</strong><small>Score: {anomaly(active).toFixed(2)} · Threshold: {(active.prediction.anomaly.review_threshold*100).toFixed(2)}</small></article><article><h3>Negotiated discount</h3><strong>{active.prediction.order_metrics.discount_percent.toFixed(2)}%</strong><small>Unit price {money(active.order.Unit_Price)} → {money(active.order.Negotiated_Price)}</small></article></div>
        <label>Demonstration human review outcome<select value={decisions[active.id]||'Pending review'} onChange={e=>setDecisions(d=>({...d,[active.id]:e.target.value}))}>{['Pending review','Compliant','Non-compliant','Needs more evidence'].map(s=><option key={s}>{s}</option>)}</select></label>
        <p className="ps-guidance-note">AI flags indicate potential concerns, not confirmed violations; unflagged orders still require standard procurement checks. Session review outcomes are illustrative, not verified historical labels.</p>
      </section>}
    </>}
    <section className="ps-card ps-roadmap"><h2>Next operational enhancements</h2><div className="ps-monitoring-grid">{[['Native Excel & column mapping','Support .xlsx and match different approved column names.'],['ERP integration','Receive orders automatically from an authorized source.'],['Persistent review & history','Secure database, audit trail and validated outcomes for historical intelligence.']].map(([title,desc])=><article key={title} className="ps-card"><span className="ps-planned">Planned</span><h3>{title}</h3><p>{desc}</p></article>)}</div></section>
  </main>
}
