import React, { useEffect, useState } from 'react';
import { BroadcastMatchState } from '../../../types';
import { useSmartCutoutPhoto } from '../../../utils/playerCutout';

export interface BatterMilestoneHeroCardProps {
  kind: '50' | '100';
  matchState: BroadcastMatchState;
  photoUrl: string | null;
  teamColorPrimary?: string;
  competitionLabel?: string;
  competitionLogo?: string;
  opacity?: number;
  className?: string;
}

const SPARKLES_50 = [
  { left: '6%', bottom: '12%', size: 7, dx: '16px', dur: '3.0s', delay: '0s', color: '#22D3EE' },
  { left: '16%', bottom: '18%', size: 6, dx: '-14px', dur: '3.4s', delay: '0.35s', color: '#FDE047' },
  { left: '34%', bottom: '8%', size: 8, dx: '20px', dur: '2.8s', delay: '0.7s', color: '#60A5FA' },
  { left: '54%', bottom: '10%', size: 6, dx: '-16px', dur: '3.2s', delay: '0.2s', color: '#E0F2FE' },
  { left: '74%', bottom: '14%', size: 7, dx: '18px', dur: '3.1s', delay: '0.55s', color: '#38BDF8' },
  { left: '89%', bottom: '8%', size: 5, dx: '-12px', dur: '3.5s', delay: '0.9s', color: '#FDE047' },
];

const SPARKLES_100 = [
  { left: '4%', bottom: '8%', size: 9, dx: '22px', dur: '2.6s', delay: '0s', color: '#FACC15' },
  { left: '13%', bottom: '14%', size: 7, dx: '-16px', dur: '3.0s', delay: '0.25s', color: '#FB7185' },
  { left: '24%', bottom: '6%', size: 8, dx: '24px', dur: '2.5s', delay: '0.5s', color: '#FEF08A' },
  { left: '36%', bottom: '16%', size: 6, dx: '-18px', dur: '3.2s', delay: '0.75s', color: '#FB923C' },
  { left: '49%', bottom: '8%', size: 9, dx: '16px', dur: '2.7s', delay: '0.15s', color: '#FACC15' },
  { left: '61%', bottom: '12%', size: 7, dx: '-20px', dur: '3.0s', delay: '0.45s', color: '#F43F5E' },
  { left: '73%', bottom: '6%', size: 8, dx: '20px', dur: '2.8s', delay: '0.65s', color: '#FDE68A' },
  { left: '84%', bottom: '14%', size: 7, dx: '-14px', dur: '3.1s', delay: '0.3s', color: '#FB923C' },
  { left: '94%', bottom: '8%', size: 8, dx: '-22px', dur: '2.9s', delay: '0.8s', color: '#FEF08A' },
];

function getInitials(name?: string): string {
  if (!name) return 'CS';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const BatterMilestoneHeroCard: React.FC<BatterMilestoneHeroCardProps> = ({
  kind,
  matchState,
  photoUrl,
  teamColorPrimary,
  competitionLabel,
  competitionLogo,
  opacity = 1,
  className = '',
}) => {
  const isCentury = kind === '100';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  // Smart transparent cutout so ONLY the player subject is visible (no boxy background!)
  const cutout = useSmartCutoutPhoto(photoUrl, 440);
  const resolvedPhotoUrl = cutout?.url || photoUrl;
  const isAlphaCutout = Boolean(cutout?.isCutout);
  const showPhoto = Boolean(resolvedPhotoUrl && !imgFailed);

  const batter = matchState.striker;
  const boundaryRuns = batter.fours * 4 + batter.sixes * 6;
  const sparkles = isCentury ? SPARKLES_100 : SPARKLES_50;

  // Colorful high-contrast palettes engineered for crystal-clear readability over transparent live video
  const primary = isCentury ? '#FACC15' : '#22D3EE';
  const secondary = isCentury ? '#F43F5E' : teamColorPrimary || '#2563EB';
  const tertiary = isCentury ? '#FB923C' : '#FDE047';
  const textSoft = isCentury ? '#FEF08A' : '#E0F2FE';

  const auraGlow = isCentury
    ? 'rgba(250, 204, 21, 0.72)'
    : 'rgba(34, 211, 238, 0.68)';
  const secondaryGlow = isCentury
    ? 'rgba(244, 63, 94, 0.58)'
    : 'rgba(37, 99, 235, 0.6)';

  // Translucent airy glass stats panel (video shows right through!)
  const statsGlassBg = isCentury
    ? 'linear-gradient(125deg, rgba(250, 204, 21, 0.24) 0%, rgba(244, 63, 94, 0.22) 48%, rgba(15, 10, 24, 0.36) 100%)'
    : `linear-gradient(125deg, rgba(34, 211, 238, 0.24) 0%, rgba(37, 99, 235, 0.24) 52%, rgba(8, 22, 46, 0.36) 100%)`;

  const stats = [
    { label: 'RUNS', value: String(batter.runs), highlight: true },
    { label: 'BALLS', value: String(batter.balls), highlight: false },
    { label: '4s', value: String(batter.fours), highlight: false },
    { label: '6s', value: String(batter.sixes), highlight: false },
    { label: 'SR', value: batter.strikeRate.toFixed(1), highlight: false },
    { label: 'BND', value: String(boundaryRuns), highlight: false },
  ];

  // Cross-origin fallback soft feather mask when canvas alpha cutout isn't permitted
  const corsFallbackMask: React.CSSProperties | undefined = isAlphaCutout
    ? undefined
    : {
        WebkitMaskImage:
          'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, rgba(0,0,0,0.82) 74%, transparent 98%)',
        maskImage:
          'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, rgba(0,0,0,0.82) 74%, transparent 98%)',
      };

  return (
    <div
      className={`pointer-events-none select-none relative overflow-visible ${className}`}
      style={{ opacity }}
      role="status"
      aria-label={`${batter.name} ${isCentury ? 'Century' : 'Half-Century'} ${batter.runs} off ${batter.balls} balls`}
    >
      {/* Floating Colorful Sparkle Embers (completely transparent backdrop) */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-x-6 -top-10 -bottom-4 overflow-visible z-0">
        {sparkles.map((sp, i) => (
          <span
            key={i}
            className="milestone-sparkle-float absolute rounded-full"
            style={{
              left: sp.left,
              bottom: sp.bottom,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
              background: sp.color,
              boxShadow: `0 0 14px ${sp.color}, 0 0 6px #FFFFFF`,
              ['--spark-dx' as string]: sp.dx,
              ['--spark-dur' as string]: sp.dur,
              ['--spark-delay' as string]: sp.delay,
            }}
          />
        ))}
      </div>

      {/*
        TWO SEPARATE TRANSPARENT FLOATING SECTIONS:
        1) LEFT: Large transparent cutout player portrait with its own 3D flip + aura orbit animations
        2) RIGHT: Separate translucent colorful glass stats deck with matching contrast
      */}
      <div className="relative z-10 mx-auto w-[96vw] max-w-[960px] flex flex-col sm:flex-row items-center sm:items-end justify-center gap-3 sm:gap-5 overflow-visible">
        {/* ==================== SECTION 1: SEPARATE LARGE TRANSPARENT PORTRAIT STAGE ==================== */}
        <div
          className="relative shrink-0 flex items-end justify-center overflow-visible"
          style={{
            perspective: '1000px',
          }}
        >
          {/* Dedicated Colorful Orbiting Aura Ring (separate from stats panel) */}
          <div
            aria-hidden="true"
            className="milestone-aura-orbit pointer-events-none absolute left-1/2 top-[52%] w-[180px] h-[180px] sm:w-[238px] sm:h-[238px] rounded-full opacity-90"
            style={{
              background: `conic-gradient(from 0deg, ${primary} 0deg 65deg, transparent 85deg 155deg, ${secondary} 175deg 255deg, transparent 275deg 330deg, ${tertiary} 342deg 360deg)`,
              WebkitMaskImage:
                'radial-gradient(circle, transparent 58%, #000 62%, #000 68%, transparent 72%)',
              maskImage:
                'radial-gradient(circle, transparent 58%, #000 62%, #000 68%, transparent 72%)',
              filter: `drop-shadow(0 0 18px ${auraGlow})`,
            }}
          />

          {/* Pulsing Neon Energy Halo behind subject */}
          <div
            aria-hidden="true"
            className="milestone-ring-pulse pointer-events-none absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 w-[150px] h-[150px] sm:w-[198px] sm:h-[198px] rounded-full"
            style={{
              border: `2.5px solid ${primary}`,
              boxShadow: `0 0 28px ${auraGlow}`,
            }}
          />

          {/* 3D Flip-In Container -> Continuous Gentle Float */}
          <div className="milestone-portrait-flip-in relative overflow-visible">
            <div className="milestone-photo-float relative overflow-visible">
              {showPhoto ? (
                <div
                  className={`relative overflow-visible flex items-end justify-center ${
                    isCentury
                      ? 'w-[172px] h-[206px] sm:w-[228px] sm:h-[276px]'
                      : 'w-[158px] h-[192px] sm:w-[212px] sm:h-[258px]'
                  }`}
                >
                  <img
                    src={resolvedPhotoUrl!}
                    alt={batter.name}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-contain object-bottom bg-transparent select-none"
                    style={{
                      ...corsFallbackMask,
                      filter: `drop-shadow(0 0 14px ${auraGlow}) drop-shadow(0 0 26px ${secondaryGlow}) drop-shadow(0 14px 24px rgba(0,0,0,0.68)) contrast(1.06) saturate(1.08)`,
                    }}
                  />

                  {/* Animated Glint Sweep across subject */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{
                      WebkitMaskImage: isAlphaCutout ? `url("${resolvedPhotoUrl}")` : undefined,
                      WebkitMaskSize: 'contain',
                      WebkitMaskRepeat: 'no-repeat',
                      WebkitMaskPosition: 'bottom center',
                      maskImage: isAlphaCutout ? `url("${resolvedPhotoUrl}")` : undefined,
                      maskSize: 'contain',
                      maskRepeat: 'no-repeat',
                      maskPosition: 'bottom center',
                    }}
                  >
                    <div
                      className="milestone-photo-glint absolute inset-y-0 left-0 w-1/2"
                      style={{
                        background: isCentury
                          ? 'linear-gradient(90deg, transparent, rgba(254,240,138,0.6), rgba(255,255,255,0.75), transparent)'
                          : 'linear-gradient(90deg, transparent, rgba(186,230,253,0.55), rgba(255,255,255,0.72), transparent)',
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div
                  className={`relative rounded-full flex flex-col items-center justify-center backdrop-blur-md ${
                    isCentury
                      ? 'w-[146px] h-[146px] sm:w-[190px] sm:h-[190px]'
                      : 'w-[138px] h-[138px] sm:w-[178px] sm:h-[178px]'
                  }`}
                  style={{
                    background: isCentury
                      ? 'radial-gradient(circle at 35% 28%, rgba(250,204,21,0.34), rgba(244,63,94,0.2) 68%, transparent 100%)'
                      : 'radial-gradient(circle at 35% 28%, rgba(34,211,238,0.34), rgba(37,99,235,0.22) 68%, transparent 100%)',
                    border: `2px solid ${primary}`,
                    boxShadow: `0 0 34px ${auraGlow}, inset 0 0 24px rgba(255,255,255,0.18)`,
                  }}
                >
                  <span
                    className="text-5xl sm:text-6xl font-black tracking-tight"
                    style={{
                      color: '#FFFFFF',
                      textShadow: `0 0 22px ${auraGlow}, 0 4px 12px rgba(0,0,0,0.75)`,
                    }}
                  >
                    {getInitials(batter.name)}
                  </span>
                  <span
                    className="text-[10px] font-black uppercase tracking-[0.28em] mt-1"
                    style={{ color: textSoft }}
                  >
                    {matchState.battingTeamShort}
                  </span>
                </div>
              )}

              {/* Subtle Ground Glow Disc under portrait so subject feels anchored in 3D space */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-[78%] h-[10px] rounded-full blur-md"
                style={{
                  background: `linear-gradient(90deg, transparent, ${primary}, ${secondary}, transparent)`,
                  opacity: 0.9,
                }}
              />
            </div>
          </div>
        </div>

        {/* ==================== SECTION 2: SEPARATE TRANSPARENT COLORFUL STATS DECK ==================== */}
        <div
          className="milestone-stats-slide-in relative flex-1 min-w-0 w-full rounded-2xl overflow-hidden backdrop-blur-md"
          style={{
            background: statsGlassBg,
            border: `1.5px solid ${isCentury ? 'rgba(253, 224, 71, 0.78)' : 'rgba(103, 232, 249, 0.74)'}`,
            boxShadow: `0 18px 46px rgba(0, 0, 0, 0.35), 0 0 28px ${secondaryGlow}, inset 0 1px 0 rgba(255,255,255,0.42)`,
          }}
        >
          {/* Rotating translucent sunburst glow behind 50/100 */}
          <div
            aria-hidden="true"
            className="milestone-sunburst-spin pointer-events-none absolute top-1/2 left-[82%] w-[420px] h-[420px] opacity-35"
            style={{
              background: isCentury
                ? 'conic-gradient(from 0deg, transparent 0deg 22deg, rgba(253,224,71,0.55) 26deg 38deg, transparent 42deg 76deg, rgba(244,63,94,0.48) 80deg 96deg, transparent 100deg 145deg, rgba(251,146,60,0.5) 148deg 164deg, transparent 170deg 228deg, rgba(254,240,138,0.5) 232deg 248deg, transparent 252deg 360deg)'
                : 'conic-gradient(from 0deg, transparent 0deg 24deg, rgba(34,211,238,0.55) 28deg 42deg, transparent 48deg 96deg, rgba(253,224,71,0.42) 100deg 116deg, transparent 120deg 185deg, rgba(59,130,246,0.52) 190deg 208deg, transparent 212deg 290deg, rgba(186,230,253,0.45) 295deg 312deg, transparent 316deg 360deg)',
            }}
          />

          {/* Metallic Foil Light Sweep */}
          <div
            aria-hidden="true"
            className="milestone-foil-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)',
            }}
          />

          {/* Slim Top Competition Ribbon */}
          <div
            className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-5 py-1.5 border-b"
            style={{
              borderColor: 'rgba(255,255,255,0.22)',
              background: 'rgba(0,0,0,0.16)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {competitionLogo && (
                <img
                  src={competitionLogo}
                  alt={competitionLabel || 'Match'}
                  className="w-4 h-4 rounded object-cover border border-white/40 shrink-0"
                />
              )}
              <span
                className="text-[10px] font-black uppercase tracking-[0.24em] truncate"
                style={{
                  color: textSoft,
                  textShadow: '0 2px 8px rgba(0,0,0,0.75)',
                }}
              >
                {competitionLabel || 'LIVE MATCH BROADCAST'}
              </span>
            </div>

            <div
              className="flex items-center gap-1.5 text-[10px] font-mono font-black text-white shrink-0"
              style={{ textShadow: '0 2px 8px rgba(0,0,0,0.85)' }}
            >
              <span>{matchState.battingTeamShort}</span>
              <span className="opacity-60">•</span>
              <span>
                {matchState.runs}-{matchState.wickets} ({matchState.overs})
              </span>
            </div>
          </div>

          {/* Center Content: Identity + Giant 50/100 + Translucent Stat Chips */}
          <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-center justify-between gap-3 px-4 sm:px-5 py-3 sm:py-3.5">
            {/* Batter Identity & Match Stats */}
            <div className="flex-1 min-w-0 w-full text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 mb-0.5">
                {isCentury && (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="#FACC15"
                    className="shrink-0 drop-shadow-[0_0_10px_rgba(250,204,21,0.95)]"
                    aria-hidden="true"
                  >
                    <path d="M2 19h20v2H2v-2zm1-11l5 4 4-7 4 7 5-4-2 9H5L3 8z" />
                  </svg>
                )}
                <span
                  className="text-[11px] font-black uppercase tracking-[0.28em]"
                  style={{
                    color: primary,
                    textShadow: `0 0 14px ${auraGlow}, 0 2px 8px rgba(0,0,0,0.85)`,
                  }}
                >
                  {isCentury ? 'SUPERB CENTURY' : 'BRILLIANT FIFTY'}
                </span>
              </div>

              <h2
                className="text-2xl sm:text-[34px] font-black uppercase tracking-tight leading-none text-white truncate"
                style={{
                  textShadow: `0 4px 18px rgba(0,0,0,0.85), 0 0 18px ${secondaryGlow}`,
                }}
              >
                {batter.name}
              </h2>

              <div
                className="text-[11px] font-bold text-white/90 mt-1 truncate"
                style={{ textShadow: '0 2px 8px rgba(0,0,0,0.85)' }}
              >
                {matchState.battingTeamName} vs {matchState.bowlingTeamName}
                {matchState.venue ? ` · ${matchState.venue}` : ''}
              </div>

              {/* Translucent Staggered Match Stat Chips */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mt-3">
                {stats.map((st, idx) => (
                  <div
                    key={st.label}
                    className="milestone-stat-stagger rounded-xl px-1.5 py-2 text-center backdrop-blur-sm"
                    style={{
                      animationDelay: `${0.18 + idx * 0.06}s`,
                      background: st.highlight
                        ? isCentury
                          ? 'linear-gradient(180deg, rgba(250,204,21,0.44), rgba(244,63,94,0.34))'
                          : 'linear-gradient(180deg, rgba(34,211,238,0.44), rgba(37,99,235,0.34))'
                        : 'rgba(255,255,255,0.12)',
                      border: `1px solid ${
                        st.highlight ? primary : 'rgba(255,255,255,0.28)'
                      }`,
                      boxShadow: st.highlight ? `0 0 16px ${auraGlow}` : undefined,
                    }}
                  >
                    <div
                      className="text-base sm:text-lg font-black font-mono tabular-nums leading-none text-white"
                      style={{ textShadow: '0 2px 8px rgba(0,0,0,0.82)' }}
                    >
                      {st.value}
                    </div>
                    <div
                      className="text-[8px] font-black uppercase tracking-[0.16em] mt-1"
                      style={{
                        color: textSoft,
                        textShadow: '0 1px 6px rgba(0,0,0,0.85)',
                      }}
                    >
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Oversized Colorful Kinetic "50" / "100" Emblem */}
            <div className="milestone-num-slam relative shrink-0 flex flex-col items-center justify-center sm:pl-4 sm:border-l border-white/25 min-w-[112px] sm:min-w-[138px]">
              <div
                className="font-black italic tabular-nums leading-[0.84] select-none"
                style={{
                  fontSize: isCentury ? 'clamp(56px, 7.6vw, 82px)' : 'clamp(58px, 7.6vw, 84px)',
                  background: isCentury
                    ? 'linear-gradient(180deg, #FFFFFF 0%, #FEF08A 32%, #FACC15 62%, #FB7185 100%)'
                    : 'linear-gradient(180deg, #FFFFFF 0%, #E0F2FE 34%, #22D3EE 66%, #FDE047 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: `drop-shadow(0 0 22px ${auraGlow}) drop-shadow(0 6px 14px rgba(0,0,0,0.75))`,
                }}
              >
                {kind}
              </div>
              <div
                className="mt-1 px-3 py-[2px] rounded-full text-[9px] font-black uppercase tracking-[0.24em] text-slate-950 shadow-lg"
                style={{
                  background: isCentury
                    ? 'linear-gradient(90deg, #FEF08A, #FB923C)'
                    : 'linear-gradient(90deg, #E0F2FE, #22D3EE)',
                }}
              >
                {isCentury ? 'CENTURY' : 'FIFTY'}
              </div>
              <div
                className="text-[11px] font-mono font-black text-white mt-1 tabular-nums"
                style={{ textShadow: '0 2px 8px rgba(0,0,0,0.85)' }}
              >
                {batter.runs}* ({batter.balls})
              </div>
            </div>
          </div>

          {/* Vibrant Bottom Accent Beam */}
          <div
            className="h-[3px] w-full"
            style={{
              background: isCentury
                ? 'linear-gradient(90deg, #F43F5E 0%, #FACC15 35%, #FFFFFF 52%, #FB923C 72%, #F43F5E 100%)'
                : 'linear-gradient(90deg, #2563EB 0%, #22D3EE 35%, #FFFFFF 52%, #FDE047 72%, #2563EB 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
