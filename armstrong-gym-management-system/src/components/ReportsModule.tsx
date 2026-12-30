import React, { useRef, useState } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  TrendingDown,
  Printer,
} from 'lucide-react';
import Papa from 'papaparse';
import { jsPDF } from 'jspdf';
import { Payment, Expense, Member, Attendance } from '../types';
import type { OperationRecord } from '../data/operationsCatalog';
import toast from 'react-hot-toast';

interface ReportsModuleProps {
  operations: OperationRecord[];
  payments: Payment[];
  expenses: Expense[];
  members: Member[];
  attendance: Attendance[];
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  operations, payments: memberPayments,
  expenses: gymExpenses,
  members,
  attendance,
}) => {
  const [range, setRange] = useState<'This Month' | 'Last Month' | 'This Year' | 'All Time' | 'Custom'>('This Month');
  const [from, setFrom] = useState(new Date().toISOString().slice(0, 8) + '01');
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [compareMonth, setCompareMonth] = useState(new Date().toISOString().slice(0, 7));
  const dayPasses = operations.filter(r => r.kind === 'day-pass');
  const payments: Payment[] = [...memberPayments, ...dayPasses.map(r => {
    const d = r.data as any;
    return { id: 'DP' + r.id, memberId: '', memberName: d.name, amount: Number(d.amount),
      paymentMethod: d.method as Payment['paymentMethod'], date: d.date, verificationStatus: 'Verified' as const, notes: 'Day pass' };
  })];
  const expenses: Expense[] = [...gymExpenses, ...operations.filter(r => r.kind === 'payroll' && (r.data as any).paidDate).map(r => {
    const d = r.data as any;
    return { id: 'SAL' + r.id, title: 'Payroll: ' + d.name, amount: Number(d.net), category: 'Salaries' as const, date: d.paidDate };
  })];
  const printAreaRef = useRef<HTMLDivElement>(null);

  // ── Date range filter ──────────────────────────────────────────────────────
  const filterByRange = <T extends { date: string }>(items: T[]): T[] => {
    const today = new Date();
    const year  = today.getFullYear();
    const month = today.getMonth();
    if (range === 'Custom') return items.filter(i => i.date.slice(0, 10) >= from && i.date.slice(0, 10) <= to);
    if (range === 'This Month') {
      const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
      return items.filter((i) => i.date.startsWith(prefix));
    }
    if (range === 'Last Month') {
      const d = new Date(year, month - 1, 1);
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return items.filter((i) => i.date.startsWith(prefix));
    }
    if (range === 'This Year') return items.filter((i) => i.date.startsWith(`${year}-`));
    return items;
  };

  const filteredPayments = filterByRange<Payment>(payments.filter(p => p.verificationStatus === 'Verified'));
  const filteredExpenses = filterByRange<Expense>(expenses);

  const totalIncome   = filteredPayments.reduce((s, p) => s + Number(p.amount), 0);
  const totalExpenses = filteredExpenses.reduce((s, e) => s + Number(e.amount), 0);
  const netProfit     = totalIncome - totalExpenses;
  const staffSales = operations.filter(r => r.kind === 'staff').map(r => {
    const d = r.data as any;
    const sales = filteredPayments.filter(p => p.receivedBy === 'S' + r.id).reduce((sum, p) => sum + Number(p.amount), 0);
    return { id: r.id, name: String(d.name), sales, rate: Number(d.commissionPercent || 0) };
  });

  // ── Helpers ────────────────────────────────────────────────────────────────
  const downloadFile = (data: string, filename: string, type: string) => {
    const blob = new Blob([data], { type });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: filename });
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── CSV exports ────────────────────────────────────────────────────────────
  const exportMembersCSV = () => {
    const csv = Papa.unparse(members.map((m) => ({
      ID: m.id, Name: m.name, Phone: m.phone, Email: m.email,
      PlanType: m.planType, PlanCost: m.planCost,
      AmountPaid: m.amountPaid, RemainingBalance: m.remainingBalance,
      StartDate: m.startDate, ExpiryDate: m.expiryDate, Status: m.status,
    })));
    downloadFile(csv, `Armstrong_Gym_Members_${range}.csv`, 'text/csv');
    toast.success('Members CSV downloaded!');
  };

  const exportAttendanceCSV = () => {
    const csv = Papa.unparse(attendance.map((a) => ({
      ID: a.id,
      MemberID: a.memberId,
      MemberName: a.memberName,
      Date: a.date,
      Time: a.time,
      CheckInMethod: a.checkInMethod,
    })));
    downloadFile(csv, `Armstrong_Gym_Attendance_${range}.csv`, 'text/csv');
    toast.success('Attendance CSV downloaded!');
  };

  const exportFinancialsCSV = () => {
    const rows = [
      ...filteredPayments.map((p) => ({
        Type: 'INCOME', ID: p.id, MemberID: p.memberId, Name: p.memberName,
        CategoryOrMethod: p.paymentMethod, Date: p.date, Amount: p.amount, Notes: p.notes,
      })),
      ...filteredExpenses.map((e) => ({
        Type: 'EXPENSE', ID: e.id, MemberID: 'N/A', Name: e.title,
        CategoryOrMethod: e.category, Date: e.date, Amount: -e.amount, Notes: e.notes,
      })),
    ];
    downloadFile(Papa.unparse(rows), `Armstrong_Gym_Financials_${range}.csv`, 'text/csv');
    toast.success('Financials CSV downloaded!');
  };

  // ── PDF export (jsPDF) ─────────────────────────────────────────────────────
  const exportPDFReport = () => {
    try {
      const doc = new jsPDF();
      const pageW = doc.internal.pageSize.getWidth();

      // Header
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('ARMSTRONG GYM MANAGEMENT SYSTEM', 14, 20);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text(`Executive Summary Report — ${range}`, 14, 28);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-PK')}`, 14, 34);

      // Separator line
      doc.setDrawColor(180, 180, 180);
      doc.setLineWidth(0.5);
      doc.line(14, 38, pageW - 14, 38);

      // KPI summary
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(22, 163, 74);
      doc.text(`Total Income:   Rs. ${totalIncome.toLocaleString('en-PK')}`, 14, 46);
      doc.setTextColor(220, 38, 38);
      doc.text(`Total Expenses: Rs. ${totalExpenses.toLocaleString('en-PK')}`, 14, 53);
      doc.setTextColor(netProfit >= 0 ? 22 : 220, netProfit >= 0 ? 163 : 38, netProfit >= 0 ? 74 : 38);
      doc.text(`Net Profit:     Rs. ${netProfit.toLocaleString('en-PK')}`, 14, 60);
      doc.setTextColor(0, 0, 0);
      doc.setFont('helvetica', 'normal');
      doc.text(`Total Members:  ${members.length}`, 14, 67);

      // Separator line
      doc.line(14, 71, pageW - 14, 71);

      // Payments table
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Payment Transactions', 14, 79);

      // Table header
      doc.setFontSize(9);
      doc.setFillColor(240, 240, 240);
      doc.rect(14, 83, pageW - 28, 7, 'F');
      doc.setTextColor(80, 80, 80);
      doc.text('#',    16, 88);
      doc.text('ID',   24, 88);
      doc.text('Member',    56, 88);
      doc.text('Method',   110, 88);
      doc.text('Date',     135, 88);
      doc.text('Amount',   175, 88);

      let y = 97;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);

      filteredPayments.slice(0, 20).forEach((p, i) => {
        if (y > 270) { doc.addPage(); y = 20; }
        if (i % 2 === 0) {
          doc.setFillColor(250, 250, 250);
          doc.rect(14, y - 4, pageW - 28, 7, 'F');
        }
        doc.setFontSize(8);
        doc.text(String(i + 1),                          16, y);
        doc.text(p.id,                                   24, y);
        doc.text(`${p.memberName.substring(0, 18)} (${p.memberId})`, 56, y);
        doc.text(p.paymentMethod,                       110, y);
        doc.text(String(p.date).substring(0, 10),       135, y);
        doc.text(`Rs. ${Number(p.amount).toLocaleString('en-PK')}`, 175, y);
        y += 7;
      });

      // Expenses table
      if (filteredExpenses.length > 0) {
        if (y > 240) { doc.addPage(); y = 20; }
        y += 6;
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Expense Vouchers', 14, y);
        y += 8;

        doc.setFontSize(9);
        doc.setFillColor(240, 240, 240);
        doc.rect(14, y - 4, pageW - 28, 7, 'F');
        doc.setTextColor(80, 80, 80);
        doc.text('#',    16, y);
        doc.text('ID',   24, y);
        doc.text('Title',     56, y);
        doc.text('Category', 115, y);
        doc.text('Date',     148, y);
        doc.text('Amount',   175, y);
        y += 8;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0, 0, 0);
        filteredExpenses.slice(0, 20).forEach((e, i) => {
          if (y > 270) { doc.addPage(); y = 20; }
          if (i % 2 === 0) {
            doc.setFillColor(250, 250, 250);
            doc.rect(14, y - 4, pageW - 28, 7, 'F');
          }
          doc.setFontSize(8);
          doc.text(String(i + 1),                       16, y);
          doc.text(e.id,                                24, y);
          doc.text(e.title.substring(0, 25),            56, y);
          doc.text(e.category,                         115, y);
          doc.text(String(e.date).substring(0, 10),    148, y);
          doc.text(`Rs. ${Number(e.amount).toLocaleString('en-PK')}`, 175, y);
          y += 7;
        });
      }

      // Footer
      const totalPages = (doc as any).internal.getNumberOfPages();
      for (let pg = 1; pg <= totalPages; pg++) {
        doc.setPage(pg);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text('Fit Tribe Health & Fitness — Confidential', 14, 290);
        doc.text(`Page ${pg} of ${totalPages}`, pageW - 30, 290);
      }

      doc.save(`Armstrong_Gym_Report_${range}.pdf`);
      toast.success('PDF Report downloaded!');
    } catch (err: any) {
      toast.error('PDF generation failed: ' + err.message);
    }
  };

  // ── Browser print ──────────────────────────────────────────────────────────
  // Instead of window.print() on the whole page, we inject only the print-area
  // content into a hidden iframe, then print that frame. This avoids the
  // sidebar / topbar appearing in the printout without a media-query teardown.
  const handlePrint = () => {
    const area = printAreaRef.current;
    if (!area) return;

    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:none';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) { document.body.removeChild(iframe); return; }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <title>Fit Tribe — ${range} Report</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 12pt; color: #000; margin: 20pt; }
          h1 { font-size: 16pt; margin-bottom: 4pt; }
          h2 { font-size: 13pt; margin: 12pt 0 4pt; }
          p  { margin: 2pt 0; font-size: 10pt; }
          table { border-collapse: collapse; width: 100%; margin-top: 8pt; }
          th, td { border: 1px solid #bbb; padding: 5pt 7pt; font-size: 9pt; text-align: left; }
          thead tr { background: #f0f0f0; }
          .kpis { display: flex; gap: 16pt; margin: 10pt 0; }
          .kpi  { flex: 1; border: 1px solid #ccc; padding: 8pt; border-radius: 4pt; }
          .kpi .val { font-size: 18pt; font-weight: 900; margin: 4pt 0; }
          .income  .val { color: #16a34a; }
          .expense .val { color: #dc2626; }
          .profit  .val { color: ${netProfit >= 0 ? '#16a34a' : '#dc2626'}; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <h1>Fit Tribe Health &amp; Fitness</h1>
        <p>Executive Financial Report &mdash; <strong>${range}</strong></p>
        <p>Generated: ${new Date().toLocaleDateString('en-PK', { dateStyle: 'long' })}</p>

        <div class="kpis">
          <div class="kpi income">
            <div style="font-size:9pt;color:#666;text-transform:uppercase">Total Income</div>
            <div class="val">Rs. ${totalIncome.toLocaleString('en-PK')}</div>
            <div style="font-size:9pt;color:#666">${filteredPayments.length} transactions</div>
          </div>
          <div class="kpi expense">
            <div style="font-size:9pt;color:#666;text-transform:uppercase">Total Expenses</div>
            <div class="val">Rs. ${totalExpenses.toLocaleString('en-PK')}</div>
            <div style="font-size:9pt;color:#666">${filteredExpenses.length} vouchers</div>
          </div>
          <div class="kpi profit">
            <div style="font-size:9pt;color:#666;text-transform:uppercase">Net Profit</div>
            <div class="val">Rs. ${netProfit.toLocaleString('en-PK')}</div>
            <div style="font-size:9pt;color:#666">Income minus expenses</div>
          </div>
        </div>

        <h2>Payment Transactions (${filteredPayments.length})</h2>
        <table>
          <thead><tr><th>#</th><th>ID</th><th>Member</th><th>Method</th><th>Date</th><th>Amount</th></tr></thead>
          <tbody>
            ${filteredPayments.map((p, i) => `
              <tr>
                <td>${i + 1}</td><td>${p.id}</td>
                <td>${p.memberName} (${p.memberId})</td>
                <td>${p.paymentMethod}</td>
                <td>${p.date}</td>
                <td>Rs.${Number(p.amount).toLocaleString('en-PK')}</td>
              </tr>`).join('')}
          </tbody>
        </table>

        <h2 style="margin-top:16pt">Expense Vouchers (${filteredExpenses.length})</h2>
        <table>
          <thead><tr><th>#</th><th>ID</th><th>Title</th><th>Category</th><th>Date</th><th>Amount</th></tr></thead>
          <tbody>
            ${filteredExpenses.map((e, i) => `
              <tr>
                <td>${i + 1}</td><td>${e.id}</td>
                <td>${e.title}</td>
                <td>${e.category}</td>
                <td>${e.date}</td>
                <td>Rs.${Number(e.amount).toLocaleString('en-PK')}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </body></html>
    `);
    doc.close();

    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => document.body.removeChild(iframe), 1000);
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 pb-12">
      {/* Screenreader-only printable region — used by handlePrint */}
      <div ref={printAreaRef} className="print-area hidden" aria-hidden="true" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-base sm:text-xl font-extrabold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            Financial &amp; Attendance Analytics
          </h1>
          <p className="text-xs text-white/50">
            Generate executive profit reports, export PDF statements &amp; CSV exports
          </p>
        </div>

        {/* Range pills */}
        <div
          role="group"
          aria-label="Report date range"
          className="flex items-center gap-1 sm:gap-2 bg-black/60 p-1.5 rounded-xl border border-white/10 overflow-x-auto"
        >
          {(['This Month', 'Last Month', 'This Year', 'All Time', 'Custom'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              aria-pressed={range === r}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold whitespace-nowrap transition-all ${
                range === r
                  ? 'bg-[#D6AC50] text-[#17120A] font-extrabold shadow-md'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {range === 'Custom' && <div className="flex flex-wrap gap-3 text-xs">
        <label>From <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="bg-[#111111] p-2 rounded-lg" /></label>
        <label>To <input type="date" value={to} onChange={e => setTo(e.target.value)} className="bg-[#111111] p-2 rounded-lg" /></label>
      </div>}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <h2 className="text-lg font-black">Revenue breakdown</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ['Membership payments', filteredPayments.filter(p => p.memberId).reduce((s,p) => s + Number(p.amount), 0)],
            ['Day passes', filteredPayments.filter(p => !p.memberId).reduce((s,p) => s + Number(p.amount), 0)],
            ['Cash', filteredPayments.filter(p => p.paymentMethod === 'Cash').reduce((s,p) => s + Number(p.amount), 0)],
            ['Online / card', filteredPayments.filter(p => p.paymentMethod !== 'Cash').reduce((s,p) => s + Number(p.amount), 0)],
          ].map(([label, value]) => <div key={label} className="rounded-xl bg-white/5 p-3">
            <p className="text-xs text-white/50">{label}</p><p className="font-black text-[#D6AC50]">Rs. {Number(value).toLocaleString('en-PK')}</p>
          </div>)}
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-3 text-sm">
          <label>Compare with month <input type="month" value={compareMonth} onChange={e => setCompareMonth(e.target.value)} className="bg-[#111111] p-2 rounded-lg" /></label>
          <span className="text-white/70">Month revenue: Rs. {payments.filter(p => p.verificationStatus === 'Verified' && p.date.startsWith(compareMonth)).reduce((s,p) => s + Number(p.amount), 0).toLocaleString('en-PK')}</span>
          <span className="text-[#D6AC50]">Difference from selected range: Rs. {(totalIncome - payments.filter(p => p.verificationStatus === 'Verified' && p.date.startsWith(compareMonth)).reduce((s,p) => s + Number(p.amount), 0)).toLocaleString('en-PK')}</span>
        </div>
      </section>

      {/* KPI cards */}
      <div className="grid grid-cols-1 xs:grid-cols-3 sm:grid-cols-3 gap-4" role="region" aria-label="Financial summary">
        <div className="glass-card border border-white/10 rounded-2xl p-5 space-y-2">
          <p className="text-xs text-white/50 font-semibold uppercase tracking-wider">
            Total Income ({range})
          </p>
          <p className="text-xl sm:text-3xl font-black text-emerald-400 font-mono">
            Rs. {totalIncome.toLocaleString('en-PK')}
          </p>
          <p className="text-[11px] text-white/40">{filteredPayments.length} transactions</p>
        </div>

        <div className="glass-card border border-white/10 rounded-2xl p-5 space-y-2">
          <p className="text-xs text-white/50 font-semibold uppercase tracking-wider">
            Total Expenses ({range})
          </p>
          <p className="text-xl sm:text-3xl font-black text-rose-400 font-mono">
            Rs. {totalExpenses.toLocaleString('en-PK')}
          </p>
          <p className="text-[11px] text-white/40">{filteredExpenses.length} vouchers</p>
        </div>

        <div className="glass-card border border-white/10 rounded-2xl p-5 space-y-2">
          <p className="text-xs text-white/50 font-semibold uppercase tracking-wider">
            Net Profit ({range})
          </p>
          <p className={`text-xl sm:text-3xl font-black font-mono ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            Rs. {netProfit.toLocaleString('en-PK')}
          </p>
          <p className="text-[11px] text-white/40">Income minus operational expenses</p>
        </div>
      </div>

      {/* Export buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Print */}
        <button
          onClick={handlePrint}
          className="p-5 rounded-2xl glass-card hover:bg-white/10 border border-white/10 hover:border-amber-500/50 flex items-center justify-between transition-all group"
          aria-label="Print financial report"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Printer className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="text-left">
              <p className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
                Print Report
              </p>
              <p className="text-xs text-white/50">Browser print dialog</p>
            </div>
          </div>
        </button>

        {/* PDF */}
        <button
          onClick={exportPDFReport}
          className="p-5 rounded-2xl glass-card hover:bg-white/10 border border-white/10 hover:border-[#D6AC50]/50 flex items-center justify-between transition-all group"
          aria-label="Export executive PDF report"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D6AC50]/20 text-[#D6AC50] flex items-center justify-center">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-white group-hover:text-[#D6AC50] transition-colors">
                Export PDF
              </p>
              <p className="text-xs text-white/50">Formal printable statement</p>
            </div>
          </div>
          <Download className="w-4 h-4 text-white/40 group-hover:text-[#D6AC50]" aria-hidden="true" />
        </button>

        {/* Financials CSV */}
        <button
          onClick={exportFinancialsCSV}
          className="p-5 rounded-2xl glass-card hover:bg-white/10 border border-white/10 hover:border-cyan-500/50 flex items-center justify-between transition-all group"
          aria-label="Export financials CSV"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors">
                Financials CSV
              </p>
              <p className="text-xs text-white/50">Payments &amp; Expenses</p>
            </div>
          </div>
          <Download className="w-4 h-4 text-white/40 group-hover:text-cyan-400" aria-hidden="true" />
        </button>

        {/* Members CSV */}
        <button
          onClick={exportMembersCSV}
          className="p-5 rounded-2xl glass-card hover:bg-white/10 border border-white/10 hover:border-emerald-500/50 flex items-center justify-between transition-all group"
          aria-label="Export members CSV"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">
                Members CSV
              </p>
              <p className="text-xs text-white/50">Full member database</p>
            </div>
          </div>
          <Download className="w-4 h-4 text-white/40 group-hover:text-emerald-400" aria-hidden="true" />
        </button>

        {/* Attendance CSV */}
        <button
          onClick={exportAttendanceCSV}
          className="p-5 rounded-2xl glass-card hover:bg-white/10 border border-white/10 hover:border-purple-500/50 flex items-center justify-between transition-all group"
          aria-label="Export attendance CSV"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">
                Attendance CSV
              </p>
              <p className="text-xs text-white/50">Full check-in log</p>
            </div>
          </div>
          <Download className="w-4 h-4 text-white/40 group-hover:text-purple-400" aria-hidden="true" />
        </button>
      </div>
      <section className="glass-card rounded-2xl p-5 space-y-3">
        <h2 className="text-lg font-bold text-white">Receptionist sales &amp; commission</h2>
        <p className="text-xs text-white/50">Verified payments in the selected period, using each staff member’s current commission rate.</p>
        {staffSales.length ? staffSales.map(s => <div key={s.id} className="flex flex-wrap justify-between gap-2 border-t border-white/10 py-3 text-sm">
          <span>{s.name}</span><span>Sales Rs. {s.sales.toLocaleString('en-PK')}</span>
          <span>{s.rate}% · Commission Rs. {(s.sales * s.rate / 100).toLocaleString('en-PK')}</span>
        </div>) : <p className="text-sm text-white/50">Add staff and assign received payments to see sales.</p>}
      </section>
    </div>
  );
};
