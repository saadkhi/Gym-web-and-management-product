import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Pencil, Trash2, RefreshCw, FileText } from 'lucide-react';
import { jsPDF } from 'jspdf';
import Papa from 'papaparse';
import toast from 'react-hot-toast';
import { fetchOperations, writeOperation, markBulkAttendance } from '../api/client';
import type { OperationKind, OperationRecord } from '../data/operationsCatalog';
import type { Expense, Member, Payment, Trainer } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

export type OperationsTab = 'plans' | 'day-pass' | 'staff' | 'device-logs' | 'device-attendance' | 'ledger';
const today = () => new Date().toISOString().slice(0, 10);
const money = (n: number) => 'Rs. ' + Number(n || 0).toLocaleString('en-PK');
const field = 'w-full rounded-xl border border-white/15 bg-[#111111] px-3 py-2.5 text-sm text-white';
const primary = 'rounded-xl bg-[#D6AC50] text-[#17120A] px-4 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-[#E8C875] disabled:opacity-50';
const secondary = 'rounded-xl border border-white/15 px-4 py-2.5 text-xs font-bold text-white/80 hover:bg-white/10';
type Field = { key: string; label: string; type?: 'number' | 'date' | 'time' | 'boolean' | 'text' | 'select'; options?: string[] };
const fields: Record<string, Field[]> = {
  plan: [
    { key: 'name', label: 'Plan name' }, { key: 'price', label: 'Price (Rs.)', type: 'number' },
    { key: 'months', label: 'Duration in months', type: 'number' }, { key: 'bonusMonths', label: 'Free months', type: 'number' },
    { key: 'familyMembers', label: 'Members per package', type: 'number' },
    { key: 'registrationFree', label: 'Registration free', type: 'boolean' },
    { key: 'active', label: 'Active', type: 'boolean' }, { key: 'features', label: 'Features' },
  ],
  'day-pass': [
    { key: 'name', label: 'Visitor name' }, { key: 'phone', label: 'Phone' },
    { key: 'passType', label: 'Pass type' }, { key: 'date', label: 'Date', type: 'date' },
    { key: 'validUntil', label: 'Valid until', type: 'date' }, { key: 'amount', label: 'Amount (Rs.)', type: 'number' },
    { key: 'method', label: 'Payment method', type: 'select', options: ['Cash', 'UPI', 'Card', 'Net Banking'] },
  ],
  staff: [
    { key: 'name', label: 'Staff name' }, { key: 'phone', label: 'Phone' }, { key: 'role', label: 'Role' },
    { key: 'monthlySalary', label: 'Monthly salary (Rs.)', type: 'number' },
    { key: 'commissionPercent', label: 'Sales commission (%)', type: 'number' },
    { key: 'shift', label: 'Shift', type: 'select', options: ['Morning', 'Evening', 'Full Day'] },
    { key: 'active', label: 'Active', type: 'boolean' },
  ],
  training: [{ key: 'name', label: 'Training product' }, { key: 'price', label: 'Default fee (Rs.)', type: 'number' }, { key: 'active', label: 'Active', type: 'boolean' }],
  'device-log': [
    { key: 'memberId', label: 'Member or staff ID' }, { key: 'name', label: 'Name' },
    { key: 'date', label: 'Date', type: 'date' }, { key: 'time', label: 'Time', type: 'time' },
    { key: 'type', label: 'Punch type', type: 'select', options: ['Check-in', 'Check-out'] },
    { key: 'late', label: 'Late arrival', type: 'boolean' },
    { key: 'fee', label: 'Fee status' }, { key: 'message', label: 'Message' }, { key: 'source', label: 'Source' },
  ],
};
function defaults(kind: string): Record<string, any> {
  return Object.fromEntries((fields[kind] || []).map(f => [f.key,
    f.type === 'boolean' ? f.key === 'active' : f.type === 'number' ? (['months', 'familyMembers'].includes(f.key) ? 1 : 0)
      : f.type === 'date' ? today() : f.type === 'select' ? f.options![0] : f.key === 'source' ? 'Manual import' : ''
  ]));
}
function exportCsv(name: string, rows: object[]) {
  const url = URL.createObjectURL(new Blob([Papa.unparse(rows)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name + '.csv'; a.click(); URL.revokeObjectURL(url);
}
function exportPdf(name: string, rows: Record<string, unknown>[]) {
  const doc = new jsPDF();
  doc.setFontSize(15); doc.text('Fit Tribe — ' + name, 14, 18);
  doc.setFontSize(9); let y = 28;
  for (const row of rows) {
    const lines: string[] = doc.splitTextToSize(Object.entries(row).map(([k, v]) => k + ': ' + String(v ?? '')).join('  |  '), 180);
    if (y + lines.length * 5 > 280) { doc.addPage(); y = 18; }
    doc.text(lines, 14, y); y += lines.length * 5 + 4;
  }
  doc.save(name.replace(/\s+/g, '-') + '.pdf');
}

export function GymOperations({ tab, members, trainers, payments, expenses, onPlansChanged, onAttendanceChanged, onOpenTrainers }: {
  tab: OperationsTab; members: Member[]; trainers: Trainer[]; payments: Payment[]; expenses: Expense[]; onPlansChanged: () => void; onAttendanceChanged: () => void; onOpenTrainers: () => void;
}) {
  const [records, setRecords] = useState<OperationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [section, setSection] = useState<'staff' | 'training' | 'payroll' | 'attendance'>('staff');
  const [editing, setEditing] = useState<{ kind: OperationKind; id?: number; data: Record<string, any> } | null>(null);
  const [removing, setRemoving] = useState<OperationRecord | null>(null);
  const [date, setDate] = useState(today());
  const [from, setFrom] = useState(today().slice(0, 8) + '01');
  const [to, setTo] = useState(today());
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [cycleDay, setCycleDay] = useState(1);
  const [weeklyOff, setWeeklyOff] = useState<number[]>([0]);
  const [lateFine, setLateFine] = useState(0);
  const [fineMode, setFineMode] = useState<'Per late day' | 'Per period'>('Per late day');
  const [sound, setSound] = useState(true);
  const [offDate, setOffDate] = useState('');
  const [offLabel, setOffLabel] = useState('');
  const [occasionalOffs, setOccasionalOffs] = useState<{ date: string; label: string }[]>([]);
  const [period, setPeriod] = useState(today().slice(0, 7));

  const reload = async () => {
    try {
      const data = await fetchOperations(); setRecords(data); setError('');
      const settings = data.find(r => r.kind === 'payroll-settings')?.data as any;
      if (settings) {
        setCycleDay(settings.cycleDay || 1); setWeeklyOff(settings.weeklyOff || []);
        setLateFine(settings.lateFine || 0); setFineMode(settings.fineMode || 'Per late day'); setOccasionalOffs(settings.occasionalOffs || []);
      }
    } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  };
  useEffect(() => { void reload(); }, []);
  useEffect(() => { setEditing(null); setSearch(''); }, [tab, section]);
  useEffect(() => {
    if (tab !== 'device-logs') return;
    const interval = window.setInterval(async () => {
      try {
        const next = await fetchOperations();
        const newest = Math.max(0, ...next.filter(r => r.kind === 'device-log').map(r => r.id));
        const previous = Math.max(0, ...records.filter(r => r.kind === 'device-log').map(r => r.id));
        if (newest > previous && previous > 0 && sound) {
          const ctx = new AudioContext(); const osc = ctx.createOscillator();
          osc.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.12); osc.onended = () => void ctx.close();
        }
        setRecords(next);
      } catch { /* Keep the last loaded logs */ }
    }, 15000);
    return () => window.clearInterval(interval);
  }, [tab, records, sound]);

  const save = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      const data = editing.kind === 'payroll' ? { ...editing.data, net: Math.max(0, Number(editing.data.presentDays) * Number(editing.data.dailyRate) - Number(editing.data.lateFine)) } : editing.data;
      await writeOperation(editing.id ? 'PUT' : 'POST', editing.kind, data, editing.id);
      setEditing(null); await reload(); onPlansChanged(); toast.success('Record saved');
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!removing) return;
    try { await writeOperation('DELETE', removing.kind, {}, removing.id); setRemoving(null); await reload(); onPlansChanged(); toast.success('Record removed'); }
    catch (e: any) { toast.error(e.message); }
  };
  const kind: OperationKind = tab === 'plans' ? 'plan' : tab === 'day-pass' ? 'day-pass'
    : tab === 'staff' ? (section === 'attendance' ? 'device-log' : section) : 'device-log';
  const title = tab === 'plans' ? 'Membership Plans' : tab === 'day-pass' ? 'Day Passes'
    : tab === 'staff' ? 'Staff & Training' : tab === 'ledger' ? 'Ledger'
      : tab === 'device-logs' ? 'Device Logs' : 'Device Attendance';
  const visible = records.filter(r => r.kind === kind)
    .filter(r => JSON.stringify(r.data).toLowerCase().includes(search.toLowerCase()))
    .filter(r => kind !== 'device-log' || (r.data as any).date === date)
    .filter(r => tab !== 'device-attendance' || (r.data as any).type === 'Check-in')
    .filter(r => tab !== 'staff' || section !== 'attendance' ||
      trainers.some(t => t.id === (r.data as any).memberId) ||
      records.some(s => s.kind === 'staff' && 'S' + s.id === (r.data as any).memberId));
  const ledger = useMemo(() => [
    ...payments.filter(p => p.verificationStatus === 'Verified').map(p => ({
      date: p.date.slice(0, 10), type: 'Payment', method: p.paymentMethod, reference: p.id,
      description: p.memberName, income: Number(p.amount), expense: 0,
    })),
    ...expenses.map(e => ({ date: e.date.slice(0, 10), type: 'Expense', method: '', reference: e.id,
      description: e.title, income: 0, expense: Number(e.amount) })),
    ...records.filter(r => r.kind === 'payroll' && (r.data as any).paidDate).map(r => {
      const d = r.data as any;
      return { date: d.paidDate, type: 'Payroll', method: d.method || 'Cash', reference: 'SAL' + r.id,
        description: d.name, income: 0, expense: Number(d.net) };
    }),
    ...records.filter(r => r.kind === 'day-pass').map(r => {
      const d = r.data as any;
      return { date: d.date, type: 'Day pass', method: d.method, reference: 'DP' + r.id,
        description: d.name, income: Number(d.amount), expense: 0 };
    }),
  ].sort((a, b) => b.date.localeCompare(a.date)), [payments, expenses, records]);
  const ledgerRange = ledger.filter(r => r.date >= from && r.date <= to);
  const income = ledgerRange.reduce((s, r) => s + r.income, 0);
  const out = ledgerRange.reduce((s, r) => s + r.expense, 0);
  const opening = ledger.filter(r => r.date < from).reduce((s, r) => s + r.income - r.expense, 0);
  const startEdit = (k: OperationKind, r?: OperationRecord) => setEditing({ kind: k, id: r?.id, data: r ? { ...r.data } : defaults(k) });
  const importLogs = async (file: File) => {
    const parsed = Papa.parse<Record<string, string>>(await file.text(), { header: true, skipEmptyLines: true });
    if (parsed.errors.length) { toast.error('CSV format could not be read'); return; }
    let count = 0;
    try {
      for (const row of parsed.data) {
        await writeOperation('POST', 'device-log', { ...row, late: /^(true|yes|1)$/i.test(row.late || ''), source: row.source || file.name }); count++;
      }
    } catch (e: any) { toast.error(`Imported ${count} rows. ${e.message}`); }
    await reload(); onPlansChanged(); if (count) toast.success(`Imported ${count} logs`);
  };
  const savePayrollSettings = async () => {
    const existing = records.find(r => r.kind === 'payroll-settings');
    try {
      await writeOperation(existing ? 'PUT' : 'POST', 'payroll-settings', { cycleDay, weeklyOff, lateFine, fineMode, occasionalOffs }, existing?.id);
      await reload(); toast.success('Payroll settings saved');
    } catch (e: any) { toast.error(e.message); }
  };
  const generatePayroll = async () => {
    const [year, month] = period.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 1, cycleDay)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(year, month, cycleDay)).toISOString().slice(0, 10);
    const days = Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
    const working = Array.from({ length: days }, (_, i) => new Date(Date.parse(start) + i * 86400000))
      .filter(d => !weeklyOff.includes(d.getUTCDay()) && !occasionalOffs.some(o => o.date === d.toISOString().slice(0, 10))).length;
    const staff = [
      ...trainers.map(t => ({ id: t.id, name: t.name, salary: Number(t.salary) })),
      ...records.filter(r => r.kind === 'staff' && (r.data as any).active).map(r => ({ id: 'S' + r.id, name: String((r.data as any).name), salary: Number((r.data as any).monthlySalary) })),
    ].filter(s => s.salary > 0);
    if (!staff.length || !working) { toast.error('Add salaried staff or trainers and working days first'); return; }
    setBusy(true);
    try {
      for (const person of staff) {
        if (records.some(r => r.kind === 'payroll' && (r.data as any).staffId === person.id && (r.data as any).periodStart === start)) continue;
        const presentDays = new Set(records.filter(r => r.kind === 'device-log' && (r.data as any).memberId === person.id &&
          (r.data as any).date >= start && (r.data as any).date < end && (r.data as any).type === 'Check-in').map(r => (r.data as any).date)).size;
        const dailyRate = Math.round(person.salary / working);
        const lateDays = new Set(records.filter(r => r.kind === 'device-log' && (r.data as any).memberId === person.id &&
          (r.data as any).date >= start && (r.data as any).date < end && (r.data as any).type === 'Check-in' && (r.data as any).late)
          .map(r => (r.data as any).date)).size;
        const fine = lateFine * (fineMode === 'Per late day' ? lateDays : Number(lateDays > 0));
        await writeOperation('POST', 'payroll', { staffId: person.id, name: person.name, periodStart: start, periodEnd: end,
          presentDays, dailyRate, lateFine: fine, net: Math.max(0, presentDays * dailyRate - fine) });
      }
      await reload(); toast.success('Payroll generated from recorded check-ins');
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  if (loading) return <p className="text-white/60">Loading gym records…</p>;
  return <div className="space-y-6 pb-12">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-black uppercase text-white">{title}</h1>
        <p className="text-xs text-white/50 mt-1">Fit Tribe management</p></div>
      <button className={secondary} onClick={() => void reload()}><RefreshCw className="inline w-4 h-4 mr-2" />Refresh</button>
    </div>
    {error && <p role="alert" className="text-rose-400">{error}</p>}
    {tab === 'staff' && <div className="flex flex-wrap gap-2">
      <button className={secondary} onClick={onOpenTrainers}>Manage trainers</button>
      {(['staff', 'training', 'attendance', 'payroll'] as const).map(s => <button key={s} className={section === s ? primary : secondary} onClick={() => setSection(s)}>{s === 'training' ? 'Training products' : s === 'attendance' ? 'Staff attendance' : s}</button>)}
    </div>}
    {tab === 'ledger' ? <>
      <div className="flex flex-wrap gap-3 items-end">
        <label className="text-xs text-white/60">From<input className={field} type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
        <label className="text-xs text-white/60">To<input className={field} type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
        <button className={secondary} onClick={() => exportCsv('Fit-Tribe-Ledger', ledgerRange)}><Download className="inline w-4 h-4 mr-2" />CSV</button>
        <button className={secondary} onClick={() => exportPdf('Ledger', ledgerRange)}><FileText className="inline w-4 h-4 mr-2" />PDF</button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Opening balance', opening], ['Money in', income], ['Money out', out], ['Closing balance', opening + income - out]].map(([label, n]) =>
          <div key={label} className="glass-card rounded-2xl p-4"><p className="text-xs text-white/50">{label}</p><p className="text-xl font-black text-[#D6AC50]">{money(Number(n))}</p></div>)}
      </div>
      <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-xs text-left">
        <thead className="bg-white/5"><tr>{['Date', 'Type', 'Method', 'Reference', 'Description', 'In', 'Out'].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>{ledgerRange.map((r, i) => <tr key={i} className="border-t border-white/10">{[r.date,r.type,r.method,r.reference,r.description,money(r.income),money(r.expense)].map((v,j) => <td key={j} className="p-3">{v}</td>)}</tr>)}</tbody>
      </table>{!ledgerRange.length && <p className="p-5 text-white/50">No ledger entries for this period.</p>}</div>
    </> : tab === 'staff' && section === 'payroll' ? <>
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <h2 className="font-bold text-lg">Payroll settings</h2>
        <label className="block text-xs text-white/60">Cycle starts on day (1–28)<input type="number" min={1} max={28} className={field} value={cycleDay} onChange={e => setCycleDay(Math.max(1, Math.min(28, Number(e.target.value))))} /></label>
        <p className="text-xs text-white/60">Weekly days off</p>
        <div className="flex flex-wrap gap-2">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i) => <button key={d} className={weeklyOff.includes(i) ? primary : secondary} onClick={() => setWeeklyOff(p => p.includes(i) ? p.filter(x => x !== i) : [...p,i])}>{d}</button>)}</div>
        <label className="block text-xs text-white/60">Late fine reference (Rs.)<input className={field} type="number" min={0} value={lateFine} onChange={e => setLateFine(Number(e.target.value))} /></label>
        <label className="block text-xs text-white/60">Fine mode<select className={field} value={fineMode} onChange={e => setFineMode(e.target.value as typeof fineMode)}>
          <option>Per late day</option><option>Per period</option></select></label>
        <div className="flex flex-wrap gap-2"><input className={field + ' max-w-44'} type="date" value={offDate} onChange={e => setOffDate(e.target.value)} />
          <input className={field + ' max-w-48'} placeholder="Day off label" value={offLabel} onChange={e => setOffLabel(e.target.value)} />
          <button className={secondary} onClick={() => { if (offDate) { setOccasionalOffs(p => [...p.filter(o => o.date !== offDate), {date: offDate, label: offLabel}]); setOffDate(''); setOffLabel(''); } }}>Add day off</button></div>
        {occasionalOffs.map(o => <p key={o.date} className="text-xs text-white/70">{o.date} · {o.label} <button className="underline" onClick={() => setOccasionalOffs(p => p.filter(x => x.date !== o.date))}>Remove</button></p>)}
        <button className={primary} onClick={() => void savePayrollSettings()}>Save settings</button>
      </div>
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <h2 className="font-bold">Generate payroll</h2>
        <p className="text-xs text-white/60">Uses distinct check-in dates and salary divided by working days. Review deductions before recording payment.</p>
        <div className="flex flex-wrap gap-2"><input className={field + ' max-w-48'} type="month" value={period} onChange={e => setPeriod(e.target.value)} />
          <button disabled={busy || !period} className={primary} onClick={() => void generatePayroll()}>Generate</button></div>
        {records.filter(r => r.kind === 'payroll').map(r => {
          const d = r.data as any;
          return <div key={r.id} className="flex flex-wrap items-center justify-between border-t border-white/10 py-3 text-sm">
            <span>{d.name} · {d.periodStart} · {d.presentDays} days · {money(d.net)}</span>
            <div className="flex gap-2">
              <button className={secondary} onClick={() => setEditing({ kind: 'payroll', id: r.id, data: { ...d } })}>Edit deduction</button>
              {d.paidDate ? <span className="text-emerald-400 text-xs">Paid {d.paidDate}</span> :
                <button className={primary} onClick={async () => {
                  try { await writeOperation('PUT', 'payroll', { ...d, paidDate: today(), method: 'Cash' }, r.id); await reload(); onPlansChanged(); toast.success('Payroll marked paid'); }
                  catch (e: any) { toast.error(e.message); }
                }}>Mark paid</button>}
            </div>
          </div>;
        })}
      </div>
    </> : <>
      <div className="flex flex-wrap gap-3 items-center">
        <input className={field + ' max-w-sm'} placeholder="Search records" value={search} onChange={e => setSearch(e.target.value)} />
        {kind === 'device-log' && <input className={field + ' max-w-44'} type="date" value={date} onChange={e => setDate(e.target.value)} />}
        {tab === 'device-attendance' && <button className={primary} disabled={busy || !visible.length} onClick={async () => {
          setBusy(true);
          try {
            const ids = visible.map(r => String((r.data as any).memberId)).filter(id => members.some(m => m.id === id));
            const result = await markBulkAttendance(ids, date);
            onAttendanceChanged(); toast.success(`Applied ${result.inserted.length} check-ins; skipped ${result.skipped.length}`);
          } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
        }}>Apply member check-ins</button>}
        {tab !== 'device-attendance' && <button className={primary} onClick={() => startEdit(kind)}><Plus className="inline w-4 h-4 mr-1" />Add {kind.replace('-', ' ')}</button>}
        {kind === 'device-log' && tab === 'device-logs' && <>
          <label className={secondary}>Import CSV<input className="hidden" type="file" accept=".csv,text/csv" onChange={e => { const f = e.target.files?.[0]; if (f) void importLogs(f); e.target.value = ''; }} /></label>
          <button className={secondary} onClick={() => exportCsv('Device-Logs', visible.map(r => r.data))}>Export CSV</button>
          <button className={secondary} onClick={() => {
            setSound(v => !v);
            if (!sound) { const ctx = new AudioContext(); const osc = ctx.createOscillator(); osc.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.12); osc.onended = () => void ctx.close(); }
          }}>Sound {sound ? 'ON' : 'OFF'}</button>
          <span className="text-xs text-white/50">CSV columns match the form field names.</span>
        </>}
      </div>
      <div className="glass-card rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left"><thead className="bg-white/5"><tr>
          {kind === 'staff' && <th className="p-3">Staff ID</th>}
          {(fields[kind] || []).map(f => <th key={f.key} className="p-3 whitespace-nowrap">{f.label}</th>)}<th className="p-3">Actions</th>
        </tr></thead><tbody>{visible.map(r => <tr key={r.id} className="border-t border-white/10">
          {kind === 'staff' && <td className="p-3">{'S' + r.id}</td>}
          {(fields[kind] || []).map(f => <td key={f.key} className="p-3 text-white/75">{f.type === 'boolean' ? ((r.data as any)[f.key] ? 'Yes' : 'No') : String((r.data as any)[f.key] ?? '')}</td>)}
          <td className="p-3 whitespace-nowrap"><button aria-label="Edit record" onClick={() => startEdit(kind, r)} className="p-2 text-[#D6AC50]"><Pencil size={15} /></button>
            <button aria-label="Delete record" onClick={() => setRemoving(r)} className="p-2 text-rose-400"><Trash2 size={15} /></button></td>
        </tr>)}</tbody></table>
        {!visible.length && <p className="p-5 text-white/50">No records found.</p>}
      </div>
      {kind === 'device-log' && <p className="text-xs text-white/50">Device logs can be entered manually or imported by CSV. Use FT member IDs, trainer IDs, or the displayed staff IDs. Apply member check-ins from Device Attendance.</p>}
    </>}
    {editing && <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <form className="bg-[#111111] border border-white/15 rounded-3xl p-6 w-full max-w-xl max-h-[90vh] overflow-y-auto space-y-4" onSubmit={e => { e.preventDefault(); void save(); }}>
        <h2 className="text-xl font-black">{editing.id ? 'Edit' : 'Add'} {editing.kind.replace('-', ' ')}</h2>
        {editing.kind === 'payroll' ? <div className="space-y-3">
          <p>{String(editing.data.name)} · {String(editing.data.periodStart)}</p>
          <label className="text-xs">Present days<input type="number" min={0} className={field} value={editing.data.presentDays} onChange={e => setEditing({ ...editing, data: { ...editing.data, presentDays: Number(e.target.value) } })} /></label>
          <label className="text-xs">Total deductions (Rs.)<input type="number" min={0} className={field} value={editing.data.lateFine} onChange={e => setEditing({ ...editing, data: { ...editing.data, lateFine: Number(e.target.value) } })} /></label>
          <button type="button" className={secondary} onClick={() => setEditing({ ...editing, data: { ...editing.data, net: Math.max(0, editing.data.presentDays * editing.data.dailyRate - editing.data.lateFine) } })}>Recalculate net</button>
          <p>Net: {money(editing.data.net)}</p>
        </div> : <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(fields[editing.kind] || []).map(f => <label key={f.key} className="text-xs text-white/70 space-y-1">
            <span>{f.label}</span>
            {f.type === 'select' ? <select className={field} value={editing.data[f.key]} onChange={e => setEditing({ ...editing, data: { ...editing.data, [f.key]: e.target.value } })}>
              {f.options?.map(o => <option key={o}>{o}</option>)}</select>
            : f.type === 'boolean' ? <input type="checkbox" checked={!!editing.data[f.key]} onChange={e => setEditing({ ...editing, data: { ...editing.data, [f.key]: e.target.checked } })} />
            : <input className={field} type={f.type || 'text'} min={f.type === 'number' ? 0 : undefined} required={['name','date','validUntil','passType','memberId','source','role'].includes(f.key)}
              value={editing.data[f.key] ?? ''} onChange={e => setEditing({ ...editing, data: { ...editing.data, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value } })} />}
          </label>)}
        </div>}
        <div className="flex justify-end gap-2"><button type="button" className={secondary} onClick={() => setEditing(null)}>Cancel</button>
          <button disabled={busy} className={primary}>Save</button></div>
      </form>
    </div>}
    {removing && <ConfirmDialog open title="Remove record?" message="This record will be permanently removed." onConfirm={() => void remove()} onCancel={() => setRemoving(null)} />}
  </div>;
}
