import { tr } from '../lib/i18n.jsx';
import { useEffect, useState } from 'react';
import api, { errMsg, useApi } from '../lib/api.js';
import { Field, Page, useToast } from '../components/ui.jsx';

export default function Settings() {
  const toast = useToast();
  const { data } = useApi('/settings', {}, toast.error);
  const { data: backups, reload } = useApi('/backup', {}, () => {});
  const [f, setF] = useState({ shopName: '', address: '', phone: '' });
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF({ shopName: data.shopName || '', address: data.address || '', phone: data.phone || '' }); }, [data]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    try { await api.put('/settings', f); toast.success(tr('Settings saved')); } catch (err) { toast.error(errMsg(err)); }
  };
  const backup = async () => {
    setBusy(true);
    try { const { data: r } = await api.post('/backup'); toast.success('Backup saved: ' + r.folder); reload(); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Page title="Settings">
      <form onSubmit={save} className="card max-w-xl space-y-3">
        <h2 className="font-bold text-ink">{tr('Shop details (shown on bills and PDF reports)')}</h2>
        <Field label="Shop name"><input className="input" value={f.shopName} onChange={set('shopName')} required /></Field>
        <Field label="Address"><input className="input" value={f.address} onChange={set('address')} /></Field>
        <Field label="Phone"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
        <button className="btn-primary">{tr('Save settings')}</button>
      </form>
      <div className="card max-w-xl">
        <h2 className="font-bold text-ink">{tr('Database backup')}</h2>
        <p className="mb-3 text-sm text-slate-500">A backup also runs automatically every night (see BACKUP_CRON). Files are saved on the server in the backups folder.</p>
        <button className="btn-primary" onClick={backup} disabled={busy}>{busy ? tr('Backing up…') : tr('Back up now')}</button>
        <ul className="mt-3 max-h-40 overflow-y-auto text-sm text-slate-600">{(backups || []).map((b) => <li key={b} className="py-0.5">{b}</li>)}</ul>
        {backups?.length === 0 && <p className="mt-3 text-sm text-slate-400">{tr('No backups yet.')}</p>}
      </div>
    </Page>
  );
}
