import React, { useState } from 'react';
import { ClipboardPlus, ChevronDown } from 'lucide-react';
import { daysUntil, statusFor } from './dates';

export const CATEGORIES = ['Pharmaceuticals', 'Dairy', 'Bakery', 'Frozen Foods', 'Beverages', 'Groceries', 'Personal Care'];

const blank = { name: '', batch: '', category: '', supplier: '', quantity: '', made: '', expiry: '' };

function fromBatch(b) {
  const match = b.name.match(/^(.*?)\s+(B-\d+)$/);
  return { ...blank, name: match ? match[1] : b.name, batch: match ? match[2] : '', category: b.category, expiry: b.expiry, supplier: b.supplier || '', quantity: b.quantity || '', made: b.made || '' };
}

function Field({ label, error, hint, children }) {
  return <div className={`field ${error ? 'has-error' : ''}`}><label>{label}</label>{children}{hint && !error && <small className="hint">{hint}</small>}{error && <p className="field-error">{error}</p>}</div>;
}

export default function ProductForm({ editing, onSave, onCancel }) {
  const [f, setF] = useState(editing ? fromBatch(editing) : blank);
  const [submitted, setSubmitted] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  const errors = {
    name: !f.name.trim() && 'Product name is required.',
    batch: !f.batch.trim() && 'Batch number is required.',
    category: !f.category && 'Select a category.',
    supplier: !f.supplier.trim() && 'Supplier name is required.',
    quantity: !(Number(f.quantity) > 0) && 'Enter a quantity greater than zero.',
    made: !f.made && 'Manufacture date is required.',
    expiry: !f.expiry ? 'Expiry date is required.' : f.made && f.expiry < f.made ? 'Expiry must be after manufacture date.' : ''
  };
  const show = k => (submitted ? errors[k] : '');
  const days = f.expiry ? daysUntil(f.expiry) : null;
  const status = days === null ? null : statusFor(days);

  const submit = e => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    onSave({ name: `${f.name.trim()} ${f.batch.trim()}`, category: f.category, expiry: f.expiry, supplier: f.supplier.trim(), quantity: f.quantity, made: f.made }, editing);
  };

  return <>
    <div className="page-heading"><span className="eyebrow">{editing ? 'EDIT RECORD' : 'NEW RECORD'}</span><h1>Add / Edit Dated Stock Record</h1><p>Register a product batch and track its shelf life.</p></div>
    <form className="panel form-panel" onSubmit={submit} noValidate>
      <div className="form-head"><div className="form-icon"><ClipboardPlus size={16} /></div><div><h2>Product details</h2><p>Identify the item and the batch it belongs to.</p></div></div>
      <div className="form-body">
        <Field label="Product Name" error={show('name')}><input placeholder="e.g. Amoxicillin 500mg Capsules" value={f.name} onChange={set('name')} /></Field>
        <div className="form-row">
          <Field label="Batch Number" error={show('batch')}><input placeholder="e.g. B-204" value={f.batch} onChange={set('batch')} /></Field>
          <Field label="Category" error={show('category')}><span className="select-field"><select value={f.category} onChange={set('category')}><option value="">Select a category</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select><ChevronDown size={14} /></span></Field>
        </div>
        <hr /><h3 className="section-title">Supply &amp; quantity</h3><p className="section-sub">Who delivered the stock and how many units were received.</p>
        <div className="form-row">
          <Field label="Supplier Name" error={show('supplier')}><input placeholder="e.g. MedLine Distributors Inc." value={f.supplier} onChange={set('supplier')} /></Field>
          <Field label="Quantity" error={show('quantity')} hint="Units received in this batch."><input type="number" min="0" placeholder="0" value={f.quantity} onChange={set('quantity')} /></Field>
        </div>
        <hr /><h3 className="section-title">Dates</h3><p className="section-sub">The expiry date drives status tags and alert notifications.</p>
        <div className="form-row">
          <Field label="Manufacture Date" error={show('made')}><input type="date" value={f.made} onChange={set('made')} /></Field>
          <Field label="Expiry Date" error={show('expiry')}><input type="date" value={f.expiry} onChange={set('expiry')} /></Field>
        </div>
        <div className={`preview ${status ? 'on' : ''}`}>
          {status ? <>Status preview: <span className={`status ${status === 'Expired' ? 'expired' : status === 'Expiring Soon' ? 'soon' : 'active'}`}><i />{status}</span> · {days < 0 ? `${-days} day${days === -1 ? '' : 's'} past expiry` : days === 0 ? 'expires today' : `${days} day${days === 1 ? '' : 's'} remaining`}</> : 'Enter an expiry date to preview the batch status.'}
        </div>
        <div className="form-actions"><button type="button" className="cancel" onClick={onCancel}>Cancel</button><button type="submit" className="save">Save Record</button></div>
      </div>
    </form>
  </>;
}
