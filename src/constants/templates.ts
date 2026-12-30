import type { BuiltInTemplate, CardDesignSettings, GeneratorOptions, PackageItem } from '../types/app';

export const BUILT_IN_TEMPLATES: BuiltInTemplate[] = [
  {
    id: 'classic',
    name: 'كلاسيكي اقتصادي',
    description: 'خلفية بيضاء نظيفة بأقل استهلاك للحبر',
    bgColor: '#FFFFFF',
    accentColor: '#0F172A',
    textColor: '#0F172A',
    codeColor: '#0B6E7D',
    pattern: 'classic',
  },
  {
    id: 'blue-bar',
    name: 'شريط شبكي',
    description: 'شريط علوي أزرق احترافي وواضح',
    bgColor: '#FFFFFF',
    accentColor: '#0B6E7D',
    textColor: '#1E293B',
    codeColor: '#0F172A',
    pattern: 'blue-bar',
  },
  {
    id: 'emerald',
    name: 'أخضر زمردي',
    description: 'هوية هادئة للباقات اليومية والسريعة',
    bgColor: '#F3FAF7',
    accentColor: '#0F766E',
    textColor: '#134E4A',
    codeColor: '#0B4A46',
    pattern: 'emerald',
  },
  {
    id: 'dark',
    name: 'داكن فاخر',
    description: 'خلفية فحمية وتباين عالٍ للطباعة الملونة',
    bgColor: '#0F172A',
    accentColor: '#38BDF8',
    textColor: '#E2E8F0',
    codeColor: '#FFFFFF',
    pattern: 'dark',
  },
  {
    id: 'gold',
    name: 'برونزي مميز',
    description: 'مناسب للباقات الشهرية وذات السعات الكبيرة',
    bgColor: '#FFFDF7',
    accentColor: '#92400E',
    textColor: '#451A03',
    codeColor: '#78350F',
    pattern: 'gold',
  },
  {
    id: 'geometric',
    name: 'إطار هندسي',
    description: 'تخطيط عصري بحدود مزدوجة دقيقة',
    bgColor: '#F8FAFC',
    accentColor: '#1D4ED8',
    textColor: '#0F172A',
    codeColor: '#1E3A8A',
    pattern: 'geometric',
  },
];

export const LIGHT_COLOR_PALETTES = [
  { id: 'eco-black', name: 'اقتصادي أسود', bgColor: '#FFFFFF', accentColor: '#0F172A', textColor: '#0F172A', codeColor: '#0F172A' },
  { id: 'eco-teal', name: 'أزرق شبكي', bgColor: '#FFFFFF', accentColor: '#0B6E7D', textColor: '#0F172A', codeColor: '#0B6E7D' },
  { id: 'eco-green', name: 'أخضر خفيف', bgColor: '#FFFFFF', accentColor: '#0F766E', textColor: '#134E4A', codeColor: '#0F766E' },
  { id: 'eco-amber', name: 'ذهبي هادئ', bgColor: '#FFFFFF', accentColor: '#B45309', textColor: '#451A03', codeColor: '#92400E' },
  { id: 'eco-purple', name: 'بنفسجي خفيف', bgColor: '#FFFFFF', accentColor: '#6D28D9', textColor: '#2E1065', codeColor: '#5B21B6' },
  { id: 'eco-red', name: 'أحمر خفيف', bgColor: '#FFFFFF', accentColor: '#B91C1C', textColor: '#450A0A', codeColor: '#991B1B' },
] as const;

export const DEFAULT_DESIGN: CardDesignSettings = {
  templateId: 'blue-bar',
  networkName: '',
  supportPhone: '',
  customDataText: '',
  customDaysText: '',
  customHoursText: '',
  customPriceText: '',
  bgColor: '#FFFFFF',
  accentColor: '#0B6E7D',
  textColor: '#1E293B',
  codeColor: '#0F172A',
  showNetworkName: true,
  showSupportPhone: true,
  showDays: true,
  showHours: true,
  showData: true,
  showPrice: true,
  showHeaderOnCustom: true,
  showFooterOnCustom: true,
  ecoPrintMode: false,
  bgFit: 'cover',
  bgWidthPct: 100,
  bgHeightPct: 100,
  bgTopPct: 0,
  bgBottomPct: 0,
  cardGapMm: 0.4,
  codeX: 50,
  codeY: 52,
  codeFontSize: 10.5,
  networkPos: { x: 74, y: 12, fontSize: 5.5 },
  pricePos: { x: 16, y: 12, fontSize: 5.5 },
  dataPos: { x: 84, y: 89, fontSize: 4.8 },
  daysPos: { x: 58, y: 89, fontSize: 4.6 },
  hoursPos: { x: 38, y: 89, fontSize: 4.6 },
  durationPos: { x: 48, y: 89, fontSize: 4.6 },
  phonePos: { x: 16, y: 89, fontSize: 4.4 },
};

export const DEFAULT_GENERATOR_OPTIONS: GeneratorOptions = {
  packageId: '',
  voucherType: 'user_pass',
  samePassAsUser: false,
  quantity: 60,
  prefix: '',
  useCustomStart: false,
  customStartDigit: '',
  codeLength: 8,
  charset: 'digits',
};

export const QUANTITY_PRESETS = [60, 120, 300, 600, 1000] as const;
export const CODE_LENGTH_PRESETS = [7, 8, 9] as const;

export const CURRENCY_OPTIONS = ['ر.س', 'ر.ي', 'د.إ', 'ج.م', 'د.أ', 'د.ك', 'د.ع', '$', '€'] as const;

export function createDemoStarterPackages(): PackageItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: `pkg-demo-${Date.now()}-1`,
      profile: '1H-2GB',
      price: 2,
      currency: 'ر.س',
      days: 1,
      hours: 1,
      dataLimitGB: 2,
      notes: 'باقة تجربة سريعة',
      createdAt: now,
    },
    {
      id: `pkg-demo-${Date.now()}-2`,
      profile: '1D-5GB',
      price: 5,
      currency: 'ر.س',
      days: 1,
      hours: 24,
      dataLimitGB: 5,
      notes: 'باقة يومية',
      createdAt: now,
    },
    {
      id: `pkg-demo-${Date.now()}-3`,
      profile: '30D-UNL',
      price: 50,
      currency: 'ر.س',
      days: 30,
      hours: 0,
      dataLimitGB: null,
      notes: 'باقة شهرية مفتوحة',
      createdAt: now,
    },
  ];
}
