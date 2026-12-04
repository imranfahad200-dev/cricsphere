import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Layers,
  Lock,
  PauseCircle,
  Plus,
  Power,
  RotateCcw,
  Search,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { UserAccount } from '../types';
import type {
  AppFunctionCategory,
  AppFunctionRecord,
  AppFunctionsSummary,
} from '../types/appFunctions';
import { appFunctionsService } from '../services/appFunctionsService';

interface AppFunctionsDashboardViewProps {
  user: UserAccount | null;
  onBackHome: () => void;
  onOpenTarget?: (viewTarget: string) => void;
  onRequireAuth?: () => void;
}

type CategoryFilter = 'ALL' | AppFunctionCategory | 'DELETED_ARCHIVE';
type StatusFilter = 'ALL_NON_DELETED' | 'ACTIVE' | 'DISABLED' | 'DELETED';

const CATEGORY_LABELS: Record<AppFunctionCategory, { en: string; ur: string }> = {
  MATCH_SCORING: { en: 'Match & Scoring', ur: 'میچ اور اسکورنگ' },
  COMPETITIONS_BOARDS: { en: 'Competitions & Boards', ur: 'ٹورنامنٹس اور بورڈز' },
  ACADEMY_COACHING: { en: 'Academy & AI Coach', ur: 'اکیڈمی اور کوچنگ' },
  BROADCAST_REVENUE: { en: 'Broadcast & Revenue', ur: 'براڈکاسٹ اور آمدنی' },
  PLATFORM_SECURITY: { en: 'Platform & Control', ur: 'پلیٹ فارم اور سیکیورٹی' },
};

export const AppFunctionsDashboardView: React.FC<AppFunctionsDashboardViewProps> = ({
  user,
  onBackHome,
  onOpenTarget,
  onRequireAuth,
}) => {
  const [functions, setFunctions] = useState<AppFunctionRecord[]>(() =>
    appFunctionsService.getFunctions(),
  );
  const [summary, setSummary] = useState<AppFunctionsSummary>(() =>
    appFunctionsService.getSummary(),
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL_NON_DELETED');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal states
  const [pendingDisableFn, setPendingDisableFn] = useState<AppFunctionRecord | null>(null);
  const [disableReasonInput, setDisableReasonInput] = useState<string>('');
  const [pendingDeleteFn, setPendingDeleteFn] = useState<{
    fn: AppFunctionRecord;
    permanent: boolean;
  } | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState<boolean>(false);

  // Custom function form state
  const [newName, setNewName] = useState('');
  const [newNameUrdu, setNewNameUrdu] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDescUrdu, setNewDescUrdu] = useState('');
  const [newCategory, setNewCategory] = useState<AppFunctionCategory>('MATCH_SCORING');

  useEffect(() => {
    const unsub = appFunctionsService.subscribe((nextList, nextSummary) => {
      setFunctions(nextList);
      setSummary(nextSummary);
    });

    appFunctionsService
      .fetchFunctions()
      .then((list) => {
        setFunctions(list);
        setSummary(appFunctionsService.getSummary());
      })
      .catch((err) => {
        setErrorBanner(err?.message || 'Could not sync latest functions from server.');
      })
      .finally(() => {
        setIsLoading(false);
      });

    return unsub;
  }, []);

  const showFeedback = (msg: string) => {
    setErrorBanner(null);
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((cur) => (cur === msg ? null : cur));
    }, 4000);
  };

  const filteredFunctions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return functions.filter((fn) => {
      if (categoryFilter === 'DELETED_ARCHIVE') {
        if (fn.status !== 'DELETED') return false;
      } else {
        if (categoryFilter !== 'ALL' && fn.category !== categoryFilter) {
          return false;
        }
        if (statusFilter === 'ALL_NON_DELETED' && fn.status === 'DELETED') {
          return false;
        }
        if (statusFilter === 'ACTIVE' && fn.status !== 'ACTIVE') {
          return false;
        }
        if (statusFilter === 'DISABLED' && fn.status !== 'DISABLED') {
          return false;
        }
        if (statusFilter === 'DELETED' && fn.status !== 'DELETED') {
          return false;
        }
      }

      if (!q) return true;
      return (
        fn.name.toLowerCase().includes(q) ||
        fn.nameUrdu.toLowerCase().includes(q) ||
        fn.description.toLowerCase().includes(q) ||
        fn.descriptionUrdu.toLowerCase().includes(q) ||
        String(fn.order).padStart(2, '0').includes(q)
      );
    });
  }, [functions, categoryFilter, statusFilter, searchQuery]);

  const handleEnableFunction = async (fn: AppFunctionRecord) => {
    setBusyId(fn.id);
    setErrorBanner(null);
    try {
      await appFunctionsService.setFunctionStatus(fn.id, 'ACTIVE');
      showFeedback(`"${fn.name}" enabled and active.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to enable function.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingDisableFn) return;
    setBusyId(pendingDisableFn.id);
    setErrorBanner(null);
    try {
      await appFunctionsService.setFunctionStatus(
        pendingDisableFn.id,
        'DISABLED',
        disableReasonInput.trim() || undefined,
      );
      showFeedback(`"${pendingDisableFn.name}" temporarily disabled.`);
      setPendingDisableFn(null);
      setDisableReasonInput('');
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to disable function.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteFn) return;
    const { fn, permanent } = pendingDeleteFn;
    setBusyId(fn.id);
    setErrorBanner(null);
    try {
      await appFunctionsService.deleteFunction(fn.id, permanent);
      showFeedback(
        permanent
          ? `"${fn.name}" permanently removed from registry.`
          : `"${fn.name}" moved to Deleted Archive.`,
      );
      setPendingDeleteFn(null);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to delete function.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (fn: AppFunctionRecord) => {
    setBusyId(fn.id);
    setErrorBanner(null);
    try {
      await appFunctionsService.restoreFunction(fn.id);
      showFeedback(`"${fn.name}" restored as active.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to restore function.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReorder = async (fn: AppFunctionRecord, direction: 'UP' | 'DOWN') => {
    setBusyId(fn.id);
    setErrorBanner(null);
    try {
      await appFunctionsService.reorderFunction(fn.id, direction);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to reorder function.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddFunction = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('NEW_FUNCTION');
    setErrorBanner(null);
    try {
      await appFunctionsService.addCustomFunction({
        name: newName,
        nameUrdu: newNameUrdu || undefined,
        description: newDesc,
        descriptionUrdu: newDescUrdu || undefined,
        category: newCategory,
      });
      showFeedback(`Added "${newName.trim()}" to the ordered registry.`);
      setIsAddModalOpen(false);
      setNewName('');
      setNewNameUrdu('');
      setNewDesc('');
      setNewDescUrdu('');
      setNewCategory('MATCH_SCORING');
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to add custom function.');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetAll = async () => {
    setBusyId('RESET_ALL');
    setErrorBanner(null);
    try {
      await appFunctionsService.resetToDefaults();
      setIsResetConfirmOpen(false);
      setCategoryFilter('ALL');
      setStatusFilter('ALL_NON_DELETED');
      showFeedback('All default app functions restored to sequential order.');
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to reset functions.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Contextual Top Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="space-y-1">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-white transition-colors"
            >
              CricSphere
            </button>
            <span aria-hidden="true">/</span>
            <span>System Control</span>
            <span aria-hidden="true">/</span>
            <span className="text-slate-200 font-medium">App Functions Registry</span>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold tracking-tight text-white"
            style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
          >
            App Functions Control Dashboard
          </h1>
          <p className="text-sm text-slate-300" dir="rtl">
            ایپ کے تمام فنکشنز کو ترتیب سے دیکھیں، عارضی طور پر بند یا آن کریں، یا حذف کریں
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsResetConfirmOpen(true)}
            className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Order</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Function</span>
          </button>
        </div>
      </header>

      {/* Feedback / Error Messages */}
      {errorBanner && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-rose-500/40 bg-rose-950/30 text-rose-200 text-xs sm:text-sm flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {errorBanner.toLowerCase().includes('admin') && onRequireAuth && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap"
              >
                Admin Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="p-1 text-rose-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {feedbackBanner && (
        <div
          role="status"
          className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-950/30 text-emerald-200 text-xs sm:text-sm flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Dismiss message"
            className="p-1 text-emerald-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary KPI Strip (Tabular Numerals, Flat Single-Elevation) */}
      <section aria-label="Registry summary metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Total Ordered Functions</div>
          <div className="mt-1.5 text-2xl font-bold text-white font-mono tabular-nums">
            {summary.total}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Active &amp; Running</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-400 font-mono tabular-nums">
            {summary.active}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Temporarily Disabled</div>
          <div className="mt-1.5 text-2xl font-bold text-amber-400 font-mono tabular-nums">
            {summary.disabled}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Deleted Archive</div>
          <div className="mt-1.5 text-2xl font-bold text-rose-400 font-mono tabular-nums">
            {summary.deleted}
          </div>
        </div>
      </section>

      {/* Main Workspace Split: Left Category Sidebar + Main Ordered Grid */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Category Sidebar (240px–260px on Desktop) */}
        <aside className="w-full lg:w-64 shrink-0 rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-1">
          <div className="px-3 py-2 text-xs font-semibold text-slate-400">
            Categories
          </div>

          <button
            type="button"
            onClick={() => {
              setCategoryFilter('ALL');
              if (statusFilter === 'DELETED') setStatusFilter('ALL_NON_DELETED');
            }}
            className={`w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors ${
              categoryFilter === 'ALL'
                ? 'bg-emerald-600/15 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <span>All Functions</span>
            <span className="font-mono tabular-nums text-slate-400">
              {functions.filter((f) => f.status !== 'DELETED').length}
            </span>
          </button>

          {(Object.keys(CATEGORY_LABELS) as AppFunctionCategory[]).map((cat) => {
            const count = functions.filter(
              (f) => f.category === cat && f.status !== 'DELETED',
            ).length;
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  if (statusFilter === 'DELETED') setStatusFilter('ALL_NON_DELETED');
                }}
                className={`w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors ${
                  active
                    ? 'bg-emerald-600/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{CATEGORY_LABELS[cat].en}</span>
                <span className="font-mono tabular-nums text-slate-400 shrink-0 ml-2">
                  {count}
                </span>
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setCategoryFilter('DELETED_ARCHIVE')}
              className={`w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors ${
                categoryFilter === 'DELETED_ARCHIVE'
                  ? 'bg-rose-600/15 text-rose-300 border border-rose-500/30'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>Deleted Archive</span>
              <span className="font-mono tabular-nums text-rose-400">
                {summary.deleted}
              </span>
            </button>
          </div>

          <div className="pt-3 mt-2 border-t border-slate-800 px-3 py-2 text-xs text-slate-400 space-y-1">
            <div className="font-medium text-slate-300">Operator</div>
            <div className="truncate">{user ? `${user.name} · ${user.role}` : 'Workspace Operator'}</div>
          </div>
        </aside>

        {/* Right Workspace: Filter Toolbar + Ordered Registry Table */}
        <section className="flex-1 w-full min-w-0 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search function name, Urdu label, or order..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {categoryFilter !== 'DELETED_ARCHIVE' && (
              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg shrink-0">
                {(
                  [
                    { id: 'ALL_NON_DELETED', label: 'All' },
                    { id: 'ACTIVE', label: 'Active' },
                    { id: 'DISABLED', label: 'Disabled' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === tab.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Loading Skeleton */}
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="h-16 rounded-lg bg-slate-950/60 border border-slate-800/60 animate-pulse"
                />
              ))}
            </div>
          ) : filteredFunctions.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <Layers className="w-8 h-8 text-slate-500 mx-auto" />
              <div className="text-sm font-semibold text-white">
                {categoryFilter === 'DELETED_ARCHIVE'
                  ? 'No Deleted Functions in Archive'
                  : 'No Functions Match This Filter'}
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {categoryFilter === 'DELETED_ARCHIVE'
                  ? 'Functions removed via the Delete action appear here so you can restore or permanently purge them.'
                  : 'Clear the search query or switch category filters to inspect other CricSphere functions.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setStatusFilter('ALL_NON_DELETED');
                }}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Show All Functions
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {filteredFunctions.map((fn) => {
                const isBusy = busyId === fn.id;
                const isDisabled = fn.status === 'DISABLED';
                const isDeleted = fn.status === 'DELETED';
                const globalIndex = functions.findIndex((x) => x.id === fn.id);
                const canMoveUp = globalIndex > 0 && !isDeleted;
                const canMoveDown = globalIndex >= 0 && globalIndex < functions.length - 1 && !isDeleted;

                return (
                  <div
                    key={fn.id}
                    className={`p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 transition-colors hover:bg-slate-800/35 ${
                      isDisabled ? 'opacity-85' : ''
                    }`}
                  >
                    {/* Left: Order Number + Reorder + Title + Description */}
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                        <span className="w-8 text-sm font-bold font-mono tabular-nums text-slate-400">
                          {String(fn.order).padStart(2, '0')}
                        </span>
                        {!isDeleted && (
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              disabled={!canMoveUp || isBusy}
                              onClick={() => handleReorder(fn, 'UP')}
                              title="Move Earlier in Order"
                              aria-label={`Move ${fn.name} up`}
                              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={!canMoveDown || isBusy}
                              onClick={() => handleReorder(fn, 'DOWN')}
                              title="Move Later in Order"
                              aria-label={`Move ${fn.name} down`}
                              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h3 className="text-sm sm:text-base font-semibold text-white">
                            {fn.name}
                          </h3>
                          <span className="text-xs text-slate-300" dir="rtl">
                            {fn.nameUrdu}
                          </span>
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed">
                          {fn.description}
                        </p>

                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 pt-0.5">
                          <span>{CATEGORY_LABELS[fn.category]?.en || fn.category}</span>
                          <span aria-hidden="true">·</span>
                          <span dir="rtl">{CATEGORY_LABELS[fn.category]?.ur}</span>
                          {fn.isProtectedCore && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-300 inline-flex items-center gap-1">
                                <Lock className="w-3 h-3" />
                                Protected Core
                              </span>
                            </>
                          )}
                          {isDisabled && fn.disabledReason && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300">
                                Paused Reason: {fn.disabledReason}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Semantic Status Label + Controls */}
                    <div className="flex flex-wrap items-center gap-3 shrink-0 justify-between xl:justify-end">
                      {/* Semantic State (Color + Explicit Text + Icon, zero pill borders) */}
                      <div className="text-xs font-medium flex items-center gap-1.5 min-w-[140px]">
                        {fn.status === 'ACTIVE' && (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span className="text-emerald-300">Active · فعال</span>
                          </>
                        )}
                        {fn.status === 'DISABLED' && (
                          <>
                            <PauseCircle className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="text-amber-300">Paused · عارضی بند</span>
                          </>
                        )}
                        {fn.status === 'DELETED' && (
                          <>
                            <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
                            <span className="text-rose-300">Deleted · حذف شدہ</span>
                          </>
                        )}
                      </div>

                      {/* Functional Controls */}
                      <div className="flex items-center gap-2 shrink-0">
                        {fn.status === 'ACTIVE' && fn.viewTarget && fn.viewTarget !== 'app_functions' && onOpenTarget && (
                          <button
                            type="button"
                            onClick={() => onOpenTarget(fn.viewTarget!)}
                            className="px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}

                        {!isDeleted ? (
                          <>
                            {fn.id !== 'fn_app_functions' && (
                              isDisabled ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleEnableFunction(fn)}
                                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
                                >
                                  <Power className="w-3.5 h-3.5" />
                                  <span>Enable · آن کریں</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setDisableReasonInput('');
                                    setPendingDisableFn(fn);
                                  }}
                                  className="px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-950/30 hover:bg-amber-900/50 disabled:opacity-50 text-amber-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
                                >
                                  <PauseCircle className="w-3.5 h-3.5" />
                                  <span>Disable · عارضی بند</span>
                                </button>
                              )
                            )}

                            {!fn.isProtectedCore && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setPendingDeleteFn({ fn, permanent: false })}
                                className="px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-950/30 hover:bg-rose-900/50 disabled:opacity-50 text-rose-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete · ڈیلیٹ</span>
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRestore(fn)}
                              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Restore · بحال کریں</span>
                            </button>

                            {!fn.isProtectedCore && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setPendingDeleteFn({ fn, permanent: true })}
                                className="px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-950/40 hover:bg-rose-900/60 disabled:opacity-50 text-rose-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Permanently</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modal 1: Temporarily Disable Confirmation */}
      {pendingDisableFn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <form
            onSubmit={handleConfirmDisable}
            className="w-full max-w-md rounded-xl bg-slate-900 border border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Temporarily Disable Function
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  "{pendingDisableFn.name}" ({pendingDisableFn.nameUrdu}) will be hidden from active menus and paused until re-enabled.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingDisableFn(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="disable-reason" className="block text-xs font-medium text-slate-300">
                Reason / Maintenance Note (Optional)
              </label>
              <input
                id="disable-reason"
                type="text"
                value={disableReasonInput}
                onChange={(e) => setDisableReasonInput(e.target.value)}
                placeholder="e.g., Scheduled maintenance, updating rules..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingDisableFn(null)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === pendingDisableFn.id}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
              >
                Confirm Disable
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Delete Confirmation */}
      {pendingDeleteFn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md rounded-xl bg-slate-900 border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  {pendingDeleteFn.permanent ? 'Permanently Delete Function' : 'Delete Function'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {pendingDeleteFn.permanent
                    ? `This will permanently remove "${pendingDeleteFn.fn.name}" from the registry. This cannot be undone.`
                    : `"${pendingDeleteFn.fn.name}" (${pendingDeleteFn.fn.nameUrdu}) will be deleted from the active app and moved to the Deleted Archive.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteFn(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteFn(null)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === pendingDeleteFn.fn.id}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
              >
                {pendingDeleteFn.permanent ? 'Delete Forever' : 'Move to Deleted'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Reset Order Confirmation */}
      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md rounded-xl bg-slate-900 border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Reset Default Function Order
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  This restores all 17 built-in CricSphere functions to their original sequential order (`01–17`) with every function set to Active.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === 'RESET_ALL'}
                onClick={handleResetAll}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Add Custom Function */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <form
            onSubmit={handleAddFunction}
            className="w-full max-w-lg rounded-xl bg-slate-900 border border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">Add App Function</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Register a new numbered capability into CricSphere&apos;s ordered control registry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="fn-name" className="block text-xs font-medium text-slate-300">
                  Function Name (English)
                </label>
                <input
                  id="fn-name"
                  required
                  minLength={2}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Ground Booking System"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="fn-name-ur" className="block text-xs font-medium text-slate-300">
                  Urdu Name (اردو نام)
                </label>
                <input
                  id="fn-name-ur"
                  dir="rtl"
                  value={newNameUrdu}
                  onChange={(e) => setNewNameUrdu(e.target.value)}
                  placeholder="مثلاً: گراؤنڈ بُکنگ سسٹم"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="fn-category" className="block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                id="fn-category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as AppFunctionCategory)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                {(Object.keys(CATEGORY_LABELS) as AppFunctionCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat].en} — {CATEGORY_LABELS[cat].ur}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="fn-desc" className="block text-xs font-medium text-slate-300">
                Description (English)
              </label>
              <input
                id="fn-desc"
                required
                minLength={4}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe what this module controls..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="fn-desc-ur" className="block text-xs font-medium text-slate-300">
                Urdu Description (تفصیل)
              </label>
              <input
                id="fn-desc-ur"
                dir="rtl"
                value={newDescUrdu}
                onChange={(e) => setNewDescUrdu(e.target.value)}
                placeholder="مختصر وضاحت..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === 'NEW_FUNCTION'}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
              >
                Save Function
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
