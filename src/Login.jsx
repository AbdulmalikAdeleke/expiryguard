import React, { useState } from 'react';
import { ShieldCheck, Shield, Lock, Eye, EyeOff } from 'lucide-react';
import { login } from './auth';

export default function Login() {
  const [id, setId] = useState(''), [pw, setPw] = useState(''), [show, setShow] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault();
    if (!id.trim() || !pw) { setErr('Enter your email (or username) and password.'); return; }
    setBusy(true); setErr('');
    const r = await login(id, pw);
    setBusy(false);
    if (r.error) setErr(r.error);
  };
  return <div className="login-wrap"><form className="login-card" onSubmit={submit} noValidate>
    <div className="login-icon"><ShieldCheck size={22} /></div>
    <span className="login-eyebrow">EXPIRYGUARD · INVENTORY OPERATIONS</span>
    <h1>Welcome back</h1><p className="login-sub">Sign in to stay ahead of every product deadline.</p>
    <label>Work email<input placeholder="you@company.com" value={id} onChange={e => setId(e.target.value)} autoComplete="username" /></label>
    <label>Password<span className="pw-field"><input type={show ? 'text' : 'password'} placeholder="Enter your password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password" /><button type="button" aria-label="Show password" onClick={() => setShow(!show)}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
    {err && <p className="login-error">{err}</p>}
    <button className="login-btn" disabled={busy}><Lock size={15} /> {busy ? 'Signing in…' : 'Sign in securely'}</button>
    <p className="login-new">New to ExpiryGuard? Ask your administrator to create your account.</p>
    <div className="login-foot"><Shield size={13} /> Secure access for authorized inventory teams</div>
  </form></div>;
}
