import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  Package,
  Palette,
  History,
  LogOut,
  FileCode2,
  Router,
  X,
  Activity,
  Search,
  Radio,
} from 'lucide-react';
import type {
  CardDesignSettings,
  CardStatus,
  CustomTemplate,
  GenerationBatch,
  GeneratorOptions,
  MainTab,
  NeighborDevice,
  PackageItem,
  SavedDesignPreset,
  SessionState,
} from './types/app';
import {
  loadAutoSync,
  loadCardStatuses,
  loadCustomTemplates,
  loadDesign,
  loadGeneratorOptions,
  loadHistory,
  loadNeighbors,
  loadPackageDesigns,
  loadPackages,
  loadSavedDesigns,
  loadSavedRouter,
  saveAutoSync,
  saveCardStatuses,
  saveCustomTemplates,
  saveDesign,
  saveGeneratorOptions,
  saveHistory,
  saveNeighbors,
  savePackageDesigns,
  savePackages,
  saveSavedDesigns,
} from './utils/storage';
import { generateUniqueVouchers, syncBatchToRouter } from './utils/generator';
import { downloadStandaloneHtml } from './utils/exportStandaloneHtml';
import { LoginScreen } from './components/LoginScreen';
import { GeneratorTab } from './components/GeneratorTab';
import { PackagesTab } from './components/PackagesTab';
import { DesignTab } from './components/DesignTab';
import { HistoryTab } from './components/HistoryTab';
import {
  CardsStatusTab,
  type CardFilterKey,
  type CardsSubView,
} from './components/CardsStatusTab';
import { PrintPreviewModal } from './components/PrintPreviewModal';

const NAV_ITEMS: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'generate', label: 'التوليد', icon: LayoutGrid },
  { id: 'packages', label: 'الباقات', icon: Package },
  { id: 'design', label: 'التصميم', icon: Palette },
  { id: 'cards', label: 'الأكتف', icon: Activity },
  { id: 'history', label: 'السجل', icon: History },
];

export default function App() {
  const [savedRouter] = useState(() => loadSavedRouter());
  const [session, setSession] = useState<SessionState | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('generate');

  const [packages, setPackages] = useState<PackageItem[]>(() => loadPackages());
  const [design, setDesign] = useState<CardDesignSettings>(() => loadDesign());
  const [packageDesigns, setPackageDesigns] = useState<Record<string, CardDesignSettings>>(() =>
    loadPackageDesigns()
  );
  const [designTargetPkgId, setDesignTargetPkgId] = useState<string>('');
  const [customTemplates, setCustomTemplates] = useState<CustomTemplate[]>(() => loadCustomTemplates());
  const [savedDesigns, setSavedDesigns] = useState<SavedDesignPreset[]>(() => loadSavedDesigns());
  const [history, setHistory] = useState<GenerationBatch[]>(() => loadHistory());
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => loadAutoSync());
  const [syncingBatchId, setSyncingBatchId] = useState<string | null>(null);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, CardStatus>>(() => loadCardStatuses());
  const [neighbors, setNeighbors] = useState<NeighborDevice[]>(() => loadNeighbors());
  const [cardFilter, setCardFilter] = useState<CardFilterKey>('all');
  const [cardsSubView, setCardsSubView] = useState<CardsSubView>('cards');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [genOptions, setGenOptions] = useState<GeneratorOptions>(() => {
    const opts = loadGeneratorOptions();
    const pkgs = loadPackages();
    return {
      ...opts,
      packageId: opts.packageId && pkgs.some((p) => p.id === opts.packageId)
        ? opts.packageId
        : pkgs[0]?.id ?? '',
    };
  });

  const [genError, setGenError] = useState<string | null>(null);
  const [previewBatch, setPreviewBatch] = useState<GenerationBatch | null>(null);
  const [editingFromPreview, setEditingFromPreview] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Keep generator packageId synced when packages change
  useEffect(() => {
    if (packages.length > 0 && !packages.some((p) => p.id === genOptions.packageId)) {
      const next = { ...genOptions, packageId: packages[0].id };
      setGenOptions(next);
      saveGeneratorOptions(next);
    }
  }, [packages, genOptions]);

  const handleSavePackages = (next: PackageItem[]) => {
    setPackages(next);
    const res = savePackages(next);
    if (!res.ok && res.error) showToast(res.error);
  };

  const getDesignForPackage = (pkgId?: string): CardDesignSettings => {
    if (pkgId && packageDesigns[pkgId]) return packageDesigns[pkgId];
    return design;
  };

  const activeEditorDesign = designTargetPkgId
    ? packageDesigns[designTargetPkgId] ?? design
    : design;

  const handleChangeDesign = (next: CardDesignSettings) => {
    if (designTargetPkgId) {
      const nextMap = { ...packageDesigns, [designTargetPkgId]: next };
      setPackageDesigns(nextMap);
      const res = savePackageDesigns(nextMap);
      if (!res.ok && res.error) showToast(res.error);
      return;
    }
    setDesign(next);
    const res = saveDesign(next);
    if (!res.ok && res.error) showToast(res.error);
  };

  const handleResetPackageDesign = (pkgId: string) => {
    const nextMap = { ...packageDesigns };
    delete nextMap[pkgId];
    setPackageDesigns(nextMap);
    savePackageDesigns(nextMap);
    showToast('تمت إعادة الباقة لاستخدام التصميم العام.');
  };

  const cloneDesign = (src: CardDesignSettings): CardDesignSettings => ({
    ...src,
    networkPos: { ...src.networkPos },
    pricePos: { ...src.pricePos },
    dataPos: { ...src.dataPos },
    daysPos: { ...src.daysPos },
    hoursPos: { ...src.hoursPos },
    durationPos: { ...src.durationPos },
    phonePos: { ...src.phonePos },
  });

  const handleSaveCurrentDesign = () => {
    if (designTargetPkgId) {
      const nextMap = { ...packageDesigns, [designTargetPkgId]: cloneDesign(activeEditorDesign) };
      setPackageDesigns(nextMap);
      const res = savePackageDesigns(nextMap);
      if (!res.ok && res.error) {
        showToast(res.error);
      } else {
        const pkgName = packages.find((p) => p.id === designTargetPkgId)?.profile ?? 'الباقة';
        showToast(`تم حفظ التصميم الخاص بـ "${pkgName}".`);
      }
      return;
    }
    const res = saveDesign(design);
    if (!res.ok && res.error) {
      showToast(res.error);
    } else {
      showToast('تم حفظ التصميم العام على هذا الجهاز.');
    }
  };

  const handleSaveDesignPreset = (name: string) => {
    const preset: SavedDesignPreset = {
      id: `dsn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      design: cloneDesign(activeEditorDesign),
      savedAt: new Date().toISOString(),
    };
    const next = [preset, ...savedDesigns];
    setSavedDesigns(next);
    handleSaveCurrentDesign();
    const res = saveSavedDesigns(next);
    if (!res.ok && res.error) {
      showToast(res.error);
    } else {
      showToast(`تم حفظ التصميم "${name}".`);
    }
  };

  const handleUpdateDesignPreset = (id: string) => {
    const now = new Date().toISOString();
    const next = savedDesigns.map((item) =>
      item.id === id ? { ...item, design: cloneDesign(activeEditorDesign), savedAt: now } : item
    );
    setSavedDesigns(next);
    handleSaveCurrentDesign();
    const res = saveSavedDesigns(next);
    if (!res.ok && res.error) {
      showToast(res.error);
    } else {
      showToast('تم تحديث التصميم المحفوظ بالتعديلات الحالية.');
    }
  };

  const handleLoadDesignPreset = (preset: SavedDesignPreset) => {
    const cloned = cloneDesign(preset.design);
    handleChangeDesign(cloned);
    showToast(`تم تطبيق التصميم "${preset.name}".`);
  };

  const handleRenameDesignPreset = (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const next = savedDesigns.map((item) =>
      item.id === id ? { ...item, name: trimmed, savedAt: new Date().toISOString() } : item
    );
    setSavedDesigns(next);
    const res = saveSavedDesigns(next);
    if (!res.ok && res.error) {
      showToast(res.error);
    } else {
      showToast(`تم تعديل اسم التصميم إلى "${trimmed}".`);
    }
  };

  const handleDeleteDesignPreset = (id: string) => {
    const next = savedDesigns.filter((item) => item.id !== id);
    setSavedDesigns(next);
    saveSavedDesigns(next);
    showToast('تم حذف التصميم المحفوظ.');
  };

  const handleAddCustomTemplate = (tpl: CustomTemplate) => {
    const next = [tpl, ...customTemplates];
    setCustomTemplates(next);
    const res = saveCustomTemplates(next);
    if (!res.ok && res.error) {
      showToast(res.error);
    } else {
      showToast('تم حفظ التصميم في المكتبة المحلية.');
    }
  };

  const handleRenameCustomTemplate = (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const next = customTemplates.map((t) => (t.id === id ? { ...t, name: trimmed } : t));
    setCustomTemplates(next);
    const res = saveCustomTemplates(next);
    if (!res.ok && res.error) {
      showToast(res.error);
    } else {
      showToast(`تمت تسمية التصميم باسم "${trimmed}".`);
    }
  };

  const handleDeleteCustomTemplate = (id: string) => {
    const next = customTemplates.filter((t) => t.id !== id);
    setCustomTemplates(next);
    saveCustomTemplates(next);
    if (design.templateId === `custom:${id}`) {
      handleChangeDesign({ ...design, templateId: 'blue-bar' });
    }
  };

  const handleChangeGeneratorOptions = (next: GeneratorOptions) => {
    setGenError(null);
    setGenOptions(next);
    saveGeneratorOptions(next);
  };

  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === genOptions.packageId) || packages[0] || null,
    [packages, genOptions.packageId]
  );

  const generatorDesign = useMemo(
    () => (selectedPackage && packageDesigns[selectedPackage.id] ? packageDesigns[selectedPackage.id] : design),
    [selectedPackage, packageDesigns, design]
  );

  const activeCustomImageUrl = useMemo(() => {
    if (!activeEditorDesign.templateId.startsWith('custom:')) return undefined;
    return customTemplates.find((t) => `custom:${t.id}` === activeEditorDesign.templateId)?.dataUrl;
  }, [activeEditorDesign.templateId, customTemplates]);

  const updateBatchSync = (batchId: string, patch: Partial<GenerationBatch>) => {
    setHistory((prev) => {
      const next = prev.map((b) => (b.id === batchId ? { ...b, ...patch } : b));
      saveHistory(next);
      return next;
    });
    setPreviewBatch((prev) => (prev && prev.id === batchId ? { ...prev, ...patch } : prev));
  };

  const handleSyncSingleBatch = async (batch: GenerationBatch) => {
    if (!session?.router || session.mode !== 'live') {
      showToast('اتصل براوتر RouterOS v7 أولاً لإضافة الكروت إلى اليوزرمانجر.');
      return;
    }
    setSyncingBatchId(batch.id);
    const res = await syncBatchToRouter(session.router, batch);
    setSyncingBatchId(null);

    if (res.ok) {
      updateBatchSync(batch.id, {
        syncStatus: 'synced',
        syncedAt: new Date().toISOString(),
        syncedCount: res.syncedCount,
        syncMessage: undefined,
      });
      showToast(`تمت إضافة ${res.syncedCount} كرتاً من "${batch.packageSnapshot.profile}" إلى اليوزرمانجر.`);
    } else {
      updateBatchSync(batch.id, {
        syncStatus: 'error',
        syncedCount: res.syncedCount,
        syncMessage: res.error,
      });
      if (res.error) showToast(res.error);
    }
  };

  const handleSyncAllPending = async () => {
    if (!session?.router || session.mode !== 'live' || session.routerOsVersion !== 'v7') return;
    const pending = history.filter((b) => b.syncStatus !== 'synced');
    if (pending.length === 0) return;
    for (const batch of pending) {
      setSyncingBatchId(batch.id);
      const res = await syncBatchToRouter(session.router, batch);
      if (res.ok) {
        updateBatchSync(batch.id, {
          syncStatus: 'synced',
          syncedAt: new Date().toISOString(),
          syncedCount: res.syncedCount,
          syncMessage: undefined,
        });
      } else {
        updateBatchSync(batch.id, {
          syncStatus: 'error',
          syncedCount: res.syncedCount,
          syncMessage: res.error,
        });
        if (res.error) showToast(res.error);
        break;
      }
    }
    setSyncingBatchId(null);
  };

  useEffect(() => {
    if (!autoSyncEnabled || !session?.router || session.mode !== 'live' || session.routerOsVersion !== 'v7') {
      return;
    }
    const onOnline = () => {
      void handleSyncAllPending();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSyncEnabled, session, history.length]);

  const handleGenerateAndPreview = () => {
    setGenError(null);
    if (!selectedPackage) {
      setGenError('الرجاء اختيار أو إضافة باقة أولاً.');
      return;
    }

    const result = generateUniqueVouchers({
      ...genOptions,
      packageId: selectedPackage.id,
    });

    if (result.error || result.cards.length === 0) {
      setGenError(result.error ?? 'تعذر توليد الكروت.');
      return;
    }

    const resolvedPkgDesign = cloneDesign(getDesignForPackage(selectedPackage.id));
    const resolvedCustomUrl = resolvedPkgDesign.templateId.startsWith('custom:')
      ? customTemplates.find((t) => `custom:${t.id}` === resolvedPkgDesign.templateId)?.dataUrl
      : undefined;

    const batch: GenerationBatch = {
      id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      packageSnapshot: { ...selectedPackage },
      options: { ...genOptions, packageId: selectedPackage.id },
      designSnapshot: resolvedPkgDesign,
      cards: result.cards,
      customTemplateDataUrl: resolvedCustomUrl,
      syncStatus: 'pending',
    };

    const nextHistory = [batch, ...history];
    setHistory(nextHistory);
    const saved = saveHistory(nextHistory);
    if (saved.error) showToast(saved.error);

    setEditingFromPreview(false);
    setPreviewBatch(batch);

    if (
      autoSyncEnabled &&
      session?.mode === 'live' &&
      session.routerOsVersion === 'v7' &&
      session.router &&
      (typeof navigator === 'undefined' || navigator.onLine)
    ) {
      void handleSyncSingleBatch(batch);
    }
  };

  const handleSelectPackageForGenerate = (packageId: string) => {
    const next = { ...genOptions, packageId };
    setGenOptions(next);
    saveGeneratorOptions(next);
    setActiveTab('generate');
  };

  const handleOpenHistoryBatch = (batch: GenerationBatch) => {
    setEditingFromPreview(false);
    setPreviewBatch(batch);
  };

  const handleDeleteHistoryBatch = (id: string) => {
    const next = history.filter((b) => b.id !== id);
    setHistory(next);
    saveHistory(next);
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
    showToast('تم مسح سجل الدفعات.');
  };

  const handleEditDesignFromPreview = () => {
    if (!previewBatch) return;
    setDesignTargetPkgId(previewBatch.packageSnapshot.id);
    setEditingFromPreview(true);
    setActiveTab('design');
  };

  const handleLogout = () => {
    setPreviewBatch(null);
    setEditingFromPreview(false);
    setSession(null);
  };

  const handleDownloadSingleFile = () => {
    downloadStandaloneHtml();
    showToast('تم تحميل ملف BS.NET.html الجاهز للمشاركة.');
  };

  if (!session) {
    return (
      <LoginScreen
        initialRouter={savedRouter}
        onEnterSession={(newSession) => {
          setSession(newSession);
          setActiveTab(packages.length === 0 ? 'packages' : 'generate');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A] flex flex-col">
      {/* Compact Sticky Top Bar (≤ 56px, respects 15% mobile cap) */}
      <header className="no-print sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#0B6E7D] text-white flex items-center justify-center shrink-0">
              <Router className="w-4 h-4" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap" dir="ltr">
              BS.NET
            </span>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`h-9 px-3.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#E6F4F6] text-[#0B6E7D]'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadSingleFile}
              title="تحميل كملف HTML واحد للمشاركة"
              className="h-9 px-2.5 sm:px-3 rounded-lg border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-4 h-4 text-[#0B6E7D]" />
              <span className="hidden sm:inline">تحميل HTML للمشاركة</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-2.5 sm:px-3 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#FEF2F2] hover:text-[#B91C1C] hover:border-[#FECACA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">تغيير الراوتر / خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="no-print flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-10 space-y-4">
        {/* Clean unboxed session context line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className={session.mode === 'live' ? 'text-[#15803D] font-bold' : 'text-[#B45309] font-bold'}>
              {session.mode === 'live' ? 'متصل بالراوتر' : 'وضع التجربة / التصميم دون اتصال'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#0B6E7D]" dir="ltr">
              RouterOS {session.routerOsVersion}
            </span>
            {session.router?.host && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#334155]" dir="ltr">
                  {session.router.host}
                  {session.router.port ? `:${session.router.port}` : ''}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{packages.length} باقات</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{history.length} دفعات بالسجل</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCardsSubView('cards');
                setCardFilter('active');
                setActiveTab('cards');
              }}
              className="h-9 px-3 rounded-lg bg-[#E6F4F6] text-[#0B6E7D] hover:bg-[#D2ECEF] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>الأكتف</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCardsSubView('cards');
                setCardFilter('all');
                setActiveTab('cards');
                window.setTimeout(() => searchInputRef.current?.focus(), 60);
              }}
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 text-[#0B6E7D]" />
              <span>بحث عن الكروت</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCardsSubView('neighbors');
                setActiveTab('cards');
              }}
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5 text-[#0B6E7D]" />
              <span>النيبورس</span>
            </button>
          </div>
        </div>

        {/* Active Tab View */}
        {activeTab === 'generate' && (
          <GeneratorTab
            packages={packages}
            options={genOptions}
            design={generatorDesign}
            customTemplates={customTemplates}
            error={genError}
            hasCustomPackageDesign={Boolean(selectedPackage && packageDesigns[selectedPackage.id])}
            onChangeOptions={handleChangeGeneratorOptions}
            onGenerateAndPreview={handleGenerateAndPreview}
            onGoToPackages={() => setActiveTab('packages')}
            onGoToDesign={(pkgId) => {
              setDesignTargetPkgId(pkgId ?? '');
              setActiveTab('design');
            }}
          />
        )}

        {activeTab === 'packages' && (
          <PackagesTab
            packages={packages}
            isDemoMode={session.mode === 'demo'}
            onSavePackages={handleSavePackages}
            onSelectForGenerate={handleSelectPackageForGenerate}
          />
        )}

        {activeTab === 'design' && (
          <DesignTab
            design={activeEditorDesign}
            packages={packages}
            designTargetPkgId={designTargetPkgId}
            hasPackageDesign={Boolean(designTargetPkgId && packageDesigns[designTargetPkgId])}
            packageDesignIds={Object.keys(packageDesigns)}
            customTemplates={customTemplates}
            savedDesigns={savedDesigns}
            samplePackage={
              designTargetPkgId
                ? packages.find((p) => p.id === designTargetPkgId) ?? selectedPackage
                : selectedPackage
            }
            voucherType={genOptions.voucherType}
            samePassAsUser={genOptions.samePassAsUser}
            codeLength={genOptions.codeLength}
            onChangeCodeLength={(codeLength) =>
              handleChangeGeneratorOptions({ ...genOptions, codeLength })
            }
            onChangeDesignTargetPkg={setDesignTargetPkgId}
            onResetPackageDesign={handleResetPackageDesign}
            onChangeVoucherType={(voucherType) =>
              handleChangeGeneratorOptions({ ...genOptions, voucherType })
            }
            onChangeSamePass={(samePassAsUser) =>
              handleChangeGeneratorOptions({ ...genOptions, samePassAsUser })
            }
            onChangeDesign={handleChangeDesign}
            onSaveCurrentDesign={handleSaveCurrentDesign}
            onSaveDesignPreset={handleSaveDesignPreset}
            onUpdateDesignPreset={handleUpdateDesignPreset}
            onRenameDesignPreset={handleRenameDesignPreset}
            onLoadDesignPreset={handleLoadDesignPreset}
            onDeleteDesignPreset={handleDeleteDesignPreset}
            onAddCustomTemplate={handleAddCustomTemplate}
            onRenameCustomTemplate={handleRenameCustomTemplate}
            onDeleteCustomTemplate={handleDeleteCustomTemplate}
            onOpenPreview={
              previewBatch
                ? () => setEditingFromPreview(false)
                : undefined
            }
          />
        )}

        {activeTab === 'cards' && (
          <CardsStatusTab
            session={session}
            history={history}
            statusOverrides={statusOverrides}
            activeFilter={cardFilter}
            subView={cardsSubView}
            localNeighbors={neighbors}
            searchInputRef={searchInputRef}
            onChangeFilter={setCardFilter}
            onChangeSubView={setCardsSubView}
            onUpdateCardStatus={(username, nextStatus) => {
              const next = { ...statusOverrides, [username]: nextStatus };
              setStatusOverrides(next);
              const saved = saveCardStatuses(next);
              if (!saved.ok && saved.error) showToast(saved.error);
            }}
            onSaveNeighbors={(next) => {
              setNeighbors(next);
              const saved = saveNeighbors(next);
              if (!saved.ok && saved.error) showToast(saved.error);
            }}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            batches={history}
            routerOsVersion={session.routerOsVersion}
            isLiveMode={session.mode === 'live'}
            autoSyncEnabled={autoSyncEnabled}
            syncingBatchId={syncingBatchId}
            onToggleAutoSync={(enabled) => {
              setAutoSyncEnabled(enabled);
              saveAutoSync(enabled);
            }}
            onSyncBatch={handleSyncSingleBatch}
            onSyncAllPending={handleSyncAllPending}
            onOpenBatchPreview={handleOpenHistoryBatch}
            onDeleteBatch={handleDeleteHistoryBatch}
            onClearAll={handleClearHistory}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone, h-16, combined sticky height ~120px) */}
      <nav
        aria-label="التنقل السفلي"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  active ? 'text-[#0B6E7D] font-bold' : 'text-[#64748B] font-medium'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mandatory Full-Screen A4 Print Preview Modal */}
      {previewBatch && !editingFromPreview && (() => {
        const previewDesign =
          packageDesigns[previewBatch.packageSnapshot.id] ?? previewBatch.designSnapshot ?? design;
        const previewCustomUrl = previewDesign.templateId.startsWith('custom:')
          ? customTemplates.find((t) => `custom:${t.id}` === previewDesign.templateId)?.dataUrl ??
            previewBatch.customTemplateDataUrl
          : previewBatch.customTemplateDataUrl;

        return (
          <PrintPreviewModal
            batch={previewBatch}
            liveDesign={previewDesign}
            customImageUrl={previewCustomUrl}
            canSyncToRouter={session.mode === 'live' && session.routerOsVersion === 'v7'}
            syncingBatch={syncingBatchId === previewBatch.id}
            onSyncBatch={() => handleSyncSingleBatch(previewBatch)}
            onEditDesign={handleEditDesignFromPreview}
            onClose={() => {
              setPreviewBatch(null);
              setEditingFromPreview(false);
            }}
          />
        );
      })()}

      {/* Subtle Toast Notice */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-auto md:start-6 z-40 bg-[#0F172A] text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 max-w-[92vw]"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="إغلاق التنبيه"
            className="text-white/70 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
