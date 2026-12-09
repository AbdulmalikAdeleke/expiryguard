import React, { useMemo, useState } from 'react';
import { Users, UserCheck, UserX, ShieldCheck, Search, ChevronDown, UserPlus, Lock, Shield, X } from 'lucide-react';
import { ROLES, PERMS, useUsers, usePerms, useCurrentUser, useCan, setRole, setActive, savePerms, createUser } from './auth';
import { sendInviteEmail } from './emailService';

const ago = ms => {
  if (!ms) return 'Never';
  const m = Math.floor((Date.now() - ms) / 6e4);
  if (m < 1) return 'Just now'; if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24); return d === 1 ? 'Yesterday' : `${d} days ago`;
};
const initials = n => n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

export default function Admin() {
  const users = useUsers(), me = useCurrentUser(), can = useCan(), stored = usePerms();
  const [term, setTerm] = useState(''), [roleF, setRoleF] = useState('All roles'), [draft, setDraft] = useState(null);
  const [form, setForm] = useState(null), [result, setResult] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const perms = draft || stored, canManage = can('manage_users'), canAssign = can('assign_roles');
  const rows = useMemo(() => users.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(term.toLowerCase()) && (roleF === 'All roles' || u.role === roleF)), [users, term, roleF]);
  const active = users.filter(u => u.active).length, admins = users.filter(u => u.role === 'Administrator' && u.active).length;
  const toggle = (r, k) => setDraft({ ...perms, [r]: { ...perms[r], [k]: !perms[r]?.[k] } });

  const create = async e => {
    e.preventDefault();
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) { setErr('Enter a name and a valid email.'); return; }
    setBusy(true); setErr('');
    const r = await createUser(form);
    if (r.error) { setErr(r.error); setBusy(false); return; }
    const mail = await sendInviteEmail({ name: r.user.name, email: r.user.email, password: r.password, role: r.user.role });
    setBusy(false); setForm(null); setResult({ user: r.user, mail });
  };

  return <>
    <div className="page-heading"><h1>Administration &amp; Role Management</h1><p>Manage who can access the system and which actions each role is allowed to perform.</p></div>
    <section className="metrics">{[['Total users', users.length, Users], ['Active users', active, UserCheck], ['Administrators', admins, ShieldCheck]].map(([l, v, I]) => <div className="metric plain" key={l}><div><span>{l}</span><strong>{v}</strong></div><I size={16} className="muted-icon" /></div>)}</section>

    <section className="panel"><div className="panel-head"><div><h2>System Users</h2><p>{users.length} {users.length === 1 ? 'user' : 'users'} · {active} active</p></div>
      <div className="filters"><label className="searchbox"><Search size={14} /><input placeholder="Search name or email" value={term} onChange={e => setTerm(e.target.value)} /></label>
        <label className="select-wrap"><select value={roleF} onChange={e => setRoleF(e.target.value)}><option>All roles</option>{ROLES.map(r => <option key={r}>{r}</option>)}</select><ChevronDown size={14} /></label>
        {canManage && <button className="add-btn" onClick={() => { setErr(''); setForm({ name: '', email: '', role: 'Cashier' }); }}><UserPlus size={14} /> Add user</button>}</div></div>
      <div className="table-scroll"><table className="report-table"><thead><tr><th>Name</th><th>Email</th><th>Assigned Role</th><th>Status</th><th>Last Active</th><th className="actions-head">Actions</th></tr></thead><tbody>
        {rows.map(u => { const self = u.id === me.id, lastAdmin = u.role === 'Administrator' && admins <= 1; return <tr key={u.id}>
          <td><div className="name-cell"><span className={`avatar ${u.active ? '' : 'off'}`}>{initials(u.name)}</span><span className="uname">{u.name}</span></div></td>
          <td>{u.email}</td>
          <td><span className="role-select"><select disabled={!canAssign || self || lastAdmin} value={u.role} onChange={e => setRole(u.id, e.target.value)}>{ROLES.map(r => <option key={r}>{r}</option>)}</select><ChevronDown size={13} /></span></td>
          <td><span className={`status ${u.active ? 'active' : 'inactive'}`}><i />{u.active ? 'Active' : 'Inactive'}</span></td>
          <td>{ago(u.lastActive)}</td>
          <td><div className="row-actions"><button disabled={!canManage || self || (u.active && lastAdmin)} onClick={() => setActive(u.id, !u.active)}>{u.active ? <><UserX size={13} /> Deactivate</> : <><UserCheck size={13} /> Activate</>}</button></div></td></tr>; })}
        {!rows.length && <tr><td colSpan="6" className="empty">No users match your filters.</td></tr>}</tbody></table></div></section>

    <section className="panel perm-panel"><div className="panel-head"><div><h2>Role Permissions</h2><p>Allowed action or denial rule — unchecked actions are denied for that role.</p></div>
      <div className="legend"><span><i className="lg on" />Allowed</span><span><i className="lg" />Denied</span><span><Lock size={11} />Locked</span></div></div>
      <div className="table-scroll"><table className="report-table perm-table"><thead><tr><th>Action</th>{ROLES.map(r => <th key={r} className="ctr">{r}</th>)}</tr></thead><tbody>
        {PERMS.map(([section, items]) => <React.Fragment key={section}><tr className="perm-section"><td colSpan="4">{section}</td></tr>
          {items.map(([k, label, sub]) => <tr key={k}><td><div className="perm-name">{label}</div><small className="perm-sub">{sub}</small></td>
            {ROLES.map(r => { const locked = r === 'Administrator', on = locked || !!perms[r]?.[k]; return <td key={r} className="ctr"><label className="allow"><input type="checkbox" checked={on} disabled={locked || !canAssign} onChange={() => toggle(r, k)} /><span className={on ? '' : 'deny'}>{on ? 'Allow' : 'Deny'}</span></label></td>; })}</tr>)}</React.Fragment>)}
      </tbody></table></div>
      <div className="perm-foot"><span><Shield size={13} /> Administrator has full access and cannot be restricted.</span><button className="save" disabled={!draft || !canAssign} onClick={() => { savePerms(draft); setDraft(null); }}>Save permissions</button></div></section>

    {form && <div className="modal-backdrop" onClick={() => setForm(null)}><form className="modal" onClick={e => e.stopPropagation()} onSubmit={create} noValidate>
      <div className="modal-title"><h3>Add user</h3><button type="button" onClick={() => setForm(null)}><X size={18} /></button></div>
      <label>Full name<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
      <label>Email<input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      <label>Role<select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
      <p className="modal-note">A temporary password is generated and emailed to the user.</p>{err && <p className="field-error">{err}</p>}
      <div className="modal-buttons"><button type="button" className="cancel" onClick={() => setForm(null)}>Cancel</button><button className="primary" disabled={busy}>{busy ? 'Creating…' : 'Create user'}</button></div></form></div>}

    {result && <div className="modal-backdrop" onClick={() => setResult(null)}><div className="modal wide" onClick={e => e.stopPropagation()}>
      <div className="modal-title"><h3>User created</h3><button onClick={() => setResult(null)}><X size={18} /></button></div>
      {result.mail.sent ? <p className="modal-note">An email with a temporary password was sent to <b>{result.user.email}</b>.</p>
        : <><p className="modal-note">No email server is connected yet, so nothing was sent. This is the message the user would receive. Share it with them for now:</p><pre className="mail-preview">{`To: ${result.mail.preview.to}\nSubject: ${result.mail.preview.subject}\n\n${result.mail.preview.body}`}</pre></>}
      <div className="modal-buttons"><button className="primary" onClick={() => setResult(null)}>Done</button></div></div></div>}
  </>;
}
