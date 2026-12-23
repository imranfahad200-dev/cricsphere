import React, { useState, useEffect, useMemo } from 'react';
import {
  CreativePurpose,
  CreativePlacement,
  CreativeThemeOption,
  UserAdCreative,
  AdvertisingCampaign,
} from '../../types/advertisingTypes';
import {
  liveAdMarketplaceService,
  CREATIVE_THEMES,
} from '../../services/liveAdMarketplaceService';
import { broadcastService } from '../../services/broadcastService';
import { cricketEngine } from '../../services/cricketEngine';
import {
  CricketMatch,
  BroadcastActiveGraphic,
  BroadcastGraphicQueueItem,
} from '../../types';
import { isAppAdmin } from '../../utils/rbac';
import { LiveAdBroadcastPreview } from './LiveAdBroadcastPreview';
import { UniversalImageUploader } from '../common/UniversalImageUploader';
import { AdminAdvertisingControlCenterModal } from './AdminAdvertisingControlCenterModal';
import { Back3DButton } from '../common/Back3DButton';
import {
  Radio,
  Play,
  Square,
  ListPlus,
  Save,
  Copy,
  Trash2,
  Edit3,
  Plus,
  Building2,
  Tag,
  User,
  Trophy,
  Palette,
  Layers,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  Settings,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';

interface LiveAdMarketplaceViewProps {
  initialMatchId?: string;
  onBack: () => void;
  currentUser?: any;
  onOpenCheckout?: (productId?: string) => void;
}

const CORE_THEMES: CreativeThemeOption[] = CREATIVE_THEMES.slice(0, 7);

const PLACEMENT_OPTIONS: Array<{
  id: CreativePlacement;
  label: string;
  hint: string;
}> = [
  { id: 'SCOREBUG_LOWER_STRAP', label: 'Lower Strap', hint: 'Runs neatly along the bottom' },
  { id: 'OVER_BREAK_SPOTLIGHT', label: 'Spotlight Card', hint: 'Full centered broadcast feature' },
  { id: 'SCOREBOARD_SIDE_BANNER', label: 'Side Banner', hint: 'Compact floating corner card' },
];

const PURPOSE_OPTIONS: Array<{
  id: CreativePurpose;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'BUSINESS', label: 'Business', icon: Building2 },
  { id: 'SPECIAL_OFFER', label: 'Offer', icon: Tag },
  { id: 'PERSONAL', label: 'Wish / Greeting', icon: User },
  { id: 'CRICKET', label: 'Team / Sponsor', icon: Trophy },
];

const DURATION_OPTIONS = [6, 10, 12, 15, 20, 30, 45];

interface UnifiedAdRecord {
  id: string;
  source: 'LOCAL' | 'CAMPAIGN';
  purpose: CreativePurpose;
  placement: CreativePlacement;
  themeId: CreativeThemeOption['id'];
  businessOrPersonName: string;
  headline: string;
  offerText?: string;
  contactNumber?: string;
  location?: string;
  imageUrl?: string;
  durationSeconds: number;
  updatedAt: string;
  originalDraft?: UserAdCreative;
}

export const LiveAdMarketplaceView: React.FC<LiveAdMarketplaceViewProps> = ({
  initialMatchId,
  onBack,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'CREATE' | 'LIBRARY'>('CREATE');
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  // Target Match + Live Broadcast state
  const [availableMatches, setAvailableMatches] = useState<CricketMatch[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    if (initialMatchId) return initialMatchId;
    const live = cricketEngine.getLiveMatches();
    if (live.length > 0) return live[0].id;
    return cricketEngine.getMatches()[0]?.id || '';
  });
  const [activeLiveGraphic, setActiveLiveGraphic] = useState<BroadcastActiveGraphic | null>(null);
  const [broadcastQueue, setBroadcastQueue] = useState<BroadcastGraphicQueueItem[]>([]);

  // Unified Editor State
  const [selectedPurpose, setSelectedPurpose] = useState<CreativePurpose>('BUSINESS');
  const [selectedPlacement, setSelectedPlacement] = useState<CreativePlacement>('SCOREBUG_LOWER_STRAP');
  const [selectedTheme, setSelectedTheme] = useState<CreativeThemeOption>(CORE_THEMES[1] || CORE_THEMES[0]);
  const [creative, setCreative] = useState<Partial<UserAdCreative>>({
    businessOrPersonName: '',
    headline: '',
    offerText: '',
    contactNumber: currentUser?.phone || currentUser?.normalizedPhone || '',
    location: '',
    imageUrl: '',
    durationSeconds: 12,
  });

  // Unified Library State (Merges Local Ads + Legacy Campaigns)
  const [localAds, setLocalAds] = useState<UserAdCreative[]>([]);
  const [legacyCampaigns, setLegacyCampaigns] = useState<AdvertisingCampaign[]>([]);
  const [libraryFilter, setLibraryFilter] = useState<'ALL' | CreativePurpose>('ALL');
  const [librarySearch, setLibrarySearch] = useState('');

  // Feedback State
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  // Load matches and saved local ads
  useEffect(() => {
    const refreshMatches = () => {
      const list = cricketEngine.getMatches();
      setAvailableMatches(list);
      setSelectedMatchId((prev) => {
        if (prev && list.some((m) => m.id === prev)) return prev;
        const live = list.find((m) => m.status === 'Live');
        return live?.id || list[0]?.id || '';
      });
    };

    refreshMatches();
    setLocalAds(liveAdMarketplaceService.getCreatives(currentUser?.id));

    const unsubAds = liveAdMarketplaceService.subscribe(() => {
      setLocalAds(liveAdMarketplaceService.getCreatives(currentUser?.id));
    });
    const unsubEngine = cricketEngine.subscribe(refreshMatches);

    return () => {
      unsubAds();
      unsubEngine();
    };
  }, [currentUser?.id]);

  // Load any previously saved server campaigns so nothing is lost after merging
  useEffect(() => {
    let active = true;
    fetch(`/api/ads/campaigns${currentUser?.id ? `?userId=${encodeURIComponent(currentUser.id)}` : ''}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.campaigns)) {
          setLegacyCampaigns(data.campaigns);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUser?.id]);

  // Subscribe directly to selected match's live broadcast graphic & queue
  useEffect(() => {
    if (!selectedMatchId) {
      setActiveLiveGraphic(null);
      setBroadcastQueue([]);
      return;
    }

    const syncNow = () => {
      setActiveLiveGraphic(broadcastService.getActiveGraphic(selectedMatchId));
      setBroadcastQueue(broadcastService.getQueue(selectedMatchId));
    };

    syncNow();
    const unsubQueue = broadcastService.subscribeToQueue(selectedMatchId, (q) => setBroadcastQueue(q));
    const interval = window.setInterval(() => {
      setActiveLiveGraphic(broadcastService.getActiveGraphic(selectedMatchId));
    }, 1000);

    return () => {
      unsubQueue();
      window.clearInterval(interval);
    };
  }, [selectedMatchId]);

  const selectedMatch = useMemo(
    () => availableMatches.find((m) => m.id === selectedMatchId) || null,
    [availableMatches, selectedMatchId]
  );

  const isAdLiveNow = useMemo(() => {
    if (!activeLiveGraphic) return false;
    const t = String(activeLiveGraphic.type || '');
    return (
      t === 'SPONSOR_BRAND_TAKEOVER' ||
      t === 'LIVE_AD_STRAP' ||
      t === 'LIVE_AD' ||
      t === 'LIVE_AD_TAKEOVER' ||
      Boolean(activeLiveGraphic.data?.isVerifiedAd)
    );
  }, [activeLiveGraphic]);

  // Merge local saved ads + legacy campaigns into ONE clean deduplicated library
  const unifiedLibrary = useMemo<UnifiedAdRecord[]>(() => {
    const records: UnifiedAdRecord[] = [];
    const seenIds = new Set<string>();

    for (const d of localAds) {
      const tmpl = d.templateId ? liveAdMarketplaceService.getTemplateById(d.templateId) : undefined;
      records.push({
        id: d.id,
        source: 'LOCAL',
        purpose: d.purpose || 'BUSINESS',
        placement: (tmpl?.placement || 'SCOREBUG_LOWER_STRAP') as CreativePlacement,
        themeId: d.theme || 'PREMIUM',
        businessOrPersonName: d.businessOrPersonName || 'Untitled Ad',
        headline: d.headline || '',
        offerText: d.offerText,
        contactNumber: d.contactNumber,
        location: d.location,
        imageUrl: d.imageUrl,
        durationSeconds: d.durationSeconds || 12,
        updatedAt: d.updatedAt || d.createdAt,
        originalDraft: d,
      });
      seenIds.add(d.id);
    }

    for (const camp of legacyCampaigns) {
      if (camp.creativeId && seenIds.has(camp.creativeId)) continue;
      if (seenIds.has(camp.id)) continue;
      const snap = camp.creativeSnapshot || ({} as any);
      if (!snap.businessOrPersonName && !snap.headline) continue;
      records.push({
        id: camp.id,
        source: 'CAMPAIGN',
        purpose: 'BUSINESS',
        placement: (camp.requestedPlacement || 'SCOREBUG_LOWER_STRAP') as CreativePlacement,
        themeId: camp.themeId || 'PREMIUM',
        businessOrPersonName: snap.businessOrPersonName || 'Saved Ad',
        headline: snap.headline || '',
        offerText: snap.offerText,
        contactNumber: snap.contactNumber,
        location: snap.location,
        imageUrl: snap.imageUrl,
        durationSeconds: Math.min(45, camp.purchasedDurationSeconds || 12),
        updatedAt: camp.updatedAt || camp.createdAt,
      });
      seenIds.add(camp.id);
    }

    return records
      .filter((r) => {
        if (libraryFilter !== 'ALL' && r.purpose !== libraryFilter) return false;
        if (librarySearch.trim()) {
          const q = librarySearch.toLowerCase();
          return (
            r.businessOrPersonName.toLowerCase().includes(q) ||
            r.headline.toLowerCase().includes(q) ||
            (r.offerText || '').toLowerCase().includes(q) ||
            (r.location || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
  }, [localAds, legacyCampaigns, libraryFilter, librarySearch]);

  const updateField = (field: keyof UserAdCreative, value: any) => {
    setCreative((prev) => {
      const next = { ...prev, [field]: value };
      const check = liveAdMarketplaceService.validateContentSafety(next);
      setValidationError(check.isValid ? null : check.error || 'Please review your ad text.');
      return next;
    });
  };

  const resolveTemplateForPlacement = (placement: CreativePlacement, purpose: CreativePurpose) => {
    const all = liveAdMarketplaceService.getTemplates();
    return (
      all.find((t) => t.placement === placement && t.purpose === purpose) ||
      all.find((t) => t.placement === placement) ||
      all[0]
    );
  };

  const resetEditor = () => {
    setCreative({
      businessOrPersonName: '',
      headline: '',
      offerText: '',
      contactNumber: currentUser?.phone || currentUser?.normalizedPhone || '',
      location: '',
      imageUrl: '',
      durationSeconds: 12,
    });
    setValidationError(null);
  };

  const saveCurrentCreative = (): UserAdCreative | null => {
    if (!creative.businessOrPersonName?.trim() || !creative.headline?.trim()) {
      showToast('error', 'Please enter Brand/Name and Headline first.');
      return null;
    }
    const check = liveAdMarketplaceService.validateContentSafety(creative);
    if (!check.isValid) {
      setValidationError(check.error || 'Please revise your text.');
      return null;
    }

    const template = resolveTemplateForPlacement(selectedPlacement, selectedPurpose);
    const saved = liveAdMarketplaceService.saveDraft({
      ...creative,
      userId: currentUser?.id || 'usr_guest',
      matchId: selectedMatchId,
      matchTitle: selectedMatch?.matchTitle,
      templateId: template?.id,
      purpose: selectedPurpose,
      theme: selectedTheme.id,
      durationSeconds: creative.durationSeconds || 12,
    });

    setCreative((prev) => ({ ...prev, id: saved.id }));
    return saved;
  };

  const handleSaveOnly = () => {
    const saved = saveCurrentCreative();
    if (saved) {
      showToast('success', 'Ad saved to library.');
    }
  };

  const handlePlayLiveNow = async () => {
    if (!selectedMatchId) {
      showToast('error', 'Select a match to play this ad graphic live.');
      return;
    }
    const saved = saveCurrentCreative();
    if (!saved) return;

    setIsWorking(true);
    const res = await liveAdMarketplaceService.playCreativeOnBroadcast(selectedMatchId, saved, {
      placement: selectedPlacement,
      purpose: selectedPurpose,
      themeId: selectedTheme.id,
      durationSeconds: creative.durationSeconds || 12,
    });
    setIsWorking(false);

    if (res.success) {
      setActiveLiveGraphic(broadcastService.getActiveGraphic(selectedMatchId));
      showToast('success', 'Ad graphic is now playing LIVE on broadcast!');
    } else {
      showToast('error', res.error || 'Could not launch ad graphic.');
    }
  };

  const handleQueueCurrent = async () => {
    if (!selectedMatchId) {
      showToast('error', 'Select a match first.');
      return;
    }
    const saved = saveCurrentCreative();
    if (!saved) return;

    setIsWorking(true);
    const res = await liveAdMarketplaceService.queueCreativeOnBroadcast(selectedMatchId, saved, {
      placement: selectedPlacement,
      purpose: selectedPurpose,
      themeId: selectedTheme.id,
      durationSeconds: creative.durationSeconds || 12,
    });
    setIsWorking(false);

    if (res.success) {
      showToast('success', 'Added to Live Broadcast Queue.');
    } else {
      showToast('error', res.error || 'Could not add to queue.');
    }
  };

  const handleStopLive = async () => {
    if (!selectedMatchId) return;
    await liveAdMarketplaceService.stopAdOnBroadcast(selectedMatchId);
    setActiveLiveGraphic(null);
    showToast('success', 'Live ad graphic stopped.');
  };

  const handleLoadRecordToEditor = (rec: UnifiedAdRecord) => {
    setSelectedPurpose(rec.purpose);
    setSelectedPlacement(rec.placement);
    setSelectedTheme(liveAdMarketplaceService.getThemeById(rec.themeId));
    setCreative({
      id: rec.source === 'LOCAL' ? rec.id : undefined,
      businessOrPersonName: rec.businessOrPersonName,
      headline: rec.headline,
      offerText: rec.offerText || '',
      contactNumber: rec.contactNumber || '',
      location: rec.location || '',
      imageUrl: rec.imageUrl || '',
      durationSeconds: rec.durationSeconds || 12,
    });
    setValidationError(null);
    setActiveTab('CREATE');
  };

  const handlePlayRecord = async (rec: UnifiedAdRecord) => {
    if (!selectedMatchId) {
      showToast('error', 'Select a match first.');
      return;
    }
    const res = await liveAdMarketplaceService.playCreativeOnBroadcast(
      selectedMatchId,
      {
        id: rec.source === 'LOCAL' ? rec.id : undefined,
        businessOrPersonName: rec.businessOrPersonName,
        headline: rec.headline,
        offerText: rec.offerText,
        contactNumber: rec.contactNumber,
        location: rec.location,
        imageUrl: rec.imageUrl,
        durationSeconds: rec.durationSeconds,
      },
      {
        placement: rec.placement,
        purpose: rec.purpose,
        themeId: rec.themeId,
        durationSeconds: rec.durationSeconds,
      }
    );
    if (res.success) {
      setActiveLiveGraphic(broadcastService.getActiveGraphic(selectedMatchId));
      showToast('success', `"${rec.businessOrPersonName}" is LIVE on broadcast!`);
    } else {
      showToast('error', res.error || 'Could not play ad.');
    }
  };

  const handleQueueRecord = async (rec: UnifiedAdRecord) => {
    if (!selectedMatchId) {
      showToast('error', 'Select a match first.');
      return;
    }
    const res = await liveAdMarketplaceService.queueCreativeOnBroadcast(
      selectedMatchId,
      {
        id: rec.source === 'LOCAL' ? rec.id : undefined,
        businessOrPersonName: rec.businessOrPersonName,
        headline: rec.headline,
        offerText: rec.offerText,
        contactNumber: rec.contactNumber,
        location: rec.location,
        imageUrl: rec.imageUrl,
        durationSeconds: rec.durationSeconds,
      },
      {
        placement: rec.placement,
        purpose: rec.purpose,
        themeId: rec.themeId,
        durationSeconds: rec.durationSeconds,
      }
    );
    if (res.success) {
      showToast('success', 'Queued for broadcast.');
    } else {
      showToast('error', res.error || 'Failed to queue.');
    }
  };

  const adQueueItems = useMemo(
    () =>
      broadcastQueue.filter(
        (q) =>
          q.type === 'SPONSOR_BRAND_TAKEOVER' ||
          q.category === 'SPONSOR' ||
          Boolean(q.data?.isVerifiedAd)
      ),
    [broadcastQueue]
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Unified Header */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Back3DButton onClick={onBack} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-black text-white truncate">
                  Broadcast Ads Studio
                </h1>
                {isAdLiveNow && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                    ON AIR
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Create transparent ad graphics and play them live directly on your broadcast.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Target Live Match Selector */}
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5">
              <Tv className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <select
                value={selectedMatchId}
                onChange={(e) => setSelectedMatchId(e.target.value)}
                className="bg-transparent text-xs font-bold text-white focus:outline-none max-w-[160px] sm:max-w-[220px]"
              >
                {availableMatches.length === 0 ? (
                  <option value="" className="bg-slate-900">No matches available</option>
                ) : (
                  availableMatches.map((m) => (
                    <option key={m.id} value={m.id} className="bg-slate-900">
                      {m.status === 'Live' ? 'LIVE • ' : ''}
                      {m.teamA.shortName || m.teamA.teamName} vs {m.teamB.shortName || m.teamB.teamName}
                    </option>
                  ))
                )}
              </select>
            </div>

            {isAdLiveNow && (
              <button
                type="button"
                onClick={handleStopLive}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black transition shadow-lg shadow-rose-950/50"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop Ad</span>
              </button>
            )}

            {isAppAdmin(currentUser) && (
              <button
                type="button"
                onClick={() => setIsAdminModalOpen(true)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition"
                title="Admin Advertising Controls"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Clean 2-Tab Navigation */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('CREATE')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition ${
              activeTab === 'CREATE'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow'
                : 'bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Create &amp; Go Live</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('LIBRARY')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition ${
              activeTab === 'LIBRARY'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow'
                : 'bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Ads Library</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-slate-950/70 text-slate-200 font-mono">
              {unifiedLibrary.length}
            </span>
          </button>
        </div>
      </header>

      {/* Toast Feedback */}
      {statusMessage && (
        <div className="fixed bottom-5 right-5 z-50 animate-in slide-in-from-bottom-4 duration-200">
          <div
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border shadow-2xl text-xs sm:text-sm font-bold backdrop-blur-xl ${
              statusMessage.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-950/90 border-rose-500/50 text-rose-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-5">
        {activeTab === 'CREATE' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: Clean Unified Ad Builder Form */}
            <div className="lg:col-span-6 space-y-4">
              {/* Purpose & Placement Card */}
              <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-300">
                    1. Type &amp; Broadcast Style
                  </span>
                  {creative.id && (
                    <button
                      type="button"
                      onClick={resetEditor}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-white"
                    >
                      <Plus className="w-3 h-3" />
                      New Ad
                    </button>
                  )}
                </div>

                {/* Purpose Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PURPOSE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = selectedPurpose === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedPurpose(opt.id)}
                        className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl border text-xs font-bold transition ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-white shadow'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-emerald-300' : ''}`} />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Placement Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PLACEMENT_OPTIONS.map((p) => {
                    const active = selectedPlacement === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlacement(p.id)}
                        className={`text-left p-2.5 rounded-2xl border transition ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400/60 text-white'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-black">{p.label}</div>
                        <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{p.hint}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Color Theme Swatches + Duration */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                      <Palette className="w-3.5 h-3.5 text-amber-400" />
                      <span>Theme: <strong className="text-white">{selectedTheme.name}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {CORE_THEMES.map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => setSelectedTheme(th)}
                          title={th.name}
                          className={`w-7 h-7 rounded-full border-2 transition ${
                            selectedTheme.id === th.id
                              ? 'border-white scale-110 shadow-lg'
                              : 'border-slate-700 opacity-75 hover:opacity-100'
                          }`}
                          style={{ background: `linear-gradient(135deg, ${th.primaryColor}, ${th.accentColor})` }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>On-Air Duration</span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {DURATION_OPTIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => updateField('durationSeconds', sec)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border transition ${
                            (creative.durationSeconds || 12) === sec
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Ad Content Details Form */}
              <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 sm:p-5 space-y-3.5">
                <div className="text-xs font-black uppercase tracking-wider text-slate-300">
                  2. Graphic Content
                </div>

                {validationError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{validationError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Brand / Shop / Name *
                    </label>
                    <input
                      type="text"
                      maxLength={48}
                      value={creative.businessOrPersonName || ''}
                      onChange={(e) => updateField('businessOrPersonName', e.target.value)}
                      placeholder="e.g. Royal Sports Arena"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Headline Message *
                    </label>
                    <input
                      type="text"
                      maxLength={65}
                      value={creative.headline || ''}
                      onChange={(e) => updateField('headline', e.target.value)}
                      placeholder="e.g. Flat 20% OFF on Cricket Kits"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Offer / Sub-text (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={creative.offerText || ''}
                    onChange={(e) => updateField('offerText', e.target.value)}
                    placeholder="e.g. Show this screen to claim discount"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Phone / WhatsApp (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={28}
                      value={creative.contactNumber || ''}
                      onChange={(e) => updateField('contactNumber', e.target.value)}
                      placeholder="0300-1234567"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      City / Location (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={36}
                      value={creative.location || ''}
                      onChange={(e) => updateField('location', e.target.value)}
                      placeholder="e.g. Lahore"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                {/* Logo / Image Uploader */}
                <div className="pt-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-300">
                      Logo or Photo (Optional)
                    </label>
                    {creative.imageUrl && (
                      <button
                        type="button"
                        onClick={() => updateField('imageUrl', '')}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 hover:text-rose-300"
                      >
                        <X className="w-3 h-3" />
                        Remove
                      </button>
                    )}
                  </div>
                  <UniversalImageUploader
                    value={creative.imageUrl || ''}
                    onChange={(url) => updateField('imageUrl', url)}
                    onRemove={() => updateField('imageUrl', '')}
                    label="Upload Logo / Ad Image"
                    shape="square"
                    size="sm"
                  />
                </div>
              </div>
            </div>

            {/* RIGHT: Live WYSIWYG Preview & Direct Broadcast Triggers */}
            <div className="lg:col-span-6 lg:sticky lg:top-32 space-y-4">
              <LiveAdBroadcastPreview
                placement={selectedPlacement}
                purpose={selectedPurpose}
                theme={selectedTheme}
                creative={creative}
                matchTitle={selectedMatch?.matchTitle || 'Select a Match'}
              />

              {/* Direct Broadcast Action Bar */}
              <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-300">
                    <Radio className={`w-3.5 h-3.5 ${isAdLiveNow ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`} />
                    {isAdLiveNow
                      ? `Live Now: ${activeLiveGraphic?.title || 'Ad Graphic'}`
                      : selectedMatch
                      ? `Ready for ${selectedMatch.teamA.shortName || selectedMatch.teamA.teamName} vs ${selectedMatch.teamB.shortName || selectedMatch.teamB.teamName}`
                      : 'Select a match in the header'}
                  </span>
                  {adQueueItems.length > 0 && (
                    <span className="text-[11px] font-mono text-cyan-300">
                      {adQueueItems.length} queued
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={isWorking || Boolean(validationError)}
                    onClick={handlePlayLiveNow}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 text-sm font-black shadow-lg shadow-emerald-950/50 transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play Live in Broadcast</span>
                  </button>

                  <button
                    type="button"
                    disabled={isWorking || Boolean(validationError)}
                    onClick={handleQueueCurrent}
                    className="inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 disabled:opacity-50 text-cyan-200 text-xs font-black transition"
                  >
                    <ListPlus className="w-4 h-4" />
                    <span>Add to Queue</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveOnly}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{creative.id ? 'Update in Library' : 'Save to Library'}</span>
                  </button>

                  {isAdLiveNow && (
                    <button
                      type="button"
                      onClick={handleStopLive}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-black transition"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop Live</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ================= UNIFIED ADS LIBRARY & LIVE QUEUE ================= */
          <div className="space-y-5">
            {/* Search & Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['ALL', 'BUSINESS', 'SPECIAL_OFFER', 'PERSONAL', 'CRICKET'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setLibraryFilter(f)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      libraryFilter === f
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {f === 'ALL'
                      ? 'All'
                      : f === 'SPECIAL_OFFER'
                      ? 'Offers'
                      : f === 'PERSONAL'
                      ? 'Wishes'
                      : f === 'CRICKET'
                      ? 'Team'
                      : 'Business'}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Search saved ads..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            {/* Active Broadcast Ad Queue */}
            {adQueueItems.length > 0 && (
              <div className="rounded-3xl bg-cyan-950/30 border border-cyan-500/35 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-300">
                    <Radio className="w-3.5 h-3.5 animate-pulse" />
                    <span>Broadcast Ad Queue ({adQueueItems.length})</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {adQueueItems.map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-950/70 border border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">{q.title}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {q.durationSeconds}s • {q.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            broadcastService.takeLive(selectedMatchId, q.id);
                            setActiveLiveGraphic(broadcastService.getActiveGraphic(selectedMatchId));
                            showToast('success', `"${q.title}" is now LIVE!`);
                          }}
                          className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                          title="Play Live Now"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() => broadcastService.removeFromQueue(selectedMatchId, q.id)}
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                          title="Remove from Queue"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Merged Ads Grid */}
            {unifiedLibrary.length === 0 ? (
              <div className="rounded-3xl bg-slate-900/60 border border-dashed border-slate-700 p-10 text-center space-y-3">
                <Sparkles className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-black text-white">No ads in your library yet</div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Create your first transparent broadcast ad graphic and play it live on air instantly.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('CREATE')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Ad Graphic
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {unifiedLibrary.map((rec) => {
                  const th = liveAdMarketplaceService.getThemeById(rec.themeId);
                  return (
                    <div
                      key={`${rec.source}_${rec.id}`}
                      className="rounded-3xl bg-slate-900/85 border border-slate-800 hover:border-slate-700 overflow-hidden flex flex-col justify-between transition shadow-lg"
                    >
                      <div
                        className="h-1.5 w-full"
                        style={{ background: `linear-gradient(90deg, ${th.primaryColor}, ${th.accentColor})` }}
                      />
                      <div className="p-4 space-y-3">
                        <div className="flex items-start gap-3">
                          {rec.imageUrl ? (
                            <img
                              src={rec.imageUrl}
                              alt={rec.businessOrPersonName}
                              className="w-12 h-12 rounded-xl object-cover border border-white/20 shrink-0"
                            />
                          ) : (
                            <div
                              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-black text-white"
                              style={{ backgroundColor: `${th.primaryColor}45`, border: `1px solid ${th.accentColor}66` }}
                            >
                              {rec.businessOrPersonName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-black text-white truncate">
                              {rec.businessOrPersonName}
                            </h3>
                            <p className="text-xs font-semibold truncate" style={{ color: th.accentColor }}>
                              {rec.headline}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-400">
                              <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 font-bold text-slate-300">
                                {rec.placement === 'OVER_BREAK_SPOTLIGHT'
                                  ? 'Spotlight'
                                  : rec.placement === 'SCOREBOARD_SIDE_BANNER'
                                  ? 'Side Banner'
                                  : 'Lower Strap'}
                              </span>
                              <span className="font-mono">{rec.durationSeconds}s</span>
                            </div>
                          </div>
                        </div>

                        {rec.offerText && (
                          <div className="text-[11px] text-slate-300 truncate bg-slate-950/60 px-2.5 py-1.5 rounded-xl border border-slate-800/80">
                            {rec.offerText}
                          </div>
                        )}
                      </div>

                      <div className="px-4 py-3 bg-slate-950/70 border-t border-slate-800/80 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePlayRecord(rec)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Play Live
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQueueRecord(rec)}
                          className="p-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30"
                          title="Add to Broadcast Queue"
                        >
                          <ListPlus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadRecordToEditor(rec)}
                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {rec.source === 'LOCAL' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                liveAdMarketplaceService.duplicateCreative(rec.id);
                                showToast('success', 'Ad duplicated.');
                              }}
                              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                              title="Duplicate"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                liveAdMarketplaceService.deleteDraft(rec.id);
                                if (creative.id === rec.id) resetEditor();
                                showToast('success', 'Ad deleted.');
                              }}
                              className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Admin Control Center (kept for admins only) */}
      {isAdminModalOpen && (
        <AdminAdvertisingControlCenterModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          currentUser={currentUser}
        />
      )}
    </div>
  );
};
