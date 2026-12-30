import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2, RotateCcw, Eye, Move, Save, Check, RefreshCw, Crosshair, AlignCenter, Pencil, SlidersHorizontal } from 'lucide-react';
import type {
  CardDesignSettings,
  CustomTemplate,
  ElementTransform,
  MovableElementKey,
  PackageItem,
  SavedDesignPreset,
  VoucherType,
} from '../types/app';
import { BUILT_IN_TEMPLATES, CODE_LENGTH_PRESETS, DEFAULT_DESIGN, LIGHT_COLOR_PALETTES } from '../constants/templates';
import {
  formatArabicDate,
  getPackageDataLabel,
  getPackageDaysLabel,
  getPackageHoursLabel,
  getPackagePriceLabel,
} from '../utils/generator';
import { estimateDataUrlKB, readAndCompressImageFile } from '../utils/image';
import { VoucherCard } from './VoucherCard';

interface DesignTabProps {
  design: CardDesignSettings;
  packages: PackageItem[];
  designTargetPkgId: string;
  hasPackageDesign: boolean;
  packageDesignIds: string[];
  customTemplates: CustomTemplate[];
  savedDesigns: SavedDesignPreset[];
  samplePackage: PackageItem | null;
  voucherType: VoucherType;
  samePassAsUser: boolean;
  codeLength: number;
  onChangeCodeLength: (len: number) => void;
  onChangeDesignTargetPkg: (pkgId: string) => void;
  onResetPackageDesign: (pkgId: string) => void;
  onChangeVoucherType: (next: VoucherType) => void;
  onChangeSamePass: (next: boolean) => void;
  onChangeDesign: (next: CardDesignSettings) => void;
  onSaveCurrentDesign: () => void;
  onSaveDesignPreset: (name: string) => void;
  onUpdateDesignPreset: (id: string) => void;
  onRenameDesignPreset: (id: string, name: string) => void;
  onLoadDesignPreset: (preset: SavedDesignPreset) => void;
  onDeleteDesignPreset: (id: string) => void;
  onAddCustomTemplate: (tpl: CustomTemplate) => void;
  onRenameCustomTemplate: (id: string, name: string) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onOpenPreview?: () => void;
}

const FALLBACK_SAMPLE_PKG: PackageItem = {
  id: 'sample',
  profile: 'PROFILE',
  price: 5,
  currency: 'ر.س',
  days: 1,
  hours: 24,
  dataLimitGB: 5,
  createdAt: '',
};

const MOVABLE_ELEMENTS: { key: MovableElementKey; label: string; minFont: number; maxFont: number }[] = [
  { key: 'code', label: 'الرمز', minFont: 4, maxFont: 22 },
  { key: 'network', label: 'اسم الشبكة', minFont: 3.5, maxFont: 16 },
  { key: 'data', label: 'الجيجا', minFont: 3.5, maxFont: 16 },
  { key: 'price', label: 'السعر', minFont: 3.5, maxFont: 16 },
  { key: 'days', label: 'الأيام', minFont: 3.5, maxFont: 16 },
  { key: 'hours', label: 'الساعات', minFont: 3.5, maxFont: 16 },
  { key: 'phone', label: 'رقم الدعم', minFont: 3.5, maxFont: 14 },
];

export const DesignTab: React.FC<DesignTabProps> = ({
  design,
  packages,
  designTargetPkgId,
  hasPackageDesign,
  packageDesignIds,
  customTemplates,
  savedDesigns,
  samplePackage,
  voucherType,
  samePassAsUser,
  codeLength,
  onChangeCodeLength,
  onChangeDesignTargetPkg,
  onResetPackageDesign,
  onChangeVoucherType,
  onChangeSamePass,
  onChangeDesign,
  onSaveCurrentDesign,
  onSaveDesignPreset,
  onUpdateDesignPreset,
  onRenameDesignPreset,
  onLoadDesignPreset,
  onDeleteDesignPreset,
  onAddCustomTemplate,
  onRenameCustomTemplate,
  onDeleteCustomTemplate,
  onOpenPreview,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedEl, setSelectedEl] = useState<MovableElementKey>('code');
  const [showCenterGuide, setShowCenterGuide] = useState<boolean>(true);
  const [presetName, setPresetName] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [savedFeedbackLabel, setSavedFeedbackLabel] = useState('تم حفظ التصميم بنجاح');
  const [editingTplId, setEditingTplId] = useState<string | null>(null);
  const [editingTplName, setEditingTplName] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const [showDimensions, setShowDimensions] = useState<boolean>(() =>
    design.templateId.startsWith('custom:')
  );

  const bgFit = design.bgFit ?? 'cover';
  const bgWidthPct = design.bgWidthPct ?? 100;
  const bgHeightPct = design.bgHeightPct ?? 100;
  const bgTopPct = design.bgTopPct ?? 0;
  const bgBottomPct = design.bgBottomPct ?? 0;
  const cardGapMm = design.cardGapMm ?? (design.templateId.startsWith('custom:') ? 0.2 : 0.6);

  const updateDimension = (
    key: 'bgWidthPct' | 'bgHeightPct' | 'bgTopPct' | 'bgBottomPct',
    value: number,
    min: number,
    max: number
  ) => {
    const clamped = Math.max(min, Math.min(max, Math.round(value)));
    onChangeDesign({ ...design, [key]: clamped });
  };

  const resetDimensions = () => {
    onChangeDesign({
      ...design,
      bgFit: design.templateId.startsWith('custom:') ? 'fill' : 'cover',
      bgWidthPct: 100,
      bgHeightPct: 100,
      bgTopPct: 0,
      bgBottomPct: 0,
      cardGapMm: design.templateId.startsWith('custom:') ? 0.2 : 0.6,
    });
  };

  const pkg = samplePackage ?? FALLBACK_SAMPLE_PKG;
  const activeCustom = design.templateId.startsWith('custom:')
    ? customTemplates.find((t) => `custom:${t.id}` === design.templateId)
    : undefined;

  const flashSaved = (label: string) => {
    setSavedFeedbackLabel(label);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2400);
  };

  const handleQuickSave = () => {
    const trimmed = presetName.trim();
    if (trimmed) {
      onSaveDesignPreset(trimmed);
      if (activeCustom) {
        onRenameCustomTemplate(activeCustom.id, trimmed);
      }
      setPresetName('');
      flashSaved(`تم حفظ التصميم باسم "${trimmed}"`);
      return;
    }
    onSaveCurrentDesign();
    flashSaved('تم حفظ التصميم بنجاح');
  };

  const handleSaveAsPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    const fallbackName =
      [
        design.networkName.trim(),
        (design.customDataText ?? '').trim(),
        (design.customDaysText ?? '').trim(),
      ]
        .filter(Boolean)
        .join(' - ') || `تصميم ${savedDesigns.length + 1}`;
    const finalName = trimmed || fallbackName;
    onSaveDesignPreset(finalName);
    if (trimmed && activeCustom) {
      onRenameCustomTemplate(activeCustom.id, trimmed);
    }
    setPresetName('');
    flashSaved(`تم حفظ التصميم باسم "${finalName}"`);
  };

  const handleCommitRenameTpl = (id: string) => {
    const trimmed = editingTplName.trim();
    if (trimmed) onRenameCustomTemplate(id, trimmed);
    setEditingTplId(null);
    setEditingTplName('');
  };

  const handleCommitRenamePreset = (id: string) => {
    const trimmed = editingPresetName.trim();
    if (trimmed) onRenameDesignPreset(id, trimmed);
    setEditingPresetId(null);
    setEditingPresetName('');
  };

  const getTransform = (key: MovableElementKey): ElementTransform => {
    switch (key) {
      case 'code':
        return { x: design.codeX, y: design.codeY, fontSize: design.codeFontSize };
      case 'network':
        return design.networkPos;
      case 'data':
        return design.dataPos;
      case 'days':
        return design.daysPos;
      case 'hours':
        return design.hoursPos;
      case 'price':
        return design.pricePos;
      case 'phone':
        return design.phonePos;
    }
  };

  const applyTransform = (key: MovableElementKey, next: Partial<ElementTransform>) => {
    const current = getTransform(key);
    const merged: ElementTransform = {
      x: next.x !== undefined ? Math.max(4, Math.min(96, Math.round(next.x))) : current.x,
      y: next.y !== undefined ? Math.max(6, Math.min(94, Math.round(next.y))) : current.y,
      fontSize: next.fontSize !== undefined ? next.fontSize : current.fontSize,
    };

    if (key === 'code') {
      onChangeDesign({
        ...design,
        codeX: merged.x,
        codeY: merged.y,
        codeFontSize: merged.fontSize,
      });
      return;
    }
    const fieldMap: Record<Exclude<MovableElementKey, 'code'>, keyof CardDesignSettings> = {
      network: 'networkPos',
      data: 'dataPos',
      days: 'daysPos',
      hours: 'hoursPos',
      price: 'pricePos',
      phone: 'phonePos',
    };
    onChangeDesign({
      ...design,
      [fieldMap[key]]: merged,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadNote(null);
    setUploading(true);
    try {
      const dataUrl = await readAndCompressImageFile(file);
      const kb = estimateDataUrlKB(dataUrl);
      const newTpl: CustomTemplate = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'تصميم من الجوال',
        dataUrl,
        createdAt: new Date().toISOString(),
      };
      onAddCustomTemplate(newTpl);
      onChangeDesign({
        ...design,
        templateId: `custom:${newTpl.id}`,
        ecoPrintMode: false,
        bgColor: '#FFFFFF',
        bgFit: 'fill',
        bgWidthPct: 100,
        bgHeightPct: 100,
        bgTopPct: 0,
        bgBottomPct: 0,
        cardGapMm: 0.2,
        showNetworkName: false,
        showSupportPhone: false,
        showDays: false,
        showHours: false,
        showData: false,
        showPrice: false,
        codeX: 50,
        codeY: 50,
      });
      setSelectedEl('code');
      setShowCenterGuide(true);
      setShowDimensions(true);
      setUploadNote(
        `تم رفع التصميم وتخفيف دقته (${kb} كيلوبايت) وإخفاء كل النصوص تلقائياً — حرّك الرقم الوهمي (${codeLength} أرقام) وتأكد من توسيطه قبل الطباعة.`
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذر تحميل الصورة.');
    } finally {
      setUploading(false);
    }
  };

  const selectBuiltIn = (id: string) => {
    const tpl = BUILT_IN_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    onChangeDesign({
      ...design,
      templateId: tpl.id,
      bgColor: tpl.bgColor,
      accentColor: tpl.accentColor,
      textColor: tpl.textColor,
      codeColor: tpl.codeColor,
    });
  };

  const handleResetAllPositions = () => {
    onChangeDesign({
      ...design,
      codeX: DEFAULT_DESIGN.codeX,
      codeY: DEFAULT_DESIGN.codeY,
      codeFontSize: DEFAULT_DESIGN.codeFontSize,
      networkPos: { ...DEFAULT_DESIGN.networkPos },
      pricePos: { ...DEFAULT_DESIGN.pricePos },
      dataPos: { ...DEFAULT_DESIGN.dataPos },
      daysPos: { ...DEFAULT_DESIGN.daysPos },
      hoursPos: { ...DEFAULT_DESIGN.hoursPos },
      durationPos: { ...DEFAULT_DESIGN.durationPos },
      phonePos: { ...DEFAULT_DESIGN.phonePos },
    });
  };

  // Drag any selected element directly inside the preview card (touch & mouse)
  const updatePositionFromPointer = (
    key: MovableElementKey,
    clientX: number,
    clientY: number
  ) => {
    const box = previewBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const xPct = ((clientX - rect.left) / rect.width) * 100;
    const yPct = ((clientY - rect.top) / rect.height) * 100;
    applyTransform(key, { x: xPct, y: yPct });
  };

  const handleElementPointerDown = (
    key: MovableElementKey,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedEl(key);
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updatePositionFromPointer(key, e.clientX, e.clientY);
  };

  const handlePreviewPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updatePositionFromPointer(selectedEl, e.clientX, e.clientY);
  };

  const handlePreviewPointerUp = () => {
    if (isDragging) setIsDragging(false);
  };

  const activeMeta =
    MOVABLE_ELEMENTS.find((item) => item.key === selectedEl) ?? MOVABLE_ELEMENTS[0];
  const activeTransform = getTransform(selectedEl);

  const defaultDataLabel = getPackageDataLabel(pkg);
  const defaultDaysLabel = getPackageDaysLabel(pkg) || 'فارغ';
  const defaultHoursLabel = getPackageHoursLabel(pkg) || 'فارغ';
  const defaultPriceLabel = getPackagePriceLabel(pkg);

  const setTextField = (
    textKey: 'networkName' | 'supportPhone' | 'customDataText' | 'customDaysText' | 'customHoursText' | 'customPriceText',
    showKey: 'showNetworkName' | 'showSupportPhone' | 'showData' | 'showDays' | 'showHours' | 'showPrice',
    value: string
  ) => {
    onChangeDesign({
      ...design,
      [textKey]: value,
      ...(value.trim().length > 0 ? { [showKey]: true } : {}),
    });
  };

  const deleteTextField = (
    textKey: 'networkName' | 'supportPhone' | 'customDataText' | 'customDaysText' | 'customHoursText' | 'customPriceText',
    showKey: 'showNetworkName' | 'showSupportPhone' | 'showData' | 'showDays' | 'showHours' | 'showPrice'
  ) => {
    onChangeDesign({
      ...design,
      [textKey]: '',
      [showKey]: false,
    });
  };

  const restoreTextField = (
    textKey: 'customDataText' | 'customDaysText' | 'customHoursText' | 'customPriceText',
    showKey: 'showData' | 'showDays' | 'showHours' | 'showPrice'
  ) => {
    onChangeDesign({
      ...design,
      [textKey]: '',
      [showKey]: true,
    });
  };

  const dummyPoolU = '4829173650284916';
  const dummyPoolP = '9305162487315920';
  const safeCodeLen = Math.max(4, Math.min(12, Math.floor(codeLength) || 8));
  const sampleUser = dummyPoolU.slice(0, safeCodeLen);
  const samplePass =
    voucherType === 'user_only'
      ? undefined
      : samePassAsUser
        ? sampleUser
        : dummyPoolP.slice(0, safeCodeLen);

  const sampleCard = {
    username: sampleUser,
    password: samplePass,
  };

  const handleCodeOnlyMode = () => {
    onChangeDesign({
      ...design,
      showNetworkName: false,
      showSupportPhone: false,
      showDays: false,
      showHours: false,
      showData: false,
      showPrice: false,
      codeX: 50,
      codeY: 50,
    });
    setSelectedEl('code');
    setShowCenterGuide(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Live Sticky Preview Card Column */}
      <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
          {/* Target Package Design Switcher */}
          {packages.length > 0 && (
            <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="design-target-pkg" className="text-xs font-bold text-[#0F172A]">
                  تخصيص التصميم لباقة:
                </label>
                {designTargetPkgId && hasPackageDesign ? (
                  <button
                    type="button"
                    onClick={() => onResetPackageDesign(designTargetPkgId)}
                    className="text-[11px] font-bold text-[#B91C1C] hover:underline"
                  >
                    العودة للتصميم العام
                  </button>
                ) : (
                  <span className="text-[11px] font-semibold text-[#0B6E7D]">
                    {designTargetPkgId ? 'يأخذ من العام (عدّل ليُحفظ لها)' : 'التصميم العام'}
                  </span>
                )}
              </div>
              <select
                id="design-target-pkg"
                value={designTargetPkgId}
                onChange={(e) => onChangeDesignTargetPkg(e.target.value)}
                dir="auto"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs sm:text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
              >
                <option value="">التصميم العام (لكل الباقات غير المخصصة)</option>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.profile} — {getPackagePriceLabel(p)}
                    {packageDesignIds.includes(p.id) ? ' (تصميم خاص ✓)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">معاينة التصميم المباشرة</h2>
              <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                <Move className="w-3.5 h-3.5 text-[#0B6E7D]" />
                <span>اختر أي عنصر أو اسحبه مباشرة داخل الكرت لتحريك مكانه</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetAllPositions}
              title="إعادة ضبط جميع الأماكن"
              className="min-w-[40px] min-h-[40px] rounded-lg border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] cursor-pointer select-none">
            <div>
              <div className="text-xs font-bold text-[#0F172A]">تنسيق خفيف للطباعة (توفير الحبر)</div>
              <div className="text-[11px] text-[#64748B]">خلفية بيضاء نظيفة مع إطار بلون الباقة فقط</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(design.ecoPrintMode)}
              onChange={(e) => onChangeDesign({ ...design, ecoPrintMode: e.target.checked })}
              className="w-5 h-5 accent-[#0B6E7D] shrink-0"
            />
          </label>

          <div
            className={
              activeCustom
                ? 'rounded-xl py-2 flex items-center justify-center'
                : 'bg-[#F4F6F9] border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex items-center justify-center'
            }
          >
            <div
              ref={previewBoxRef}
              onPointerMove={handlePreviewPointerMove}
              onPointerUp={handlePreviewPointerUp}
              onPointerCancel={handlePreviewPointerUp}
              className="w-full max-w-[330px] relative select-none"
              style={{ aspectRatio: activeCustom ? '41 / 24' : '39 / 22' }}
            >
              <VoucherCard
                card={sampleCard}
                pkg={pkg}
                design={design}
                voucherType={voucherType}
                customImageUrl={activeCustom?.dataUrl}
                mode="preview"
                selectedElement={selectedEl}
                onElementPointerDown={handleElementPointerDown}
                isDragging={isDragging}
              />
              {showCenterGuide && (
                <div className="absolute inset-0 pointer-events-none z-30">
                  <div
                    className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l border-dashed border-[#0B6E7D]/80"
                  />
                  <div
                    className="absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t border-dashed border-[#0B6E7D]/80"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Dummy code length & center alignment tools */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F172A]">رقم وهمي لتجربة المكان قبل الطباعة</span>
              <span className="text-[11px] font-mono font-bold text-[#0B6E7D] tabular-nums" dir="ltr">
                {sampleUser}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {CODE_LENGTH_PRESETS.map((len) => {
                const active = safeCodeLen === len;
                return (
                  <button
                    key={len}
                    type="button"
                    onClick={() => {
                      onChangeCodeLength(len);
                      setSelectedEl('code');
                    }}
                    className={`min-h-[38px] rounded-lg border text-xs font-bold tabular-nums transition-all ${
                      active
                        ? 'border-[#0B6E7D] bg-[#0B6E7D] text-white'
                        : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {len} أرقام
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onChangeDesign({ ...design, codeX: 50, codeY: 50 });
                  setSelectedEl('code');
                }}
                className="min-h-[38px] px-2 rounded-lg border border-[#0B6E7D] bg-[#E6F4F6] text-[#0B6E7D] hover:bg-[#D2ECEF] text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <AlignCenter className="w-3.5 h-3.5 shrink-0" />
                <span>توسيط بالمنتصف</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCenterGuide((prev) => !prev)}
                className={`min-h-[38px] px-2 rounded-lg border text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                  showCenterGuide
                    ? 'border-[#0B6E7D] bg-white text-[#0B6E7D]'
                    : 'border-[#CBD5E1] bg-white text-[#475569]'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
                <span>{showCenterGuide ? 'إخفاء الخطوط' : 'خطوط التوسيط'}</span>
              </button>

              <button
                type="button"
                onClick={handleCodeOnlyMode}
                className="min-h-[38px] px-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] text-[11px] font-bold whitespace-nowrap"
              >
                الرقم فقط
              </button>
            </div>
          </div>

          {/* Design Dimensions & Fit Controls (Width / Height / Top / Bottom) */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowDimensions((prev) => !prev)}
                className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] hover:text-[#0B6E7D]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#0B6E7D] shrink-0" />
                <span>ضبط أبعاد التصميم (الطول / العرض / الأعلى / الأسفل)</span>
              </button>
              <button
                type="button"
                onClick={resetDimensions}
                className="text-[11px] font-bold text-[#0B6E7D] hover:underline whitespace-nowrap shrink-0"
              >
                إعادة ضبط
              </button>
            </div>

            {showDimensions && (
              <div className="space-y-3 pt-1">
                {Boolean(activeCustom) && (
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'fill' as const, label: 'تمديد كامل' },
                        { id: 'cover' as const, label: 'ملء مع قص' },
                        { id: 'contain' as const, label: 'كامل بدون قص' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeDesign({ ...design, bgFit: opt.id })}
                        className={`min-h-[36px] px-1.5 rounded-lg border text-[11px] font-bold transition-all whitespace-nowrap ${
                          bgFit === opt.id
                            ? 'border-[#0B6E7D] bg-[#0B6E7D] text-white'
                            : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {(
                  [
                    { key: 'bgWidthPct' as const, label: 'العرض', value: bgWidthPct, min: 50, max: 150 },
                    { key: 'bgHeightPct' as const, label: 'الطول', value: bgHeightPct, min: 50, max: 150 },
                    { key: 'bgTopPct' as const, label: 'الأعلى (الارتفاع)', value: bgTopPct, min: -25, max: 25 },
                    { key: 'bgBottomPct' as const, label: 'الأسفل', value: bgBottomPct, min: -25, max: 25 },
                  ] as const
                ).map((ctrl) => (
                  <div key={ctrl.key}>
                    <div className="flex justify-between items-center text-xs font-semibold text-[#334155] mb-1">
                      <span>{ctrl.label}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateDimension(ctrl.key, ctrl.value - 2, ctrl.min, ctrl.max)}
                          aria-label={`إنقاص ${ctrl.label}`}
                          className="w-7 h-7 rounded-md border border-[#CBD5E1] bg-white text-sm font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                        >
                          −
                        </button>
                        <span className="font-mono tabular-nums text-[#0B6E7D] min-w-[44px] text-center" dir="ltr">
                          {ctrl.value}%
                        </span>
                        <button
                          type="button"
                          onClick={() => updateDimension(ctrl.key, ctrl.value + 2, ctrl.min, ctrl.max)}
                          aria-label={`زيادة ${ctrl.label}`}
                          className="w-7 h-7 rounded-md border border-[#0B6E7D] bg-[#E6F4F6] text-sm font-bold text-[#0B6E7D] hover:bg-[#D2ECEF]"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={1}
                      value={ctrl.value}
                      onChange={(e) => updateDimension(ctrl.key, Number(e.target.value), ctrl.min, ctrl.max)}
                      className="w-full bs-range"
                    />
                  </div>
                ))}
                <div>
                  <div className="flex justify-between items-center text-xs font-semibold text-[#334155] mb-1">
                    <span>التباعد بين الكروت (في صفحة A4)</span>
                    <span className="font-mono tabular-nums text-[#0B6E7D]" dir="ltr">
                      {cardGapMm.toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2.5}
                    step={0.1}
                    value={cardGapMm}
                    onChange={(e) =>
                      onChangeDesign({ ...design, cardGapMm: Number(e.target.value) })
                    }
                    className="w-full bs-range"
                  />
                </div>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  القيمة الموجبة للأعلى أو الأسفل تضيف هامشاً وتنقّص من الحافة، والسالبة تسحب التصميم للخارج لإزالة أي فراغ أبيض بالصورة. اجعل التباعد 0.0 mm لتلتصق الكروت ببعضها.
                </p>
              </div>
            )}
          </div>

          {/* Card Format Switcher (User Only vs User + Password) */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#334155]">صيغة الكرت</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeVoucherType('user_only')}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold transition-all ${
                  voucherType === 'user_only'
                    ? 'border-[#0B6E7D] bg-[#E6F4F6] text-[#0B6E7D]'
                    : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                اسم مستخدم فقط
              </button>
              <button
                type="button"
                onClick={() => onChangeVoucherType('user_pass')}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold transition-all ${
                  voucherType === 'user_pass'
                    ? 'border-[#0B6E7D] bg-[#E6F4F6] text-[#0B6E7D]'
                    : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                مستخدم + كلمة مرور
              </button>
            </div>
            {voucherType === 'user_pass' && (
              <label className="flex items-center gap-2 min-h-[34px] px-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={samePassAsUser}
                  onChange={(e) => onChangeSamePass(e.target.checked)}
                  className="w-4 h-4 accent-[#0B6E7D]"
                />
                <span className="text-xs font-medium text-[#334155]">
                  كلمة المرور مطابقة لاسم المستخدم
                </span>
              </label>
            )}
          </div>

          {/* Element Position Picker */}
          <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#334155]">تحريك عنصر محدد:</span>
              <span className="text-xs font-bold text-[#0B6E7D]">{activeMeta.label}</span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {MOVABLE_ELEMENTS.map((item) => {
                const active = selectedEl === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedEl(item.key)}
                    className={`min-h-[38px] px-1.5 rounded-lg border text-[11px] font-bold transition-all whitespace-nowrap truncate ${
                      item.key === 'code' ? 'col-span-2' : ''
                    } ${
                      active
                        ? 'border-[#0B6E7D] bg-[#0B6E7D] text-white'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-[#EEF2F6]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Quick inline write / edit / delete for selected element */}
            {selectedEl === 'data' && (
              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="quick-data" className="block text-xs font-bold text-[#0F172A]">
                    كتابة / تعديل الجيجا على الكرت
                  </label>
                  <span className="text-[11px] text-[#64748B]">Enter = سطر جديد</span>
                </div>
                <div className="flex items-start gap-2">
                  <textarea
                    id="quick-data"
                    rows={2}
                    dir="auto"
                    value={design.customDataText ?? ''}
                    onChange={(e) => setTextField('customDataText', 'showData', e.target.value)}
                    placeholder={`مثال: 5 GB\nالباقة: ${defaultDataLabel}`}
                    className="flex-1 min-h-[56px] p-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] leading-snug resize-y focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                  <button
                    type="button"
                    onClick={() => deleteTextField('customDataText', 'showData')}
                    title="حذف الجيجا من الكرت"
                    className="h-10 px-3 rounded-lg bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            )}

            {selectedEl === 'days' && (
              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="quick-days" className="block text-xs font-bold text-[#0F172A]">
                    كتابة / تعديل الأيام على الكرت
                  </label>
                  <span className="text-[11px] text-[#64748B]">Enter = سطر جديد</span>
                </div>
                <div className="flex items-start gap-2">
                  <textarea
                    id="quick-days"
                    rows={2}
                    dir="auto"
                    value={design.customDaysText ?? ''}
                    onChange={(e) => setTextField('customDaysText', 'showDays', e.target.value)}
                    placeholder={`مثال: 7\nأيام (الباقة: ${defaultDaysLabel})`}
                    className="flex-1 min-h-[56px] p-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] leading-snug resize-y focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                  <button
                    type="button"
                    onClick={() => deleteTextField('customDaysText', 'showDays')}
                    title="حذف الأيام من الكرت"
                    className="h-10 px-3 rounded-lg bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            )}

            {selectedEl === 'hours' && (
              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="quick-hours" className="block text-xs font-bold text-[#0F172A]">
                    كتابة / تعديل الساعات على الكرت
                  </label>
                  <span className="text-[11px] text-[#64748B]">Enter = سطر جديد</span>
                </div>
                <div className="flex items-start gap-2">
                  <textarea
                    id="quick-hours"
                    rows={2}
                    dir="auto"
                    value={design.customHoursText ?? ''}
                    onChange={(e) => setTextField('customHoursText', 'showHours', e.target.value)}
                    placeholder={`مثال: 12\nساعة (الباقة: ${defaultHoursLabel})`}
                    className="flex-1 min-h-[56px] p-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] leading-snug resize-y focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                  <button
                    type="button"
                    onClick={() => deleteTextField('customHoursText', 'showHours')}
                    title="حذف الساعات من الكرت"
                    className="h-10 px-3 rounded-lg bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            )}

            {selectedEl === 'network' && (
              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2">
                <label htmlFor="quick-net" className="block text-xs font-bold text-[#0F172A]">
                  كتابة / تعديل اسم الشبكة
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="quick-net"
                    type="text"
                    value={design.networkName}
                    onChange={(e) => setTextField('networkName', 'showNetworkName', e.target.value)}
                    placeholder="أدخل اسم شبكتك"
                    className="flex-1 h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                  <button
                    type="button"
                    onClick={() => deleteTextField('networkName', 'showNetworkName')}
                    className="h-10 px-3 rounded-lg bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            )}

            {selectedEl === 'price' && (
              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2">
                <label htmlFor="quick-price" className="block text-xs font-bold text-[#0F172A]">
                  كتابة / تعديل السعر على الكرت
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="quick-price"
                    type="text"
                    dir="auto"
                    value={design.customPriceText ?? ''}
                    onChange={(e) => setTextField('customPriceText', 'showPrice', e.target.value)}
                    placeholder={`الباقة: ${defaultPriceLabel}`}
                    className="flex-1 h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                  <button
                    type="button"
                    onClick={() => deleteTextField('customPriceText', 'showPrice')}
                    className="h-10 px-3 rounded-lg bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            )}

            {selectedEl === 'phone' && (
              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2">
                <label htmlFor="quick-phone" className="block text-xs font-bold text-[#0F172A]">
                  كتابة / تعديل رقم الدعم الفني
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="quick-phone"
                    type="tel"
                    dir="ltr"
                    value={design.supportPhone}
                    onChange={(e) => setTextField('supportPhone', 'showSupportPhone', e.target.value)}
                    placeholder="05xxxxxxxx"
                    className="flex-1 h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                  <button
                    type="button"
                    onClick={() => deleteTextField('supportPhone', 'showSupportPhone')}
                    className="h-10 px-3 rounded-lg bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3 pt-1">
              <div>
                <div className="flex justify-between text-xs font-semibold text-[#334155] mb-1">
                  <span>الموقع الأفقي لـ ({activeMeta.label})</span>
                  <span className="font-mono tabular-nums text-[#0B6E7D]" dir="ltr">
                    {activeTransform.x}%
                  </span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={96}
                  value={activeTransform.x}
                  onChange={(e) => applyTransform(selectedEl, { x: Number(e.target.value) })}
                  className="w-full bs-range"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[#334155] mb-1">
                  <span>الموقع العمودي لـ ({activeMeta.label})</span>
                  <span className="font-mono tabular-nums text-[#0B6E7D]" dir="ltr">
                    {activeTransform.y}%
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={94}
                  value={activeTransform.y}
                  onChange={(e) => applyTransform(selectedEl, { y: Number(e.target.value) })}
                  className="w-full bs-range"
                />
              </div>

              <div>
                <div className="flex justify-between items-center text-xs font-semibold text-[#334155] mb-1.5">
                  <span>حجم خط ({activeMeta.label})</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        applyTransform(selectedEl, {
                          fontSize: Math.max(activeMeta.minFont, Number((activeTransform.fontSize - 0.5).toFixed(1))),
                        })
                      }
                      aria-label="تصغير الخط"
                      className="w-8 h-8 rounded-lg border border-[#CBD5E1] bg-white text-sm font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                    >
                      −
                    </button>
                    <span className="font-mono tabular-nums text-[#0B6E7D] min-w-[46px] text-center" dir="ltr">
                      {activeTransform.fontSize.toFixed(1)} pt
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        applyTransform(selectedEl, {
                          fontSize: Math.min(activeMeta.maxFont, Number((activeTransform.fontSize + 0.5).toFixed(1))),
                        })
                      }
                      aria-label="تكبير الخط"
                      className="w-8 h-8 rounded-lg border border-[#0B6E7D] bg-[#E6F4F6] text-sm font-bold text-[#0B6E7D] hover:bg-[#D2ECEF]"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={activeMeta.minFont}
                  max={activeMeta.maxFont}
                  step={0.5}
                  value={activeTransform.fontSize}
                  onChange={(e) =>
                    applyTransform(selectedEl, { fontSize: Number(e.target.value) })
                  }
                  className="w-full bs-range"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2">
            <label htmlFor="preview-save-pkg-name" className="block text-xs font-bold text-[#0F172A]">
              اسم الباقة لحفظ هذا التصميم (مثال: أبو 300 أو أبو 500 أو غيره)
            </label>
            <input
              id="preview-save-pkg-name"
              type="text"
              dir="auto"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="اكتب اسم الباقة هنا (مثال: أبو 300 أو أبو 500)"
              className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
            />
            {packages.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {packages.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPresetName(p.profile)}
                    className="h-7 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[11px] font-semibold text-[#334155] hover:border-[#0B6E7D] hover:text-[#0B6E7D]"
                  >
                    {p.profile}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={handleQuickSave}
              className={`w-full h-11 rounded-xl text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                savedFeedback
                  ? 'bg-[#15803D]'
                  : 'bg-[#0B6E7D] hover:bg-[#095965]'
              }`}
            >
              {savedFeedback ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>
                {savedFeedback
                  ? savedFeedbackLabel
                  : presetName.trim()
                    ? `حفظ التصميم لـ "${presetName.trim()}"`
                    : 'حفظ التصميم'}
              </span>
            </button>
          </div>

          {onOpenPreview && (
            <button
              type="button"
              onClick={onOpenPreview}
              className="w-full h-11 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] text-sm font-bold hover:bg-[#F8FAFC] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Eye className="w-4 h-4 text-[#0B6E7D]" />
              <span>العودة لمعاينة صفحات A4</span>
            </button>
          )}
        </div>
      </div>

      {/* Templates & Customization Column */}
      <div className="lg:col-span-7 space-y-5">
        {/* Upload custom design from mobile */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">مكتبة التصاميم</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                اختر قالباً جاهزاً أو أضف خلفية كرت من معرض الصور في هاتفك
              </p>
            </div>

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="h-11 px-4 rounded-xl bg-[#0B6E7D] text-white text-sm font-bold hover:bg-[#095965] active:scale-[0.98] transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
              <span>{uploading ? 'جاري الإضافة...' : 'إضافة تصميم من الجوال'}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {uploadError && <p className="text-xs font-medium text-[#B91C1C]">{uploadError}</p>}
          {uploadNote && <p className="text-xs font-semibold text-[#15803D]">{uploadNote}</p>}

          {/* Built-in Templates Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {BUILT_IN_TEMPLATES.map((tpl) => {
              const selected = design.templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => selectBuiltIn(tpl.id)}
                  className={`text-start rounded-xl border p-2.5 transition-all ${
                    selected
                      ? 'border-[#0B6E7D] ring-2 ring-[#0B6E7D]/20 bg-[#E6F4F6]/30'
                      : 'border-[#E2E8F0] hover:border-[#CBD5E1] bg-white'
                  }`}
                >
                  <div
                    className="w-full h-11 rounded-lg border mb-2 overflow-hidden flex flex-col justify-between p-1"
                    style={{
                      backgroundColor: tpl.bgColor,
                      borderColor: tpl.accentColor,
                    }}
                  >
                    <div
                      className="h-2 rounded-sm"
                      style={{ backgroundColor: tpl.accentColor }}
                    />
                    <div
                      className="text-[10px] font-mono font-bold text-center leading-none"
                      style={{ color: tpl.codeColor }}
                    >
                      123456
                    </div>
                  </div>
                  <div className="text-xs font-bold text-[#0F172A] truncate">{tpl.name}</div>
                </button>
              );
            })}
          </div>

          {/* Saved Custom Designs from Mobile */}
          {customTemplates.length > 0 && (
            <div className="pt-3 border-t border-[#F1F5F9] space-y-2.5">
              <div className="text-xs font-semibold text-[#475569]">تصاميمك المضافة من الجوال</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {customTemplates.map((tpl) => {
                  const selected = design.templateId === `custom:${tpl.id}`;
                  return (
                    <div
                      key={tpl.id}
                      className={`rounded-xl border overflow-hidden transition-all ${
                        selected
                          ? 'border-[#0B6E7D] ring-2 ring-[#0B6E7D]/20'
                          : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onChangeDesign({ ...design, templateId: `custom:${tpl.id}` });
                          setShowDimensions(true);
                        }}
                        className="w-full block text-start"
                      >
                        <div className="w-full h-16 bg-[#F1F5F9] overflow-hidden">
                          <img
                            src={tpl.dataUrl}
                            alt={tpl.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-2 pt-1.5 pb-1 text-xs font-semibold text-[#0F172A] truncate">
                          {tpl.name}
                        </div>
                      </button>
                      <div className="px-2 pb-1.5 space-y-1.5">
                        {editingTplId === tpl.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleCommitRenameTpl(tpl.id);
                            }}
                            className="flex items-center gap-1"
                          >
                            <input
                              type="text"
                              dir="auto"
                              autoFocus
                              value={editingTplName}
                              onChange={(e) => setEditingTplName(e.target.value)}
                              placeholder="مثال: أبو 300"
                              className="flex-1 min-w-0 h-7 px-1.5 rounded-md border border-[#0B6E7D] text-[11px] text-[#0F172A] focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="حفظ الاسم"
                              className="h-7 px-1.5 rounded-md bg-[#0B6E7D] text-white text-[10px] font-bold shrink-0"
                            >
                              حفظ
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTplId(tpl.id);
                                setEditingTplName(tpl.name);
                              }}
                              aria-label="تسمية الباقة"
                              className="h-7 px-2 rounded-md text-[11px] font-semibold text-[#0B6E7D] hover:bg-[#E6F4F6] inline-flex items-center gap-1"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>تسمية</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCustomTemplate(tpl.id)}
                              aria-label="حذف التصميم"
                              className="h-7 px-2 rounded-md text-[11px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>حذف</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Text, Colors & Details */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">كتابة وتعديل وحذف تفاصيل الكرت</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              اكتب النص الذي تريده في أي خانة ليظهر فوراً على الكرت، أو اضغط &quot;حذف&quot; لإزالته من الكرت.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Network Name */}
            <div className="space-y-1">
              <label htmlFor="design-netname" className="block text-xs font-semibold text-[#334155]">
                اسم الشبكة
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="design-netname"
                  type="text"
                  value={design.networkName}
                  onChange={(e) => setTextField('networkName', 'showNetworkName', e.target.value)}
                  placeholder="أدخل اسم شبكتك"
                  className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
                <button
                  type="button"
                  onClick={() => deleteTextField('networkName', 'showNetworkName')}
                  title="حذف اسم الشبكة من الكرت"
                  className="h-11 px-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              </div>
              {!design.showNetworkName && (
                <div className="flex items-center justify-between text-[11px] text-[#B91C1C]">
                  <span>محذوف من الكرت</span>
                  <button
                    type="button"
                    onClick={() => onChangeDesign({ ...design, showNetworkName: true })}
                    className="font-bold text-[#0B6E7D] hover:underline"
                  >
                    إظهار
                  </button>
                </div>
              )}
            </div>

            {/* Support Phone */}
            <div className="space-y-1">
              <label htmlFor="design-phone" className="block text-xs font-semibold text-[#334155]">
                رقم الدعم الفني
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="design-phone"
                  type="tel"
                  value={design.supportPhone}
                  onChange={(e) => setTextField('supportPhone', 'showSupportPhone', e.target.value)}
                  placeholder="مثال: 05xxxxxxxx"
                  dir="ltr"
                  className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm font-mono tabular-nums text-[#0F172A] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
                <button
                  type="button"
                  onClick={() => deleteTextField('supportPhone', 'showSupportPhone')}
                  title="حذف رقم الدعم من الكرت"
                  className="h-11 px-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              </div>
              {!design.showSupportPhone && (
                <div className="flex items-center justify-between text-[11px] text-[#B91C1C]">
                  <span>محذوف من الكرت</span>
                  <button
                    type="button"
                    onClick={() => onChangeDesign({ ...design, showSupportPhone: true })}
                    className="font-bold text-[#0B6E7D] hover:underline"
                  >
                    إظهار
                  </button>
                </div>
              )}
            </div>

            {/* Data Limit (GB) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="design-data" className="block text-xs font-semibold text-[#334155]">
                  الجيجا (مثال: 5 GB أو مفتوح)
                </label>
                <span className="text-[11px] text-[#64748B]">Enter = سطر جديد</span>
              </div>
              <div className="flex items-start gap-1.5">
                <textarea
                  id="design-data"
                  rows={2}
                  dir="auto"
                  value={design.customDataText ?? ''}
                  onChange={(e) => setTextField('customDataText', 'showData', e.target.value)}
                  placeholder={`الحالي من الباقة: ${defaultDataLabel}`}
                  className="flex-1 min-w-0 min-h-[58px] p-2.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] leading-snug resize-y focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
                <button
                  type="button"
                  onClick={() => deleteTextField('customDataText', 'showData')}
                  title="حذف الجيجا من الكرت"
                  className="h-11 px-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                {!design.showData ? (
                  <>
                    <span className="text-[#B91C1C]">محذوف من الكرت</span>
                    <button
                      type="button"
                      onClick={() => onChangeDesign({ ...design, showData: true })}
                      className="font-bold text-[#0B6E7D] hover:underline"
                    >
                      إظهار
                    </button>
                  </>
                ) : (design.customDataText ?? '').trim() ? (
                  <>
                    <span className="text-[#0B6E7D] font-semibold">نص مخصص في التصميم</span>
                    <button
                      type="button"
                      onClick={() => restoreTextField('customDataText', 'showData')}
                      className="font-semibold text-[#475569] hover:text-[#0F172A] hover:underline"
                    >
                      استعادة ({defaultDataLabel})
                    </button>
                  </>
                ) : (
                  <span>يعرض حالياً: {defaultDataLabel}</span>
                )}
              </div>
            </div>

            {/* Price */}
            <div className="space-y-1">
              <label htmlFor="design-price" className="block text-xs font-semibold text-[#334155]">
                السعر (مثال: 5 ر.س أو 100 ريال)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="design-price"
                  type="text"
                  dir="auto"
                  value={design.customPriceText ?? ''}
                  onChange={(e) => setTextField('customPriceText', 'showPrice', e.target.value)}
                  placeholder={`الحالي من الباقة: ${defaultPriceLabel}`}
                  className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
                <button
                  type="button"
                  onClick={() => deleteTextField('customPriceText', 'showPrice')}
                  title="حذف السعر من الكرت"
                  className="h-11 px-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                {!design.showPrice ? (
                  <>
                    <span className="text-[#B91C1C]">محذوف من الكرت</span>
                    <button
                      type="button"
                      onClick={() => onChangeDesign({ ...design, showPrice: true })}
                      className="font-bold text-[#0B6E7D] hover:underline"
                    >
                      إظهار
                    </button>
                  </>
                ) : (design.customPriceText ?? '').trim() ? (
                  <>
                    <span className="text-[#0B6E7D] font-semibold">نص مخصص في التصميم</span>
                    <button
                      type="button"
                      onClick={() => restoreTextField('customPriceText', 'showPrice')}
                      className="font-semibold text-[#475569] hover:text-[#0F172A] hover:underline"
                    >
                      استعادة ({defaultPriceLabel})
                    </button>
                  </>
                ) : (
                  <span>يعرض حالياً: {defaultPriceLabel}</span>
                )}
              </div>
            </div>

            {/* Days */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="design-days" className="block text-xs font-semibold text-[#334155]">
                  الأيام (مثال: 7 أيام أو 30ي)
                </label>
                <span className="text-[11px] text-[#64748B]">Enter = سطر جديد</span>
              </div>
              <div className="flex items-start gap-1.5">
                <textarea
                  id="design-days"
                  rows={2}
                  dir="auto"
                  value={design.customDaysText ?? ''}
                  onChange={(e) => setTextField('customDaysText', 'showDays', e.target.value)}
                  placeholder={`الحالي من الباقة: ${defaultDaysLabel}`}
                  className="flex-1 min-w-0 min-h-[58px] p-2.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] leading-snug resize-y focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
                <button
                  type="button"
                  onClick={() => deleteTextField('customDaysText', 'showDays')}
                  title="حذف الأيام من الكرت"
                  className="h-11 px-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                {!design.showDays ? (
                  <>
                    <span className="text-[#B91C1C]">محذوف من الكرت</span>
                    <button
                      type="button"
                      onClick={() => onChangeDesign({ ...design, showDays: true })}
                      className="font-bold text-[#0B6E7D] hover:underline"
                    >
                      إظهار
                    </button>
                  </>
                ) : (design.customDaysText ?? '').trim() ? (
                  <>
                    <span className="text-[#0B6E7D] font-semibold">نص مخصص في التصميم</span>
                    <button
                      type="button"
                      onClick={() => restoreTextField('customDaysText', 'showDays')}
                      className="font-semibold text-[#475569] hover:text-[#0F172A] hover:underline"
                    >
                      استعادة ({defaultDaysLabel})
                    </button>
                  </>
                ) : (
                  <span>يعرض حالياً: {defaultDaysLabel}</span>
                )}
              </div>
            </div>

            {/* Hours */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="design-hours" className="block text-xs font-semibold text-[#334155]">
                  الساعات (مثال: 12 ساعة أو 24س)
                </label>
                <span className="text-[11px] text-[#64748B]">Enter = سطر جديد</span>
              </div>
              <div className="flex items-start gap-1.5">
                <textarea
                  id="design-hours"
                  rows={2}
                  dir="auto"
                  value={design.customHoursText ?? ''}
                  onChange={(e) => setTextField('customHoursText', 'showHours', e.target.value)}
                  placeholder={`الحالي من الباقة: ${defaultHoursLabel}`}
                  className="flex-1 min-w-0 min-h-[58px] p-2.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] leading-snug resize-y focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
                <button
                  type="button"
                  onClick={() => deleteTextField('customHoursText', 'showHours')}
                  title="حذف الساعات من الكرت"
                  className="h-11 px-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                {!design.showHours ? (
                  <>
                    <span className="text-[#B91C1C]">محذوف من الكرت</span>
                    <button
                      type="button"
                      onClick={() => onChangeDesign({ ...design, showHours: true })}
                      className="font-bold text-[#0B6E7D] hover:underline"
                    >
                      إظهار
                    </button>
                  </>
                ) : (design.customHoursText ?? '').trim() ? (
                  <>
                    <span className="text-[#0B6E7D] font-semibold">نص مخصص في التصميم</span>
                    <button
                      type="button"
                      onClick={() => restoreTextField('customHoursText', 'showHours')}
                      className="font-semibold text-[#475569] hover:text-[#0F172A] hover:underline"
                    >
                      استعادة ({defaultHoursLabel})
                    </button>
                  </>
                ) : (
                  <span>يعرض حالياً: {defaultHoursLabel}</span>
                )}
              </div>
            </div>
          </div>

          {/* Colors */}
          <div className="space-y-3">
            <div>
              <span className="block text-xs font-semibold text-[#334155] mb-2">
                ألوان سريعة وخفيفة لتمييز الباقات عند الطباعة
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {LIGHT_COLOR_PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() =>
                      onChangeDesign({
                        ...design,
                        bgColor: pal.bgColor,
                        accentColor: pal.accentColor,
                        textColor: pal.textColor,
                        codeColor: pal.codeColor,
                      })
                    }
                    className="flex flex-col items-center gap-1 p-2 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#0B6E7D] transition-colors"
                  >
                    <span
                      className="w-6 h-6 rounded-full border-2"
                      style={{ backgroundColor: pal.bgColor, borderColor: pal.accentColor }}
                    />
                    <span className="text-[10px] font-bold text-[#334155] whitespace-nowrap">
                      {pal.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'bgColor' as const, label: 'لون الخلفية' },
                { key: 'accentColor' as const, label: 'الإطار / الشريط' },
                { key: 'textColor' as const, label: 'لون النص' },
                { key: 'codeColor' as const, label: 'لون الرمز' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] cursor-pointer min-h-[48px]"
                >
                  <span className="text-xs font-semibold text-[#334155]">{item.label}</span>
                  <input
                    type="color"
                    value={design[item.key]}
                    onChange={(e) => onChangeDesign({ ...design, [item.key]: e.target.value })}
                    className="w-8 h-8 rounded-lg border-0 bg-transparent cursor-pointer shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Show/Hide Toggles */}
          <div className="space-y-2.5 pt-2 border-t border-[#F1F5F9]">
            <span className="block text-xs font-semibold text-[#334155]">
              إظهار / إخفاء العناصر على الكرت
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { key: 'showNetworkName' as const, label: 'اسم الشبكة' },
                { key: 'showData' as const, label: 'الجيجا' },
                { key: 'showDays' as const, label: 'الأيام' },
                { key: 'showHours' as const, label: 'الساعات' },
                { key: 'showPrice' as const, label: 'السعر' },
                { key: 'showSupportPhone' as const, label: 'رقم الدعم' },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center gap-2 min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] bg-white cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={design[opt.key]}
                    onChange={(e) =>
                      onChangeDesign({ ...design, [opt.key]: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#0B6E7D]"
                  />
                  <span className="text-sm font-medium text-[#0F172A]">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Save Design & Saved Design Presets */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">حفظ التصميم والتصاميم المحفوظة</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                احفظ تعديلاتك الحالية أو أنشئ نسخة باسم خاص لتستخدمها وتعدّل عليها لاحقاً في أي وقت.
              </p>
            </div>
            <button
              type="button"
              onClick={handleQuickSave}
              className={`h-10 px-4 rounded-xl text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all shrink-0 ${
                savedFeedback ? 'bg-[#15803D]' : 'bg-[#0B6E7D] hover:bg-[#095965]'
              }`}
            >
              {savedFeedback ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{savedFeedback ? 'تم الحفظ' : 'حفظ التصميم الحالي'}</span>
            </button>
          </div>

          <form onSubmit={handleSaveAsPreset} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              dir="auto"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="اسم الباقة لحفظ التصميم (مثال: أبو 300 أو أبو 500 أو غيره)"
              className="flex-1 h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
            />
            <button
              type="submit"
              className="h-11 px-4 rounded-xl bg-[#E6F4F6] border border-[#0B6E7D] text-[#0B6E7D] hover:bg-[#D2ECEF] text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>حفظ كتصميم جديد</span>
            </button>
          </form>

          {savedDesigns.length > 0 ? (
            <div className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-xl overflow-hidden">
              {savedDesigns.map((preset) => {
                const summaryParts = [
                  preset.design.networkName.trim() || null,
                  (preset.design.customDataText ?? '').trim() || null,
                  (preset.design.customDaysText ?? '').trim() || null,
                  (preset.design.customHoursText ?? '').trim() || null,
                  (preset.design.customPriceText ?? '').trim() || null,
                ].filter(Boolean);

                return (
                  <div
                    key={preset.id}
                    className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {editingPresetId === preset.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleCommitRenamePreset(preset.id);
                          }}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            type="text"
                            dir="auto"
                            autoFocus
                            value={editingPresetName}
                            onChange={(e) => setEditingPresetName(e.target.value)}
                            placeholder="مثال: أبو 300 أو أبو 500"
                            className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-[#0B6E7D] text-sm font-semibold text-[#0F172A] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="h-9 px-3 rounded-lg bg-[#0B6E7D] text-white text-xs font-bold shrink-0"
                          >
                            حفظ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPresetId(null)}
                            className="h-9 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#475569] text-xs font-semibold shrink-0"
                          >
                            إلغاء
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="text-sm font-bold text-[#0F172A] truncate">
                            {preset.name}
                          </div>
                          <div className="text-[11px] text-[#64748B] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            {summaryParts.length > 0 ? (
                              <span>{summaryParts.join(' · ')}</span>
                            ) : (
                              <span>تصميم مخصص</span>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatArabicDate(preset.savedAt)}</span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadDesignPreset(preset)}
                        className="h-9 px-3 rounded-lg bg-[#0B6E7D] text-white hover:bg-[#095965] text-xs font-bold"
                      >
                        تطبيق
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPresetId(preset.id);
                          setEditingPresetName(preset.name);
                        }}
                        title="تعديل اسم الباقة"
                        className="h-9 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0B6E7D] hover:bg-[#E6F4F6] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>الاسم</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateDesignPreset(preset.id)}
                        title="تحديث هذا التصميم المحفوظ بالتعديلات الحالية"
                        className="h-9 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F1F5F9] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>تحديث</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDesignPreset(preset.id)}
                        className="h-9 px-2.5 rounded-lg bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">
              لا توجد تصاميم محفوظة بأسماء بعد. اكتب اسم التصميم واضغط &quot;حفظ كتصميم جديد&quot; للاحتفاظ به والعودة إليه بأي وقت.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
