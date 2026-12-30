import React, { useEffect, useRef, useState } from 'react';
import { Eye, Plus, Palette, AlertCircle, Hash, X } from 'lucide-react';
import type {
  CardDesignSettings,
  CharsetType,
  CustomTemplate,
  GeneratorOptions,
  PackageItem,
  VoucherType,
} from '../types/app';
import { CODE_LENGTH_PRESETS, QUANTITY_PRESETS } from '../constants/templates';
import { formatPackageDuration, getMaxUniqueCount, getPackageDataLabel, getPackagePriceLabel } from '../utils/generator';
import { VoucherCard } from './VoucherCard';

interface GeneratorTabProps {
  packages: PackageItem[];
  options: GeneratorOptions;
  design: CardDesignSettings;
  customTemplates: CustomTemplate[];
  error: string | null;
  onChangeOptions: (next: GeneratorOptions) => void;
  onGenerateAndPreview: () => void;
  onGoToPackages: () => void;
  onGoToDesign: (packageId?: string) => void;
  hasCustomPackageDesign?: boolean;
}

const normalizeDigits = (val: string): string =>
  val
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

export const GeneratorTab: React.FC<GeneratorTabProps> = ({
  packages,
  options,
  design,
  customTemplates,
  error,
  onChangeOptions,
  onGenerateAndPreview,
  onGoToPackages,
  onGoToDesign,
  hasCustomPackageDesign = false,
}) => {
  const [qtyInput, setQtyInput] = useState<string>(() =>
    options.quantity > 0 ? String(options.quantity) : ''
  );
  const lastEmittedQtyRef = useRef<number>(options.quantity);

  useEffect(() => {
    if (options.quantity !== lastEmittedQtyRef.current) {
      lastEmittedQtyRef.current = options.quantity;
      setQtyInput(options.quantity > 0 ? String(options.quantity) : '');
    }
  }, [options.quantity]);

  const selectedPkg = packages.find((p) => p.id === options.packageId) || packages[0] || null;
  const trimmedQty = qtyInput.trim();
  const parsedQty = trimmedQty === '' ? NaN : Math.floor(Number(trimmedQty));
  const invalidQty = !Number.isFinite(parsedQty) || parsedQty < 1 || parsedQty > 1000;
  const qty = invalidQty ? 0 : parsedQty;
  const totalPages = qty > 0 ? Math.ceil(qty / 60) : 0;
  const lastPageCount = qty > 0 ? (qty % 60 === 0 ? 60 : qty % 60) : 0;

  const customImageUrl = design.templateId.startsWith('custom:')
    ? customTemplates.find((t) => `custom:${t.id}` === design.templateId)?.dataUrl
    : undefined;

  const cleanCustomStart = options.useCustomStart
    ? options.customStartDigit.trim().replace(/\s+/g, '')
    : '';
  const randomDigitsNeeded = options.useCustomStart
    ? options.codeLength - cleanCustomStart.length
    : options.codeLength;
  const invalidCustomStart =
    options.useCustomStart && (cleanCustomStart.length === 0 || randomDigitsNeeded < 1);
  const maxUnique =
    randomDigitsNeeded >= 1 ? getMaxUniqueCount(randomDigitsNeeded, options.charset) : 0;
  const insufficientSpace = !invalidCustomStart && qty > maxUnique;

  const sampleDigits = '4829173645902814';
  const sampleAlnum = 'K7M4P9X2R5W8Q3N6';
  const samplePool = options.charset === 'digits' ? sampleDigits : sampleAlnum;
  const sampleRandomPart = samplePool.slice(0, Math.max(1, randomDigitsNeeded));
  const sampleUser = options.useCustomStart
    ? `${cleanCustomStart}${sampleRandomPart}`
    : `${options.prefix.trim()}${samplePool.slice(0, Math.max(4, options.codeLength))}`;
  const samplePass =
    options.voucherType === 'user_only'
      ? undefined
      : options.samePassAsUser
        ? sampleUser
        : options.useCustomStart
          ? `${cleanCustomStart}${(options.charset === 'digits' ? '930516248731' : 'M8R3T6Y2C9H4').slice(0, Math.max(1, randomDigitsNeeded))}`
          : (options.charset === 'digits' ? '930516248731' : 'M8R3T6Y2C9H4').slice(
              0,
              Math.max(4, options.codeLength)
            );

  const setVoucherType = (voucherType: VoucherType) => {
    onChangeOptions({ ...options, voucherType });
  };

  const setCharset = (charset: CharsetType) => {
    onChangeOptions({ ...options, charset });
  };

  if (packages.length === 0) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 text-center space-y-4">
        <h2 className="text-lg font-bold text-[#0F172A]">أضف باقة واحدة على الأقل للبدء</h2>
        <p className="text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
          قبل توليد الكروت، أضف باقة تتضمن اسم البروفايل والسعر والمدة وحجم الجيجا.
        </p>
        <button
          type="button"
          onClick={onGoToPackages}
          className="h-11 px-5 rounded-xl bg-[#0B6E7D] text-white text-sm font-bold hover:bg-[#095965] inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>الانتقال لإدارة الباقات</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Controls Column */}
      <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">توليد الكروت</h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            اضبط إعدادات الدفعة (حتى 1000 كرت فريد بدون تكرار) ثم انتقل للمعاينة قبل الطباعة
          </p>
        </div>

        {/* Package Selector */}
        <div>
          <label htmlFor="gen-pkg" className="block text-xs font-semibold text-[#334155] mb-1.5">
            اختر الباقة
          </label>
          <select
            id="gen-pkg"
            value={selectedPkg?.id ?? ''}
            onChange={(e) => onChangeOptions({ ...options, packageId: e.target.value })}
            className="w-full h-12 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
          >
            {packages.map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.profile} — {getPackagePriceLabel(pkg)} — {formatPackageDuration(pkg)} — {getPackageDataLabel(pkg)}
              </option>
            ))}
          </select>
        </div>

        {/* Card Format Selector Buttons */}
        <div className="space-y-2.5">
          <span className="block text-xs font-semibold text-[#334155]">صيغة الكرت</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setVoucherType('user_pass')}
              className={`min-h-[48px] px-3.5 rounded-xl border text-sm font-bold transition-all ${
                options.voucherType === 'user_pass'
                  ? 'border-[#0B6E7D] bg-[#E6F4F6] text-[#0B6E7D] ring-2 ring-[#0B6E7D]/15'
                  : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              اسم مستخدم + كلمة مرور
            </button>
            <button
              type="button"
              onClick={() => setVoucherType('user_only')}
              className={`min-h-[48px] px-3.5 rounded-xl border text-sm font-bold transition-all ${
                options.voucherType === 'user_only'
                  ? 'border-[#0B6E7D] bg-[#E6F4F6] text-[#0B6E7D] ring-2 ring-[#0B6E7D]/15'
                  : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              اسم مستخدم فقط (بدون كلمة مرور)
            </button>
          </div>

          {options.voucherType === 'user_pass' && (
            <label className="flex items-center gap-2.5 min-h-[40px] px-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.samePassAsUser}
                onChange={(e) =>
                  onChangeOptions({ ...options, samePassAsUser: e.target.checked })
                }
                className="w-4 h-4 accent-[#0B6E7D]"
              />
              <span className="text-sm text-[#334155]">
                جعل كلمة المرور مطابقة لاسم المستخدم
              </span>
            </label>
          )}
        </div>

        {/* Code Length Quick Buttons (7, 8, 9 digits) + Custom Start Digit Mode */}
        <div className="space-y-3 pt-1 border-t border-[#F1F5F9]">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#334155]">
              عدد أرقام / خانات الكرت
            </span>
            <div className="grid grid-cols-3 gap-2">
              {CODE_LENGTH_PRESETS.map((len) => {
                const active = options.codeLength === len;
                return (
                  <button
                    key={len}
                    type="button"
                    onClick={() => onChangeOptions({ ...options, codeLength: len })}
                    className={`min-h-[48px] rounded-xl border text-sm font-bold tabular-nums transition-all ${
                      active
                        ? 'border-[#0B6E7D] bg-[#0B6E7D] text-white shadow-sm'
                        : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {len} أرقام
                  </button>
                );
              })}
            </div>
          </div>

          {/* Button: First digit from user, rest random */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() =>
                onChangeOptions({
                  ...options,
                  useCustomStart: !options.useCustomStart,
                  customStartDigit: !options.useCustomStart && !options.customStartDigit
                    ? '1'
                    : options.customStartDigit,
                })
              }
              className={`w-full min-h-[48px] px-4 rounded-xl border text-sm font-bold transition-all flex items-center justify-between gap-2 ${
                options.useCustomStart
                  ? 'border-[#0B6E7D] bg-[#E6F4F6] text-[#0B6E7D] ring-2 ring-[#0B6E7D]/15'
                  : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#EEF2F6]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Hash className="w-4 h-4" />
                <span>أول رقم من عندي والباقي عشوائي</span>
              </span>
              <span className="text-xs font-semibold">
                {options.useCustomStart ? 'مفعّل' : 'إيقاف'}
              </span>
            </button>

            {options.useCustomStart && (
              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <label
                    htmlFor="custom-start-digit"
                    className="text-xs font-semibold text-[#334155] whitespace-nowrap"
                  >
                    الرقم الأول (البداية):
                  </label>
                  <input
                    id="custom-start-digit"
                    type="text"
                    inputMode={options.charset === 'digits' ? 'numeric' : 'text'}
                    maxLength={Math.max(1, options.codeLength - 1)}
                    value={options.customStartDigit}
                    onChange={(e) => {
                      const raw = normalizeDigits(e.target.value).replace(/\s+/g, '');
                      const cleaned =
                        options.charset === 'digits' ? raw.replace(/[^\d]/g, '') : raw;
                      onChangeOptions({ ...options, customStartDigit: cleaned });
                    }}
                    placeholder="مثال: 5 أو 7 أو 9"
                    dir="ltr"
                    className="flex-1 h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-base font-mono font-bold tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>
                {!invalidCustomStart && (
                  <div className="text-xs text-[#475569] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      سيبدأ كل كرت بـ <strong className="font-mono text-[#0B6E7D]" dir="ltr">{cleanCustomStart}</strong> ويكمل <strong className="tabular-nums">{randomDigitsNeeded}</strong> خانات عشوائية
                    </span>
                    <span className="font-mono font-bold text-[#0F172A] tabular-nums" dir="ltr">
                      مثال: {sampleUser}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quantity + Quick Presets */}
        <div className="space-y-2.5 pt-1 border-t border-[#F1F5F9]">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="gen-qty" className="text-xs font-semibold text-[#334155]">
              عدد الكروت (من 1 إلى 1000)
            </label>
            <span className="text-xs text-[#64748B] tabular-nums">
              {invalidQty
                ? 'أدخل عدداً بين 1 و 1000'
                : `${totalPages} ${totalPages === 1 ? 'صفحة A4' : 'صفحات A4'}${
                    totalPages > 1 ? ` · الأخيرة بها ${lastPageCount} كرتاً` : ''
                  }`}
            </span>
          </div>

          <div className="relative flex items-center">
            <input
              id="gen-qty"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="مثال: 60 أو 120"
              value={qtyInput}
              onChange={(e) => {
                const digitsOnly = normalizeDigits(e.target.value).replace(/[^\d]/g, '');
                const cleaned = digitsOnly.length > 1 ? digitsOnly.replace(/^0+/, '') || '0' : digitsOnly;
                setQtyInput(cleaned);
                const nextQty = cleaned === '' ? 0 : Math.floor(Number(cleaned));
                lastEmittedQtyRef.current = nextQty;
                onChangeOptions({ ...options, quantity: nextQty });
              }}
              dir="ltr"
              className={`w-full h-12 px-4 pl-12 rounded-xl border text-base font-mono font-bold tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D] ${
                invalidQty && trimmedQty !== '' ? 'border-[#DC2626]' : 'border-[#CBD5E1]'
              }`}
            />
            {qtyInput.length > 0 && (
              <button
                type="button"
                aria-label="مسح عدد الكروت"
                onClick={() => {
                  setQtyInput('');
                  lastEmittedQtyRef.current = 0;
                  onChangeOptions({ ...options, quantity: 0 });
                  document.getElementById('gen-qty')?.focus();
                }}
                className="absolute left-2 w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {QUANTITY_PRESETS.map((preset) => {
              const active = qty === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setQtyInput(String(preset));
                    lastEmittedQtyRef.current = preset;
                    onChangeOptions({ ...options, quantity: preset });
                  }}
                  className={`min-h-[40px] px-4 rounded-lg text-sm font-mono font-bold tabular-nums transition-colors ${
                    active
                      ? 'bg-[#0B6E7D] text-white'
                      : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        {/* Charset & Optional Prefix (when custom start digit is off) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
          {!options.useCustomStart && (
            <div>
              <label htmlFor="gen-prefix" className="block text-xs font-semibold text-[#334155] mb-1.5">
                بادئة إضافية قبل الرمز (اختياري)
              </label>
              <input
                id="gen-prefix"
                type="text"
                maxLength={6}
                value={options.prefix}
                onChange={(e) =>
                  onChangeOptions({ ...options, prefix: e.target.value.replace(/\s+/g, '') })
                }
                placeholder="مثال: NET-"
                dir="ltr"
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm font-mono text-[#0F172A] placeholder:text-[#94A3B8] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
              />
            </div>
          )}

          <div className={options.useCustomStart ? 'sm:col-span-2' : ''}>
            <span className="block text-xs font-semibold text-[#334155] mb-1.5">نوع الرموز</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] rounded-xl h-11">
              <button
                type="button"
                onClick={() => setCharset('digits')}
                className={`rounded-lg text-xs font-semibold transition-all ${
                  options.charset === 'digits'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569]'
                }`}
              >
                أرقام فقط
              </button>
              <button
                type="button"
                onClick={() => setCharset('alnum')}
                className={`rounded-lg text-xs font-semibold transition-all ${
                  options.charset === 'alnum'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569]'
                }`}
              >
                أرقام وحروف
              </button>
            </div>
          </div>
        </div>

        {(error || (invalidQty && trimmedQty !== '') || invalidCustomStart || insufficientSpace) && (
          <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-sm text-[#991B1B] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {error ??
                (invalidQty && trimmedQty !== ''
                  ? 'عدد الكروت يجب أن يكون بين 1 و 1000.'
                  : invalidCustomStart
                    ? 'أدخل الرقم الأول المطلوب بحيث يكون أقصر من طول الكرت الإجمالي.'
                    : 'عدد الخانات العشوائية الحالي لا يكفي لهذا العدد بدون تكرار. اختر 8 أو 9 أرقام أو قلل أرقام البداية.')}
            </span>
          </div>
        )}

        <div className="pt-2">
          <button
            type="button"
            disabled={invalidQty || insufficientSpace || invalidCustomStart || !selectedPkg}
            onClick={onGenerateAndPreview}
            className="w-full h-13 px-6 rounded-xl bg-[#0B6E7D] text-white text-[15px] font-bold hover:bg-[#095965] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2.5 shadow-sm"
          >
            <Eye className="w-5 h-5" />
            <span>{invalidQty ? 'أدخل عدد الكروت أولاً' : `توليد ومعاينة الكروت (${qty} كرت)`}</span>
          </button>
        </div>
      </div>

      {/* Live Sample Card Preview Column */}
      <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">معاينة نموذجية للكرت</h3>
            <span className="text-[11px] font-semibold text-[#0B6E7D]">
              {hasCustomPackageDesign ? 'تصميم مخصص لهذه الباقة' : 'التصميم العام للباقات'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onGoToDesign(selectedPkg?.id)}
            className="h-9 px-3 rounded-lg text-xs font-semibold text-[#0B6E7D] bg-[#E6F4F6] hover:bg-[#D2ECEF] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>تخصيص تصميم الباقة</span>
          </button>
        </div>

        {selectedPkg && (
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 sm:p-6 flex items-center justify-center">
            <div className="w-full max-w-[300px]" style={{ aspectRatio: '39 / 22' }}>
              <VoucherCard
                card={{ username: sampleUser, password: samplePass }}
                pkg={selectedPkg}
                design={design}
                voucherType={options.voucherType}
                customImageUrl={customImageUrl}
                mode="preview"
              />
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[#F1F5F9] space-y-2 text-xs text-[#475569]">
          <div className="flex items-center justify-between">
            <span>طول الكرت</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {options.codeLength} أرقام {options.useCustomStart && cleanCustomStart ? `(يبدأ بـ ${cleanCustomStart})` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>توزيع الصفحة</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">60 كرتاً (5 × 12)</span>
          </div>
          <div className="flex items-center justify-between">
            <span>عدد الصفحات المتوقع</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {totalPages} صفحة A4
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>الكروت في الصفحة الأخيرة</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">{lastPageCount} كرتاً</span>
          </div>
          <div className="flex items-center justify-between">
            <span>ضمان عدم التكرار</span>
            <span className="font-semibold text-[#15803D]">مفعّل داخل كل دفعة</span>
          </div>
        </div>
      </div>
    </div>
  );
};
