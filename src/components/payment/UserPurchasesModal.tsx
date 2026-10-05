import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  ShoppingBag,
  Receipt,
  X,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Download,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { PaymentOrder, UserSubscription, UserEntitlement, UserAccount } from '../../types';
import { paymentService } from '../../services/paymentService';

interface UserPurchasesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  onOpenCheckout?: () => void;
}

export const UserPurchasesModal: React.FC<UserPurchasesModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onOpenCheckout,
}) => {
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [entitlements, setEntitlements] = useState<UserEntitlement[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<PaymentOrder | null>(null);

  // Refund request state
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundMessage, setRefundMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [hist, subs, ents] = await Promise.all([
        paymentService.getUserHistory(),
        paymentService.getUserSubscriptions(),
        paymentService.getUserEntitlements(),
      ]);
      setOrders(hist);
      setSubscriptions(subs);
      setEntitlements(ents);
    } catch (e) {
      console.warn('Failed to load user purchases', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async (subId: string) => {
    if (!confirm('Are you sure you want to cancel auto-renewal for this subscription? Access will remain until the end of your billing cycle.')) return;
    try {
      await paymentService.cancelSubscription(subId);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel subscription.');
    }
  };

  const handleRequestRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundOrderId || !refundReason.trim()) return;
    setRefundSubmitting(true);
    setRefundMessage(null);
    try {
      await paymentService.requestRefund(refundOrderId, refundReason.trim());
      setRefundMessage('Refund request submitted successfully for administrative review.');
      setTimeout(() => {
        setRefundOrderId(null);
        setRefundReason('');
        setRefundMessage(null);
        loadData();
      }, 2000);
    } catch (err: any) {
      alert(err.message || 'Failed to submit refund request.');
    } finally {
      setRefundSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-white">
                Payments &amp; Active Subscriptions
              </h3>
              <p className="text-xs text-slate-400">
                Purchases, invoices, auto-renewals &amp; feature entitlements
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
          {/* Active Subscriptions Card */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-xs text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Active Plans &amp; Subscriptions
              </h4>
              {onOpenCheckout && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenCheckout();
                  }}
                  className="text-xs text-cyan-400 hover:underline font-bold"
                >
                  + Upgrade Plan
                </button>
              )}
            </div>

            {subscriptions.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-sm text-white">{sub.planName}</span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          {sub.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Rs. {sub.amount.toLocaleString()} / {sub.billingInterval}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Renews / Valid through: {new Date(sub.currentPeriodEnd).toLocaleDateString()}
                      </div>
                    </div>

                    {sub.autoRenew ? (
                      <button
                        onClick={() => handleCancelSubscription(sub.id)}
                        className="py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-rose-950/40 hover:text-rose-300 border border-slate-700 text-slate-400 text-xs font-semibold transition"
                      >
                        Cancel Auto-Renew
                      </button>
                    ) : (
                      <div className="text-[11px] text-amber-400 font-semibold">
                        Auto-renew cancelled (active until period end)
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-800/60 text-center text-xs text-slate-500">
                No active recurring subscriptions found. You are currently on the free cricket tier.
              </div>
            )}
          </div>

          {/* Active Entitlements List */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-xs text-slate-300 uppercase tracking-wider">
              Activated Feature Entitlements
            </h4>

            {entitlements.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {entitlements.map((ent) => (
                  <div
                    key={ent.id}
                    className="p-3 rounded-xl bg-slate-950/80 border border-emerald-500/30 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-white">{ent.planName || ent.entitlementKey}</div>
                      <div className="text-[10px] text-emerald-400 font-mono">
                        {ent.expiresAt ? `Valid till ${new Date(ent.expiresAt).toLocaleDateString()}` : 'Lifetime Access'}
                      </div>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/60 text-xs text-slate-500 text-center">
                No premium feature entitlements currently active.
              </div>
            )}
          </div>

          {/* Transaction & Order History */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-xs text-slate-300 uppercase tracking-wider">
              Purchase History &amp; Invoices
            </h4>

            <div className="space-y-2">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{ord.productName}</span>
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
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center gap-2">
                      <span>Order: <strong className="font-mono">{ord.id}</strong></span>
                      <span>•</span>
                      <span>{new Date(ord.createdAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span>{ord.provider}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <span className="font-bold text-white text-sm">
                      Rs. {ord.amount.toLocaleString()} PKR
                    </span>

                    <button
                      onClick={() => setSelectedReceiptOrder(ord)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                    >
                      Receipt
                    </button>

                    {ord.status === 'PAID' && (
                      <button
                        onClick={() => {
                          setRefundOrderId(ord.id);
                          setRefundReason('');
                          setRefundMessage(null);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-rose-950/40 hover:text-rose-300 border border-slate-700 text-slate-400 text-xs transition"
                        title="Request refund"
                      >
                        Refund
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {orders.length === 0 && (
                <div className="p-6 rounded-2xl bg-slate-950/40 border border-slate-800/60 text-center text-xs text-slate-500">
                  No previous transactions found.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Refund Request Drawer */}
        {refundOrderId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h4 className="font-bold text-sm text-white">Request Order Refund</h4>
                <button
                  onClick={() => setRefundOrderId(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {refundMessage ? (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{refundMessage}</span>
                </div>
              ) : (
                <form onSubmit={handleRequestRefund} className="space-y-3 text-xs">
                  <p className="text-slate-300">
                    Order Reference: <strong className="font-mono text-white">{refundOrderId}</strong>
                  </p>
                  <div>
                    <label className="block text-slate-400 mb-1">Reason for Refund Request</label>
                    <textarea
                      required
                      rows={3}
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="Please specify why you are requesting a refund..."
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-rose-400"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setRefundOrderId(null)}
                      className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={refundSubmitting}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold"
                    >
                      {refundSubmitting ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Digital Receipt Modal */}
        {selectedReceiptOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4 shadow-2xl text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-emerald-400" />
                  <span className="font-extrabold text-white text-sm">CricSphere Official Receipt</span>
                </div>
                <button
                  onClick={() => setSelectedReceiptOrder(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 p-4 bg-slate-950 rounded-2xl border border-slate-800">
                <div className="flex justify-between text-slate-400">
                  <span>Receipt ID</span>
                  <span className="font-mono text-white">{selectedReceiptOrder.id}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Product</span>
                  <span className="font-bold text-white">{selectedReceiptOrder.productName}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Date &amp; Time</span>
                  <span>{new Date(selectedReceiptOrder.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Gateway Provider</span>
                  <span className="text-white font-semibold">{selectedReceiptOrder.provider}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Transaction ID</span>
                  <span className="font-mono text-emerald-400">
                    {selectedReceiptOrder.providerTransactionId || 'PK_TXN_VERIFIED'}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between text-sm">
                  <span className="font-bold text-white">Total Amount</span>
                  <span className="font-extrabold text-emerald-400">
                    Rs. {selectedReceiptOrder.amount.toLocaleString()} PKR
                  </span>
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-500">
                Issued by CricSphere Technologies (Pvt) Ltd • All Rights Reserved
              </div>

              <button
                onClick={() => setSelectedReceiptOrder(null)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold"
              >
                Close Receipt
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
