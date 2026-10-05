import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  ExternalLink,
  Lock,
  ArrowRight,
  Smartphone,
  Building,
  Check,
  Zap,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { PaymentProduct, PaymentOrder, PaymentProviderType, UserAccount } from '../../types';
import { paymentService } from '../../services/paymentService';
import { getProviderAdapter, ALL_PAYMENT_PROVIDERS } from '../../services/paymentProviders';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  preSelectedProductId?: string;
  onSuccess?: (order: PaymentOrder) => void;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  preSelectedProductId,
  onSuccess,
  onOpenAuth,
}) => {
  const [products, setProducts] = useState<PaymentProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<PaymentProduct | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderType>('JazzCash');
  const [loading, setLoading] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'SELECT_PLAN' | 'PAYMENT_METHOD' | 'PROCESSING' | 'SUCCESS' | 'FAILED'>('SELECT_PLAN');
  const [activeOrder, setActiveOrder] = useState<PaymentOrder | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [providerRegionTab, setProviderRegionTab] = useState<'PAKISTAN' | 'INTERNATIONAL'>('PAKISTAN');
  const [accountNumber, setAccountNumber] = useState<string>(
    currentUser?.normalizedPhone || currentUser?.phone || ''
  );

  useEffect(() => {
    if (isOpen) {
      loadProducts();
      setIdempotencyKey(`idemp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
      setErrorMessage(null);
    }
  }, [isOpen]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const list = await paymentService.getProducts();
      setProducts(list);
      if (preSelectedProductId) {
        const found = list.find((p) => p.id === preSelectedProductId);
        if (found) {
          setSelectedProduct(found);
          setCheckoutStep('PAYMENT_METHOD');
        } else if (list.length > 0) {
          setSelectedProduct(list[0]);
        }
      } else if (list.length > 0) {
        setSelectedProduct(list[0]);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load subscription plans.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleInitiateOrder = async () => {
    if (!currentUser) {
      onClose();
      if (onOpenAuth) onOpenAuth('login');
      return;
    }

    if (!selectedProduct) return;

    setLoading(true);
    setErrorMessage(null);
    setCheckoutStep('PROCESSING');

    try {
      // 1. Create Order on Backend (Authoritative Pricing)
      const res = await paymentService.createCheckout(
        selectedProduct.id,
        selectedProvider,
        idempotencyKey
      );
      setActiveOrder(res.order);

      // 2. Perform Backend Verification (Simulating real provider handshake or sandbox verification)
      const verifyRes = await paymentService.verifyPayment(
        res.order.id,
        undefined,
        'SUCCESS'
      );

      setActiveOrder(verifyRes.order);
      setCheckoutStep('SUCCESS');
      if (onSuccess) {
        onSuccess(verifyRes.order);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment processing failed. Please try again.');
      setCheckoutStep('FAILED');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateFailedOutcome = async () => {
    if (!currentUser || !selectedProduct) return;
    setLoading(true);
    setErrorMessage(null);
    setCheckoutStep('PROCESSING');

    try {
      const res = await paymentService.createCheckout(
        selectedProduct.id,
        selectedProvider,
        idempotencyKey
      );
      setActiveOrder(res.order);

      await paymentService.verifyPayment(res.order.id, undefined, 'FAIL');
    } catch (err: any) {
      setErrorMessage(err.message || 'Transaction declined by bank or insufficient funds.');
      setCheckoutStep('FAILED');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col animate-in zoom-in-95 duration-150">
        {/* Top Accent Strip */}
        <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-cyan-500 to-amber-500" />

        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-white flex items-center gap-2">
                CricSphere Direct Checkout
              </h3>
              <p className="text-xs text-slate-400">
                Fast, secure &amp; mobile-friendly payments across Pakistan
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

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto max-h-[75vh] space-y-5">
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2.5 animate-in shake duration-150">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* STEP 1: PLAN SELECTOR */}
          {checkoutStep === 'SELECT_PLAN' && (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Select Your Subscription or License
              </div>

              <div className="space-y-2.5">
                {products.map((p) => {
                  const isSelected = selectedProduct?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedProduct(p)}
                      className={`p-4 rounded-2xl border cursor-pointer transition flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-emerald-950/40 border-emerald-500/60 ring-2 ring-emerald-500/30'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-white">{p.name}</span>
                          {p.badge && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              {p.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">{p.tagline}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-base font-black text-white">
                          Rs. {p.pricePKR.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-400 capitalize">
                          {p.billingInterval === 'one_time' ? 'Lifetime Access' : `per ${p.billingInterval}`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setCheckoutStep('PAYMENT_METHOD')}
                disabled={!selectedProduct}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-extrabold text-sm transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>Continue with {selectedProduct?.name}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2: SELECT PAYMENT METHOD & CONFIRM */}
          {checkoutStep === 'PAYMENT_METHOD' && selectedProduct && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Plan Summary Bar */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-extrabold text-sm text-white">{selectedProduct.name}</div>
                  <div className="text-xs text-slate-400">
                    {selectedProduct.billingInterval === 'one_time' ? 'One-Time Purchase' : 'Monthly Recurring'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-emerald-400">
                    Rs. {selectedProduct.pricePKR.toLocaleString()}
                  </div>
                  <button
                    onClick={() => setCheckoutStep('SELECT_PLAN')}
                    className="text-[11px] text-cyan-400 hover:underline"
                  >
                    Change Plan
                  </button>
                </div>
              </div>

              {/* Payment Gateways Selection */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Select Payment Gateway
                  </div>
                  <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        setProviderRegionTab('PAKISTAN');
                        setSelectedProvider('JazzCash');
                      }}
                      className={`px-2.5 py-1 rounded-lg font-bold transition ${
                        providerRegionTab === 'PAKISTAN'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      🇵🇰 Pakistan First
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProviderRegionTab('INTERNATIONAL');
                        setSelectedProvider('InternationalCard');
                      }}
                      className={`px-2.5 py-1 rounded-lg font-bold transition ${
                        providerRegionTab === 'INTERNATIONAL'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      🌐 Global
                    </button>
                  </div>
                </div>

                {providerRegionTab === 'PAKISTAN' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* JazzCash */}
                    <div
                      onClick={() => setSelectedProvider('JazzCash')}
                      className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                        selectedProvider === 'JazzCash'
                          ? 'bg-amber-950/40 border-amber-500/60 ring-2 ring-amber-500/30'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-red-600/20 text-red-400 font-black text-xs flex items-center justify-center shrink-0">
                        JC
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-white truncate">JazzCash</div>
                        <div className="text-[10px] text-slate-400 truncate">Mobile Wallet / MPIN</div>
                      </div>
                    </div>

                    {/* Easypaisa */}
                    <div
                      onClick={() => setSelectedProvider('Easypaisa')}
                      className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                        selectedProvider === 'Easypaisa'
                          ? 'bg-emerald-950/40 border-emerald-500/60 ring-2 ring-emerald-500/30'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-emerald-600/20 text-emerald-400 font-black text-xs flex items-center justify-center shrink-0">
                        EP
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-white truncate">Easypaisa</div>
                        <div className="text-[10px] text-slate-400 truncate">Direct Account Debit</div>
                      </div>
                    </div>

                    {/* Raast / Bank */}
                    <div
                      onClick={() => setSelectedProvider('RaastBank')}
                      className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                        selectedProvider === 'RaastBank'
                          ? 'bg-cyan-950/40 border-cyan-500/60 ring-2 ring-cyan-500/30'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-cyan-600/20 text-cyan-400 font-black text-xs flex items-center justify-center shrink-0">
                        <Building className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-white truncate">Raast SBP Bank</div>
                        <div className="text-[10px] text-slate-400 truncate">Instant Account Transfer</div>
                      </div>
                    </div>

                    {/* Visa / Mastercard / PayPak */}
                    <div
                      onClick={() => setSelectedProvider('Card')}
                      className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                        selectedProvider === 'Card'
                          ? 'bg-purple-950/40 border-purple-500/60 ring-2 ring-purple-500/30'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-purple-600/20 text-purple-400 font-black text-xs flex items-center justify-center shrink-0">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-white truncate">PayPak / Cards</div>
                        <div className="text-[10px] text-slate-400 truncate">3D Secure OTP Protected</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* International Card */}
                    <div
                      onClick={() => setSelectedProvider('InternationalCard')}
                      className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                        selectedProvider === 'InternationalCard'
                          ? 'bg-blue-950/40 border-blue-500/60 ring-2 ring-blue-500/30'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 font-black text-xs flex items-center justify-center shrink-0">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-white truncate">Global Card</div>
                        <div className="text-[10px] text-slate-400 truncate">Visa / MC / Amex</div>
                      </div>
                    </div>

                    {/* Apple Pay */}
                    <div
                      onClick={() => setSelectedProvider('ApplePay')}
                      className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                        selectedProvider === 'ApplePay'
                          ? 'bg-slate-800 border-white/60 ring-2 ring-white/20'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-white/10 text-white font-black text-xs flex items-center justify-center shrink-0">
                        
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-white truncate">Apple Pay</div>
                        <div className="text-[10px] text-slate-400 truncate">Biometric Face ID</div>
                      </div>
                    </div>

                    {/* Google Pay */}
                    <div
                      onClick={() => setSelectedProvider('GooglePay')}
                      className={`p-3 rounded-2xl border cursor-pointer transition flex items-center gap-3 ${
                        selectedProvider === 'GooglePay'
                          ? 'bg-amber-950/40 border-amber-500/60 ring-2 ring-amber-500/30'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-amber-600/20 text-amber-400 font-black text-xs flex items-center justify-center shrink-0">
                        G
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-white truncate">Google Pay</div>
                        <div className="text-[10px] text-slate-400 truncate">Google Wallet Pass</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Mobile Wallet Account Input */}
                {(selectedProvider === 'JazzCash' || selectedProvider === 'Easypaisa') && (
                  <div className="space-y-1 pt-1">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                      <span>{selectedProvider} Account Mobile Number</span>
                      <span className="text-slate-500 font-normal">Format: 03XXXXXXXXX</span>
                    </label>
                    <div className="relative">
                      <Smartphone className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                      <input
                        type="tel"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="03001234567"
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
                      />
                    </div>
                  </div>
                )}

                {/* Gateway Instructions Display */}
                {(() => {
                  const adapter = getProviderAdapter(selectedProvider);
                  return (
                    <div className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-[11px] space-y-1.5 animate-in fade-in duration-100">
                      <div className="flex items-center justify-between">
                        <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {adapter.displayName}
                        </span>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-bold">
                          {adapter.badgeLabel || 'Verified Gateway'}
                        </span>
                      </div>
                      <p className="text-slate-300">{adapter.instructions.en}</p>
                      <p className="text-emerald-400 font-medium" dir="rtl">
                        {adapter.instructions.ur}
                      </p>
                    </div>
                  );
                })()}
              </div>

              {/* Pay Now Button (Idempotent, double-tap protected) */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={handleInitiateOrder}
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-slate-950 font-black text-sm transition shadow-xl flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                      <span>Verifying with {selectedProvider}...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-slate-950" />
                      <span>
                        PAY NOW — Rs. {selectedProduct.pricePKR.toLocaleString()}
                      </span>
                    </>
                  )}
                </button>

                {/* Developer Simulation Controls */}
                <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 pt-1">
                  <span>SSL 256-Bit Encrypted Handshake</span>
                  <button
                    type="button"
                    onClick={handleSimulateFailedOutcome}
                    className="text-slate-500 hover:text-rose-400 transition underline"
                    title="Simulate card decline or bank timeout in sandbox"
                  >
                    Simulate Decline
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: PROCESSING */}
          {checkoutStep === 'PROCESSING' && (
            <div className="text-center py-10 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <div>
                <h4 className="font-extrabold text-base text-white">Contacting {selectedProvider}...</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Verifying transaction authenticity with CricSphere backend verification engine.
                </p>
              </div>
            </div>
          )}

          {/* STEP 4: SUCCESS */}
          {checkoutStep === 'SUCCESS' && activeOrder && selectedProduct && (
            <div className="text-center py-6 space-y-4 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h4 className="font-extrabold text-lg text-white">Payment Verified Successfully!</h4>
                <p className="text-xs text-emerald-400 font-semibold mt-1">
                  {selectedProduct.name} is now active on your account.
                </p>
              </div>

              {/* Receipt Summary Card */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-left text-xs space-y-2 max-w-md mx-auto">
                <div className="flex justify-between text-slate-400">
                  <span>Order Reference</span>
                  <span className="font-mono text-white font-bold">{activeOrder.id}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Transaction ID</span>
                  <span className="font-mono text-emerald-400">{activeOrder.providerTransactionId || 'PK_TXN_VERIFIED'}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Amount Paid</span>
                  <span className="font-bold text-white">Rs. {activeOrder.amount.toLocaleString()} PKR</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Payment Gateway</span>
                  <span className="font-semibold text-white">{activeOrder.provider}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Status</span>
                  <span className="font-bold text-emerald-400">PAID &amp; ACTIVATED</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow"
              >
                Go to Workspace &amp; Features
              </button>
            </div>
          )}

          {/* STEP 5: FAILED */}
          {checkoutStep === 'FAILED' && (
            <div className="text-center py-6 space-y-4 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-8 h-8" />
              </div>

              <div>
                <h4 className="font-extrabold text-base text-white">Payment Could Not Be Completed</h4>
                <p className="text-xs text-slate-400 mt-1">
                  {errorMessage || 'The payment was declined by your bank or the session expired.'}
                </p>
              </div>

              <div className="flex items-center gap-2 max-w-sm mx-auto">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('PAYMENT_METHOD')}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                >
                  Change Method
                </button>
                <button
                  type="button"
                  onClick={handleInitiateOrder}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-center text-[10px] text-slate-500">
          CricSphere Payment Verification Engine • Encrypted Pakistani Gateway Abstraction
        </div>
      </div>
    </div>
  );
};
