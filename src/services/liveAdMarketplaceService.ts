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
    nameUrdu: 'ماڈرن (جدید و متحرک)',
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
    nameUrdu: 'پریمیم (شاہی گولڈن)',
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
    nameUrdu: 'بولڈ (دھماکہ دار سرخ)',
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
    nameUrdu: 'ایلیگنٹ (نفیس و دلکش)',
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
    nameUrdu: 'اسپورٹس (چیمپئنز بلیو)',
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
    nameUrdu: 'روایتی (جشن و تہوار)',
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
    nameUrdu: 'منیمل (سادہ و باوقار)',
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
    nameUrdu: 'روایتی (جشن و تہوار)',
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
    nameUrdu: 'پریمیم (شاہی گولڈن)',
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
    nameUrdu: 'اسپورٹس (چیمپئنز بلیو)',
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
    nameUrdu: 'بولڈ (دھماکہ دار سرخ)',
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
    nameUrdu: 'ماڈرن (جدید و متحرک)',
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
    nameUrdu: 'منیمل (سادہ و باوقار)',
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
    nameUrdu: 'مقامی دکان کا لائیو بینر',
    purpose: 'BUSINESS',
    category: 'MY_SHOP',
    categoryLabel: 'My Shop',
    categoryLabelUrdu: 'میری دکان',
    recommendedUse: 'Best for retail shops, grocery, mobile stores, and local markets wanting live screen exposure.',
    recommendedUseUrdu: 'ریٹیل دکانوں، موبائل شاپس اور جنرل اسٹورز کے لیے بہترین',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'اسکور بورڈ کے نیچے براہ راست بینر',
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
      logoLabelUrdu: 'دکان کا لوگو یا تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Al-Madina Mobile & Accessories',
      headlinePlaceholderUrdu: 'مثلاً: المدینہ موبائل سینٹر',
      headlineMaxLen: 40,
      hasOffer: true,
      offerPlaceholder: 'Special match discount: 15% off on all items!',
      offerPlaceholderUrdu: 'میچ اسپیشل آفر: تمام اشیاء پر 15 فیصد رعایت!',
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
    badgeTextUrdu: 'مقبول ترین',
    isFeatured: true,
    displayOrder: 1,
    enabled: true,
  },
  {
    id: 'tmpl_biz_restaurant_spotlight',
    name: 'Restaurant & Cafe Spotlight',
    nameUrdu: 'ریسٹورنٹ اور کیفے اسپاٹ لائٹ',
    purpose: 'BUSINESS',
    category: 'MY_RESTAURANT',
    categoryLabel: 'My Restaurant',
    categoryLabelUrdu: 'میرا ریسٹورنٹ',
    recommendedUse: 'Show delicious food photos, deals, and delivery WhatsApp during live cricket breaks.',
    recommendedUseUrdu: 'کھانوں کی تصاویر، ڈیلز اور واٹس ایپ ڈیلیوری کے لیے',
    placement: 'OVER_BREAK_SPOTLIGHT',
    placementLabel: 'Over-Break Broadcast Spotlight',
    placementLabelUrdu: 'اوور کے وقفے میں مکمل اسکرین کارڈ',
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
      logoLabelUrdu: 'ریسٹورنٹ یا کھانے کی تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Biryani King & BBQ House',
      headlinePlaceholderUrdu: 'مثلاً: بریانی کنگ اینڈ بی بی کیو',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Match Night Platter Deal with Free Drinks! Order Now',
      offerPlaceholderUrdu: 'میچ نائٹ فیملی پلیٹر کے ساتھ مفت ڈرنکس! ابھی آرڈر کریں',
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
    badgeTextUrdu: 'گرم ترین ڈیل',
    isFeatured: true,
    displayOrder: 2,
    enabled: true,
  },
  {
    id: 'tmpl_biz_brand_launch',
    name: 'Brand & New Product Launch',
    nameUrdu: 'برانڈ اور نئی پروڈکٹ کا تعارف',
    purpose: 'BUSINESS',
    category: 'NEW_PRODUCT',
    categoryLabel: 'New Product',
    categoryLabelUrdu: 'نئی پروڈکٹ',
    recommendedUse: 'High-visibility premium branding for companies launching new collections or products.',
    recommendedUseUrdu: 'نئی کلیکشن، گارمنٹس یا پروڈکٹ کی شاندار تشہیر',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'اسکور بورڈ کے نیچے براہ راست بینر',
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
      logoLabelUrdu: 'برانڈ کا لوگو',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Apex Apparel — Summer Collection 2026',
      headlinePlaceholderUrdu: 'مثلاً: اپیکس ملبوسات — سمر کلیکشن',
      headlineMaxLen: 45,
      hasOffer: true,
      offerPlaceholder: 'Premium quality sportswear engineered for cricket champions.',
      offerPlaceholderUrdu: 'کرکٹ چیمپیئنز کے لیے تیار کردہ معیاری اسپورٹس ویئر',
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
    badgeTextUrdu: 'پریمیم برانڈ',
    isFeatured: false,
    displayOrder: 3,
    enabled: true,
  },
  {
    id: 'tmpl_biz_whatsapp_flash',
    name: 'WhatsApp Quick Connect Strap',
    nameUrdu: 'فوری واٹس ایپ رابطہ اسٹریپ',
    purpose: 'BUSINESS',
    category: 'CONTACT_WHATSAPP',
    categoryLabel: 'Contact / WhatsApp',
    categoryLabelUrdu: 'رابطہ / واٹس ایپ',
    recommendedUse: 'Direct WhatsApp click and call generator with bold phone number display.',
    recommendedUseUrdu: 'براہ راست کسٹمر کالز اور واٹس ایپ پیغامات کے لیے',
    placement: 'SCOREBOARD_SIDE_BANNER',
    placementLabel: 'Scoreboard Side Pill Banner',
    placementLabelUrdu: 'اسکور بورڈ سائیڈ پِل بینر',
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
      logoLabelUrdu: 'کاروباری تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Tariq Electric & Solar Works',
      headlinePlaceholderUrdu: 'طارق الیکٹرک اینڈ سولر ورکس',
      headlineMaxLen: 35,
      hasOffer: true,
      offerPlaceholder: 'Solar Inverters & Batteries installed across Punjab.',
      offerPlaceholderUrdu: 'سولر پینلز اور بیٹریاں پنجاب بھر میں انسٹالیشن',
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
    badgeTextUrdu: 'فوری رابطہ',
    isFeatured: false,
    displayOrder: 4,
    enabled: true,
  },

  // ==================== 2. PERSONAL TEMPLATES ====================
  {
    id: 'tmpl_personal_shoutout',
    name: 'Fan Shoutout & Congratulations',
    nameUrdu: 'مبارکباد اور شائقین کا پیغام',
    purpose: 'PERSONAL',
    category: 'CONGRATULATIONS',
    categoryLabel: 'Congratulations',
    categoryLabelUrdu: 'مبارکباد',
    recommendedUse: 'Congratulate a batsman on a century, a bowler on a 5-fer, or celebrate friends on screen!',
    recommendedUseUrdu: 'کھلاڑی کی شاندار پرفارمنس یا دوست کو لائیو اسکرین پر مبارکباد دینے کے لیے',
    placement: 'MILESTONE_CONGRATS',
    placementLabel: 'Milestone Celebration Overlay',
    placementLabelUrdu: 'سنگ میل اور جشن کا خوبصورت کارڈ',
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
      logoLabelUrdu: 'آپ کی یا دوست کی تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Well Played Captain Ahmed! Proud of You',
      headlinePlaceholderUrdu: 'مثلاً: شاندار کھیل کپتان احمد! ہمیں تم پر فخر ہے',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Best wishes from Fahad & the entire Gulberg Cricket Family!',
      offerPlaceholderUrdu: 'فہد اور تمام دوستوں کی طرف سے دلی مبارکباد!',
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
    badgeTextUrdu: 'مفت آزمائیں',
    isFeatured: true,
    displayOrder: 5,
    enabled: true,
  },
  {
    id: 'tmpl_personal_birthday',
    name: 'Live Birthday Greeting Card',
    nameUrdu: 'لائیو سالگرہ مبارک کارڈ',
    purpose: 'PERSONAL',
    category: 'BIRTHDAY',
    categoryLabel: 'Birthday',
    categoryLabelUrdu: 'سالگرہ مبارک',
    recommendedUse: 'Wish your friend, son, teammate or coach happy birthday right during their live match!',
    recommendedUseUrdu: 'دوست، بچے یا ساتھی کھلاڑی کو لائیو میچ میں سالگرہ کی مبارکباد دیں',
    placement: 'OVER_BREAK_SPOTLIGHT',
    placementLabel: 'Over-Break Broadcast Spotlight',
    placementLabelUrdu: 'اوور کے وقفے میں مکمل کارڈ',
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
      logoLabelUrdu: 'سالگرہ والے کی تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Happy 18th Birthday Usman!',
      headlinePlaceholderUrdu: 'عثمان کو اٹھارویں سالگرہ بہت بہت مبارک!',
      headlineMaxLen: 38,
      hasOffer: true,
      offerPlaceholder: 'May you hit a match-winning six today and shine in life!',
      offerPlaceholderUrdu: 'دعا ہے کہ آج تم میچ وننگ چھکا لگاؤ اور ہمیشہ خوش رہو!',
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
    badgeTextUrdu: 'یادگار لمحہ',
    isFeatured: false,
    displayOrder: 6,
    enabled: true,
  },
  {
    id: 'tmpl_personal_team_support',
    name: 'Passionate Team Fan Roar',
    nameUrdu: 'ٹیم کے لیے پُرجوش سپورٹ میسج',
    purpose: 'PERSONAL',
    category: 'SUPPORT_MY_TEAM',
    categoryLabel: 'Support My Team',
    categoryLabelUrdu: 'میری ٹیم کی حمایت',
    recommendedUse: 'Rally behind your club or village team with custom fan slogans and high-spirit badges.',
    recommendedUseUrdu: 'اپنی کلب یا گاؤں کی ٹیم کا حوصلہ بڑھانے کے لیے',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'اسکور بورڈ کے نیچے براہ راست بینر',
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
      logoLabelUrdu: 'کلب کا مونوگرام یا فین تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Chakwal Tigers Zindabad! Trophy is Ours',
      headlinePlaceholderUrdu: 'چکوال ٹائیگرز زندہ باد! ٹرافی ہماری ہے',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Every boundary brings us closer to glory. Play hard boys!',
      offerPlaceholderUrdu: 'ہر گیند پر جان لڑا دو، فائنل ہم جیتیں گے!',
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
    badgeTextUrdu: 'جوش و جذبہ',
    isFeatured: false,
    displayOrder: 7,
    enabled: true,
  },

  // ==================== 3. CRICKET TEMPLATES ====================
  {
    id: 'tmpl_cricket_match_sponsor',
    name: 'Official Match Presenter Strap',
    nameUrdu: 'میچ پریزنٹر آفیشل اسٹریپ',
    purpose: 'CRICKET',
    category: 'MATCH_SPONSOR',
    categoryLabel: 'Match Sponsor',
    categoryLabelUrdu: 'میچ اسپانسر',
    recommendedUse: 'High-prestige title placement as the primary presenter of this live clash.',
    recommendedUseUrdu: 'اس لائیو مقابلے کے مرکزی اسپانسر کے طور پر نمایاں پہچان',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'اسکور بورڈ کے نیچے براہ راست بینر',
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
      logoLabelUrdu: 'اسپانسر کمپنی کا لوگو',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Mughal Steel — Strength Behind the Match',
      headlinePlaceholderUrdu: 'مغل اسٹیل — مضبوطی اور بھروسہ',
      headlineMaxLen: 45,
      hasOffer: true,
      offerPlaceholder: 'Official Match Partner • Building Pakistan through Cricket',
      offerPlaceholderUrdu: 'آفیشل میچ پارٹنر • کرکٹ کے فروغ میں شانہ بشانہ',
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
    badgeTextUrdu: 'مرکزی اسپانسر',
    isFeatured: true,
    displayOrder: 8,
    enabled: true,
  },
  {
    id: 'tmpl_cricket_player_patron',
    name: 'Player & Man of the Match Patron',
    nameUrdu: 'کھلاڑی اور مین آف دی میچ اسپانسر',
    purpose: 'CRICKET',
    category: 'PLAYER_SPONSOR',
    categoryLabel: 'Player Sponsor',
    categoryLabelUrdu: 'کھلاڑی کا سرپرست',
    recommendedUse: 'Sponsor top performances, highest sixes, or the Man of the Match award.',
    recommendedUseUrdu: 'مین آف دی میچ اور بہترین کھلاڑیوں کے کیش پرائز کی اسپانسرشپ',
    placement: 'OVER_BREAK_SPOTLIGHT',
    placementLabel: 'Over-Break Broadcast Spotlight',
    placementLabelUrdu: 'اوور کے وقفے میں مکمل کارڈ',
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
      logoLabelUrdu: 'اسپانسر کا لوگو یا تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Malik Sports — Power Behind the Players',
      headlinePlaceholderUrdu: 'ملک اسپورٹس سیالکوٹ — بہترین کرکٹ گیئر',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Man of the Match Prize: Rs. 10,000 Cash + English Willow Bat',
      offerPlaceholderUrdu: 'مین آف دی میچ انعام: 10,000 روپے کیش اور انگلش ولو بیٹ',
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
    badgeTextUrdu: 'کھلاڑیوں کا سرپرست',
    isFeatured: false,
    displayOrder: 9,
    enabled: true,
  },
  {
    id: 'tmpl_cricket_academy_enroll',
    name: 'Cricket Academy Admissions Banner',
    nameUrdu: 'کرکٹ اکیڈمی داخلہ و ٹرائلز بینر',
    purpose: 'CRICKET',
    category: 'ACADEMY_PROMOTION',
    categoryLabel: 'Academy Promotion',
    categoryLabelUrdu: 'اکیڈمی تشہیر',
    recommendedUse: 'Invite young aspiring cricketers to join your academy, trials, or summer camp.',
    recommendedUseUrdu: 'نوجوان کھلاڑیوں کے لیے ٹرائلز اور اکیڈمی ایڈمیشن کی تشہیر',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'اسکور بورڈ کے نیچے براہ راست بینر',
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
      logoLabelUrdu: 'اکیڈمی کا مونوگرام',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. National Cricket Academy — Summer Camp 2026',
      headlinePlaceholderUrdu: 'نیشنل کرکٹ اکیڈمی — نئے داخلے جاری ہیں',
      headlineMaxLen: 45,
      hasOffer: true,
      offerPlaceholder: 'PCB certified level-2 coaches, turf wickets & high-speed camera nets.',
      offerPlaceholderUrdu: 'پی سی بی سرٹیفائیڈ کوچز، ٹرف پچز اور جدید ٹریننگ کی سہولت',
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
    badgeTextUrdu: 'ٹریننگ اکیڈمی',
    isFeatured: false,
    displayOrder: 10,
    enabled: true,
  },

  // ==================== 4. SPECIAL OFFER TEMPLATES ====================
  {
    id: 'tmpl_special_grand_opening',
    name: 'Grand Opening & Inauguration',
    nameUrdu: 'شاندار افتتاح اور نئی شاخ',
    purpose: 'SPECIAL_OFFER',
    category: 'GRAND_OPENING',
    categoryLabel: 'Grand Opening',
    categoryLabelUrdu: 'شاندار افتتاح',
    recommendedUse: 'Celebrate a new showroom, branch, clinic or restaurant launch with live fan excitement.',
    recommendedUseUrdu: 'نئے شو روم، دکان یا برانچ کے شاندار افتتاح کی خوشخبری',
    placement: 'OVER_BREAK_SPOTLIGHT',
    placementLabel: 'Over-Break Broadcast Spotlight',
    placementLabelUrdu: 'اوور کے وقفے میں مکمل کارڈ',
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
      logoLabelUrdu: 'شو روم یا برانچ کی تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Grand Opening — Royal Banquet & Sweets',
      headlinePlaceholderUrdu: 'شاندار افتتاح — رائل بینکوئٹ اینڈ بیکرز',
      headlineMaxLen: 42,
      hasOffer: true,
      offerPlaceholder: 'Inauguration Special: 20% flat discount on all bookings this week!',
      offerPlaceholderUrdu: 'افتتاحی تقریب اسپیشل: تمام بکنگز پر فلیٹ 20 فیصد رعایت!',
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
    badgeTextUrdu: 'افتتاح مبارک',
    isFeatured: true,
    displayOrder: 11,
    enabled: true,
  },
  {
    id: 'tmpl_special_eid_festival',
    name: 'Eid & Festival Special Greetings',
    nameUrdu: 'عید اور تہوار کی دلی مبارکباد',
    purpose: 'SPECIAL_OFFER',
    category: 'EID',
    categoryLabel: 'Eid Greetings',
    categoryLabelUrdu: 'عید مبارک',
    recommendedUse: 'Traditional warm wishes to viewers from your family or business during festive cricket matches.',
    recommendedUseUrdu: 'عید، جشن آزادی اور تہوار پر تمام شائقین کو محبت بھرا پیغام',
    placement: 'SCOREBUG_LOWER_STRAP',
    placementLabel: 'Live Scorebug Lower Strap',
    placementLabelUrdu: 'اسکور بورڈ کے نیچے براہ راست بینر',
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
      logoLabelUrdu: 'فیملی یا برانڈ تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. Eid Mubarak to all Cricket Fans across Pakistan!',
      headlinePlaceholderUrdu: 'تمام اہل وطن اور کرکٹ شائقین کو دلی عید مبارک!',
      headlineMaxLen: 45,
      hasOffer: true,
      offerPlaceholder: 'May this festival bring joy, peace, and sixes in your life!',
      offerPlaceholderUrdu: 'اللہ تعالیٰ آپ کی زندگی میں خوشیاں اور آسانیاں نصیب فرمائے',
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
    badgeTextUrdu: 'تہوار کی خوشیاں',
    isFeatured: false,
    displayOrder: 12,
    enabled: true,
  },
  {
    id: 'tmpl_special_limited_sale',
    name: 'Flash Sale & Limited Time Offer',
    nameUrdu: 'محدود مدت کے لیے دھماکہ دار سیل',
    purpose: 'SPECIAL_OFFER',
    category: 'LIMITED_OFFER',
    categoryLabel: 'Limited Offer',
    categoryLabelUrdu: 'محدود آفر',
    recommendedUse: 'Drive immediate impulse purchases while cricket viewership is at its peak.',
    recommendedUseUrdu: 'میچ کے دوران فوری آرڈرز اور سیلز حاصل کرنے کے لیے',
    placement: 'SCOREBOARD_SIDE_BANNER',
    placementLabel: 'Scoreboard Side Pill Banner',
    placementLabelUrdu: 'اسکور بورڈ سائیڈ پِل بینر',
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
      logoLabelUrdu: 'سیل بیج یا پروڈکٹ تصویر',
      hasHeadline: true,
      headlinePlaceholder: 'e.g. 50% OFF Flash Sale — Today Only!',
      headlinePlaceholderUrdu: 'صرف آج کے لیے: فلیٹ 50 فیصد رعایت!',
      headlineMaxLen: 38,
      hasOffer: true,
      offerPlaceholder: 'First 50 callers get free delivery with promo code CRICKET50',
      offerPlaceholderUrdu: 'پہلے 50 کسٹمرز کے لیے کوڈ CRICKET50 کے ساتھ فری ڈیلیوری',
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
    badgeTextUrdu: 'دھماکہ دار سیل',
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
        status: 'DRAFT',
        coinCost: data.coinCost || 0,
        durationSeconds: data.durationSeconds || 12,
        impressions: 0,
        clicks: 0,
        safetyFlags: safetyCheck.flags,
        createdAt: now,
        updatedAt: now,
      };
      this.userCreatives.unshift(savedItem);
      this.wallet.totalAdsCreated += 1;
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

  // 6. Campaign Order Execution (Atomic Double-Spend Protected & Live Queue Connected)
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
    try {
      const res = await fetch('/api/ads/campaigns/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to create campaign order.' };
      }

      // Update local wallet state from authoritative ledger response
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

      // Reusable Live Broadcast Connection (Requirement 11)
      // Connects directly to existing broadcastService and LiveGraphicsQueue
      try {
        const { broadcastService } = await import('./broadcastService');
        const themeObj = this.getThemeById(params.themeId);
        const graphicPayload = {
          type: 'SPONSOR_BRAND_TAKEOVER' as any,
          title: params.creativeSnapshot.businessOrPersonName || 'Live Sponsor',
          subtitle: params.creativeSnapshot.headline || 'Match Presentation Partner',
          category: 'SPONSOR' as any,
          durationSeconds: Math.min(20, params.purchasedDurationSeconds),
          data: {
            placement: params.requestedPlacement,
            campaignId: data.campaign?.id,
            businessName: params.creativeSnapshot.businessOrPersonName,
            headline: params.creativeSnapshot.headline,
            offerText: params.creativeSnapshot.offerText,
            contactNumber: params.creativeSnapshot.contactNumber,
            location: params.creativeSnapshot.location,
            imageUrl: params.creativeSnapshot.imageUrl,
            themeId: params.themeId,
            themeColor: themeObj.primaryColor,
            themeGradient: themeObj.gradientClass,
            isVerifiedAd: true,
          },
        };

        // 1. Add to broadcast staging queue
        broadcastService.addToQueue(params.matchId, graphicPayload);

        // 2. Immediately trigger on air if no other higher priority operator override is running
        const activeNow = broadcastService.getActiveGraphic(params.matchId);
        if (!activeNow || activeNow.type.startsWith('SCOREBUG')) {
          broadcastService.setActiveGraphic(params.matchId, {
            ...graphicPayload,
            priority: 850,
          });
        }
      } catch (broadcastErr) {
        console.warn('Queue broadcast injection fallback', broadcastErr);
      }

      return { success: true, campaign: data.campaign, order: data.order };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error while placing order.' };
    }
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
      nameUrdu: `${original.nameUrdu} (کاپی)`,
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
