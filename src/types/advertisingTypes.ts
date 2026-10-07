// ============================================================================
// CRICSPHERE LIVE ADVERTISING CREATIVE MARKETPLACE - TYPES & SCHEMAS
// ============================================================================

export type CreativePurpose = 'BUSINESS' | 'PERSONAL' | 'CRICKET' | 'SPECIAL_OFFER';

export type CreativeCategory =
  // Business
  | 'MY_SHOP'
  | 'MY_RESTAURANT'
  | 'MY_BRAND'
  | 'NEW_PRODUCT'
  | 'NEW_COLLECTION'
  | 'SALE'
  | 'SPECIAL_OFFER'
  | 'CONTACT_WHATSAPP'
  // Personal
  | 'MY_PROFILE'
  | 'BIRTHDAY'
  | 'CONGRATULATIONS'
  | 'ACHIEVEMENT'
  | 'CELEBRATION'
  | 'PERSONAL_MESSAGE'
  | 'SUPPORT_MY_TEAM'
  // Cricket
  | 'TEAM_SPONSOR'
  | 'PLAYER_SPONSOR'
  | 'MATCH_SPONSOR'
  | 'OVER_SPONSOR'
  | 'TOURNAMENT_SPONSOR'
  | 'ACADEMY_PROMOTION'
  // Special
  | 'GRAND_OPENING'
  | 'EID'
  | 'FESTIVAL'
  | 'INDEPENDENCE_DAY'
  | 'LIMITED_OFFER'
  | 'EVENT_PROMOTION';

export type CreativePlacement =
  | 'SCOREBUG_LOWER_STRAP' // Lower Third ticker banner under the scorebug
  | 'OVER_BREAK_SPOTLIGHT' // Centered broadcast card during over change / wicket
  | 'SCOREBOARD_SIDE_BANNER' // Vertical or square pill banner on interactive scoreboards
  | 'GROUND_LED_STRIP' // Full stadium screen banner format
  | 'MILESTONE_CONGRATS'; // Celebration banner triggered during boundaries/fifties

export type CreativeTheme =
  | 'MODERN'
  | 'PREMIUM'
  | 'BOLD'
  | 'ELEGANT'
  | 'SPORTS'
  | 'TRADITIONAL'
  | 'MINIMAL'
  // Legacy theme aliases for backwards compatibility
  | 'PAKISTAN_EMERALD'
  | 'CHAMPIONS_GOLD'
  | 'ROYAL_SAPPHIRE'
  | 'CRIMSON_FLAME'
  | 'NEON_CYBER'
  | 'ELEGANT_WHITE';

export interface CreativeThemeOption {
  id: CreativeTheme;
  name: string;
  nameUrdu: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  gradientClass: string;
  borderClass: string;
  textColor: string;
}

export type OfferDiscountType = 'FREE' | 'DISCOUNT' | 'SPECIAL_PRICE' | 'COIN_PRICE' | 'PERCENTAGE_DISCOUNT';

export type OfferTargetAudience =
  | 'ALL_USERS'
  | 'NEW_USERS'
  | 'VERIFIED_USERS'
  | 'BUSINESS_USERS'
  | 'SELECTED_USERS';

export interface AdOfferPromotion {
  id: string;
  title: string;
  titleUrdu: string;
  description: string;
  templateId?: string; // Optional: applies to specific template or all if undefined
  discountType: OfferDiscountType;
  discountValue: number; // e.g. 100 for FREE (100% off), 50 for 50% off, or fixed coin price
  startDate: string; // ISO string
  endDate: string; // ISO string (authoritative server-side expiration)
  targetAudience: OfferTargetAudience;
  allowedUserIds?: string[];
  active: boolean;
  createdAt: string;
}

// Full 13-state Campaign Engine Lifecycle (Requirement 10)
export type CampaignLifecycleState =
  | 'DRAFT'
  | 'PAYMENT_PENDING'
  | 'PAID'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'QUEUED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'EXPIRED';

export interface AdvertisingCampaign {
  id: string;
  userId: string;
  userEmailOrPhone?: string;
  matchId: string;
  matchTitle?: string;
  templateId: string;
  themeId: CreativeTheme;
  creativeId: string;
  coinOrderId: string;
  
  // Timing & Play-Time Tracking (Requirement 12)
  purchasedDurationSeconds: number; // e.g. 120s (2 minutes)
  scheduledDurationSeconds: number;
  actualPlayDurationSeconds: number;
  remainingDurationSeconds: number;
  numberOfPlays: number;
  campaignStartTime?: string;
  campaignEndTime?: string;
  
  requestedPlacement: CreativePlacement;
  rateCoinsPerMinute: number;
  totalCoinsSpent: number;
  status: CampaignLifecycleState;
  
  // Delivery & Analytics (Requirements 13 & 14)
  failureReason?: string;
  compensatedCoins?: number;
  compensationPolicy?: 'REFUND_COINS' | 'CAMPAIGN_CREDIT';
  estimatedAudienceReach?: number; // Verified match spectator count
  deliveryEvents: Array<{
    timestamp: string;
    action: string;
    durationSeconds: number;
    playedOverNumber?: number;
  }>;
  
  // Creative snapshot to guarantee broadcast layout stability
  creativeSnapshot: {
    businessOrPersonName: string;
    headline: string;
    offerText?: string;
    contactNumber?: string;
    location?: string;
    socialHandle?: string;
    imageUrl?: string;
  };
  
  createdAt: string;
  updatedAt: string;
}

export interface AdvertisingOrder {
  id: string;
  userId: string;
  campaignId: string;
  coinsDeducted: number;
  initialBalance: number;
  finalBalance: number;
  timestamp: string;
  status: 'SUCCESS' | 'FAILED' | 'REFUNDED';
}

export interface CreativeInstance {
  id: string;
  campaignId: string;
  renderedGraphicId?: string;
  format: 'BROADCAST_1080P' | 'MOBILE_SCOREBUG';
  theme: CreativeTheme;
  createdAt: string;
}

export interface BroadcastPlacement {
  id: string;
  campaignId: string;
  matchId: string;
  placementType: CreativePlacement;
  status: 'PENDING' | 'LIVE' | 'COMPLETED' | 'CANCELLED';
  startedAt?: number;
  completedAt?: number;
}

export interface CreativeTemplateSupportedFields {
  hasLogo: boolean;
  logoLabel: string;
  logoLabelUrdu: string;
  hasHeadline: boolean;
  headlinePlaceholder: string;
  headlinePlaceholderUrdu: string;
  headlineMaxLen: number;
  hasOffer: boolean;
  offerPlaceholder: string;
  offerPlaceholderUrdu: string;
  offerMaxLen: number;
  hasContact: boolean;
  contactPlaceholder: string;
  hasLocation: boolean;
  locationPlaceholder: string;
  hasSocial: boolean;
  socialPlaceholder: string;
}

export interface BroadcastSafeSpecs {
  canvasWidth: number;
  canvasHeight: number;
  aspectRatio: number; // e.g. 1 for 1:1, 16/9, 4/1 for ticker
  safeAreaPadding: number;
  maxLogoDimensionPx: number;
  shape: 'square' | 'banner' | 'circle';
}

export interface CreativeTemplate {
  id: string;
  name: string;
  nameUrdu: string;
  purpose: CreativePurpose;
  category: CreativeCategory;
  categoryLabel: string;
  categoryLabelUrdu: string;
  recommendedUse: string;
  recommendedUseUrdu: string;
  placement: CreativePlacement;
  placementLabel: string;
  placementLabelUrdu: string;
  specs: BroadcastSafeSpecs;
  coinPrice: number; // 0 = Free
  pricePKR: number; // Cash PKR equivalent
  availableThemes: CreativeTheme[];
  supportedFields: CreativeTemplateSupportedFields;
  previewBgGradient: string;
  badgeText?: string;
  badgeTextUrdu?: string;
  isFeatured?: boolean;
  displayOrder: number;
  enabled: boolean;
}

export type AdCreativeStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'ACTIVE' | 'EXPIRED' | 'REJECTED';

export interface UserAdCreative {
  id: string;
  userId: string;
  matchId?: string;
  matchTitle?: string;
  templateId: string;
  purpose: CreativePurpose;
  theme: CreativeTheme;
  businessOrPersonName: string;
  headline: string;
  offerText?: string;
  contactNumber?: string;
  location?: string;
  socialHandle?: string;
  imageUrl?: string; // High-quality compressed data URL from UniversalImageUploader
  imageAspectRatio?: number;
  status: AdCreativeStatus;
  coinCost: number;
  durationSeconds: number;
  impressions?: number;
  clicks?: number;
  createdAt: string;
  updatedAt: string;
  safetyFlags?: string[];
  rejectionReason?: string;
}

export interface UserWalletState {
  userId: string;
  coinBalance: number;
  totalCoinsSpent: number;
  totalAdsCreated: number;
  lastRechargedAt?: string;
}

export interface AdAuditLog {
  id: string;
  actionType:
    | 'TEMPLATE_CREATED'
    | 'TEMPLATE_CHANGED'
    | 'PRICE_CHANGED'
    | 'OFFER_CREATED'
    | 'OFFER_ACTIVATED'
    | 'OFFER_EXPIRED'
    | 'CAMPAIGN_CREATED'
    | 'CAMPAIGN_APPROVED'
    | 'CAMPAIGN_REJECTED'
    | 'COINS_CHARGED'
    | 'COINS_REFUNDED'
    | 'GRAPHIC_PLAYED'
    | 'CAMPAIGN_CANCELLED'
    | 'SETTINGS_UPDATED';
  performedBy: string;
  performedByName?: string;
  details: string;
  targetId?: string;
  targetType?: string;
  timestamp: string;
  metadata?: any;
}

export interface AdSystemSettings {
  defaultRateCoinsPerMin: number;
  maxAirtimeSeconds: number;
  autoApproveVerifiedUsers: boolean;
  moderationStrictness: 'STRICT' | 'STANDARD' | 'LENIENT';
  enableLiveMarketplace: boolean;
  autoRefundOnMatchEnd: boolean;
  bannedKeywords: string[];
}

export interface AdminAdvertisingMetrics {
  totalCampaigns: number;
  liveActiveCount: number;
  queuedCount: number;
  pendingReviewsCount: number;
  approvedCount: number;
  completedCount: number;
  rejectedCount: number;
  refundedCount: number;
  totalRevenueCoins: number;
  totalCompensatedCoins: number;
  netRevenueCoins: number;
  totalAirtimeSecondsDelivered: number;
  totalPlaysCount: number;
  activeOffersCount: number;
  totalRegisteredWallets: number;
}
