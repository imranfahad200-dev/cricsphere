import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ExternalLink,
  Award,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { Sponsor, SponsorPlacement } from '../../types';
import { sponsorshipService } from '../../services/sponsorshipService';
import { SponsorProfileModal } from './SponsorProfileModal';

interface SponsorAdSlotProps {
  placement: SponsorPlacement;
  tournamentId?: string;
  matchId?: string;
  variant?: 'banner' | 'header_badge' | 'compact_strip' | 'player_of_match' | 'result_badge';
  className?: string;
  showFallback?: boolean;
  onOpenRequestModal?: () => void;
  playerOfMatchName?: string;
}

export const SponsorAdSlot: React.FC<SponsorAdSlotProps> = ({
  placement,
  tournamentId,
  matchId,
  variant = 'banner',
  className = '',
  showFallback = false,
  onOpenRequestModal,
  playerOfMatchName,
}) => {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedSponsor, setSelectedSponsor] = useState<Sponsor | null>(null);

  // Load sponsors for this placement
  useEffect(() => {
    const update = () => {
      const list = sponsorshipService.getSponsorsForPlacement(placement, {
        tournamentId,
        matchId,
        onlyActive: true,
      });
      setSponsors(list);
    };

    update();
    const unsub = sponsorshipService.subscribe(update);
    return () => unsub();
  }, [placement, tournamentId, matchId]);

  const currentSponsor = sponsors[currentIndex % (sponsors.length || 1)];

  // Record impression when sponsor is shown
  useEffect(() => {
    if (currentSponsor) {
      sponsorshipService.recordImpression(currentSponsor.id);
    }
  }, [currentSponsor?.id]);

  // Rotation timer if rotating mode or multiple sponsors
  useEffect(() => {
    if (sponsors.length <= 1) return;
    const duration = (currentSponsor?.rotationDurationSeconds || 7) * 1000;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % sponsors.length);
    }, duration);
    return () => clearInterval(timer);
  }, [sponsors.length, currentSponsor?.rotationDurationSeconds]);

  const handleSponsorClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentSponsor) {
      sponsorshipService.recordClick(currentSponsor.id);
      setSelectedSponsor(currentSponsor);
    }
  };

  // Fallback state if no active sponsor for this placement
  if (!currentSponsor) {
    if (!showFallback) return null;
    return (
      <div
        onClick={onOpenRequestModal}
        className={`p-3 rounded-2xl bg-slate-900/60 border border-dashed border-slate-800 hover:border-emerald-500/40 cursor-pointer text-center group transition flex items-center justify-between gap-3 text-xs ${className}`}
      >
        <div className="flex items-center gap-2 text-slate-400 group-hover:text-emerald-400 transition">
          <Sparkles className="w-4 h-4 text-emerald-500/80" />
          <span className="font-semibold">Official Sponsorship Opportunity Available</span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenRequestModal?.();
          }}
          className="px-3 py-1 rounded-xl bg-emerald-500/10 group-hover:bg-emerald-500 text-emerald-400 group-hover:text-slate-950 font-bold text-[11px] transition"
        >
          Partner With Us
        </button>
      </div>
    );
  }

  return (
    <>
      {/* VARIANT 1: HEADER BADGE ("Presented by Jazz Pakistan") */}
      {variant === 'header_badge' && (
        <div
          onClick={handleSponsorClick}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 hover:border-emerald-500/60 cursor-pointer shadow-lg transition backdrop-blur text-xs group ${className}`}
          title={`Official Sponsor: ${currentSponsor.businessName}`}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Presented by
          </span>
          <div className="w-5 h-5 rounded-md overflow-hidden bg-slate-800 border border-slate-700 flex-shrink-0">
            <img
              src={currentSponsor.logoUrl}
              alt={currentSponsor.businessName}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="font-bold text-white group-hover:text-emerald-400 transition">
            {currentSponsor.businessName}
          </span>
          <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-emerald-400 transition ml-0.5" />
        </div>
      )}

      {/* VARIANT 2: COMPACT STRIP (Scoreboard & Commentary ad insert) */}
      {variant === 'compact_strip' && (
        <div
          onClick={handleSponsorClick}
          className={`p-2.5 px-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 hover:border-emerald-500/40 cursor-pointer shadow-md transition flex items-center justify-between gap-3 text-xs group ${className}`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 flex-shrink-0 p-0.5">
              <img
                src={currentSponsor.logoUrl}
                alt={currentSponsor.businessName}
                className="w-full h-full object-cover rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {currentSponsor.packageName}
                </span>
                <h5 className="font-bold text-white text-xs truncate">
                  {currentSponsor.businessName}
                </h5>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {currentSponsor.shortDescription}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] border border-slate-700 group-hover:border-emerald-500/50 transition">
              View Offer
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition" />
          </div>
        </div>
      )}

      {/* VARIANT 3: FULL HORIZONTAL BANNER */}
      {variant === 'banner' && (
        <div
          onClick={handleSponsorClick}
          className={`relative rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-800 hover:border-slate-700 cursor-pointer shadow-xl transition group ${className}`}
        >
          {/* Background Image / Gradient */}
          <div className="relative h-28 sm:h-36 w-full bg-slate-900 overflow-hidden">
            {currentSponsor.bannerUrl ? (
              <img
                src={currentSponsor.bannerUrl}
                alt={currentSponsor.businessName}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/40" />

            {/* Banner Inner Content */}
            <div className="absolute inset-0 p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 sm:gap-4 max-w-xl">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden flex-shrink-0 p-1 shadow-lg">
                  <img
                    src={currentSponsor.logoUrl}
                    alt={currentSponsor.businessName}
                    className="w-full h-full object-cover rounded-xl"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 shadow-sm flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      {currentSponsor.packageName}
                    </span>
                    <span className="text-[11px] text-slate-300 font-semibold hidden sm:inline-block">
                      • {currentSponsor.businessCategory}
                    </span>
                  </div>
                  <h4 className="text-base sm:text-lg font-black text-white group-hover:text-emerald-400 transition">
                    {currentSponsor.businessName}
                  </h4>
                  <p className="text-xs text-slate-300 line-clamp-1 mt-0.5 font-medium">
                    {currentSponsor.shortDescription}
                  </p>
                </div>
              </div>

              {/* Action Pill */}
              <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                <button
                  onClick={handleSponsorClick}
                  className="px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition group-hover:scale-105"
                >
                  <span>Connect</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {sponsors.length > 1 && (
                  <span className="text-[10px] text-slate-400 font-mono">
                    Sponsored • {currentIndex + 1}/{sponsors.length}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VARIANT 4: PLAYER OF THE MATCH PRESENTATION */}
      {variant === 'player_of_match' && (
        <div
          onClick={handleSponsorClick}
          className={`p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-900 border border-amber-500/30 hover:border-amber-400/60 cursor-pointer shadow-xl transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 flex-shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
                Player of the Match Award
              </span>
              <h4 className="text-base font-black text-white">
                {playerOfMatchName || 'Player of the Match'}
              </h4>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                <span>Presented with honor by</span>
                <strong className="text-white font-bold">{currentSponsor.businessName}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 flex-shrink-0 p-0.5">
              <img
                src={currentSponsor.logoUrl}
                alt={currentSponsor.businessName}
                className="w-full h-full object-cover rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <button className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700">
              Sponsor Details
            </button>
          </div>
        </div>
      )}

      {/* VARIANT 5: RESULT BADGE */}
      {variant === 'result_badge' && (
        <div
          onClick={handleSponsorClick}
          className={`p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/40 cursor-pointer transition flex items-center justify-between gap-3 text-xs ${className}`}
        >
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-400">Match Results presented by</span>
            <span className="font-bold text-white">{currentSponsor.businessName}</span>
          </div>
          <div className="w-6 h-6 rounded-md overflow-hidden bg-slate-800 border border-slate-700 flex-shrink-0">
            <img
              src={currentSponsor.logoUrl}
              alt={currentSponsor.businessName}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      )}

      {/* SPONSOR PROFILE MODAL */}
      <SponsorProfileModal
        sponsor={selectedSponsor}
        isOpen={Boolean(selectedSponsor)}
        onClose={() => setSelectedSponsor(null)}
      />
    </>
  );
};
