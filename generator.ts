import type {
  CharsetType,
  GenerationBatch,
  GeneratorOptions,
  ManagedCardRecord,
  NeighborDevice,
  NeighborDeviceType,
  PackageItem,
  RouterConfig,
  VoucherCard,
} from '../types/app';

const DIGITS_ALPHABET = '0123456789';
// Unambiguous uppercase alphanumeric set for easy reading on printed cards
const ALNUM_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomString(length: number, alphabet: string): string {
  const chars: string[] = [];
  const alphabetLen = alphabet.length;

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(length);
    crypto.getRandomValues(buf);
    for (let i = 0; i < length; i++) {
      chars.push(alphabet[buf[i] % alphabetLen]);
    }
  } else {
    for (let i = 0; i < length; i++) {
      chars.push(alphabet[Math.floor(Math.random() * alphabetLen)]);
    }
  }
  return chars.join('');
}

export function getMaxUniqueCount(length: number, charset: CharsetType): number {
  const base = charset === 'digits' ? DIGITS_ALPHABET.length : ALNUM_ALPHABET.length;
  // Cap at safe integer threshold
  return Math.min(Number.MAX_SAFE_INTEGER, Math.pow(base, Math.max(1, length)));
}

export interface GenerateResult {
  cards: VoucherCard[];
  error?: string;
}

export function generateUniqueVouchers(options: GeneratorOptions): GenerateResult {
  const qty = Math.floor(Number(options.quantity));
  if (!Number.isFinite(qty) || qty < 1 || qty > 1000) {
    return { cards: [], error: 'عدد الكروت يجب أن يكون بين 1 و 1000.' };
  }

  const len = Math.floor(Number(options.codeLength));
  if (!Number.isFinite(len) || len < 4 || len > 16) {
    return { cards: [], error: 'طول الرمز يجب أن يكون بين 4 و 16 خانة.' };
  }

  const customStart = options.useCustomStart
    ? options.customStartDigit.trim().replace(/\s+/g, '')
    : '';

  if (options.useCustomStart && !customStart) {
    return {
      cards: [],
      error: 'أدخل الرقم الأول الذي تريده في بداية الكرت أو أوقف خيار "أول رقم من عندي".',
    };
  }

  if (options.useCustomStart && customStart.length >= len) {
    return {
      cards: [],
      error: `طول البداية (${customStart.length}) يجب أن يكون أقل من طول الكرت الإجمالي (${len}).`,
    };
  }

  const randomLen = options.useCustomStart ? len - customStart.length : len;
  const maxUnique = getMaxUniqueCount(randomLen, options.charset);
  if (qty > maxUnique) {
    return {
      cards: [],
      error: `عدد الخانات العشوائية (${randomLen}) لا يكفي لتوليد ${qty} كرتاً بدون تكرار. قلل أرقام البداية أو اختر طولاً أكبر (8 أو 9 أرقام).`,
    };
  }

  const alphabet = options.charset === 'digits' ? DIGITS_ALPHABET : ALNUM_ALPHABET;
  const prefix = options.useCustomStart ? customStart : options.prefix.trim();
  const usedUsernames = new Set<string>();
  const cards: VoucherCard[] = [];

  const maxAttempts = qty * 30;
  let attempts = 0;

  while (cards.length < qty && attempts < maxAttempts) {
    attempts++;
    const core = randomString(randomLen, alphabet);
    const username = `${prefix}${core}`;
    if (usedUsernames.has(username)) continue;
    usedUsernames.add(username);

    if (options.voucherType === 'user_only') {
      cards.push({ username });
    } else if (options.samePassAsUser) {
      cards.push({ username, password: username });
    } else {
      const passCore = randomString(randomLen, alphabet);
      const password = options.useCustomStart ? `${customStart}${passCore}` : passCore;
      cards.push({ username, password });
    }
  }

  if (cards.length < qty) {
    return {
      cards: [],
      error: 'تعذر توليد كامل العدد المطلوب بدون تكرار. جرّب زيادة طول الرمز بخانة واحدة.',
    };
  }

  return { cards };
}

export function getPackageDaysLabel(pkg: PackageItem): string {
  const custom = (pkg.daysText ?? '').trim();
  if (custom) return custom;
  return pkg.days > 0 ? `${pkg.days}ي` : '';
}

export function getPackageHoursLabel(pkg: PackageItem): string {
  const custom = (pkg.hoursText ?? '').trim();
  if (custom) return custom;
  return pkg.hours > 0 ? `${pkg.hours}س` : '';
}

export function getPackageDataLabel(pkg: PackageItem): string {
  const custom = (pkg.dataLimitText ?? '').trim();
  if (custom) return custom;
  return formatDataLimit(pkg.dataLimitGB);
}

export function getPackagePriceLabel(pkg: PackageItem): string {
  const custom = (pkg.priceText ?? '').trim();
  if (custom) return custom;
  return formatPrice(pkg.price, pkg.currency);
}

export function formatPackageDuration(pkg: PackageItem): string {
  const parts: string[] = [];
  const dText = (pkg.daysText ?? '').trim();
  const hText = (pkg.hoursText ?? '').trim();
  if (dText) parts.push(dText);
  else if (pkg.days > 0) parts.push(`${pkg.days} ${pkg.days === 1 ? 'يوم' : pkg.days === 2 ? 'يومين' : 'أيام'}`);
  if (hText) parts.push(hText);
  else if (pkg.hours > 0) parts.push(`${pkg.hours} ${pkg.hours === 1 ? 'ساعة' : pkg.hours === 2 ? 'ساعتين' : 'ساعات'}`);
  if (parts.length === 0) return 'غير محدد';
  return parts.join(' و ');
}

export function formatDataLimit(gb: number | null): string {
  if (gb === null || gb === undefined || gb <= 0) return 'مفتوح';
  return `${gb} GB`;
}

export function formatPrice(price: number, currency: string): string {
  const num = Number.isFinite(price) ? price : 0;
  return `${num} ${currency}`.trim();
}

export function chunkCardsIntoPages<T>(cards: T[], perPage = 60): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < cards.length; i += perPage) {
    pages.push(cards.slice(i, i + perPage));
  }
  return pages;
}

export function buildRouterBaseUrl(config: RouterConfig): string {
  const host = config.host.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const port = config.port.trim();
  const hasPort = /:\d+$/.test(host);
  return `${config.protocol}://${host}${!hasPort && port ? `:${port}` : ''}`;
}

/**
 * Attempts a real REST API probe against MikroTik RouterOS v7 User Manager.
 */
export async function testRouterConnection(
  config: RouterConfig
): Promise<{ ok: boolean; isV6Info?: boolean; error?: string }> {
  if (config.routerOsVersion === 'v6') {
    return {
      ok: false,
      isV6Info: true,
      error:
        'إصدار RouterOS v6 لا يدعم واجهة REST API مباشرة من المتصفح. يمكنك الدخول مباشرة لتوليد الكروت وحفظ PDF وملف سكريبت (.rsc) أو CSV للعمل مع User Manager v6.',
    };
  }

  const baseUrl = buildRouterBaseUrl(config);
  const url = `${baseUrl}/rest/user-manager/profile`;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);

  try {
    const auth = btoa(`${config.username}:${config.password}`);
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة في الراوتر.' };
    }
    if (!response.ok) {
      return {
        ok: false,
        error: `استجاب الراوتر برمز خطأ (${response.status}). تأكد من تفعيل REST API و User Manager v7.`,
      };
    }
    return { ok: true };
  } catch (err) {
    window.clearTimeout(timeout);
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'انتهت مهلة الاتصال بالراوتر. تحقق من العنوان والبورت واتصالك بالشبكة.',
      };
    }
    return {
      ok: false,
      error:
        'تعذر الوصول المباشر إلى الراوتر من المتصفح (قد يكون بسبب قيود CORS أو HTTP/HTTPS أو أن عنوان الراوتر داخلي). يمكنك المتابعة في وضع التصميم دون اتصال.',
    };
  }
}

export function downloadBatchCsv(
  profile: string,
  price: number,
  currency: string,
  cards: VoucherCard[]
): void {
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['username', 'password', 'profile', 'price'].join(',');
  const rows = cards.map((card) =>
    [
      escapeCsv(card.username),
      escapeCsv(card.password ?? ''),
      escapeCsv(profile),
      escapeCsv(`${price} ${currency}`.trim()),
    ].join(',')
  );
  const csv = `\uFEFF${[header, ...rows].join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BS.NET_${profile.replace(/[^\w\-]/g, '_')}_${cards.length}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exports a ready-to-import MikroTik RouterOS (.rsc) script for both v6 and v7 User Manager.
 */
export function downloadBatchRscScript(
  version: 'v6' | 'v7',
  profile: string,
  cards: VoucherCard[],
  customerOrOwner = 'admin'
): void {
  const esc = (val: string) => val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const lines: string[] = [];
  const prof = esc(profile);

  if (version === 'v6') {
    const cust = esc(customerOrOwner || 'admin');
    lines.push('/tool user-manager user');
    for (const card of cards) {
      const u = esc(card.username);
      const p = esc(card.password ?? card.username);
      lines.push(
        `add customer="${cust}" disabled=no password="${p}" shared-users=1 username="${u}" comment="BS.NET"`
      );
      lines.push(`create-and-activate-profile "${u}" customer="${cust}" profile="${prof}"`);
    }
  } else {
    for (const card of cards) {
      const u = esc(card.username);
      const p = esc(card.password ?? card.username);
      lines.push(`/user-manager/user/add name="${u}" password="${p}" comment="BS.NET"`);
      lines.push(`/user-manager/user-profile/add user="${u}" profile="${prof}"`);
    }
  }

  const content = lines.join('\r\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BS.NET_${version}_${profile.replace(/[^\w\-]/g, '_')}_${cards.length}.rsc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function fetchRouterCardsStatus(
  config: RouterConfig
): Promise<{ ok: boolean; cards: ManagedCardRecord[]; error?: string }> {
  if (config.routerOsVersion !== 'v7') {
    return {
      ok: false,
      cards: [],
      error: 'الجلب المباشر لحالة الأكتف عبر REST API متاح في نظام RouterOS v7 فقط.',
    };
  }

  const baseUrl = buildRouterBaseUrl(config);
  const headers = {
    Authorization: `Basic ${btoa(`${config.username}:${config.password}`)}`,
    Accept: 'application/json',
  };

  try {
    const [usersRes, sessionsRes, userProfilesRes] = await Promise.all([
      fetch(`${baseUrl}/rest/user-manager/user`, { method: 'GET', headers }),
      fetch(`${baseUrl}/rest/user-manager/session`, { method: 'GET', headers }),
      fetch(`${baseUrl}/rest/user-manager/user-profile`, { method: 'GET', headers }),
    ]);

    if (!usersRes.ok) {
      return {
        ok: false,
        cards: [],
        error: `تعذر جلب الكروت من الراوتر (رمز ${usersRes.status}).`,
      };
    }

    const users = (await usersRes.json()) as Array<Record<string, unknown>>;
    const sessions = sessionsRes.ok
      ? ((await sessionsRes.json()) as Array<Record<string, unknown>>)
      : [];
    const userProfiles = userProfilesRes.ok
      ? ((await userProfilesRes.json()) as Array<Record<string, unknown>>)
      : [];

    const profileMap = new Map<string, string>();
    for (const up of userProfiles) {
      const uName = String(up.user ?? '');
      const pName = String(up.profile ?? '');
      if (uName && pName) {
        profileMap.set(uName, pName);
      }
    }

    const activeMap = new Map<string, { uptime?: string; ip?: string }>();
    for (const s of sessions) {
      const isActive = s.active === true || s.active === 'true';
      const userKey = String(s.user ?? '');
      if (isActive && userKey) {
        activeMap.set(userKey, {
          uptime: s.uptime ? String(s.uptime) : undefined,
          ip: s['calling-station-id'] ? String(s['calling-station-id']) : undefined,
        });
      }
    }

    const cards: ManagedCardRecord[] = users.map((u) => {
      const username = String(u.name ?? '');
      const disabled = u.disabled === true || u.disabled === 'true';
      const activeInfo = activeMap.get(username);
      const status = activeInfo ? 'active' : disabled ? 'expired' : 'valid';
      return {
        username,
        password: u.password ? String(u.password) : undefined,
        profile: profileMap.get(username) ?? (u.group ? String(u.group) : String(u.comment ?? '—')),
        status,
        source: 'router',
        uptime: activeInfo?.uptime,
        clientIp: activeInfo?.ip,
      };
    });

    return { ok: true, cards };
  } catch {
    return {
      ok: false,
      cards: [],
      error: 'تعذر الاتصال بالراوتر لتحديث حالة الأكتف. تحقق من الشبكة أو قيود CORS.',
    };
  }
}

function classifyNeighbor(
  identity: string,
  platform: string,
  board: string
): NeighborDeviceType {
  const text = `${identity} ${platform} ${board}`.toLowerCase();
  if (
    /ubnt|ubiquiti|airmax|litebeam|nanostation|powerbeam|rocket|mimosa|cambium|sxt|lhg|disc|antenna|sector|dish|ptp|cpe|انتينا/.test(
      text
    )
  ) {
    return 'antenna';
  }
  if (/modem|ont|onu|gpon|epone|tp-?link|tenda|huawei|zte|d-?link|netgear|ap\b|مودم/.test(text)) {
    return 'modem';
  }
  if (/mikrotik|routeros|rb\d|ccr|crs|hex|hap|router/.test(text)) {
    return 'router';
  }
  return 'other';
}

/**
 * Fetches live MikroTik IP Neighbors (modems, antennas, connected routers) via RouterOS v7 REST API.
 */
export async function fetchRouterNeighbors(
  config: RouterConfig
): Promise<{ ok: boolean; neighbors: NeighborDevice[]; error?: string }> {
  if (config.routerOsVersion !== 'v7') {
    return {
      ok: false,
      neighbors: [],
      error:
        'جلب قائمة النيبورس (Neighbors) مباشرة متاح في نظام RouterOS v7 عبر REST API. في نظام 6 يمكنك إضافة المودمات والأنتينات وحفظها يدوياً.',
    };
  }

  const baseUrl = buildRouterBaseUrl(config);
  const headers = {
    Authorization: `Basic ${btoa(`${config.username}:${config.password}`)}`,
    Accept: 'application/json',
  };

  try {
    const res = await fetch(`${baseUrl}/rest/ip/neighbor`, { method: 'GET', headers });
    if (!res.ok) {
      return {
        ok: false,
        neighbors: [],
        error: `تعذر جلب قائمة النيبورس من الراوتر (رمز ${res.status}).`,
      };
    }

    const raw = (await res.json()) as Array<Record<string, unknown>>;
    const neighbors: NeighborDevice[] = raw.map((item, idx) => {
      const identity = String(item.identity ?? '');
      const platform = String(item.platform ?? '');
      const board = String(item.board ?? '');
      return {
        id: String(item['.id'] ?? `nb-${idx}-${item['mac-address'] ?? ''}`),
        identity: identity || 'جهاز غير مسمى',
        address: String(item.address ?? item.address4 ?? '—'),
        macAddress: String(item['mac-address'] ?? '—'),
        iface: String(item.interface ?? '—'),
        platform: platform || '—',
        board: board || undefined,
        version: item.version ? String(item.version) : undefined,
        uptime: item.uptime ? String(item.uptime) : undefined,
        deviceType: classifyNeighbor(identity, platform, board),
        source: 'router',
      };
    });

    return { ok: true, neighbors };
  } catch {
    return {
      ok: false,
      neighbors: [],
      error: 'تعذر الوصول للراوتر لجلب قائمة النيبورس. تحقق من الشبكة أو قيود CORS.',
    };
  }
}

export async function syncBatchToRouter(
  config: RouterConfig,
  batch: GenerationBatch
): Promise<{ ok: boolean; syncedCount: number; total: number; error?: string }> {
  const total = batch.cards.length;
  if (config.routerOsVersion !== 'v7') {
    return {
      ok: false,
      syncedCount: 0,
      total,
      error:
        'المزامنة التلقائية عبر المتصفح متاحة لنظام RouterOS v7 فقط (لأن نظام 6 لا يدعم REST API). صدّر ملف السكريبت (.rsc) لإضافته في User Manager v6.',
    };
  }

  const baseUrl = buildRouterBaseUrl(config);
  const headers = {
    Authorization: `Basic ${btoa(`${config.username}:${config.password}`)}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  let syncedCount = 0;

  for (let i = 0; i < batch.cards.length; i++) {
    const card = batch.cards[i];
    const userBody: Record<string, string> = {
      name: card.username,
      password: card.password ?? card.username,
      comment: 'BS.NET',
    };

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    try {
      // 1. إنشاء المستخدم في User Manager v7
      const userRes = await fetch(`${baseUrl}/rest/user-manager/user`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(userBody),
        signal: controller.signal,
      });

      if (userRes.status === 401 || userRes.status === 403) {
        window.clearTimeout(timeout);
        return {
          ok: false,
          syncedCount,
          total,
          error: 'فشل التحقق من اسم المستخدم أو كلمة المرور في الراوتر.',
        };
      }

      const userText = !userRes.ok ? await userRes.text().catch(() => '') : '';
      const userExists = /already exists|already have/i.test(userText);

      if (!userRes.ok && !userExists) {
        window.clearTimeout(timeout);
        return {
          ok: false,
          syncedCount,
          total,
          error: `رفض الراوتر إنشاء الكرت (${card.username}) برمز ${userRes.status}.`,
        };
      }

      // 2. ربط المستخدم بالبروفايل (إجباري في RouterOS v7 لكي يعمل الكرت)
      const profileRes = await fetch(`${baseUrl}/rest/user-manager/user-profile`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          user: card.username,
          profile: batch.packageSnapshot.profile,
        }),
        signal: controller.signal,
      });
      window.clearTimeout(timeout);

      if (profileRes.ok) {
        syncedCount++;
        continue;
      }

      const profileText = await profileRes.text().catch(() => '');
      if (/already exists|already have/i.test(profileText)) {
        syncedCount++;
        continue;
      }

      return {
        ok: false,
        syncedCount,
        total,
        error: `تم إنشاء الكرت (${card.username}) ولكن فشل ربطه بالبروفايل "${batch.packageSnapshot.profile}" (رمز ${profileRes.status}). تأكد من تطابق اسم البروفايل تماماً في اليوزرمانجر.`,
      };
    } catch {
      window.clearTimeout(timeout);
      return {
        ok: false,
        syncedCount,
        total,
        error:
          'لا يمكن الوصول إلى الراوتر حالياً (غير متصل بشبكتك أو بسبب قيود CORS/HTTPS). تبقى الدفعة محفوظة في الطابور للمزامنة لاحقاً.',
      };
    }
  }

  return { ok: true, syncedCount, total };
}

export function formatArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}
