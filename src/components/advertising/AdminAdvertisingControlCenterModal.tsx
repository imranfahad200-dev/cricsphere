import React, { useState, useEffect } from 'react';
import {
  X,
  Radio,
  Tv,
  Coins,
  ShieldCheck,
  Tag,
  Palette,
  Eye,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Plus,
  Edit2,
  Copy,
  Trash2,
  Archive,
  Search,
  Filter,
  Calendar,
  Layers,
  Settings,
  Clock,
  ArrowUpRight,
  User,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Percent,
  Play,
  Pause,
  AlertOctagon,
  RefreshCw,
  Sliders,
  DollarSign,
  Sparkles,
} from 'lucide-react';
import {
  CreativeTemplate,
  CreativeThemeOption,
  AdOfferPromotion,
  AdvertisingCampaign,
  AdAuditLog,
  AdSystemSettings,
  AdminAdvertisingMetrics,
} from '../../types/advertisingTypes';
import {
  liveAdMarketplaceService,
  CREATIVE_THEMES,
} from '../../services/liveAdMarketplaceService';
import { authService } from '../../services/authService';

interface AdminAdvertisingControlCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: any;
}

export type AdminAdSection =
  | 'OVERVIEW'
  | 'TEMPLATES'
  | 'THEMES'
  | 'OFFERS'
  | 'CAMPAIGNS'
  | 'LIVE_CAMPAIGNS'
  | 'PENDING_REVIEWS'
  | 'REVENUE'
  | 'DELIVERY'
  | 'REJECTED'
  | 'REFUNDS'
  | 'SETTINGS'
  | 'AUDIT_LOGS';

export const AdminAdvertisingControlCenterModal: React.FC<AdminAdvertisingControlCenterModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [activeSection, setActiveSection] = useState<AdminAdSection>('OVERVIEW');
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Data states
  const [metrics, setMetrics] = useState<AdminAdvertisingMetrics | null>(null);
  const [templateUsage, setTemplateUsage] = useState<Record<string, number>>({});
  const [campaigns, setCampaigns] = useState<AdvertisingCampaign[]>([]);
  const [offers, setOffers] = useState<AdOfferPromotion[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdAuditLog[]>([]);
  const [settings, setSettings] = useState<AdSystemSettings | null>(null);
  const [templates, setTemplates] = useState<CreativeTemplate[]>(() =>
    liveAdMarketplaceService.getTemplates()
  );

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [campaignStatusFilter, setCampaignStatusFilter] = useState<string>('ALL');
  const [auditTypeFilter, setAuditTypeFilter] = useState<string>('ALL');

  // Multi-Feature Offer Creator State (Requirement 3)
  const [batchOffer, setBatchOffer] = useState({
    title: '',
    titleUrdu: '',
    description: '',
    selectedTemplateIds: [] as string[],
    discountType: 'FREE' as any,
    discountValue: 100,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
  });

  // Manual Refund Modal State
  const [refundModal, setRefundModal] = useState<{
    isOpen: boolean;
    campaign?: AdvertisingCampaign;
    amount: number;
    reason: string;
  }>({
    isOpen: false,
    amount: 150,
    reason: 'Goodwill compensation for broadcast delay',
  });

  // Rejection modal
  const [rejectModal, setRejectModal] = useState<{
    isOpen: boolean;
    campaignId?: string;
    reason: string;
  }>({
    isOpen: false,
    reason: 'Creative text violates safety guidelines or PCB sponsor policy.',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getAdminHeaders = (withJson = false): Record<string, string> => {
    const token = authService.getToken();
    return {
      ...(withJson ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const authHeaders = getAdminHeaders(false);

      // 1. Overview metrics
      const ovRes = await fetch('/api/ads/admin/overview', { headers: authHeaders });
      if (ovRes.ok) {
        const ovData = await ovRes.json();
        setMetrics(ovData.metrics);
        setTemplateUsage(ovData.templateUsage || {});
        if (ovData.settings) setSettings(ovData.settings);
      }

      // 2. Campaigns
      const campRes = await fetch('/api/ads/campaigns', { headers: authHeaders });
      if (campRes.ok) {
        const campData = await campRes.json();
        setCampaigns(campData.campaigns || []);
      }

      // 3. Offers
      const offRes = await fetch('/api/ads/offers', { headers: authHeaders });
      if (offRes.ok) {
        const offData = await offRes.json();
        setOffers(offData.offers || []);
      }

      // 4. Audit Logs
      const logRes = await fetch('/api/ads/admin/audit-logs', { headers: authHeaders });
      if (logRes.ok) {
        const logData = await logRes.json();
        setAuditLogs(logData.logs || []);
      }

      // 5. Templates
      setTemplates(liveAdMarketplaceService.getTemplates());
    } catch (e) {
      console.error('Failed to load admin advertising data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAllData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Actions
  const handleReviewCampaign = async (campaignId: string, action: 'APPROVE' | 'REJECT', reason?: string) => {
    try {
      const res = await fetch(`/api/ads/admin/campaigns/${campaignId}/review`, {
        method: 'POST',
        headers: getAdminHeaders(true),
        body: JSON.stringify({ action, failureReason: reason }),
      });
      if (res.ok) {
        showToast(`Campaign ${action === 'APPROVE' ? 'Approved & Queued' : 'Rejected & Refunded'}`);
        loadAllData();
      } else {
        const err = await res.json();
        alert(err.error || 'Review failed');
      }
    } catch (e: any) {
      alert(e.message || 'Network error');
    }
  };

  const handleManualRefund = async () => {
    if (!refundModal.campaign) return;
    try {
      const res = await fetch(`/api/ads/admin/campaigns/${refundModal.campaign.id}/refund`, {
        method: 'POST',
        headers: getAdminHeaders(true),
        body: JSON.stringify({
          refundCoins: refundModal.amount,
          note: refundModal.reason,
        }),
      });
      if (res.ok) {
        showToast(`Refund of ${refundModal.amount} coins credited to user ledger.`);
        setRefundModal({ isOpen: false, amount: 0, reason: '' });
        loadAllData();
      } else {
        const err = await res.json();
        alert(err.error || 'Refund failed');
      }
    } catch (e: any) {
      alert(e.message || 'Network error');
    }
  };

  const handleCreateBatchOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchOffer.title || batchOffer.selectedTemplateIds.length === 0) {
      alert('Please select at least one template and provide an offer title.');
      return;
    }

    try {
      const res = await fetch('/api/ads/admin/offers/batch', {
        method: 'POST',
        headers: getAdminHeaders(true),
        body: JSON.stringify({
          title: batchOffer.title,
          titleUrdu: batchOffer.titleUrdu || batchOffer.title,
          description: batchOffer.description,
          templateIds: batchOffer.selectedTemplateIds,
          discountType: batchOffer.discountType,
          discountValue: Number(batchOffer.discountValue),
          startDate: new Date(batchOffer.startDate).toISOString(),
          endDate: new Date(batchOffer.endDate).toISOString(),
        }),
      });

      if (res.ok) {
        showToast(`Batch offer published for ${batchOffer.selectedTemplateIds.length} templates!`);
        setBatchOffer({
          title: '',
          titleUrdu: '',
          description: '',
          selectedTemplateIds: [],
          discountType: 'FREE',
          discountValue: 100,
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        });
        loadAllData();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to create offer');
      }
    } catch (e: any) {
      alert(e.message || 'Network error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      const res = await fetch('/api/ads/admin/settings', {
        method: 'POST',
        headers: getAdminHeaders(true),
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        showToast('Advertising system configuration saved.');
        loadAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const sectionsList: Array<{ id: AdminAdSection; label: string; icon: any; count?: number }> = [
    { id: 'OVERVIEW', label: '1. Overview', icon: TrendingUp },
    { id: 'TEMPLATES', label: '2. Creative Templates', icon: Palette, count: templates.length },
    { id: 'THEMES', label: '3. Themes', icon: Sparkles, count: CREATIVE_THEMES.length },
    { id: 'OFFERS', label: '4. Offers Engine', icon: Tag, count: offers.length },
    { id: 'CAMPAIGNS', label: '5. All Campaigns', icon: Tv, count: campaigns.length },
    {
      id: 'LIVE_CAMPAIGNS',
      label: '6. Live Campaigns',
      icon: Play,
      count: campaigns.filter((c) => c.status === 'ACTIVE' || c.status === 'QUEUED').length,
    },
    {
      id: 'PENDING_REVIEWS',
      label: '7. Pending Reviews',
      icon: Clock,
      count: campaigns.filter((c) => c.status === 'PENDING_REVIEW').length,
    },
    { id: 'REVENUE', label: '8. Coin Revenue', icon: DollarSign },
    { id: 'DELIVERY', label: '9. Delivery Analytics', icon: Radio },
    {
      id: 'REJECTED',
      label: '10. Rejected Ads',
      icon: AlertOctagon,
      count: campaigns.filter((c) => c.status === 'REJECTED').length,
    },
    {
      id: 'REFUNDS',
      label: '11. Refund/Credits',
      icon: RotateCcw,
      count: campaigns.filter((c) => (c.compensatedCoins || 0) > 0 || c.status === 'REFUNDED').length,
    },
    { id: 'SETTINGS', label: '12. Settings', icon: Settings },
    { id: 'AUDIT_LOGS', label: '13. Audit Logs', icon: ShieldCheck, count: auditLogs.length },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-7xl h-[94vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        {/* Master Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-600 text-slate-950 flex items-center justify-center font-black shadow-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-base sm:text-lg text-white">
                  App Admin &bull; Advertising Control Center
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Master RBAC Gate
                </span>
              </div>
              <p className="text-xs text-slate-400">
                13-Section Full Lifecycle &bull; Server-Side Expiration &bull; Ledger Integrity &bull; Broadcast Gateway
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadAllData}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              title="Refresh All Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="bg-emerald-950/90 border-b border-emerald-500/50 px-4 py-2 text-xs font-bold text-emerald-300 flex items-center gap-2 animate-in slide-in-from-top-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Modal Layout: Sidebar (13 Sections) + Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar Navigation */}
          <div className="w-64 border-r border-slate-800 bg-slate-950/60 p-3 overflow-y-auto space-y-1 shrink-0">
            <div className="text-[10px] font-black tracking-wider uppercase text-slate-500 px-3 py-1">
              Admin Sections
            </div>
            {sectionsList.map((sec) => {
              const Icon = sec.icon;
              const isSelected = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                    isSelected
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`} />
                    <span className="truncate">{sec.label}</span>
                  </div>
                  {sec.count !== undefined && sec.count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        sec.id === 'PENDING_REVIEWS'
                          ? 'bg-amber-500/30 text-amber-200 font-bold'
                          : sec.id === 'LIVE_CAMPAIGNS'
                          ? 'bg-emerald-500/30 text-emerald-300 font-bold'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {sec.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Main Workspace */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-900/60">
            {/* ================= SECTION 1: OVERVIEW ================= */}
            {activeSection === 'OVERVIEW' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-extrabold text-white">Advertising Platform Health &amp; Revenue Overview</h3>
                  <p className="text-xs text-slate-400">
                    Real-time metrics, active broadcast engagements, coin revenues, and system safety flags.
                  </p>
                </div>

                {/* Metric Cards Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                    <div className="text-[11px] text-slate-400">Total Campaigns</div>
                    <div className="text-2xl font-black text-white">{metrics?.totalCampaigns ?? campaigns.length}</div>
                    <div className="text-[10px] text-emerald-400 font-semibold">{metrics?.completedCount ?? 0} Completed</div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                    <div className="text-[11px] text-slate-400">Live / Queued Ads</div>
                    <div className="text-2xl font-black text-emerald-400 flex items-center gap-1.5">
                      <span>{(metrics?.liveActiveCount ?? 0) + (metrics?.queuedCount ?? 0)}</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    </div>
                    <div className="text-[10px] text-slate-400">{metrics?.liveActiveCount ?? 0} On Screen Now</div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                    <div className="text-[11px] text-slate-400">Net Coin Revenue</div>
                    <div className="text-2xl font-black text-amber-400 font-mono">
                      {(metrics?.netRevenueCoins ?? 0).toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Gross: {(metrics?.totalRevenueCoins ?? 0).toLocaleString()} Coins
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                    <div className="text-[11px] text-slate-400">Airtime Delivered</div>
                    <div className="text-2xl font-black text-cyan-400 font-mono">
                      {(metrics?.totalAirtimeSecondsDelivered ?? 0).toLocaleString()}s
                    </div>
                    <div className="text-[10px] text-slate-400">{metrics?.totalPlaysCount ?? 0} Live Graphic Plays</div>
                  </div>
                </div>

                {/* Second Row: Actions & Live State */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Pending Reviews Alert Box */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/30 to-slate-950 border border-amber-500/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-amber-300 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-400" />
                        Pending Review Queue
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-black bg-amber-500/20 text-amber-300">
                        {metrics?.pendingReviewsCount ?? 0}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Ads awaiting moderation approval before broadcast injection.
                    </p>
                    <button
                      onClick={() => setActiveSection('PENDING_REVIEWS')}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition"
                    >
                      Open Moderation Queue &rarr;
                    </button>
                  </div>

                  {/* Feature Offers Manager Box */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-950/30 to-slate-950 border border-cyan-500/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-cyan-300 flex items-center gap-1.5">
                        <Tag className="w-4 h-4 text-cyan-400" />
                        Scheduled Offers Engine
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-black bg-cyan-500/20 text-cyan-300">
                        {metrics?.activeOffersCount ?? offers.length} Active
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Schedule multi-template free periods and flash coin discounts.
                    </p>
                    <button
                      onClick={() => setActiveSection('OFFERS')}
                      className="px-3.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black text-xs transition"
                    >
                      Manage Feature Offers &rarr;
                    </button>
                  </div>

                  {/* Automatic Compensation Status Box */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/30 to-slate-950 border border-emerald-500/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-emerald-300 flex items-center gap-1.5">
                        <RotateCcw className="w-4 h-4 text-emerald-400" />
                        Auto-Refund &amp; Ledger
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-300">
                        {metrics?.refundedCount ?? 0} Refunds
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      {(metrics?.totalCompensatedCoins ?? 0).toLocaleString()} coins credited back for unused airtime.
                    </p>
                    <button
                      onClick={() => setActiveSection('REFUNDS')}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs transition"
                    >
                      View Compensation Ledger &rarr;
                    </button>
                  </div>
                </div>

                {/* Recent Audit Log Preview */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-xs text-slate-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                      Recent Security &amp; Admin Audit Trail
                    </h4>
                    <button
                      onClick={() => setActiveSection('AUDIT_LOGS')}
                      className="text-xs text-amber-400 hover:underline"
                    >
                      View All Logs &rarr;
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {auditLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase bg-slate-800 text-slate-300">
                            {log.actionType}
                          </span>
                          <span className="text-slate-300 truncate max-w-md">{log.details}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ================= SECTION 2: CREATIVE TEMPLATES ================= */}
            {activeSection === 'TEMPLATES' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-white">Creative Template Catalog</h3>
                    <p className="text-xs text-slate-400">
                      Requirement 2 Columns: Template &bull; Category &bull; Theme Support &bull; Default Price &bull; Current Offer &bull; Status &bull; Usage &bull; Last Updated
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const newT = {
                        id: `tmpl_${Date.now()}`,
                        name: 'New Custom Broadcast Graphic',
                        nameUrdu: 'نیا کسٹم براڈکاسٹ گرافک',
                        purpose: 'BUSINESS' as any,
                        category: 'MY_SHOP' as any,
                        categoryLabel: 'Shop',
                        categoryLabelUrdu: 'دکان',
                        recommendedUse: 'High impact custom broadcast placement.',
                        recommendedUseUrdu: 'لائیو اسکرین کے لیے موزوں',
                        placement: 'SCOREBUG_LOWER_STRAP' as any,
                        placementLabel: 'Lower Strap',
                        placementLabelUrdu: 'اسکور پٹی',
                        specs: {
                          canvasWidth: 1920,
                          canvasHeight: 220,
                          aspectRatio: 1,
                          safeAreaPadding: 24,
                          maxLogoDimensionPx: 180,
                          shape: 'square' as any,
                        },
                        coinPrice: 300,
                        pricePKR: 300,
                        availableThemes: ['MODERN', 'PREMIUM', 'BOLD', 'SPORTS'] as any,
                        supportedFields: {
                          hasLogo: true,
                          logoLabel: 'Logo',
                          logoLabelUrdu: 'لوگو',
                          hasHeadline: true,
                          headlinePlaceholder: 'Headline',
                          headlinePlaceholderUrdu: 'سرخی',
                          headlineMaxLen: 40,
                          hasOffer: true,
                          offerPlaceholder: 'Offer',
                          offerPlaceholderUrdu: 'آفر',
                          offerMaxLen: 60,
                          hasContact: true,
                          contactPlaceholder: 'Contact',
                          hasLocation: true,
                          locationPlaceholder: 'Location',
                          hasSocial: false,
                          socialPlaceholder: '',
                        },
                        previewBgGradient: 'from-blue-950 to-slate-900',
                        isFeatured: false,
                        displayOrder: templates.length + 1,
                        enabled: true,
                      };
                      liveAdMarketplaceService.addTemplate(newT);
                      setTemplates(liveAdMarketplaceService.getTemplates());
                      showToast('New template created.');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Template</span>
                  </button>
                </div>

                {/* Templates Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-3">Template</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Theme Support</th>
                        <th className="p-3">Default Price</th>
                        <th className="p-3">Current Offer</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Usage</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {templates.map((tmpl) => {
                        const usageCount = templateUsage[tmpl.id] || 0;
                        const activeOff = offers.find((o) => o.templateId === tmpl.id && o.active);
                        return (
                          <tr key={tmpl.id} className="hover:bg-slate-800/40 transition">
                            <td className="p-3">
                              <div className="font-extrabold text-white">{tmpl.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono" dir="rtl">{tmpl.nameUrdu}</div>
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                                {tmpl.categoryLabel || tmpl.category}
                              </span>
                            </td>
                            <td className="p-3">
                              <div className="flex gap-1 flex-wrap max-w-xs">
                                {tmpl.availableThemes.slice(0, 3).map((th) => (
                                  <span key={th} className="px-1.5 py-0.2 rounded text-[9px] bg-slate-800 text-slate-400">
                                    {th}
                                  </span>
                                ))}
                                {tmpl.availableThemes.length > 3 && (
                                  <span className="text-[9px] text-slate-500">+{tmpl.availableThemes.length - 3}</span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 font-mono font-bold text-amber-300">
                              {tmpl.coinPrice === 0 ? 'FREE' : `${tmpl.coinPrice} Coins`}
                            </td>
                            <td className="p-3">
                              {activeOff ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  {activeOff.discountType === 'FREE' ? 'FREE OFFER' : `${activeOff.discountValue}% OFF`}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-500">Standard</span>
                              )}
                            </td>
                            <td className="p-3">
                              <button
                                onClick={() => {
                                  liveAdMarketplaceService.toggleTemplateStatus(tmpl.id, !tmpl.enabled);
                                  setTemplates(liveAdMarketplaceService.getTemplates());
                                  showToast(`Template ${!tmpl.enabled ? 'Enabled' : 'Disabled'}`);
                                }}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition ${
                                  tmpl.enabled
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                }`}
                              >
                                {tmpl.enabled ? 'Active' : 'Disabled'}
                              </button>
                            </td>
                            <td className="p-3 font-mono font-bold text-white">
                              {usageCount}
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    liveAdMarketplaceService.duplicateTemplate(tmpl.id);
                                    setTemplates(liveAdMarketplaceService.getTemplates());
                                    showToast('Template duplicated.');
                                  }}
                                  className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                                  title="Duplicate"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm('Archive this template?')) {
                                      liveAdMarketplaceService.toggleTemplateStatus(tmpl.id, false);
                                      setTemplates(liveAdMarketplaceService.getTemplates());
                                      showToast('Template archived.');
                                    }
                                  }}
                                  className="p-1 rounded-lg hover:bg-slate-800 text-rose-400 hover:text-rose-300"
                                  title="Archive"
                                >
                                  <Archive className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= SECTION 3: THEMES ================= */}
            {activeSection === 'THEMES' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-white">Controlled Theme Catalog</h3>
                  <p className="text-xs text-slate-400">
                    7 Controlled themes strictly isolated from payments, coins, scoring, and authorization rules.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {CREATIVE_THEMES.slice(0, 7).map((th) => (
                    <div
                      key={th.id}
                      className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3 shadow-lg"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-5 h-5 rounded-full border border-white/30"
                            style={{ backgroundColor: th.primaryColor }}
                          />
                          <h4 className="font-extrabold text-sm text-white">{th.name}</h4>
                        </div>
                        <span className="text-[10px] text-amber-400 font-bold" dir="rtl">{th.nameUrdu}</span>
                      </div>

                      <p className="text-xs text-slate-300">{th.description}</p>

                      {/* Sample Mini Broadcast Preview */}
                      <div
                        className={`p-3 rounded-xl border ${th.borderClass} bg-gradient-to-r ${th.gradientClass} text-white flex items-center justify-between shadow-inner`}
                      >
                        <div className="space-y-0.5">
                          <div className="text-[10px] uppercase font-black text-amber-300">Live Sponsor</div>
                          <div className="text-xs font-bold truncate">Ali Super Store &bull; Multan</div>
                        </div>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/20 font-bold">
                          {th.id}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================= SECTION 4: OFFERS ENGINE (Multi-Feature Offer Manager) ================= */}
            {activeSection === 'OFFERS' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Multi-Feature Offer Manager &bull; Server-Side Expiration
                  </h3>
                  <p className="text-xs text-slate-400">
                    Requirement 3: Select multiple templates/features, define FREE / DISCOUNT, schedule date range, and preview.
                  </p>
                </div>

                {/* Batch Offer Form */}
                <form
                  onSubmit={handleCreateBatchOffer}
                  className="p-5 rounded-3xl bg-slate-950 border border-slate-800 space-y-4 shadow-xl"
                >
                  <h4 className="font-extrabold text-xs uppercase tracking-wider text-amber-300 flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    <span>Create &amp; Publish Promotional Campaign Offer</span>
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-bold text-slate-300">Offer Title</label>
                      <input
                        type="text"
                        value={batchOffer.title}
                        onChange={(e) => setBatchOffer({ ...batchOffer, title: e.target.value })}
                        placeholder="e.g. Ramadan Cricket Grand Launch 100% Free"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-300">Offer Title (Urdu)</label>
                      <input
                        type="text"
                        value={batchOffer.titleUrdu}
                        onChange={(e) => setBatchOffer({ ...batchOffer, titleUrdu: e.target.value })}
                        placeholder="مثلاً: رمضان المبارک لائیو میچ مفت آفر"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                        dir="rtl"
                      />
                    </div>
                  </div>

                  {/* Multi-Selection Checkboxes (Requirement 3) */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                      <span>Select Participating Creative Features / Templates:</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (batchOffer.selectedTemplateIds.length === templates.length) {
                            setBatchOffer({ ...batchOffer, selectedTemplateIds: [] });
                          } else {
                            setBatchOffer({
                              ...batchOffer,
                              selectedTemplateIds: templates.map((t) => t.id),
                            });
                          }
                        }}
                        className="text-[11px] text-cyan-400 hover:underline"
                      >
                        {batchOffer.selectedTemplateIds.length === templates.length ? 'Deselect All' : 'Select All'}
                      </button>
                    </label>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 max-h-40 overflow-y-auto">
                      {templates.map((tmpl) => {
                        const isChecked = batchOffer.selectedTemplateIds.includes(tmpl.id);
                        return (
                          <label
                            key={tmpl.id}
                            className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer transition ${
                              isChecked
                                ? 'bg-amber-500/20 border-amber-500/60 text-white font-bold'
                                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setBatchOffer({
                                    ...batchOffer,
                                    selectedTemplateIds: [...batchOffer.selectedTemplateIds, tmpl.id],
                                  });
                                } else {
                                  setBatchOffer({
                                    ...batchOffer,
                                    selectedTemplateIds: batchOffer.selectedTemplateIds.filter((id) => id !== tmpl.id),
                                  });
                                }
                              }}
                              className="rounded text-amber-500 focus:ring-0"
                            />
                            <span className="truncate">{tmpl.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="text-xs font-bold text-slate-300">Discount Structure</label>
                      <select
                        value={batchOffer.discountType}
                        onChange={(e) => setBatchOffer({ ...batchOffer, discountType: e.target.value as any })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="FREE">FREE (100% Zero Coins)</option>
                        <option value="PERCENTAGE_DISCOUNT">Percentage (%) Discount</option>
                        <option value="DISCOUNT">Fixed Coins Discount</option>
                        <option value="SPECIAL_PRICE">Special Fixed Coin Rate</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300">Discount Value</label>
                      <input
                        type="number"
                        value={batchOffer.discountValue}
                        onChange={(e) => setBatchOffer({ ...batchOffer, discountValue: Number(e.target.value) })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-bold text-slate-300">Start Date</label>
                        <input
                          type="date"
                          value={batchOffer.startDate}
                          onChange={(e) => setBatchOffer({ ...batchOffer, startDate: e.target.value })}
                          className="w-full mt-1 px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-300">End Date</label>
                        <input
                          type="date"
                          value={batchOffer.endDate}
                          onChange={(e) => setBatchOffer({ ...batchOffer, endDate: e.target.value })}
                          className="w-full mt-1 px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Requirement 3 Preview Box */}
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold">Live Scheduled Preview: </span>
                      <span>
                        "During {batchOffer.startDate} to {batchOffer.endDate}, the {batchOffer.selectedTemplateIds.length} selected features will be{' '}
                        {batchOffer.discountType === 'FREE' ? 'FREE' : `${batchOffer.discountValue} ${batchOffer.discountType}`}. Server will automatically restore default price upon conclusion."
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shrink-0 ml-3 transition"
                    >
                      Publish Offer &rarr;
                    </button>
                  </div>
                </form>

                {/* Active Offers Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-3">Offer Title</th>
                        <th className="p-3">Discount</th>
                        <th className="p-3">Feature Template</th>
                        <th className="p-3">Active Window</th>
                        <th className="p-3">Server Status</th>
                        <th className="p-3 text-right">Cancel</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {offers.map((off) => (
                        <tr key={off.id} className="hover:bg-slate-800/40">
                          <td className="p-3 font-bold text-white">{off.title}</td>
                          <td className="p-3 font-mono font-bold text-amber-400">
                            {off.discountType === 'FREE' ? 'FREE (0 Coins)' : `${off.discountValue} ${off.discountType}`}
                          </td>
                          <td className="p-3 text-slate-300">{off.templateId || 'All Templates'}</td>
                          <td className="p-3 text-slate-400 font-mono">
                            {new Date(off.startDate).toLocaleDateString()} &rarr; {new Date(off.endDate).toLocaleDateString()}
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              Active Server Clock
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={async () => {
                                if (confirm('Cancel this promotional offer?')) {
                                  await fetch(`/api/ads/offers/${off.id}`, { method: 'DELETE' });
                                  loadAllData();
                                  showToast('Offer cancelled and default rate restored.');
                                }
                              }}
                              className="p-1 rounded text-rose-400 hover:text-rose-300"
                              title="Delete Offer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= SECTION 5: ALL CAMPAIGNS ================= */}
            {activeSection === 'CAMPAIGNS' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-white">All User Advertising Campaigns</h3>
                    <p className="text-xs text-slate-400">Search and manage all live match advertising orders.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Search campaigns..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                    <select
                      value={campaignStatusFilter}
                      onChange={(e) => setCampaignStatusFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="PENDING_REVIEW">Pending Review</option>
                      <option value="APPROVED">Approved</option>
                      <option value="ACTIVE">Active</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="REJECTED">Rejected</option>
                      <option value="REFUNDED">Refunded</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-3">Campaign / Advertiser</th>
                        <th className="p-3">Match</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Airtime</th>
                        <th className="p-3">Coins Spent</th>
                        <th className="p-3">Plays</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {campaigns
                        .filter((c) => {
                          if (campaignStatusFilter !== 'ALL' && c.status !== campaignStatusFilter) return false;
                          if (searchQuery) {
                            const q = searchQuery.toLowerCase();
                            return (
                              c.id.toLowerCase().includes(q) ||
                              (c.creativeSnapshot?.businessOrPersonName || '').toLowerCase().includes(q) ||
                              (c.matchTitle || '').toLowerCase().includes(q)
                            );
                          }
                          return true;
                        })
                        .map((c) => (
                          <tr key={c.id} className="hover:bg-slate-800/40">
                            <td className="p-3">
                              <div className="font-bold text-white">
                                {c.creativeSnapshot?.businessOrPersonName || 'Live Sponsor'}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono">ID: {c.id}</div>
                            </td>
                            <td className="p-3 text-slate-300">{c.matchTitle || c.matchId}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  c.status === 'ACTIVE'
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse'
                                    : c.status === 'PENDING_REVIEW'
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {c.status}
                              </span>
                            </td>
                            <td className="p-3 font-mono">
                              {c.actualPlayDurationSeconds || 0}s / {c.purchasedDurationSeconds || 0}s
                            </td>
                            <td className="p-3 font-mono font-bold text-amber-300">{c.totalCoinsSpent}</td>
                            <td className="p-3 font-mono">{c.numberOfPlays || 0}</td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => setRefundModal({ isOpen: true, campaign: c, amount: c.totalCoinsSpent || 100, reason: 'Admin compensation' })}
                                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-bold"
                                >
                                  Refund
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= SECTION 6: LIVE CAMPAIGNS ================= */}
            {activeSection === 'LIVE_CAMPAIGNS' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span>Live Broadcast Airtime Engine &bull; Currently Active Ads</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Real-time monitoring of campaigns actively rotating on CricSphere live scoreboards.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {campaigns
                    .filter((c) => c.status === 'ACTIVE' || c.status === 'QUEUED')
                    .map((c) => (
                      <div
                        key={c.id}
                        className="p-4 rounded-3xl bg-slate-950 border border-emerald-500/40 space-y-3 shadow-xl"
                      >
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            {c.status} ON SCREEN
                          </span>
                          <span className="text-xs font-mono text-slate-400">Match: {c.matchTitle}</span>
                        </div>

                        <div className="flex items-center gap-3">
                          {c.creativeSnapshot?.imageUrl ? (
                            <img
                              src={c.creativeSnapshot.imageUrl}
                              alt="Logo"
                              className="w-12 h-12 rounded-xl object-cover border border-white/20"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-400">
                              <Radio className="w-6 h-6" />
                            </div>
                          )}
                          <div>
                            <h4 className="font-extrabold text-sm text-white">
                              {c.creativeSnapshot?.businessOrPersonName}
                            </h4>
                            <p className="text-xs text-amber-300">{c.creativeSnapshot?.headline}</p>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400">Airtime Played:</span>
                            <span className="font-mono font-bold text-white">
                              {c.actualPlayDurationSeconds || 0}s / {c.purchasedDurationSeconds || 0}s
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.round(
                                    ((c.actualPlayDurationSeconds || 0) / (c.purchasedDurationSeconds || 1)) * 100
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
                          <button
                            onClick={async () => {
                              await fetch(`/api/ads/campaigns/${c.id}/status`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: 'PAUSED' }),
                              });
                              loadAllData();
                              showToast('Campaign paused.');
                            }}
                            className="px-3 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold"
                          >
                            Pause Ad
                          </button>
                          <button
                            onClick={async () => {
                              await fetch(`/api/ads/campaigns/${c.id}/status`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: 'COMPLETED' }),
                              });
                              loadAllData();
                              showToast('Campaign force-completed.');
                            }}
                            className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                          >
                            Force Complete
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* ================= SECTION 7: PENDING REVIEWS ================= */}
            {activeSection === 'PENDING_REVIEWS' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-white">Pending Moderation Reviews</h3>
                  <p className="text-xs text-slate-400">
                    Verify advertising copy and images before allowing injection into live match broadcast streams.
                  </p>
                </div>

                {campaigns.filter((c) => c.status === 'PENDING_REVIEW').length === 0 ? (
                  <div className="p-12 text-center rounded-3xl bg-slate-950 border border-slate-800 space-y-2">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                    <h4 className="font-bold text-sm text-white">Review Queue is Empty</h4>
                    <p className="text-xs text-slate-400">All submitted creatives have been reviewed and dispatched.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {campaigns
                      .filter((c) => c.status === 'PENDING_REVIEW')
                      .map((c) => (
                        <div
                          key={c.id}
                          className="p-4 rounded-3xl bg-slate-950 border border-amber-500/40 space-y-3 shadow-xl"
                        >
                          <div className="flex items-center justify-between">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300">
                              PENDING REVIEW
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">ID: {c.id}</span>
                          </div>

                          <div className="flex items-center gap-3">
                            {c.creativeSnapshot?.imageUrl && (
                              <img
                                src={c.creativeSnapshot.imageUrl}
                                alt="Creative"
                                className="w-14 h-14 rounded-xl object-cover border border-white/20"
                              />
                            )}
                            <div>
                              <h4 className="font-extrabold text-sm text-white">
                                {c.creativeSnapshot?.businessOrPersonName}
                              </h4>
                              <p className="text-xs text-amber-300">{c.creativeSnapshot?.headline}</p>
                              <p className="text-[10px] text-slate-400">
                                Contact: {c.creativeSnapshot?.contactNumber || 'N/A'}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-800 flex gap-2">
                            <button
                              onClick={() => handleReviewCampaign(c.id, 'APPROVE')}
                              className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs transition"
                            >
                              Approve for Live Stream
                            </button>
                            <button
                              onClick={() => setRejectModal({ isOpen: true, campaignId: c.id, reason: '' })}
                              className="px-4 py-2 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-bold text-xs transition"
                            >
                              Reject &amp; Refund
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* ================= SECTION 8: COIN REVENUE ================= */}
            {activeSection === 'REVENUE' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-white">Coin Revenue &amp; Financial Ledger</h3>
                  <p className="text-xs text-slate-400">Authoritative server-side ledger of all advertising investments.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">Total Coins Earned</div>
                    <div className="text-2xl font-black text-amber-400 font-mono">
                      {(metrics?.totalRevenueCoins ?? 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">Refunded / Compensated</div>
                    <div className="text-2xl font-black text-rose-400 font-mono">
                      {(metrics?.totalCompensatedCoins ?? 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">Net Platform Coins</div>
                    <div className="text-2xl font-black text-emerald-400 font-mono">
                      {(metrics?.netRevenueCoins ?? 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= SECTION 9: DELIVERY ANALYTICS ================= */}
            {activeSection === 'DELIVERY' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-white">Broadcast Delivery Analytics</h3>
                  <p className="text-xs text-slate-400">Audited live screen placements, played overs, and spectator events.</p>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-3">Campaign</th>
                        <th className="p-3">Placement</th>
                        <th className="p-3">Purchased</th>
                        <th className="p-3">Delivered</th>
                        <th className="p-3">Completion</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {campaigns.map((c) => {
                        const played = c.actualPlayDurationSeconds || 0;
                        const total = c.purchasedDurationSeconds || 1;
                        const pct = Math.min(100, Math.round((played / total) * 100));
                        return (
                          <tr key={c.id}>
                            <td className="p-3 font-bold text-white">{c.creativeSnapshot?.businessOrPersonName}</td>
                            <td className="p-3 text-slate-300">{c.requestedPlacement}</td>
                            <td className="p-3 font-mono">{total}s</td>
                            <td className="p-3 font-mono font-bold text-cyan-300">{played}s</td>
                            <td className="p-3 font-mono font-bold">{pct}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= SECTION 10: REJECTED ADS ================= */}
            {activeSection === 'REJECTED' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-white">Rejected Ad Creatives &amp; Moderation Log</h3>
                  <p className="text-xs text-slate-400">Creatives rejected due to prohibited categories or misleading claims.</p>
                </div>

                <div className="space-y-2">
                  {campaigns
                    .filter((c) => c.status === 'REJECTED')
                    .map((c) => (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/30 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-white">{c.creativeSnapshot?.businessOrPersonName}</div>
                          <div className="text-rose-300 mt-0.5">Reason: {c.failureReason || 'Safety guidelines'}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300">
                          Refunded &amp; Closed
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* ================= SECTION 11: REFUND / CREDIT MANAGEMENT ================= */}
            {activeSection === 'REFUNDS' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-white">Refund &amp; Credit Management</h3>
                    <p className="text-xs text-slate-400">Automated compensation records and administrative goodwill ledger.</p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-3">Campaign ID</th>
                        <th className="p-3">Advertiser</th>
                        <th className="p-3">Compensated Coins</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {campaigns
                        .filter((c) => (c.compensatedCoins || 0) > 0 || c.status === 'REFUNDED')
                        .map((c) => (
                          <tr key={c.id}>
                            <td className="p-3 font-mono">{c.id}</td>
                            <td className="p-3 font-bold text-white">{c.creativeSnapshot?.businessOrPersonName}</td>
                            <td className="p-3 font-mono font-bold text-emerald-400">+{c.compensatedCoins || 0} Coins</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                                Refund Credited
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= SECTION 12: SETTINGS ================= */}
            {activeSection === 'SETTINGS' && settings && (
              <form onSubmit={handleSaveSettings} className="space-y-4 max-w-2xl">
                <div>
                  <h3 className="text-base font-extrabold text-white">Advertising System Configuration</h3>
                  <p className="text-xs text-slate-400">Platform rates, duration limits, and safety threshold parameters.</p>
                </div>

                <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 space-y-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-300">Default Rate (Coins per minute)</label>
                    <input
                      type="number"
                      value={settings.defaultRateCoinsPerMin}
                      onChange={(e) => setSettings({ ...settings, defaultRateCoinsPerMin: Number(e.target.value) })}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-300">Max Allowed Airtime Duration (Seconds)</label>
                    <input
                      type="number"
                      value={settings.maxAirtimeSeconds}
                      onChange={(e) => setSettings({ ...settings, maxAirtimeSeconds: Number(e.target.value) })}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/80">
                    <div>
                      <div className="font-bold text-white">Auto-Approve Verified Phone Users</div>
                      <div className="text-[11px] text-slate-400">Bypass review for OTP-verified account holders</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.autoApproveVerifiedUsers}
                      onChange={(e) => setSettings({ ...settings, autoApproveVerifiedUsers: e.target.checked })}
                      className="rounded text-amber-500"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/80">
                    <div>
                      <div className="font-bold text-white">Auto-Refund Unused Seconds on Match End</div>
                      <div className="text-[11px] text-slate-400">Requirement 13: automatic return of unplayed coins</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.autoRefundOnMatchEnd}
                      onChange={(e) => setSettings({ ...settings, autoRefundOnMatchEnd: e.target.checked })}
                      className="rounded text-amber-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition"
                  >
                    Save System Settings
                  </button>
                </div>
              </form>
            )}

            {/* ================= SECTION 13: AUDIT LOGS ================= */}
            {activeSection === 'AUDIT_LOGS' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-white">Sensitive Action Audit Trail</h3>
                    <p className="text-xs text-slate-400">
                      Requirement 9: Template created/changed, Price changed, Offer created/expired, Campaigns, Coins charged/refunded.
                    </p>
                  </div>

                  <select
                    value={auditTypeFilter}
                    onChange={(e) => setAuditTypeFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="ALL">All Actions</option>
                    <option value="OFFER_CREATED">OFFER_CREATED</option>
                    <option value="OFFER_EXPIRED">OFFER_EXPIRED</option>
                    <option value="CAMPAIGN_CREATED">CAMPAIGN_CREATED</option>
                    <option value="CAMPAIGN_APPROVED">CAMPAIGN_APPROVED</option>
                    <option value="CAMPAIGN_REJECTED">CAMPAIGN_REJECTED</option>
                    <option value="COINS_CHARGED">COINS_CHARGED</option>
                    <option value="COINS_REFUNDED">COINS_REFUNDED</option>
                    <option value="GRAPHIC_PLAYED">GRAPHIC_PLAYED</option>
                    <option value="SETTINGS_UPDATED">SETTINGS_UPDATED</option>
                  </select>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-3">Timestamp</th>
                        <th className="p-3">Action Type</th>
                        <th className="p-3">Actor</th>
                        <th className="p-3">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {auditLogs
                        .filter((l) => auditTypeFilter === 'ALL' || l.actionType === auditTypeFilter)
                        .map((l) => (
                          <tr key={l.id} className="hover:bg-slate-800/40">
                            <td className="p-3 font-mono text-slate-400 whitespace-nowrap">
                              {new Date(l.timestamp).toLocaleString()}
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono uppercase bg-slate-800 text-amber-300">
                                {l.actionType}
                              </span>
                            </td>
                            <td className="p-3 font-semibold text-slate-300">{l.performedByName || l.performedBy}</td>
                            <td className="p-3 text-slate-300">{l.details}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rejection Prompt Modal */}
        {rejectModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 space-y-4 text-xs">
              <h4 className="font-extrabold text-sm text-white">Reject Campaign &amp; Trigger Automatic Refund</h4>
              <p className="text-slate-400">Enter the reason for rejection. All deducted coins will be credited back to the user's wallet.</p>
              <textarea
                value={rejectModal.reason}
                onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
                placeholder="Reason for rejection..."
                rows={3}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setRejectModal({ isOpen: false, reason: '' })}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (rejectModal.campaignId) {
                      handleReviewCampaign(rejectModal.campaignId, 'REJECT', rejectModal.reason);
                      setRejectModal({ isOpen: false, reason: '' });
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold"
                >
                  Confirm Rejection &amp; Refund
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Manual Refund Modal */}
        {refundModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 space-y-4 text-xs">
              <h4 className="font-extrabold text-sm text-white">Manual Administrative Goodwill Credit</h4>
              <div>
                <label className="text-slate-300 font-bold">Coins to Credit:</label>
                <input
                  type="number"
                  value={refundModal.amount}
                  onChange={(e) => setRefundModal({ ...refundModal, amount: Number(e.target.value) })}
                  className="w-full mt-1 p-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 font-bold">Audit Note:</label>
                <input
                  type="text"
                  value={refundModal.reason}
                  onChange={(e) => setRefundModal({ ...refundModal, reason: e.target.value })}
                  className="w-full mt-1 p-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setRefundModal({ isOpen: false, amount: 0, reason: '' })}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleManualRefund}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold"
                >
                  Credit to Wallet Ledger
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
