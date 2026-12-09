import { useSyncExternalStore } from 'react';
import { todayIso } from './dates';

// Stand-in for the daily 08:00 cron job: runs once per calendar day, on the first page load of that day.
// Saved as { date, time, dismissed, ids } in localStorage so refreshing the same day doesn't re-run it.
const KEY = 'expiryguard.scan.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

let state = read();
const listeners = new Set();
const set = next => {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach(fn => fn());
};

export const runScan = batches => set({
  date: todayIso(),
  time: new Date().toTimeString().slice(0, 5),
  dismissed: false,
  ids: batches.filter(b => b.days <= 7).map(b => b.id) // expired or within 7 days
});

export const runDailyScan = batches => {
  if (state?.date === todayIso() && state.ids) return; // already scanned today
  runScan(batches);
};
export const dismissAlert = () => { if (state) set({ ...state, dismissed: true }); };
export const useScan = () => useSyncExternalStore(fn => { listeners.add(fn); return () => listeners.delete(fn); }, () => state);
