import './admin-theme.css';
import React, { useState, useEffect } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import { Menu } from 'lucide-react';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { Portfolio } from './components/Portfolio';
import { GymDashboard } from './components/GymDashboard';
import { MembersModule } from './components/MembersModule';
import { GymOperations, type OperationsTab } from './components/GymOperations';
import { INITIAL_GYM_PLANS, type GymPlan, type TrainingProduct, type OperationRecord } from './data/operationsCatalog';
import { MemberProfileModal } from './components/MemberProfileModal';
import { PaymentsModule } from './components/PaymentsModule';
import { AttendanceModule } from './components/AttendanceModule';
import { TrainersModule } from './components/TrainersModule';
import { ExpensesModule } from './components/ExpensesModule';
import { ReportsModule } from './components/ReportsModule';
import { WhatsAppModule } from './components/WhatsAppModule';
import { SettingsModal } from './components/SettingsModal';
import { TransformationsModule } from './components/TransformationsModule';
import { LoginModal } from './components/LoginModal';

import {
  Member,
  Payment,
  Attendance,
  Trainer,
  Expense,
  ReminderLog,
  SystemStats,
  Transformation,
} from './types';

import {
  fetchOperations,
  fetchStats,
  fetchStatsHistory,
  type MonthlyHistoryPoint,
  fetchMembers,
  createMember,
  updateMember,
  deleteMember,
  fetchPayments,
  createPayment,
  deletePayment,
  fetchAttendance,
  checkInMember,
  fetchTrainers,
  createTrainer,
  updateTrainer,
  deleteTrainer,
  fetchExpenses,
  createExpense,
  deleteExpense,
  fetchReminderLogs,
  sendWhatsAppMessage,
  triggerCronAutomation,
  fetchSettings,
  updateSettings,
  fetchAllTransformations,
  createTransformation,
  updateTransformation,
  deleteTransformation,
} from './api/client';

// ─── Skeleton shimmer components ────────────────────────────────────────────────
const SkeletonBlock = ({ className = '' }: { className?: string }) => (
  <div
    className={`bg-white/5 rounded-xl animate-pulse ${className}`}
    aria-hidden="true"
  />
);

const DashboardSkeleton = () => (
  <div className="space-y-8 pb-12" aria-label="Loading dashboard…" aria-busy="true">
    {/* Header */}
    <div className="flex items-end justify-between gap-4">
      <div className="space-y-2">
        <SkeletonBlock className="h-9 w-48" />
        <SkeletonBlock className="h-4 w-64" />
      </div>
      <div className="flex gap-3">
        <SkeletonBlock className="h-9 w-36 rounded-full" />
        <SkeletonBlock className="h-9 w-32 rounded-full" />
      </div>
    </div>
    {/* Stats grid */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="glass-card border border-white/10 rounded-2xl p-5 space-y-3">
          <SkeletonBlock className="h-3 w-32" />
          <SkeletonBlock className="h-10 w-24" />
          <SkeletonBlock className="h-3 w-28" />
        </div>
      ))}
    </div>
    {/* Chart placeholder */}
    <div className="glass-card border border-white/10 rounded-2xl p-6">
      <SkeletonBlock className="h-4 w-40 mb-6" />
      <SkeletonBlock className="h-48 w-full rounded-xl" />
    </div>
  </div>
);

const TableSkeleton = ({ rows = 8, cols = 5 }: { rows?: number; cols?: number }) => (
  <div className="space-y-4 pb-12" aria-label="Loading data…" aria-busy="true">
    {/* Header bar */}
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-2">
        <SkeletonBlock className="h-6 w-40" />
        <SkeletonBlock className="h-3 w-56" />
      </div>
      <SkeletonBlock className="h-9 w-36 rounded-xl" />
    </div>
    {/* Filter bar */}
    <div className="glass-card border border-white/10 rounded-2xl p-4 flex gap-4">
      <SkeletonBlock className="h-9 w-64 rounded-xl" />
      <div className="flex gap-2 ml-auto">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i}><SkeletonBlock className="h-8 w-20 rounded-xl" /></div>
        ))}
      </div>
    </div>
    {/* Table */}
    <div className="glass-card border border-white/10 rounded-2xl overflow-hidden">
      {/* thead */}
      <div className="flex gap-4 px-4 py-3 border-b border-white/10 bg-white/5">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="flex-1"><SkeletonBlock className="h-3 w-full" /></div>
        ))}
      </div>
      {/* tbody */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-4 py-3.5 border-b border-white/5">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className={j === 0 ? 'w-10' : 'flex-1'}>
              <SkeletonBlock className={`h-4 ${j === 0 ? 'rounded-full' : ''}`} />
            </div>
          ))}
        </div>
      ))}
    </div>
  </div>
);

export default function App() {
  const [adminTheme, setAdminTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('fit_tribe_admin_theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  const toggleAdminTheme = () => {
    setAdminTheme(current => {
      const next = current === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('fit_tribe_admin_theme', next); } catch { /* Storage unavailable */ }
      return next;
    });
  };
  const [viewMode, setViewMode] = useState<'portfolio' | 'admin' | 'login'>('portfolio');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [authToken, setAuthToken] = useState<string | null>(
    localStorage.getItem('armstrong_admin_token')
  );

  // Loading state — true during the initial data fetch after login
  const [isLoading, setIsLoading] = useState(false);
  // Mobile sidebar drawer state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [gymPlans, setGymPlans] = useState<GymPlan[]>(INITIAL_GYM_PLANS);
  const [trainingProducts, setTrainingProducts] = useState<TrainingProduct[]>([]);
  const [operations, setOperations] = useState<OperationRecord[]>([]);
  const refreshPlans = async () => {
    try {
      const records = await fetchOperations();
      setOperations(records);
      setGymPlans(records.filter(r => r.kind === 'plan').map(r => r.data as unknown as GymPlan));
      setTrainingProducts(records.filter(r => r.kind === 'training').map(r => r.data as unknown as TrainingProduct));
    } catch { /* Existing plan defaults remain available */ }
  };


  // Force-logout on any 401 from the API — only when in the admin view
  useEffect(() => {
    const onUnauthorized = () => {
      if (viewMode !== 'admin') return;
      localStorage.removeItem('armstrong_admin_token');
      setAuthToken(null);
      setViewMode('login');
      window.location.hash = '#gym';
      toast.error('Session expired. Please sign in again.');
    };
    window.addEventListener('armstrong:unauthorized', onUnauthorized);
    return () => window.removeEventListener('armstrong:unauthorized', onUnauthorized);
  }, [viewMode]);

  // System Data
  const [stats, setStats] = useState<SystemStats>({
    totalMembers: 0,
    activeMembers: 0,
    expiringMembers: 0,
    expiredMembers: 0,
    todaysIncome: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    outstandingDues: 0,
    netProfit: 0,
  });

  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [chartHistory, setChartHistory] = useState<MonthlyHistoryPoint[]>([]);
  const [transformations, setTransformations] = useState<Transformation[]>([]);

  // Modals & Selections
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [preselectedPayMemberId, setPreselectedPayMemberId] = useState<string | undefined>(undefined);

  // Sync URL hash or route
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      if (
        path.includes('gymadminportal') ||
        path.startsWith('/gym') ||
        hash.includes('gymadminportal') ||
        hash === '#gym'
      ) {
        if (!authToken) {
          setViewMode('login');
        } else {
          setViewMode('admin');
        }
      } else {
        setViewMode('portfolio');
      }
    };

    handleLocationChange();
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, [authToken]);

  // Load all system data — each fetch is independent so a single failure
  // doesn't wipe out the whole dashboard.
  const refreshData = async (showLoader = false) => {
    if (showLoader) setIsLoading(true);
    try {
      const results = await Promise.allSettled([
        fetchStats(),
        fetchMembers(),
        fetchPayments(),
        fetchAttendance(),
        fetchTrainers(),
        fetchExpenses(),
        fetchReminderLogs(),
        fetchSettings(),
        fetchStatsHistory(6),
        fetchAllTransformations(),
      ]);

      const [sRes, mRes, pRes, aRes, tRes, eRes, lRes, setR, histRes, trfRes] = results;

      if (sRes.status === 'fulfilled')    setStats(sRes.value);
      if (mRes.status === 'fulfilled')    setMembers(mRes.value);
      if (pRes.status === 'fulfilled')    setPayments(pRes.value);
      if (aRes.status === 'fulfilled')    setAttendance(aRes.value);
      if (tRes.status === 'fulfilled')    setTrainers(tRes.value);
      if (eRes.status === 'fulfilled')    setExpenses(eRes.value);
      if (lRes.status === 'fulfilled')    setReminderLogs(lRes.value);
      if (setR.status === 'fulfilled')    setSettings(setR.value);
      if (histRes.status === 'fulfilled') setChartHistory(histRes.value);
      if (trfRes.status === 'fulfilled')  setTransformations(trfRes.value);

      results.forEach((r, i) => {
        if (r.status === 'rejected') {
          const names = ['stats','members','payments','attendance','trainers','expenses','logs','settings','history','transformations'];
          console.warn(`[refreshData] ${names[i]} failed:`, r.reason);
        }
      });
    } catch (err) {
      console.error('Error refreshing backend data:', err);
    } finally {
      if (showLoader) setIsLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode !== 'admin') return;
    void refreshPlans();
    refreshData(true); // show skeleton on initial admin load
  }, [viewMode]);

  // Auth Handlers
  const handleLoginSuccess = (token: string, _user?: any) => {
    localStorage.setItem('armstrong_admin_token', token);
    setAuthToken(token);
    setViewMode('admin');
    window.location.hash = '#gym';
  };

  const handleLogout = () => {
    localStorage.removeItem('armstrong_admin_token');
    setAuthToken(null);
    setViewMode('portfolio');
    window.location.hash = '';
    toast.success('Signed out of Fit Tribe Admin');
  };

  const navigateToAdmin = () => {
    if (!authToken) {
      setViewMode('login');
      window.location.hash = '#gym';
    } else {
      setViewMode('admin');
      window.location.hash = '#gym';
    }
  };

  const navigateToPortfolio = () => {
    setViewMode('portfolio');
    window.location.hash = '';
  };

  const handleTriggerCron = async () => {
    try {
      await triggerCronAutomation();
      await refreshData();
      toast.success('Fee & Expiry Reminders Cron Executed!');
    } catch (err: any) {
      toast.error('Cron Execution Error: ' + err.message);
    }
  };

  // ─── Portfolio ───────────────────────────────────────────────────────────────
  if (viewMode === 'portfolio') {
    return (
      <>
        <Toaster position="top-right" />
        <Portfolio onGoToAdmin={navigateToAdmin} />
      </>
    );
  }

  // ─── Login ───────────────────────────────────────────────────────────────────
  if (viewMode === 'login') {
    return (
      <>
        <Toaster position="top-right" />
        <LoginModal
          onLoginSuccess={handleLoginSuccess}
          onGoToPortfolio={navigateToPortfolio}
        />
      </>
    );
  }

  // ─── Admin Dashboard ──────────────────────────────────────────────────────────
  return (
    <div data-admin-theme={adminTheme} className="admin-shell flex h-screen bg-transparent text-[#17120A] font-sans overflow-hidden selection:bg-[#D6AC50] selection:text-[#17120A]">
      <Toaster position="top-right" />

      {/* Left Sidebar — nav landmark added in Sidebar component */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onNavigatePortfolio={navigateToPortfolio}
        onLogout={handleLogout}
        expiringCount={stats.expiringMembers}
        outstandingDuesCount={members.filter((m) => m.remainingBalance > 0).length}
        mobileOpen={sidebarOpen}
        onMobileClose={() => setSidebarOpen(false)}
      />

      {/* Main content wrapper */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Topbar — header landmark */}
        <header className="sticky top-0 z-20">
          {/* Mobile hamburger — only visible < lg */}
          <div className="lg:hidden flex items-center px-4 pt-3 pb-0">
            <button
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="mobile-sidebar"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition-colors mr-3"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <Topbar
            theme={adminTheme}
            onToggleTheme={toggleAdminTheme}
            onQuickAddMember={() => setActiveTab('members')}
            onQuickAddPayment={() => setActiveTab('payments')}
            onQuickAttendance={() => setActiveTab('attendance')}
            onTriggerCron={handleTriggerCron}
            members={members}
            onSelectMember={(m) => setSelectedMember(m)}
          />
        </header>

        <main id="main-content" className="flex-1 p-6 max-w-7xl w-full mx-auto">

          {/* ── Skeleton while initial data loads ── */}
          {isLoading && activeTab === 'dashboard' && <DashboardSkeleton />}
          {isLoading && activeTab !== 'dashboard' && <TableSkeleton />}

          {/* ── Actual content (hidden during load via conditional render) ── */}
          {!isLoading && (
            <>
              {activeTab === 'dashboard' && (
                <GymDashboard
                  stats={stats}
                  members={members}
                  payments={payments}
                  attendance={attendance}
                  chartHistory={chartHistory}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onSelectMember={(m) => setSelectedMember(m)}
                />
              )}

              {(['members','add-member','paid-members','unpaid-members','partial-members','inactive-members','update-fees','delete-member'] as ActiveTab[]).includes(activeTab) && (
                <MembersModule
                  key={activeTab}
                  initialView={activeTab}
                  plans={gymPlans}
                  trainingProducts={trainingProducts}
                  members={members}
                  onAddMember={async (mData) => {
                    await createMember(mData);
                    await refreshData();
                  }}
                  onUpdateMember={async (id, mData) => {
                    await updateMember(id, mData);
                    await refreshData();
                  }}
                  onDeleteMember={async (id) => {
                    await deleteMember(id);
                    await refreshData();
                  }}
                  onSelectMember={(m) => setSelectedMember(m)}
                  onRefresh={refreshData}
                />
              )}

              {(['plans','day-pass','staff','device-logs','device-attendance','ledger'] as ActiveTab[]).includes(activeTab) && (
                <GymOperations tab={activeTab as OperationsTab} members={members} trainers={trainers}
                  payments={payments} expenses={expenses} onPlansChanged={() => void refreshPlans()} onAttendanceChanged={() => void refreshData()} onOpenTrainers={() => setActiveTab('trainers')} />
              )}

              {activeTab === 'payments' && (
                <PaymentsModule
                  operations={operations}
                  payments={payments}
                  members={members}
                  preselectedMemberId={preselectedPayMemberId}
                  onRecordPayment={async (pData) => {
                    await createPayment(pData);
                    setPreselectedPayMemberId(undefined);
                    await refreshData();
                  }}
                  onDeletePayment={async (id) => {
                    await deletePayment(id);
                    await refreshData();
                  }}
                />
              )}

              {activeTab === 'attendance' && (
                <AttendanceModule
                  onRefresh={refreshData}
                  attendance={attendance}
                  members={members}
                  onCheckInMember={async (mId, method) => {
                    const res = await checkInMember(mId, method);
                    await refreshData();
                    return res;
                  }}
                  onNavigateRenew={() => setActiveTab('members')}
                />
              )}

              {activeTab === 'trainers' && (
                <TrainersModule
                  trainers={trainers}
                  onAddTrainer={async (tData) => {
                    await createTrainer(tData);
                    await refreshData();
                  }}
                  onUpdateTrainer={async (id, tData) => {
                    await updateTrainer(id, tData);
                    await refreshData();
                  }}
                  onDeleteTrainer={async (id) => {
                    await deleteTrainer(id);
                    await refreshData();
                  }}
                />
              )}

              {activeTab === 'expenses' && (
                <ExpensesModule
                  expenses={expenses}
                  onAddExpense={async (eData) => {
                    await createExpense(eData);
                    await refreshData();
                  }}
                  onDeleteExpense={async (id) => {
                    await deleteExpense(id);
                    await refreshData();
                  }}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsModule
                  operations={operations}
                  payments={payments}
                  expenses={expenses}
                  members={members}
                  attendance={attendance}
                />
              )}

              {activeTab === 'whatsapp' && (
                <WhatsAppModule
                  members={members}
                  logs={reminderLogs}
                  onSendWhatsApp={async (mId, type, customMsg) => {
                    const res = await sendWhatsAppMessage(mId, type, customMsg);
                    await refreshData();
                    return res;
                  }}
                  onTriggerCron={handleTriggerCron}
                />
              )}

              {activeTab === 'transformations' && (
                <TransformationsModule
                  transformations={transformations}
                  onAdd={async (data) => {
                    await createTransformation(data);
                    await refreshData();
                  }}
                  onUpdate={async (id, data) => {
                    await updateTransformation(id, data);
                    await refreshData();
                  }}
                  onDelete={async (id) => {
                    await deleteTransformation(id);
                    await refreshData();
                  }}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsModal
                  onNavigatePlans={() => setActiveTab('plans')}
                  settings={settings}
                  onSaveSettings={async (sData) => {
                    await updateSettings(sData);
                    await refreshData();
                  }}
                  onTriggerCron={handleTriggerCron}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Member Profile Drawer Modal */}
      {selectedMember && (
        <MemberProfileModal
          member={selectedMember}
          payments={payments}
          attendance={attendance}
          onClose={() => setSelectedMember(null)}
          onRecordPaymentClick={(mId) => {
            setPreselectedPayMemberId(mId);
            setActiveTab('payments');
          }}
        />
      )}
    </div>
  );
}
