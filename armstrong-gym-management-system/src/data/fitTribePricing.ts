export interface PlanItem {
  group?: 'membership' | 'family' | 'training';
  name: string;
  price: string;
  period: string;
  badge: string;
  badgeColor: string;
  description: string;
  features: string[];
  popular: boolean;
}

export const FIT_TRIBE_CONTACT = '0312 8898198';
export const FIT_TRIBE_WHATSAPP = '923128898198';
export const REGISTRATION_FEE = 5000;

export const MEMBERSHIP_COSTS = {
  Monthly: 5000,
  Quarterly: 15000,
  'Half-Yearly': 25000,
  Yearly: 50000,
} as const;

const goldBadge = 'bg-[#D6AC50] text-[#17120A] border-[#D6AC50]/50';
const neutralBadge = 'bg-white/10 text-white border-white/20';

export const DEFAULT_PLANS: PlanItem[] = [
  {
    name: 'Monthly', price: 'Rs. 5,000', period: '/ month',
    badge: '1 MONTH', badgeColor: neutralBadge, popular: false,
    description: 'A monthly membership option.',
    features: ['Registration fee: Rs. 5,000'],
  },
  {
    name: 'Quarterly', price: 'Rs. 15,000', period: '/ 3 months',
    badge: '3 MONTHS', badgeColor: goldBadge, popular: false,
    description: 'Three months of membership.',
    features: ['Registration free'],
  },
  {
    name: 'Half-Yearly', price: 'Rs. 25,000', period: '/ 6 months',
    badge: '1 MONTH FREE', badgeColor: goldBadge, popular: true,
    description: 'Six-month membership with one month free.',
    features: ['Registration free', '1 month free'],
  },
  {
    name: 'Yearly', price: 'Rs. 50,000', period: '/ year',
    badge: '2 MONTHS FREE', badgeColor: goldBadge, popular: false,
    description: 'Annual membership with two months free.',
    features: ['Registration free', '2 months free'],
  },
];

export const FAMILY_PACKAGES = [
  { name: '2 family members', price: 'Rs. 9,000' },
  { name: '3 family members', price: 'Rs. 12,000' },
  { name: '4 family members', price: 'Rs. 15,000' },
];

export const TRAINING_FEES = [
  { name: 'Personal training', price: 'Rs. 15,000' },
  { name: 'General training', price: 'Rs. 8,000' },
  { name: 'Group class', price: 'Rs. 10,000' },
];
