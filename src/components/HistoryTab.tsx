import React, { useState } from 'react';
import { Eye, Trash2, FileText, UploadCloud, RefreshCw, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import type { GenerationBatch, RouterOsVersion } from '../types/app';
import { formatArabicDate, getPackagePriceLabel } from '../utils/generator';

interface HistoryTabProps {
  batches: GenerationBatch[];
  routerOsVersion: RouterOsVersion;
  isLiveMode: boolean;
  autoSyncEnabled: boolean;
  syncingBatchId: string | null;
  onToggleAutoSync: (enabled: boolean) => void;
  onSyncBatch: (batch: GenerationBatch) => void;
  onSyncAllPending: () => void;
  onOpenBatchPreview: (batch: GenerationBatch) => void;
  onDeleteBatch: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryTab: React.FC<HistoryTabProps> = ({
  batches,
  routerOsVersion,
  isLiveMode,
  autoSyncEnabled,
  syncingBatchId,
  onToggleAutoSync,
  onSyncBatch,
  onSyncAllPending,
  onOpenBatchPreview,
  onDeleteBatch,
  onClearAll,
}) => {
  const pendingCount = batches.filter((b) => b.syncStatus !== 'synced').length;
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">سجل الدفعات</h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            الدفعات المولّدة محفوظة محلياً على هذا الجهاز لاستعراضها أو إعادة طباعتها
          </p>
        </div>

        {batches.length > 0 && (
          <div>
            {confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="h-10 px-4 rounded-lg bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B]"
                >
                  تأكيد مسح السجل
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#334155]"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>مسح السجل بالكامل</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Offline Print & Auto-Sync Queue Panel */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
              <UploadCloud className="w-4 h-4 text-[#0B6E7D]" />
              <span>طابور المزامنة مع اليوزرمانجر</span>
            </h3>
            <p className="text-xs text-[#64748B]">
              {routerOsVersion === 'v7'
                ? 'يمكنك التوليد والطباعة بدون إنترنت، وتبقى الدفعات هنا لإضافتها إلى RouterOS v7 تلقائياً عند الاتصال بشبكتك.'
                : 'في نظام RouterOS v6 لا يدعم المتصفح الإضافة التلقائية المباشرة؛ استخدم زر تصدير CSV من داخل المعاينة.'}
            </p>
          </div>

          {routerOsVersion === 'v7' && pendingCount > 0 && (
            <button
              type="button"
              disabled={!isLiveMode || syncingBatchId !== null}
              onClick={onSyncAllPending}
              className="h-10 px-4 rounded-xl bg-[#0B6E7D] text-white text-xs font-bold hover:bg-[#095965] disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingBatchId ? 'animate-spin' : ''}`} />
              <span>مزامنة الكل ({pendingCount})</span>
            </button>
          )}
        </div>

        {routerOsVersion === 'v7' && (
          <label className="flex items-center gap-2 text-xs font-semibold text-[#334155] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSyncEnabled}
              onChange={(e) => onToggleAutoSync(e.target.checked)}
              className="w-4 h-4 accent-[#0B6E7D]"
            />
            <span>مزامنة الدفعات المعلّقة تلقائياً عند عودة الاتصال بشبكتك</span>
          </label>
        )}
      </div>

      {batches.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-xl bg-[#F1F5F9] text-[#64748B] flex items-center justify-center mx-auto mb-2">
            <FileText className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[#0F172A]">لا توجد دفعات محفوظة بعد</h3>
          <p className="text-sm text-[#64748B] max-w-sm mx-auto">
            عند الضغط على &quot;توليد ومعاينة الكروت&quot; ستُحفظ كل دفعة هنا تلقائياً لتتمكن من طباعتها لاحقاً.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden divide-y divide-[#F1F5F9]">
          {batches.map((batch) => {
            const count = batch.cards.length;
            const pages = Math.ceil(count / 60);
            const typeLabel =
              batch.options.voucherType === 'user_only'
                ? 'مستخدم فقط'
                : batch.options.samePassAsUser
                  ? 'مستخدم + مرور مطابق'
                  : 'مستخدم + مرور مختلف';

            return (
              <div
                key={batch.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-base font-bold text-[#0F172A] font-mono" dir="auto">
                      {batch.packageSnapshot.profile}
                    </span>
                    <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                    <span className="text-sm font-semibold text-[#0B6E7D] tabular-nums" dir="auto">
                      {getPackagePriceLabel(batch.packageSnapshot)}
                    </span>
                    <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                    {batch.syncStatus === 'synced' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>مضافة للراوتر</span>
                      </span>
                    ) : batch.syncStatus === 'error' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B91C1C]">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>لم تُزامن</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>بانتظار الاتصال</span>
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                    <span>{count} كرتاً</span>
                    <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                    <span>{pages} صفحة A4</span>
                    <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                    <span>{typeLabel}</span>
                    {batch.options.prefix && (
                      <>
                        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                        <span>بادئة: <strong className="font-mono text-[#334155]" dir="ltr">{batch.options.prefix}</strong></span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                    <span>{formatArabicDate(batch.createdAt)}</span>
                  </div>

                  {batch.syncMessage && batch.syncStatus !== 'synced' && (
                    <div className="text-[11px] text-[#B91C1C]">{batch.syncMessage}</div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {routerOsVersion === 'v7' && isLiveMode && batch.syncStatus !== 'synced' && (
                    <button
                      type="button"
                      disabled={syncingBatchId !== null}
                      onClick={() => onSyncBatch(batch)}
                      className="h-10 px-3 rounded-xl bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A] text-xs font-bold disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{syncingBatchId === batch.id ? 'جاري...' : 'إضافة للراوتر'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenBatchPreview(batch)}
                    className="h-10 px-4 rounded-xl bg-[#E6F4F6] text-[#0B6E7D] text-xs font-bold hover:bg-[#D2ECEF] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4" />
                    <span>معاينة / PDF</span>
                  </button>

                  {confirmDeleteId === batch.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteBatch(batch.id);
                          setConfirmDeleteId(null);
                        }}
                        className="h-10 px-3 rounded-lg bg-[#B91C1C] text-white text-xs font-bold"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-10 px-2.5 rounded-lg text-xs text-[#64748B] hover:bg-[#F1F5F9]"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(batch.id)}
                      aria-label="حذف الدفعة"
                      className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
