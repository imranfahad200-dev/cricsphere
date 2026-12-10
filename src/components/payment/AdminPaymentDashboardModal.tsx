import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  X,
  Search,
  Filter,
  ShieldAlert,
  Loader2,
  Lock,
  ArrowUpRight,
  RotateCcw,
  RefreshCw,
  Users,
} from 'lucide-react';
import { PaymentOrder, RefundRecord, PaymentGatewaySettings, UserAccount } from '../../types';
import { paymentService } from '../../services/paymentService';
import { StepUpAuthModal } from '../security/StepUpAuthModal';

interface AdminPaymentDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
}

export const AdminPaymentDashboardModal: React.FC<AdminPaymentDashboardModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [overview, setOverview] = useState<any>(null);
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionBanner, setActionBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Step-Up Modal State
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpAction, setStepUpAction] = useState<{
    title: string;
    description: string;
    callback: (token: string) => void;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadOverview();
      loadTransactions();
    }
  }, [isOpen]);

  const loadOverview = async () => {
    try {
      const data = await paymentService.getAdminOverview();
      setOverview(data);
    } catch (e) {
      console.warn('Failed to load payment overview', e);
    }
  };

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const data = await paymentService.getAdminTransactions({
        status: statusFilter,
        search: searchQuery,
      });
      setOrders(data.orders);
      setRefunds(data.refunds);
    } catch (e) {
      console.warn('Failed to load transactions', e);
    } finally {
      setLoading(false);
    }
  };

  const triggerStepUp = (title: string, description: string, callback: (token: string) => void) => {
    setStepUpAction({ title, description, callback });
    setStepUpOpen(true);
  };

  const handleApproveRefund = (refundId: string) => {
    triggerStepUp(
      'Approve Financial Refund',
      `Execute refund ${refundId} and revoke associated feature entitlement.`,
      async (stepUpToken) => {
        try {
          await paymentService.approveRefund(refundId, stepUpToken);
          setActionBanner({ type: 'success', text: 'Refund executed successfully.' });
          loadOverview();
          loadTransactions();
        } catch (err: any) {
          setActionBanner({ type: 'error', text: err.message || 'Refund approval failed.' });
        }
      }
    );
  };

  const handleToggleGatewayMode = () => {
    if (!overview?.settings) return;
    const newMode = overview.settings.mode === 'SANDBOX' ? 'LIVE' : 'SANDBOX';
    triggerStepUp(
      'Modify Payment Gateway Mode',
      `Switch payment processing gateway mode to ${newMode}.`,
      async (stepUpToken) => {
        try {
          await paymentService.updatePaymentSettings(
            { mode: newMode as any },
            stepUpToken
          );
          setActionBanner({ type: 'success', text: `Payment gateway switched to ${newMode}.` });
          loadOverview();
        } catch (err: any) {
          setActionBanner({ type: 'error', text: err.message || 'Failed to update gateway mode.' });
        }
      }
    );
  };

  if (!isOpen) return null;

  const metrics = overview?.metrics;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-5xl bg-slate-900 border border-amber-500/40 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150">
        {/* Top Gold Strip */}
        <div className="h-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600" />

        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-white">
                  App Admin Payment &amp; Revenue Center
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Privileged
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Financial transaction audit, Pakistani gateways &amp; automated entitlement reconciliation
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          {actionBanner && (
            <div
              className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
                actionBanner.type === 'success'
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {actionBanner.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{actionBanner.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="text-slate-400 hover:text-white p-1 rounded"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-xs text-slate-400">Total Volume</div>
              <div className="text-xl font-black text-white">
                Rs. {(metrics?.totalVolumePKR || 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-emerald-400">
                {metrics?.paidCount || 0} Successful Txns
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-xs text-slate-400">Pending Orders</div>
              <div className="text-xl font-black text-amber-400">
                {metrics?.pendingCount || 0}
              </div>
              <div className="text-[10px] text-slate-500">Checkout in-progress</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-xs text-slate-400">Active Subscriptions</div>
              <div className="text-xl font-black text-cyan-400">
                {metrics?.activeSubscriptionsCount || 0}
              </div>
              <div className="text-[10px] text-slate-500">Auto-renewing members</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-xs text-slate-400">Pending Refunds</div>
              <div className="text-xl font-black text-purple-400">
                {metrics?.activeRefundRequests || 0}
              </div>
              <div className="text-[10px] text-slate-500">Requires Step-Up review</div>
            </div>
          </div>

          {/* Gateway Status & Controls */}
          <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="font-bold text-white flex items-center gap-2">
                <span>Active Payment Gateways:</span>
                <span className="text-emerald-400 font-semibold">JazzCash, Easypaisa, Raast Bank, Cards</span>
              </div>
              <div className="text-slate-400">
                Gateway Mode: <strong className="text-amber-400">{overview?.settings?.mode || 'SANDBOX'}</strong>
              </div>
            </div>

            <button
              onClick={handleToggleGatewayMode}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold transition flex items-center gap-1.5 self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Toggle Sandbox / Live (Requires Step-Up)</span>
            </button>
          </div>

          {/* Pending Refund Requests (if any) */}
          {refunds.filter((r) => r.status === 'REQUESTED').length > 0 && (
            <div className="space-y-3 p-4 rounded-2xl bg-rose-950/20 border border-rose-500/40">
              <h4 className="font-bold text-xs text-rose-300 uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Pending Refund Approvals
              </h4>

              <div className="space-y-2">
                {refunds
                  .filter((r) => r.status === 'REQUESTED')
                  .map((ref) => (
                    <div
                      key={ref.id}
                      className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">
                          Rs. {ref.amount.toLocaleString()} PKR — Order {ref.orderId}
                        </div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          Reason: &ldquo;{ref.reason}&rdquo; • User: {ref.userId}
                        </div>
                      </div>

                      <button
                        onClick={() => handleApproveRefund(ref.id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition shadow"
                      >
                        Approve Refund (Step-Up)
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Transactions Filter Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') loadTransactions();
                }}
                placeholder="Search by order ID, user, transaction, product..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setTimeout(loadTransactions, 100);
                }}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 text-xs focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
                <option value="FAILED">FAILED</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>

              <button
                onClick={loadTransactions}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Orders Table */}
          <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/80">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400">
                  <tr>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Product</th>
                    <th className="p-3">User &amp; Contact</th>
                    <th className="p-3">Gateway</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-900/50 transition">
                      <td className="p-3 font-mono text-white font-bold">{ord.id}</td>
                      <td className="p-3 font-semibold text-slate-200">{ord.productName}</td>
                      <td className="p-3">
                        <div className="truncate max-w-[140px] text-white">{ord.userEmail || ord.userId}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{ord.userPhone}</div>
                      </td>
                      <td className="p-3 font-medium text-slate-300">{ord.provider}</td>
                      <td className="p-3 font-extrabold text-white">
                        Rs. {ord.amount.toLocaleString()} PKR
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase ${
                            ord.status === 'PAID'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : ord.status === 'REFUNDED'
                              ? 'bg-purple-950 text-purple-300 border border-purple-800'
                              : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td className="p-3 text-[10px] text-slate-500 whitespace-nowrap">
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}

                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-500">
                        No transactions found matching your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Step-Up Authentication Modal */}
      {stepUpOpen && stepUpAction && (
        <StepUpAuthModal
          isOpen={stepUpOpen}
          onClose={() => setStepUpOpen(false)}
          onSuccess={(token) => {
            setStepUpOpen(false);
            stepUpAction.callback(token);
          }}
          actionTitle={stepUpAction.title}
          actionDescription={stepUpAction.description}
        />
      )}
    </div>
  );
};
