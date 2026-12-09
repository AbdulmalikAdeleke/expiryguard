import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, LogOut, Bell, Boxes, CalendarDays, Check, ChevronDown, Clock3, Download,
  LayoutDashboard, Package, Pencil, Search, Shield,
  Trash2, X, AlertTriangle, Menu, ClipboardList
} from 'lucide-react';
import Dashboard from './Dashboard';
import ProductForm from './ProductForm';
import { withStatus, todayIso, formatDate } from './dates';
import { db, useBatches } from './store';
import { runDailyScan, useScan } from './scan';
import Admin from './Admin';
import Login from './Login';
import { logout, useCan, useCurrentUser, canSee, firstPage } from './auth';

// Sample data: expiry dates are offsets from today, so status labels stay realistic.
const events = [
  ['2026-10-31', '15:42:18', 'J. Doe · Admin', 'UPDATE', 'Updated Batch #B-204 Expiry Date', '10.0.12.41', 'EVT-10482'],
  ['2026-10-31', '15:37:02', 'System · System', 'SYSTEM', 'Expiry alert dispatched for 3 batches', 'SVC-ALERT-01', 'EVT-10481'],
  ['2026-10-31', '14:58:44', 'A. Smith · Staff', 'AUTH', 'Logged in successfully', '192.168.1.24', 'EVT-10480'],
  ['2026-10-31', '13:21:07', 'J. Doe · Admin', 'DELETE', 'Deleted Expired Stock Record #402', '10.0.12.41', 'EVT-10479'],
  ['2026-10-31', '11:05:57', 'M. Okafor · Manager', 'CREATE', 'Created Stock Record #418 (Greek Yogurt B-771)', '192.168.1.37', 'EVT-10478'],
  ['2026-10-31', '09:14:30', 'R. Patel · Staff', 'AUTH', 'Failed login attempt (invalid password)', '203.0.113.58', 'EVT-10477'],
  ['2026-10-31', '08:02:11', 'System · System', 'SYSTEM', 'Nightly expiry scan completed (142 records)', 'SVC-CRON-02', 'EVT-10476'],
  ['2026-10-30', '17:48:26', 'J. Doe · Admin', 'ACCESS', 'Revoked “Delete stock record” from Inventory Manager', '10.0.12.41', 'EVT-10475'],
  ['2026-10-30', '16:22:10', 'M. Okafor · Manager', 'UPDATE', 'Updated Quantity on Batch #F-118 (240 → 198)', '192.168.1.37', 'EVT-10474'],
  ['2026-10-30', '10:33:40', 'A. Smith · Staff', 'AUTH', 'Logged out', '192.168.1.24', 'EVT-10473'],
  ['2026-10-29', '15:27:55', 'L. Chen · Manager', 'CREATE', 'Created Stock Record #417 (Ibuprofen 400mg B-319)', '192.168.1.52', 'EVT-10472'],
  ['2026-10-28', '12:09:18', 'J. Doe · Admin', 'ACCESS', 'Deactivated user account r.patel@store.local', '10.0.12.41', 'EVT-10471'],
  ['2026-10-27', '09:44:02', 'System · System', 'SYSTEM', 'Expiry alert dispatched for 1 batch', 'SVC-ALERT-01', 'EVT-10470'],
  ['2026-10-26', '14:16:37', 'L. Chen · Manager', 'DELETE', 'Deleted Expired Stock Record #389', '192.168.1.52', 'EVT-10469']
];

function Logo() { return <div className="brand"><div className="brand-mark"><Clock3 size={19} /></div><div><b>ExpiryGuard</b><span>Alert Management</span></div></div> }
function Sidebar({ page, setPage, open }) { const scan = useScan(); const can = useCan(); const nav = [['Dashboard', LayoutDashboard], ['Product Form', Package], ['Search & Reports', Search], ['Administration', Shield], ['Activity Log', Activity]]; return <aside className={`sidebar ${open ? 'show' : ''}`}><Logo /><div className="menu-label">MENU</div><nav>{nav.filter(([n]) => canSee(can, n)).map(([name, Icon]) => <button key={name} className={`nav-link ${page === name ? 'selected' : ''}`} onClick={() => setPage(name)}><Icon size={15} /><span>{name}</span></button>)}</nav><div className="service"><div><i />Alert Service running</div><small><ClipboardList size={12} /> {scan ? `Last scan ${scan.date === todayIso() ? 'today' : formatDate(scan.date)}, ${scan.time}` : 'Scan pending'}</small></div></aside> }
function Topbar({ page, count, expired, user, onLogout }) {
  const [open, setOpen] = useState(false), ref = useRef(null);
  useEffect(() => { const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h) }, []);
  return <header className="topbar"><div className="crumb"><span>Central Pharmacy &amp; Market</span><b>/</b><strong>{page}</strong></div><div className="top-actions"><div className="bell-wrap" ref={ref}><button className="bell" aria-label="Notifications" onClick={() => setOpen(!open)}><Bell size={18} />{count > 0 && <i>{count}</i>}</button>
    {open && <div className="bell-menu"><div className="bell-title">Expired batches<span>{expired.length}</span></div>{expired.length ? expired.map(b => <div className="bell-item" key={b.id}><i className="red-dot" /><div><b>{b.name}</b><small>{b.days === 0 ? 'Expired today' : `Expired ${-b.days} day${b.days === -1 ? '' : 's'} ago`} · {b.date}</small></div></div>) : <div className="bell-empty">No expired batches.</div>}</div>}</div>
    <div className="user-avatar">{user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}</div><div className="user-info"><b>{user.name}</b><span>{user.role}</span></div><button className="logout" title="Sign out" aria-label="Sign out" onClick={onLogout}><LogOut size={15} /></button></div></header>
}
function Status({ status }) { return <span className={`status ${status === 'Expired' ? 'expired' : status === 'Expiring Soon' ? 'soon' : 'active'}`}><i />{status}</span> }
function Metric({ label, value, sub, kind, Icon }) { return <div className="metric"><div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div><div className={`metric-icon ${kind}`}><Icon size={17} /></div></div> }
function SearchReports({ batches }) {
  const can = useCan();
  const [term, setTerm] = useState(''), [category, setCategory] = useState('All categories'), [status, setStatus] = useState('All statuses'), [editing, setEditing] = useState(null);
  const filtered = useMemo(() => batches.filter(b => (`${b.name} ${b.category}`.toLowerCase().includes(term.toLowerCase())) && (category === 'All categories' || b.category === category) && (status === 'All statuses' || b.status === status)), [batches, term, category, status]);
  const expired = batches.filter(b => b.status === 'Expired').length, soon = batches.filter(b => b.days > 0 && b.days <= 30).length;
  const exportCsv = () => { const rows = [['Product/Batch Name', 'Category', 'Expiry Date', 'Days Remaining', 'Status'], ...filtered.map(b => [b.name, b.category, b.date, b.days, b.status])]; const csv = rows.map(r => r.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'expiry-report.csv'; a.click(); URL.revokeObjectURL(a.href) };
  const saveEdit = () => { if (editing?.name.trim() && editing.expiry) { db.update(editing.id, { name: editing.name.trim(), category: editing.category, expiry: editing.expiry }); setEditing(null) } };
  return <><div className="page-heading"><h1>Search &amp; Reports</h1><p>Search inventory batches, review expiry risk, and export a filtered report.</p></div>
    <section className="metrics"><Metric label="Tracked batches" value={batches.length} sub="Across all product categories" kind="teal" Icon={Package} /><Metric label="Expired batches" value={expired} sub="Require removal from shelves" kind="red" Icon={AlertTriangle} /><Metric label="Expiring within 30 days" value={soon} sub="Prioritize for review" kind="amber" Icon={Clock3} /></section>
    <section className="panel report-panel"><div className="panel-head"><div><h2>Expiry Report</h2><p>Filter by product, category, or status. Export the current results as<br className="desktop-only" /> CSV.</p></div><div className="filters"><label className="searchbox"><Search size={14} /><input placeholder="Search product or batch" value={term} onChange={e => setTerm(e.target.value)} /></label><label className="select-wrap"><select value={category} onChange={e => setCategory(e.target.value)}><option>All categories</option>{[...new Set(batches.map(b => b.category))].map(c => <option key={c}>{c}</option>)}</select><ChevronDown size={14} /></label><label className="select-wrap"><select value={status} onChange={e => setStatus(e.target.value)}><option>All statuses</option><option>Expired</option><option>Expiring Soon</option><option>Active</option></select><ChevronDown size={14} /></label>{can('export') && <button className="export" onClick={exportCsv}><Download size={14} /> Export CSV</button>}</div></div>
      <div className="table-scroll"><table className="report-table"><thead><tr><th>Product/Batch Name</th><th>Category</th><th>Expiry Date</th><th>Days Remaining (D)</th><th>Status</th><th className="actions-head">Actions</th></tr></thead><tbody>{filtered.map(b => <tr key={b.name} className={b.status === 'Expired' ? 'row-expired' : ''}><td><div className="product-name">{b.status === 'Expired' || b.notice ? <i className="red-dot" /> : null}{b.name}</div>{b.notice && <small className="notice">Expiry notification sent</small>}</td><td>{b.category}</td><td>{b.date}</td><td className={`days ${b.days <= 0 ? 'negative' : b.days <= 30 ? 'warning' : ''}`}>{b.days} D</td><td><Status status={b.status} /></td><td><div className="row-actions">{can('edit_stock') && <button onClick={() => setEditing({ ...b, original: b })}><Pencil size={13} /> Edit</button>}{can('delete_stock') && <button className="delete" onClick={() => db.remove(b.id)}><Trash2 size={13} /> Delete</button>}</div></td></tr>)}{!filtered.length && <tr><td colSpan="6" className="empty">No batches match your filters.</td></tr>}</tbody></table></div><div className="table-foot">Showing {filtered.length} of {batches.length} tracked batches</div></section>
    {editing && <div className="modal-backdrop" onClick={() => setEditing(null)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-title"><h3>Edit batch</h3><button onClick={() => setEditing(null)}><X size={18} /></button></div><label>Product / batch name<input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></label><label>Category<input value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value })} /></label><label>Expiry date<input type="date" value={editing.expiry} onChange={e => setEditing({ ...editing, expiry: e.target.value })} /></label><div className="modal-buttons"><button className="cancel" onClick={() => setEditing(null)}>Cancel</button><button className="primary" onClick={saveEdit}><Check size={14} /> Save changes</button></div></div></div>}</>
}
function ActivityLog() { const [term, setTerm] = useState(''), [range, setRange] = useState('Last 7 days'), [type] = useState('All events'); const filtered = events.filter(e => (e.join(' ').toLowerCase().includes(term.toLowerCase())) && (type === 'All events' || e[3] === type)); const colors = { UPDATE: 'blue', SYSTEM: 'gold', AUTH: 'gray', DELETE: 'pink', CREATE: 'green', ACCESS: 'purple' }; return <><div className="page-heading"><h1>System Audit Trail &amp; Activity Log</h1><p>Immutable, time-ordered record of authentication events and data changes across the system.</p></div><section className="panel audit-panel"><div className="audit-head"><div><h2>Event Timeline</h2><p>{filtered.length} of 20 events · sorted newest first · UTC</p></div><div className="audit-filters"><label className="searchbox"><Search size={14} /><input placeholder="Search user, action, IP" value={term} onChange={e => setTerm(e.target.value)} /></label><label className="date-select"><CalendarDays size={14} /><select value={range} onChange={e => setRange(e.target.value)}><option>Last 7 days</option><option>Last 30 days</option><option>Last 90 days</option><option>All time</option></select><ChevronDown size={13} /></label></div></div><div className="table-scroll"><table className="audit-table"><thead><tr><th>Timestamp</th><th>User</th><th>Action Executed</th><th>IP Address / System ID</th></tr></thead><tbody>{filtered.map(e => <tr key={e[6]}><td className="timestamp"><b>{e[0]}</b><span>{e[1]}</span></td><td>{e[2]}</td><td><div className="action-cell"><span className={`event-tag ${colors[e[3]]}`}>{e[3]}</span><span>{e[4]}</span></div></td><td className="system-id"><b>{e[5]}</b><span>{e[6]}</span></td></tr>)}{!filtered.length && <tr><td colSpan="4" className="empty">No activity matches your search.</td></tr>}</tbody></table></div><div className="table-foot">Displaying {filtered.length} events</div></section></> }
function Placeholder({ page }) { return <div className="placeholder"><div><Boxes size={28} /><h2>{page}</h2><p>This section is not part of the supplied screen designs.</p></div></div> }

export default function App() {
  const [pageState, setPage] = useState('Dashboard'), raw = useBatches(), [mobileOpen, setMobileOpen] = useState(false), [editingBatch, setEditingBatch] = useState(null);
  const scan = useScan();
  useEffect(() => { runDailyScan(raw.map(withStatus)); }, []);
  const batches = useMemo(() => raw.map(b => ({ ...withStatus(b), notice: !!scan?.ids?.includes(b.id) })), [raw, scan]);
  const go = p => { if (p === 'Product Form') setEditingBatch(null); setPage(p); setMobileOpen(false) };
  const user = useCurrentUser(), can = useCan();
  const page = !user || canSee(can, pageState) ? pageState : (firstPage(can) || 'No access');
  if (!user) return <Login />;
  return <div className="app-shell"><Sidebar page={page} setPage={go} open={mobileOpen} /><main className="main"><div className="mobile-bar"><button onClick={() => setMobileOpen(!mobileOpen)}><Menu size={20} /></button><Logo /></div><Topbar page={page} user={user} onLogout={logout} count={batches.filter(b => b.notice).length} expired={batches.filter(b => b.days <= 0).sort((x, y) => x.days - y.days)} /><div className="content">
    {page === 'Dashboard' ? <Dashboard batches={batches} onAdd={() => go('Product Form')} onEdit={b => { setEditingBatch(b); setPage('Product Form') }} onReview={() => setPage('Search & Reports')} />
    : page === 'Product Form' ? <ProductForm key={editingBatch?.name || 'new'} editing={editingBatch} onCancel={() => setPage('Dashboard')} onSave={(rec, original) => { (original ? db.update(original.id, rec) : db.insert(rec)); setEditingBatch(null); setPage('Dashboard') }} />
    : page === 'Search & Reports' ? <SearchReports batches={batches} />
    : page === 'Administration' ? <Admin />
    : page === 'Activity Log' ? <ActivityLog />
    : <Placeholder page={page} />}
  </div>{mobileOpen && <div className="mobile-scrim" onClick={() => setMobileOpen(false)} />}</main></div>
}
