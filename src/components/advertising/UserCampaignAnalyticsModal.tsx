import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  RotateCcw,
  CheckCircle2,
  Clock,
  Tv,
  Coins,
  ShieldCheck,
  AlertTriangle,
  Radio,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { AdvertisingCampaign } from '../../types/advertisingTypes';

interface UserCampaignAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: any;
  onOpenAdvertising?: (matchId?: string) => void;
}

export const UserCampaignAnalyticsModal: React.FC<UserCampaignAnalyticsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onOpenAdvertising,
}) => {
  const [campaigns, setCampaigns] = useState<AdvertisingCampaign[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ads/campaigns${currentUser ? `?userId=${currentUser.id}` : ''}`);
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data.campaigns || []);
      }
    } catch (e) {
      console.warn('Failed to load campaigns', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadCampaigns();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s > 0 ? `${s}s` : ''}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'QUEUED':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'ACTIVE':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-black">
              📊
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-white text-base">Campaign Play-Time &amp; Delivery Analytics</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Live Broadcast Verified
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Audited airtime, verified match spectators, delivery events, and automatic compensation records.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadCampaigns}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {campaigns.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-slate-950/60 border border-slate-800 space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-500 mx-auto flex items-center justify-center font-black">
                📢
              </div>
              <h4 className="font-bold text-sm text-white">No Live Advertising Campaigns Yet</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Launch your first broadcast campaign to see real-time spectator delivery logs and play-time statistics.
              </p>
              {onOpenAdvertising && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenAdvertising();
                  }}
                  className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition"
                >
                  Create an Ad Campaign
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3.5">
              {campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="p-4 rounded-3xl bg-slate-950/80 border border-slate-800 space-y-3 shadow-lg"
                >
                  {/* Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${getStatusBadge(camp.status)}`}>
                        {camp.status}
                      </span>
                      <h4 className="font-black text-sm text-white">
                        {camp.creativeSnapshot.businessOrPersonName || 'Advertisement'}
                      </h4>
                      <span className="text-xs text-slate-400 font-normal">
                        ({camp.creativeSnapshot.headline})
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-amber-400 font-mono font-bold flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" />
                        <span>{camp.totalCoinsSpent} Coins</span>
                      </span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-400 text-[11px]">
                        {new Date(camp.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Play-Time Tracking Metrics (Requirement 12) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-0.5">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Purchased Time</div>
                      <div className="text-base font-black text-white font-mono">
                        {formatSeconds(camp.purchasedDurationSeconds)}
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-0.5">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Actual Play Time</div>
                      <div className="text-base font-black text-emerald-400 font-mono">
                        {formatSeconds(camp.actualPlayDurationSeconds)}
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-0.5">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Remaining Airtime</div>
                      <div className="text-base font-black text-cyan-400 font-mono">
                        {formatSeconds(camp.remainingDurationSeconds)}
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-0.5">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Verified Audience</div>
                      <div className="text-base font-black text-amber-300 font-mono">
                        {camp.estimatedAudienceReach ? `${camp.estimatedAudienceReach} Fans` : 'Live Broadcast'}
                      </div>
                    </div>
                  </div>

                  {/* Compensation Notice if applicable (Requirement 13) */}
                  {camp.compensatedCoins && camp.compensatedCoins > 0 && (
                    <div className="p-2.5 rounded-2xl bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Automatic Delivery Protection: {camp.compensatedCoins} unused coins refunded to wallet ledger.</span>
                      </div>
                      <span className="font-bold text-[10px] uppercase tracking-wider bg-amber-500/20 px-2 py-0.5 rounded-full">
                        Compensated
                      </span>
                    </div>
                  )}

                  {/* Delivery Events Feed */}
                  {camp.deliveryEvents && camp.deliveryEvents.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        <span>Delivery Events Log:</span>
                      </div>
                      <div className="space-y-1">
                        {camp.deliveryEvents.map((evt, idx) => (
                          <div
                            key={idx}
                            className="px-3 py-1.5 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-300 flex items-center justify-between"
                          >
                            <span className="font-medium text-emerald-300">{evt.action}</span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {evt.durationSeconds > 0 ? `${evt.durationSeconds}s` : ''} • {new Date(evt.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
