import React, { useState, useEffect } from 'react';
import {
  CreativePurpose,
  CreativeCategory,
  CreativeTheme,
  CreativeThemeOption,
  CreativeTemplate,
  UserAdCreative,
  UserWalletState,
  AdOfferPromotion,
  AdvertisingCampaign,
} from '../../types/advertisingTypes';
import {
  liveAdMarketplaceService,
  CREATIVE_THEMES,
} from '../../services/liveAdMarketplaceService';
import { LiveAdBroadcastPreview } from './LiveAdBroadcastPreview';
import { UniversalImageUploader } from '../common/UniversalImageUploader';
import { cricketEngine } from '../../services/cricketEngine';
import { CricketMatch } from '../../types';
import { isAppAdmin } from '../../utils/rbac';
import { AdminTemplateManagerModal } from './AdminTemplateManagerModal';
import { AdminOffersPromotionsModal } from './AdminOffersPromotionsModal';
import { UserCampaignAnalyticsModal } from './UserCampaignAnalyticsModal';
import { AdminAdvertisingControlCenterModal } from './AdminAdvertisingControlCenterModal';
import {
  ArrowLeft,
  Sparkles,
  Building2,
  User,
  Trophy,
  Tag,
  Coins,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Copy,
  Trash2,
  Save,
  Radio,
  Tv,
  Phone,
  MapPin,
  Palette,
  Eye,
  ChevronRight,
  Plus,
  Share2,
  Flame,
  Check,
  Globe,
  Clock,
  Shield,
  ShieldCheck,
  Layers,
  Settings,
  X,
  ExternalLink,
  Play,
  Percent,
} from 'lucide-react';

interface LiveAdMarketplaceViewProps {
  initialMatchId?: string;
  onBack: () => void;
  currentUser?: any;
  onOpenCheckout?: (productId?: string) => void;
}

export const LiveAdMarketplaceView: React.FC<LiveAdMarketplaceViewProps> = ({
  initialMatchId,
  onBack,
  currentUser,
  onOpenCheckout,
}) => {
  const [isUrdu, setIsUrdu] = useState(false);
  const [activeTab, setActiveTab] = useState<'CREATE' | 'MY_DRAFTS' | 'MY_CAMPAIGNS'>('CREATE');

  // Modals & Drawer State
  const [isAdminTemplatesOpen, setIsAdminTemplatesOpen] = useState(false);
  const [isAdminOffersOpen, setIsAdminOffersOpen] = useState(false);
  const [isAdminControlCenterOpen, setIsAdminControlCenterOpen] = useState(false);
  const [isUserAnalyticsOpen, setIsUserAnalyticsOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedDurationMinutes, setSelectedDurationMinutes] = useState<number>(2);
  const [activeOffers, setActiveOffers] = useState<AdOfferPromotion[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<AdOfferPromotion | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderCompletedData, setOrderCompletedData] = useState<any>(null);
  const [userCampaigns, setUserCampaigns] = useState<AdvertisingCampaign[]>([]);

  // Purpose Selection
  const [selectedPurpose, setSelectedPurpose] = useState<CreativePurpose>('BUSINESS');

  // Selected Template
  const [selectedTemplate, setSelectedTemplate] = useState<CreativeTemplate>(() => {
    return liveAdMarketplaceService.getTemplates('BUSINESS')[0];
  });

  // Selected Theme
  const [selectedTheme, setSelectedTheme] = useState<CreativeThemeOption>(CREATIVE_THEMES[0]);

  // Current Creative Form State
  const [creative, setCreative] = useState<Partial<UserAdCreative>>({
    businessOrPersonName: '',
    headline: '',
    offerText: '',
    contactNumber: currentUser?.phone || currentUser?.normalizedPhone || '',
    location: '',
    socialHandle: '',
    imageUrl: '',
    durationSeconds: 12,
  });

  // Target Match
  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    if (initialMatchId) return initialMatchId;
    const liveMatches = cricketEngine.getLiveMatches();
    if (liveMatches.length > 0) return liveMatches[0].id;
    const all = cricketEngine.getMatches();
    return all[0]?.id || '';
  });

  const [availableMatches, setAvailableMatches] = useState<CricketMatch[]>([]);
  const [wallet, setWallet] = useState<UserWalletState>(() =>
    liveAdMarketplaceService.getWallet(currentUser?.id)
  );
  const [drafts, setDrafts] = useState<UserAdCreative[]>([]);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Load matches, drafts and wallet state
  useEffect(() => {
    setAvailableMatches(cricketEngine.getMatches());
    setDrafts(liveAdMarketplaceService.getCreatives(currentUser?.id));
    setWallet(liveAdMarketplaceService.getWallet(currentUser?.id));

    const unsub = liveAdMarketplaceService.subscribe(() => {
      setDrafts(liveAdMarketplaceService.getCreatives(currentUser?.id));
      setWallet(liveAdMarketplaceService.getWallet(currentUser?.id));
    });

    return () => unsub();
  }, [currentUser]);

  // Sync templates when purpose changes
  useEffect(() => {
    const list = liveAdMarketplaceService.getTemplates(selectedPurpose);
    if (list.length > 0) {
      setSelectedTemplate(list[0]);
    }
  }, [selectedPurpose]);

  const currentMatch = availableMatches.find((m) => m.id === selectedMatchId);
  const matchTitle = currentMatch
    ? `${currentMatch.teamA.shortName || currentMatch.teamA.teamName} vs ${currentMatch.teamB.shortName || currentMatch.teamB.teamName}`
    : 'Live Cricket Championship 2026';

  // Handle Form Input Change with Content Safety Validation
  const handleFieldChange = (field: keyof UserAdCreative, value: any) => {
    const updated = { ...creative, [field]: value };
    setCreative(updated);

    // Run safety validation
    const check = liveAdMarketplaceService.validateContentSafety(updated);
    if (!check.isValid) {
      setValidationError(check.error || 'Misleading or prohibited claims detected.');
    } else {
      setValidationError(null);
    }
  };

  // Save Draft Handler
  const handleSaveDraft = () => {
    if (!creative.businessOrPersonName?.trim() && !creative.headline?.trim()) {
      setStatusMessage({
        type: 'error',
        text: isUrdu ? 'برائے مہربانی اپنے کاروبار کا نام یا ہیڈ لائن درج کریں۔' : 'Please provide your business/brand name or headline.',
      });
      return;
    }

    if (validationError) {
      setStatusMessage({ type: 'error', text: validationError });
      return;
    }

    const saved = liveAdMarketplaceService.saveDraft({
      ...creative,
      userId: currentUser?.id || 'usr_guest',
      matchId: selectedMatchId,
      matchTitle,
      templateId: selectedTemplate.id,
      purpose: selectedPurpose,
      theme: selectedTheme.id,
      coinCost: selectedTemplate.coinPrice,
    });

    setCreative(saved);
    setStatusMessage({
      type: 'success',
      text: isUrdu ? 'اشتہار کا ڈرافٹ کامیابی سے محفوظ ہو گیا!' : 'Ad creative draft saved successfully!',
    });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Load an existing draft
  const handleLoadDraft = (draft: UserAdCreative) => {
    setCreative(draft);
    setSelectedPurpose(draft.purpose);
    const tmpl = liveAdMarketplaceService.getTemplateById(draft.templateId);
    if (tmpl) setSelectedTemplate(tmpl);
    const th = liveAdMarketplaceService.getThemeById(draft.theme);
    if (th) setSelectedTheme(th);
    if (draft.matchId) setSelectedMatchId(draft.matchId);
    setActiveTab('CREATE');
    setStatusMessage({
      type: 'success',
      text: isUrdu ? 'ڈرافٹ ایڈیٹر میں لوڈ ہو گیا۔' : 'Draft loaded into live editor.',
    });
    setTimeout(() => setStatusMessage(null), 2500);
  };

  // Duplicate a draft
  const handleDuplicateDraft = (id: string) => {
    const copy = liveAdMarketplaceService.duplicateCreative(id);
    if (copy) {
      setStatusMessage({
        type: 'success',
        text: isUrdu ? 'اشتہار کا نیا ورژن تیار ہو گیا۔' : 'Creative duplicated successfully.',
      });
      setTimeout(() => setStatusMessage(null), 2500);
    }
  };

  // Delete draft
  const handleDeleteDraft = (id: string) => {
    if (confirm(isUrdu ? 'کیا آپ اس ڈرافٹ کو ڈیلیٹ کرنا چاہتے ہیں؟' : 'Are you sure you want to delete this draft?')) {
      liveAdMarketplaceService.deleteDraft(id);
      if (creative.id === id) {
        setCreative({
          businessOrPersonName: '',
          headline: '',
          offerText: '',
          contactNumber: '',
          location: '',
          socialHandle: '',
          imageUrl: '',
        });
      }
    }
  };

  // Fetch campaigns from server
  const loadUserCampaigns = async () => {
    try {
      const res = await fetch(`/api/ads/campaigns${currentUser ? `?userId=${currentUser.id}` : ''}`);
      if (res.ok) {
        const data = await res.json();
        setUserCampaigns(data.campaigns || []);
      }
    } catch (e) {
      console.warn('Failed to load campaigns', e);
    }
  };

  // Fetch active promotions from server
  const loadActiveOffers = async () => {
    try {
      const offers = await liveAdMarketplaceService.fetchActiveOffers();
      setActiveOffers(offers);
      if (offers.length > 0 && !selectedOffer) {
        const matchOffer = offers.find((o) => o.active && (!o.templateId || o.templateId === selectedTemplate.id));
        if (matchOffer) setSelectedOffer(matchOffer);
      }
    } catch (e) {
      console.warn('Failed to load active offers', e);
    }
  };

  useEffect(() => {
    loadUserCampaigns();
    loadActiveOffers();
    liveAdMarketplaceService.syncWalletFromServer(currentUser?.id);
  }, [currentUser]);

  // Coin calculation logic strictly matching Requirement 7
  const baseRatePerMinute = selectedTemplate.coinPrice;
  const baseTotalCoins = baseRatePerMinute * selectedDurationMinutes;

  let calculatedCoins = baseTotalCoins;
  let appliedOfferName: string | null = null;

  if (selectedOffer) {
    if (selectedOffer.discountType === 'FREE') {
      calculatedCoins = 0;
      appliedOfferName = selectedOffer.title;
    } else if (selectedOffer.discountType === 'PERCENTAGE_DISCOUNT') {
      const discount = Math.round(baseTotalCoins * ((selectedOffer.discountValue || 0) / 100));
      calculatedCoins = Math.max(0, baseTotalCoins - discount);
      appliedOfferName = `${selectedOffer.title} (${selectedOffer.discountValue}% OFF)`;
    } else if (selectedOffer.discountType === 'COIN_PRICE' || selectedOffer.discountType === 'SPECIAL_PRICE') {
      calculatedCoins = (selectedOffer.discountValue || 0) * selectedDurationMinutes;
      appliedOfferName = selectedOffer.title;
    } else if (selectedOffer.discountType === 'DISCOUNT') {
      calculatedCoins = Math.max(0, baseTotalCoins - (selectedOffer.discountValue || 0));
      appliedOfferName = selectedOffer.title;
    }
  }

  const remainingCoins = wallet.coinBalance - calculatedCoins;
  const hasSufficientCoins = remainingCoins >= 0;

  const handleOpenSchedule = () => {
    if (!creative.businessOrPersonName?.trim() && !creative.headline?.trim()) {
      setStatusMessage({
        type: 'error',
        text: isUrdu
          ? 'برائے مہربانی شیڈول کرنے سے پہلے کاروبار یا شخص کا نام درج کریں۔'
          : 'Please enter your business or personal name before scheduling.',
      });
      return;
    }
    const check = liveAdMarketplaceService.validateContentSafety(creative);
    if (!check.isValid) {
      setStatusMessage({ type: 'error', text: check.error || 'Misleading claims detected.' });
      return;
    }
    setOrderCompletedData(null);
    setIsScheduleModalOpen(true);
  };

  const handleConfirmOrder = async () => {
    if (!hasSufficientCoins) {
      if (onOpenCheckout) {
        onOpenCheckout();
      } else {
        alert(isUrdu ? 'کوائنز بیلنس ناکافی ہے۔' : 'Insufficient coins balance. Please add coins first.');
      }
      return;
    }

    setIsSubmittingOrder(true);
    try {
      const res = await liveAdMarketplaceService.createCampaignOrder({
        matchId: selectedMatchId,
        templateId: selectedTemplate.id,
        themeId: selectedTheme.id,
        creativeId: creative.id,
        purchasedDurationSeconds: selectedDurationMinutes * 60,
        rateCoinsPerMinute: baseRatePerMinute,
        requestedPlacement: selectedTemplate.placement,
        creativeSnapshot: {
          ...creative,
          templateName: selectedTemplate.name,
          themeName: selectedTheme.name,
        },
        offerId: selectedOffer?.id,
      });

      if (res.success && res.campaign) {
        setOrderCompletedData(res);
        loadUserCampaigns();
        setStatusMessage({
          type: 'success',
          text: isUrdu
            ? `اشتہار کامیابی سے لائیو براڈکاسٹ میں شامل ہو گیا! آرڈر آئی ڈی: ${res.order?.id}`
            : `Ad campaign confirmed and queued into live broadcast! Order ID: ${res.order?.id}`,
        });
      } else {
        alert(res.error || 'Failed to place campaign order.');
      }
    } catch (err: any) {
      alert(err.message || 'Error occurred during order placement.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Available templates for chosen purpose
  const currentTemplates = liveAdMarketplaceService.getTemplates(selectedPurpose);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Top Navigation & Emotion Header */}
      <div className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-3.5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 transition"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-sm sm:text-base text-white flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-emerald-400" />
                  <span>{isUrdu ? 'لائیو ایڈورٹائزنگ مارکیٹ پلیس' : 'Live Ad Creative Marketplace'}</span>
                </h1>
                <span className="hidden sm:inline px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Instant Screen Presence
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate max-w-xs sm:max-w-md">
                {currentMatch
                  ? `${isUrdu ? 'ہدف میچ:' : 'Targeting:'} ${matchTitle}`
                  : isUrdu ? 'کسی بھی لائیو میچ اسکرین پر نظر آئیں' : 'Broadcast your brand across live interactive matches'}
              </p>
            </div>
          </div>

          {/* Right Action Bar: Admin Tools, Coin Balance & Language Switcher */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
            {/* App Admin Master Buttons */}
            {isAppAdmin(currentUser) && (
              <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-amber-950/40 border border-amber-500/30">
                <button
                  type="button"
                  onClick={() => setIsAdminControlCenterOpen(true)}
                  className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-[11px] flex items-center gap-1 transition shadow"
                  title="App Admin Master Advertising Control Center (13 Sections)"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Control Center</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAdminTemplatesOpen(true)}
                  className="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-[11px] flex items-center gap-1 transition"
                  title="App Admin Creative Template Catalog Manager"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Templates</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAdminOffersOpen(true)}
                  className="px-2.5 py-1 rounded-xl bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 font-bold text-[11px] flex items-center gap-1 transition"
                  title="App Admin Offers & Promotions Engine"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Offers</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsUserAnalyticsOpen(true)}
                  className="px-2.5 py-1 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-bold text-[11px] flex items-center gap-1 transition"
                  title="Live Ad Broadcast Delivery & Compensation Ledger"
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Ad Ledger</span>
                </button>
              </div>
            )}

            {/* Wallet Coin Balance */}
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold shadow-sm"
              title="Your CricSphere Ad Coins"
            >
              <Coins className="w-4 h-4 text-amber-400" />
              <span>{wallet.coinBalance}</span>
              <span className="text-[10px] text-amber-400/80 font-normal">Coins</span>
              {onOpenCheckout && (
                <button
                  type="button"
                  onClick={() => onOpenCheckout()}
                  className="ml-1 text-[10px] underline text-cyan-400 hover:text-cyan-300"
                >
                  + Add
                </button>
              )}
            </div>

            {/* Language Toggle */}
            <button
              type="button"
              onClick={() => setIsUrdu(!isUrdu)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isUrdu ? 'English' : 'اردو'}</span>
            </button>
          </div>
        </div>

        {/* Tab Strip: Create vs My Saved Drafts vs My Campaigns */}
        <div className="max-w-6xl mx-auto px-3.5 flex border-t border-slate-800/80 text-xs overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('CREATE')}
            className={`py-2.5 px-4 font-bold border-b-2 transition flex items-center gap-2 shrink-0 ${
              activeTab === 'CREATE'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isUrdu ? 'نیا اشتہار بنائیں' : 'Create New Ad'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('MY_DRAFTS')}
            className={`py-2.5 px-4 font-bold border-b-2 transition flex items-center gap-2 shrink-0 ${
              activeTab === 'MY_DRAFTS'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <span>{isUrdu ? 'میرے محفوظ ڈرافٹس' : 'My Saved Drafts'}</span>
            {drafts.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
                {drafts.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('MY_CAMPAIGNS');
              loadUserCampaigns();
            }}
            className={`py-2.5 px-4 font-bold border-b-2 transition flex items-center gap-2 shrink-0 ${
              activeTab === 'MY_CAMPAIGNS'
                ? 'border-cyan-500 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>{isUrdu ? 'لائیو مہمات اور ایئرٹائم' : 'Live Campaigns & Airtime'}</span>
            {userCampaigns.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono">
                {userCampaigns.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Notification Banner */}
      {statusMessage && (
        <div className="max-w-6xl mx-auto px-3.5 pt-3">
          <div
            className={`p-3 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 animate-in slide-in-from-top-2 duration-150 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        </div>
      )}

      {/* Validation Warning */}
      {validationError && (
        <div className="max-w-6xl mx-auto px-3.5 pt-3">
          <div className="p-3 rounded-2xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{validationError}</span>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-3.5 pt-5 space-y-8">
        {activeTab === 'CREATE' ? (
          <>
            {/* SECTION 2: EMOTIONAL & PRACTICAL LANDING HERO */}
            <div className="relative rounded-3xl overflow-hidden border border-emerald-500/30 bg-gradient-to-r from-emerald-950 via-slate-900 to-sky-950 p-5 sm:p-8 shadow-2xl">
              <div className="relative z-10 max-w-2xl space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isUrdu ? 'آپ کا لمحہ، آپ کا موقع' : 'Live Match Airtime For Everyone'}</span>
                </span>

                <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                  {isUrdu ? 'اپنا کاروبار LIVE دکھائیں' : 'Show Your Business LIVE'}
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {isUrdu
                    ? 'آپ کی دکان، آپ کا برانڈ، آپ کی پہچان۔ اپنے کاروبار، پروڈکٹ، ٹیم یا ذاتی پیغام کو لائیو میچ دیکھنے والے کرکٹ شائقین تک پہنچائیں۔'
                    : 'Your shop. Your brand. Your moment. Put your business, product, team, or personal message in front of cricket fans while the match is live.'}
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Check className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'بغیر کسی ایجنسی یا فیس' : 'Zero Design Skills Needed'}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Check className="w-3.5 h-3.5" />
                    <span>{isUrdu ? '60 سیکنڈ میں تیار' : 'Ready in Under 60 Seconds'}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Check className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'براہ راست اسکور بورڈ پر' : 'Appears on Live Screen'}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 3: CHOOSE PURPOSE FIRST */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-white flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-black">
                      1
                    </span>
                    <span>{isUrdu ? 'آپ کیا دکھانا چاہتے ہیں؟' : 'What Would You Like to Showcase?'}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isUrdu
                      ? 'اپنے مقصد کا انتخاب کریں تاکہ متعلقہ ڈیزائن کارڈز ظاہر ہوں'
                      : 'Select your purpose to see tailored creative templates'}
                  </p>
                </div>
              </div>

              {/* 4 Big Purpose Choice Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
                {/* 1. BUSINESS */}
                <div
                  onClick={() => setSelectedPurpose('BUSINESS')}
                  className={`p-4 rounded-3xl border cursor-pointer transition flex flex-col justify-between gap-3 ${
                    selectedPurpose === 'BUSINESS'
                      ? 'bg-emerald-950/50 border-emerald-500/80 ring-2 ring-emerald-500/40 shadow-lg shadow-emerald-950/50'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">
                      {isUrdu ? 'کاروبار و دکان' : 'Business & Shop'}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {isUrdu ? 'دکان، برانڈ، ریسٹورنٹ اور واٹس ایپ آرڈرز' : 'My shop, restaurant, brand or products'}
                    </p>
                  </div>
                </div>

                {/* 2. PERSONAL */}
                <div
                  onClick={() => setSelectedPurpose('PERSONAL')}
                  className={`p-4 rounded-3xl border cursor-pointer transition flex flex-col justify-between gap-3 ${
                    selectedPurpose === 'PERSONAL'
                      ? 'bg-amber-950/50 border-amber-500/80 ring-2 ring-amber-500/40 shadow-lg shadow-amber-950/50'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">
                      {isUrdu ? 'ذاتی پیغام و مبارکباد' : 'Personal & Family'}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {isUrdu ? 'سالگرہ، مبارکباد، فین شوٹ آؤٹ اور سپورٹ' : 'Birthday wishes, shoutout, congratulations'}
                    </p>
                  </div>
                </div>

                {/* 3. CRICKET */}
                <div
                  onClick={() => setSelectedPurpose('CRICKET')}
                  className={`p-4 rounded-3xl border cursor-pointer transition flex flex-col justify-between gap-3 ${
                    selectedPurpose === 'CRICKET'
                      ? 'bg-cyan-950/50 border-cyan-500/80 ring-2 ring-cyan-500/40 shadow-lg shadow-cyan-950/50'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">
                      {isUrdu ? 'کرکٹ و اکیڈمی' : 'Cricket & Team'}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {isUrdu ? 'میچ اسپانسر، پلیئر سرپرست اور اکیڈمی' : 'Match presenter, team patron, academy'}
                    </p>
                  </div>
                </div>

                {/* 4. SPECIAL OFFER */}
                <div
                  onClick={() => setSelectedPurpose('SPECIAL_OFFER')}
                  className={`p-4 rounded-3xl border cursor-pointer transition flex flex-col justify-between gap-3 ${
                    selectedPurpose === 'SPECIAL_OFFER'
                      ? 'bg-rose-950/50 border-rose-500/80 ring-2 ring-rose-500/40 shadow-lg shadow-rose-950/50'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-400 flex items-center justify-center">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">
                      {isUrdu ? 'خصوصی آفر و سیل' : 'Special Offers'}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {isUrdu ? 'شاندار افتتاح، عید مبارک اور دھماکہ سیل' : 'Grand opening, Eid festive greetings, sale'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 4 & 5: TEMPLATE CATALOG CARDS (VISUAL DECISION) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-white flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-black">
                      2
                    </span>
                    <span>{isUrdu ? 'ڈیزائن ٹیمپلیٹ منتخب کریں' : 'Choose Your Creative Template'}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isUrdu ? 'اپنے پسندیدہ فارمیٹ پر کلک کریں' : 'Visual templates engineered for broadcast screen readability'}
                  </p>
                </div>
              </div>

              {/* Template Cards Grid (with Requirement 11 empty state) */}
              {currentTemplates.length === 0 ? (
                <div className="p-10 text-center rounded-3xl bg-slate-900 border border-slate-800 space-y-2">
                  <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
                  <h4 className="font-extrabold text-sm text-white">
                    {isUrdu ? 'نئے ڈیزائنز جلد آرہے ہیں' : 'New designs are coming soon.'}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {isUrdu
                      ? 'اس مقصد کے لیے نئے براڈکاسٹ ڈیزائنز جلد لائیو ہوں گے۔'
                      : 'New creative templates for this category are being prepared for broadcast.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {currentTemplates.map((tmpl) => {
                  const isSelected = selectedTemplate.id === tmpl.id;
                  return (
                    <div
                      key={tmpl.id}
                      onClick={() => setSelectedTemplate(tmpl)}
                      className={`rounded-3xl border overflow-hidden cursor-pointer transition flex flex-col justify-between ${
                        isSelected
                          ? 'bg-slate-900 border-emerald-500 ring-2 ring-emerald-500/40 shadow-xl'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {/* Top Visual Miniature */}
                      <div className={`p-4 bg-gradient-to-r ${tmpl.previewBgGradient} border-b border-slate-800/80 space-y-2`}>
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-white/10 text-white border border-white/20">
                            {isUrdu ? tmpl.categoryLabelUrdu : tmpl.categoryLabel}
                          </span>
                          <span className="text-[11px] font-mono font-black text-amber-300 flex items-center gap-1">
                            <Coins className="w-3.5 h-3.5" />
                            <span>{tmpl.coinPrice === 0 ? 'FREE' : `${tmpl.coinPrice} Coins`}</span>
                          </span>
                        </div>

                        {/* Simulated Mini Banner */}
                        <div className="p-2.5 rounded-xl bg-slate-950/80 border border-white/20 flex items-center gap-2.5">
                          <div className={`w-8 h-8 bg-white/20 flex items-center justify-center text-[10px] font-bold text-white shrink-0 ${
                            tmpl.specs.shape === 'circle' ? 'rounded-full' : 'rounded-lg'
                          }`}>
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-black text-white truncate">
                              {isUrdu ? tmpl.nameUrdu : tmpl.name}
                            </div>
                            <div className="text-[10px] text-emerald-300 font-mono truncate">
                              {tmpl.placementLabel}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          <h4 className="font-extrabold text-sm text-white">
                            {isUrdu ? tmpl.nameUrdu : tmpl.name}
                          </h4>
                          <p className="text-[11px] text-slate-400 line-clamp-2">
                            {isUrdu ? tmpl.recommendedUseUrdu : tmpl.recommendedUse}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">
                            {tmpl.availableThemes.length} {isUrdu ? 'تھیمز دستیاب' : 'themes available'}
                          </span>
                          <button
                            type="button"
                            className={`px-3 py-1 rounded-xl font-bold transition text-xs ${
                              isSelected
                                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                : 'bg-slate-800 hover:bg-slate-700 text-white'
                            }`}
                          >
                            {isSelected ? (isUrdu ? 'منتخب شدہ' : 'Selected') : (isUrdu ? 'منتخب کریں' : 'Use Template')}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

            {/* SECTION 6 & 7 & 8: CUSTOMIZATION PANEL & LIVE REALISTIC PREVIEW */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-white flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-black">
                      3
                    </span>
                    <span>{isUrdu ? 'آسان تفصیلات و فوری لائیو پریویو' : 'Controlled Customization & Instant Preview'}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isUrdu ? 'تفصیلات درج کریں، پریویو فوراً اپ ڈیٹ ہوگا' : 'Add text and photo — changes update instantly in the broadcast view'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* LEFT: Controlled Form Controls (7 cols) */}
                <div className="lg:col-span-5 space-y-4 bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-6 shadow-xl">
                  {/* Photo / Logo Upload via UniversalImageUploader */}
                  {selectedTemplate.supportedFields.hasLogo && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                        <span>{isUrdu ? selectedTemplate.supportedFields.logoLabelUrdu : selectedTemplate.supportedFields.logoLabel}</span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          {selectedTemplate.specs.shape === 'circle' ? 'Circle' : 'Square/Banner'}
                        </span>
                      </label>

                      <UniversalImageUploader
                        value={creative.imageUrl}
                        onChange={(dataUrl) => handleFieldChange('imageUrl', dataUrl)}
                        onRemove={() => handleFieldChange('imageUrl', '')}
                        shape={selectedTemplate.specs.shape}
                        aspectRatio={selectedTemplate.specs.aspectRatio}
                        label=""
                        placeholderText={isUrdu ? 'گیلری سے تصویر منتخب کریں' : 'Tap to select photo from device'}
                        helperText={isUrdu ? 'خودکار طور پر سائز ایڈجسٹ ہو جاتا ہے' : 'Device picker with auto crop & compression'}
                      />
                    </div>
                  )}

                  {/* Business / Person Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-200">
                      {isUrdu ? 'آپ کا یا کاروبار کا نام' : 'Business or Individual Name'}
                    </label>
                    <input
                      type="text"
                      value={creative.businessOrPersonName || ''}
                      onChange={(e) => handleFieldChange('businessOrPersonName', e.target.value)}
                      placeholder={isUrdu ? 'مثلاً: الشریف اسپورٹس' : 'e.g. Al-Madina Motors'}
                      maxLength={40}
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition font-semibold"
                    />
                  </div>

                  {/* Short Headline */}
                  {selectedTemplate.supportedFields.hasHeadline && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                        <span>{isUrdu ? 'ہیڈ لائن پیغام' : 'Headline Slogan'}</span>
                        <span className="text-[10px] text-slate-500">
                          {creative.headline?.length || 0}/{selectedTemplate.supportedFields.headlineMaxLen}
                        </span>
                      </label>
                      <input
                        type="text"
                        value={creative.headline || ''}
                        onChange={(e) => handleFieldChange('headline', e.target.value)}
                        placeholder={
                          isUrdu
                            ? selectedTemplate.supportedFields.headlinePlaceholderUrdu
                            : selectedTemplate.supportedFields.headlinePlaceholder
                        }
                        maxLength={selectedTemplate.supportedFields.headlineMaxLen}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  )}

                  {/* Offer / Promotion Text */}
                  {selectedTemplate.supportedFields.hasOffer && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                        <span>{isUrdu ? 'خصوصی آفر یا رعایت (اختیاری)' : 'Offer / Deal Text (Optional)'}</span>
                        <span className="text-[10px] text-slate-500">
                          {creative.offerText?.length || 0}/{selectedTemplate.supportedFields.offerMaxLen}
                        </span>
                      </label>
                      <input
                        type="text"
                        value={creative.offerText || ''}
                        onChange={(e) => handleFieldChange('offerText', e.target.value)}
                        placeholder={
                          isUrdu
                            ? selectedTemplate.supportedFields.offerPlaceholderUrdu
                            : selectedTemplate.supportedFields.offerPlaceholder
                        }
                        maxLength={selectedTemplate.supportedFields.offerMaxLen}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  )}

                  {/* Contact Number / WhatsApp */}
                  {selectedTemplate.supportedFields.hasContact && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-200">
                        {isUrdu ? 'رابطہ نمبر / واٹس ایپ' : 'Phone / WhatsApp'}
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                        <input
                          type="text"
                          value={creative.contactNumber || ''}
                          onChange={(e) => handleFieldChange('contactNumber', e.target.value)}
                          placeholder={selectedTemplate.supportedFields.contactPlaceholder}
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {/* Optional Location */}
                  {selectedTemplate.supportedFields.hasLocation && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-200">
                        {isUrdu ? 'شہر یا مقام' : 'Location / City'}
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                        <input
                          type="text"
                          value={creative.location || ''}
                          onChange={(e) => handleFieldChange('location', e.target.value)}
                          placeholder="e.g. Lahore / DHA / Rawalpindi"
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                        />
                      </div>
                    </div>
                  )}

                  {/* Theme Palette Swatches */}
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{isUrdu ? 'براڈکاسٹ کلر تھیم' : 'Broadcast Color Theme'}</span>
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {isUrdu ? selectedTheme.nameUrdu : selectedTheme.name}
                      </span>
                    </label>

                    <div className="grid grid-cols-3 gap-2">
                      {CREATIVE_THEMES.filter((th) => selectedTemplate.availableThemes.includes(th.id)).map((th) => {
                        const isChosen = selectedTheme.id === th.id;
                        return (
                          <div
                            key={th.id}
                            onClick={() => setSelectedTheme(th)}
                            className={`p-2 rounded-2xl border cursor-pointer transition flex items-center gap-2 ${
                              isChosen
                                ? 'bg-slate-800 border-white ring-2 ring-white/30 text-white'
                                : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-400'
                            }`}
                          >
                            <div
                              className="w-4 h-4 rounded-full shrink-0 border border-white/40 shadow-sm"
                              style={{ backgroundColor: th.primaryColor }}
                            />
                            <span className="text-[10px] font-bold truncate">
                              {th.name.split(' ')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Target Live Match Selection */}
                  <div className="space-y-1 pt-2 border-t border-slate-800">
                    <label className="text-xs font-bold text-slate-200">
                      {isUrdu ? 'ہدف لائیو میچ' : 'Target Live Match'}
                    </label>
                    <select
                      value={selectedMatchId}
                      onChange={(e) => setSelectedMatchId(e.target.value)}
                      className="w-full px-3 py-2 rounded-2xl bg-slate-950 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-emerald-500 transition"
                    >
                      {availableMatches.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.matchTitle || `${m.teamA.teamName} vs ${m.teamB.teamName}`} ({m.status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* RIGHT: REALISTIC LIVE SCREEN PREVIEW & ACTIONS (7 cols) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Live Interactive Preview Box */}
                  <LiveAdBroadcastPreview
                    template={selectedTemplate}
                    theme={selectedTheme}
                    creative={creative}
                    matchTitle={matchTitle}
                    isUrdu={isUrdu}
                  />

                  {/* Actions Bar */}
                  <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
                    <div className="space-y-0.5 text-center sm:text-left">
                      <div className="text-xs font-bold text-white flex items-center justify-center sm:justify-start gap-1.5">
                        <span>{isUrdu ? 'قیمت برائے لائیو ایئرٹائم:' : 'Airtime Investment:'}</span>
                        <span className="text-amber-400 font-mono font-black text-sm">
                          {selectedTemplate.coinPrice === 0 ? 'FREE' : `${selectedTemplate.coinPrice} Coins`}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          ({selectedTemplate.pricePKR === 0 ? 'Free' : `Rs. ${selectedTemplate.pricePKR} PKR`})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {isUrdu ? 'ڈرافٹ بغیر کسی معاوضے کے محفوظ کریں' : 'Save draft anytime for free and launch when ready'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={handleSaveDraft}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{isUrdu ? 'ڈرافٹ محفوظ کریں' : 'Save Draft'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenSchedule}
                        className="flex-1 sm:flex-none px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-950 font-black text-xs transition shadow-lg flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-4 h-4 text-slate-950" />
                        <span>{isUrdu ? 'لائیو شیڈول پر جائیں' : 'Continue to Schedule'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : activeTab === 'MY_DRAFTS' ? (
          /* ================= SECTION 11: SAVED DRAFTS TAB ================= */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  {isUrdu ? 'آپ کے محفوظ کردہ اشتہارات' : 'Your Saved Ad Creatives'}
                </h3>
                <p className="text-xs text-slate-400">
                  {isUrdu ? 'کسی بھی محفوظ ڈرافٹ کو ایڈٹ، نقل یا ڈیلیٹ کریں' : 'Edit, preview, duplicate, or schedule your saved campaign drafts'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('CREATE')}
                className="px-3.5 py-1.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isUrdu ? 'نیا بنائیں' : 'Create New'}</span>
              </button>
            </div>

            {drafts.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-500 mx-auto flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-sm text-white">
                  {isUrdu ? 'کوئی محفوظ ڈرافٹ موجود نہیں' : 'No Saved Drafts Yet'}
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {isUrdu
                    ? 'پہلا اشتہار چند سیکنڈ میں بنائیں اور لائیو اسکرین پر آزمائیں'
                    : 'Create your first broadcast ad in seconds and see it live on CricSphere.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('CREATE')}
                  className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition"
                >
                  {isUrdu ? 'ابھی شروع کریں' : 'Create an Ad Now'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {drafts.map((d) => {
                  const tmpl = liveAdMarketplaceService.getTemplateById(d.templateId);
                  const th = liveAdMarketplaceService.getThemeById(d.theme);
                  return (
                    <div
                      key={d.id}
                      className="p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between gap-3 shadow-lg"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-slate-800 text-slate-300 border border-slate-700">
                            {d.purpose}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {new Date(d.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        {/* Thumbnail or Badge */}
                        <div className="flex items-center gap-3">
                          {d.imageUrl ? (
                            <img
                              src={d.imageUrl}
                              alt="Thumbnail"
                              className="w-12 h-12 rounded-xl object-cover border border-white/20 shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-600 shrink-0">
                              <Sparkles className="w-5 h-5 text-amber-400" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <h5 className="font-extrabold text-xs text-white truncate">
                              {d.businessOrPersonName || 'Untitled Creative'}
                            </h5>
                            <p className="text-[11px] font-semibold text-amber-300 truncate">
                              {d.headline || 'No headline set'}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {tmpl?.name || 'Standard Template'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => handleLoadDraft(d)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition"
                        >
                          {isUrdu ? 'ایڈٹ کریں' : 'Edit & Preview'}
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDuplicateDraft(d.id)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
                            title="Duplicate"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDraft(d.id)}
                            className="p-1.5 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ================= SECTION 12: MY CAMPAIGNS & AIRTIME TAB ================= */
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white flex items-center gap-2">
                  <Tv className="w-5 h-5 text-cyan-400" />
                  <span>{isUrdu ? 'آپ کی لائیو مہمات اور ایئرٹائم ٹریکنگ' : 'Your Live Campaigns & Airtime Tracker'}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  {isUrdu
                    ? 'براہ راست اسکرین ڈسپلے، ادا شدہ دورانیہ، باقی سیکنڈز اور آٹو ریفنڈ لاگز'
                    : 'Real-time broadcast plays, verified airtime delivery, and automated compensation status.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadUserCampaigns}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'تازہ کریں' : 'Refresh'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsUserAnalyticsOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition shadow"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'مکمل لاگز دیکھیں' : 'View Full Delivery Ledger'}</span>
                </button>
              </div>
            </div>

            {userCampaigns.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-500 mx-auto flex items-center justify-center">
                  <Radio className="w-6 h-6 text-cyan-400" />
                </div>
                <h4 className="font-bold text-sm text-white">
                  {isUrdu ? 'ابھی تک کوئی لائیو مہم نہیں ہے' : 'No Live Campaigns Yet'}
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {isUrdu
                    ? 'کسی بھی لائیو میچ کے لیے اشتہار شیڈول کریں اور سیکنڈ بہ سیکنڈ ڈسپلے ٹریک کریں۔'
                    : 'Create and launch your first live broadcast ad to track airtime and live match viewers.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('CREATE')}
                  className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition"
                >
                  {isUrdu ? 'اشتہار بنائیں' : 'Create an Ad Now'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {userCampaigns.map((camp) => {
                  const played = camp.actualPlayDurationSeconds || 0;
                  const total = camp.purchasedDurationSeconds || 1;
                  const pct = Math.min(100, Math.round((played / total) * 100));

                  const getStatusBadgeClass = (st: string) => {
                    switch (st) {
                      case 'ACTIVE':
                        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse';
                      case 'QUEUED':
                      case 'APPROVED':
                        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
                      case 'COMPLETED':
                        return 'bg-slate-800 text-slate-300 border-slate-700';
                      case 'REFUNDED':
                        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
                      case 'REJECTED':
                      case 'CANCELLED':
                        return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
                      default:
                        return 'bg-slate-800 text-slate-300 border-slate-700';
                    }
                  };

                  return (
                    <div
                      key={camp.id}
                      className="p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition space-y-3.5 shadow-lg"
                    >
                      <div className="flex items-center justify-between">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${getStatusBadgeClass(camp.status)}`}>
                          {camp.status}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {new Date(camp.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {camp.creativeSnapshot?.imageUrl ? (
                          <img
                            src={camp.creativeSnapshot.imageUrl}
                            alt="Logo"
                            className="w-12 h-12 rounded-2xl object-cover border border-white/20 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-amber-400 shrink-0">
                            <Radio className="w-6 h-6" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <h4 className="font-extrabold text-sm text-white truncate">
                            {camp.creativeSnapshot?.businessOrPersonName || 'Live Sponsor'}
                          </h4>
                          <p className="text-xs text-amber-300 font-semibold truncate">
                            {camp.creativeSnapshot?.headline || 'Match Presentation Partner'}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {camp.matchTitle || `Match: ${camp.matchId}`}
                          </p>
                        </div>
                      </div>

                      {/* Airtime Delivery Progress */}
                      <div className="space-y-1.5 p-3 rounded-2xl bg-slate-950/70 border border-slate-800">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Broadcast Airtime Delivered:</span>
                          <span className="font-mono font-bold text-white">
                            {played}s / {total}s ({pct}%)
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] pt-1 text-slate-400 font-mono">
                          <span>Plays: <strong className="text-white">{camp.numberOfPlays || 0}</strong></span>
                          <span>Remaining: <strong className="text-amber-400">{camp.remainingDurationSeconds || 0}s</strong></span>
                          <span>Coins: <strong className="text-emerald-400">{camp.totalCoinsSpent || 0}</strong></span>
                        </div>
                      </div>

                      {camp.compensatedCoins && (
                        <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                          <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>Auto-Refund Compensation: <strong>+{camp.compensatedCoins} Coins</strong> returned to wallet</span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-[10px] font-mono text-slate-500">ID: {camp.id}</span>
                        <button
                          type="button"
                          onClick={() => setIsUserAnalyticsOpen(true)}
                          className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition"
                        >
                          Delivery Logs &rarr;
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= SCHEDULE & COIN CONFIRMATION MODAL ================= */}
        {isScheduleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
            <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
                    <Radio className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base text-white">
                      {isUrdu ? 'لائیو براڈکاسٹ آرڈر اور شیڈول' : 'Schedule Live Broadcast Ad'}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {isUrdu ? 'کوائنز کی کٹوتی اور اسکرین ٹائم کا انتخاب' : 'Select airtime duration and confirm coin investment'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto space-y-4 text-xs">
                {orderCompletedData ? (
                  /* Order Success State */
                  <div className="text-center py-6 space-y-4 animate-in zoom-in-95 duration-200">
                    <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 mx-auto flex items-center justify-center text-3xl">
                      ✓
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-white">
                        {isUrdu ? 'مبارک ہو! آپ کا اشتہار کیو میں شامل ہو گیا ہے' : 'Order Confirmed & Queued!'}
                      </h4>
                      <p className="text-slate-300 mt-1">
                        {isUrdu
                          ? 'آپ کا اشتہار براہ راست اسکرین پر نظر آنے کے لیے تیار ہے۔'
                          : 'Your creative has been injected into the Live Graphics Queue and verified.'}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-left space-y-1.5 font-mono text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Campaign ID:</span>
                        <span className="text-emerald-400 font-bold">{orderCompletedData.campaign?.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Order ID:</span>
                        <span className="text-cyan-400 font-bold">{orderCompletedData.order?.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Airtime:</span>
                        <span className="text-white font-bold">{selectedDurationMinutes} Minutes ({selectedDurationMinutes * 60}s)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Coins Deducted:</span>
                        <span className="text-amber-400 font-bold">{calculatedCoins} Coins</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsScheduleModalOpen(false);
                          setActiveTab('MY_CAMPAIGNS');
                        }}
                        className="flex-1 py-2.5 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs transition"
                      >
                        {isUrdu ? 'مہم ٹریک کریں' : 'Track Campaign Airtime'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsScheduleModalOpen(false)}
                        className="py-2.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition"
                      >
                        {isUrdu ? 'بند کریں' : 'Close'}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Order Configuration Form */
                  <>
                    {/* Creative Summary Card */}
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-3">
                      {creative.imageUrl ? (
                        <img
                          src={creative.imageUrl}
                          alt="Creative"
                          className="w-12 h-12 rounded-xl object-cover border border-white/20 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-amber-400 shrink-0">
                          <Radio className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h4 className="font-extrabold text-sm text-white truncate">
                          {creative.businessOrPersonName || 'Live Sponsor'}
                        </h4>
                        <p className="text-xs text-amber-300 font-semibold truncate">
                          {creative.headline || 'Presentation Partner'}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {selectedTemplate.name} • {matchTitle}
                        </p>
                      </div>
                    </div>

                    {/* Choose Duration */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-200 flex items-center justify-between">
                        <span>{isUrdu ? 'ایئرٹائم دورانیہ منتخب کریں:' : 'Select Airtime Duration:'}</span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          {isUrdu ? 'اوورز کے دوران متعدد بار نشر ہو گا' : 'Plays across live overs and highlights'}
                        </span>
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {[1, 2, 3, 5].map((mins) => {
                          const isSel = selectedDurationMinutes === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => setSelectedDurationMinutes(mins)}
                              className={`py-2 px-2 rounded-2xl border text-center transition flex flex-col items-center justify-center ${
                                isSel
                                  ? 'bg-amber-500/20 border-amber-400 text-amber-300 ring-2 ring-amber-500/30 font-black'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                              }`}
                            >
                              <span className="text-xs">{mins} {mins === 1 ? 'Min' : 'Mins'}</span>
                              <span className="text-[9px] text-slate-500 font-mono">{mins * 60}s</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active Promotions / Offers */}
                    {activeOffers.length > 0 && (
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-200 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-amber-400" />
                          <span>{isUrdu ? 'دستیاب پروموشنل آفرز:' : 'Available Promotional Offers:'}</span>
                        </label>
                        <div className="space-y-1.5">
                          <div
                            onClick={() => setSelectedOffer(null)}
                            className={`p-2 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                              !selectedOffer
                                ? 'bg-slate-800 border-slate-600 text-white'
                                : 'bg-slate-950/60 border-slate-800 text-slate-400'
                            }`}
                          >
                            <span>Standard Regular Rate</span>
                            <span className="font-mono text-[10px]">No discount</span>
                          </div>

                          {activeOffers.map((off) => {
                            const isOff = selectedOffer?.id === off.id;
                            return (
                              <div
                                key={off.id}
                                onClick={() => setSelectedOffer(off)}
                                className={`p-2 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                                  isOff
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold">{off.title}</span>
                                    <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase bg-amber-500/30 text-amber-300">
                                      {off.discountType}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-slate-400">{off.description}</p>
                                </div>
                                <span className="font-bold text-amber-400 text-xs shrink-0">
                                  {off.discountType === 'FREE' ? 'FREE' : off.discountType === 'PERCENTAGE_DISCOUNT' ? `${off.discountValue}% OFF` : `-${off.discountValue} Coins`}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Transparent Coin Breakdown (Requirement 7) */}
                    <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 font-mono text-xs">
                      <div className="flex justify-between items-center text-slate-400">
                        <span>Current Balance:</span>
                        <span className="font-bold text-white">{wallet.coinBalance.toLocaleString()} CS Coins</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-400">
                        <span>Selected Template:</span>
                        <span className="text-slate-300">{selectedTemplate.name}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-400">
                        <span>Airtime Duration:</span>
                        <span className="text-slate-300">{selectedDurationMinutes} minutes ({selectedDurationMinutes * 60}s)</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-400">
                        <span>Rate:</span>
                        <span className="text-slate-300">{baseRatePerMinute.toLocaleString()} Coins / minute</span>
                      </div>
                      {appliedOfferName && (
                        <div className="flex justify-between items-center text-amber-400 font-bold">
                          <span>Promotion Applied:</span>
                          <span>{appliedOfferName}</span>
                        </div>
                      )}
                      <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm font-black text-amber-300">
                        <span>Total Required:</span>
                        <span>{calculatedCoins.toLocaleString()} Coins</span>
                      </div>
                      <div className="flex justify-between items-center pt-1 text-xs text-slate-400">
                        <span>Remaining Balance:</span>
                        <span className={`font-bold ${hasSufficientCoins ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {remainingCoins.toLocaleString()} Coins
                        </span>
                      </div>
                    </div>

                    {/* Insufficient Coins Warning (Requirement 11) */}
                    {!hasSufficientCoins && (
                      <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                          <div>
                            <div className="font-extrabold text-xs text-white">
                              {isUrdu ? 'کوائنز ناکافی ہیں۔' : 'Not enough Coins.'}
                            </div>
                            <div className="text-[11px] text-rose-300">
                              {isUrdu
                                ? `آپ کو اس دورانیہ کے لیے مزید ${Math.abs(remainingCoins)} کوائنز درکار ہیں۔`
                                : `You need ${Math.abs(remainingCoins)} more coins to broadcast this ad.`}
                            </div>
                          </div>
                        </div>
                        {onOpenCheckout && (
                          <button
                            type="button"
                            onClick={() => onOpenCheckout()}
                            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shrink-0 transition shadow"
                          >
                            {isUrdu ? 'کوائنز خریدیں' : 'Buy Coins'}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Primary CTA (Requirement 7) */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={handleConfirmOrder}
                        disabled={!hasSufficientCoins || isSubmittingOrder}
                        className={`w-full py-3 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wide transition shadow-xl flex items-center justify-center gap-2 ${
                          !hasSufficientCoins || isSubmittingOrder
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950'
                        }`}
                      >
                        {isSubmittingOrder ? (
                          <>
                            <RotateCcw className="w-4 h-4 animate-spin" />
                            <span>Processing Server Transaction...</span>
                          </>
                        ) : (
                          <>
                            <Coins className="w-4 h-4 text-slate-950" />
                            <span>
                              {isUrdu
                                ? `${calculatedCoins.toLocaleString()} کوائنز استعمال کریں`
                                : `CONFIRM & USE ${calculatedCoins.toLocaleString()} COINS`}
                            </span>
                          </>
                        )}
                      </button>
                      <p className="text-[10px] text-center text-slate-400 mt-2">
                        {isUrdu
                          ? 'بغیر دکھائے گئے سیکنڈز میچ ختم ہونے پر خودکار طور پر کوائنز میں ریفنڈ ہو جائیں گے۔'
                          : 'Atomic ledger transaction. Unused airtime automatically refunded upon match conclusion.'}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= ADMIN & USER MODALS ================= */}
        <AdminTemplateManagerModal
          isOpen={isAdminTemplatesOpen}
          onClose={() => setIsAdminTemplatesOpen(false)}
          currentUser={currentUser}
        />

        <AdminOffersPromotionsModal
          isOpen={isAdminOffersOpen}
          onClose={() => setIsAdminOffersOpen(false)}
          currentUser={currentUser}
        />

        <UserCampaignAnalyticsModal
          isOpen={isUserAnalyticsOpen}
          onClose={() => setIsUserAnalyticsOpen(false)}
          currentUser={currentUser}
          onOpenAdvertising={() => {
            setIsUserAnalyticsOpen(false);
            setActiveTab('CREATE');
          }}
        />

        <AdminAdvertisingControlCenterModal
          isOpen={isAdminControlCenterOpen}
          onClose={() => setIsAdminControlCenterOpen(false)}
          currentUser={currentUser}
        />
      </div>
    </div>
  );
};
