import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  TrendingUp,
  Award,
  Upload,
  Phone,
  MessageSquare,
  Globe,
  Check,
  X,
  AlertCircle,
  Building2,
  Layers,
  BarChart3,
  CreditCard,
  Inbox,
  RefreshCw,
} from 'lucide-react';
import {
  Sponsor,
  SponsorPackage,
  SponsorPlacement,
  SponsorStatus,
  SponsorPaymentStatus,
  SponsorshipPaymentMethod,
  SponsorshipRequest,
  SponsorshipPayment,
} from '../../types';
import { sponsorshipService } from '../../services/sponsorshipService';
import { SponsorProfileModal } from './SponsorProfileModal';
import { SponsorAdSlot } from './SponsorAdSlot';

interface TournamentSponsorManagerProps {
  tournamentId: string;
  tournamentName?: string;
  onClose?: () => void;
}

const ALL_PLACEMENTS: { id: SponsorPlacement; label: string; desc: string }[] = [
  { id: 'tournament_header', label: 'Tournament Header Badge', desc: 'Top brand pill ("Presented by [LOGO]")' },
  { id: 'tournament_banner', label: 'Tournament Hero Banner', desc: 'Full-width visual banner in tournament hub' },
  { id: 'tournament_home', label: 'Tournament Home Feed', desc: 'Sponsor strip inside home overview' },
  { id: 'fixtures', label: 'Fixtures & Schedule', desc: 'Banner on match schedule tab' },
  { id: 'points_table', label: 'Points Table & Standings', desc: 'Branding on leaderboard table' },
  { id: 'team_page', label: 'Teams & Squads View', desc: 'Banner on squad rosters' },
  { id: 'match_preview', label: 'Match Fixture Card', desc: 'Match sponsor badge on fixture list' },
  { id: 'live_match', label: 'Live Match Hero Banner', desc: 'Banner displayed on live match view' },
  { id: 'live_score', label: 'Live Score Status HUD', desc: 'Compact sponsor strip on scoreboard' },
  { id: 'scorecard', label: 'Full Scorecard View', desc: 'Header/footer on ball scorecard' },
  { id: 'ball_commentary', label: 'Ball Commentary Insert', desc: 'Ad breaks between delivery logs' },
  { id: 'match_result', label: 'Match Result Summary', desc: 'Official result presented by sponsor' },
  { id: 'player_of_match', label: 'Player of Match Award', desc: 'Award ceremony presentation badge' },
  { id: 'tournament_leaderboard', label: 'Tournament Leaderboards', desc: 'Stats and awards branding' },
  { id: 'tournament_winner', label: 'Tournament Winner Ceremony', desc: 'Trophy presentation ceremony' },
  { id: 'tournament_runner_up', label: 'Runner-up Ceremony', desc: 'Runner-up shield presentation' },
  { id: 'tournament_closing', label: 'Closing Ceremony', desc: 'Official tournament closing partner' },
];

export const TournamentSponsorManager: React.FC<TournamentSponsorManagerProps> = ({
  tournamentId,
  tournamentName = 'All-Pakistan CricSphere Super League (CSL T20)',
  onClose,
}) => {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [packages, setPackages] = useState<SponsorPackage[]>([]);
  const [requests, setRequests] = useState<SponsorshipRequest[]>([]);
  const [payments, setPayments] = useState<SponsorshipPayment[]>([]);
  const [revenue, setRevenue] = useState(sponsorshipService.getRevenueSummary());

  const [activeTab, setActiveTab] = useState<
    'directory' | 'requests' | 'payments' | 'packages' | 'revenue' | 'preview'
  >('directory');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [packageFilter, setPackageFilter] = useState<string>('ALL');

  // Modals & Forms
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingSponsor, setEditingSponsor] = useState<Sponsor | null>(null);
  const [previewingSponsor, setPreviewingSponsor] = useState<Sponsor | null>(null);
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] = useState(false);
  const [selectedSponsorForPayment, setSelectedSponsorForPayment] = useState<Sponsor | null>(null);

  // Load and subscribe
  const refreshData = () => {
    setSponsors(sponsorshipService.getAllSponsors());
    setPackages(sponsorshipService.getPackages());
    setRequests(sponsorshipService.getRequests());
    setPayments(sponsorshipService.getPayments());
    setRevenue(sponsorshipService.getRevenueSummary());
  };

  useEffect(() => {
    refreshData();
    const unsub = sponsorshipService.subscribe(refreshData);
    return () => unsub();
  }, []);

  // Form State for Add / Edit Sponsor
  const [formData, setFormData] = useState({
    businessName: '',
    name: '',
    businessCategory: 'Cricket Gear & Apparel',
    contactNumber: '',
    whatsappNumber: '',
    email: '',
    websiteUrl: '',
    facebookUrl: '',
    instagramUrl: '',
    locationMapUrl: '',
    shortDescription: '',
    packageId: 'pkg-gold',
    sponsorshipAmount: 250000,
    status: 'Active' as SponsorStatus,
    paymentStatus: 'Payment Verified' as SponsorPaymentStatus,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&auto=format&fit=crop&q=80',
    placements: ['tournament_banner', 'live_match', 'scorecard'] as SponsorPlacement[],
    priority: 2,
    rotationMode: 'rotating' as 'fixed' | 'rotating',
    rotationDurationSeconds: 6,
    adminNotes: '',
    matchId: '',
  });

  // Open Create Sponsor Modal
  const handleOpenAddModal = () => {
    setEditingSponsor(null);
    setFormData({
      businessName: '',
      name: '',
      businessCategory: 'Cricket Gear & Apparel',
      contactNumber: '',
      whatsappNumber: '',
      email: '',
      websiteUrl: '',
      facebookUrl: '',
      instagramUrl: '',
      locationMapUrl: '',
      shortDescription: '',
      packageId: 'pkg-gold',
      sponsorshipAmount: 250000,
      status: 'Active',
      paymentStatus: 'Payment Verified',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&auto=format&fit=crop&q=80',
      placements: ['tournament_banner', 'live_match', 'scorecard'],
      priority: 2,
      rotationMode: 'rotating',
      rotationDurationSeconds: 6,
      adminNotes: '',
      matchId: '',
    });
    setIsAddEditModalOpen(true);
  };

  // Open Edit Sponsor Modal
  const handleOpenEditModal = (sponsor: Sponsor) => {
    setEditingSponsor(sponsor);
    setFormData({
      businessName: sponsor.businessName,
      name: sponsor.name,
      businessCategory: sponsor.businessCategory,
      contactNumber: sponsor.contactNumber,
      whatsappNumber: sponsor.whatsappNumber,
      email: sponsor.email || '',
      websiteUrl: sponsor.websiteUrl || '',
      facebookUrl: sponsor.socialLinks?.facebook || '',
      instagramUrl: sponsor.socialLinks?.instagram || '',
      locationMapUrl: sponsor.socialLinks?.locationMapUrl || '',
      shortDescription: sponsor.shortDescription,
      packageId: sponsor.packageId,
      sponsorshipAmount: sponsor.sponsorshipAmount,
      status: sponsor.status,
      paymentStatus: sponsor.paymentStatus,
      startDate: sponsor.startDate,
      endDate: sponsor.endDate,
      logoUrl: sponsor.logoUrl,
      bannerUrl: sponsor.bannerUrl,
      placements: sponsor.placements || [],
      priority: sponsor.priority || 3,
      rotationMode: sponsor.rotationMode || 'rotating',
      rotationDurationSeconds: sponsor.rotationDurationSeconds || 6,
      adminNotes: sponsor.adminNotes || '',
      matchId: sponsor.matchId || '',
    });
    setIsAddEditModalOpen(true);
  };

  // Image Upload handler with client-side canvas compression
  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    key: 'logoUrl' | 'bannerUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = key === 'logoUrl' ? 300 : 900;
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
        setFormData((prev) => ({ ...prev, [key]: dataUrl }));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Save Sponsor (Create or Update)
  const handleSaveSponsor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.businessName.trim()) {
      alert('Please enter a business name');
      return;
    }

    const selectedPkg = packages.find((p) => p.id === formData.packageId);

    const sponsorPayload = {
      tournamentId,
      tournamentName,
      matchId: formData.matchId || undefined,
      name: formData.name || formData.businessName,
      businessName: formData.businessName,
      businessCategory: formData.businessCategory,
      contactNumber: formData.contactNumber,
      whatsappNumber: formData.whatsappNumber || formData.contactNumber,
      email: formData.email || undefined,
      websiteUrl: formData.websiteUrl || undefined,
      socialLinks: {
        facebook: formData.facebookUrl || undefined,
        instagram: formData.instagramUrl || undefined,
        locationMapUrl: formData.locationMapUrl || undefined,
      },
      shortDescription: formData.shortDescription || `${formData.businessName} - Official Tournament Partner`,
      packageId: formData.packageId,
      packageName: selectedPkg?.name || 'Sponsor',
      packageTier: selectedPkg?.tier || 'CUSTOM_SPONSOR',
      sponsorshipAmount: Number(formData.sponsorshipAmount),
      status: formData.status,
      paymentStatus: formData.paymentStatus,
      startDate: formData.startDate,
      endDate: formData.endDate,
      logoUrl: formData.logoUrl,
      bannerUrl: formData.bannerUrl,
      placements: formData.placements,
      priority: Number(formData.priority) || 3,
      rotationMode: formData.rotationMode,
      rotationDurationSeconds: Number(formData.rotationDurationSeconds) || 6,
      adminNotes: formData.adminNotes,
    };

    if (editingSponsor) {
      sponsorshipService.updateSponsor(editingSponsor.id, sponsorPayload);
    } else {
      sponsorshipService.addSponsor(sponsorPayload);
    }

    setIsAddEditModalOpen(false);
  };

  // Toggle placement selection in modal
  const togglePlacement = (placement: SponsorPlacement) => {
    setFormData((prev) => {
      const exists = prev.placements.includes(placement);
      return {
        ...prev,
        placements: exists
          ? prev.placements.filter((p) => p !== placement)
          : [...prev.placements, placement],
      };
    });
  };

  // Delete sponsor
  const handleDeleteSponsor = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove ${name}?`)) {
      sponsorshipService.deleteSponsor(id);
    }
  };

  // Manual payment state
  const [paymentForm, setPaymentForm] = useState({
    amount: 100000,
    paymentMethod: 'JazzCash' as SponsorshipPaymentMethod,
    transactionNumber: '',
    verificationStatus: 'Payment Verified' as SponsorPaymentStatus,
    adminNotes: '',
  });

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSponsorForPayment) return;

    sponsorshipService.recordPayment({
      sponsorId: selectedSponsorForPayment.id,
      sponsorName: selectedSponsorForPayment.name,
      businessName: selectedSponsorForPayment.businessName,
      tournamentId,
      tournamentName,
      amount: Number(paymentForm.amount),
      paymentMethod: paymentForm.paymentMethod,
      transactionNumber: paymentForm.transactionNumber || `MANUAL-${Date.now().toString().slice(-6)}`,
      paymentDate: new Date().toISOString().split('T')[0],
      verificationStatus: paymentForm.verificationStatus,
      adminNotes: paymentForm.adminNotes,
      verifiedBy: 'CricSphere Head Coach',
      verifiedAt: new Date().toISOString(),
    });

    setIsRecordPaymentModalOpen(false);
  };

  // Filter sponsors list
  const filteredSponsors = sponsors.filter((s) => {
    const matchesSearch =
      s.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.businessCategory.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
    const matchesPkg = packageFilter === 'ALL' || s.packageTier === packageFilter;

    return matchesSearch && matchesStatus && matchesPkg;
  });

  return (
    <div className="space-y-6 text-white">
      {/* Top Header Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border border-slate-800 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-400 text-slate-950 flex items-center gap-1.5 shadow-md">
              <Sparkles className="w-3.5 h-3.5" />
              Tournament Advertising & Sponsorship Hub
            </span>
            <span className="text-xs text-slate-400">• Commercial Engine</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Sponsorship & Brand Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Empower local brands, manage advertising tiers, record payments, and track live tournament impressions across matches.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            + Add Sponsor
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700"
            >
              Back to Tournament
            </button>
          )}
        </div>
      </div>

      {/* REVENUE & METRICS HIGHLIGHTS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Total Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <h3 className="text-xl font-black text-white font-mono">
            PKR {(revenue.totalRevenue / 1000).toFixed(0)}k
          </h3>
          <p className="text-[11px] text-emerald-400 font-medium">
            PKR {(revenue.verifiedRevenue / 1000).toFixed(0)}k Verified
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Active Sponsors</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <h3 className="text-xl font-black text-white font-mono">
            {revenue.activeSponsorshipsCount}
          </h3>
          <p className="text-[11px] text-slate-400">
            {revenue.totalSponsorsCount} registered total
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Requests Pending</span>
            <Inbox className="w-4 h-4 text-amber-400" />
          </div>
          <h3 className="text-xl font-black text-amber-400 font-mono">
            {revenue.pendingRequestsCount}
          </h3>
          <p className="text-[11px] text-slate-400">Awaiting organizer review</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Total Impressions</span>
            <Eye className="w-4 h-4 text-sky-400" />
          </div>
          <h3 className="text-xl font-black text-white font-mono">
            {revenue.totalImpressions.toLocaleString()}
          </h3>
          <p className="text-[11px] text-slate-400">
            {revenue.totalClicks.toLocaleString()} total clicks
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Average CTR</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <h3 className="text-xl font-black text-amber-400 font-mono">
            {revenue.averageCTR}%
          </h3>
          <p className="text-[11px] text-slate-400">Click-through performance</p>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'directory', label: 'All Sponsors', icon: Building2, count: sponsors.length },
          { id: 'requests', label: 'Sponsorship Requests', icon: Inbox, count: requests.filter((r) => r.status === 'Pending').length },
          { id: 'payments', label: 'Payments & Verification', icon: CreditCard, count: payments.length },
          { id: 'packages', label: 'Package Tiers', icon: Layers },
          { id: 'revenue', label: 'Revenue & Financials', icon: BarChart3 },
          { id: 'preview', label: 'Ad Placements & Preview', icon: Eye },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    isActive ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ALL SPONSORS DIRECTORY */}
      {activeTab === 'directory' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sponsors by brand, contact person, or category..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-white placeholder-slate-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Expired">Expired</option>
                <option value="Approved">Approved</option>
              </select>

              <select
                value={packageFilter}
                onChange={(e) => setPackageFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="ALL">All Packages</option>
                <option value="TITLE_SPONSOR">Title Sponsor</option>
                <option value="GOLD_SPONSOR">Gold Sponsor</option>
                <option value="SILVER_SPONSOR">Silver Sponsor</option>
                <option value="MATCH_SPONSOR">Match Sponsor</option>
                <option value="CUSTOM_SPONSOR">Custom</option>
              </select>
            </div>
          </div>

          {/* Sponsors Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSponsors.map((s) => (
              <div
                key={s.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition shadow-lg space-y-4 text-white relative overflow-hidden"
              >
                {/* Header info */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 overflow-hidden flex-shrink-0 p-1">
                      <img
                        src={s.logoUrl}
                        alt={s.businessName}
                        className="w-full h-full object-cover rounded-xl"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-base text-white">{s.businessName}</h4>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            s.status === 'Active'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : s.status === 'Expired'
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>
                      <p className="text-xs text-emerald-400 font-medium">{s.businessCategory}</p>
                      <p className="text-xs text-slate-400 mt-0.5">Contact: {s.name}</p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-400/10 text-amber-400 border border-amber-400/20 flex-shrink-0">
                    {s.packageName}
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-300 line-clamp-2 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/80">
                  {s.shortDescription}
                </p>

                {/* Placements & Stats */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-800/60">
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase font-bold block">
                      Assigned Placements
                    </span>
                    <span className="font-semibold text-slate-300">
                      {s.placements?.length || 0} locations active
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 text-[10px] uppercase font-bold block">
                      Sponsorship Fee
                    </span>
                    <span className="font-mono font-black text-emerald-400">
                      PKR {s.sponsorshipAmount.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Impression / Click Bar */}
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">
                    <Eye className="w-3.5 h-3.5 inline text-sky-400 mr-1" />
                    {s.impressions.toLocaleString()} views
                  </span>
                  <span className="text-slate-400">
                    Clicks: <strong className="text-emerald-400">{s.clicks}</strong>
                  </span>
                  <span className="text-slate-400">
                    CTR:{' '}
                    <strong className="text-amber-400">
                      {s.impressions > 0 ? ((s.clicks / s.impressions) * 100).toFixed(1) : 0}%
                    </strong>
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => setPreviewingSponsor(s)}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition border border-slate-700"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Profile
                  </button>

                  <button
                    onClick={() => handleOpenEditModal(s)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
                    title="Edit Sponsor"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      setSelectedSponsorForPayment(s);
                      setPaymentForm({
                        amount: s.sponsorshipAmount,
                        paymentMethod: 'JazzCash',
                        transactionNumber: '',
                        verificationStatus: 'Payment Verified',
                        adminNotes: `Payment for ${s.packageName}`,
                      });
                      setIsRecordPaymentModalOpen(true);
                    }}
                    className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition"
                    title="Record / Verify Payment"
                  >
                    <CreditCard className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDeleteSponsor(s.id, s.businessName)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition"
                    title="Remove Sponsor"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredSponsors.length === 0 && (
            <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
              <Building2 className="w-12 h-12 text-slate-600 mx-auto" />
              <h4 className="text-base font-bold text-white">No sponsors found matching filters</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Add a new sponsor manually or adjust your filter query.
              </p>
              <button
                onClick={handleOpenAddModal}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 mt-2"
              >
                <Plus className="w-4 h-4" />
                Add New Sponsor
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SPONSORSHIP REQUESTS (Inquiries & Self-serve applications) */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Incoming Sponsorship Applications</h3>
            <span className="text-xs text-slate-400">{requests.length} applications logged</span>
          </div>

          <div className="space-y-3">
            {requests.map((req) => (
              <div
                key={req.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 flex-shrink-0 p-0.5">
                      <img
                        src={req.logoUrl}
                        alt={req.businessName}
                        className="w-full h-full object-cover rounded-lg"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-base text-white">{req.businessName}</h4>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            req.status === 'Approved'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : req.status === 'Rejected'
                              ? 'bg-rose-500/20 text-rose-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        {req.businessCategory} • Contact: {req.contactPerson} ({req.phone})
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">
                      Proposed Sponsorship
                    </span>
                    <span className="font-mono font-bold text-emerald-400 text-sm">
                      PKR {req.sponsorshipAmount.toLocaleString()}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  {req.adText}
                </p>

                {req.notes && (
                  <p className="text-xs text-amber-300/90 italic">Notes: {req.notes}</p>
                )}

                {/* Actions */}
                {req.status === 'Pending' && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    <button
                      onClick={() =>
                        sponsorshipService.updateRequestStatus(
                          req.id,
                          'Approved',
                          'Approved by Tournament Organizer'
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition"
                    >
                      <Check className="w-4 h-4" />
                      Approve & Activate Sponsor
                    </button>
                    <button
                      onClick={() =>
                        sponsorshipService.updateRequestStatus(req.id, 'Rejected', 'Declined')
                      }
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-900/40 text-rose-400 font-semibold text-xs border border-slate-700 transition"
                    >
                      <X className="w-4 h-4 inline mr-1" />
                      Decline
                    </button>
                    <a
                      href={`https://wa.me/${req.whatsapp?.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 ml-auto flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                      WhatsApp Applicant
                    </a>
                  </div>
                )}
              </div>
            ))}

            {requests.length === 0 && (
              <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-xs">
                No sponsorship applications currently pending.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENTS & VERIFICATION */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Sponsorship Payments & Receipts</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Manual bank wires, JazzCash, EasyPaisa, and cash transaction verification
              </p>
            </div>
            <button
              onClick={() => {
                if (sponsors.length > 0) {
                  setSelectedSponsorForPayment(sponsors[0]);
                  setPaymentForm({
                    amount: sponsors[0].sponsorshipAmount,
                    paymentMethod: 'JazzCash',
                    transactionNumber: '',
                    verificationStatus: 'Payment Verified',
                    adminNotes: 'Manual payment recorded',
                  });
                  setIsRecordPaymentModalOpen(true);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Record Payment
            </button>
          </div>

          <div className="space-y-3">
            {payments.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        p.verificationStatus === 'Payment Verified'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {p.verificationStatus}
                    </span>
                    <span className="text-slate-400 font-mono">
                      {p.paymentMethod} • Ref #{p.transactionNumber}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{p.businessName}</h4>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    Date: {p.paymentDate} {p.verifiedBy && `• Verified by ${p.verifiedBy}`}
                  </p>
                  {p.adminNotes && (
                    <p className="text-slate-300 text-[11px] mt-1 bg-slate-950/40 px-2 py-1 rounded inline-block">
                      {p.adminNotes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Amount</span>
                    <span className="text-base font-black text-emerald-400 font-mono">
                      PKR {p.amount.toLocaleString()}
                    </span>
                  </div>

                  {p.verificationStatus !== 'Payment Verified' && (
                    <button
                      onClick={() =>
                        sponsorshipService.verifyPayment(
                          p.id,
                          'Payment Verified',
                          'Verified by Admin',
                          'CricSphere Head Coach'
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Verify
                    </button>
                  )}
                </div>
              </div>
            ))}

            {payments.length === 0 && (
              <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-xs">
                No payments recorded yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PACKAGES */}
      {activeTab === 'packages' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Configured Sponsorship Packages</h3>
            <span className="text-xs text-slate-400">5 standard tiers</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Tier #{pkg.priority} • {pkg.tier}
                  </span>
                  <span className="text-base font-black text-white font-mono">
                    PKR {pkg.price.toLocaleString()}
                  </span>
                </div>

                <h4 className="text-lg font-black text-white">{pkg.name}</h4>
                <p className="text-xs text-slate-300">{pkg.description}</p>

                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Allowed Ad Positions:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {pkg.allowedPlacements.map((plc) => (
                      <span
                        key={plc}
                        className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono"
                      >
                        {plc.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: REVENUE & FINANCIALS */}
      {activeTab === 'revenue' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Revenue by Tournament */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                Revenue by Tournament
              </h4>
              <div className="space-y-2">
                {revenue.revenueByTournament.map((t) => (
                  <div
                    key={t.tournamentId}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-white truncate max-w-[200px]">
                      {t.tournamentName}
                    </span>
                    <span className="font-mono font-bold text-emerald-400">
                      PKR {t.amount.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Revenue by Package */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                Revenue by Package Tier
              </h4>
              <div className="space-y-2">
                {revenue.revenueByPackage.map((p) => (
                  <div
                    key={p.packageTier}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white block">{p.packageName}</span>
                      <span className="text-[10px] text-slate-400">{p.count} sponsors</span>
                    </div>
                    <span className="font-mono font-bold text-emerald-400">
                      PKR {p.amount.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: AD PLACEMENTS LIVE PREVIEW */}
      {activeTab === 'preview' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
            <h3 className="text-sm font-bold text-white">Live Visual Ad Placements</h3>
            <p className="text-xs text-slate-400">
              Interactive preview of how sponsor branding appears across tournament pages, live scorecards, commentary, and award ceremonies.
            </p>
          </div>

          <div className="space-y-6">
            {/* Header Badge */}
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                1. Tournament Top Header Badge (Title Sponsor)
              </span>
              <div className="p-4 rounded-xl bg-slate-950 flex items-center justify-center">
                <SponsorAdSlot
                  placement="tournament_header"
                  variant="header_badge"
                  tournamentId={tournamentId}
                />
              </div>
            </div>

            {/* Full Banner */}
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                2. Main Tournament Hero Banner (Full-Width Responsive)
              </span>
              <SponsorAdSlot
                placement="tournament_banner"
                variant="banner"
                tournamentId={tournamentId}
              />
            </div>

            {/* Compact Strip */}
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                3. Live Score & Commentary Strip Ad
              </span>
              <SponsorAdSlot
                placement="live_score"
                variant="compact_strip"
                tournamentId={tournamentId}
              />
            </div>

            {/* Player of the Match */}
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                4. Player of the Match Presentation Badge
              </span>
              <SponsorAdSlot
                placement="player_of_match"
                variant="player_of_match"
                playerOfMatchName="Babar Azam (84* off 48)"
                tournamentId={tournamentId}
              />
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT SPONSOR MODAL */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
          <div
            className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-3xl overflow-hidden text-white shadow-2xl relative my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-black text-white">
                  {editingSponsor ? 'Edit Sponsor & Advertising' : 'Add Tournament Sponsor'}
                </h3>
              </div>
              <button
                onClick={() => setIsAddEditModalOpen(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSponsor} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Business Name *</label>
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    placeholder="e.g. Jazz Pakistan Telecom"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Contact Person *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Kashif Mehmood"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Business Category *</label>
                  <input
                    type="text"
                    value={formData.businessCategory}
                    onChange={(e) => setFormData({ ...formData, businessCategory: e.target.value })}
                    placeholder="e.g. Telecommunications & 4G"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Sponsor Package *</label>
                  <select
                    value={formData.packageId}
                    onChange={(e) => {
                      const pkg = packages.find((p) => p.id === e.target.value);
                      setFormData({
                        ...formData,
                        packageId: e.target.value,
                        sponsorshipAmount: pkg?.price || formData.sponsorshipAmount,
                        placements: pkg?.allowedPlacements || formData.placements,
                        priority: pkg?.priority || formData.priority,
                      });
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold"
                  >
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} (PKR {pkg.price.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Phone Number *</label>
                  <input
                    type="text"
                    value={formData.contactNumber}
                    onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                    placeholder="+92 300 0000000"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={formData.whatsappNumber}
                    onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                    placeholder="+92 300 0000000"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Status *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Expired">Expired</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Payment Status *</label>
                  <select
                    value={formData.paymentStatus}
                    onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                  >
                    <option value="Payment Verified">Payment Verified</option>
                    <option value="Payment Submitted">Payment Submitted</option>
                    <option value="Payment Pending">Payment Pending</option>
                    <option value="Payment Failed">Payment Failed</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Start Date *</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">End Date *</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Sponsorship Amount (PKR) *</label>
                  <input
                    type="number"
                    value={formData.sponsorshipAmount}
                    onChange={(e) => setFormData({ ...formData, sponsorshipAmount: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Display Priority (1 = Top)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Short Description / Ad Message</label>
                <textarea
                  value={formData.shortDescription}
                  onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                  placeholder="Tagline or key message"
                  rows={2}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              {/* Logo & Banner uploaders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-300">Sponsor Logo</span>
                    <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-800 border border-slate-700">
                      <img src={formData.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                    </div>
                  </div>
                  <label className="block p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-center cursor-pointer transition">
                    <Upload className="w-4 h-4 mx-auto text-emerald-400 mb-1" />
                    <span className="text-[11px] text-slate-300">Upload Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'logoUrl')}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-300">Horizontal Banner</span>
                    <div className="w-14 h-7 rounded-md overflow-hidden bg-slate-800 border border-slate-700">
                      <img src={formData.bannerUrl} alt="Banner" className="w-full h-full object-cover" />
                    </div>
                  </div>
                  <label className="block p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-center cursor-pointer transition">
                    <Upload className="w-4 h-4 mx-auto text-emerald-400 mb-1" />
                    <span className="text-[11px] text-slate-300">Upload Banner</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'bannerUrl')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Placements checkboxes */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <span className="font-bold text-slate-300 block">
                  Select Advertising Positions ({formData.placements.length} selected):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {ALL_PLACEMENTS.map((plc) => {
                    const isChecked = formData.placements.includes(plc.id);
                    return (
                      <label
                        key={plc.id}
                        className={`flex items-start gap-2 p-2 rounded-xl border cursor-pointer transition ${
                          isChecked
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                            : 'bg-slate-950/40 border-slate-800 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => togglePlacement(plc.id)}
                          className="mt-0.5 rounded text-emerald-500 focus:ring-emerald-500"
                        />
                        <div>
                          <span className="font-bold text-[11px] block">{plc.label}</span>
                          <span className="text-[10px] text-slate-500">{plc.desc}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20"
                >
                  {editingSponsor ? 'Update Sponsor' : 'Add Sponsor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {isRecordPaymentModalOpen && selectedSponsorForPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-white">Record Sponsorship Payment</h3>
              <button
                onClick={() => setIsRecordPaymentModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Sponsor</span>
                <p className="font-bold text-sm text-white">
                  {selectedSponsorForPayment.businessName}
                </p>
                <p className="text-emerald-400 font-medium">
                  {selectedSponsorForPayment.packageName} • Fee: PKR{' '}
                  {selectedSponsorForPayment.sponsorshipAmount.toLocaleString()}
                </p>
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Amount (PKR) *</label>
                <input
                  type="number"
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Payment Method *</label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      paymentMethod: e.target.value as SponsorshipPaymentMethod,
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                >
                  <option value="JazzCash">JazzCash Mobile Account</option>
                  <option value="EasyPaisa">EasyPaisa</option>
                  <option value="Bank Transfer">Bank Wire / Online Transfer</option>
                  <option value="Cash">Cash Receipt</option>
                  <option value="Credit/Debit Card">Credit/Debit Card</option>
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">
                  Transaction Reference / Receipt Number *
                </label>
                <input
                  type="text"
                  value={paymentForm.transactionNumber}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, transactionNumber: e.target.value })
                  }
                  placeholder="e.g. JC-992039201 or HBL-WIRE-882"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  required
                />
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Verification Status *</label>
                <select
                  value={paymentForm.verificationStatus}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      verificationStatus: e.target.value as SponsorPaymentStatus,
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                >
                  <option value="Payment Verified">Payment Verified (Activate Sponsor)</option>
                  <option value="Payment Submitted">Payment Submitted (Pending verification)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Admin Notes</label>
                <input
                  type="text"
                  value={paymentForm.adminNotes}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, adminNotes: e.target.value })
                  }
                  placeholder="e.g. Verified in HBL account by Head Coach"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRecordPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SPONSOR PROFILE PREVIEW MODAL */}
      <SponsorProfileModal
        sponsor={previewingSponsor}
        isOpen={Boolean(previewingSponsor)}
        onClose={() => setPreviewingSponsor(null)}
        isAdmin={true}
      />
    </div>
  );
};
