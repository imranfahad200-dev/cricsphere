export type PresentationScope = 'board' | 'app';

export type PresentationCategory =
  | 'start'
  | 'maps'
  | 'clubs_players'
  | 'matches'
  | 'officials'
  | 'competitions'
  | 'app_core';

export type PresentationBoardTabTarget =
  | 'matches'
  | 'competitions'
  | 'pools'
  | 'teams'
  | 'players'
  | 'map'
  | 'officials'
  | 'stats'
  | 'seasons'
  | 'boundary_modal';

export interface PresentationText {
  en: string;
  ur: string;
}

export interface PresentationStep {
  title: PresentationText;
  detail: PresentationText;
  badge?: PresentationText;
}

export interface PresentationSlide {
  id: string;
  scope: PresentationScope;
  category: PresentationCategory;
  icon:
    | 'compass'
    | 'map'
    | 'pentagon'
    | 'shield'
    | 'users'
    | 'user_check'
    | 'radio'
    | 'share'
    | 'lock'
    | 'trophy'
    | 'layers'
    | 'sparkles'
    | 'file_text'
    | 'wifi_off'
    | 'dumbbell';
  accent: string;
  accentHex: string;
  whoCanUse: PresentationText;
  title: PresentationText;
  tagline: PresentationText;
  summary: PresentationText;
  steps: PresentationStep[];
  tip: PresentationText;
  actionLabel?: PresentationText;
  boardTabTarget?: PresentationBoardTabTarget;
  keywords: string[];
}

export const PRESENTATION_CATEGORIES: {
  id: 'all' | PresentationCategory;
  label: PresentationText;
}[] = [
  { id: 'all', label: { en: 'All Topics', ur: 'تمام موضوعات' } },
  { id: 'start', label: { en: 'Start Here', ur: 'یہاں سے شروع کریں' } },
  { id: 'maps', label: { en: 'Maps & Boundaries', ur: 'میپ اور حدود' } },
  { id: 'clubs_players', label: { en: 'Clubs & Players', ur: 'کلب اور کھلاڑی' } },
  { id: 'matches', label: { en: 'Matches & Scoring', ur: 'میچ اور سکورنگ' } },
  { id: 'officials', label: { en: 'Officials & Rules', ur: 'آفیشلز اور اصول' } },
  { id: 'competitions', label: { en: 'Tournaments & Points', ur: 'ٹورنامنٹ اور پوائنٹس' } },
];

export const PRESENTATION_DECK: PresentationSlide[] = [
  // ======================== CRICKET BOARD CHAPTERS ========================
  {
    id: 'board-start',
    scope: 'board',
    category: 'start',
    icon: 'compass',
    accent: 'from-emerald-500 to-teal-400',
    accentHex: '#10b981',
    whoCanUse: { en: 'Everyone', ur: 'ہر یوزر کے لیے' },
    title: {
      en: 'Board Home & Quick Start',
      ur: 'بورڈ کا تعارف اور تیز شروعات',
    },
    tagline: {
      en: 'One clean home for every club, player, map, and match.',
      ur: 'ہر کلب، کھلاڑی، میپ اور میچ کا ایک آسان مرکز۔',
    },
    summary: {
      en: 'A Cricket Board groups your city or zone teams, players, officials, matches, and official boundaries in one shared place.',
      ur: 'کرکٹ بورڈ آپ کے شہر یا علاقے کی تمام ٹیموں، کھلاڑیوں، آفیشلز، میچز اور حدود کو ایک جگہ منظم رکھتا ہے۔',
    },
    steps: [
      {
        title: { en: 'See Board Info & Reach', ur: 'بورڈ کی معلومات اور وزیٹرز دیکھیں' },
        detail: {
          en: 'At the top, see the board name, city, active teams, players, and real visitor count.',
          ur: 'اوپر بورڈ کا نام، شہر، رجسٹرڈ کلبز، کھلاڑی اور اصل دیکھنے والوں کی تعداد نظر آتی ہے۔',
        },
        badge: { en: 'Top Area', ur: 'اوپری حصہ' },
      },
      {
        title: { en: 'Use the Smart Tabs', ur: 'آسان ٹیبز استعمال کریں' },
        detail: {
          en: 'Swipe left or right across the tab bar to jump to Matches, Teams, Players, Area Map, Officials, or Guide.',
          ur: 'نیچے دیے گئے ٹیبز سے ایک کلک میں میچز، ٹیمز، کھلاڑی، ایریا میپ، آفیشلز یا گائیڈ کھولیں۔',
        },
      },
      {
        title: { en: 'Share Board With Anyone', ur: 'بورڈ کا لنک شئیر کریں' },
        detail: {
          en: 'Tap Share Board to copy a public read-only link. Private mobile numbers and CNIC always stay hidden.',
          ur: 'Share Board دبا کر پبلک لنک شئیر کریں۔ ذاتی فون نمبر اور شناختی کارڈ ہمیشہ محفوظ رہتے ہیں۔',
        },
      },
    ],
    tip: {
      en: 'Need just one feature? Search its name in this Guide tab or ask the Help Bot anytime!',
      ur: 'صرف ایک فنکشن سمجھنا ہو تو اوپر سرچ میں اس کا نام لکھیں یا چیٹ باٹ سے پوچھ لیں!',
    },
    actionLabel: { en: 'Open Matches Tab', ur: 'میچز ٹیب کھولیں' },
    boardTabTarget: 'matches',
    keywords: [
      'board', 'overview', 'start', 'home', 'share board', 'reach', 'views', 'visitors', 'cricket board', 'guide',
      'بورڈ', 'تعارف', 'شروع', 'استعمال', 'کیسے', 'وزیٹر', 'پبلک لنک', 'رہنمائی', 'گائیڈ', 'پریزینٹیشن',
      'kaise', 'shuru', 'istimal', 'board kaise', 'presentation',
    ],
  },
  {
    id: 'board-boundary',
    scope: 'board',
    category: 'maps',
    icon: 'map',
    accent: 'from-emerald-400 to-cyan-400',
    accentHex: '#10b981',
    whoCanUse: { en: 'App Admin & Board Officials', ur: 'ایپ ایڈمن اور بورڈ آفیشلز' },
    title: {
      en: 'Board Boundary Map',
      ur: 'بورڈ کی حدود (باؤنڈری) میپ',
    },
    tagline: {
      en: 'Draw your board border on Google Maps in 3 easy taps.',
      ur: 'گوگل میپ پر صرف 3 کلک میں اپنے بورڈ کی حد مقرر کریں۔',
    },
    summary: {
      en: 'Show everyone the real geographic border of your cricket board right on the board front page.',
      ur: 'سب یوزرز کو بورڈ کے فرنٹ پیج پر دکھائیں کہ یہ بورڈ کس اصلی علاقے تک پھیلا ہوا ہے۔',
    },
    steps: [
      {
        title: { en: 'Open Set Boundary on Map', ur: 'میپ کھولیں' },
        detail: {
          en: 'On the board front page, tap Set Boundary on Map (or Edit Boundary).',
          ur: 'بورڈ کے فرنٹ پیج پر Set Boundary on Map یا Edit Boundary بٹن دبائیں۔',
        },
        badge: { en: 'Step 1', ur: 'مرحلہ 1' },
      },
      {
        title: { en: 'Tap Corners Around Your Area', ur: 'علاقے کے کونوں پر پوائنٹ لگائیں' },
        detail: {
          en: 'Tap at least 3 corners on the map. Drag any numbered pin to adjust the line smoothly.',
          ur: 'کم از کم 3 کونوں پر ٹیپ کریں۔ لائن ٹھیک کرنے کے لیے کسی بھی نمبر پن کو کھینچ کر سیٹ کریں۔',
        },
        badge: { en: 'Step 2', ur: 'مرحلہ 2' },
      },
      {
        title: { en: 'Pick Color & Name (Optional)', ur: 'رنگ اور نام چنیں' },
        detail: {
          en: 'Choose a clear border color and optional zone name like City Zone or District Board.',
          ur: 'اپنی پسند کا رنگ اور اختیاری نام لکھیں تاکہ حدود صاف نظر آئے۔',
        },
        badge: { en: 'Step 3', ur: 'مرحلہ 3' },
      },
      {
        title: { en: 'Tap Save Boundary', ur: 'Save Boundary دبائیں' },
        detail: {
          en: 'Press the green Save button at the top or bottom. Your border now appears on the front page and stays saved forever.',
          ur: 'اوپر یا نیچے سبز Save Boundary بٹن دبائیں۔ حد فرنٹ پیج پر لگ کر ہمیشہ محفوظ ہو جائے گی۔',
        },
        badge: { en: 'Important', ur: 'ضروری' },
      },
    ],
    tip: {
      en: 'If you tap X before saving, the app reminds you with Save & Close so your work is never lost.',
      ur: 'سیو کیے بغیر X دبانے پر ایپ Save & Close کا آپشن دیتی ہے تاکہ محنت ضائع نہ ہو۔',
    },
    actionLabel: { en: 'Open Board Boundary', ur: 'بورڈ باؤنڈری کھولیں' },
    boardTabTarget: 'boundary_modal',
    keywords: [
      'board boundary', 'boundary', 'border', 'limit', 'save boundary', 'polygon', 'map boundary', 'jurisdiction',
      'باؤنڈری', 'حدود', 'حد', 'سیو', 'محفوظ', 'گوگل میپ', 'بورڈ میپ', 'ایریا',
      'boundry', 'hadood', 'hudood', 'save kaise', 'map pe',
    ],
  },
  {
    id: 'board-clubs',
    scope: 'board',
    category: 'clubs_players',
    icon: 'shield',
    accent: 'from-emerald-500 to-teal-300',
    accentHex: '#14b8a6',
    whoCanUse: { en: 'App Admin (View: Everyone)', ur: 'رجسٹریشن: ایپ ایڈمن (دیکھنا: سب)' },
    title: {
      en: 'Register & Manage Clubs',
      ur: 'کلب رجسٹر اور منظم کریں',
    },
    tagline: {
      en: 'Add a club in 20 seconds with just 4 simple fields.',
      ur: 'صرف 4 آسان خانے بھر کر 20 سیکنڈ میں کلب رجسٹر کریں۔',
    },
    summary: {
      en: 'Keep every club record super simple: Club Name, Captain Name, Captain Mobile, and Club Area with optional GPS pin.',
      ur: 'اب کلب فارم بالکل مختصر ہے: کلب کا نام، کپتان کا نام، کپتان موبائل نمبر اور کلب کی لوکیشن۔',
    },
    steps: [
      {
        title: { en: 'Open Registered Teams', ur: 'Registered Teams کھولیں' },
        detail: {
          en: 'Tap the Registered Teams tab and press Register Team.',
          ur: 'Registered Teams ٹیب پر جائیں اور Register Team بٹن دبائیں۔',
        },
      },
      {
        title: { en: 'Fill 4 Simple Fields', ur: '4 سادہ معلومات لکھیں' },
        detail: {
          en: 'Type Club Name, Captain Name, Captain Mobile, and the area where the club is located.',
          ur: 'کلب نام، کپتان نام، کپتان موبائل نمبر اور کلب کس جگہ ہے بس یہ درج کریں۔',
        },
      },
      {
        title: { en: 'Pin Club Location', ur: 'کلب کی لوکیشن پن کریں' },
        detail: {
          en: 'Paste a Google Maps/WhatsApp link or tap GPS so the club shows on the Board Area Map.',
          ur: 'وٹس ایپ/گوگل میپ لنک پیسٹ کریں یا GPS دبائیں تاکہ کلب میپ پر اصل جگہ نظر آئے۔',
        },
      },
      {
        title: { en: 'Active / Move Clubs', ur: 'ایکٹیو یا دوسرے بورڈ میں منتقل کریں' },
        detail: {
          en: 'App Admin can activate/deactivate clubs or use Cut & Move Clubs to shift teams between boards.',
          ur: 'ایڈمن کلب کو Active/Deactive کر سکتا ہے یا Cut & Move سے دوسرے بورڈ میں منتقل کر سکتا ہے۔',
        },
      },
    ],
    tip: {
      en: 'Private captain mobile numbers stay locked and hidden from public visitors automatically.',
      ur: 'کپتان کا موبائل نمبر عام وزیٹرز سے خودکار طور پر چھپا رہتا ہے۔',
    },
    actionLabel: { en: 'Go to Registered Teams', ur: 'کلبز ٹیب کھولیں' },
    boardTabTarget: 'teams',
    keywords: [
      'club', 'team', 'register team', 'register club', 'captain', 'move club', 'cut move', 'activate', 'deactivate',
      'کلب', 'ٹیم', 'رجسٹر', 'کپتان', 'منتقل', 'کلب کیسے', 'ٹیم کیسے',
      'team register', 'club add', 'captain mobile',
    ],
  },
  {
    id: 'board-club-ranges',
    scope: 'board',
    category: 'maps',
    icon: 'pentagon',
    accent: 'from-cyan-400 to-blue-500',
    accentHex: '#06b6d4',
    whoCanUse: { en: 'App Admin & Board Officials', ur: 'ایپ ایڈمن اور بورڈ آفیشلز' },
    title: {
      en: 'Club Boundary / Range',
      ur: 'کلب کی حدود یا رینج',
    },
    tagline: {
      en: 'Give each club its own colorful range inside the board.',
      ur: 'بورڈ کے اندر ہر کلب کی اپنی رنگین حد اور رینج واضح کریں۔',
    },
    summary: {
      en: 'Multiple clubs can exist inside one board boundary — even overlapping! Distinct colors and labels keep every club crystal clear.',
      ur: 'ایک بورڈ کے اندر جتنے چاہیں کلب ہو سکتے ہیں، حدود آپس میں ملیں تو بھی کوئی مسئلہ نہیں — ہر کلب اپنے الگ رنگ سے صاف دکھتا ہے۔',
    },
    steps: [
      {
        title: { en: 'Tap Set Range on Any Club', ur: 'کسی بھی کلب پر Set Range دبائیں' },
        detail: {
          en: 'Find Set Range inside Registered Teams cards, the Area Map pin popup, or the directory list.',
          ur: 'Registered Teams کارڈ، ایریا میپ پن، یا لسٹ میں سے Set Range / Range بٹن دبائیں۔',
        },
      },
      {
        title: { en: 'Quick Ring (Super Easy!)', ur: 'Quick Ring (سب سے آسان!)' },
        detail: {
          en: 'Drag the center pin and pick a radius button like 0.5 km, 1 km, 2 km, 3 km, or 5 km.',
          ur: 'سینٹر پن رکھیں اور 0.5 سے 15 کلومیٹر تک کوئی بھی ریڈیئس منتخب کریں۔',
        },
        badge: { en: 'Fastest', ur: 'تیز ترین' },
      },
      {
        title: { en: 'Or Custom Lines', ur: 'یا Custom Lines بنائیں' },
        detail: {
          en: 'Switch to Custom Lines to tap exact street corners and shape the exact club area.',
          ur: 'Custom Lines پر جا کر گلی یا گراؤنڈ کے حساب سے اصل کونوں پر پوائنٹ لگائیں۔',
        },
      },
      {
        title: { en: 'Pick Color & Save Range', ur: 'رنگ چنیں اور محفوظ کریں' },
        detail: {
          en: 'Choose a bright color so neighboring clubs stand out clearly, then tap Save Club Boundary.',
          ur: 'الگ روشن رنگ منتخب کریں اور Save Club Boundary دبائیں۔ یہ تمام میپس پر نظر آئے گا۔',
        },
      },
    ],
    tip: {
      en: 'Use the Club Ranges toggle on any map to quickly hide or show all club borders together.',
      ur: 'میپ پر Club Ranges بٹن دبا کر سب کلبز کی حدود ایک کلک میں دکھا یا چھپا سکتے ہیں۔',
    },
    actionLabel: { en: 'Open Area Map', ur: 'ایریا میپ کھولیں' },
    boardTabTarget: 'map',
    keywords: [
      'club boundary', 'club range', 'range', 'radius', 'quick ring', 'custom lines', 'overlap', 'color', 'set range',
      'کلب باؤنڈری', 'کلب رینج', 'رینج', 'دائرہ', 'رنگ', 'کلب کی حدود',
      'club ki had', 'range kaise', 'ring',
    ],
  },
  {
    id: 'board-players',
    scope: 'board',
    category: 'clubs_players',
    icon: 'user_check',
    accent: 'from-teal-400 to-emerald-400',
    accentHex: '#2dd4bf',
    whoCanUse: { en: 'App Admin (View: Everyone)', ur: 'تبدیلیاں: ایپ ایڈمن (دیکھنا: سب)' },
    title: {
      en: 'Players & Home Location Pins',
      ur: 'کھلاڑی اور گھر کی لوکیشن',
    },
    tagline: {
      en: 'Quick player signup with optional photo and live home pin.',
      ur: 'بغیر تصویر کے بھی کھلاڑی رجسٹر کریں اور گھر کا میپ پن لگائیں۔',
    },
    summary: {
      en: 'Register players fast without uploading a photo. Admins can add/update the photo later and attach a real WhatsApp/Google Maps home link.',
      ur: 'کھلاڑی کی رجسٹریشن بغیر تصویر کے بھی مکمل ہو جاتی ہے، بعد میں ایڈمن تصویر لگا سکتا ہے، اور کھلاڑی کے گھر کی لوکیشن کلب پیج اور میپ پر نظر آتی ہے۔',
    },
    steps: [
      {
        title: { en: 'Open Players Registration', ur: 'Players Registration کھولیں' },
        detail: {
          en: 'Choose the Players tab and tap Register Player to open the short form.',
          ur: 'Players ٹیب پر جائیں اور Register Player دبا کر مختصر فارم کھولیں۔',
        },
      },
      {
        title: { en: 'Photo is Optional', ur: 'تصویر اختیاری ہے' },
        detail: {
          en: 'You can save right away without a photo. Only App Admin can upload or change the photo later.',
          ur: 'بغیر تصویر کے بھی محفوظ کر دیں۔ تصویر بعد میں صرف ایپ ایڈمن ہی اپڈیٹ کر سکتا ہے۔',
        },
      },
      {
        title: { en: 'Add Home Location Link', ur: 'گھر کی لوکیشن شامل کریں' },
        detail: {
          en: 'Paste a WhatsApp live/current location link or address so anyone can open it on Google Maps.',
          ur: 'وٹس ایپ لائیو یا کرنٹ لوکیشن لنک ڈالیں تاکہ کلب پیج پر گوگل میپ لنک صاف نظر آئے۔',
        },
        badge: { en: 'Live Map', ur: 'گوگل میپ' },
      },
    ],
    tip: {
      en: 'Player CNIC and phone numbers are automatically masked for public users to protect privacy.',
      ur: 'کھلاڑی کا شناختی کارڈ اور فون نمبر پبلک یوزرز سے خودکار طریقے سے محفوظ رکھا جاتا ہے۔',
    },
    actionLabel: { en: 'Open Players Tab', ur: 'کھلاڑی ٹیب کھولیں' },
    boardTabTarget: 'players',
    keywords: [
      'player', 'register player', 'photo', 'optional photo', 'home location', 'whatsapp location', 'address', 'cnic', 'squad',
      'کھلاڑی', 'پلیئر', 'تصویر', 'بغیر تصویر', 'گھر کی لوکیشن', 'وٹس ایپ', 'ایڈریس',
      'player register', 'tasveer', 'photo update', 'home pin',
    ],
  },
  {
    id: 'board-area-map',
    scope: 'board',
    category: 'maps',
    icon: 'map',
    accent: 'from-sky-400 to-emerald-400',
    accentHex: '#38bdf8',
    whoCanUse: { en: 'Everyone', ur: 'ہر یوزر کے لیے' },
    title: {
      en: 'Live Area Map (All Together)',
      ur: 'لائیو ایریا میپ (سب ایک ساتھ)',
    },
    tagline: {
      en: 'See every club, club range, and player home on one map.',
      ur: 'ایک ہی گوگل میپ پر تمام کلب، ان کی حدود اور کھلاڑیوں کے گھر دیکھیں۔',
    },
    summary: {
      en: 'Real saved GPS pins and boundaries appear together in Map or Satellite view — zero fake locations.',
      ur: 'اس میپ پر کوئی فرضی حد نہیں ہوتی، صرف اصل محفوظ کلبز، رینجز اور کھلاڑیوں کی لوکیشنز دکھتی ہیں۔',
    },
    steps: [
      {
        title: { en: 'Filter by One Club or All', ur: 'سب یا ایک کلب منتخب کریں' },
        detail: {
          en: 'Tap any club pill at the top to zoom straight onto that club and its players.',
          ur: 'اوپر کسی بھی کلب کے نام پر ٹیپ کریں تاکہ صرف اس کلب اور اس کے کھلاڑیوں کا ایریا نظر آئے۔',
        },
      },
      {
        title: { en: 'Switch Map or Satellite', ur: 'Map یا Satellite بدلیں' },
        detail: {
          en: 'Use the toolbar to toggle between road map, satellite view, and hybrid labels.',
          ur: 'ٹول بار سے سڑکوں والا Map یا Satellite منظر آسانی سے تبدیل کریں۔',
        },
      },
      {
        title: { en: 'Tap Any Pin for Details', ur: 'پن پر کلک کر کے تفصیل دیکھیں' },
        detail: {
          en: 'See club/player info, open directly in Google Maps, or edit club range (Admin/Officials).',
          ur: 'کسی بھی پن پر ٹیپ کر کے گوگل میپ میں کھولیں، پروفائل دیکھیں یا کلب رینج سیٹ کریں۔',
        },
      },
    ],
    tip: {
      en: 'Tap Fit All Pins anytime to bring every club and player neatly back inside the screen.',
      ur: 'اگر میپ زوم ہو جائے تو Fit All Pins دبا کر سب کچھ دوبارہ ایک ساتھ دیکھیں۔',
    },
    actionLabel: { en: 'Open Area Map', ur: 'ایریا میپ دیکھیں' },
    boardTabTarget: 'map',
    keywords: [
      'area map', 'live map', 'google map', 'satellite', 'pins', 'location', 'fit all', 'filter club',
      'ایریا میپ', 'میپ', 'سیٹلائٹ', 'پن', 'لوکیشن', 'تمام کھلاڑی',
      'area map kaise', 'google maps',
    ],
  },
  {
    id: 'board-officials',
    scope: 'board',
    category: 'officials',
    icon: 'shield',
    accent: 'from-indigo-400 to-cyan-400',
    accentHex: '#6366f1',
    whoCanUse: { en: 'Appoint: App Admin Only', ur: 'نامزدگی: صرف ایپ ایڈمن' },
    title: {
      en: 'Board Officials & Appointments',
      ur: 'بورڈ آفیشلز اور نامزدگی',
    },
    tagline: {
      en: 'Turn regular app users into trusted board officials.',
      ur: 'عام یوزرز کو اپنے بورڈ کے بااختیار آفیشلز نامزد کریں۔',
    },
    summary: {
      en: 'Once appointed, an active Board Official can manage board boundaries, club ranges, match scheduling, live scoring, and scoring links.',
      ur: 'نامزد شدہ آفیشل بورڈ باؤنڈری، کلب رینجز، میچ شیڈول، سکورنگ اور سکورنگ لنک شئیر کرنے کا کام کر سکتا ہے۔',
    },
    steps: [
      {
        title: { en: 'Open Board Officials Tab', ur: 'Board Officials ٹیب کھولیں' },
        detail: {
          en: 'See the full committee hierarchy and which officials have active user access.',
          ur: 'یہاں بورڈ کے تمام عہدیدار اور ان کے ایکٹیو اختیارات نظر آتے ہیں۔',
        },
      },
      {
        title: { en: 'Appoint a Regular User', ur: 'عام یوزر کو آفیشل بنائیں' },
        detail: {
          en: 'App Admin taps Appoint User, chooses a registered user, sets their role, and enables access.',
          ur: 'ایپ ایڈمن Appoint User دبا کر کسی بھی رجسٹرڈ یوزر کو عہدہ دے کر آفیشل نامزد کر سکتا ہے۔',
        },
        badge: { en: 'Admin Only', ur: 'صرف ایڈمن' },
      },
      {
        title: { en: 'What Officials Can Do', ur: 'آفیشل کیا کر سکتا ہے؟' },
        detail: {
          en: 'Set board boundary, set club ranges, schedule matches, score matches, and share scoring links.',
          ur: 'بورڈ اور کلب باؤنڈری، میچ شیڈول، لائیو سکورنگ اور کسی کے ساتھ سکورنگ لنک شئیر کرنا۔',
        },
      },
    ],
    tip: {
      en: 'Officials still CANNOT edit completed matches or delete any match — those powers stay with App Admin.',
      ur: 'آفیشلز مکمل ہو چکے میچ میں تبدیلی یا کوئی میچ ڈیلیٹ نہیں کر سکتے — یہ صرف ایڈمن کے پاس ہے۔',
    },
    actionLabel: { en: 'Open Officials Tab', ur: 'آفیشلز ٹیب کھولیں' },
    boardTabTarget: 'officials',
    keywords: [
      'official', 'board official', 'appoint', 'nominate', 'designation', 'president', 'chairman', 'role', 'permission',
      'آفیشل', 'نامزد', 'عہدیدار', 'اختیارات', 'مقرر', 'چیئرمین', 'صدر',
      'official kaise', 'appoint user', 'board official power',
    ],
  },
  {
    id: 'board-matches',
    scope: 'board',
    category: 'matches',
    icon: 'radio',
    accent: 'from-rose-500 to-orange-400',
    accentHex: '#f43f5e',
    whoCanUse: { en: 'App Admin & Board Officials', ur: 'ایپ ایڈمن اور بورڈ آفیشلز' },
    title: {
      en: 'Schedule & Score Board Matches',
      ur: 'بورڈ میچ شیڈول اور سکورنگ',
    },
    tagline: {
      en: 'Schedule official fixtures and score every ball live.',
      ur: 'بورڈ کے میچ شیڈول کریں اور ہر گیند کی لائیو سکورنگ کریں۔',
    },
    summary: {
      en: 'Both App Admins and appointed Board Officials can create matches inside the board and run full live ball-by-ball scoring.',
      ur: 'ایپ ایڈمن اور بورڈ آفیشلز دونوں بورڈ میں میچ بنا سکتے ہیں اور براہ راست لائیو سکورنگ کر سکتے ہیں۔',
    },
    steps: [
      {
        title: { en: 'Tap Schedule Board Match', ur: 'Schedule Board Match دبائیں' },
        detail: {
          en: 'Open Matches & Scoring, pick two registered clubs, overs, ball type, ground, date, and time.',
          ur: 'Matches & Scoring میں جا کر دو رجسٹرڈ کلبز، اوورز، بال ٹائپ، گراؤنڈ، تاریخ اور وقت منتخب کریں۔',
        },
      },
      {
        title: { en: 'Tap Start Scoring', ur: 'Start Scoring شروع کریں' },
        detail: {
          en: 'When match time comes, tap Start Scoring to enter toss decision, openers, and score ball by ball.',
          ur: 'میچ کے وقت Start Scoring دبا کر ٹاس، اوپنرز اور بال بائی بال سکورنگ شروع کریں۔',
        },
      },
      {
        title: { en: 'Live Scorecard for Fans', ur: 'شائقین کے لیے لائیو سکور کارڈ' },
        detail: {
          en: 'Everyone visiting the board sees live scores, overs, and full scorecards automatically.',
          ur: 'بورڈ وزٹ کرنے والے تمام صارفین لائیو سکور اور مکمل سکور کارڈ خودکار طور پر دیکھ سکتے ہیں۔',
        },
      },
    ],
    tip: {
      en: 'Every match auto-updates board points and standings when linked to a competition!',
      ur: 'ٹورنامنٹ یا لیگ سے جڑا میچ مکمل ہوتے ہی پوائنٹس ٹیبل خود اپڈیٹ ہو جاتا ہے!',
    },
    actionLabel: { en: 'Open Matches & Scoring', ur: 'میچز اور سکورنگ کھولیں' },
    boardTabTarget: 'matches',
    keywords: [
      'schedule match', 'board match', 'create match', 'start scoring', 'score match', 'live score', 'fixture',
      'شیڈول', 'میچ بنائیں', 'سکورنگ', 'لائیو سکور', 'میچ شروع',
      'match schedule', 'scoring kaise', 'board match',
    ],
  },
  {
    id: 'board-share-scorer',
    scope: 'board',
    category: 'matches',
    icon: 'share',
    accent: 'from-violet-500 to-cyan-400',
    accentHex: '#8b5cf6',
    whoCanUse: { en: 'App Admin & Board Officials', ur: 'ایپ ایڈمن اور بورڈ آفیشلز' },
    title: {
      en: 'Share Scoring Link With Anyone',
      ur: 'کسی سے بھی سکورنگ کروانے کا لنک',
    },
    tagline: {
      en: 'Let a friend or ground scorer update the live match safely.',
      ur: 'اپنے دوست یا گراؤنڈ سکورر کو لنک بھیج کر لائیو سکورنگ کروائیں۔',
    },
    summary: {
      en: 'You do not have to score alone! Send a special scorer link over WhatsApp so someone else can score that one match live.',
      ur: 'ضروری نہیں کہ سکورنگ آپ خود ہی کریں! ایک محفوظ لنک شئیر کریں اور کسی بھی شخص سے صرف اس میچ کی سکورنگ کروائیں۔',
    },
    steps: [
      {
        title: { en: 'Tap Share Scorer', ur: 'Share Scorer بٹن دبائیں' },
        detail: {
          en: 'On any live or upcoming board match card, tap the Share Scorer button.',
          ur: 'میچ کارڈ پر موجود Share Scorer بٹن پر کلک کریں۔',
        },
      },
      {
        title: { en: 'Generate & Copy Link', ur: 'لنک بنائیں اور کاپی کریں' },
        detail: {
          en: 'In the Second Scorer tab, generate the secure scoring link and copy or send it via WhatsApp.',
          ur: 'Second Scorer ٹیب میں لنک بنائیں اور کاپی کر کے وٹس ایپ پر بھیج دیں۔',
        },
      },
      {
        title: { en: 'Safe Single-Match Access', ur: 'صرف اسی میچ کا محفوظ اختیار' },
        detail: {
          en: 'That person can ONLY score that one match. They cannot change board settings or delete matches. You can turn off the link anytime.',
          ur: 'وہ شخص صرف اسی میچ کی سکورنگ کر سکے گا۔ جب چاہیں آپ لنک بند بھی کر سکتے ہیں۔',
        },
      },
    ],
    tip: {
      en: 'Once the match finishes, the shared scoring link automatically locks so the result stays safe.',
      ur: 'میچ مکمل ہوتے ہی شئیر کیا گیا لنک خودکار طور پر لاک ہو جاتا ہے۔',
    },
    actionLabel: { en: 'Go to Board Matches', ur: 'میچز پر جائیں' },
    boardTabTarget: 'matches',
    keywords: [
      'share scorer', 'scoring link', 'second scorer', 'share link', 'co scorer', 'invite scorer', 'delegate',
      'لنک شئیر', 'سکورنگ لنک', 'دوسرا سکورر', 'کسی سے سکورنگ', 'شئیر لنک',
      'link share', 'scoring link', 'kisi aur se scoring',
    ],
  },
  {
    id: 'board-match-locks',
    scope: 'board',
    category: 'officials',
    icon: 'lock',
    accent: 'from-amber-400 to-rose-500',
    accentHex: '#f59e0b',
    whoCanUse: { en: 'App Admin Only', ur: 'صرف ایپ ایڈمن' },
    title: {
      en: 'Completed Match Lock & Delete Rule',
      ur: 'مکمل میچ لاک اور ڈیلیٹ کا اصول',
    },
    tagline: {
      en: 'Finished results are protected and safe from mistakes.',
      ur: 'مکمل میچ کے ریکارڈ اور نتائج کو غلطیوں سے محفوظ رکھنے کے اصول۔',
    },
    summary: {
      en: 'To keep official records 100% trustworthy, completed matches lock automatically and match deletion is strictly App Admin only.',
      ur: 'ریکارڈ کی حفاظت کے لیے دو سخت اصول بنائے گئے ہیں جو فرنٹ اینڈ اور سرور دونوں پر لاگو ہیں۔',
    },
    steps: [
      {
        title: { en: 'Completed Matches Lock Automatically', ur: 'مکمل میچ خود لاک ہو جاتا ہے' },
        detail: {
          en: 'As soon as a match is Completed, officials and shared scorers see Admin Locked and cannot change any score or detail.',
          ur: 'میچ مکمل ہوتے ہی Admin Locked لگ جاتا ہے؛ آفیشلز اور سکوررز اس میں کوئی تبدیلی نہیں کر سکتے۔',
        },
        badge: { en: 'Protected', ur: 'محفوظ' },
      },
      {
        title: { en: 'Only App Admin Can Edit Finished Matches', ur: 'تبدیلی صرف ایپ ایڈمن' },
        detail: {
          en: 'If a genuine correction is needed later, only the App Admin can unlock and update a completed match.',
          ur: 'اگر کسی درستگی کی ضرورت ہو تو صرف ایپ ایڈمن ہی مکمل میچ کو اپڈیٹ کر سکتا ہے۔',
        },
      },
      {
        title: { en: 'Delete Match = App Admin Only', ur: 'ڈیلیٹ صرف ایپ ایڈمن' },
        detail: {
          en: 'Nobody else — not general users, scorers, or officials — can delete a match anywhere in the app.',
          ur: 'عام یوزرز، سکوررز یا بورڈ آفیشلز کوئی بھی میچ ڈیلیٹ نہیں کر سکتے — یہ اختیار صرف ایپ ایڈمن کے پاس ہے۔',
        },
      },
    ],
    tip: {
      en: 'Both the buttons and the backend server enforce these locks so records stay 100% secure.',
      ur: 'یہ دونوں اصول اسکرین اور سرور دونوں جگہ سختی سے لاگو ہیں۔',
    },
    actionLabel: { en: 'View Matches Tab', ur: 'میچز دیکھیں' },
    boardTabTarget: 'matches',
    keywords: [
      'lock', 'admin locked', 'completed match', 'edit completed', 'delete match', 'remove match', 'who can delete',
      'لاک', 'مکمل میچ', 'تبدیلی', 'ڈیلیٹ', 'ختم', 'میچ ڈیلیٹ', 'ایڈمن صرف',
      'match delete', 'lock kaise', 'edit match',
    ],
  },
  {
    id: 'board-competitions',
    scope: 'board',
    category: 'competitions',
    icon: 'trophy',
    accent: 'from-amber-300 to-orange-500',
    accentHex: '#f59e0b',
    whoCanUse: { en: 'Manage: Admin • View: Everyone', ur: 'انتظام: ایڈمن • دیکھنا: سب' },
    title: {
      en: 'Competitions, Pools, Standings & Seasons',
      ur: 'ٹورنامنٹس، پولز، پوائنٹس ٹیبل اور سیزنز',
    },
    tagline: {
      en: 'Run full tournaments with automatic tables and NRR.',
      ur: 'گروپس، خودکار پوائنٹس ٹیبل اور سالانہ رینکنگ کے ساتھ ٹورنامنٹ چلائیں۔',
    },
    summary: {
      en: 'Group clubs into Pools, schedule tournaments inside Seasons, and watch Points Table & Net Run Rate update automatically.',
      ur: 'کلبز کو پولز میں بانٹیں، سیزنز بنائیں اور ہر میچ کے ساتھ پوائنٹس ٹیبل اور رینکنگ خودکار طور پر دیکھیں۔',
    },
    steps: [
      {
        title: { en: 'Create a Competition', ur: 'ٹورنامنٹ / لیگ بنائیں' },
        detail: {
          en: 'In Competitions, set name, overs, ball type, points rule, and select participating clubs.',
          ur: 'Competitions میں نام، اوورز، بال ٹائپ، پوائنٹس اصول اور حصہ لینے والے کلبز منتخب کریں۔',
        },
      },
      {
        title: { en: 'Organize Pools / Groups', ur: 'پولز / گروپس بنائیں' },
        detail: {
          en: 'Use the Pools tab to split teams cleanly into Pool A, Pool B, Group C, etc.',
          ur: 'Pools / Groups ٹیب سے ٹیموں کو Pool A، Pool B وغیرہ میں تقسیم کریں۔',
        },
      },
      {
        title: { en: 'Automatic Points & Seasons', ur: 'خودکار پوائنٹس اور سالانہ سیزنز' },
        detail: {
          en: 'View Wins, Losses, Points, and NRR in Standings, and track yearly history in Seasons & Rankings.',
          ur: 'Standings میں جیت، ہار، پوائنٹس اور NRR دیکھیں اور Seasons ٹیب میں سالانہ رینکنگ محفوظ رکھیں۔',
        },
      },
    ],
    tip: {
      en: 'Tap any competition name inside Pools or Standings to jump right to its live table!',
      ur: 'کسی بھی ٹورنامنٹ پر کلک کر کے براہ راست اس کا پوائنٹس ٹیبل دیکھ سکتے ہیں۔',
    },
    actionLabel: { en: 'Open Competitions', ur: 'ٹورنامنٹس کھولیں' },
    boardTabTarget: 'competitions',
    keywords: [
      'competition', 'pool', 'group', 'points table', 'standings', 'nrr', 'season', 'ranking', 'leaderboard',
      'ٹورنامنٹ', 'پول', 'گروپ', 'پوائنٹس ٹیبل', 'سیزن', 'رینکنگ', 'پوزیشن',
      'points table', 'pool kaise', 'standing',
    ],
  },

  // ======================== GENERAL APP CHAPTERS (CHATBOT LINKED) ========================
  {
    id: 'app-navigation',
    scope: 'app',
    category: 'app_core',
    icon: 'sparkles',
    accent: 'from-indigo-500 to-cyan-400',
    accentHex: '#6366f1',
    whoCanUse: { en: 'Everyone', ur: 'ہر یوزر کے لیے' },
    title: {
      en: 'Home Screen & Smart Navigation',
      ur: 'ہوم اسکرین اور آسان نیویگیشن',
    },
    tagline: {
      en: 'Find every part of CricSphere in one tap.',
      ur: 'ایپ کا ہر فیچر ایک ہی ٹیپ پر حاصل کریں۔',
    },
    summary: {
      en: 'Clean smart tabs stay subtle until you need them, with a 3D Back button on every inner screen.',
      ur: 'ہوم اسکرین پر سمارٹ ٹرانسپیرنٹ ٹیبز، لائیو سلائیڈز اور ہر پیج پر واپس جانے کے لیے 3D Back بٹن موجود ہے۔',
    },
    steps: [
      {
        title: { en: 'Main Tabs Bar', ur: 'مرکزی ٹیب بار' },
        detail: {
          en: 'Switch between Home, Matches, Leagues, My Cricket, and More (Cricket Boards, Training, Sponsors).',
          ur: 'Home، Matches، Leagues، My Cricket اور More (بورڈز، ٹریننگ، ایڈز) میں آسانی سے جائیں۔',
        },
      },
      {
        title: { en: 'Home Showcase Slides', ur: 'ہوم سلائیڈر' },
        detail: {
          en: 'Swipe animated slides showing Cricket Boards, Top Performers, and Officials by rank.',
          ur: 'اینیمیٹڈ سلائیڈز پر بورڈز، ٹاپ کھلاڑی اور عہدیدار رینکنگ کے ساتھ دیکھیں۔',
        },
      },
      {
        title: { en: '3D Back Button', ur: '3D Back بٹن' },
        detail: {
          en: 'Every inside screen has a bright 3D Back button at the top-left to go right back.',
          ur: 'ہر اندرونی صفحے پر اوپر بائیں جانب 3D Back بٹن دبا کر فوراً پچھلی اسکرین پر جائیں۔',
        },
      },
    ],
    tip: {
      en: 'Tap Help · مدد on the left edge anytime to pull up a visual slide card for any feature!',
      ur: 'کسی بھی وقت بائیں طرف موجود Help · مدد دبا کر کسی بھی فیچر کی آسان پریزینٹیشن دیکھیں!',
    },
    keywords: [
      'home', 'navigation', 'menu', 'tabs', 'back button', 'more menu', 'app overview', 'features', 'all features',
      'ہوم', 'مینو', 'ٹیبز', 'بیک بٹن', 'تمام فیچرز', 'ایپ کا استعمال', 'پوری ایپ',
      'home screen', 'smart tabs', 'features batao',
    ],
  },
  {
    id: 'app-signup-roles',
    scope: 'app',
    category: 'app_core',
    icon: 'users',
    accent: 'from-emerald-400 to-indigo-400',
    accentHex: '#34d399',
    whoCanUse: { en: 'Everyone', ur: 'ہر یوزر کے لیے' },
    title: {
      en: 'Quick Sign Up & User Roles',
      ur: 'سائن اپ اور یوزر رولز',
    },
    tagline: {
      en: 'Browse freely or join in 1 step with just your name.',
      ur: 'بغیر لاگ ان سب دیکھیں یا صرف نام لکھ کر سائن اپ کریں۔',
    },
    summary: {
      en: 'Three clear access levels keep the app easy for fans and completely secure for administrators.',
      ur: 'تین واضح رولز ایپ کو ہر یوزر کے لیے آسان اور ایڈمن کے لیے مکمل محفوظ رکھتے ہیں۔',
    },
    steps: [
      {
        title: { en: '1-Step Sign Up', ur: '1 کلک سائن اپ' },
        detail: {
          en: 'Tap Sign Up / Login at the top and enter your name — works online and offline!',
          ur: 'اوپر Sign Up / Login دبا کر صرف اپنا نام درج کریں — آن لائن اور آف لائن دونوں میں چلتا ہے۔',
        },
      },
      {
        title: { en: 'Board Official', ur: 'بورڈ آفیشل' },
        detail: {
          en: 'Appointed by App Admin to set board/club boundaries, schedule matches, score, and share scorer links.',
          ur: 'ایپ ایڈمن کے مقرر کردہ آفیشل جو حدود، میچ شیڈول، سکورنگ اور لنک شئیرنگ سنبھالتے ہیں۔',
        },
      },
      {
        title: { en: 'App Admin', ur: 'ایپ ایڈمن' },
        detail: {
          en: 'Full control over settings, traffic analytics, editing completed matches, appointing officials, and deleting matches.',
          ur: 'ایپ سیٹنگز، ٹریفک اینالٹکس، مکمل میچ میں تبدیلی، آفیشل نامزدگی اور میچ ڈیلیٹ کا مکمل اختیار۔',
        },
      },
    ],
    tip: {
      en: 'Viewers never need an account just to watch live scores, maps, boards, or scorecards.',
      ur: 'لائیو سکور، میپس، بورڈز اور سکور کارڈ دیکھنے کے لیے لاگ ان کی ضرورت نہیں۔',
    },
    keywords: [
      'sign up', 'signup', 'login', 'account', 'role', 'roles', 'guest', 'admin', 'permission',
      'سائن اپ', 'لاگ ان', 'اکاؤنٹ', 'رول', 'ایڈمن', 'اجازت',
      'login kaise', 'account kaise',
    ],
  },
  {
    id: 'app-live-scoring',
    scope: 'app',
    category: 'matches',
    icon: 'radio',
    accent: 'from-rose-500 to-amber-400',
    accentHex: '#f43f5e',
    whoCanUse: { en: 'Match Owner / Official / Shared Scorer', ur: 'میچ اونر / آفیشل / شئیرڈ سکورر' },
    title: {
      en: 'Quick Match & Live Ball-by-Ball Scoring',
      ur: 'نیا میچ اور بال بائی بال سکورنگ',
    },
    tagline: {
      en: 'Tap runs, extras, wickets, or Undo in one thumb tap.',
      ur: 'صرف ایک انگلی کے ٹیپ سے رنز، وائیڈ، وکٹ اور Undo کنٹرول کریں۔',
    },
    summary: {
      en: 'Start any T20, ODI, T10, Box Cricket, or custom overs match and score effortlessly even without internet.',
      ur: 'T20، ODI، T10 یا اپنی مرضی کے اوورز کا میچ شروع کریں اور ہر بال آسانی سے درج کریں۔',
    },
    steps: [
      {
        title: { en: 'Create Match', ur: 'میچ بنائیں' },
        detail: {
          en: 'Open Matches → New Match → pick teams, overs, toss winner, and opening batters/bowler.',
          ur: 'Matches → New Match کھولیں، ٹیمیں، اوورز، ٹاس اور اوپننگ کھلاڑی منتخب کریں۔',
        },
      },
      {
        title: { en: 'Tap Balls Live', ur: 'ہر گیند درج کریں' },
        detail: {
          en: 'Use big buttons for 0, 1, 2, 3, 4, 6, Wide, No-Ball, Bye, Leg-Bye, and Wicket.',
          ur: 'بڑے بٹنز سے 0-6 رنز، وائیڈ، نو بال، بائی، لیگ بائی اور وکٹ درج کریں۔',
        },
      },
      {
        title: { en: 'Undo Anytime', ur: 'غلطی ہو تو Undo' },
        detail: {
          en: 'Made a mistake? Tap Undo Last Ball to reverse it instantly — even swap strike or change bowler.',
          ur: 'غلطی ہونے پر Undo Last Ball دبائیں اور فوراً درست کریں، سٹرائیک اور بولر بھی بدلیں۔',
        },
      },
    ],
    tip: {
      en: 'When the match ends, scores save safely and completed matches lock for everyone except App Admin.',
      ur: 'میچ ختم ہوتے ہی نتیجہ محفوظ ہو جاتا ہے اور ایپ ایڈمن کے علاوہ لاک رہتا ہے۔',
    },
    keywords: [
      'new match', 'live scoring', 'ball by ball', 'undo', 'wicket', 'wide', 'no ball', 'start match', 'runs',
      'لائیو میچ', 'نیا میچ', 'بال بائی بال', 'سکور', 'وکٹ', 'وائیڈ', 'نو بال', 'ان ڈو',
      'score kaise', 'match shuru',
    ],
  },
  {
    id: 'app-scorecard-share',
    scope: 'app',
    category: 'matches',
    icon: 'file_text',
    accent: 'from-cyan-400 to-emerald-400',
    accentHex: '#06b6d4',
    whoCanUse: { en: 'Everyone', ur: 'ہر یوزر کے لیے' },
    title: {
      en: 'Scorecard, PDF & Image Share',
      ur: 'سکور کارڈ، PDF اور تصویر شئیرنگ',
    },
    tagline: {
      en: 'Download crisp PDFs or WhatsApp PNG images in 1 tap.',
      ur: 'پورا سکور کارڈ ایک کلک میں PDF یا تصویر (PNG) میں شئیر کریں۔',
    },
    summary: {
      en: 'See both innings, batting, bowling, extras, fall of wickets, and match summary cleanly on one single screen.',
      ur: 'ایک ہی اسکرین پر دونوں اننگز، بیٹنگ، بولنگ، ایکسٹراز، فال آف وکٹس اور نتیجہ صاف دیکھیں۔',
    },
    steps: [
      {
        title: { en: 'Open Match Scorecard', ur: 'سکور کارڈ کھولیں' },
        detail: {
          en: 'Tap any match in Matches or Board Matches and switch to the Scorecard view.',
          ur: 'کسی بھی میچ پر کلک کر کے Scorecard ویو منتخب کریں۔',
        },
      },
      {
        title: { en: 'Export PDF or PNG', ur: 'PDF یا تصویر ڈاؤن لوڈ کریں' },
        detail: {
          en: 'Tap Share / Export to save a neat PDF file or PNG image ready for WhatsApp groups.',
          ur: 'Share / Export دبا کر PDF یا صاف تصویر (PNG) وٹس ایپ پر شئیر کریں۔',
        },
      },
    ],
    tip: {
      en: 'You can also copy the public match link so friends watch updates live in their browser!',
      ur: 'پبلک لنک کاپی کر کے دوستوں کو بھیجیں تاکہ وہ لائیو سکور براہ راست دیکھ سکیں!',
    },
    keywords: [
      'scorecard', 'pdf', 'png', 'image', 'export', 'download scorecard', 'whatsapp share',
      'سکور کارڈ', 'پی ڈی ایف', 'تصویر', 'ڈاؤن لوڈ', 'ایکسپورٹ',
      'scorecard pdf', 'image share',
    ],
  },
  {
    id: 'app-leagues',
    scope: 'app',
    category: 'competitions',
    icon: 'trophy',
    accent: 'from-amber-400 to-rose-400',
    accentHex: '#f59e0b',
    whoCanUse: { en: 'Everyone', ur: 'ہر یوزر کے لیے' },
    title: {
      en: 'Tournaments & Multi-Division Leagues',
      ur: 'ٹورنامنٹس اور لیگز',
    },
    tagline: {
      en: 'Build knockouts, pools, auto-fixtures, and live NRR.',
      ur: 'ناک آؤٹ، پولز، خودکار فکسچرز اور لائیو پوائنٹس ٹیبل بنائیں۔',
    },
    summary: {
      en: 'Pick Round Robin or Formula 1/2/3 Knockout brackets and let CricSphere manage fixtures and standings automatically.',
      ur: 'راؤنڈ رابن یا ناک آؤٹ فارمولا چنیں اور میچ شیڈول و پوائنٹس ٹیبل خودکار طور پر چلائیں۔',
    },
    steps: [
      {
        title: { en: 'Open Leagues Tab', ur: 'Leagues ٹیب کھولیں' },
        detail: {
          en: 'Create a new Tournament or League and choose Round Robin, Pool Stage, or Knockout.',
          ur: 'Leagues ٹیب میں نیا ٹورنامنٹ یا لیگ بنائیں اور فارمیٹ منتخب کریں۔',
        },
      },
      {
        title: { en: 'Add Teams & Fixtures', ur: 'ٹیمیں اور فکسچرز بنائیں' },
        detail: {
          en: 'Add your teams and auto-generate fair schedules cleanly.',
          ur: 'ٹیمیں شامل کریں اور خودکار طریقے سے میچ شیڈول تیار کروائیں۔',
        },
      },
      {
        title: { en: 'Live Points & Leaderboards', ur: 'لائیو پوائنٹس اور لیڈر بورڈ' },
        detail: {
          en: 'Wins, NRR, Top Batters, and Top Bowlers update automatically after every match.',
          ur: 'جیت، NRR، ٹاپ بیٹر اور بولر رینکنگ ہر میچ کے بعد خودکار اپڈیٹ ہوتی ہے۔',
        },
      },
    ],
    tip: {
      en: 'Board-linked tournaments automatically display inside the Board Competitions & Standings tabs too!',
      ur: 'بورڈ کے اندر بنے ٹورنامنٹس بورڈ کے Standings ٹیب میں بھی خود نظر آتے ہیں!',
    },
    keywords: [
      'tournament', 'league', 'leagues', 'knockout', 'round robin', 'formula', 'fixtures',
      'لیگ', 'ٹورنامنٹ', 'ناک آؤٹ', 'راؤنڈ رابن', 'فکسچر',
      'tournament kaise', 'league kaise',
    ],
  },
  {
    id: 'app-offline-pwa',
    scope: 'app',
    category: 'app_core',
    icon: 'wifi_off',
    accent: 'from-emerald-400 to-sky-500',
    accentHex: '#10b981',
    whoCanUse: { en: 'Everyone', ur: 'ہر یوزر کے لیے' },
    title: {
      en: 'Offline Mode & Install on Phone',
      ur: 'آف لائن موڈ اور ایپ انسٹال',
    },
    tagline: {
      en: 'Zero internet? Keep scoring — it syncs later automatically!',
      ur: 'انٹرنیٹ بند ہو تب بھی سکورنگ جاری رکھیں — آن لائن پر خود اپلوڈ ہوگا۔',
    },
    summary: {
      en: 'Score matches on distant grounds with no signal, and install CricSphere straight onto your phone home screen.',
      ur: 'کمزور سگنل والے گراؤنڈز پر بھی بلا رکاوٹ کام کریں اور ایپ کو فون کی ہوم اسکرین پر انسٹال کریں۔',
    },
    steps: [
      {
        title: { en: 'Work Without Internet', ur: 'بغیر انٹرنیٹ کام کریں' },
        detail: {
          en: 'Sign ups, live scoring, scorecards, and boards save safely on your device while OFFLINE.',
          ur: 'سائن اپ، سکورنگ، سکور کارڈ اور بورڈز آف لائن رہ کر بھی محفوظ رہتے ہیں۔',
        },
      },
      {
        title: { en: 'Automatic Upload', ur: 'خودکار اپلوڈ' },
        detail: {
          en: 'As soon as signal returns, every queued update syncs automatically (OFFLINE → SYNCING → ONLINE).',
          ur: 'انٹرنیٹ آتے ہی سارا ڈیٹا خودکار طریقے سے سرور پر اپلوڈ ہو جاتا ہے۔',
        },
      },
      {
        title: { en: 'Install App Banner', ur: 'فون میں انسٹال کریں' },
        detail: {
          en: 'Tap Install CricSphere or Add to Home Screen in your browser to launch like a native app.',
          ur: 'براؤزر مینو سے Add to Home Screen دبا کر اسے موبائل ایپ کی طرح استعمال کریں۔',
        },
      },
    ],
    tip: {
      en: 'Even this Help Bot has built-in visual slides that work completely offline!',
      ur: 'اس چیٹ باٹ کی پریزینٹیشن سلائیڈز آف لائن بھی مکمل کام کرتی ہیں!',
    },
    keywords: [
      'offline', 'sync', 'auto upload', 'no internet', 'install', 'pwa', 'home screen',
      'آف لائن', 'انٹرنیٹ', 'اپلوڈ', 'انسٹال', 'سنک',
      'offline kaise', 'install kaise',
    ],
  },
  {
    id: 'app-training-ai',
    scope: 'app',
    category: 'app_core',
    icon: 'dumbbell',
    accent: 'from-purple-500 to-pink-400',
    accentHex: '#a855f7',
    whoCanUse: { en: 'Everyone', ur: 'ہر یوزر کے لیے' },
    title: {
      en: 'Training, Plans, AI Coach & Sponsors',
      ur: 'ٹریننگ، پلانز، AI کوچ اور اسپانسرز',
    },
    tagline: {
      en: 'Improve cricket skills and promote local businesses.',
      ur: 'کھلاڑیوں کی ٹریننگ اور مقامی کاروبار کی تشہیر کے جدید ٹولز۔',
    },
    summary: {
      en: 'Schedule practice sessions, set player targets, get AI biomechanical tips, and submit sponsorship banners from More.',
      ur: 'More مینو میں ٹریننگ سیشن، کھلاڑیوں کے ٹارگٹ، AI کوچ مشورے اور اسپانسر ایڈ حب دستیاب ہیں۔',
    },
    steps: [
      {
        title: { en: 'Training & Plans', ur: 'ٹریننگ اور پلانز' },
        detail: {
          en: 'Open More → Training Sessions or Plans & Targets to track nets, drills, and attendance.',
          ur: 'More سے Training Sessions یا Plans & Targets کھول کر پریکٹس اور حاضری کا ریکارڈ رکھیں۔',
        },
      },
      {
        title: { en: 'AI Coach Tips', ur: 'AI کوچ سے مدد' },
        detail: {
          en: 'Describe a batting or bowling issue to get tailored corrective drills.',
          ur: 'بیٹنگ یا بولنگ کا مسئلہ بتا کر بہتر ڈرلز اور ٹپس حاصل کریں۔',
        },
      },
      {
        title: { en: 'Sponsor & Ad Hub', ur: 'اسپانسر اور ایڈ حب' },
        detail: {
          en: 'Submit business banners to support local cricket inside the app.',
          ur: 'اپنے کاروبار کے بینرز یا اشتہارات جمع کروانے کے لیے Sponsor & Ad Hub استعمال کریں۔',
        },
      },
    ],
    tip: {
      en: 'Ask the Help Bot about any specific tool to jump straight to its guide card.',
      ur: 'کسی بھی خاص ٹول کے بارے میں چیٹ باٹ سے پوچھ کر اس کی سیدھی گائیڈ حاصل کریں۔',
    },
    keywords: [
      'training', 'practice', 'drills', 'plan', 'target', 'ai coach', 'sponsor', 'ad', 'banner',
      'ٹریننگ', 'پریکٹس', 'پلان', 'ٹارگٹ', 'کوچ', 'اسپانسر', 'اشتہار',
      'training kaise', 'sponsor kaise',
    ],
  },
];

export function detectPreferUrdu(query: string, mode: 'auto' | 'ur' | 'en' = 'auto'): boolean {
  if (mode === 'ur') return true;
  if (mode === 'en') return false;
  if (/[\u0600-\u06FF]/.test(query)) return true;
  return /\b(kaise|kesy|kese|kya|kyun|kab|kahan|karein|karen|batao|bataen|shuru|madad|hadood|hudood|boundry|tasveer|istimal|banaye|banao|dikhao|chahie|chahiye)\b/i.test(
    query.toLowerCase()
  );
}

/** Find the best matching presentation slide(s) for a user's question (English, Urdu, or Roman Urdu). */
export function matchPresentationsByQuery(
  query: string,
  options?: { scope?: PresentationScope | 'all'; limit?: number }
): PresentationSlide[] {
  const clean = (query || '').trim().toLowerCase();
  if (!clean) return [];
  const scope = options?.scope || 'all';
  const limit = options?.limit || 2;
  const tokens = clean.split(/[\s,?.!:/\\-]+/).filter((t) => t.length >= 2);

  const candidates =
    scope === 'all' ? PRESENTATION_DECK : PRESENTATION_DECK.filter((s) => s.scope === scope);

  const scored = candidates
    .map((slide) => {
      let score = 0;
      const titleEn = slide.title.en.toLowerCase();
      const titleUr = slide.title.ur.toLowerCase();

      // Exact phrase matches on keywords score highest
      for (const kw of slide.keywords) {
        const k = kw.toLowerCase();
        if (clean === k) score += 18;
        else if (clean.includes(k)) score += k.includes(' ') ? 12 : 6;
      }

      // Title word matches
      for (const tok of tokens) {
        if (titleEn.includes(tok) || titleUr.includes(tok)) score += 4;
      }

      // Small contextual bonus for specific board intent phrases
      if (/board|بورڈ/.test(clean) && slide.scope === 'board') score += 2;
      if (/share.*scor|scor.*link|سکورنگ لنک|لنک شئیر|کسی سے سکورنگ/.test(clean) && slide.id === 'board-share-scorer') {
        score += 14;
      }
      if (/club.*(bound|range|limit)|کلب.*(باؤنڈری|حد|رینج)/.test(clean) && slide.id === 'board-club-ranges') {
        score += 16;
      }
      if (/board.*(bound|limit)|بورڈ.*(باؤنڈری|حد)/.test(clean) && slide.id === 'board-boundary') {
        score += 16;
      }
      if (/delete|ڈیلیٹ|lock|لاک|مکمل میچ/.test(clean) && slide.id === 'board-match-locks') {
        score += 14;
      }
      if (/official|آفیشل|نامزد|appoint/.test(clean) && slide.id === 'board-officials') {
        score += 14;
      }
      if (/player|کھلاڑی|photo|تصویر|home loc/.test(clean) && slide.id === 'board-players') {
        score += 12;
      }

      return { slide, score };
    })
    .filter((entry) => entry.score >= 6)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((e) => e.slide);
}

export function getBoardPresentationDeck(): PresentationSlide[] {
  return PRESENTATION_DECK.filter((s) => s.scope === 'board');
}
