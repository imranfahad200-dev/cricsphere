import React, { useState } from 'react';
import { CreativeTemplate, CreativeThemeOption } from '../../types/advertisingTypes';
import { liveAdMarketplaceService, CREATIVE_THEMES } from '../../services/liveAdMarketplaceService';
import {
  X,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Star,
  CheckCircle2,
  Eye,
  Sliders,
  Sparkles,
  Layers,
  Coins,
  Tag,
  Calendar,
  AlertTriangle,
} from 'lucide-react';

interface AdminTemplateManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: any;
}

export const AdminTemplateManagerModal: React.FC<AdminTemplateManagerModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [templates, setTemplates] = useState<CreativeTemplate[]>(() =>
    liveAdMarketplaceService.getTemplates()
  );
  const [editingTemplate, setEditingTemplate] = useState<CreativeTemplate | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [filterPurpose, setFilterPurpose] = useState<string>('ALL');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const refreshList = () => {
    setTemplates(liveAdMarketplaceService.getTemplates());
  };

  const handleToggleStatus = (id: string, current: boolean) => {
    liveAdMarketplaceService.toggleTemplateStatus(id, !current);
    refreshList();
    showToast(`Template ${!current ? 'Enabled' : 'Disabled'}`);
  };

  const handleToggleFeatured = (id: string) => {
    liveAdMarketplaceService.toggleFeatured(id);
    refreshList();
    showToast('Featured status updated');
  };

  const handleDuplicate = (id: string) => {
    liveAdMarketplaceService.duplicateTemplate(id);
    refreshList();
    showToast('Template duplicated successfully');
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this template from the catalog?')) {
      liveAdMarketplaceService.deleteTemplate(id);
      refreshList();
      showToast('Template removed');
    }
  };

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate) return;

    if (isNew) {
      liveAdMarketplaceService.addTemplate(editingTemplate);
      showToast('New template published');
    } else {
      liveAdMarketplaceService.updateTemplate(editingTemplate);
      showToast('Template updated');
    }
    refreshList();
    setEditingTemplate(null);
  };

  const filtered = filterPurpose === 'ALL'
    ? templates
    : templates.filter((t) => t.purpose === filterPurpose);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-black">
              📢
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-white text-base">Advertising Creative Manager</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
                  App Admin Console
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Configure creative catalog, coin pricing, supported broadcast themes, safe areas, and promotions.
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

        {/* Toast */}
        {statusMsg && (
          <div className="px-5 py-2 bg-emerald-950/80 border-b border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-top-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-900/60">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-semibold">Filter:</span>
            {['ALL', 'BUSINESS', 'PERSONAL', 'CRICKET', 'SPECIAL_OFFER'].map((p) => (
              <button
                key={p}
                onClick={() => setFilterPurpose(p)}
                className={`px-3 py-1 rounded-xl font-bold transition text-[11px] ${
                  filterPurpose === p
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              const baseTmpl = templates[0];
              setEditingTemplate({
                ...baseTmpl,
                id: `tmpl_custom_${Date.now()}`,
                name: 'New Custom Broadcast Graphic',
                nameUrdu: 'نیا کسٹم براڈکاسٹ گرافک',
                coinPrice: 200,
                pricePKR: 200,
                isFeatured: false,
                displayOrder: templates.length + 1,
              });
              setIsNew(true);
            }}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-950 font-black text-xs transition flex items-center gap-1.5 shadow"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Template</span>
          </button>
        </div>

        {/* Body Container */}
        <div className="flex-1 overflow-y-auto p-5">
          {editingTemplate ? (
            /* ================= EDITING / CREATION FORM ================= */
            <form onSubmit={handleSaveEdit} className="space-y-4 max-w-3xl mx-auto bg-slate-950/70 border border-slate-800 p-5 rounded-3xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  <span>{isNew ? 'Create New Template' : `Edit: ${editingTemplate.name}`}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingTemplate(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Template Name (English)</label>
                  <input
                    type="text"
                    value={editingTemplate.name}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Template Name (Urdu)</label>
                  <input
                    type="text"
                    value={editingTemplate.nameUrdu}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, nameUrdu: e.target.value })}
                    required
                    dir="rtl"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Purpose</label>
                  <select
                    value={editingTemplate.purpose}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, purpose: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="BUSINESS">BUSINESS</option>
                    <option value="PERSONAL">PERSONAL</option>
                    <option value="CRICKET">CRICKET</option>
                    <option value="SPECIAL_OFFER">SPECIAL_OFFER</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Broadcast Placement</label>
                  <select
                    value={editingTemplate.placement}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, placement: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="SCOREBUG_LOWER_STRAP">SCOREBUG_LOWER_STRAP (Ticker)</option>
                    <option value="OVER_BREAK_SPOTLIGHT">OVER_BREAK_SPOTLIGHT (Full TV Card)</option>
                    <option value="SCOREBOARD_SIDE_BANNER">SCOREBOARD_SIDE_BANNER (Side Pill)</option>
                    <option value="GROUND_LED_STRIP">GROUND_LED_STRIP (Stadium Ribbon)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Coin Price Rate (per minute / trigger)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingTemplate.coinPrice}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, coinPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Cash Equivalent (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingTemplate.pricePKR}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, pricePKR: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>

              {/* Supported Themes Selector */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <label className="text-xs font-bold text-slate-300">Supported Broadcast Themes</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {CREATIVE_THEMES.filter((th, idx, self) => self.findIndex((s) => s.id === th.id) === idx).map((th) => {
                    const isChecked = editingTemplate.availableThemes.includes(th.id);
                    return (
                      <label
                        key={th.id}
                        className={`p-2 rounded-xl border cursor-pointer flex items-center gap-2 ${
                          isChecked ? 'bg-slate-800 border-emerald-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const cur = [...editingTemplate.availableThemes];
                            if (e.target.checked) {
                              cur.push(th.id);
                            } else {
                              const f = cur.filter((x) => x !== th.id);
                              setEditingTemplate({ ...editingTemplate, availableThemes: f });
                              return;
                            }
                            setEditingTemplate({ ...editingTemplate, availableThemes: cur });
                          }}
                          className="rounded text-emerald-500"
                        />
                        <span className="font-semibold text-[11px] truncate">{th.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Toggles */}
              <div className="flex items-center gap-6 pt-2 border-t border-slate-800 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTemplate.isFeatured || false}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, isFeatured: e.target.checked })}
                    className="rounded text-amber-500"
                  />
                  <span className="font-bold text-amber-300">Mark as FEATURED</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTemplate.enabled}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, enabled: e.target.checked })}
                    className="rounded text-emerald-500"
                  />
                  <span className="font-bold text-slate-200">Published &amp; Active</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTemplate(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-black shadow"
                >
                  Save &amp; Apply Changes
                </button>
              </div>
            </form>
          ) : (
            /* ================= TEMPLATE CATALOG TABLE ================= */
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filtered.map((tmpl) => (
                  <div
                    key={tmpl.id}
                    className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 transition ${
                      tmpl.enabled
                        ? 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                        : 'bg-slate-950/30 border-dashed border-slate-800/60 opacity-60'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                          {tmpl.purpose} • {tmpl.categoryLabel}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {tmpl.isFeatured && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                              <Star className="w-2.5 h-2.5 fill-amber-400" />
                              <span>Featured</span>
                            </span>
                          )}
                          <span className="font-mono text-xs font-black text-amber-400">
                            {tmpl.coinPrice === 0 ? 'FREE' : `${tmpl.coinPrice} Coins`}
                          </span>
                        </div>
                      </div>

                      <h4 className="font-black text-sm text-white">{tmpl.name}</h4>
                      <p className="text-[11px] text-slate-400 line-clamp-2">{tmpl.recommendedUse}</p>
                      <div className="text-[10px] text-emerald-400 font-mono">
                        Placement: {tmpl.placementLabel}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleToggleFeatured(tmpl.id)}
                          className={`p-1.5 rounded-lg border transition ${
                            tmpl.isFeatured ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                          title="Toggle Featured"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDuplicate(tmpl.id)}
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
                          title="Duplicate Template"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(tmpl.id, tmpl.enabled)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                            tmpl.enabled ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          }`}
                        >
                          {tmpl.enabled ? 'Active' : 'Disabled'}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingTemplate(tmpl);
                            setIsNew(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-[11px] transition flex items-center gap-1"
                        >
                          <Edit2 className="w-3 h-3 text-cyan-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(tmpl.id)}
                          className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/40 transition"
                          title="Delete Template"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
