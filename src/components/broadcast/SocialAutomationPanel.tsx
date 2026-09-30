import React, { useState, useEffect } from 'react';
import { SocialPostDraft, BroadcastEvent } from '../../types';
import { broadcastService } from '../../services/broadcastService';
import {
  Share2,
  Check,
  Copy,
  Send,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Clock,
  Sparkles,
  Layers,
  Twitter,
  Facebook,
  Instagram,
  MessageCircle,
} from 'lucide-react';

interface SocialAutomationPanelProps {
  matchId: string;
  onNotify?: (msg: string) => void;
}

export const SocialAutomationPanel: React.FC<SocialAutomationPanelProps> = ({
  matchId,
  onNotify,
}) => {
  const [drafts, setDrafts] = useState<SocialPostDraft[]>(() => broadcastService.getSocialDrafts(matchId));
  const [activePlatform, setActivePlatform] = useState<'ALL' | 'X_TWITTER' | 'FACEBOOK' | 'INSTAGRAM' | 'WHATSAPP'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'APPROVED' | 'PUBLISHED'>('ALL');
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null);
  const [autoPublish, setAutoPublish] = useState<boolean>(() =>
    broadcastService.isSocialAutoPublishEnabled(matchId)
  );

  useEffect(() => {
    const refresh = () => setDrafts([...broadcastService.getSocialDrafts(matchId)]);
    refresh();

    const unsub = broadcastService.subscribeToEvents(matchId, () => {
      refresh();
    });

    const interval = setInterval(refresh, 2000);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [matchId]);

  const handleCopy = (draft: SocialPostDraft) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(draft.content);
      setCopiedDraftId(draft.id);
      setTimeout(() => setCopiedDraftId(null), 2000);
      onNotify?.(`Copied ${draft.platform} draft to clipboard.`);
    }
  };

  const handleApprove = (draftId: string) => {
    broadcastService.approveSocialDraft(matchId, draftId);
    setDrafts([...broadcastService.getSocialDrafts(matchId)]);
    onNotify?.('Post draft approved for publication.');
  };

  const handleReject = (draftId: string) => {
    broadcastService.rejectSocialDraft(matchId, draftId);
    setDrafts([...broadcastService.getSocialDrafts(matchId)]);
    onNotify?.('Post draft dismissed.');
  };

  const handlePublish = (draftId: string) => {
    const res = broadcastService.publishSocialDraft(matchId, draftId);
    setDrafts([...broadcastService.getSocialDrafts(matchId)]);
    onNotify?.(res.message);
  };

  const handleToggleAutoPublish = (checked: boolean) => {
    setAutoPublish(checked);
    broadcastService.setSocialAutoPublish(matchId, checked);
    onNotify?.(checked ? 'Social Auto-Publish enabled' : 'Social Auto-Publish disabled');
  };

  const filteredDrafts = drafts.filter((d) => {
    if (activePlatform !== 'ALL' && d.platform !== activePlatform) return false;
    if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
    return true;
  });

  const getPlatformIcon = (platform: SocialPostDraft['platform']) => {
    switch (platform) {
      case 'X_TWITTER':
        return <Twitter className="w-4 h-4 text-sky-400" />;
      case 'FACEBOOK':
        return <Facebook className="w-4 h-4 text-blue-500" />;
      case 'INSTAGRAM':
        return <Instagram className="w-4 h-4 text-pink-500" />;
      case 'WHATSAPP':
        return <MessageCircle className="w-4 h-4 text-emerald-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER & SECURITY BANNER */}
      <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-indigo-400" />
              <h2 className="text-base font-extrabold text-white">
                Social Media Automation Engine
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Generates real-time broadcast event posts for X/Twitter, Facebook, Instagram, and WhatsApp using authoritative match data.
            </p>
          </div>

          {/* AUTO-PUBLISH TOGGLE */}
          <div className="flex items-center gap-3 p-3 bg-slate-950/80 border border-slate-800 rounded-xl">
            <div className="text-right">
              <span className="text-xs font-bold text-slate-200 block">Auto-Publish</span>
              <span className="text-[10px] text-slate-500 block">Dispatch upon event</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={autoPublish}
                onChange={(e) => handleToggleAutoPublish(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
        </div>

        {/* SECURITY & CREDENTIAL PRIVACY BADGE */}
        <div className="p-3 bg-indigo-950/30 border border-indigo-500/20 rounded-xl flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2 text-indigo-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Zero-Password Security:</strong> Official OAuth/API integration architecture. Social passwords are never requested or stored.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
              Platform API: Ready (Manual & Webhook Safe)
            </span>
          </div>
        </div>
      </div>

      {/* FILTER TABS & STATUS SELECTOR */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto text-xs font-bold">
          {(['ALL', 'X_TWITTER', 'FACEBOOK', 'INSTAGRAM', 'WHATSAPP'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setActivePlatform(p)}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                activePlatform === p
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              {p !== 'ALL' && getPlatformIcon(p)}
              <span>{p === 'ALL' ? 'All Platforms' : p.replace('_', ' ')}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">Pending Review (Draft)</option>
            <option value="APPROVED">Approved</option>
            <option value="PUBLISHED">Published</option>
          </select>
        </div>
      </div>

      {/* DRAFTS LIST */}
      {filteredDrafts.length === 0 ? (
        <div className="p-8 bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl text-center space-y-3">
          <Sparkles className="w-8 h-8 text-indigo-400 mx-auto" />
          <h3 className="text-sm font-bold text-white">No Social Posts in Queue</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Live match events (boundaries, wickets, fifty, match start/end) automatically generate ready-to-share social copy.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDrafts.map((draft) => {
            const isCopied = copiedDraftId === draft.id;
            return (
              <div
                key={draft.id}
                className="p-5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-lg flex flex-col justify-between space-y-4 hover:border-slate-700 transition-colors"
              >
                {/* DRAFT TOP BAR */}
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    {getPlatformIcon(draft.platform)}
                    <span className="text-xs font-bold text-slate-200">
                      {draft.platform.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-800 text-slate-400 border border-slate-700">
                      {draft.event}
                    </span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      draft.status === 'PUBLISHED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : draft.status === 'APPROVED'
                        ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {draft.status}
                  </span>
                </div>

                {/* POST CONTENT BODY */}
                <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl text-xs text-slate-200 whitespace-pre-wrap font-sans leading-relaxed select-text">
                  {draft.content}
                </div>

                {/* METADATA & ACTIONS */}
                <div className="flex items-center justify-between pt-2 text-[11px] text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{new Date(draft.timestamp).toLocaleTimeString()}</span>
                    {draft.approvedBy && (
                      <span className="text-cyan-400 ml-1">· By {draft.approvedBy}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {/* COPY BUTTON */}
                    <button
                      onClick={() => handleCopy(draft)}
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-bold flex items-center gap-1 transition-colors"
                      title="Copy to Clipboard"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>

                    {/* APPROVE / PUBLISH ACTIONS */}
                    {draft.status === 'DRAFT' && (
                      <>
                        <button
                          onClick={() => handleReject(draft.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800"
                          title="Dismiss Draft"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleApprove(draft.id)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold flex items-center gap-1 transition-colors shadow-md"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                      </>
                    )}

                    {draft.status === 'APPROVED' && (
                      <button
                        onClick={() => handlePublish(draft.id)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center gap-1 transition-colors shadow-md"
                      >
                        <Send className="w-3.5 h-3.5" /> Publish
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
