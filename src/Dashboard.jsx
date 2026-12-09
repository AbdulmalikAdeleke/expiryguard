import React, { useMemo, useState } from 'react';
import { todayLabel, todayIso } from './dates';
import { db } from './store';
import { useCan } from './auth';
import { dismissAlert, runScan, useScan } from './scan';
import { AlertTriangle, RefreshCw, BellRing, Boxes, CheckCircle2, ChevronDown, Clock3, Pencil, Plus, Search, Trash2, X } from 'lucide-react';

const CATS = ['Pharmaceuticals', 'Dairy', 'Bakery', 'Frozen Foods', 'Beverages', 'Groceries', 'Personal Care'];
const cls = s => (s === 'Expired' ? 'expired' : s === 'Expiring Soon' ? 'soon' : 'active');

export default function Dashboard({ batches, onAdd, onEdit, onReview }) {
  const [term, setTerm] = useState(''), [category, setCategory] = useState('All categories'), [status, setStatus] = useState('All statuses');
  const scan = useScan();
  const can = useCan();
  const alertOpen = scan?.date === todayIso() && !scan.dismissed;
  const count = s => batches.filter(b => b.status === s).length;
  const notified = batches.filter(b => b.notice).length;
  const rows = useMemo(() => batches
    .filter(b => `${b.name} ${b.category}`.toLowerCase().includes(term.toLowerCase()) && (category === 'All categories' || b.category === category) && (status === 'All statuses' || b.status === status))
    .sort((a, b) => a.days - b.days), [batches, term, category, status]);

  const cards = [
    ['Tracked batches', batches.length, `Across ${new Set(batches.map(b => b.category)).size} categories`, 'teal', Boxes],
    ['Expired', count('Expired'), 'Remove from shelves', 'red', AlertTriangle],
    ['Expiring soon', count('Expiring Soon'), 'Within 30 days', 'amber', Clock3],
    ['Active', count('Active'), 'More than 30 days', 'green', CheckCircle2]
  ];

  return <>
    {alertOpen && notified > 0 && <div className="alert-banner"><div className="alert-icon"><BellRing size={16} /></div><div className="alert-text"><span>ALERT SERVICE · URGENT</span><b>Alert: {notified} batches have triggered an expiry notification.</b><small>Triggered by the daily scan at {scan.time} · threshold: expired or within 7 days</small></div><button className="alert-review" onClick={onReview}>Review batches</button>{can('ack_alerts') && <button className="alert-close" aria-label="Dismiss" onClick={dismissAlert}><X size={15} /></button>}</div>}
    <div className="page-heading dash-heading"><div><h1>Expiry Overview</h1><p>Monitor batch shelf life and act on alerts before stock expires.</p></div><div className="asof-wrap"><span className="asof">As of {todayLabel()}</span><button className="scan-btn" onClick={() => runScan(batches)}><RefreshCw size={13} /> Run scan now</button></div></div>
    <section className="metrics four">{cards.map(([label, value, sub, kind, Icon]) => <div className="metric" key={label}><div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div><div className={`metric-icon ${kind}`}><Icon size={15} /></div></div>)}</section>
    <section className="panel">
      <div className="panel-head dash-head"><div><h2>Product and Expiry List</h2><p>Showing {rows.length} of {batches.length} batches, sorted by nearest expiry</p></div>
        <div className="filters">
          <label className="searchbox pill"><Search size={14} /><input placeholder="Search product or batch" value={term} onChange={e => setTerm(e.target.value)} /></label>
          <label className="select-wrap"><select value={category} onChange={e => setCategory(e.target.value)}><option>All categories</option>{CATS.map(c => <option key={c}>{c}</option>)}</select><ChevronDown size={14} /></label>
          <label className="select-wrap"><select value={status} onChange={e => setStatus(e.target.value)}><option>All statuses</option><option>Expired</option><option>Expiring Soon</option><option>Active</option></select><ChevronDown size={14} /></label>
          {can('add_stock') && <button className="add-btn" onClick={onAdd}><Plus size={14} /> Add product</button>}
        </div></div>
      <div className="table-scroll"><table className="report-table"><thead><tr><th>Product/Batch Name</th><th>Category</th><th>Expiry Date</th><th className="num">Days Remaining (D)</th><th>Status</th><th className="actions-head">Actions</th></tr></thead>
        <tbody>{rows.map(b => <tr key={b.name} className={b.status === 'Expired' || b.notice ? 'row-expired' : ''}>
          <td><div className="product-name">{b.notice ? <i className="red-dot" /> : <i className="red-dot spacer" />}{b.name}</div>{b.notice && <small className="notice">Expiry notification sent</small>}</td>
          <td>{b.category}</td><td>{b.date}</td>
          <td className={`days num ${b.days <= 0 ? 'negative' : b.days <= 30 ? 'warning' : ''}`}>{b.days} D</td>
          <td><span className={`status ${cls(b.status)}`}><i />{b.status}</span></td>
          <td><div className="row-actions">{can('edit_stock') && <button onClick={() => onEdit(b)}><Pencil size={13} /> Edit</button>}{can('delete_stock') && <button className="delete" onClick={() => db.remove(b.id)}><Trash2 size={13} /> Delete</button>}</div></td></tr>)}
          {!rows.length && <tr><td colSpan="6" className="empty">No batches match your filters.</td></tr>}</tbody></table></div>
      <div className="table-foot split"><span>Showing {rows.length} of {batches.length} batches</span><span className="live"><i />Expiry monitoring active</span></div>
    </section>
    <footer className="page-foot">ExpiryGuard · Product and batch monitoring</footer>
  </>;
}
