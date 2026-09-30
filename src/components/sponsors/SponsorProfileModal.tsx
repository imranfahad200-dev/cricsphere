import React from 'react';
import {
  X,
  Phone,
  MessageSquare,
  Globe,
  Facebook,
  Instagram,
  MapPin,
  CheckCircle2,
  Calendar,
  Eye,
  MousePointerClick,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { Sponsor } from '../../types';
import { sponsorshipService } from '../../services/sponsorshipService';

interface SponsorProfileModalProps {
  sponsor: Sponsor | null;
  isOpen: boolean;
  onClose: () => void;
  isAdmin?: boolean;
}

export const SponsorProfileModal: React.FC<SponsorProfileModalProps> = ({
  sponsor,
  isOpen,
  onClose,
  isAdmin = false,
}) => {
  if (!isOpen || !sponsor) return null;

  const handleActionClick = (type: string) => {
    sponsorshipService.recordClick(sponsor.id);
  };

  const cleanPhone = sponsor.whatsappNumber?.replace(/[^0-9]/g, '') || '';
  const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : '';

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'TITLE_SPONSOR':
        return 'bg-gradient-to-r from-amber-500 to-yellow-300 text-slate-950 border-amber-300 shadow-amber-500/20';
      case 'GOLD_SPONSOR':
        return 'bg-gradient-to-r from-yellow-500 to-amber-400 text-slate-950 border-yellow-300';
      case 'SILVER_SPONSOR':
        return 'bg-gradient-to-r from-slate-300 to-slate-100 text-slate-900 border-slate-200';
      case 'MATCH_SPONSOR':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/40';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div
        className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-3xl overflow-hidden text-white shadow-2xl relative my-8 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Banner Cover */}
        <div className="relative h-44 sm:h-52 w-full bg-slate-800 overflow-hidden">
          {sponsor.bannerUrl ? (
            <img
              src={sponsor.bannerUrl}
              alt={sponsor.businessName}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-r from-emerald-900 via-slate-900 to-slate-950 flex items-center justify-center">
              <Sparkles className="w-12 h-12 text-emerald-400/40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white backdrop-blur border border-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Package Badge on Banner */}
          <div className="absolute bottom-4 right-4">
            <span
              className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border shadow-md flex items-center gap-1.5 ${getTierColor(
                sponsor.packageTier
              )}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {sponsor.packageName}
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6 -mt-12 relative">
          {/* Logo & Headline */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-900 border-2 border-slate-700 overflow-hidden shadow-xl flex-shrink-0 p-1">
                <img
                  src={sponsor.logoUrl}
                  alt={sponsor.businessName}
                  className="w-full h-full object-cover rounded-xl"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    {sponsor.businessName}
                  </h2>
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                </div>
                <p className="text-xs sm:text-sm text-emerald-400 font-semibold">
                  {sponsor.businessCategory}
                </p>
              </div>
            </div>

            {/* Status Pill */}
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                  sponsor.status === 'Active'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : sponsor.status === 'Expired'
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                }`}
              >
                ● {sponsor.status}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-sm text-slate-300 leading-relaxed">
            {sponsor.shortDescription}
          </div>

          {/* Tournament & Match Association */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 flex items-center gap-3">
              <Calendar className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  Sponsorship Duration
                </span>
                <span className="font-semibold text-white">
                  {sponsor.startDate} to {sponsor.endDate}
                </span>
              </div>
            </div>

            {sponsor.tournamentName && (
              <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    Official Tournament
                  </span>
                  <span className="font-semibold text-white truncate max-w-[200px] block">
                    {sponsor.tournamentName}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* DIRECT ACTION BUTTONS (CALL / WHATSAPP / WEBSITE / SOCIAL / LOCATION) */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Connect Directly with {sponsor.businessName}
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {sponsor.contactNumber && (
                <a
                  href={`tel:${sponsor.contactNumber}`}
                  onClick={() => handleActionClick('phone')}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition active:scale-95"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Now</span>
                </a>
              )}

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleActionClick('whatsapp')}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition active:scale-95"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              )}

              {sponsor.websiteUrl && (
                <a
                  href={sponsor.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleActionClick('website')}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition"
                >
                  <Globe className="w-4 h-4 text-sky-400" />
                  <span>Visit Website</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              )}

              {sponsor.socialLinks?.facebook && (
                <a
                  href={sponsor.socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleActionClick('facebook')}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition"
                >
                  <Facebook className="w-4 h-4 text-blue-400" />
                  <span>Facebook</span>
                </a>
              )}

              {sponsor.socialLinks?.instagram && (
                <a
                  href={sponsor.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleActionClick('instagram')}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition"
                >
                  <Instagram className="w-4 h-4 text-pink-400" />
                  <span>Instagram</span>
                </a>
              )}

              {sponsor.socialLinks?.locationMapUrl && (
                <a
                  href={sponsor.socialLinks.locationMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleActionClick('location')}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition"
                >
                  <MapPin className="w-4 h-4 text-rose-400" />
                  <span>Directions</span>
                </a>
              )}
            </div>
          </div>

          {/* Admin / Organizer Metrics view */}
          {isAdmin && (
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-3 pt-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                  Sponsor Performance Analytics
                </span>
                <span className="text-emerald-400 font-mono font-bold">
                  PKR {sponsor.sponsorshipAmount.toLocaleString()} ({sponsor.paymentStatus})
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-center gap-1 text-slate-400 mb-1">
                    <Eye className="w-3.5 h-3.5 text-sky-400" />
                    <span className="text-[10px] uppercase font-bold">Impressions</span>
                  </div>
                  <span className="text-base font-black text-white font-mono">
                    {sponsor.impressions.toLocaleString()}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-center gap-1 text-slate-400 mb-1">
                    <MousePointerClick className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[10px] uppercase font-bold">Clicks</span>
                  </div>
                  <span className="text-base font-black text-white font-mono">
                    {sponsor.clicks.toLocaleString()}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-center gap-1 text-slate-400 mb-1">
                    <span className="text-[10px] uppercase font-bold">CTR</span>
                  </div>
                  <span className="text-base font-black text-amber-400 font-mono">
                    {sponsor.impressions > 0
                      ? ((sponsor.clicks / sponsor.impressions) * 100).toFixed(2)
                      : '0.00'}
                    %
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
