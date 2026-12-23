import {
  CreativePurpose,
  CreativeCategory,
  CreativeTheme,
  CreativeThemeOption,
  CreativeTemplate,
  UserAdCreative,
  UserWalletState,
  AdOfferPromotion,
  AdvertisingCampaign,
  AdvertisingOrder,
} from '../types/advertisingTypes';

// Controlled Theme Catalog (Requirement 1: 7 controlled themes)
export const CREATIVE_THEMES: CreativeThemeOption[] = [
  {
    id: 'MODERN',
    name: 'Modern',
    nameUrdu: 'Modern & Dynamic',
    description: 'High-energy contemporary broadcast styling with cyber cyan glow and sharp glass borders.',
    primaryColor: '#06B6D4',
    secondaryColor: '#0F172A',
    accentColor: '#22D3EE',
    gradientClass: 'from-cyan-950 via-slate-900 to-sky-950',
    borderClass: 'border-cyan-500/60 shadow-cyan-900/40',
    textColor: 'text-cyan-100',
  },
  {
    id: 'PREMIUM',
    name: 'Premium',
    nameUrdu: 'Premium Royal Gold',
    description: 'Sophisticated royal gold metallic sheen, ideal for luxury brands and prestigious offerings.',
    primaryColor: '#D97706',
    secondaryColor: '#1E293B',
    accentColor: '#FBBF24',
    gradientClass: 'from-amber-950 via-slate-900 to-yellow-950',
    borderClass: 'border-amber-500/60 shadow-amber-900/40',
    textColor: 'text-amber-100',
  },
  {
    id: 'BOLD',
    name: 'Bold',
    nameUrdu: 'Bold High-Impact Crimson',
    description: 'High-contrast fiery crimson and amber for flash sales, huge announcements and game-changers.',
    primaryColor: '#DC2626',
    secondaryColor: '#450A0A',
    accentColor: '#F87171',
    gradientClass: 'from-rose-950 via-red-950 to-slate-950',
    borderClass: 'border-rose-500/60 shadow-rose-900/40',
    textColor: 'text-rose-100',
  },
  {
    id: 'ELEGANT',
    name: 'Elegant',
    nameUrdu: 'Elegant Jade & Emerald',
    description: 'Graceful emerald jade with warm amber highlights, celebrating milestones and achievements.',
    primaryColor: '#059669',
    secondaryColor: '#064E3B',
    accentColor: '#34D399',
    gradientClass: 'from-emerald-950 via-teal-950 to-slate-950',
    borderClass: 'border-emerald-500/60 shadow-emerald-900/30',
    textColor: 'text-emerald-100',
  },
  {
    id: 'SPORTS',
    name: 'Sports',
    nameUrdu: 'Sports Champions Blue',
    description: 'Electrifying stadium cobalt and electric blue engineered for match intensity and team pride.',
    primaryColor: '#2563EB',
    secondaryColor: '#0F172A',
    accentColor: '#60A5FA',
    gradientClass: 'from-blue-950 via-indigo-950 to-slate-900',
    borderClass: 'border-blue-500/60 shadow-blue-900/40',
    textColor: 'text-blue-100',
  },
  {
    id: 'TRADITIONAL',
    name: 'Traditional',
    nameUrdu: 'Traditional Festive Filigree',
    description: 'Festive Pakistan Emerald and gold filigree tailored for Eid, national days and cultural greetings.',
    primaryColor: '#004A26',
    secondaryColor: '#002B16',
    accentColor: '#F59E0B',
    gradientClass: 'from-emerald-950 via-emerald-900 to-green-950',
    borderClass: 'border-emerald-500/70 shadow-emerald-900/40',
    textColor: 'text-emerald-100',
  },
  {
    id: 'MINIMAL',
    name: 'Minimal',
    nameUrdu: 'Minimal Clean Slate',
    description: 'Subtle slate monochrome with crisp typography for clean corporate and executive presence.',
    primaryColor: '#475569',
    secondaryColor: '#0F172A',
    accentColor: '#E2E8F0',
    gradientClass: 'from-slate-900 via-slate-800 to-slate-950',
    borderClass: 'border-slate-400/50 shadow-slate-900/50',
    textColor: 'text-white',
  },
  // Backwards-compatibility aliases for legacy templates
  {
    id: 'PAKISTAN_EMERALD',
    name: 'Traditional',
    nameUrdu: 'Traditional Festive Filigree',
    description: 'Alias for TRADITIONAL',
    primaryColor: '#004A26',
    secondaryColor: '#002B16',
    accentColor: '#F59E0B',
    gradientClass: 'from-emerald-950 via-emerald-900 to-green-950',
    borderClass: 'border-emerald-500/60 shadow-emerald-900/30',
    textColor: 'text-emerald-100',
  },
  {
    id: 'CHAMPIONS_GOLD',
    name: 'Premium',
    nameUrdu: 'Premium Royal Gold',
    description: 'Alias for PREMIUM',
    primaryColor: '#B45309',
    secondaryColor: '#1E293B',
    accentColor: '#FCD34D',
    gradientClass: 'from-amber-950 via-slate-900 to-yellow-950',
    borderClass: 'border-amber-500/60 shadow-amber-900/30',
    textColor: 'text-amber-100',
  },
  {
    id: 'ROYAL_SAPPHIRE',
    name: 'Sports',
    nameUrdu: 'Sports Champions Blue',
    description: 'Alias for SPORTS',
    primaryColor: '#1D4ED8',
    secondaryColor: '#0F172A',
    accentColor: '#38BDF8',
    gradientClass: 'from-blue-950 via-indigo-950 to-slate-900',
    borderClass: 'border-blue-500/60 shadow-blue-900/30',
    textColor: 'text-blue-100',
  },
  {
    id: 'CRIMSON_FLAME',
    name: 'Bold',
    nameUrdu: 'Bold High-Impact Crimson',
    description: 'Alias for BOLD',
    primaryColor: '#B91C1C',
    secondaryColor: '#450A0A',
    accentColor: '#F87171',
    gradientClass: 'from-rose-950 via-red-950 to-slate-950',
    borderClass: 'border-rose-500/60 shadow-rose-900/30',
    textColor: 'text-rose-100',
  },
  {
    id: 'NEON_CYBER',
    name: 'Modern',
    nameUrdu: 'Modern & Dynamic',
    description: 'Alias for MODERN',
    primaryColor: '#0D9488',
    secondaryColor: '#022C22',
    accentColor: '#2DD4BF',
    gradientClass: 'from-teal-950 via-slate-950 to-cyan-950',
    borderClass: 'border-cyan-400/60 shadow-cyan-900/40',
    textColor: 'text-cyan-100',
  },
  {
    id: 'ELEGANT_WHITE',
    name: 'Minimal',
    nameUrdu: 'Minimal Clean Slate',
    description: 'Alias for MINIMAL',
    primaryColor: '#334155',
    secondaryColor: '#0F172A',
    accentColor: '#E2E8F0',
    gradientClass: 'from-slate-900 via-slate-800 to-slate-950',
    borderClass: 'border-slate-400/50 shadow-slate-900/50',
    textColor: 'text-white',
  },
];

// Smart Theme Recommendations (Requirement 2)
export function getRecommendedThemes(purpose: CreativePurpose, category?: CreativeCategory): CreativeTheme[] {
  if (category === 'MY_RESTAURANT') {
    return ['MODERN', 'PREMIUM', 'BOLD'];
  }
  if (category === 'ACADEMY_PROMOTION' || category === 'TEAM_SPONSOR' || category === 'PLAYER_SPONSOR') {
    return ['SPORTS', 'BOLD', 'MODERN'];
  }
  if (category === 'BIRTHDAY' || category === 'CONGRATULATIONS' || category === 'CELEBRATION' || category === 'ACHIEVEMENT') {
    return ['ELEGANT', 'TRADITIONAL', 'PREMIUM'];
  }
  if (category === 'SALE' || category === 'LIMITED_OFFER' || category === 'SPECIAL_OFFER') {
    return ['BOLD', 'MODERN', 'PREMIUM'];
  }
  if (category === 'EID' || category === 'FESTIVAL' || category === 'INDEPENDENCE_DAY') {
    return ['TRADITIONAL', 'ELEGANT', 'PREMIUM'];
  }

  // Purpose defaults
  switch (purpose) {
    case 'BUSINESS':
      return ['MODERN', 'PREMIUM', 'BOLD'];
    case 'PERSONAL':
      return ['ELEGANT', 'TRADITIONAL', 'MINIMAL'];
    case 'CRICKET':
      return ['SPORTS', 'BOLD', 'MODERN'];
    case 'SPECIAL_OFFER':
      return ['BOLD', 'MODERN', 'TRADITIONAL'];
    default:
      return ['MODERN', 'PREMIUM'];
  }
}

export const INITIAL_CREATIVE_TEMPLATES: CreativeTemplate[] = [
  // ==================== 1. BUSINESS TEMPLATES ====================
  {
    id: 'tmpl_biz_shop_ticker',
    name: 'Local Shop Highlight Banner',
    nameUrdu: 'Local Shop Highlight Banner',
    purpose: 'BUSINESS',
    category: 'MY_SHOP',
    categoryLabel: 'My Shop',
    categoryLabelUrdu: 'My Shop',
    recommendedUse: 'Best for retail shops, grocery, mobile stores, and local markets wanting live screen exposure.',
    recommendedUseUrdu: 'Best for retail shops, grocery, mobile stores, and local markets wanting live screen exposure.',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'Live Scorebug Lower Strap',
    specs: {
      canvasWidth: 1920,
      canvasHeight: 220,
      aspectRatio: 1,
      safeAreaPadding: 24,
      maxLogoDimensionPx: 180,
      shape: 'square',
    },
    coinPrice: 150,
    pricePKR: 150,
    availableThemes: ['PAKISTAN_EMERALD', 'CHAMPIONS_GOLD', 'ROYAL_SAPPHIRE', 'NEON_CYBER'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Shop Logo or Photo',
      logoLabelUrdu: 'Shop Logo or Photo',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Al-Madina Mobile & Accessories',
      headlinePlaceholderUrdu: 'e.g. Al-Madina Mobile & Accessories',
      headlineMaxLen: 40,
      hasOffer: true,
      offerPlaceholder: 'Special match discount: 15% off on all items!',
      offerPlaceholderUrdu: 'Special match discount: 15% off on all items!',
      offerMaxLen: 65,
      hasContact: true,
      contactPlaceholder: '0300-1234567 • Liberty Market, Lahore',
      hasLocation: true,
      locationPlaceholder: 'Market / City name',
      hasSocial: false,
      socialPlaceholder: '',
    },
    previewBgGradient: 'from-emerald-950 via-slate-900 to-emerald-900',
    badgeText: 'Popular Shop',
    badgeTextUrdu: 'Popular Shop',
    isFeatured: true,
    displayOrder: 1,
    enabled: true,
  },
  {
    id: 'tmpl_biz_restaurant_spotlight',
    name: 'Restaurant & Cafe Card',
    nameUrdu: 'Restaurant & Cafe Card',
    purpose: 'BUSINESS',
    category: 'MY_RESTAURANT',
    categoryLabel: 'My Restaurant',
    categoryLabelUrdu: 'My Restaurant',
    recommendedUse: 'Show delicious food photos, deals, and delivery WhatsApp during live cricket breaks.',
    recommendedUseUrdu: 'Show delicious food photos, deals, and delivery WhatsApp during live cricket breaks.',
    placement: 'OVER_BREAK_SPOTLIGHT',
    placementLabel: 'Over-Break Broadcast Card',
    placementLabelUrdu: 'Over-Break Broadcast Card',
    specs: {
      canvasWidth: 1080,
      canvasHeight: 600,
      aspectRatio: 16 / 9,
      safeAreaPadding: 32,
      maxLogoDimensionPx: 320,
      shape: 'banner',
    },
    coinPrice: 250,
    pricePKR: 250,
    availableThemes: ['CRIMSON_FLAME', 'CHAMPIONS_GOLD', 'PAKISTAN_EMERALD'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Food / Restaurant Banner',
      logoLabelUrdu: 'Food / Restaurant Banner',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Biryani King & BBQ House',
      headlinePlaceholderUrdu: 'e.g. Biryani King & BBQ House',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Match Night Platter Deal with Free Drinks! Order Now',
      offerPlaceholderUrdu: 'Match Night Platter Deal with Free Drinks! Order Now',
      offerMaxLen: 75,
      hasContact: true,
      contactPlaceholder: 'WhatsApp: 0321-9876543 • Free Home Delivery',
      hasLocation: true,
      locationPlaceholder: 'F-7 Markaz, Islamabad',
      hasSocial: true,
      socialPlaceholder: '@biryanikingpk',
    },
    previewBgGradient: 'from-rose-950 via-slate-900 to-amber-950',
    badgeText: 'Hot Deal',
    badgeTextUrdu: 'Hot Deal',
    isFeatured: true,
    displayOrder: 2,
    enabled: true,
  },
  {
    id: 'tmpl_biz_brand_launch',
    name: 'Brand & New Product Launch',
    nameUrdu: 'Brand & New Product Launch',
    purpose: 'BUSINESS',
    category: 'NEW_PRODUCT',
    categoryLabel: 'New Product',
    categoryLabelUrdu: 'New Product',
    recommendedUse: 'High-visibility premium branding for companies launching new collections or products.',
    recommendedUseUrdu: 'High-visibility premium branding for companies launching new collections or products.',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'Live Scorebug Lower Strap',
    specs: {
      canvasWidth: 1920,
      canvasHeight: 220,
      aspectRatio: 1,
      safeAreaPadding: 24,
      maxLogoDimensionPx: 200,
      shape: 'square',
    },
    coinPrice: 300,
    pricePKR: 300,
    availableThemes: ['CHAMPIONS_GOLD', 'ROYAL_SAPPHIRE', 'NEON_CYBER', 'ELEGANT_WHITE'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Brand Logo',
      logoLabelUrdu: 'Brand Logo',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Apex Apparel — Summer Collection 2026',
      headlinePlaceholderUrdu: 'e.g. Apex Apparel — Summer Collection 2026',
      headlineMaxLen: 45,
      hasOffer: true,
      offerPlaceholder: 'Premium quality sportswear engineered for cricket champions.',
      offerPlaceholderUrdu: 'Premium quality sportswear engineered for cricket champions.',
      offerMaxLen: 70,
      hasContact: true,
      contactPlaceholder: 'Visit: www.apexcricket.pk • 0302-5551234',
      hasLocation: true,
      locationPlaceholder: 'Nationwide Delivery',
      hasSocial: true,
      socialPlaceholder: '@apexapparel',
    },
    previewBgGradient: 'from-amber-950 via-indigo-950 to-slate-950',
    badgeText: 'Premium Brand',
    badgeTextUrdu: 'Premium Brand',
    isFeatured: false,
    displayOrder: 3,
    enabled: true,
  },
  {
    id: 'tmpl_biz_whatsapp_flash',
    name: 'WhatsApp Quick Connect Strap',
    nameUrdu: 'WhatsApp Quick Connect Strap',
    purpose: 'BUSINESS',
    category: 'CONTACT_WHATSAPP',
    categoryLabel: 'Contact / WhatsApp',
    categoryLabelUrdu: 'Contact / WhatsApp',
    recommendedUse: 'Direct WhatsApp click and call generator with bold phone number display.',
    recommendedUseUrdu: 'Direct WhatsApp click and call generator with bold phone number display.',
    placement: 'SCOREBOARD_SIDE_BANNER',
    placementLabel: 'Scoreboard Side Pill Banner',
    placementLabelUrdu: 'Scoreboard Side Pill Banner',
    specs: {
      canvasWidth: 500,
      canvasHeight: 180,
      aspectRatio: 1,
      safeAreaPadding: 16,
      maxLogoDimensionPx: 120,
      shape: 'circle',
    },
    coinPrice: 100,
    pricePKR: 100,
    availableThemes: ['PAKISTAN_EMERALD', 'ROYAL_SAPPHIRE', 'NEON_CYBER'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Business Avatar',
      logoLabelUrdu: 'Business Avatar',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Tariq Electric & Solar Works',
      headlinePlaceholderUrdu: 'e.g. Tariq Electric & Solar Works',
      headlineMaxLen: 35,
      hasOffer: true,
      offerPlaceholder: 'Solar Inverters & Batteries installed across the region.',
      offerPlaceholderUrdu: 'Solar Inverters & Batteries installed across the region.',
      offerMaxLen: 55,
      hasContact: true,
      contactPlaceholder: 'WhatsApp: 0300-4445566',
      hasLocation: true,
      locationPlaceholder: 'Faisalabad',
      hasSocial: false,
      socialPlaceholder: '',
    },
    previewBgGradient: 'from-emerald-950 via-teal-950 to-slate-900',
    badgeText: 'Direct Calls',
    badgeTextUrdu: 'Direct Calls',
    isFeatured: false,
    displayOrder: 4,
    enabled: true,
  },

  // ==================== 2. PERSONAL TEMPLATES ====================
  {
    id: 'tmpl_personal_shoutout',
    name: 'Fan Shoutout & Congratulations',
    nameUrdu: 'Fan Shoutout & Congratulations',
    purpose: 'PERSONAL',
    category: 'CONGRATULATIONS',
    categoryLabel: 'Congratulations',
    categoryLabelUrdu: 'Congratulations',
    recommendedUse: 'Congratulate a batsman on a century, a bowler on a 5-fer, or celebrate friends on screen!',
    recommendedUseUrdu: 'Congratulate a batsman on a century, a bowler on a 5-fer, or celebrate friends on screen!',
    placement: 'MILESTONE_CONGRATS',
    placementLabel: 'Milestone Celebration Overlay',
    placementLabelUrdu: 'Milestone Celebration Overlay',
    specs: {
      canvasWidth: 1200,
      canvasHeight: 340,
      aspectRatio: 1,
      safeAreaPadding: 24,
      maxLogoDimensionPx: 220,
      shape: 'circle',
    },
    coinPrice: 0, // FREE ENTRY LEVEL
    pricePKR: 0,
    availableThemes: ['CHAMPIONS_GOLD', 'ROYAL_SAPPHIRE', 'PAKISTAN_EMERALD'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Your Photo or Friend Photo',
      logoLabelUrdu: 'Your Photo or Friend Photo',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Well Played Captain Ahmed! Proud of You',
      headlinePlaceholderUrdu: 'e.g. Well Played Captain Ahmed! Proud of You',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Best wishes from Fahad & the entire Gulberg Cricket Family!',
      offerPlaceholderUrdu: 'Best wishes from Fahad & the entire Gulberg Cricket Family!',
      offerMaxLen: 65,
      hasContact: false,
      contactPlaceholder: '',
      hasLocation: true,
      locationPlaceholder: 'Lahore, Pakistan',
      hasSocial: true,
      socialPlaceholder: '@ahmed_cricket',
    },
    previewBgGradient: 'from-amber-950 via-slate-900 to-yellow-900',
    badgeText: 'FREE TO TRY',
    badgeTextUrdu: 'FREE TO TRY',
    isFeatured: true,
    displayOrder: 5,
    enabled: true,
  },
  {
    id: 'tmpl_personal_birthday',
    name: 'Live Birthday Greeting Card',
    nameUrdu: 'Live Birthday Greeting Card',
    purpose: 'PERSONAL',
    category: 'BIRTHDAY',
    categoryLabel: 'Birthday',
    categoryLabelUrdu: 'Birthday',
    recommendedUse: 'Wish your friend, son, teammate or coach happy birthday right during their live match!',
    recommendedUseUrdu: 'Wish your friend, son, teammate or coach happy birthday right during their live match!',
    placement: 'OVER_BREAK_SPOTLIGHT',
    placementLabel: 'Over-Break Broadcast Spotlight',
    placementLabelUrdu: 'Over-Break Broadcast Spotlight',
    specs: {
      canvasWidth: 1080,
      canvasHeight: 600,
      aspectRatio: 1,
      safeAreaPadding: 32,
      maxLogoDimensionPx: 280,
      shape: 'circle',
    },
    coinPrice: 120,
    pricePKR: 120,
    availableThemes: ['ROYAL_SAPPHIRE', 'CRIMSON_FLAME', 'CHAMPIONS_GOLD', 'NEON_CYBER'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Birthday Person Photo',
      logoLabelUrdu: 'Birthday Person Photo',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Happy 18th Birthday Usman!',
      headlinePlaceholderUrdu: 'e.g. Happy 18th Birthday Usman!',
      headlineMaxLen: 38,
      hasOffer: true,
      offerPlaceholder: 'May you hit a match-winning six today and shine in life!',
      offerPlaceholderUrdu: 'May you hit a match-winning six today and shine in life!',
      offerMaxLen: 70,
      hasContact: false,
      contactPlaceholder: '',
      hasLocation: true,
      locationPlaceholder: 'Karachi, Pakistan',
      hasSocial: false,
      socialPlaceholder: '',
    },
    previewBgGradient: 'from-indigo-950 via-purple-950 to-slate-950',
    badgeText: 'Memorable',
    badgeTextUrdu: 'Memorable',
    isFeatured: false,
    displayOrder: 6,
    enabled: true,
  },
  {
    id: 'tmpl_personal_team_support',
    name: 'Passionate Team Fan Roar',
    nameUrdu: 'Passionate Team Fan Roar',
    purpose: 'PERSONAL',
    category: 'SUPPORT_MY_TEAM',
    categoryLabel: 'Support My Team',
    categoryLabelUrdu: 'Support My Team',
    recommendedUse: 'Rally behind your club or village team with custom fan slogans and high-spirit badges.',
    recommendedUseUrdu: 'Rally behind your club or village team with custom fan slogans and high-spirit badges.',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'Live Scorebug Lower Strap',
    specs: {
      canvasWidth: 1920,
      canvasHeight: 220,
      aspectRatio: 1,
      safeAreaPadding: 24,
      maxLogoDimensionPx: 180,
      shape: 'circle',
    },
    coinPrice: 80,
    pricePKR: 80,
    availableThemes: ['PAKISTAN_EMERALD', 'CRIMSON_FLAME', 'CHAMPIONS_GOLD'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Club Crest or Fan Photo',
      logoLabelUrdu: 'Club Crest or Fan Photo',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Chakwal Tigers Roar! Trophy is Ours',
      headlinePlaceholderUrdu: 'e.g. Chakwal Tigers Roar! Trophy is Ours',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Every boundary brings us closer to glory. Play hard boys!',
      offerPlaceholderUrdu: 'Every boundary brings us closer to glory. Play hard boys!',
      offerMaxLen: 65,
      hasContact: false,
      contactPlaceholder: '',
      hasLocation: true,
      locationPlaceholder: 'Chakwal, Punjab',
      hasSocial: true,
      socialPlaceholder: '@chakwal_tigers',
    },
    previewBgGradient: 'from-emerald-950 via-slate-900 to-green-950',
    badgeText: 'Fan Spirit',
    badgeTextUrdu: 'Fan Spirit',
    isFeatured: false,
    displayOrder: 7,
    enabled: true,
  },

  // ==================== 3. CRICKET TEMPLATES ====================
  {
    id: 'tmpl_cricket_match_sponsor',
    name: 'Official Match Presenter Strap',
    nameUrdu: 'Official Match Presenter Strap',
    purpose: 'CRICKET',
    category: 'MATCH_SPONSOR',
    categoryLabel: 'Match Sponsor',
    categoryLabelUrdu: 'Match Sponsor',
    recommendedUse: 'High-prestige title placement as the primary presenter of this live clash.',
    recommendedUseUrdu: 'High-prestige title placement as the primary presenter of this live clash.',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'Live Scorebug Lower Strap',
    specs: {
      canvasWidth: 1920,
      canvasHeight: 220,
      aspectRatio: 16 / 9,
      safeAreaPadding: 24,
      maxLogoDimensionPx: 220,
      shape: 'banner',
    },
    coinPrice: 350,
    pricePKR: 350,
    availableThemes: ['CHAMPIONS_GOLD', 'PAKISTAN_EMERALD', 'ROYAL_SAPPHIRE'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Sponsor Company Logo',
      logoLabelUrdu: 'Sponsor Company Logo',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Mughal Steel — Strength Behind the Match',
      headlinePlaceholderUrdu: 'e.g. Mughal Steel — Strength Behind the Match',
      headlineMaxLen: 45,
      hasOffer: true,
      offerPlaceholder: 'Official Match Partner • Supporting Grassroots Cricket',
      offerPlaceholderUrdu: 'Official Match Partner • Supporting Grassroots Cricket',
      offerMaxLen: 70,
      hasContact: true,
      contactPlaceholder: 'Toll Free: 0800-STEEL • www.mughalsteel.com',
      hasLocation: true,
      locationPlaceholder: 'Head Office Lahore',
      hasSocial: true,
      socialPlaceholder: '@mughalsteelpk',
    },
    previewBgGradient: 'from-slate-950 via-amber-950 to-slate-900',
    badgeText: 'Match Presenter',
    badgeTextUrdu: 'Match Presenter',
    isFeatured: true,
    displayOrder: 8,
    enabled: true,
  },
  {
    id: 'tmpl_cricket_player_patron',
    name: 'Player & Man of the Match Patron',
    nameUrdu: 'Player & Man of the Match Patron',
    purpose: 'CRICKET',
    category: 'PLAYER_SPONSOR',
    categoryLabel: 'Player Sponsor',
    categoryLabelUrdu: 'Player Sponsor',
    recommendedUse: 'Sponsor top performances, highest sixes, or the Man of the Match award.',
    recommendedUseUrdu: 'Sponsor top performances, highest sixes, or the Man of the Match award.',
    placement: 'OVER_BREAK_SPOTLIGHT',
    placementLabel: 'Over-Break Broadcast Spotlight',
    placementLabelUrdu: 'Over-Break Broadcast Spotlight',
    specs: {
      canvasWidth: 1080,
      canvasHeight: 600,
      aspectRatio: 1,
      safeAreaPadding: 32,
      maxLogoDimensionPx: 260,
      shape: 'square',
    },
    coinPrice: 200,
    pricePKR: 200,
    availableThemes: ['PAKISTAN_EMERALD', 'CHAMPIONS_GOLD', 'ROYAL_SAPPHIRE'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Patron Logo or Photo',
      logoLabelUrdu: 'Patron Logo or Photo',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Malik Sports — Power Behind the Players',
      headlinePlaceholderUrdu: 'e.g. Malik Sports — Power Behind the Players',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Man of the Match Prize: Cash Award + English Willow Bat',
      offerPlaceholderUrdu: 'Man of the Match Prize: Cash Award + English Willow Bat',
      offerMaxLen: 70,
      hasContact: true,
      contactPlaceholder: '0333-1122334 • Daska Road, Sialkot',
      hasLocation: true,
      locationPlaceholder: 'Sialkot Sports Hub',
      hasSocial: true,
      socialPlaceholder: '@maliksportspk',
    },
    previewBgGradient: 'from-emerald-950 via-slate-900 to-amber-950',
    badgeText: 'Player Patron',
    badgeTextUrdu: 'Player Patron',
    isFeatured: false,
    displayOrder: 9,
    enabled: true,
  },
  {
    id: 'tmpl_cricket_academy_enroll',
    name: 'Cricket Academy Admissions Banner',
    nameUrdu: 'Cricket Academy Admissions Banner',
    purpose: 'CRICKET',
    category: 'ACADEMY_PROMOTION',
    categoryLabel: 'Academy Promotion',
    categoryLabelUrdu: 'Academy Promotion',
    recommendedUse: 'Invite young aspiring cricketers to join your academy, trials, or summer camp.',
    recommendedUseUrdu: 'Invite young aspiring cricketers to join your academy, trials, or summer camp.',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'Live Scorebug Lower Strap',
    specs: {
      canvasWidth: 1920,
      canvasHeight: 220,
      aspectRatio: 1,
      safeAreaPadding: 24,
      maxLogoDimensionPx: 180,
      shape: 'square',
    },
    coinPrice: 180,
    pricePKR: 180,
    availableThemes: ['PAKISTAN_EMERALD', 'ROYAL_SAPPHIRE', 'NEON_CYBER'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Academy Logo',
      logoLabelUrdu: 'Academy Logo',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. National Cricket Academy — Summer Camp 2026',
      headlinePlaceholderUrdu: 'e.g. National Cricket Academy — Summer Camp 2026',
      headlineMaxLen: 45,
      hasOffer: true,
      offerPlaceholder: 'Certified level-2 coaches, turf wickets & high-speed camera nets.',
      offerPlaceholderUrdu: 'Certified level-2 coaches, turf wickets & high-speed camera nets.',
      offerMaxLen: 72,
      hasContact: true,
      contactPlaceholder: 'Admissions: 0315-9988776 • Model Town Ground',
      hasLocation: true,
      locationPlaceholder: 'Lahore',
      hasSocial: true,
      socialPlaceholder: '@ncalahore',
    },
    previewBgGradient: 'from-cyan-950 via-slate-900 to-emerald-950',
    badgeText: 'Coaching',
    badgeTextUrdu: 'Coaching',
    isFeatured: false,
    displayOrder: 10,
    enabled: true,
  },

  // ==================== 4. SPECIAL OFFER TEMPLATES ====================
  {
    id: 'tmpl_special_grand_opening',
    name: 'Grand Opening & Inauguration',
    nameUrdu: 'Grand Opening & Inauguration',
    purpose: 'SPECIAL_OFFER',
    category: 'GRAND_OPENING',
    categoryLabel: 'Grand Opening',
    categoryLabelUrdu: 'Grand Opening',
    recommendedUse: 'Celebrate a new showroom, branch, clinic or restaurant launch with live fan excitement.',
    recommendedUseUrdu: 'Celebrate a new showroom, branch, clinic or restaurant launch with live fan excitement.',
    placement: 'OVER_BREAK_SPOTLIGHT',
    placementLabel: 'Over-Break Broadcast Spotlight',
    placementLabelUrdu: 'Over-Break Broadcast Spotlight',
    specs: {
      canvasWidth: 1080,
      canvasHeight: 600,
      aspectRatio: 16 / 9,
      safeAreaPadding: 32,
      maxLogoDimensionPx: 300,
      shape: 'banner',
    },
    coinPrice: 200,
    pricePKR: 200,
    availableThemes: ['CHAMPIONS_GOLD', 'CRIMSON_FLAME', 'PAKISTAN_EMERALD'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Outlet Photo or Banner',
      logoLabelUrdu: 'Outlet Photo or Banner',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Grand Opening — Royal Banquet & Sweets',
      headlinePlaceholderUrdu: 'e.g. Grand Opening — Royal Banquet & Sweets',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Inauguration Special: 20% flat discount on all bookings this week!',
      offerPlaceholderUrdu: 'Inauguration Special: 20% flat discount on all bookings this week!',
      offerMaxLen: 72,
      hasContact: true,
      contactPlaceholder: 'Main Boulevard, DHA Phase 5 • 0322-8877665',
      hasLocation: true,
      locationPlaceholder: 'Lahore',
      hasSocial: true,
      socialPlaceholder: '@royalbanquetpk',
    },
    previewBgGradient: 'from-amber-950 via-rose-950 to-slate-950',
    badgeText: 'Celebration',
    badgeTextUrdu: 'Celebration',
    isFeatured: true,
    displayOrder: 11,
    enabled: true,
  },
  {
    id: 'tmpl_special_eid_festival',
    name: 'Eid & Festival Special Greetings',
    nameUrdu: 'Eid & Festival Special Greetings',
    purpose: 'SPECIAL_OFFER',
    category: 'EID',
    categoryLabel: 'Festival Greetings',
    categoryLabelUrdu: 'Festival Greetings',
    recommendedUse: 'Traditional warm wishes to viewers from your family or business during festive cricket matches.',
    recommendedUseUrdu: 'Traditional warm wishes to viewers from your family or business during festive cricket matches.',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'Live Scorebug Lower Strap',
    specs: {
      canvasWidth: 1920,
      canvasHeight: 220,
      aspectRatio: 1,
      safeAreaPadding: 24,
      maxLogoDimensionPx: 180,
      shape: 'circle',
    },
    coinPrice: 120,
    pricePKR: 120,
    availableThemes: ['PAKISTAN_EMERALD', 'CHAMPIONS_GOLD', 'ROYAL_SAPPHIRE'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Family / Business Emblem',
      logoLabelUrdu: 'Family / Business Emblem',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Warm Festival Wishes to all Cricket Fans!',
      headlinePlaceholderUrdu: 'e.g. Warm Festival Wishes to all Cricket Fans!',
      headlineMaxLen: 45,
      hasOffer: true,
      offerPlaceholder: 'May this festival bring joy, peace, and sixes in your life!',
      offerPlaceholderUrdu: 'May this festival bring joy, peace, and sixes in your life!',
      offerMaxLen: 70,
      hasContact: true,
      contactPlaceholder: 'Best wishes from Haji Bashir & Sons Jewellers',
      hasLocation: true,
      locationPlaceholder: 'Rawalpindi',
      hasSocial: false,
      socialPlaceholder: '',
    },
    previewBgGradient: 'from-emerald-950 via-teal-950 to-slate-950',
    badgeText: 'Festive',
    badgeTextUrdu: 'Festive',
    isFeatured: false,
    displayOrder: 12,
    enabled: true,
  },
  {
    id: 'tmpl_special_limited_sale',
    name: 'Flash Sale & Limited Time Offer',
    nameUrdu: 'Flash Sale & Limited Time Offer',
    purpose: 'SPECIAL_OFFER',
    category: 'LIMITED_OFFER',
    categoryLabel: 'Limited Offer',
    categoryLabelUrdu: 'Limited Offer',
    recommendedUse: 'Drive immediate impulse purchases while cricket viewership is at its peak.',
    recommendedUseUrdu: 'Drive immediate impulse purchases while cricket viewership is at its peak.',
    placement: 'SCOREBOARD_SIDE_BANNER',
    placementLabel: 'Scoreboard Side Pill Banner',
    placementLabelUrdu: 'Scoreboard Side Pill Banner',
    specs: {
      canvasWidth: 500,
      canvasHeight: 200,
      aspectRatio: 1,
      safeAreaPadding: 16,
      maxLogoDimensionPx: 130,
      shape: 'square',
    },
    coinPrice: 160,
    pricePKR: 160,
    availableThemes: ['CRIMSON_FLAME', 'NEON_CYBER', 'CHAMPIONS_GOLD'],
    supportedFields: {
      hasLogo: true,
      logoLabel: 'Product or Sale Badge',
      logoLabelUrdu: 'Product or Sale Badge',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. 50% OFF Flash Sale — Today Only!',
      headlinePlaceholderUrdu: 'e.g. 50% OFF Flash Sale — Today Only!',
      headlineMaxLen: 38,
      hasOffer: true,
      offerPlaceholder: 'First 50 callers get free delivery with promo code CRICKET50',
      offerPlaceholderUrdu: 'First 50 callers get free delivery with promo code CRICKET50',
      offerMaxLen: 65,
      hasContact: true,
      contactPlaceholder: 'Call Now: 0311-2233445 • Shop Online',
      hasLocation: true,
      locationPlaceholder: 'Nationwide Online Store',
      hasSocial: true,
      socialPlaceholder: '@megasale_pk',
    },
    previewBgGradient: 'from-rose-950 via-slate-900 to-amber-950',
    badgeText: 'Flash Sale',
    badgeTextUrdu: 'Flash Sale',
    isFeatured: false,
    displayOrder: 13,
    enabled: true,
  },
];

const STORAGE_KEY_TEMPLATES = 'cricsphere_ad_templates_v1';
const STORAGE_KEY_USER_ADS = 'cricsphere_user_ad_creatives_v1';
const STORAGE_KEY_USER_WALLET = 'cricsphere_ad_user_wallet_v1';

class LiveAdMarketplaceService {
  private templates: CreativeTemplate[] = [];
  private userCreatives: UserAdCreative[] = [];
  private wallet: UserWalletState = {
    userId: 'usr_guest',
    coinBalance: 500, // Generous free welcoming credit so users can try live advertising right away
    totalCoinsSpent: 0,
    totalAdsCreated: 0,
  };
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadState();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.saveState();
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (e) {
        console.error('Ad marketplace listener error', e);
      }
    });
  }

  private loadState() {
    try {
      if (typeof window !== 'undefined') {
        const storedTmpls = localStorage.getItem(STORAGE_KEY_TEMPLATES);
        this.templates = storedTmpls ? JSON.parse(storedTmpls) : [...INITIAL_CREATIVE_TEMPLATES];

        const storedAds = localStorage.getItem(STORAGE_KEY_USER_ADS);
        this.userCreatives = storedAds ? JSON.parse(storedAds) : [];

        const storedWallet = localStorage.getItem(STORAGE_KEY_USER_WALLET);
        if (storedWallet) {
          this.wallet = JSON.parse(storedWallet);
        }
      } else {
        this.templates = [...INITIAL_CREATIVE_TEMPLATES];
      }
    } catch {
      this.templates = [...INITIAL_CREATIVE_TEMPLATES];
    }
  }

  private saveState() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(this.templates));
        localStorage.setItem(STORAGE_KEY_USER_ADS, JSON.stringify(this.userCreatives));
        localStorage.setItem(STORAGE_KEY_USER_WALLET, JSON.stringify(this.wallet));
      }
    } catch (e) {
      console.warn('Failed to persist ad marketplace state', e);
    }
  }

  // 1. Template Queries
  public getTemplates(purpose?: CreativePurpose): CreativeTemplate[] {
    const active = this.templates.filter((t) => t.enabled);
    if (!purpose) return active.sort((a, b) => a.displayOrder - b.displayOrder);
    return active
      .filter((t) => t.purpose === purpose)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getTemplateById(templateId: string): CreativeTemplate | undefined {
    return this.templates.find((t) => t.id === templateId) || this.templates[0];
  }

  public getThemeById(themeId: CreativeTheme): CreativeThemeOption {
    return CREATIVE_THEMES.find((th) => th.id === themeId) || CREATIVE_THEMES[0];
  }

  // 2. User Ad Creatives & Drafts
  public getCreatives(userId?: string): UserAdCreative[] {
    if (!userId) return [...this.userCreatives];
    return this.userCreatives.filter((c) => c.userId === userId || c.userId === 'usr_guest');
  }

  public getCreativeById(id: string): UserAdCreative | undefined {
    return this.userCreatives.find((c) => c.id === id);
  }

  public saveDraft(data: Partial<UserAdCreative>): UserAdCreative {
    const now = new Date().toISOString();
    const existingIdx = data.id ? this.userCreatives.findIndex((c) => c.id === data.id) : -1;

    // Safety validation
    const safetyCheck = this.validateContentSafety(data);

    let savedItem: UserAdCreative;

    if (existingIdx >= 0) {
      savedItem = {
        ...this.userCreatives[existingIdx],
        ...data,
        safetyFlags: safetyCheck.flags,
        updatedAt: now,
      } as UserAdCreative;
      this.userCreatives[existingIdx] = savedItem;
    } else {
      const id = data.id || `ad_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      savedItem = {
        id,
        userId: data.userId || this.wallet.userId || 'usr_guest',
        matchId: data.matchId,
        matchTitle: data.matchTitle,
        templateId: data.templateId || this.templates[0]?.id || 'tmpl_biz_shop_ticker',
        purpose: data.purpose || 'BUSINESS',
        theme: data.theme || 'PAKISTAN_EMERALD',
        businessOrPersonName: data.businessOrPersonName || '',
        headline: data.headline || '',
        offerText: data.offerText || '',
        contactNumber: data.contactNumber || '',
        location: data.location || '',
        socialHandle: data.socialHandle || '',
        imageUrl: data.imageUrl || '',
        imageAspectRatio: data.imageAspectRatio || 1,
        status: data.status || 'DRAFT',
        coinCost: 0,
        durationSeconds: data.durationSeconds || 12,
        impressions: 0,
        clicks: 0,
        safetyFlags: safetyCheck.flags,
        createdAt: now,
        updatedAt: now,
      };
      this.userCreatives.unshift(savedItem);
    }

    this.notify();
    return savedItem;
  }

  public duplicateCreative(creativeId: string): UserAdCreative | null {
    const original = this.getCreativeById(creativeId);
    if (!original) return null;

    const copy = {
      ...original,
      id: `ad_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      businessOrPersonName: `${original.businessOrPersonName} (Copy)`,
      status: 'DRAFT' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      impressions: 0,
      clicks: 0,
    };

    this.userCreatives.unshift(copy);
    this.wallet.totalAdsCreated += 1;
    this.notify();
    return copy;
  }

  public deleteDraft(creativeId: string): boolean {
    const initialLen = this.userCreatives.length;
    this.userCreatives = this.userCreatives.filter((c) => c.id !== creativeId);
    if (this.userCreatives.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  // 3. Content Safety & Fraud Validation
  public validateContentSafety(data: Partial<UserAdCreative>): {
    isValid: boolean;
    flags: string[];
    error?: string;
  } {
    const flags: string[] = [];
    const combinedText = `
      ${data.businessOrPersonName || ''}
      ${data.headline || ''}
      ${data.offerText || ''}
      ${data.contactNumber || ''}
    `.toLowerCase();

    // 1. Prohibited official impersonation
    const forbiddenClaims = [
      'official icc',
      'official pcb',
      'icc sponsor',
      'pcb sponsor',
      'official cricket board sponsor',
      'sponsored by icc',
      'sponsored by pcb',
      'icc verified',
      'pcb verified',
    ];

    for (const term of forbiddenClaims) {
      if (combinedText.includes(term)) {
        flags.push(`PROHIBITED_OFFICIAL_IMPERSONATION: "${term}"`);
      }
    }

    // 2. Gambling, betting or illegal betting syndicates
    const gamblingTerms = ['1xbet', 'betting app', 'satta', 'gambling', 'casino', 'bet365', 'dafabet'];
    for (const g of gamblingTerms) {
      if (combinedText.includes(g)) {
        flags.push(`PROHIBITED_BETTING_OR_GAMBLING: "${g}"`);
      }
    }

    // 3. Deceptive guarantee claims
    const deceptiveTerms = ['100% lottery winner', 'guaranteed crore', 'double your money in 1 day'];
    for (const d of deceptiveTerms) {
      if (combinedText.includes(d)) {
        flags.push(`DECEPTIVE_PROMISE: "${d}"`);
      }
    }

    if (flags.length > 0) {
      return {
        isValid: false,
        flags,
        error:
          'Creative contains prohibited or misleading phrases (such as unauthorized official PCB/ICC sponsor claims or betting). Please revise your text.',
      };
    }

    return { isValid: true, flags: [] };
  }

  // 4. Wallet & Coins Management (Integrated with Authoritative Backend API)
  public async syncWalletFromServer(userId?: string): Promise<UserWalletState> {
    try {
      const res = await fetch(`/api/ads/wallet${userId ? `?userId=${userId}` : ''}`);
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) {
          this.wallet = {
            userId: data.wallet.userId,
            coinBalance: data.wallet.coinBalance,
            totalCoinsSpent: data.wallet.totalCoinsSpent,
            totalAdsCreated: data.wallet.totalAdsCreated,
            lastRechargedAt: data.wallet.lastRechargedAt,
          };
          this.notify();
        }
      }
    } catch (e) {
      console.warn('Could not sync wallet from backend, fallback to local cache', e);
    }
    return { ...this.wallet };
  }

  public getWallet(userId?: string): UserWalletState {
    if (userId && this.wallet.userId !== userId) {
      this.wallet.userId = userId;
    }
    return { ...this.wallet };
  }

  public spendCoins(amount: number): boolean {
    if (this.wallet.coinBalance < amount) return false;
    this.wallet.coinBalance -= amount;
    this.wallet.totalCoinsSpent += amount;
    this.notify();
    return true;
  }

  public addCoins(amount: number): void {
    this.wallet.coinBalance += amount;
    this.wallet.lastRechargedAt = new Date().toISOString();
    this.notify();
  }

  // 5. Offers Engine Integration (Server-side Authoritative Expiration)
  public async fetchActiveOffers(): Promise<AdOfferPromotion[]> {
    try {
      const res = await fetch('/api/ads/offers');
      if (res.ok) {
        const data = await res.json();
        return data.offers || [];
      }
    } catch (e) {
      console.warn('Failed to fetch active offers from backend', e);
    }
    return [];
  }

  // 6. Direct Live Broadcast Graphics Link (Zero Coins — Instant On-Air Playback)
  public buildBroadcastGraphicPayload(
    creative: Partial<UserAdCreative>,
    options?: {
      placement?: CreativeTemplate['placement'];
      durationSeconds?: number;
      themeId?: CreativeTheme;
      purpose?: CreativePurpose;
    }
  ) {
    const template = creative.templateId ? this.getTemplateById(creative.templateId) : undefined;
    const themeId = options?.themeId || creative.theme || 'PREMIUM';
    const themeObj = this.getThemeById(themeId);
    const placement = options?.placement || template?.placement || 'SCOREBUG_LOWER_STRAP';
    const purpose = options?.purpose || creative.purpose || 'BUSINESS';
    const durationSeconds = Math.max(4, Math.min(120, options?.durationSeconds || creative.durationSeconds || 12));

    return {
      type: 'SPONSOR_BRAND_TAKEOVER' as const,
      title: creative.businessOrPersonName?.trim() || 'Match Partner',
      subtitle: creative.headline?.trim() || 'Live Broadcast Feature',
      category: 'SPONSOR' as const,
      durationSeconds,
      data: {
        placement,
        purpose,
        creativeId: creative.id,
        businessName: creative.businessOrPersonName?.trim() || 'Match Partner',
        headline: creative.headline?.trim() || 'Live Broadcast Feature',
        offerText: creative.offerText?.trim() || '',
        contactNumber: creative.contactNumber?.trim() || '',
        location: creative.location?.trim() || '',
        imageUrl: creative.imageUrl || '',
        themeId,
        themeColor: themeObj.primaryColor,
        accentColor: themeObj.accentColor,
        themeGradient: themeObj.gradientClass,
        isVerifiedAd: true,
      },
    };
  }

  public async playCreativeOnBroadcast(
    matchId: string,
    creative: Partial<UserAdCreative>,
    options?: {
      placement?: CreativeTemplate['placement'];
      durationSeconds?: number;
      themeId?: CreativeTheme;
      purpose?: CreativePurpose;
    }
  ): Promise<{ success: boolean; error?: string }> {
    if (!matchId) {
      return { success: false, error: 'Please select a match first.' };
    }
    const safety = this.validateContentSafety(creative);
    if (!safety.isValid) {
      return { success: false, error: safety.error || 'Ad content failed safety check.' };
    }

    try {
      const { broadcastService } = await import('./broadcastService');
      const payload = this.buildBroadcastGraphicPayload(creative, options);
      broadcastService.triggerGraphic(matchId, payload.type, payload.durationSeconds, {
        source: 'MANUAL_OPERATOR',
        title: payload.title,
        description: payload.subtitle,
        data: payload.data,
      });

      // Mark creative as LIVE/ACTIVE in local library if it exists
      if (creative.id) {
        const idx = this.userCreatives.findIndex((c) => c.id === creative.id);
        if (idx >= 0) {
          this.userCreatives[idx] = {
            ...this.userCreatives[idx],
            matchId,
            status: 'APPROVED',
            impressions: (this.userCreatives[idx].impressions || 0) + 1,
            updatedAt: new Date().toISOString(),
          };
          this.notify();
        }
      }

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to play ad graphic on broadcast.' };
    }
  }

  public async queueCreativeOnBroadcast(
    matchId: string,
    creative: Partial<UserAdCreative>,
    options?: {
      placement?: CreativeTemplate['placement'];
      durationSeconds?: number;
      themeId?: CreativeTheme;
      purpose?: CreativePurpose;
    }
  ): Promise<{ success: boolean; error?: string }> {
    if (!matchId) {
      return { success: false, error: 'Please select a match first.' };
    }
    const safety = this.validateContentSafety(creative);
    if (!safety.isValid) {
      return { success: false, error: safety.error || 'Ad content failed safety check.' };
    }

    try {
      const { broadcastService } = await import('./broadcastService');
      const payload = this.buildBroadcastGraphicPayload(creative, options);
      broadcastService.addToQueue(matchId, {
        type: payload.type,
        title: payload.title,
        subtitle: payload.subtitle,
        category: payload.category,
        durationSeconds: payload.durationSeconds,
        data: payload.data,
      });
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to add ad graphic to broadcast queue.' };
    }
  }

  public async stopAdOnBroadcast(matchId: string): Promise<void> {
    if (!matchId) return;
    try {
      const { broadcastService } = await import('./broadcastService');
      broadcastService.clearActiveGraphic(matchId, true);
    } catch (e) {
      console.warn('Failed to stop ad graphic on broadcast', e);
    }
  }

  // Legacy wrapper kept for compatibility (now coin-free and wired directly to broadcast)
  public async createCampaignOrder(params: {
    matchId: string;
    templateId: string;
    themeId: CreativeTheme;
    creativeId?: string;
    purchasedDurationSeconds: number;
    rateCoinsPerMinute: number;
    requestedPlacement: any;
    creativeSnapshot: any;
    offerId?: string;
  }): Promise<{ success: boolean; campaign?: AdvertisingCampaign; order?: AdvertisingOrder; error?: string }> {
    const res = await this.playCreativeOnBroadcast(params.matchId, params.creativeSnapshot, {
      placement: params.requestedPlacement,
      durationSeconds: Math.min(60, params.purchasedDurationSeconds || 12),
      themeId: params.themeId,
    });
    if (!res.success) return { success: false, error: res.error };
    return { success: true };
  }

  // 7. Admin Template Customization (Requirement 3: Full Lifecycle)
  public updateTemplate(updated: CreativeTemplate): void {
    const idx = this.templates.findIndex((t) => t.id === updated.id);
    if (idx >= 0) {
      this.templates[idx] = updated;
      this.notify();
    }
  }

  public addTemplate(newTmpl: CreativeTemplate): void {
    this.templates.unshift(newTmpl);
    this.notify();
  }

  public duplicateTemplate(templateId: string): CreativeTemplate | null {
    const original = this.getTemplateById(templateId);
    if (!original) return null;
    const duplicated: CreativeTemplate = {
      ...original,
      id: `tmpl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: `${original.name} (Copy)`,
      nameUrdu: `${original.nameUrdu} (Copy)`,
      displayOrder: this.templates.length + 1,
      isFeatured: false,
    };
    this.templates.push(duplicated);
    this.notify();
    return duplicated;
  }

  public toggleTemplateStatus(templateId: string, enabled: boolean): void {
    const tmpl = this.getTemplateById(templateId);
    if (tmpl) {
      tmpl.enabled = enabled;
      this.notify();
    }
  }

  public toggleFeatured(templateId: string): void {
    const tmpl = this.getTemplateById(templateId);
    if (tmpl) {
      tmpl.isFeatured = !tmpl.isFeatured;
      this.notify();
    }
  }

  public deleteTemplate(templateId: string): boolean {
    const initialLen = this.templates.length;
    this.templates = this.templates.filter((t) => t.id !== templateId);
    if (this.templates.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  public reorderTemplates(orderedIds: string[]): void {
    const map = new Map(this.templates.map((t) => [t.id, t]));
    const reordered: CreativeTemplate[] = [];
    orderedIds.forEach((id, idx) => {
      const it = map.get(id);
      if (it) {
        it.displayOrder = idx + 1;
        reordered.push(it);
      }
    });
    this.templates.forEach((t) => {
      if (!orderedIds.includes(t.id)) {
        t.displayOrder = reordered.length + 1;
        reordered.push(t);
      }
    });
    this.templates = reordered;
    this.notify();
  }
}

export const liveAdMarketplaceService = new LiveAdMarketplaceService();
