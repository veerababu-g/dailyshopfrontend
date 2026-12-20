import { tr } from '../lib/i18n.jsx';
import { useState } from 'react';
import api, { errMsg, useApi } from '../lib/api.js';
import { DataTable, Field, Modal, Page, useToast } from '../components/ui.jsx';
import { dateTime } from '../lib/format.js';

export default function Staff() {
  const toast = useToast();
  const { data: users, reload } = useApi('/users', {}, toast.error);
  const { data: activity, reload: reloadAct } = useApi('/users/activity', { limit: 200 }, toast.error);
  const [form, setForm] = useState(null); // {mode:'add'|'reset', ...}
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      if (form.mode === 'add') await api.post('/users', form); else await api.put('/users/' + form.id, { password: form.password });
      toast.success(form.mode === 'add' ? tr('Staff account created') : tr('Password changed')); setForm(null); reload(); reloadAct();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const toggle = async (u) => {
    try { await api.put('/users/' + u._id, { active: !u.active }); toast.success(u.active ? `${u.name} can no longer sign in` : `${u.name} can sign in again`); reload(); }
    catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <Page title="Staff management" actions={<button className="btn-primary" onClick={() => setForm({ mode: 'add', userId: '', name: '', password: '' })}>{tr('Add staff')}</button>}>
      <DataTable rows={users || []} columns={[
        { key: 'userId', label: 'User ID' }, { key: 'name', label: 'Name' }, { key: 'role', label: 'Role' },
        { key: 'active', label: 'Status', render: (u) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{u.active ? tr('Active') : tr('Disabled')}</span> },
        { key: 'a', label: '', sortable: false, render: (u) => (
          <span className="flex gap-1"><button className="btn-ghost !px-2 !py-1" onClick={() => setForm({ mode: 'reset', id: u._id, name: u.name, password: '' })}>{tr('Reset password')}</button>
            {u.role !== 'admin' && <button className="btn-ghost !px-2 !py-1" onClick={() => toggle(u)}>{u.active ? tr('Disable') : tr('Enable')}</button>}</span>) }]} />
      <div><h2 className="mb-2 font-bold text-ink">{tr('Staff activity')}</h2>
        <DataTable pageSize={10} rows={activity || []} columns={[
          { key: 'createdAt', label: 'When', render: (a) => dateTime(a.createdAt) }, { key: 'userName', label: 'User' }, { key: 'action', label: 'Action' }, { key: 'detail', label: 'Details' }]} /></div>
      {form && (
        <Modal title={form.mode === 'add' ? 'Add staff account' : `Reset password for ${form.name}`} onClose={() => setForm(null)}>
          <form onSubmit={submit} className="space-y-3">
            {form.mode === 'add' && <>
              <Field label="Staff user ID"><input className="input" value={form.userId} onChange={set('userId')} required /></Field>
              <Field label="Full name"><input className="input" value={form.name} onChange={set('name')} required /></Field></>}
            <Field label="Password (at least 6 characters)"><input type="text" minLength={6} className="input" value={form.password} onChange={set('password')} required /></Field>
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setForm(null)}>{tr('Cancel')}</button><button className="btn-primary" disabled={busy}>{tr('Save')}</button></div>
          </form>
        </Modal>)}
    </Page>
  );
}
