import React, { useState, useEffect } from 'react';
import {
  SocialAccountConnection,
  SocialPost,
  SocialScheduleConfig,
  SocialPostCategory,
} from '../../types/aiAgentTypes';
import { aiAgentService } from '../../services/aiAgentService';
import {
  Share2,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Send,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lock,
  ThumbsUp,
  RefreshCw,
  Hash,
  Eye,
  Calendar,
} from 'lucide-react';

export const SocialMediaTab: React.FC = () => {
  const [accounts, setAccounts] = useState<SocialAccountConnection[]>(() => aiAgentService.getSocialAccounts());
  const [posts, setPosts] = useState<SocialPost[]>(() => aiAgentService.getSocialPosts());
  const [schedules] = useState<SocialScheduleConfig[]>(() => aiAgentService.getSocialSchedules());

  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState<SocialPostCategory>('DAILY_PROMO');
  const [platform, setPlatform] = useState<'facebook' | 'instagram' | 'twitter' | 'youtube'>('facebook');
  const [isDrafting, setIsDrafting] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'warn'; message: string } | null>(null);

  const refreshData = () => {
    setAccounts(aiAgentService.getSocialAccounts());
    setPosts(aiAgentService.getSocialPosts());
  };

  useEffect(() => {
    refreshData();
    const unsub = aiAgentService.subscribe(refreshData);
    return () => unsub();
  }, []);

  const handleDraftPost = () => {
    if (!prompt.trim()) return;
    setIsDrafting(true);
    setActionNotice(null);

    setTimeout(() => {
      const newPost = aiAgentService.generateSocialPost(prompt, category, platform);
      refreshData();
      setIsDrafting(false);
      setPrompt('');
      setActionNotice({
        type: 'success',
        message: `Drafted post (${newPost.id}) for ${newPost.targetAccount}. Status set to WAITING_APPROVAL.`,
      });
    }, 500);
  };

  const handleApprove = (postId: string) => {
    const ok = aiAgentService.approveSocialPost(postId, 'Super Admin');
    if (ok) {
      setActionNotice({
        type: 'success',
        message: `Post ${postId} approved for publication.`,
      });
      refreshData();
    }
  };

  const handlePublish = async (postId: string) => {
    setActionNotice(null);
    const res = await aiAgentService.publishSocialPost(postId, 'super_admin');
    if (res.success) {
      setActionNotice({
        type: 'success',
        message: res.message,
      });
    } else {
      setActionNotice({
        type: 'warn',
        message: res.message,
      });
    }
    refreshData();
  };

  return (
    <div className="space-y-6" id="social-media-tab">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-rose-400" />
            <h3 className="text-lg font-bold text-white tracking-tight">Social Media Content &amp; Publishing Center</h3>
            <span className="px-2 py-0.5 rounded text-xs font-mono bg-rose-500/20 text-rose-400 border border-rose-500/30">
              Admin Approval Enforced
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Autonomous post generation, cricket match highlights, viral hashtag drafting, and multi-platform schedule management.
          </p>
        </div>
      </div>

      {/* Honest OAuth Notice Banner */}
      <div className="p-4 bg-slate-900/90 border border-amber-500/40 rounded-xl flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <div className="font-semibold text-amber-300">
            External API Publishing Authentication Notice:
          </div>
          <p className="text-slate-300 leading-relaxed">
            Draft generation, approval workflows, schedule simulation, and post archiving run 100% locally.
            Direct automated posting to external Facebook, Instagram, or X accounts requires official OAuth 2.0 App credentials configured in environment variables (Meta Graph API / X Developer). All posts require Super Admin approval prior to dispatch.
          </p>
        </div>
      </div>

      {actionNotice && (
        <div
          className={`p-3.5 rounded-lg text-xs font-medium border flex items-center gap-2.5 ${
            actionNotice.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
          }`}
        >
          {actionNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{actionNotice.message}</span>
        </div>
      )}

      {/* Connected Accounts Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {acc.platform === 'facebook' && <Facebook className="w-4 h-4 text-blue-400" />}
                {acc.platform === 'instagram' && <Instagram className="w-4 h-4 text-pink-400" />}
                {acc.platform === 'twitter' && <Twitter className="w-4 h-4 text-sky-400" />}
                {acc.platform === 'youtube' && <Youtube className="w-4 h-4 text-rose-400" />}
                <span className="text-sm font-semibold text-white capitalize">{acc.platform}</span>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  acc.connected
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {acc.connected ? 'CONFIGURED' : 'UNLINKED'}
              </span>
            </div>
            <div>
              <div className="text-xs text-slate-300 font-medium truncate">{acc.accountName}</div>
              <div className="text-[11px] text-slate-500 font-mono truncate">{acc.handle}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Post Drafting Studio */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-rose-400" />
          AI Social Media Post Generator
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Target Platform</label>
            <select
              value={platform}
              onChange={(e: any) => setPlatform(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
            >
              <option value="facebook">Facebook (United Cricket Board)</option>
              <option value="instagram">Instagram (@cricsphere_pk)</option>
              <option value="twitter">X / Twitter (@CricSphereHQ)</option>
              <option value="youtube">YouTube (Match Highlights)</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400 block mb-1">Post Category</label>
            <select
              value={category}
              onChange={(e: any) => setCategory(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
            >
              <option value="DAILY_PROMO">Daily Promotion / Highlights</option>
              <option value="MATCH_SUMMARY">Live Match Summary</option>
              <option value="TOURNAMENT_HIGHLIGHT">Tournament Standings</option>
              <option value="MILESTONE">Player Century / Milestone</option>
              <option value="PLATFORM_UPDATE">CricSphere Platform Feature</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400 block mb-1">Prompt / Topic</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleDraftPost()}
                placeholder="e.g. United Cricket Board season opening"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
              />
              <button
                id="btn-draft-social-post"
                onClick={handleDraftPost}
                disabled={isDrafting || !prompt.trim()}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg shrink-0 transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isDrafting ? 'Drafting...' : 'Draft'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Post Feed */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-cyan-400" />
            Social Media Content Queue ({posts.length})
          </div>
          <span className="text-xs font-normal text-slate-400">
            Posts require Super Admin authorization before dispatch
          </span>
        </h4>

        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="bg-slate-950/80 border border-slate-800 rounded-lg p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-slate-800 text-slate-300">
                    {post.platform}
                  </span>
                  <span className="text-xs font-mono text-slate-400">{post.id}</span>
                  <span className="text-xs text-slate-300 font-medium">· {post.targetAccount}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      post.status === 'PUBLISHED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : post.status === 'WAITING_APPROVAL'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : post.status === 'APPROVED'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {post.status.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div>
                <h5 className="text-sm font-bold text-white mb-1">{post.headline}</h5>
                <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                  {post.body}
                </p>
              </div>

              {/* Hashtags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {post.hashtags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] font-mono text-rose-400/90 bg-rose-950/40 px-2 py-0.5 rounded border border-rose-500/20"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                <div className="flex items-center gap-3">
                  <span>Image Frame: <span className="text-slate-200">{post.imageRecommendation || '16:9 Banner'}</span></span>
                  {post.scheduledFor && (
                    <span className="flex items-center gap-1 text-slate-300">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(post.scheduledFor).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {post.status === 'WAITING_APPROVAL' && (
                    <button
                      onClick={() => handleApprove(post.id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded transition-all flex items-center gap-1.5 shadow-sm"
                    >
                      <ThumbsUp className="w-3 h-3" /> Approve Post
                    </button>
                  )}

                  {(post.status === 'APPROVED' || post.status === 'WAITING_APPROVAL') && (
                    <button
                      onClick={() => handlePublish(post.id)}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded transition-all flex items-center gap-1.5 shadow-sm"
                    >
                      <Send className="w-3 h-3" /> Publish to API
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
