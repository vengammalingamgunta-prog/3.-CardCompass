export type CardCategory =
  | 'Travel Credit Cards'
  | 'Cashback Credit Cards'
  | 'Rewards Credit Cards'
  | 'Shopping Credit Cards'
  | 'Fuel Credit Cards'
  | 'Lifestyle Credit Cards'
  | 'Dining Credit Cards'
  | 'Lifetime Free Credit Cards';

export interface CreditCard {
  _id: string;
  slug: string;
  bankName: string;
  cardName: string;
  categories: CardCategory[];
  cardGradient: string;
  network: string;
  joiningFee: string;
  annualFee: string;
  annualFeeNumeric: number;
  feeWaiverCondition: string;
  rewardPoints: string;
  cashback: string;
  airportLoungeAccess: string;
  fuelSurchargeWaiver: string;
  shoppingOffers: string;
  travelBenefits: string;
  diningBenefits: string;
  forexMarkup: string;
  eligibility: string;
  minAge?: number;
  maxAge?: number;
  minSalaryText?: string;
  minSalaryNumeric?: number;
  cibilRequirement?: string;
  documentsRequired?: string;
  userCashbackAmount?: number;
  totalCommission?: number;
  affiliateUrl?: string;
  pros: string[];
  cons: string[];
  officialUrl: string;
  lastVerifiedDate: string;
  isLifetimeFree: boolean;
  hasLoungeAccess: boolean;
  matchScore?: number;
  scoreBreakdown?: {
    feeFit: number;
    categoryFit: number;
    loungeAndTravelFit: number;
    cashbackAndShoppingFit: number;
  };
  scoreDisclaimer?: string;
  whyRecommended?: string;
}

export interface CardApplication {
  _id: string;
  card: string;
  cardSlug: string;
  cardName: string;
  bankName: string;
  applicantLabel: string;
  affiliateNetwork: string;
  totalCommission: number;
  userCashbackAmount: number;
  hostProfit: number;
  status: 'Pending' | 'Purchased' | 'Rejected';
  createdAt: string;
}

export interface UserPreferences {
  preferredCategories: string[];
  annualFeePreference: 'Lifetime Free' | 'Below ₹1,000' | '₹1,000–₹3,000' | 'Above ₹3,000' | 'Any';
  monthlySpendRange: string;
  travelFrequency: 'Rarely' | 'Occasional' | 'Frequent';
  shoppingPreference: string;
  loungeAccessNeeded: boolean;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  preferences: UserPreferences;
  savedCards: CreditCard[];
  compareCards?: CreditCard[];
}

export interface ResearchMetadata {
  mode: 'live_ai_web_search' | 'demo_sample_data';
  checkedDate: string;
  sources: string[];
  extractedPreferences?: Record<string, unknown>;
}

export interface ChatMessage {
  _id?: string;
  role: 'user' | 'assistant';
  content: string;
  followUpOptions?: string[];
  recommendations?: CreditCard[];
  researchMetadata?: ResearchMetadata;
  createdAt?: string;
}

export interface Conversation {
  _id: string;
  title: string;
  collectedPreferences: Record<string, unknown>;
  messages: ChatMessage[];
  updatedAt: string;
}
