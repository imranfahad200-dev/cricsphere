import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Upload,
  CheckCircle2,
  AlertCircle,
  Building2,
  DollarSign,
  Send,
} from 'lucide-react';
import { SponsorPackage, SponsorPlacement } from '../../types';
import { sponsorshipService } from '../../services/sponsorshipService';
import { UniversalImageUploader } from '../common/UniversalImageUploader';

interface SponsorRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournamentId: string;
  tournamentName?: string;
  matchId?: string;
  matchTitle?: string;
}

const ALL_PLACEMENTS: { id: SponsorPlacement; label: string }[] = [
  { id: 'tournament_header', label: 'Tournament Top Header ("Presented by")' },
  { id: 'tournament_banner', label: 'Main Tournament Hero Banner' },
  { id: 'fixtures', label: 'Fixtures & Schedule Page' },
  { id: 'points_table', label: 'Points Table & Standings' },
  { id: 'team_page', label: 'Teams & Squads View' },
  { id: 'live_match', label: 'Live Match Broadcast Top' },
  { id: 'live_score', label: 'Live Score HUD' },
  { id: 'scorecard', label: 'Full Scorecard View' },
  { id: 'ball_commentary', label: 'Ball-by-Ball Commentary' },
  { id: 'match_result', label: 'Match Result Summary' },
  { id: 'player_of_match', label: 'Player of the Match Presentation' },
  { id: 'tournament_leaderboard', label: 'Tournament Stats & Leaderboards' },
];

export const SponsorRequestModal: React.FC<SponsorRequestModalProps> = ({
  isOpen,
  onClose,
  tournamentId,
  tournamentName = 'All-Pakistan CricSphere Super League (CSL T20)',
  matchId,
  matchTitle,
}) => {
  const packages = sponsorshipService.getPackages();

  const [businessName, setBusinessName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [businessCategory, setBusinessCategory] = useState('Sports Goods & Apparel');
  const [preferredPackageId, setPreferredPackageId] = useState(
    matchId ? 'pkg-match' : 'pkg-gold'
  );
  const [customPlacements, setCustomPlacements] = useState<SponsorPlacement[]>([
    'tournament_banner',
    'live_match',
  ]);
  const [customAmount, setCustomAmount] = useState<number>(100000);
  const [logoUrl, setLogoUrl] = useState(
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'
  );
  const [bannerUrl, setBannerUrl] = useState(
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&auto=format&fit=crop&q=80'
  );
  const [adText, setAdText] = useState('');
  const [websiteOrSocial, setWebsiteOrSocial] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const selectedPkg = packages.find((p) => p.id === preferredPackageId);
  const finalAmount =
    selectedPkg?.isCustom
      ? customAmount
      : selectedPkg?.price || 100000;

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Read and compress using Canvas
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 800;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setter(dataUrl);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const togglePlacement = (placement: SponsorPlacement) => {
    if (customPlacements.includes(placement)) {
      setCustomPlacements(customPlacements.filter((p) => p !== placement));
    } else {
      setCustomPlacements([...customPlacements, placement]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!businessName.trim() || !contactPerson.trim() || !phone.trim()) {
      setErrorMsg('Please enter Business Name, Contact Person, and Phone Number.');
      return;
    }

    setIsSubmitting(true);
    try {
      const placementsToAssign = selectedPkg?.isCustom
        ? customPlacements
        : selectedPkg?.allowedPlacements || ['tournament_banner', 'live_match'];

      sponsorshipService.submitRequest({
        businessName,
        contactPerson,
        phone,
        whatsapp: whatsapp || phone,
        email,
        businessCategory,
        tournamentId,
        matchId,
        preferredPackageId,
        preferredPlacements: placementsToAssign,
        sponsorshipAmount: finalAmount,
        logoUrl,
        bannerUrl,
        adText: adText || `${businessName} - Official Partner`,
        websiteOrSocial,
        notes,
      });

      setIsSuccess(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit request');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div
        className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-3xl overflow-hidden text-white shadow-2xl relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">
                Tournament Sponsorship Application
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {matchTitle ? `Match Sponsor: ${matchTitle}` : tournamentName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {isSuccess ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-white">Application Submitted!</h3>
            <p className="text-sm text-slate-300 max-w-md mx-auto">
              Thank you for applying to sponsor{' '}
              <strong className="text-white">{tournamentName}</strong>. Our tournament organizing committee and CricSphere coaching directors will review your details and contact you via WhatsApp / phone for approval and payment details.
            </p>
            <div className="pt-4">
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
              >
                Close Window
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Step 1: Package Selection */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                1. Select Sponsorship Tier
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {packages.map((pkg) => {
                  const isSelected = preferredPackageId === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => setPreferredPackageId(pkg.id)}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500 text-white shadow-md'
                          : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-white">{pkg.name}</span>
                        <span className="text-xs font-mono font-bold text-emerald-400">
                          PKR {pkg.price.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        {pkg.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom Placements if Custom Selected */}
            {selectedPkg?.isCustom && (
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Custom Ad Placements:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Custom Amount (PKR):</span>
                    <input
                      type="number"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(Number(e.target.value))}
                      className="w-28 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {ALL_PLACEMENTS.map((p) => {
                    const isChecked = customPlacements.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer hover:bg-slate-800/80"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => togglePlacement(p.id)}
                          className="rounded text-emerald-500 focus:ring-emerald-500"
                        />
                        <span className="text-slate-300 text-[11px]">{p.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 2: Business Info */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                2. Business & Contact Information
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 font-medium block mb-1">
                    Business / Brand Name *
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Al-Madina Sports & Apparel"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-medium block mb-1">
                    Business Category *
                  </label>
                  <select
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option>Cricket Gear & Apparel</option>
                    <option>Telecommunications & 4G Data</option>
                    <option>Electronics & Mobile Tech</option>
                    <option>Healthcare & Sports Medicine</option>
                    <option>Banking & Financial Services</option>
                    <option>Food, Beverage & Catering</option>
                    <option>Real Estate & Construction</option>
                    <option>Education & Coaching</option>
                    <option>Automotive & Transport</option>
                    <option>Other Business</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 font-medium block mb-1">
                    Contact Person Name *
                  </label>
                  <input
                    type="text"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="e.g. Muhammad Asif"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-medium block mb-1">
                    Phone / Call Number *
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-medium block mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+92 300 0000000 (for instant chat)"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-medium block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@company.com"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Creative Assets (Logo, Banner & Ad Text) */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                3. Branding & Creative Assets
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <UniversalImageUploader
                  value={logoUrl}
                  onChange={setLogoUrl}
                  label="Sponsor Logo"
                  placeholderText="Tap to upload Logo"
                  shape="square"
                  size="sm"
                  helperText="High-res brand logo for digital overlays."
                />
                <UniversalImageUploader
                  value={bannerUrl}
                  onChange={setBannerUrl}
                  label="Horizontal Ad Banner"
                  placeholderText="Tap to upload Banner"
                  shape="banner"
                  helperText="Leaderboard broadcast banner."
                />
              </div>

              <div className="text-xs">
                <label className="text-slate-400 font-medium block mb-1">
                  Tagline / Short Ad Message
                </label>
                <input
                  type="text"
                  value={adText}
                  onChange={(e) => setAdText(e.target.value)}
                  placeholder="e.g. Pakistan's leading cricket gear maker. Special 15% discount for academy players."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="text-xs">
                <label className="text-slate-400 font-medium block mb-1">
                  Website or Social Media Page URL
                </label>
                <input
                  type="url"
                  value={websiteOrSocial}
                  onChange={(e) => setWebsiteOrSocial(e.target.value)}
                  placeholder="https://facebook.com/yourbrand or https://yourbrand.pk"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="text-xs">
                <label className="text-slate-400 font-medium block mb-1">
                  Special Notes / Tournament Organizer Instructions
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any special request, preferred match fixtures, or on-ground banner banners/standees."
                  rows={2}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            {/* Fee Summary */}
            <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-300">Total Sponsorship Investment:</span>
                <h4 className="text-lg font-black text-emerald-400 font-mono">
                  PKR {finalAmount.toLocaleString()}
                </h4>
              </div>
              <span className="text-[11px] text-slate-400 max-w-xs text-right">
                Manual payment via JazzCash, EasyPaisa, or Bank Wire upon confirmation.
              </span>
            </div>

            {/* Submit Action */}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Sponsorship Application'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
