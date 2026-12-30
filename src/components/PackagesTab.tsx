import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Check, X, Sparkles } from 'lucide-react';
import type { PackageItem } from '../types/app';
import { CURRENCY_OPTIONS, createDemoStarterPackages } from '../constants/templates';
import {
  formatPackageDuration,
  getPackageDataLabel,
  getPackagePriceLabel,
} from '../utils/generator';

interface PackagesTabProps {
  packages: PackageItem[];
  isDemoMode: boolean;
  onSavePackages: (next: PackageItem[]) => void;
  onSelectForGenerate: (packageId: string) => void;
}

interface FormState {
  profile: string;
  price: string;
  currency: string;
  days: string;
  hours: string;
  unlimited: boolean;
  dataLimit: string;
  notes: string;
}

const emptyForm: FormState = {
  profile: '',
  price: '',
  currency: 'ر.س',
  days: '',
  hours: '',
  unlimited: false,
  dataLimit: '',
  notes: '',
};

/** Converts Arabic-Indic digits (٠-٩) to Western digits and extracts first number if present */
function extractFirstNumber(input: string): number | null {
  const normalized = input.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const val = Number(match[0]);
  return Number.isFinite(val) ? val : null;
}

export const PackagesTab: React.FC<PackagesTabProps> = ({
  packages,
  isDemoMode,
  onSavePackages,
  onSelectForGenerate,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNewForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (pkg: PackageItem) => {
    setEditingId(pkg.id);
    setForm({
      profile: pkg.profile,
      price: (pkg.priceText ?? '').trim() || String(pkg.price),
      currency: pkg.currency,
      days: (pkg.daysText ?? '').trim() || (pkg.days > 0 ? String(pkg.days) : ''),
      hours: (pkg.hoursText ?? '').trim() || (pkg.hours > 0 ? String(pkg.hours) : ''),
      unlimited: pkg.dataLimitGB === null && !(pkg.dataLimitText ?? '').trim(),
      dataLimit:
        (pkg.dataLimitText ?? '').trim() ||
        (pkg.dataLimitGB === null ? '' : String(pkg.dataLimitGB)),
      notes: pkg.notes ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const profile = form.profile.trim();
    if (!profile) {
      setFormError('الرجاء كتابة اسم الباقة أو البروفايل (بالعربي أو الإنجليزي).');
      return;
    }

    const rawPrice = form.price.trim();
    if (!rawPrice) {
      setFormError('الرجاء كتابة السعر (مثال: 200 أو 5 ر.س).');
      return;
    }
    const parsedPrice = extractFirstNumber(rawPrice);
    const price = parsedPrice !== null ? parsedPrice : 0;
    const isPlainNumericPrice = /^\s*[\d٠-٩]+(?:\.[\d٠-٩]+)?\s*$/.test(rawPrice);
    const priceText = isPlainNumericPrice ? undefined : rawPrice;

    const rawDays = form.days.trim();
    const parsedDays = extractFirstNumber(rawDays);
    const days = parsedDays !== null ? Math.max(0, Math.floor(parsedDays)) : 0;
    const isPlainNumericDays = /^\s*[\d٠-٩]+\s*$/.test(rawDays);
    const daysText = rawDays ? (isPlainNumericDays ? undefined : rawDays) : undefined;

    const rawHours = form.hours.trim();
    const parsedHours = extractFirstNumber(rawHours);
    const hours = parsedHours !== null ? Math.max(0, Math.floor(parsedHours)) : 0;
    const isPlainNumericHours = /^\s*[\d٠-٩]+\s*$/.test(rawHours);
    const hoursText = rawHours ? (isPlainNumericHours ? undefined : rawHours) : undefined;

    let dataLimitGB: number | null = null;
    let dataLimitText: string | undefined;
    const rawData = form.dataLimit.trim();

    if (!form.unlimited) {
      if (!rawData) {
        setFormError('اكتب حجم البيانات/الرصيد (مثال: 1 جيجا أو 5 GB) أو فعّل "بيانات مفتوحة".');
        return;
      }
      if (/مفتوح|unlimited/i.test(rawData)) {
        dataLimitGB = null;
        dataLimitText = rawData;
      } else {
        const parsedGb = extractFirstNumber(rawData);
        const isPlainNumericGb = /^\s*[\d٠-٩]+(?:\.[\d٠-٩]+)?\s*$/.test(rawData);
        dataLimitGB = parsedGb !== null && parsedGb > 0 ? parsedGb : null;
        dataLimitText = isPlainNumericGb ? undefined : rawData;
      }
    }

    const currency = form.currency.trim() || 'ر.س';

    if (editingId) {
      const next = packages.map((item) =>
        item.id === editingId
          ? {
              ...item,
              profile,
              price,
              priceText,
              currency,
              days,
              daysText,
              hours,
              hoursText,
              dataLimitGB,
              dataLimitText,
              notes: form.notes.trim() || undefined,
            }
          : item
      );
      onSavePackages(next);
    } else {
      const newItem: PackageItem = {
        id: `pkg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        profile,
        price,
        priceText,
        currency,
        days,
        daysText,
        hours,
        hoursText,
        dataLimitGB,
        dataLimitText,
        notes: form.notes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      onSavePackages([newItem, ...packages]);
    }

    closeForm();
  };

  const handleDelete = (id: string) => {
    onSavePackages(packages.filter((p) => p.id !== id));
    setConfirmDeleteId(null);
  };

  const handleAddDemoStarters = () => {
    onSavePackages([...packages, ...createDemoStarterPackages()]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">إدارة الباقات</h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            أضف باقاتك بالكتابة العربية أو الإنجليزية؛ تُحفظ تلقائياً على هذا الجهاز
          </p>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="h-11 px-4 rounded-xl bg-[#0B6E7D] text-white text-sm font-bold hover:bg-[#095965] active:scale-[0.98] transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة باقة</span>
        </button>
      </div>

      {/* Inline Add / Edit Form (Accepts Arabic, English, and Numbers) */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#0B6E7D]/30 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">
                {editingId ? 'تعديل الباقة' : 'إضافة باقة جديدة'}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                جميع الخانات تدعم الكتابة بالعربي والإنجليزي والأرقام بحرية
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              aria-label="إغلاق النموذج"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                اسم الباقة / البروفايل (عربي أو إنجليزي) *
              </label>
              <input
                type="text"
                dir="auto"
                value={form.profile}
                onChange={(e) => setForm({ ...form, profile: e.target.value })}
                placeholder="مثال: باقة 200 أو 1D-5GB"
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
              />
            </div>

            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-7">
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  السعر *
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="مثال: 200"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
              </div>
              <div className="col-span-5">
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  العملة
                </label>
                <input
                  type="text"
                  dir="auto"
                  list="bs-currency-options"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  placeholder="ر.س / ر.ي"
                  className="w-full h-11 px-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
                <datalist id="bs-currency-options">
                  {CURRENCY_OPTIONS.map((cur) => (
                    <option key={cur} value={cur} />
                  ))}
                  <option value="ريال" />
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  الأيام
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={form.days}
                  onChange={(e) => setForm({ ...form, days: e.target.value })}
                  placeholder="مثال: 2 يوم"
                  className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  الساعات
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={form.hours}
                  onChange={(e) => setForm({ ...form, hours: e.target.value })}
                  placeholder="مثال: 12 ساعة"
                  className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-2 flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  الرصيد / حجم البيانات (جيجا أو نص مخصص)
                </label>
                <input
                  type="text"
                  dir="auto"
                  disabled={form.unlimited}
                  value={form.dataLimit}
                  onChange={(e) => setForm({ ...form, dataLimit: e.target.value })}
                  placeholder={form.unlimited ? 'مفتوح بدون حد' : 'مثال: 1 جيجا أو 500 ميجا أو 5 GB'}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] disabled:bg-[#F1F5F9] disabled:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                />
              </div>

              <label className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={form.unlimited}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      unlimited: e.target.checked,
                      dataLimit: e.target.checked ? '' : form.dataLimit,
                    })
                  }
                  className="w-4 h-4 accent-[#0B6E7D]"
                />
                <span className="text-sm font-medium text-[#0F172A]">بيانات مفتوحة</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                ملاحظة (اختياري)
              </label>
              <input
                type="text"
                dir="auto"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="وصف قصير للباقة"
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
              />
            </div>
          </div>

          {formError && <p className="text-sm text-[#B91C1C] font-medium">{formError}</p>}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="h-11 px-6 rounded-xl bg-[#0B6E7D] text-white text-sm font-bold hover:bg-[#095965] inline-flex items-center gap-2 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>{editingId ? 'حفظ التعديلات' : 'حفظ الباقة'}</span>
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="h-11 px-5 rounded-xl border border-[#CBD5E1] bg-white text-[#334155] text-sm font-semibold hover:bg-[#F8FAFC] transition-colors"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* Package List / Empty State */}
      {packages.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 text-center space-y-4">
          <h3 className="text-base font-bold text-[#0F172A]">لا توجد باقات مضافة بعد</h3>
          <p className="text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
            أضف باقتك الأولى لتحديد الاسم والسعر والأيام والساعات وحجم الجيجا بالعربي أو الإنجليزي قبل توليد كروت الطباعة.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={openNewForm}
              className="h-11 px-5 rounded-xl bg-[#0B6E7D] text-white text-sm font-bold hover:bg-[#095965] inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة أول باقة</span>
            </button>
            {isDemoMode && (
              <button
                type="button"
                onClick={handleAddDemoStarters}
                className="h-11 px-5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] text-sm font-semibold hover:bg-[#EEF2F6] inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#0B6E7D]" />
                <span>إضافة باقات نموذجية للتجربة</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#CBD5E1] transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3
                      className="text-base font-bold text-[#0F172A] truncate"
                      dir="auto"
                    >
                      {pkg.profile}
                    </h3>
                    {pkg.notes && (
                      <p className="text-xs text-[#64748B] mt-0.5 truncate" dir="auto">
                        {pkg.notes}
                      </p>
                    )}
                  </div>
                  <span
                    className="text-lg font-extrabold text-[#0B6E7D] tabular-nums whitespace-nowrap shrink-0"
                    dir="auto"
                  >
                    {getPackagePriceLabel(pkg)}
                  </span>
                </div>

                <div className="text-xs text-[#475569] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums pt-1 border-t border-[#F1F5F9]">
                  <span>المدة: {formatPackageDuration(pkg)}</span>
                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                  <span>الرصيد: {getPackageDataLabel(pkg)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => onSelectForGenerate(pkg.id)}
                  className="h-10 px-3.5 rounded-lg bg-[#E6F4F6] text-[#0B6E7D] text-xs font-bold hover:bg-[#D2ECEF] transition-colors whitespace-nowrap"
                >
                  توليد كروت
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditForm(pkg)}
                    aria-label="تعديل الباقة"
                    className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>

                  {confirmDeleteId === pkg.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(pkg.id)}
                        className="h-9 px-2.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B]"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-9 px-2 rounded-lg text-xs text-[#64748B] hover:bg-[#F1F5F9]"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(pkg.id)}
                      aria-label="حذف الباقة"
                      className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
