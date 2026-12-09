import { useSyncExternalStore } from 'react';

// Temporary "database" for accounts, same idea as store.js: localStorage now, real API later.
// Passwords are salted + SHA-256 hashed, but this is still client-side only: once a backend exists,
// move hashing (use bcrypt/argon2) and login checks to the server.
const makeStore = (key, init) => {
  let v; try { v = JSON.parse(localStorage.getItem(key)); } catch { /* ignore */ }
  if (v == null) v = init;
  const subs = new Set();
  return {
    get: () => v,
    set: n => { v = n; try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } subs.forEach(f => f()); },
    use: () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => v)
  };
};

export const ROLES = ['Administrator', 'Inventory Manager', 'Cashier'];
export const PERMS = [
  ['DASHBOARD & ALERTS', [['view_dashboard', 'View dashboard', 'See stock list and expiry status'], ['ack_alerts', 'Acknowledge alerts', 'Dismiss triggered expiry notifications'], ['config_thresholds', 'Configure alert thresholds', 'Change the "Expiring Soon" window']]],
  ['STOCK RECORDS', [['add_stock', 'Add stock record', 'Register a new dated batch'], ['edit_stock', 'Edit stock record', 'Update batch details and dates'], ['delete_stock', 'Delete stock record', 'Permanently remove a batch']]],
  ['SEARCH & REPORTS', [['search', 'Search products', 'Look up batches by name or number'], ['export', 'Generate & export reports', 'Download expiry reports as CSV/PDF']]],
  ['ADMINISTRATION', [['manage_users', 'Manage users', 'Activate, deactivate and invite users'], ['assign_roles', 'Assign roles & permissions', 'Edit this permission matrix'], ['view_log', 'View activity log', 'Audit user actions']]]
];
const DEFAULT_PERMS = {
  'Inventory Manager': { view_dashboard: true, ack_alerts: true, add_stock: true, edit_stock: true, delete_stock: true, search: true, export: true, view_log: true },
  Cashier: { view_dashboard: true, search: true }
};
const NAV = { Dashboard: ['view_dashboard'], 'Product Form': ['add_stock', 'edit_stock'], 'Search & Reports': ['search'], Administration: ['manage_users', 'assign_roles'], 'Activity Log': ['view_log'] };

const users = makeStore('expiryguard.users.v1', []);
const perms = makeStore('expiryguard.perms.v1', DEFAULT_PERMS);
const session = makeStore('expiryguard.session.v1', null);

const toHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const randHex = () => toHex(crypto.getRandomValues(new Uint8Array(8)));
const hashPw = async (pw, salt) => toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pw)));
const pick = list => list[crypto.getRandomValues(new Uint32Array(1))[0] % list.length];
export const tempPassword = () => `${pick(['Banana', 'Pickle', 'Noodle', 'Waffle', 'Penguin', 'Muffin', 'Taco', 'Llama'])}${pick(['Wizard', 'Rocket', 'Potato', 'Ninja', 'Disco', 'Walrus', 'Bagel', 'Cactus'])}${10 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90)}!`;

// Creates the default admin (username: admin / password: admin) the first time the app runs.
export async function ensureSeed() {
  if (users.get().length) return;
  const salt = randHex();
  users.set([{ id: 1, name: 'System Admin', username: 'admin', email: 'admin@expiryguard.local', role: 'Administrator', active: true, lastActive: null, salt, hash: await hashPw('admin', salt) }]);
}

export async function login(identifier, password) {
  const key = identifier.trim().toLowerCase();
  const u = users.get().find(x => x.email.toLowerCase() === key || x.username === key);
  if (!u || !u.active || u.hash !== await hashPw(password, u.salt)) return { error: 'Invalid credentials, or the account is deactivated.' };
  users.set(users.get().map(x => (x.id === u.id ? { ...x, lastActive: Date.now() } : x)));
  session.set({ userId: u.id });
  return { ok: true };
}
export const logout = () => session.set(null);

export async function createUser({ name, email, role }) {
  const e = email.trim().toLowerCase();
  if (users.get().some(u => u.email.toLowerCase() === e || u.username === e)) return { error: 'A user with that email already exists.' };
  const password = tempPassword(), salt = randHex();
  const user = { id: Date.now(), name: name.trim(), username: e, email: e, role, active: true, lastActive: null, salt, hash: await hashPw(password, salt) };
  users.set([...users.get(), user]);
  return { user, password };
}
export const setRole = (id, role) => users.set(users.get().map(u => (u.id === id ? { ...u, role } : u)));
export const setActive = (id, active) => users.set(users.get().map(u => (u.id === id ? { ...u, active } : u)));
export const savePerms = m => perms.set(m);

export const useUsers = users.use;
export const usePerms = perms.use;
export function useCurrentUser() {
  const s = session.use(), all = users.use();
  const u = all.find(x => x.id === s?.userId);
  return u && u.active ? u : null;
}
export function useCan() {
  const u = useCurrentUser(), p = perms.use();
  return perm => !!u && (u.role === 'Administrator' || !!p[u.role]?.[perm]);
}
export const canSee = (can, page) => (NAV[page] || []).some(can);
export const firstPage = can => Object.keys(NAV).find(p => canSee(can, p));
