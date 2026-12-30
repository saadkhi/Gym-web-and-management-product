import React, { useState, useMemo } from 'react';
import {
  CreditCard, PlusCircle, Search, Trash2, Printer, IndianRupee,
  CheckCircle2, X, FileText, Calendar, Check, ExternalLink,
  ShieldCheck, Clock, Eye, Send, AlertCircle, Image as ImageIcon, Upload,
  History, TrendingUp, User, ChevronDown, ChevronUp, Filter,
} from 'lucide-react';
import type { OperationRecord } from '../data/operationsCatalog';
import { Payment, Member, PaymentMethod } from '../types';
import { verifyPayment } from '../api/client';
import toast from 'react-hot-toast';
import logoImg from '../assets/images/logo.jpg';
import { ConfirmDialog } from './ConfirmDialog';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface PaymentsModuleProps {
  payments: Payment[];
  members: Member[];
  operations: OperationRecord[];
  onRecordPayment: (paymentData: {
    memberId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    notes?: string;
    transactionId?: string;
    billUrl?: string;
    verificationStatus?: string;
    receivedBy?: string;
  }) => Promise<void>;
  onDeletePayment: (id: string) => Promise<void>;
  onRefreshData?: () => Promise<void>;
  preselectedMemberId?: string;
}

// ── Transaction History helpers ────────────────────────────────────────────────
interface ClientHistory {
  member: Member;
  payments: Payment[];
  totalPaid: number;
  totalPending: number;
  lastPaymentDate: string | null;
}

export const PaymentsModule: React.FC<PaymentsModuleProps> = ({
  payments,
  members,
  operations,
  onRecordPayment,
  onDeletePayment,
  onRefreshData,
  preselectedMemberId,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'records' | 'verification' | 'history'>('records');
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(!!preselectedMemberId);
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);
  const [previewBillUrl, setPreviewBillUrl] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Payment | null>(null);
  const [isVerifyingId, setIsVerifyingId] = useState<string | null>(null);

  // History-tab state
  const [histSearch, setHistSearch] = useState('');
  const [histDateFrom, setHistDateFrom] = useState('');
  const [histDateTo, setHistDateTo] = useState('');
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [histMemberFilter, setHistMemberFilter] = useState('');

  // Focus traps
  const addModalRef     = useFocusTrap<HTMLDivElement>(showAddModal);
  const receiptModalRef = useFocusTrap<HTMLDivElement>(!!selectedReceipt);

  // Form states
  const [formMemberId, setFormMemberId] = useState(preselectedMemberId || '');
  const [formAmount, setFormAmount] = useState<number>(0);
  const [formMethod, setFormMethod] = useState<PaymentMethod>('UPI');
  const [formTransactionId, setFormTransactionId] = useState('');
  const [formBillUrl, setFormBillUrl] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formReceivedBy, setFormReceivedBy] = useState('');

  const handleAdminImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file (PNG, JPG, WEBP)'); return; }
    if (file.size > 8 * 1024 * 1024) { toast.error('Image size should be under 8MB'); return; }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) { setFormBillUrl(event.target.result as string); toast.success('Bill image uploaded!'); }
    };
    reader.readAsDataURL(file);
  };

  const pendingPayments = payments.filter((p) => p.verificationStatus === 'Pending Verification');

  const handleMemberSelectChange = (id: string) => {
    setFormMemberId(id);
    const m = members.find((mem) => mem.id === id);
    setFormAmount(m && m.remainingBalance > 0 ? m.remainingBalance : 0);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMemberId) { toast.error('Please select a member'); return; }
    if (!formAmount || formAmount <= 0) { toast.error('Please enter a valid payment amount'); return; }
    try {
      await onRecordPayment({
        memberId: formMemberId, amount: Number(formAmount),
        paymentMethod: formMethod,
        transactionId: formTransactionId || `TXN-${Date.now().toString().slice(-6)}`,
        billUrl: formBillUrl, verificationStatus: 'Verified', notes: formNotes, receivedBy: formReceivedBy,
      });
      toast.success('Payment recorded & portal balance updated!');
      closeModal();
      if (onRefreshData) await onRefreshData();
    } catch (err: any) { toast.error(err.message || 'Error recording payment'); }
  };

  const handleVerifyBill = async (p: Payment) => {
    setIsVerifyingId(p.id);
    try {
      const res = await verifyPayment(p.id);
      toast.success(`Transaction ${p.id} verified! Portal balance updated.`);
      if (res.whatsappUrl) { window.open(res.whatsappUrl, '_blank'); }
      if (onRefreshData) await onRefreshData();
    } catch (err: any) { toast.error(err.message || 'Error verifying transaction'); }
    finally { setIsVerifyingId(null); }
  };

  const closeModal = () => {
    setShowAddModal(false);
    setFormMemberId(''); setFormAmount(0); setFormTransactionId(''); setFormBillUrl(''); setFormNotes('');
  };

  const filteredPayments = payments.filter((p) => {
    const q = search.toLowerCase();
    const matches = p.memberName.toLowerCase().includes(q) || p.memberId.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) || p.paymentMethod.toLowerCase().includes(q) ||
      (p.transactionId && p.transactionId.toLowerCase().includes(q));
    if (activeSubTab === 'verification') return matches && p.verificationStatus === 'Pending Verification';
    return matches;
  });

  // ── Build per-client history ───────────────────────────────────────────────
  const clientHistories = useMemo<ClientHistory[]>(() => {
    // Filter payments by date range first
    const inRange = payments.filter((p) => {
      const d = (typeof p.date === 'string' ? p.date : '').substring(0, 10);
      if (histDateFrom && d < histDateFrom) return false;
      if (histDateTo   && d > histDateTo)   return false;
      return true;
    });

    // Group by member
    const byMember = new Map<string, Payment[]>();
    for (const p of inRange) {
      const list = byMember.get(p.memberId) || [];
      list.push(p);
      byMember.set(p.memberId, list);
    }

    // Build result — include members who have at least one payment in range
    const result: ClientHistory[] = [];
    for (const member of members) {
      const memberPayments = (byMember.get(member.id) || []).sort((a, b) =>
        String(b.date).localeCompare(String(a.date))
      );
      // Filter by member search
      const q = histSearch.toLowerCase();
      const matchesSearch = !q ||
        member.name.toLowerCase().includes(q) ||
        member.id.toLowerCase().includes(q) ||
        member.phone.includes(q);
      const matchesMemberFilter = !histMemberFilter || member.id === histMemberFilter;
      if (!matchesSearch || !matchesMemberFilter) continue;
      // Always include if member filter selected, even zero payments
      if (histMemberFilter && memberPayments.length === 0) {
        result.push({ member, payments: [], totalPaid: 0, totalPending: 0, lastPaymentDate: null });
        continue;
      }
      if (memberPayments.length === 0) continue; // skip members with no payments

      const totalPaid = memberPayments
        .filter(p => p.verificationStatus === 'Verified')
        .reduce((s, p) => s + Number(p.amount), 0);
      const totalPending = memberPayments
        .filter(p => p.verificationStatus === 'Pending Verification')
        .reduce((s, p) => s + Number(p.amount), 0);
      const lastPaymentDate = memberPayments[0]?.date?.substring(0, 10) ?? null;

      result.push({ member, payments: memberPayments, totalPaid, totalPending, lastPaymentDate });
    }

    return result.sort((a, b) => (b.lastPaymentDate ?? '').localeCompare(a.lastPaymentDate ?? ''));
  }, [payments, members, histSearch, histDateFrom, histDateTo, histMemberFilter]);

  const historyTotals = useMemo(() => ({
    totalPaid:    clientHistories.reduce((s, c) => s + c.totalPaid, 0),
    totalPending: clientHistories.reduce((s, c) => s + c.totalPending, 0),
    totalClients: clientHistories.length,
    totalTxns:    clientHistories.reduce((s, c) => s + c.payments.length, 0),
  }), [clientHistories]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            Payments & Transaction History
          </h1>
          <p className="text-xs text-white/50">Verify receipts, record payments & view full client payment history</p>
        </div>
        <button onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] font-extrabold text-xs shadow-lg shadow-[#D6AC50]/20 flex items-center gap-2 transition-all">
          <PlusCircle className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          + Record Payment
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 glass-card border border-white/10 rounded-2xl p-2.5">
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {/* Records tab */}
          <button onClick={() => setActiveSubTab('records')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeSubTab === 'records'
                ? 'bg-[#D6AC50] text-[#17120A] shadow-md shadow-[#D6AC50]/20'
                : 'bg-white/5 text-white/60 hover:text-white border border-white/10'
            }`}>
            <FileText className="w-4 h-4" aria-hidden="true" />
            All Records ({payments.length})
          </button>

          {/* History tab */}
          <button onClick={() => setActiveSubTab('history')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeSubTab === 'history'
                ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20'
                : 'bg-white/5 text-white/60 hover:text-white border border-white/10'
            }`}>
            <History className="w-4 h-4" aria-hidden="true" />
            Transaction History
          </button>

          {/* Verification tab */}
          <button onClick={() => setActiveSubTab('verification')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeSubTab === 'verification'
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                : 'bg-white/5 text-white/60 hover:text-white border border-white/10'
            }`}>
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            Pending Verification
            {pendingPayments.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black animate-pulse">
                {pendingPayments.length}
              </span>
            )}
          </button>
        </div>

        {/* Search (records / verification tabs) */}
        {activeSubTab !== 'history' && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Receipt, Member ID, UTR…"
              className="w-full pl-10 pr-4 py-1.5 text-xs bg-white/5 text-white placeholder-white/30 rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50]" />
          </div>
        )}
      </div>

      {/* ── TRANSACTION HISTORY TAB ──────────────────────────────────────────── */}
      {activeSubTab === 'history' && (
        <div className="space-y-5">
          {/* Filters row */}
          <div className="glass-card border border-white/10 rounded-2xl p-4 flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[180px]">
              <label htmlFor="hist-search" className="block text-[10px] font-bold text-white/50 uppercase mb-1">Search Member</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input id="hist-search" type="text" value={histSearch}
                  onChange={(e) => setHistSearch(e.target.value)}
                  placeholder="Name, ID or phone…"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white/5 text-white placeholder-white/30 rounded-xl border border-white/10 focus:outline-none focus:border-purple-500" />
              </div>
            </div>

            <div className="flex-1 min-w-[150px]">
              <label htmlFor="hist-member" className="block text-[10px] font-bold text-white/50 uppercase mb-1">Filter by Member</label>
              <select id="hist-member" value={histMemberFilter}
                onChange={(e) => setHistMemberFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#0D0D0D] text-white rounded-xl border border-white/10 focus:outline-none focus:border-purple-500">
                <option value="">All Members</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.id})</option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-[130px]">
              <label htmlFor="hist-from" className="block text-[10px] font-bold text-white/50 uppercase mb-1">From Date</label>
              <input id="hist-from" type="date" value={histDateFrom}
                onChange={(e) => setHistDateFrom(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-purple-500" />
            </div>

            <div className="flex-1 min-w-[130px]">
              <label htmlFor="hist-to" className="block text-[10px] font-bold text-white/50 uppercase mb-1">To Date</label>
              <input id="hist-to" type="date" value={histDateTo}
                onChange={(e) => setHistDateTo(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-purple-500" />
            </div>

            {(histSearch || histDateFrom || histDateTo || histMemberFilter) && (
              <button onClick={() => { setHistSearch(''); setHistDateFrom(''); setHistDateTo(''); setHistMemberFilter(''); }}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white text-xs font-bold border border-white/10 transition-all whitespace-nowrap">
                Clear Filters
              </button>
            )}
          </div>

          {/* Summary KPI bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Clients with Payments', value: historyTotals.totalClients, color: 'text-white' },
              { label: 'Total Transactions',    value: historyTotals.totalTxns,    color: 'text-cyan-400' },
              { label: 'Total Collected',       value: `Rs. ${historyTotals.totalPaid.toLocaleString('en-PK')}`, color: 'text-emerald-400' },
              { label: 'Pending Verification',  value: `Rs. ${historyTotals.totalPending.toLocaleString('en-PK')}`, color: 'text-amber-400' },
            ].map((kpi) => (
              <div key={kpi.label} className="glass-card border border-white/10 rounded-2xl p-4 text-center">
                <p className={`text-xl sm:text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
                <p className="text-[10px] text-white/40 font-bold uppercase tracking-wider mt-1">{kpi.label}</p>
              </div>
            ))}
          </div>

          {/* Per-client expandable rows */}
          {clientHistories.length === 0 ? (
            <div className="glass-card border border-white/10 rounded-2xl p-12 text-center space-y-3">
              <History className="w-10 h-10 text-purple-400 mx-auto" aria-hidden="true" />
              <h3 className="text-sm font-bold text-white">No payment history found</h3>
              <p className="text-xs text-white/40">Try adjusting your date range or search filters.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {clientHistories.map(({ member, payments: mp, totalPaid, totalPending, lastPaymentDate }) => {
                const isExpanded = expandedMemberId === member.id;
                return (
                  <div key={member.id} className={`glass-card border rounded-2xl overflow-hidden transition-all ${
                    isExpanded ? 'border-purple-500/40' : 'border-white/10 hover:border-white/20'
                  }`}>
                    {/* Member header row — click to expand */}
                    <button
                      onClick={() => setExpandedMemberId(isExpanded ? null : member.id)}
                      className="w-full flex items-center justify-between px-5 py-4 text-left"
                      aria-expanded={isExpanded}
                    >
                      <div className="flex items-center gap-3">
                        <img src={member.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=1a1a1a&color=D6AC50&size=100`}
                          alt={member.name} className="w-10 h-10 rounded-full object-cover ring-1 ring-white/20 shrink-0" />
                        <div className="text-left">
                          <p className="text-sm font-black text-white">{member.name}</p>
                          <p className="text-[10px] font-mono text-white/40">{member.id} · {member.phone}</p>
                        </div>
                        <span className={`hidden sm:inline text-[10px] font-black px-2 py-0.5 rounded-full border uppercase tracking-widest ${
                          member.status === 'Active'   ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                          member.status === 'Expiring' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                                                         'bg-rose-500/20 text-rose-400 border-rose-500/30'
                        }`}>{member.status}</span>
                      </div>

                      <div className="flex items-center gap-4 sm:gap-8">
                        <div className="text-right hidden sm:block">
                          <p className="text-[10px] text-white/40 uppercase font-semibold">Transactions</p>
                          <p className="text-sm font-black text-white">{mp.length}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-white/40 uppercase font-semibold">Total Paid</p>
                          <p className="text-sm font-black text-emerald-400">Rs. {totalPaid.toLocaleString('en-PK')}</p>
                        </div>
                        {totalPending > 0 && (
                          <div className="text-right hidden sm:block">
                            <p className="text-[10px] text-white/40 uppercase font-semibold">Pending</p>
                            <p className="text-sm font-black text-amber-400">Rs. {totalPending.toLocaleString('en-PK')}</p>
                          </div>
                        )}
                        <div className="text-right hidden sm:block">
                          <p className="text-[10px] text-white/40 uppercase font-semibold">Outstanding</p>
                          <p className="text-sm font-black text-rose-400">Rs. {member.remainingBalance.toLocaleString('en-PK')}</p>
                        </div>
                        {isExpanded
                          ? <ChevronUp className="w-4 h-4 text-purple-400 shrink-0" aria-hidden="true" />
                          : <ChevronDown className="w-4 h-4 text-white/40 shrink-0" aria-hidden="true" />}
                      </div>
                    </button>

                    {/* Expanded: full payment timeline */}
                    {isExpanded && (
                      <div className="border-t border-white/10 px-5 pb-4">
                        {/* Member summary card */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-white/10">
                          {[
                            { label: 'Plan',          value: `${member.planType}`,    color: 'text-white' },
                            { label: 'Plan Cost',     value: `Rs. ${member.planCost.toLocaleString('en-PK')}`, color: 'text-white' },
                            { label: 'Total Paid',    value: `Rs. ${member.amountPaid.toLocaleString('en-PK')}`, color: 'text-emerald-400' },
                            { label: 'Balance Due',   value: `Rs. ${member.remainingBalance.toLocaleString('en-PK')}`, color: member.remainingBalance > 0 ? 'text-rose-400' : 'text-emerald-400' },
                          ].map((s) => (
                            <div key={s.label} className="bg-white/5 rounded-xl p-3">
                              <p className="text-[10px] text-white/40 uppercase font-semibold">{s.label}</p>
                              <p className={`text-sm font-black ${s.color} mt-0.5`}>{s.value}</p>
                            </div>
                          ))}
                        </div>

                        {/* Payment timeline */}
                        {mp.length === 0 ? (
                          <p className="text-xs text-white/40 py-4 text-center">No payments in selected date range.</p>
                        ) : (
                          <div className="mt-4 space-y-2">
                            <p className="text-[10px] font-extrabold text-white/40 uppercase tracking-widest mb-3">
                              Payment Timeline — {mp.length} transaction{mp.length !== 1 ? 's' : ''}
                            </p>
                            {mp.map((p, i) => (
                              <div key={p.id} className="flex items-start gap-3 group">
                                {/* Timeline line */}
                                <div className="flex flex-col items-center shrink-0 mt-1">
                                  <div className={`w-2.5 h-2.5 rounded-full border-2 ${
                                    p.verificationStatus === 'Verified'
                                      ? 'bg-emerald-400 border-emerald-400'
                                      : 'bg-amber-400 border-amber-400'
                                  }`} />
                                  {i < mp.length - 1 && <div className="w-px h-full min-h-[28px] bg-white/10 mt-1" />}
                                </div>

                                {/* Payment row */}
                                <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 pr-2">
                                  <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-xs font-bold text-white">{p.id}</span>
                                      <span className="text-[10px] font-mono text-white/40">{p.date?.substring(0, 16)}</span>
                                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border uppercase ${
                                        p.verificationStatus === 'Verified'
                                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                          : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                                      }`}>
                                        {p.verificationStatus === 'Verified' ? 'Verified' : 'Pending'}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-white/50 mt-0.5">
                                      {p.paymentMethod}
                                      {p.transactionId && <span className="font-mono text-cyan-400 ml-2">{p.transactionId}</span>}
                                      {p.notes && <span className="ml-2 italic text-white/30">{p.notes}</span>}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-sm font-black text-emerald-400 font-mono">
                                      + Rs. {Number(p.amount).toLocaleString('en-PK')}
                                    </span>
                                    <button onClick={() => setSelectedReceipt(p)}
                                      className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-400 transition-colors opacity-0 group-hover:opacity-100"
                                      title="View receipt" aria-label="View receipt">
                                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── ALL RECORDS TAB ────────────────────────────────────────────────────── */}
      {activeSubTab === 'records' && (
        <div className="glass-card border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs mobile-card-table">
              <thead className="bg-white/5 text-white/50 font-semibold border-b border-white/10 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Receipt ID</th>
                  <th className="py-3.5 px-4">Member</th>
                  <th className="py-3.5 px-4">Method & UTR</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 font-medium">
                {filteredPayments.length > 0 ? filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-white/90">{p.id}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-white">{p.memberName}</p>
                      <p className="text-[10px] font-mono text-white/40">{p.memberId}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-white/5 text-white/80 border border-white/10 font-mono text-[10px] font-semibold block w-fit">
                        {p.paymentMethod}
                      </span>
                      {p.transactionId && <p className="text-[10px] font-mono text-cyan-400 truncate max-w-[120px] mt-0.5">{p.transactionId}</p>}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-white/40 text-[11px]">{p.date}</td>
                    <td className="py-3 px-3 sm:px-4 font-mono font-black text-emerald-400 text-sm" data-label="Amount">
                      Rs. {p.amount.toLocaleString('en-PK')}
                    </td>
                    <td className="py-3.5 px-4">
                      {p.verificationStatus === 'Pending Verification' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          <Clock className="w-3 h-3" aria-hidden="true" />Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />Verified
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {p.verificationStatus === 'Pending Verification' && (
                          <button onClick={() => handleVerifyBill(p)}
                            className="px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-[10px] font-black flex items-center gap-1 transition-all">
                            <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />Verify
                          </button>
                        )}
                        <button onClick={() => setSelectedReceipt(p)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-400 border border-white/10 text-[11px] font-semibold flex items-center gap-1 transition-all">
                          <Printer className="w-3 h-3" aria-hidden="true" />Receipt
                        </button>
                        <button onClick={() => setConfirmTarget(p)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-rose-400 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={7} className="py-8 text-center text-white/40">No payment records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── VERIFICATION TAB ─────────────────────────────────────────────────── */}
      {activeSubTab === 'verification' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Pending Bills Awaiting Approval
            </h2>
          </div>
          {filteredPayments.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPayments.map((p) => {
                const member = members.find((m) => m.id === p.memberId);
                return (
                  <div key={p.id} className="glass-card border border-amber-500/30 rounded-2xl p-5 space-y-4 shadow-xl hover:border-amber-500/60 transition-all">
                    <div className="flex items-start justify-between border-b border-white/10 pb-3">
                      <div>
                        <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" aria-hidden="true" />AWAITING VERIFICATION
                        </span>
                        <h3 className="text-sm font-bold text-white mt-1.5">{p.memberName}</h3>
                        <p className="text-[11px] font-mono text-white/50">{p.memberId}</p>
                      </div>
                      <div className="text-right font-mono">
                        <span className="text-lg font-black text-amber-400">Rs. {p.amount.toLocaleString('en-PK')}</span>
                        <p className="text-[10px] text-white/40">{p.date}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs bg-white/5 p-3 rounded-xl border border-white/10">
                      <div>
                        <p className="text-[10px] text-white/40 uppercase font-semibold">Method</p>
                        <p className="font-mono text-white font-bold">{p.paymentMethod}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-white/40 uppercase font-semibold">UTR / Ref ID</p>
                        <p className="font-mono text-cyan-400 font-bold truncate">{p.transactionId || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-white/40 uppercase font-semibold">Current Due</p>
                        <p className="font-mono text-rose-400 font-bold">Rs. {member ? member.remainingBalance.toLocaleString('en-PK') : 0}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-white/40 uppercase font-semibold">After Approval</p>
                        <p className="font-mono text-emerald-400 font-bold">Rs. {member ? Math.max(0, member.remainingBalance - p.amount).toLocaleString('en-PK') : 0}</p>
                      </div>
                    </div>
                    {p.billUrl ? (
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-white/50 uppercase flex items-center gap-1">
                          <ImageIcon className="w-3 h-3 text-emerald-400" aria-hidden="true" />Bill Receipt Proof
                        </p>
                        <div onClick={() => setPreviewBillUrl(p.billUrl || null)}
                          className="relative h-28 w-full bg-black/60 rounded-xl overflow-hidden border border-white/10 cursor-pointer group hover:border-emerald-500 transition-all">
                          <img src={p.billUrl} alt="Transaction Bill Proof" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity">
                            <Eye className="w-4 h-4 mr-1" aria-hidden="true" />Click to Zoom
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-white/40 italic bg-white/5 p-2 rounded border border-white/10">
                        No image proof. Verify UTR "{p.transactionId}" in bank statement.
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-2">
                      <button onClick={() => setSelectedReceipt(p)}
                        className="px-3 py-1.5 rounded-xl bg-white/5 text-white/80 border border-white/10 text-xs font-semibold flex items-center gap-1 hover:bg-white/10">
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />Receipt
                      </button>
                      <button disabled={isVerifyingId === p.id} onClick={() => handleVerifyBill(p)}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 transition-all disabled:opacity-50">
                        <CheckCircle2 className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                        {isVerifyingId === p.id ? 'Updating…' : 'Approve & Update Portal'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass-card border border-white/10 rounded-2xl p-12 text-center text-white/40 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" aria-hidden="true" />
              <h3 className="text-base font-bold text-white">No Pending Bills</h3>
              <p className="text-xs">All submitted payments have been verified.</p>
            </div>
          )}
        </div>
      )}

      {/* ── RECORD PAYMENT MODAL ────────────────────────────────────────────── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title">
          <div ref={addModalRef} className="bg-[#0D0D0D] border border-white/15 rounded-3xl w-full max-w-md p-6 space-y-5 shadow-2xl relative">
            <button onClick={closeModal} aria-label="Close modal" className="absolute top-5 right-5 text-white/50 hover:text-white">
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <div>
              <h2 id="payment-modal-title" className="text-lg font-black text-white">Record Payment & Attach Bill</h2>
              <p className="text-xs text-white/50">Record fee payment and update member portal balance immediately.</p>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="pay-member-id" className="block text-xs font-semibold text-white/80 mb-1">Select Member *</label>
                <select id="pay-member-id" required value={formMemberId} onChange={(e) => handleMemberSelectChange(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-[#0D0D0D] text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50]">
                  <option value="">-- Choose Member --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.id}) — Due: Rs. {m.remainingBalance.toLocaleString('en-PK')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pay-amount" className="block text-xs font-semibold text-white/80 mb-1">Amount (Rs.) *</label>
                <input id="pay-amount" type="number" required min={1} value={formAmount || ''} onChange={(e) => setFormAmount(Number(e.target.value))}
                  placeholder="Enter amount"
                  className="w-full px-3.5 py-2 text-xs bg-white/5 text-emerald-400 rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50] font-mono font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pay-method" className="block text-xs font-semibold text-white/80 mb-1">Method</label>
                  <select aria-label="Received by" value={formReceivedBy} onChange={e => setFormReceivedBy(e.target.value)}
                    className="w-full rounded-xl bg-[#111111] border border-white/15 px-3 py-2 text-sm text-white mb-3">
                    <option value="">Received by — unassigned</option>
                    {operations.filter(r => r.kind === 'staff' && (r.data as any).active).map(r =>
                      <option key={r.id} value={'S' + r.id}>{(r.data as any).name}</option>)}
                  </select>
                  <select id="pay-method" value={formMethod} onChange={(e) => setFormMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3.5 py-2 text-xs bg-[#0D0D0D] text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50]">
                    <option value="UPI">UPI / Wallet</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Net Banking">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pay-txn-id" className="block text-xs font-semibold text-white/80 mb-1">UTR / TXN ID</label>
                  <input id="pay-txn-id" type="text" placeholder="e.g. TXN-9812304" value={formTransactionId} onChange={(e) => setFormTransactionId(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50] font-mono" />
                </div>
              </div>
              <div>
                <label htmlFor="admin-bill-file-upload" className="block text-xs font-semibold text-white/80 mb-1">Attach Bill / Receipt</label>
                <input type="file" id="admin-bill-file-upload" accept="image/*" onChange={handleAdminImageFileUpload} className="hidden" />
                {!formBillUrl ? (
                  <label htmlFor="admin-bill-file-upload"
                    className="flex items-center justify-center gap-2 p-3 bg-white/5 hover:bg-white/10 border border-dashed border-white/20 hover:border-[#D6AC50] rounded-xl cursor-pointer transition-all group text-center">
                    <Upload className="w-4 h-4 text-[#D6AC50]" aria-hidden="true" />
                    <span className="text-xs font-bold text-white group-hover:text-[#D6AC50]">Upload Bill Image</span>
                  </label>
                ) : (
                  <div className="rounded-xl overflow-hidden border border-emerald-500/40 bg-black/80 p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />Bill Attached
                      </span>
                      <button type="button" onClick={() => setFormBillUrl('')}
                        className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 text-[10px] font-bold flex items-center gap-1">
                        <X className="w-3 h-3" aria-hidden="true" />Clear
                      </button>
                    </div>
                    {(formBillUrl.startsWith('data:image') || formBillUrl.startsWith('http')) && (
                      <div className="h-24 w-full rounded-lg overflow-hidden bg-black border border-white/10">
                        <img src={formBillUrl} alt="Bill Preview" className="h-full w-full object-contain" />
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="pay-notes" className="block text-xs font-semibold text-white/80 mb-1">Notes</label>
                <input id="pay-notes" type="text" placeholder="e.g. Monthly fee installment" value={formNotes} onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50]" />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-xl bg-white/10 text-white/70 text-xs font-bold hover:bg-white/20">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#D6AC50] text-[#17120A] text-xs font-extrabold hover:bg-[#E8C875] transition-all shadow-lg shadow-[#D6AC50]/20">
                  Record & Update Portal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bill zoom preview */}
      {previewBillUrl && (
        <div onClick={() => setPreviewBillUrl(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer">
          <div className="relative max-w-xl w-full bg-[#0D0D0D] border border-white/15 rounded-3xl p-4 overflow-hidden shadow-2xl">
            <button onClick={() => setPreviewBillUrl(null)} className="absolute top-4 right-4 text-white bg-black/80 p-2 rounded-full hover:bg-white/20" aria-label="Close">
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <p className="text-xs font-extrabold text-white mb-2">Transaction Bill Receipt</p>
            <img src={previewBillUrl} alt="Receipt zoom" className="w-full h-auto max-h-[70vh] object-contain rounded-2xl border border-white/10" />
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="receipt-modal-title">
          <div ref={receiptModalRef} className="bg-[#0D0D0D] border border-white/15 rounded-3xl w-full max-w-sm p-6 shadow-2xl relative">
            <button onClick={() => setSelectedReceipt(null)} className="absolute top-4 right-4 text-white/50 hover:text-white" aria-label="Close">
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <h3 id="receipt-modal-title" className="text-sm font-extrabold text-white text-center mb-4">
              Payment Receipt
            </h3>

            {/* White receipt card — looks good on screen AND when printed */}
            <div className="bg-white rounded-2xl p-5 space-y-3 text-xs font-mono shadow-xl">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <img src={logoImg} alt="Fit Tribe Logo" className="h-10 w-auto rounded" />
                  <div>
                    <p className="text-[11px] font-black text-gray-800 uppercase tracking-wide">Fit Tribe</p>
                    <p className="text-[9px] text-gray-500">Official Payment Voucher</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-green-600">{selectedReceipt.id}</p>
                  <p className="text-[9px] text-gray-400">{String(selectedReceipt.date).substring(0, 10)}</p>
                </div>
              </div>

              {/* Amount — prominently displayed */}
              <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Amount Paid</p>
                <p className="text-2xl font-black text-green-600 mt-0.5">Rs. {Number(selectedReceipt.amount).toLocaleString('en-PK')}</p>
              </div>

              {/* Details */}
              <div className="space-y-2">
                {[
                  ['Member Name',  selectedReceipt.memberName],
                  ['Member ID',    selectedReceipt.memberId],
                  ['Payment Method', selectedReceipt.paymentMethod],
                  ['Transaction ID', selectedReceipt.transactionId || '—'],
                  ['Status',       selectedReceipt.verificationStatus === 'Pending Verification' ? 'Pending' : 'Verified ✓'],
                  ['Date',         String(selectedReceipt.date).substring(0, 16).replace('T', ' ')],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-start justify-between gap-2">
                    <span className="text-gray-400 shrink-0 text-[10px]">{label}</span>
                    <span className={`font-bold text-[11px] text-right ${
                      label === 'Status' && String(val).includes('✓') ? 'text-green-600' :
                      label === 'Transaction ID' ? 'text-blue-600 font-mono' :
                      'text-gray-800'
                    }`}>{val}</span>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="border-t border-gray-200 pt-2 text-center">
                <p className="text-[9px] text-gray-400">Rimjhim Tower, Safoor, Scheme 33, Karachi</p>
                <p className="text-[9px] text-gray-400">0332 2464479 • armstrong-gym.vercel.app</p>
              </div>
            </div>

            {/* Print button */}
            <button onClick={() => {
                const win = window.open('', '_blank', 'width=400,height=600');
                if (!win) return;
                win.document.write(`
                  <html><head><title>Receipt ${selectedReceipt.id}</title>
                  <style>body{font-family:Arial,sans-serif;margin:20px;font-size:11px;}
                  h2{margin:0 0 4px;font-size:14px;}
                  .row{display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid #eee;}
                  .label{color:#888;} .val{font-weight:bold;}
                  .amount{text-align:center;padding:12px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;margin:10px 0;}
                  .amount p{margin:0;font-size:22px;font-weight:900;color:#16a34a;}
                  .footer{text-align:center;color:#aaa;font-size:9px;margin-top:10px;}</style>
                  </head><body>
                  <div style="text-align:center;margin-bottom:12px;">
                    <h2>Fit Tribe Health &amp; Fitness</h2>
                    <div style="color:#666;font-size:9px">Official Payment Voucher</div>
                    <div style="color:#888;font-size:10px">${selectedReceipt.id} &bull; ${String(selectedReceipt.date).substring(0, 10)}</div>
                  </div>
                  <div class="amount"><div style="font-size:10px;color:#666;margin-bottom:4px">AMOUNT PAID</div>
                  <p>Rs. ${Number(selectedReceipt.amount).toLocaleString('en-PK')}</p></div>
                  <div class="row"><span class="label">Member</span><span class="val">${selectedReceipt.memberName}</span></div>
                  <div class="row"><span class="label">Member ID</span><span class="val">${selectedReceipt.memberId}</span></div>
                  <div class="row"><span class="label">Method</span><span class="val">${selectedReceipt.paymentMethod}</span></div>
                  <div class="row"><span class="label">Transaction ID</span><span class="val" style="color:#2563eb">${selectedReceipt.transactionId || '—'}</span></div>
                  <div class="row"><span class="label">Status</span><span class="val" style="color:#16a34a">${selectedReceipt.verificationStatus === 'Pending Verification' ? 'Pending' : 'Verified ✓'}</span></div>
                  <div class="footer">Rimjhim Tower, Safoor, Scheme 33, Karachi &bull; 0332 2464479</div>
                  </body></html>`);
                win.document.close();
                win.print();
              }}
              className="w-full mt-4 py-2.5 rounded-xl bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] text-xs font-black flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#D6AC50]/20">
              <Printer className="w-4 h-4" aria-hidden="true" />Print / Save Receipt
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Delete Payment"
        message={`Delete payment ${confirmTarget?.id} of Rs.${confirmTarget?.amount?.toLocaleString('en-PK')}? Member balance will be recalculated.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!confirmTarget) return;
          await onDeletePayment(confirmTarget.id);
          toast.success('Payment deleted & balance recalculated!');
          setConfirmTarget(null);
          if (onRefreshData) await onRefreshData();
        }}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
};
