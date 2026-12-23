import React, { useState } from 'react';
import {
  Sparkles,
  Palette,
  X,
  Check,
  Copy,
  Layers,
  Smartphone,
  Tv,
  Globe,
  Monitor,
  Download,
  Shield,
  Zap,
  Activity,
  Award,
} from 'lucide-react';
import { CricSphereLogo, LogoVariant } from '../CricSphereLogo';
import appLogoImg from '../../assets/images/crickslab_style_app_logo_1796546344961.jpg';

interface BrandIdentityShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BrandIdentityShowcaseModal: React.FC<BrandIdentityShowcaseModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'concepts' | 'winner' | 'system' | 'applications' | 'export'>('winner');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedConcept, setSelectedConcept] = useState<number>(3); // Concept 3 is the chosen winner

  if (!isOpen) return null;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(label);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const CONCEPTS = [
    {
      id: 1,
      title: 'Concept 01: The Kinetic Seam Arc',
      subtitle: 'Dynamic Speed & Velocity',
      description:
        'Features a razor-sharp forward-leaning "C" intersecting with an aerodynamic cricket ball seam trajectory. Emphasizes bowler release velocity, ball-tracking physics, and high-frequency scoring updates.',
      strengths: ['High sense of speed', 'Strong athletic posture', 'Instantly readable C-shape'],
      critique: 'Very sporty, but slightly more focused on ball delivery physics than a global software ecosystem.',
    },
    {
      id: 2,
      title: 'Concept 02: The Orbital Data Sphere',
      subtitle: 'Global Cricket Connectivity',
      description:
        'Constructed from dual concentric rings that form a continuous C-envelope around a central glowing data core. Represents interconnected boards, tournaments, academies, and live spectator nodes.',
      strengths: ['Strong technology aesthetic', 'Clear global sphere connotation', 'Scales well to micro-icons'],
      critique: 'Very modern and digital, though cricket seam references are slightly more abstract.',
    },
    {
      id: 3,
      title: 'Concept 03: The Telemetry C-Sphere (WINNER)',
      subtitle: 'The Unified Cricket Technology Ecosystem',
      description:
        'The definitive synthesis: an aerodynamic orbital "C" with an integrated dual-track precision cricket seam, high-velocity neon lime orbital tip, and live telemetry pulses. Perfectly balances cricket heritage, broadcast technology, live scoring speed, and global software scale.',
      strengths: [
        'Unmistakable "C" + "Cricket Sphere" fusion',
        'Works with 100% silhouette recognition without text',
        'Exceptional high-contrast rendering from 16px to 4K billboard',
        'Distinctive electric cyan + midnight indigo + neon lime identity',
      ],
      critique: 'Highest scoring on uniqueness, global brand versatility, and instant cricket-tech recall.',
      isWinner: true,
    },
    {
      id: 4,
      title: 'Concept 04: The Monolithic Hexa-C',
      subtitle: 'Digital Precision & Performance Infrastructure',
      description:
        'A faceted geometric "C" built from diamond data facets echoing stadium floodlight arrays and scoreboard pixel matrices. Represents enterprise board governance and deep analytics.',
      strengths: ['Highly authoritative structure', 'Strong enterprise software presence'],
      critique: 'Feels heavier and more industrial; less fluid for live fast-paced T20 broadcast action.',
    },
    {
      id: 5,
      title: 'Concept 05: The Stitched Meridian',
      subtitle: 'Global Cricket Hemisphere',
      description:
        'A dynamic hemisphere where the cricket seam doubles as the prime meridian of a rotating digital globe. Uses negative space to carve out the letter "C" from the core seam tension.',
      strengths: ['Clever negative-space utilization', 'Strong sphere symbolism'],
      critique: 'Detail density requires careful scaling at 32px or 16px favicon sizes.',
    },
    {
      id: 6,
      title: 'Concept 06: The Hyper-Loop Pulse',
      subtitle: 'Real-Time Live Scoring Engine',
      description:
        'An open-ended digital loop with graduated telemetry tick marks along the spine, culminating in a glowing ball-impact target. Represents instantaneous live scoring from the pitch to screens worldwide.',
      strengths: ['Unmatched live-action energy', 'Broadcast ticker synergy'],
      critique: 'Leans heavily into scoring telemetry; less holistic for player academies and board administration.',
    },
  ];

  const COLOR_PALETTE = [
    { name: 'Electric Cyan', hex: '#00D9FF', rgb: 'rgb(0, 217, 255)', role: 'Primary Brand / Kinetic Energy', dark: false },
    { name: 'Deep Midnight Indigo', hex: '#111A4D', rgb: 'rgb(17, 26, 77)', role: 'Secondary / Deep Stadium Sky', dark: true },
    { name: 'Neon Lime', hex: '#B8FF3D', rgb: 'rgb(184, 255, 61)', role: 'Velocity Accent / Telemetry Live', dark: false },
    { name: 'Seam Coral', hex: '#FF5A5F', rgb: 'rgb(255, 90, 95)', role: 'Micro Accent / Cricket Seam Stitches', dark: false },
    { name: 'Pitch White', hex: '#FFFFFF', rgb: 'rgb(255, 255, 255)', role: 'High Contrast Text & Crisp Bounds', dark: false },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-slate-900 border border-slate-700/80 rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-lime-500/20 border border-cyan-500/30">
              <Award className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wide text-white font-sans uppercase">
                  CRICSPHERE — Brand Identity Specification
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-950 text-cyan-300 border border-cyan-700/50">
                  Official Design System
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Global Cricket Technology Platform • C-Sphere Master Identity
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-5 pt-3 pb-2 border-b border-slate-800/80 bg-slate-950/40 overflow-x-auto text-xs font-semibold shrink-0">
          <button
            onClick={() => setActiveTab('winner')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'winner'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Winning Identity</span>
          </button>

          <button
            onClick={() => setActiveTab('concepts')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'concepts'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>6 Original Concepts</span>
          </button>

          <button
            onClick={() => setActiveTab('system')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'system'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Complete Logo System</span>
          </button>

          <button
            onClick={() => setActiveTab('applications')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'applications'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Real-World Mockups</span>
          </button>

          <button
            onClick={() => setActiveTab('export')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'export'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>SVG & Code Export</span>
          </button>
        </div>

        {/* Modal Content Scroll Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* TAB 1: WINNING IDENTITY */}
          {activeTab === 'winner' && (
            <div className="space-y-6">
              {/* Hero Banner Showcase */}
              <div data-theme-lock="dark" className="relative rounded-2xl overflow-hidden border border-cyan-500/40 bg-gradient-to-br from-[#111A4D] via-[#0A1033] to-[#040614] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
                <div className="space-y-3 max-w-xl text-center md:text-left">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-cyan-400/10 text-cyan-300 border border-cyan-400/30">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                    Selected Concept: The Telemetry C-Sphere
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    Where Cricket Heritage Meets Digital Supremacy
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    The CricSphere mark transforms the letter <span className="text-cyan-300 font-bold">"C"</span> into an aerodynamic cricket technology orbital sphere. Integrating a dual parabolic cricket ball seam, high-velocity neon lime orbital tip, and real-time telemetry nodes.
                  </p>

                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-2">
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800/90 text-slate-200 border border-slate-700">
                      🏏 Cricket Seam Dynamics
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800/90 text-slate-200 border border-slate-700">
                      ⚡ 149 km/h Forward Speed
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800/90 text-slate-200 border border-slate-700">
                      🌐 Connected Global Sphere
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800/90 text-slate-200 border border-slate-700">
                      📊 Live Scorebug Telemetry
                    </span>
                  </div>
                </div>

                {/* Live High-Res Master Vector Rendering */}
                <div className="p-6 rounded-2xl bg-[#090E29]/90 border border-cyan-500/30 shadow-inner flex flex-col items-center justify-center shrink-0">
                  <CricSphereLogo size={88} variant="horizontal" showText={true} showTagline={true} />
                  <div className="mt-4 text-[10px] font-mono text-cyan-400/80 uppercase tracking-widest">
                    Official Vector Master Mark
                  </div>
                </div>
              </div>

              {/* Master Sheet Asset Render */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                  <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Master Brand Identity Sheet
                  </span>
                  <span className="font-mono text-[11px]">Vector Spec Sheet • 4K</span>
                </div>
                <img
                  src="/src/assets/images/cricsphere_final_identity_1790827058336.jpg"
                  alt="CricSphere Master Brand Identity Sheet"
                  className="w-full rounded-xl object-cover shadow-lg border border-slate-800/80"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Color Architecture Section */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Palette className="w-4 h-4 text-cyan-400" /> Color Architecture & Hex Codes
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {COLOR_PALETTE.map((color) => (
                    <div
                      key={color.hex}
                      className="rounded-xl border border-slate-800 bg-slate-950 p-3 flex flex-col justify-between transition hover:border-slate-700"
                    >
                      <div
                        className="w-full h-12 rounded-lg mb-2 shadow-inner border border-white/10"
                        style={{ backgroundColor: color.hex }}
                      />
                      <div>
                        <div className="font-bold text-xs text-white leading-tight">{color.name}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">{color.role}</div>
                        <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-300">
                          <span>{color.hex}</span>
                          <button
                            onClick={() => copyToClipboard(color.hex, color.hex)}
                            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-cyan-400 transition"
                            title="Copy HEX"
                          >
                            {copiedCode === color.hex ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 6 CONCEPTS */}
          {activeTab === 'concepts' && (
            <div className="space-y-6">
              {/* Concept Board Image */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                  <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-cyan-400" /> 6 Distinct Creative Explorations Board
                  </span>
                  <span className="font-mono text-[11px]">Design Exploration Sheet</span>
                </div>
                <img
                  src="/src/assets/images/cricsphere_six_concepts_1790827042184.jpg"
                  alt="CricSphere 6 Distinct Logo Concepts Presentation Board"
                  className="w-full rounded-xl object-cover shadow-lg border border-slate-800/80"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* In-Depth Rationale Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {CONCEPTS.map((concept) => (
                  <div
                    key={concept.id}
                    onClick={() => setSelectedConcept(concept.id)}
                    className={`rounded-2xl p-4 border transition cursor-pointer flex flex-col justify-between ${
                      concept.isWinner
                        ? 'bg-gradient-to-br from-cyan-950/40 via-slate-900 to-indigo-950/40 border-cyan-500/60 ring-2 ring-cyan-500/20 shadow-lg'
                        : selectedConcept === concept.id
                        ? 'bg-slate-800/80 border-slate-600'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-cyan-400">{`0${concept.id}`}</span>
                        {concept.isWinner && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-cyan-400 text-slate-950">
                            ★ SELECTED WINNER
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-white">{concept.title}</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">{concept.description}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
                      <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                        Key Strengths:
                      </div>
                      <ul className="text-[11px] text-slate-300 space-y-1">
                        {concept.strengths.map((s, idx) => (
                          <li key={idx} className="flex items-center gap-1.5 text-slate-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="text-[10px] text-slate-400 italic pt-1">"{concept.critique}"</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: COMPLETE LOGO SYSTEM */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className="text-xs text-slate-400">
                The CricSphere identity system provides full adaptability across all application surfaces, light/dark themes, and physical broadcast screens.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Primary Horizontal Logo (Dark) */}
                <div data-theme-lock="dark" className="rounded-2xl border border-slate-800 bg-[#0B1133] p-6 flex flex-col justify-between h-44">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-slate-200">1. Primary Horizontal (Dark Background)</span>
                    <span className="font-mono text-[10px] text-cyan-400">RGB / Digital</span>
                  </div>
                  <div className="my-auto flex justify-center">
                    <CricSphereLogo size={42} variant="horizontal" showText={true} />
                  </div>
                  <div className="text-[10px] text-slate-400 text-center">Header navigation, desktop apps, marketing hero</div>
                </div>

                {/* 2. Light Background Version */}
                <div className="rounded-2xl border border-slate-300 bg-white p-6 flex flex-col justify-between h-44">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="font-bold text-slate-800">2. Light Background (Clean White)</span>
                    <span className="font-mono text-[10px] text-slate-500">CMYK / Print / Light UI</span>
                  </div>
                  <div className="my-auto flex justify-center">
                    <CricSphereLogo size={42} variant="horizontal" showText={true} lightBackground={true} />
                  </div>
                  <div className="text-[10px] text-slate-500 text-center">PDF scoresheets, umpire cards, corporate documents</div>
                </div>

                {/* 3. Compact Stacked Version */}
                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 flex flex-col justify-between h-48">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-slate-200">3. Compact Stacked Lockup</span>
                    <span className="font-mono text-[10px] text-cyan-400">Centered</span>
                  </div>
                  <div className="my-auto flex justify-center">
                    <CricSphereLogo size={44} variant="stacked" showText={true} showTagline={true} />
                  </div>
                  <div className="text-[10px] text-slate-400 text-center">Splash screens, mobile dialogs, sponsor walls</div>
                </div>

                {/* 4. Pure Monochrome Black & White */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 flex flex-col justify-between h-48">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-slate-200">4. Monochrome Reversed (Pure White Silhouette)</span>
                    <span className="font-mono text-[10px] text-slate-400">1-Color</span>
                  </div>
                  <div className="my-auto flex justify-center">
                    <CricSphereLogo size={42} variant="white" showText={true} />
                  </div>
                  <div className="text-[10px] text-slate-400 text-center">Cricket ball stamping, kit embroidery, laser engraving</div>
                </div>
              </div>

              {/* App Icon Scalability Matrix */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-cyan-400" /> Standalone App Icon Scalability Test
                    </h4>
                    <p className="text-xs text-slate-400">
                      Evaluating silhouette clarity from 512px down to 32px favicon
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-700/50">
                    Passed 100% Legibility
                  </span>
                </div>

                <div className="flex flex-wrap items-end gap-6 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80">
                  {/* 80px */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="p-3 rounded-2xl bg-[#0F173D] border border-cyan-500/40 shadow-lg shadow-cyan-950/50">
                      <CricSphereLogo size={56} variant="icon" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">80px</span>
                  </div>

                  {/* 64px */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="p-2.5 rounded-xl bg-[#0F173D] border border-cyan-500/40 shadow-md">
                      <CricSphereLogo size={44} variant="icon" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">64px</span>
                  </div>

                  {/* 48px */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="p-2 rounded-xl bg-[#0F173D] border border-cyan-500/40">
                      <CricSphereLogo size={32} variant="icon" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">48px</span>
                  </div>

                  {/* 36px */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="p-1.5 rounded-lg bg-[#0F173D] border border-cyan-500/40">
                      <CricSphereLogo size={24} variant="icon" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">36px</span>
                  </div>

                  {/* 24px Favicon */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="p-1 rounded bg-[#0F173D] border border-cyan-500/40">
                      <CricSphereLogo size={16} variant="icon" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">24px (Favicon)</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: REAL-WORLD APPLICATIONS */}
          {activeTab === 'applications' && (
            <div className="space-y-6">
              {/* Broadcast Interface Mockup */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                  <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Tv className="w-3.5 h-3.5 text-cyan-400" /> 4K Live Broadcast & Telemetry Integration
                  </span>
                  <span className="font-mono text-[11px]">Television Lower-Third & Scorebug</span>
                </div>
                <img
                  src="/src/assets/images/cricsphere_broadcast_mockup_1790827082533.jpg"
                  alt="CricSphere 4K Live Broadcast & Telemetry Integration"
                  className="w-full rounded-xl object-cover shadow-lg border border-slate-800/80"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Mobile App Icon on Smartphone */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                    <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-cyan-400" /> iOS / Android Flagship App Icon
                    </span>
                    <span className="font-mono text-[11px]">1024x1024 Squircle</span>
                  </div>
                  <img
                    src={appLogoImg}
                    alt="CricSphere Flagship Mobile App Icon"
                    className="w-full rounded-xl object-cover shadow-lg border border-slate-800/80 aspect-square"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Live Interactive Header Bar Mockup */}
                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Monitor className="w-4 h-4 text-cyan-400" /> Live Website Header Simulation
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      See how the new identity anchors the application navigation bar in production.
                    </p>
                  </div>

                  <div className="rounded-xl border border-cyan-500/30 bg-slate-900/95 p-3 flex items-center justify-between shadow-xl">
                    <CricSphereLogo size={34} variant="horizontal" showText={true} />
                    <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <span className="text-cyan-400 font-bold">Home</span>
                      <span>Matches</span>
                      <span>Tournaments</span>
                      <span>Broadcast</span>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold text-[11px]">
                      Live Match
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-2">
                    <div className="text-xs font-bold text-slate-200">Social Media Profile Picture & Banner</div>
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-full bg-[#111A4D] border-2 border-cyan-400 flex items-center justify-center p-2 shadow-lg shadow-cyan-500/20">
                        <CricSphereLogo size={36} variant="icon" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">@CricSphereGlobal</div>
                        <div className="text-[10px] text-slate-400">Official Cricket Tech Ecosystem • Verified</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SVG EXPORT */}
          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">Vector SVG Source Code</h4>
                  <p className="text-xs text-slate-400">
                    Clean, scalable, production-ready SVG code. Zero dependencies.
                  </p>
                </div>
                <button
                  onClick={() =>
                    copyToClipboard(
                      `<svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cs-cyan" x1="15%" y1="10%" x2="90%" y2="90%">
      <stop offset="0%" stop-color="#00D9FF" />
      <stop offset="100%" stop-color="#00A3FF" />
    </linearGradient>
    <linearGradient id="cs-seam" x1="20%" y1="20%" x2="80%" y2="80%">
      <stop offset="0%" stop-color="#B8FF3D" />
      <stop offset="50%" stop-color="#FF5A5F" />
      <stop offset="100%" stop-color="#00D9FF" />
    </linearGradient>
  </defs>
  <!-- Outer C-Shell -->
  <path d="M 68 18 C 42 16 18 34 18 56 C 18 78 40 92 68 86 C 52 82 34 72 34 56 C 34 39 48 26 68 18 Z" fill="url(#cs-cyan)" />
  <!-- Cricket Seam -->
  <path d="M 64 27 C 46 32 36 43 36 56 C 36 69 46 76 64 79" stroke="url(#cs-seam)" stroke-width="3.2" stroke-linecap="round" />
  <!-- Micro Stitches -->
  <g stroke="#FF5A5F" stroke-width="1.8" stroke-linecap="round">
    <line x1="56" y1="27" x2="59" y2="33" />
    <line x1="47" y1="33" x2="50" y2="39" />
    <line x1="40" y1="42" x2="43" y2="47" />
    <line x1="37" y1="53" x2="43" y2="54" />
    <line x1="39" y1="62" x2="44" y2="60" />
    <line x1="48" y1="71" x2="52" y2="66" />
    <line x1="57" y1="78" x2="60" y2="72" />
  </g>
  <!-- Velocity Arc & Live Telemetry -->
  <path d="M 52 14 C 64 12 79 17 86 28 C 91 36 91 46 87 54" stroke="#B8FF3D" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="18 6" />
  <circle cx="86" cy="28" r="4.2" fill="#B8FF3D" />
  <circle cx="88" cy="46" r="3" fill="#00D9FF" />
  <circle cx="73" cy="85" r="3.2" fill="#FF5A5F" />
</svg>`,
                      'svg'
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 shadow"
                >
                  {copiedCode === 'svg' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode === 'svg' ? 'Copied SVG!' : 'Copy Raw SVG'}</span>
                </button>
              </div>

              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-cyan-300 overflow-x-auto max-h-80">
{`<!-- CricSphere Official Vector Mark -->
<svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cs-cyan" x1="15%" y1="10%" x2="90%" y2="90%">
      <stop offset="0%" stop-color="#00D9FF" />
      <stop offset="100%" stop-color="#00A3FF" />
    </linearGradient>
    <linearGradient id="cs-seam" x1="20%" y1="20%" x2="80%" y2="80%">
      <stop offset="0%" stop-color="#B8FF3D" />
      <stop offset="50%" stop-color="#FF5A5F" />
      <stop offset="100%" stop-color="#00D9FF" />
    </linearGradient>
  </defs>
  <!-- 1. Aerodynamic Orbital C Shell -->
  <path d="M 68 18 C 42 16 18 34 18 56 C 18 78 40 92 68 86 C 52 82 34 72 34 56 C 34 39 48 26 68 18 Z" fill="url(#cs-cyan)" />
  <!-- 2. Dual-Track Cricket Ball Seam -->
  <path d="M 64 27 C 46 32 36 43 36 56 C 36 69 46 76 64 79" stroke="url(#cs-seam)" stroke-width="3.2" stroke-linecap="round" />
  <!-- 3. Micro Precision Seam Stitches -->
  <g stroke="#FF5A5F" stroke-width="1.8" stroke-linecap="round">
    <line x1="56" y1="27" x2="59" y2="33" />
    <line x1="47" y1="33" x2="50" y2="39" />
    <line x1="40" y1="42" x2="43" y2="47" />
    <line x1="37" y1="53" x2="43" y2="54" />
    <line x1="39" y1="62" x2="44" y2="60" />
    <line x1="48" y1="71" x2="52" y2="66" />
    <line x1="57" y1="78" x2="60" y2="72" />
  </g>
  <!-- 4. Velocity Arc & Telemetry Data Nodes -->
  <path d="M 52 14 C 64 12 79 17 86 28 C 91 36 91 46 87 54" stroke="#B8FF3D" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="18 6" />
  <circle cx="86" cy="28" r="4.2" fill="#B8FF3D" />
  <circle cx="88" cy="46" r="3" fill="#00D9FF" />
  <circle cx="73" cy="85" r="3.2" fill="#FF5A5F" />
</svg>`}
              </pre>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-800 bg-slate-900/90 text-xs text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="font-mono text-slate-300">CRICSPHERE Design System v2.0 • Legally Distinct & Original</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
