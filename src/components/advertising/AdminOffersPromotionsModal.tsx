import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Calendar,
  Percent,
  Coins,
  Tag,
  Users,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { AdOfferPromotion } from '../../types/advertisingTypes';
import { liveAdMarketplaceService } from '../../services/liveAdMarketplaceService';

interface AdminOffersPromotionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: any;
}

export const AdminOffersPromotionsModal: React.FC<AdminOffersPromotionsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [offers, setOffers] = useState<AdOfferPromotion[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [templates] = useState(() => liveAdMarketplaceService.getTemplates());

  const [newOffer, setNewOffer] = useState<Partial<AdOfferPromotion>>({
    title: '',
    titleUrdu: '',
    description: '',
    discountType: 'FREE',
    discountValue: 100,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
    targetAudience: 'ALL_USERS',
    active: true,
  });

  const loadOffers = async () => {
    try {
      const res = await fetch('/api/ads/offers');
      if (res.ok) {
        const data = await res.json();
        setOffers(data.offers || []);
      }
    } catch (e) {
      console.warn('Failed to load offers', e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadOffers();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOffer.title || !newOffer.startDate || !newOffer.endDate) return;

    try {
      const res = await fetch('/api/ads/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newOffer,
          startDate: new Date(newOffer.startDate!).toISOString(),
          endDate: new Date(newOffer.endDate!).toISOString(),
        }),
      });

      if (res.ok) {
        showToast('Promotion Offer Scheduled Successfully');
        setIsCreating(false);
        loadOffers();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to create offer.');
      }
    } catch (e: any) {
      alert(e.message || 'Error creating promotion offer.');
    }
  };

  const handleDeleteOffer = async (id: string) => {
    if (confirm('Are you sure you want to cancel and delete this promotional offer?')) {
      try {
        const res = await fetch(`/api/ads/offers/${id}`, { method: 'DELETE' });
        if (res.ok) {
          showToast('Offer deleted');
          loadOffers();
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center font-black">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-white text-base">Offers &amp; Promotions Engine</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Server-Side Expiration
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Schedule coin discounts, free airtime launches, and audience targeting. Device clock is never trusted.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Toast */}
        {statusMsg && (
          <div className="px-5 py-2 bg-emerald-950/80 border-b border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <span className="text-xs text-slate-300 font-bold">
            {offers.length} Active Promotions Scheduled
          </span>

          <button
            onClick={() => setIsCreating(!isCreating)}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-950 font-black text-xs transition flex items-center gap-1.5 shadow"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isCreating ? 'Cancel' : 'Schedule New Offer'}</span>
          </button>
        </div>

        {/* Body Container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isCreating && (
            <form onSubmit={handleCreateOffer} className="p-5 rounded-3xl bg-slate-950/80 border border-emerald-500/40 space-y-3.5">
              <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Create New Promotion / Discount Campaign</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Offer Title (English)</label>
                  <input
                    type="text"
                    value={newOffer.title || ''}
                    onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })}
                    required
                    placeholder="e.g. PCB Cup Final 50% Off Flash Sale"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Offer Title (Urdu)</label>
                  <input
                    type="text"
                    value={newOffer.titleUrdu || ''}
                    onChange={(e) => setNewOffer({ ...newOffer, titleUrdu: e.target.value })}
                    dir="rtl"
                    placeholder="مثلاً: فائنل میچ پر خصوصی 50 فیصد رعایت"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Discount Structure</label>
                  <select
                    value={newOffer.discountType}
                    onChange={(e) => setNewOffer({ ...newOffer, discountType: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="FREE">FREE (100% Off)</option>
                    <option value="PERCENTAGE_DISCOUNT">PERCENTAGE DISCOUNT (%)</option>
                    <option value="COIN_PRICE">FIXED COIN PRICE</option>
                    <option value="SPECIAL_PRICE">SPECIAL PRICE</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">
                    Discount Value {newOffer.discountType === 'PERCENTAGE_DISCOUNT' ? '(%)' : '(Coins)'}
                  </label>
                  <input
                    type="number"
                    value={newOffer.discountValue || 0}
                    onChange={(e) => setNewOffer({ ...newOffer, discountValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Start Date</label>
                  <input
                    type="date"
                    value={newOffer.startDate}
                    onChange={(e) => setNewOffer({ ...newOffer, startDate: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">End Date (Auto Restores Default)</label>
                  <input
                    type="date"
                    value={newOffer.endDate}
                    onChange={(e) => setNewOffer({ ...newOffer, endDate: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Target Audience (Requirement 6)</label>
                  <select
                    value={newOffer.targetAudience}
                    onChange={(e) => setNewOffer({ ...newOffer, targetAudience: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="ALL_USERS">All Users</option>
                    <option value="NEW_USERS">New Users Only</option>
                    <option value="VERIFIED_USERS">Phone-Verified Users</option>
                    <option value="BUSINESS_USERS">Business / Sponsor Accounts</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Target Template (Optional)</label>
                  <select
                    value={newOffer.templateId || ''}
                    onChange={(e) => setNewOffer({ ...newOffer, templateId: e.target.value || undefined })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="">All Catalog Templates</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-black"
                >
                  Confirm &amp; Schedule Promotion
                </button>
              </div>
            </form>
          )}

          {/* List of Offers */}
          <div className="space-y-3">
            {offers.length === 0 ? (
              <div className="p-8 text-center bg-slate-950/60 border border-slate-800 rounded-3xl text-slate-400 text-xs">
                No active promotional offers currently scheduled.
              </div>
            ) : (
              offers.map((off) => (
                <div
                  key={off.id}
                  className="p-4 rounded-3xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40">
                        {off.discountType}
                      </span>
                      <span className="text-xs font-black text-amber-400 font-mono">
                        {off.discountType === 'FREE' ? '100% OFF (FREE)' : `${off.discountValue} ${off.discountType === 'PERCENTAGE_DISCOUNT' ? '%' : 'Coins'}`}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        • Target: {off.targetAudience}
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-white">{off.title}</h4>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{off.description}</p>

                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono pt-1">
                      <Calendar className="w-3 h-3 text-cyan-400" />
                      <span>{new Date(off.startDate).toLocaleDateString()} to {new Date(off.endDate).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                      Active
                    </span>
                    <button
                      onClick={() => handleDeleteOffer(off.id)}
                      className="p-2 rounded-xl text-rose-400 hover:bg-rose-950/40 transition"
                      title="Delete Offer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
