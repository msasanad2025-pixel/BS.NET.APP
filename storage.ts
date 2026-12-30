import type {
  CardDesignSettings,
  CardStatus,
  CustomTemplate,
  GenerationBatch,
  GeneratorOptions,
  NeighborDevice,
  PackageItem,
  RouterConfig,
  SavedDesignPreset,
} from '../types/app';
import { DEFAULT_DESIGN, DEFAULT_GENERATOR_OPTIONS } from '../constants/templates';

const KEYS = {
  router: 'bsnet_router_config_v1',
  packages: 'bsnet_packages_v1',
  design: 'bsnet_design_v1',
  customTemplates: 'bsnet_custom_templates_v1',
  history: 'bsnet_history_v1',
  generator: 'bsnet_generator_opts_v1',
  cardStatuses: 'bsnet_card_statuses_v1',
  neighbors: 'bsnet_neighbors_v1',
  savedDesigns: 'bsnet_saved_designs_v1',
  packageDesigns: 'bsnet_package_designs_v1',
  autoSync: 'bsnet_auto_sync_v1',
} as const;

function safeGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSet<T>(key: string, value: T): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuota
        ? 'مساحة التخزين المحلي على هذا الجهاز ممتلئة. احذف بعض الدفعات القديمة أو التصاميم الكبيرة.'
        : 'تعذر حفظ البيانات محلياً على هذا المتصفح.',
    };
  }
}

export function loadSavedRouter(): RouterConfig | null {
  return safeGet<RouterConfig | null>(KEYS.router, null);
}

export function saveRouter(config: RouterConfig | null): void {
  if (!config) {
    try {
      localStorage.removeItem(KEYS.router);
    } catch {
      // ignore
    }
    return;
  }
  safeSet(KEYS.router, config);
}

export function loadPackages(): PackageItem[] {
  return safeGet<PackageItem[]>(KEYS.packages, []);
}

export function savePackages(items: PackageItem[]) {
  return safeSet(KEYS.packages, items);
}

export function normalizeDesign(saved: Partial<CardDesignSettings>): CardDesignSettings {
  const legacyDur = saved.durationPos;
  return {
    ...DEFAULT_DESIGN,
    ...saved,
    networkPos: { ...DEFAULT_DESIGN.networkPos, ...(saved.networkPos ?? {}) },
    pricePos: { ...DEFAULT_DESIGN.pricePos, ...(saved.pricePos ?? {}) },
    dataPos: { ...DEFAULT_DESIGN.dataPos, ...(saved.dataPos ?? {}) },
    daysPos: {
      ...(legacyDur ? { ...legacyDur, x: Math.min(92, legacyDur.x + 8) } : DEFAULT_DESIGN.daysPos),
      ...(saved.daysPos ?? {}),
    },
    hoursPos: {
      ...(legacyDur ? { ...legacyDur, x: Math.max(8, legacyDur.x - 10) } : DEFAULT_DESIGN.hoursPos),
      ...(saved.hoursPos ?? {}),
    },
    durationPos: { ...DEFAULT_DESIGN.durationPos, ...(legacyDur ?? {}) },
    phonePos: { ...DEFAULT_DESIGN.phonePos, ...(saved.phonePos ?? {}) },
    bgFit:
      saved.bgFit === 'contain' || saved.bgFit === 'fill' || saved.bgFit === 'cover'
        ? saved.bgFit
        : saved.templateId?.startsWith('custom:')
          ? 'fill'
          : 'cover',
    bgWidthPct: typeof saved.bgWidthPct === 'number' ? Math.max(50, Math.min(150, saved.bgWidthPct)) : 100,
    bgHeightPct: typeof saved.bgHeightPct === 'number' ? Math.max(50, Math.min(150, saved.bgHeightPct)) : 100,
    bgTopPct: typeof saved.bgTopPct === 'number' ? Math.max(-25, Math.min(25, saved.bgTopPct)) : 0,
    bgBottomPct: typeof saved.bgBottomPct === 'number' ? Math.max(-25, Math.min(25, saved.bgBottomPct)) : 0,
    cardGapMm:
      typeof saved.cardGapMm === 'number'
        ? Math.max(0, Math.min(3, saved.cardGapMm))
        : saved.templateId?.startsWith('custom:')
          ? 0.2
          : 0.6,
  };
}

export function loadDesign(): CardDesignSettings {
  const saved = safeGet<Partial<CardDesignSettings>>(KEYS.design, {});
  return normalizeDesign(saved);
}

export function saveDesign(design: CardDesignSettings) {
  return safeSet(KEYS.design, design);
}

export function loadCustomTemplates(): CustomTemplate[] {
  return safeGet<CustomTemplate[]>(KEYS.customTemplates, []);
}

export function saveCustomTemplates(templates: CustomTemplate[]) {
  return safeSet(KEYS.customTemplates, templates);
}

export function loadHistory(): GenerationBatch[] {
  return safeGet<GenerationBatch[]>(KEYS.history, []);
}

export function saveHistory(batches: GenerationBatch[]) {
  // Attempt full save; if quota hit, keep trimming oldest batches while preserving newest
  const attempt = safeSet(KEYS.history, batches);
  if (attempt.ok) return attempt;

  const trimmed = [...batches];
  while (trimmed.length > 1) {
    trimmed.pop();
    const retry = safeSet(KEYS.history, trimmed);
    if (retry.ok) {
      return {
        ok: true,
        error: 'تم حذف أقدم الدفعات تلقائياً لتوفير مساحة التخزين المحلي.',
      };
    }
  }
  return attempt;
}

export function loadGeneratorOptions(): GeneratorOptions {
  const saved = safeGet<Partial<GeneratorOptions>>(KEYS.generator, {});
  return { ...DEFAULT_GENERATOR_OPTIONS, ...saved };
}

export function saveGeneratorOptions(opts: GeneratorOptions) {
  return safeSet(KEYS.generator, opts);
}

export function loadCardStatuses(): Record<string, CardStatus> {
  return safeGet<Record<string, CardStatus>>(KEYS.cardStatuses, {});
}

export function saveCardStatuses(map: Record<string, CardStatus>) {
  return safeSet(KEYS.cardStatuses, map);
}

export function loadNeighbors(): NeighborDevice[] {
  return safeGet<NeighborDevice[]>(KEYS.neighbors, []);
}

export function saveNeighbors(items: NeighborDevice[]) {
  return safeSet(KEYS.neighbors, items);
}

export function loadSavedDesigns(): SavedDesignPreset[] {
  const list = safeGet<SavedDesignPreset[]>(KEYS.savedDesigns, []);
  return list.map((item) => ({
    ...item,
    design: normalizeDesign(item.design ?? {}),
  }));
}

export function saveSavedDesigns(items: SavedDesignPreset[]) {
  return safeSet(KEYS.savedDesigns, items);
}

export function loadPackageDesigns(): Record<string, CardDesignSettings> {
  const raw = safeGet<Record<string, Partial<CardDesignSettings>>>(KEYS.packageDesigns, {});
  const out: Record<string, CardDesignSettings> = {};
  for (const [pkgId, d] of Object.entries(raw)) {
    if (d && typeof d === 'object') {
      out[pkgId] = normalizeDesign(d);
    }
  }
  return out;
}

export function savePackageDesigns(map: Record<string, CardDesignSettings>) {
  return safeSet(KEYS.packageDesigns, map);
}

export function loadAutoSync(): boolean {
  return safeGet<boolean>(KEYS.autoSync, true);
}

export function saveAutoSync(enabled: boolean): void {
  safeSet(KEYS.autoSync, enabled);
}
