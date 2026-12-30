export type ConnectionMode = 'live' | 'demo';
export type RouterOsVersion = 'v6' | 'v7';

export interface RouterConfig {
  host: string;
  port: string;
  username: string;
  password: string;
  protocol: 'http' | 'https';
  routerOsVersion: RouterOsVersion;
  remember: boolean;
}

export interface SessionState {
  mode: ConnectionMode;
  routerOsVersion: RouterOsVersion;
  router: RouterConfig | null;
  connectedAt: string;
  lastError?: string;
}

export interface PackageItem {
  id: string;
  profile: string;
  price: number;
  priceText?: string;
  currency: string;
  days: number;
  daysText?: string;
  hours: number;
  hoursText?: string;
  dataLimitGB: number | null; // null means unlimited
  dataLimitText?: string;
  notes?: string;
  createdAt: string;
}

export type VoucherType = 'user_pass' | 'user_only';
export type CharsetType = 'digits' | 'alnum';

export interface GeneratorOptions {
  packageId: string;
  voucherType: VoucherType;
  samePassAsUser: boolean;
  quantity: number;
  prefix: string;
  useCustomStart: boolean;
  customStartDigit: string;
  codeLength: number;
  charset: CharsetType;
}

export interface VoucherCard {
  username: string;
  password?: string;
}

export interface CustomTemplate {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: string;
}

export interface SavedDesignPreset {
  id: string;
  name: string;
  design: CardDesignSettings;
  savedAt: string;
}

export type MovableElementKey = 'code' | 'network' | 'data' | 'days' | 'hours' | 'price' | 'phone';

export interface ElementTransform {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  fontSize: number; // pt (for A4 print)
}

export interface CardDesignSettings {
  templateId: string; // built-in id or custom template id prefixed with "custom:"
  networkName: string;
  supportPhone: string;
  customDataText?: string;
  customDaysText?: string;
  customHoursText?: string;
  customPriceText?: string;
  bgColor: string;
  accentColor: string;
  textColor: string;
  codeColor: string;
  showNetworkName: boolean;
  showSupportPhone: boolean;
  showDays: boolean;
  showHours: boolean;
  showData: boolean;
  showPrice: boolean;
  showHeaderOnCustom: boolean;
  showFooterOnCustom: boolean;
  ecoPrintMode?: boolean;
  bgFit?: 'contain' | 'cover' | 'fill';
  bgWidthPct?: number; // 50..150, default 100
  bgHeightPct?: number; // 50..150, default 100
  bgTopPct?: number; // -25..25, default 0
  bgBottomPct?: number; // -25..25, default 0
  cardGapMm?: number; // 0..3 mm gap between cards on A4 sheet
  codeX: number; // percentage 0..100
  codeY: number; // percentage 0..100
  codeFontSize: number; // pt (roughly 6..18)
  networkPos: ElementTransform;
  pricePos: ElementTransform;
  dataPos: ElementTransform;
  daysPos: ElementTransform;
  hoursPos: ElementTransform;
  durationPos: ElementTransform;
  phonePos: ElementTransform;
}

export type BatchSyncStatus = 'pending' | 'synced' | 'error';

export interface GenerationBatch {
  id: string;
  createdAt: string;
  packageSnapshot: PackageItem;
  options: GeneratorOptions;
  designSnapshot: CardDesignSettings;
  cards: VoucherCard[];
  customTemplateDataUrl?: string;
  syncStatus?: BatchSyncStatus;
  syncedAt?: string;
  syncMessage?: string;
  syncedCount?: number;
}

export type CardStatus = 'valid' | 'active' | 'expired';

export interface ManagedCardRecord {
  username: string;
  password?: string;
  profile: string;
  status: CardStatus;
  source: 'local' | 'router';
  updatedAt?: string;
  uptime?: string;
  clientIp?: string;
}

export type NeighborDeviceType = 'antenna' | 'modem' | 'router' | 'other';

export interface NeighborDevice {
  id: string;
  identity: string;
  address: string;
  macAddress: string;
  iface: string;
  platform: string;
  board?: string;
  version?: string;
  uptime?: string;
  deviceType: NeighborDeviceType;
  source: 'router' | 'local';
}

export type MainTab = 'generate' | 'packages' | 'design' | 'cards' | 'history';

export interface BuiltInTemplate {
  id: string;
  name: string;
  bgColor: string;
  accentColor: string;
  textColor: string;
  codeColor: string;
  pattern: 'classic' | 'blue-bar' | 'emerald' | 'dark' | 'gold' | 'geometric';
  description: string;
}
