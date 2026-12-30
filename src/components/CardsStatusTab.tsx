import React, { useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Activity,
  CheckCircle2,
  Ban,
  Layers,
  AlertCircle,
  Radio,
  Wifi,
  Router as RouterIcon,
  Plus,
  Trash2,
  X,
  Server,
} from 'lucide-react';
import type {
  CardStatus,
  GenerationBatch,
  ManagedCardRecord,
  NeighborDevice,
  NeighborDeviceType,
  SessionState,
} from '../types/app';
import { fetchRouterCardsStatus, fetchRouterNeighbors } from '../utils/generator';

export type CardFilterKey = 'all' | 'active' | 'valid' | 'expired';
export type CardsSubView = 'cards' | 'neighbors';
type NeighborFilterKey = 'all' | 'antenna' | 'modem' | 'router';

interface CardsStatusTabProps {
  session: SessionState;
  history: GenerationBatch[];
  statusOverrides: Record<string, CardStatus>;
  activeFilter: CardFilterKey;
  subView: CardsSubView;
  localNeighbors: NeighborDevice[];
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  onChangeFilter: (filter: CardFilterKey) => void;
  onChangeSubView: (view: CardsSubView) => void;
  onUpdateCardStatus: (username: string, nextStatus: CardStatus) => void;
  onSaveNeighbors: (next: NeighborDevice[]) => void;
}

const PAGE_STEP = 80;

const NEIGHBOR_TYPE_META: Record<
  NeighborDeviceType,
  { label: string; colorClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  antenna: { label: 'أنتينا', colorClass: 'text-[#0B6E7D]', icon: Radio },
  modem: { label: 'مودم', colorClass: 'text-[#15803D]', icon: Wifi },
  router: { label: 'راوتر', colorClass: 'text-[#1D4ED8]', icon: RouterIcon },
  other: { label: 'جهاز شبكة', colorClass: 'text-[#475569]', icon: Server },
};

export const CardsStatusTab: React.FC<CardsStatusTabProps> = ({
  session,
  history,
  statusOverrides,
  activeFilter,
  subView,
  localNeighbors,
  searchInputRef,
  onChangeFilter,
  onChangeSubView,
  onUpdateCardStatus,
  onSaveNeighbors,
}) => {
  // Cards & Active state
  const [query, setQuery] = useState('');
  const [routerCards, setRouterCards] = useState<ManagedCardRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  // Neighbors state
  const [nbQuery, setNbQuery] = useState('');
  const [nbFilter, setNbFilter] = useState<NeighborFilterKey>('all');
  const [routerNeighbors, setRouterNeighbors] = useState<NeighborDevice[] | null>(null);
  const [nbLoading, setNbLoading] = useState(false);
  const [nbError, setNbError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [nbForm, setNbForm] = useState<{
    identity: string;
    deviceType: NeighborDeviceType;
    address: string;
    macAddress: string;
    iface: string;
    platform: string;
  }>({
    identity: '',
    deviceType: 'antenna',
    address: '',
    macAddress: '',
    iface: '',
    platform: '',
  });
  const [nbFormError, setNbFormError] = useState<string | null>(null);

  const isLiveV7 =
    session.mode === 'live' && session.routerOsVersion === 'v7' && Boolean(session.router);

  // Merge local generated batches (deduplicated by username, newest batch first)
  const localRecords = useMemo<ManagedCardRecord[]>(() => {
    const seen = new Set<string>();
    const list: ManagedCardRecord[] = [];
    for (const batch of history) {
      for (const card of batch.cards) {
        if (seen.has(card.username)) continue;
        seen.add(card.username);
        list.push({
          username: card.username,
          password: card.password,
          profile: batch.packageSnapshot.profile,
          status: statusOverrides[card.username] ?? 'valid',
          source: 'local',
          updatedAt: batch.createdAt,
        });
      }
    }
    return list;
  }, [history, statusOverrides]);

  const records = routerCards ?? localRecords;

  const counts = useMemo(() => {
    let active = 0;
    let valid = 0;
    let expired = 0;
    for (const r of records) {
      if (r.status === 'active') active++;
      else if (r.status === 'expired') expired++;
      else valid++;
    }
    return { all: records.length, active, valid, expired };
  }, [records]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((item) => {
      if (activeFilter !== 'all' && item.status !== activeFilter) return false;
      if (!q) return true;
      return (
        item.username.toLowerCase().includes(q) ||
        (item.password ?? '').toLowerCase().includes(q) ||
        item.profile.toLowerCase().includes(q)
      );
    });
  }, [records, activeFilter, query]);

  const shown = filtered.slice(0, visibleCount);

  // Neighbors data merged (live RouterOS v7 neighbors + locally saved manual devices)
  const allNeighbors = useMemo<NeighborDevice[]>(() => {
    if (!routerNeighbors) return localNeighbors;
    const seenMacs = new Set(
      routerNeighbors
        .map((n) => n.macAddress.trim().toLowerCase())
        .filter((m) => m && m !== '—')
    );
    const extras = localNeighbors.filter((n) => {
      const m = n.macAddress.trim().toLowerCase();
      return !m || m === '—' || !seenMacs.has(m);
    });
    return [...routerNeighbors, ...extras];
  }, [routerNeighbors, localNeighbors]);

  const nbCounts = useMemo(() => {
    let antenna = 0;
    let modem = 0;
    let router = 0;
    for (const n of allNeighbors) {
      if (n.deviceType === 'antenna') antenna++;
      else if (n.deviceType === 'modem') modem++;
      else if (n.deviceType === 'router') router++;
    }
    return { all: allNeighbors.length, antenna, modem, router };
  }, [allNeighbors]);

  const filteredNeighbors = useMemo(() => {
    const q = nbQuery.trim().toLowerCase();
    return allNeighbors.filter((item) => {
      if (nbFilter !== 'all' && item.deviceType !== nbFilter) return false;
      if (!q) return true;
      return (
        item.identity.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.macAddress.toLowerCase().includes(q) ||
        item.iface.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        (item.board ?? '').toLowerCase().includes(q)
      );
    });
  }, [allNeighbors, nbFilter, nbQuery]);

  const handleRefreshFromRouter = async () => {
    if (!isLiveV7 || !session.router) {
      setSyncError(
        session.routerOsVersion === 'v6'
          ? 'في نظام RouterOS v6 يتم البحث وإدارة حالات الكروت محلياً من الدفعات المولّدة.'
          : 'أنت حالياً في وضع التصميم دون اتصال بالراوتر؛ يتم عرض الكروت المولّدة محلياً لتحديث حالتها والبحث فيها.'
      );
      return;
    }

    setSyncError(null);
    setLoading(true);
    const res = await fetchRouterCardsStatus(session.router);
    setLoading(false);

    if (res.ok) {
      setRouterCards(res.cards);
      setVisibleCount(PAGE_STEP);
    } else {
      setSyncError(res.error ?? 'تعذر جلب البيانات من الراوتر.');
    }
  };

  const handleRefreshNeighbors = async () => {
    if (!isLiveV7 || !session.router) {
      setNbError(
        session.routerOsVersion === 'v6'
          ? 'جلب قائمة النيبورس (Neighbors) مباشرة متاح في نظام RouterOS v7 فقط. في نظام v6 يمكنك إضافة المودمات والأنتينات وحفظها يدوياً أدناه.'
          : 'أنت حالياً في وضع التجربة دون اتصال بالراوتر. اتصل براوتر RouterOS v7 لجلب قائمة النيبورس تلقائياً، أو أضف المودمات والأنتينات يدوياً.'
      );
      return;
    }

    setNbError(null);
    setNbLoading(true);
    const res = await fetchRouterNeighbors(session.router);
    setNbLoading(false);

    if (res.ok) {
      setRouterNeighbors(res.neighbors);
    } else {
      setNbError(res.error ?? 'تعذر جلب قائمة النيبورس من الراوتر.');
    }
  };

  const handleAddLocalNeighbor = (e: React.FormEvent) => {
    e.preventDefault();
    const identity = nbForm.identity.trim();
    if (!identity) {
      setNbFormError('أدخل اسم الجهاز أو الهوية (Identity).');
      return;
    }
    const newDevice: NeighborDevice = {
      id: `local-nb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      identity,
      address: nbForm.address.trim() || '—',
      macAddress: nbForm.macAddress.trim().toUpperCase() || '—',
      iface: nbForm.iface.trim() || '—',
      platform: nbForm.platform.trim() || '—',
      deviceType: nbForm.deviceType,
      source: 'local',
    };
    onSaveNeighbors([newDevice, ...localNeighbors]);
    setNbForm({
      identity: '',
      deviceType: nbForm.deviceType,
      address: '',
      macAddress: '',
      iface: '',
      platform: '',
    });
    setNbFormError(null);
    setShowAddForm(false);
  };

  const handleDeleteLocalNeighbor = (id: string) => {
    onSaveNeighbors(localNeighbors.filter((n) => n.id !== id));
  };

  const statusMeta: Record<CardStatus, { label: string; className: string }> = {
    active: { label: 'قيد التشغيل (أكتف)', className: 'text-[#15803D] font-bold' },
    valid: { label: 'غير منتهي', className: 'text-[#0B6E7D] font-bold' },
    expired: { label: 'منتهي', className: 'text-[#B91C1C] font-bold' },
  };

  const filterButtons: {
    key: CardFilterKey;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'active', label: 'الأكتف / قيد التشغيل', count: counts.active, icon: Activity },
    { key: 'valid', label: 'غير منتهية', count: counts.valid, icon: CheckCircle2 },
    { key: 'expired', label: 'منتهية', count: counts.expired, icon: Ban },
    { key: 'all', label: 'كل الكروت', count: counts.all, icon: Layers },
  ];

  const neighborFilterButtons: {
    key: NeighborFilterKey;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'all', label: 'الكل', count: nbCounts.all, icon: Layers },
    { key: 'antenna', label: 'أنتينات', count: nbCounts.antenna, icon: Radio },
    { key: 'modem', label: 'مودمات', count: nbCounts.modem, icon: Wifi },
    { key: 'router', label: 'راوترات', count: nbCounts.router, icon: RouterIcon },
  ];

  return (
    <div className="space-y-5">
      {/* Top 2-button Segmented Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-white border border-[#E2E8F0] rounded-2xl">
        <button
          type="button"
          onClick={() => onChangeSubView('cards')}
          className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all ${
            subView === 'cards'
              ? 'bg-[#0B6E7D] text-white shadow-sm'
              : 'text-[#475569] hover:bg-[#F8FAFC]'
          }`}
        >
          <Activity className="w-4 h-4 shrink-0" />
          <span>الكروت والأكتف</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeSubView('neighbors')}
          className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all ${
            subView === 'neighbors'
              ? 'bg-[#0B6E7D] text-white shadow-sm'
              : 'text-[#475569] hover:bg-[#F8FAFC]'
          }`}
        >
          <Radio className="w-4 h-4 shrink-0" />
          <span className="truncate">النيبورس (الأجهزة المتصلة)</span>
        </button>
      </div>

      {subView === 'cards' ? (
        <>
          {/* Header + Refresh Button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">الأكتف والبحث عن الكروت</h2>
              <p className="text-sm text-[#64748B] mt-0.5">
                {routerCards
                  ? 'يعرض البيانات المباشرة من الراوتر (RouterOS v7)'
                  : 'ابحث عن أي كرت وفلتر الكروت حسب الحالة: قيد التشغيل (أكتف)، غير منتهي، منتهي'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefreshFromRouter}
              disabled={loading}
              className="h-11 px-4 rounded-xl bg-[#0B6E7D] text-white text-sm font-bold hover:bg-[#095965] active:scale-[0.98] transition-all disabled:opacity-60 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'جاري التحديث...' : 'تحديث الأكتف'}</span>
            </button>
          </div>

          {syncError && (
            <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3.5 text-xs sm:text-sm text-[#92400E] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{syncError}</span>
            </div>
          )}

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              placeholder="ابحث عن الكرت (اسم المستخدم أو كلمة المرور أو البروفايل)..."
              className="w-full h-12 ps-11 pe-4 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
            />
          </div>

          {/* Prominent Status Filter Buttons */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {filterButtons.map((btn) => {
              const Icon = btn.icon;
              const active = activeFilter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => {
                    onChangeFilter(btn.key);
                    setVisibleCount(PAGE_STEP);
                  }}
                  className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border text-start transition-all flex items-center justify-between gap-2 ${
                    active
                      ? 'border-[#0B6E7D] bg-[#0B6E7D] text-white shadow-sm'
                      : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#0B6E7D]'}`} />
                    <span className="text-xs sm:text-sm font-bold truncate">{btn.label}</span>
                  </span>
                  <span
                    className={`font-mono text-sm font-extrabold tabular-nums shrink-0 ${
                      active ? 'text-white' : 'text-[#475569]'
                    }`}
                  >
                    {btn.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Results List */}
          {records.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 text-center space-y-2">
              <h3 className="text-base font-bold text-[#0F172A]">لا توجد كروت متاحة حالياً</h3>
              <p className="text-sm text-[#64748B] max-w-md mx-auto">
                ولّد دفعة كروت من تبويب &quot;التوليد&quot; لتظهر هنا تلقائياً مع إمكانية البحث وتصنيفها بين قيد التشغيل وغير منتهية ومنتهية.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-1.5">
              <h3 className="text-sm font-bold text-[#0F172A]">لا توجد نتائج مطابقة للبحث أو الفلتر</h3>
              <p className="text-xs text-[#64748B]">جرّب تغيير كلمة البحث أو اختيار &quot;كل الكروت&quot;.</p>
            </div>
          ) : (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden divide-y divide-[#F1F5F9]">
              {shown.map((card) => {
                const meta = statusMeta[card.status];
                return (
                  <div
                    key={`${card.source}-${card.username}`}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span className="text-sm sm:text-base font-mono font-bold text-[#0F172A] tabular-nums" dir="ltr">
                          {card.username}
                        </span>
                        {card.password && (
                          <>
                            <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                            <span className="text-xs font-mono text-[#475569] tabular-nums" dir="ltr">
                              P: {card.password}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                        <span className={`text-xs ${meta.className}`}>{meta.label}</span>
                      </div>

                      <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                        <span className="font-mono" dir="ltr">{card.profile}</span>
                        {card.uptime && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr">مدة الاتصال: {card.uptime}</span>
                          </>
                        )}
                        {card.clientIp && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono" dir="ltr">{card.clientIp}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {card.source === 'local' && (
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateCardStatus(card.username, 'active')}
                          className={`h-9 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                            card.status === 'active'
                              ? 'bg-[#15803D] text-white'
                              : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#DCFCE7] hover:text-[#15803D]'
                          }`}
                        >
                          قيد التشغيل
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateCardStatus(card.username, 'valid')}
                          className={`h-9 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                            card.status === 'valid'
                              ? 'bg-[#0B6E7D] text-white'
                              : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#E6F4F6] hover:text-[#0B6E7D]'
                          }`}
                        >
                          غير منتهي
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateCardStatus(card.username, 'expired')}
                          className={`h-9 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                            card.status === 'expired'
                              ? 'bg-[#B91C1C] text-white'
                              : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#FEF2F2] hover:text-[#B91C1C]'
                          }`}
                        >
                          منتهي
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {filtered.length > visibleCount && (
                <div className="p-4 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
                    className="h-10 px-5 rounded-xl border border-[#CBD5E1] bg-white text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    عرض المزيد ({filtered.length - visibleCount} متبقي)
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Neighbors Header + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">النيبورس — المودمات والأنتينات</h2>
              <p className="text-sm text-[#64748B] mt-0.5">
                {routerNeighbors
                  ? 'يعرض الأجهزة المتصلة مباشرة من الراوتر (/ip/neighbor)'
                  : 'الأجهزة المتصلة بالشبكة (المودمات، الأنتينات، والراوترات) عبر قائمة النيبورس'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setNbFormError(null);
                  setShowAddForm((prev) => !prev);
                }}
                className="h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4 text-[#0B6E7D]" />}
                <span>{showAddForm ? 'إلغاء' : 'إضافة جهاز يدوياً'}</span>
              </button>

              <button
                type="button"
                onClick={handleRefreshNeighbors}
                disabled={nbLoading}
                className="h-11 px-4 rounded-xl bg-[#0B6E7D] text-white text-sm font-bold hover:bg-[#095965] active:scale-[0.98] transition-all disabled:opacity-60 inline-flex items-center gap-2 whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${nbLoading ? 'animate-spin' : ''}`} />
                <span>{nbLoading ? 'جاري التحديث...' : 'تحديث النيبورس من الراوتر'}</span>
              </button>
            </div>
          </div>

          {nbError && (
            <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3.5 text-xs sm:text-sm text-[#92400E] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{nbError}</span>
            </div>
          )}

          {/* Inline Manual Add Neighbor Form */}
          {showAddForm && (
            <form
              onSubmit={handleAddLocalNeighbor}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F172A]">إضافة مودم أو أنتينا أو راوتر يدوياً</h3>
                <span className="text-xs text-[#64748B]">يُحفظ محلياً على هذا الجهاز</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="nb-identity" className="block text-xs font-bold text-[#334155] mb-1.5">
                    الاسم / الهوية (Identity)
                  </label>
                  <input
                    id="nb-identity"
                    type="text"
                    value={nbForm.identity}
                    onChange={(e) => setNbForm({ ...nbForm, identity: e.target.value })}
                    placeholder="مثال: Sector-North / Modem-01"
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>

                <div>
                  <label htmlFor="nb-type" className="block text-xs font-bold text-[#334155] mb-1.5">
                    نوع الجهاز
                  </label>
                  <select
                    id="nb-type"
                    value={nbForm.deviceType}
                    onChange={(e) =>
                      setNbForm({ ...nbForm, deviceType: e.target.value as NeighborDeviceType })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  >
                    <option value="antenna">أنتينا (Antenna)</option>
                    <option value="modem">مودم (Modem / AP)</option>
                    <option value="router">راوتر (MikroTik Router)</option>
                    <option value="other">جهاز شبكة أخرى</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="nb-ip" className="block text-xs font-bold text-[#334155] mb-1.5">
                    عنوان IP
                  </label>
                  <input
                    id="nb-ip"
                    type="text"
                    dir="ltr"
                    value={nbForm.address}
                    onChange={(e) => setNbForm({ ...nbForm, address: e.target.value })}
                    placeholder="192.168.1.20"
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>

                <div>
                  <label htmlFor="nb-mac" className="block text-xs font-bold text-[#334155] mb-1.5">
                    عنوان MAC
                  </label>
                  <input
                    id="nb-mac"
                    type="text"
                    dir="ltr"
                    value={nbForm.macAddress}
                    onChange={(e) => setNbForm({ ...nbForm, macAddress: e.target.value })}
                    placeholder="AA:BB:CC:DD:EE:FF"
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>

                <div>
                  <label htmlFor="nb-iface" className="block text-xs font-bold text-[#334155] mb-1.5">
                    الواجهة (Interface)
                  </label>
                  <input
                    id="nb-iface"
                    type="text"
                    dir="ltr"
                    value={nbForm.iface}
                    onChange={(e) => setNbForm({ ...nbForm, iface: e.target.value })}
                    placeholder="ether2 / bridge"
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>

                <div>
                  <label htmlFor="nb-platform" className="block text-xs font-bold text-[#334155] mb-1.5">
                    الشركة / الموديل (اختياري)
                  </label>
                  <input
                    id="nb-platform"
                    type="text"
                    dir="ltr"
                    value={nbForm.platform}
                    onChange={(e) => setNbForm({ ...nbForm, platform: e.target.value })}
                    placeholder="Ubiquiti / TP-Link / MikroTik"
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>
              </div>

              {nbFormError && (
                <p className="text-xs font-semibold text-[#B91C1C]">{nbFormError}</p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#0B6E7D] text-white text-xs sm:text-sm font-bold hover:bg-[#095965]"
                >
                  حفظ الجهاز في النيبورس
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="h-10 px-4 rounded-xl border border-[#CBD5E1] bg-white text-xs sm:text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}

          {/* Neighbors Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
            <input
              type="search"
              value={nbQuery}
              onChange={(e) => setNbQuery(e.target.value)}
              placeholder="ابحث بالاسم أو IP أو MAC أو الواجهة..."
              className="w-full h-12 ps-11 pe-4 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
            />
          </div>

          {/* Device Type Filter Buttons */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {neighborFilterButtons.map((btn) => {
              const Icon = btn.icon;
              const active = nbFilter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setNbFilter(btn.key)}
                  className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border text-start transition-all flex items-center justify-between gap-2 ${
                    active
                      ? 'border-[#0B6E7D] bg-[#0B6E7D] text-white shadow-sm'
                      : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#0B6E7D]'}`} />
                    <span className="text-xs sm:text-sm font-bold truncate">{btn.label}</span>
                  </span>
                  <span
                    className={`font-mono text-sm font-extrabold tabular-nums shrink-0 ${
                      active ? 'text-white' : 'text-[#475569]'
                    }`}
                  >
                    {btn.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Neighbors List */}
          {allNeighbors.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 text-center space-y-2">
              <h3 className="text-base font-bold text-[#0F172A]">لا توجد أجهزة في قائمة النيبورس حالياً</h3>
              <p className="text-sm text-[#64748B] max-w-md mx-auto">
                اضغط &quot;تحديث النيبورس من الراوتر&quot; عند الاتصال بـ RouterOS v7 لجلب المودمات والأنتينات تلقائياً، أو اضغط &quot;إضافة جهاز يدوياً&quot; لتسجيلها محلياً.
              </p>
            </div>
          ) : filteredNeighbors.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-1.5">
              <h3 className="text-sm font-bold text-[#0F172A]">لا توجد أجهزة مطابقة للبحث أو الفلتر</h3>
              <p className="text-xs text-[#64748B]">جرّب تغيير كلمة البحث أو اختيار &quot;الكل&quot;.</p>
            </div>
          ) : (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden divide-y divide-[#F1F5F9]">
              {filteredNeighbors.map((device) => {
                const meta = NEIGHBOR_TYPE_META[device.deviceType] ?? NEIGHBOR_TYPE_META.other;
                const DeviceIcon = meta.icon;
                return (
                  <div
                    key={`${device.source}-${device.id}`}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#F1F5F9] flex items-center justify-center shrink-0 mt-0.5">
                        <DeviceIcon className={`w-4 h-4 ${meta.colorClass}`} />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-sm sm:text-base font-bold text-[#0F172A] break-all">
                            {device.identity}
                          </span>
                          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                          <span className={`text-xs font-bold ${meta.colorClass}`}>
                            {meta.label}
                          </span>
                          {device.source === 'router' && (
                            <>
                              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                              <span className="text-xs font-semibold text-[#15803D]">مباشر</span>
                            </>
                          )}
                        </div>

                        <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                          <span className="font-mono text-[#334155]" dir="ltr">
                            IP: {device.address}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono" dir="ltr">
                            MAC: {device.macAddress}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono" dir="ltr">
                            {device.iface}
                          </span>
                          {(device.platform && device.platform !== '—') || device.board ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span dir="ltr">
                                {[device.platform !== '—' ? device.platform : '', device.board]
                                  .filter(Boolean)
                                  .join(' ')}
                              </span>
                            </>
                          ) : null}
                          {device.uptime && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span dir="ltr">تشغيل: {device.uptime}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {device.source === 'local' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLocalNeighbor(device.id)}
                        className="h-9 px-3 rounded-lg bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
