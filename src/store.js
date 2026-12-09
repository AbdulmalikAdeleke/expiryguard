import { useSyncExternalStore } from 'react';

// Temporary "database": one global list, persisted in localStorage so it survives refreshes.
// Swap the bodies of these functions for API calls once the real database is connected.
const KEY = 'expiryguard.db.v2';

const SEED = [
  ['Amoxicillin 500mg Capsules B-204', 'Pharmaceuticals', '2026-12-06'],
  ['Greek Yogurt Plain 500g B-117', 'Dairy', '2026-12-07'],
  ['Fresh Milk Gallon B-311', 'Dairy', '2026-12-08'],
  ['Insulin Glargine 100U/mL B-089', 'Pharmaceuticals', '2026-12-09'],
  ['Sourdough Loaf 800g B-452', 'Bakery', '2026-12-10'],
  ['Cheddar Cheese Block 400g B-160', 'Dairy', '2026-12-11'],
  ['Cetirizine 10mg Tablets B-033', 'Pharmaceuticals', '2026-12-12'],
  ['Unsalted Butter 250g B-198', 'Dairy', '2026-12-30'],
  ['Frozen Garden Peas 1kg B-276', 'Frozen Foods', '2027-01-15'],
  ['Ibuprofen 200mg Tablets B-518', 'Pharmaceuticals', '2027-04-20'],
  ['Sunscreen Lotion SPF 50 B-640', 'Personal Care', '2027-08-30'],
  ['Paracetamol 500mg Tablets B-702', 'Pharmaceuticals', '2027-11-12']
].map(([name, category, expiry], i) => ({ id: i + 1, name, category, expiry }));

const load = () => {
  try { const t = localStorage.getItem(KEY); if (t) return JSON.parse(t); } catch { /* ignore */ }
  return SEED;
};

let rows = load();
const listeners = new Set();
const commit = next => {
  rows = next; // always a new array so React sees the change
  try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch { /* ignore */ }
  listeners.forEach(fn => fn());
};

export const db = {
  all: () => rows,
  insert: rec => commit([...rows, { ...rec, id: Date.now() }]),
  update: (id, patch) => commit(rows.map(r => (r.id === id ? { ...r, ...patch } : r))),
  remove: id => commit(rows.filter(r => r.id !== id)),
  reset: () => commit(SEED)
};

export const useBatches = () => useSyncExternalStore(fn => { listeners.add(fn); return () => listeners.delete(fn); }, db.all);
