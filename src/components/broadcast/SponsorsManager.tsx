import React, { useState, useEffect } from 'react';
import {
  BroadcastSponsor,
  SponsorSlot,
  SponsorExposureRecord,
} from '../../types';
import { broadcastService } from '../../services/broadcastService';
import {
  DollarSign,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Eye,
  Download,
  Building2,
  Tag,
  Sparkles,
} from 'lucide-react';

interface SponsorsManagerProps {
  matchId: string;
  onNotify?: (msg: string) => void;
}

export const SponsorsManager: React.FC<SponsorsManagerProps> = ({
  matchId,
  onNotify,
}) => {
  const [sponsors, setSponsors] = useState<BroadcastSponsor[]>(() =>
    broadcastService.getSponsors(matchId)
  );
  const [exposureLogs, setExposureLogs] = useState<SponsorExposureRecord[]>(() =>
    broadcastService.getSponsorExposureLog(matchId)
  );

  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newSponsorName, setNewSponsorName] = useState<string>('');
  const [newSponsorLogo, setNewSponsorLogo] = useState<string>('');
  const [newSponsorTagline, setNewSponsorTagline] = useState<string>('');
  const [newSponsorSlots, setNewSponsorSlots] = useState<SponsorSlot[]>(['scorebug_sponsor']);

  useEffect(() => {
    const update = () => {
      setSponsors(broadcastService.getSponsors(matchId));
      setExposureLogs(broadcastService.getSponsorExposureLog(matchId));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [matchId]);

  const toggleSlot = (slot: SponsorSlot) => {
    if (newSponsorSlots.includes(slot)) {
      setNewSponsorSlots(newSponsorSlots.filter((s) => s !== slot));
    } else {
      setNewSponsorSlots([...newSponsorSlots, slot]);
    }
  };

  const handleAddSponsor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSponsorName.trim()) return;

    const sponsor: BroadcastSponsor = {
      id: `sp_${Date.now()}`,
      name: newSponsorName.trim(),
      logoUrl: newSponsorLogo.trim() || undefined,
      tagline: newSponsorTagline.trim() || undefined,
      slots: newSponsorSlots.length > 0 ? newSponsorSlots : ['scorebug_sponsor'],
      campaignActive: true,
    };

    const updated = [...sponsors, sponsor];
    setSponsors(updated);
    broadcastService.updateSponsors(matchId, updated);
    setShowAddForm(false);
    setNewSponsorName('');
    setNewSponsorLogo('');
    setNewSponsorTagline('');
    onNotify?.(`Added sponsor "${sponsor.name}" to broadcast package.`);
  };

  const handleToggleActive = (id: string) => {
    const updated = sponsors.map((s) =>
      s.id === id ? { ...s, campaignActive: !s.campaignActive } : s
    );
    setSponsors(updated);
    broadcastService.updateSponsors(matchId, updated);
  };

  const handleDeleteSponsor = (id: string) => {
    const updated = sponsors.filter((s) => s.id !== id);
    setSponsors(updated);
    broadcastService.updateSponsors(matchId, updated);
    onNotify?.('Sponsor removed.');
  };

  const handleExportLog = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exposureLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `sponsor_exposure_match_${matchId}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    onNotify?.('Exported sponsor exposure log.');
  };

  // Metrics calculation
  const totalImpressions = exposureLogs.length;
  const totalSeconds = exposureLogs.reduce((acc, curr) => acc + curr.durationSeconds, 0);

  return (
    <div className="space-y-6">
      {/* HEADER & METRICS */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-black text-white">Broadcast Sponsor & Monetization Engine</h3>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Live Airtime Tracker
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Integrate brand sponsors seamlessly into scorebugs, milestone cards, boundary replays, and wicket celebrations with verified on-screen impression audit logs.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-all shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Brand Sponsor</span>
          </button>

          <button
            onClick={handleExportLog}
            disabled={exposureLogs.length === 0}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold transition-all border border-slate-700"
            title="Download impression log"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export Log</span>
          </button>
        </div>
      </div>

      {/* METRIC OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Verified Impressions</div>
            <div className="text-xl font-black text-white font-mono">{totalImpressions}</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Airtime Exposure</div>
            <div className="text-xl font-black text-white font-mono">
              {totalSeconds}s{' '}
              <span className="text-xs text-slate-500 font-normal">
                ({(totalSeconds / 60).toFixed(1)} mins)
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Active Campaign Partners</div>
            <div className="text-xl font-black text-white font-mono">
              {sponsors.filter((s) => s.campaignActive).length} / {sponsors.length}
            </div>
          </div>
        </div>
      </div>

      {/* ADD SPONSOR FORM MODAL / PANEL */}
      {showAddForm && (
        <form
          onSubmit={handleAddSponsor}
          className="p-5 rounded-2xl bg-slate-950 border border-indigo-500/40 shadow-2xl space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">
              Register New Brand Sponsor
            </h4>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-white text-xs font-bold"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                Brand / Sponsor Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Apex Energy Drink"
                value={newSponsorName}
                onChange={(e) => setNewSponsorName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                Tagline / Subtext
              </label>
              <input
                type="text"
                placeholder="e.g. Power Every Boundary"
                value={newSponsorTagline}
                onChange={(e) => setNewSponsorTagline(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-300 block mb-1">
                Logo Image URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://example.com/logo.png"
                value={newSponsorLogo}
                onChange={(e) => setNewSponsorLogo(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* SLOTS SELECTION */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">
              Assigned Broadcast Placements:
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { slot: 'scorebug_sponsor', label: 'Scorebug Bottom Bug' },
                { slot: 'wicket_sponsor', label: 'Wicket Flash' },
                { slot: 'boundary_sponsor', label: 'Boundary 4 & 6 Cards' },
                { slot: 'milestone_sponsor', label: '50/100 Milestone Card' },
                { slot: 'lower_third_sponsor', label: 'Batter / Bowler Stats' },
              ].map(({ slot, label }) => {
                const active = newSponsorSlots.includes(slot as SponsorSlot);
                return (
                  <button
                    type="button"
                    key={slot}
                    onClick={() => toggleSlot(slot as SponsorSlot)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md"
            >
              Confirm Sponsor Registration
            </button>
          </div>
        </form>
      )}

      {/* ACTIVE SPONSORS LIST */}
      <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/60 shadow-xl">
        <div className="p-4 bg-slate-900 border-b border-slate-800">
          <h4 className="text-xs font-black text-white uppercase tracking-wider">
            Active Campaign Partners ({sponsors.length})
          </h4>
        </div>

        <div className="divide-y divide-slate-800">
          {sponsors.map((sp) => (
            <div
              key={sp.id}
              className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-black text-amber-400 text-sm overflow-hidden">
                  {sp.logoUrl ? (
                    <img src={sp.logoUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    sp.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="font-black text-white text-sm flex items-center gap-2">
                    <span>{sp.name}</span>
                    <button
                      onClick={() => handleToggleActive(sp.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        sp.campaignActive
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {sp.campaignActive ? 'ON-AIR ACTIVE' : 'PAUSED'}
                    </button>
                  </div>
                  {sp.tagline && <div className="text-[11px] text-slate-400">{sp.tagline}</div>}
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {sp.slots.map((sl) => (
                      <span
                        key={sl}
                        className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono text-indigo-300"
                      >
                        {sl}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleDeleteSponsor(sp.id)}
                className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all self-end sm:self-center"
                title="Delete sponsor"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* RECENT IMPRESSION AUDIT FEED */}
      <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/60 shadow-xl">
        <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <h4 className="text-xs font-black text-white uppercase tracking-wider">
            Live Exposure Audit Trail ({exposureLogs.length})
          </h4>
          <span className="text-[11px] text-slate-400">Automatic proof-of-play logging</span>
        </div>

        {exposureLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No sponsor impressions logged yet. Trigger graphics or enable autopilot to start tracking on-screen airtime!
          </div>
        ) : (
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-800 font-mono text-xs">
            {exposureLogs.slice(0, 30).map((log) => (
              <div key={log.id} className="p-3 flex items-center justify-between text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-400 font-bold">●</span>
                  <span className="text-white font-bold">{log.sponsorName}</span>
                  <span className="text-slate-500 text-[11px]">via {log.graphicType}</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="text-amber-300 font-bold">{log.durationSeconds}s</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
