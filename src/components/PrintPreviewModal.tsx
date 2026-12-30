import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Palette, Download, Printer, X, AlertCircle, ChevronRight, ChevronLeft, FileSpreadsheet, Leaf, UploadCloud } from 'lucide-react';
import type { CardDesignSettings, GenerationBatch } from '../types/app';
import { chunkCardsIntoPages, downloadBatchCsv, getPackageDataLabel, getPackagePriceLabel } from '../utils/generator';
import { VoucherCard } from './VoucherCard';

interface PrintPreviewModalProps {
  batch: GenerationBatch;
  liveDesign: CardDesignSettings;
  customImageUrl?: string;
  canSyncToRouter?: boolean;
  syncingBatch?: boolean;
  onSyncBatch?: () => void;
  onEditDesign: () => void;
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  batch,
  liveDesign,
  customImageUrl,
  canSyncToRouter = false,
  syncingBatch = false,
  onSyncBatch,
  onEditDesign,
  onClose,
}) => {
  const pages = useMemo(() => chunkCardsIntoPages(batch.cards, 60), [batch.cards]);
  const totalPages = pages.length;

  const [scale, setScale] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [ecoPrint, setEcoPrint] = useState<boolean>(Boolean(liveDesign.ecoPrintMode));
  const [progress, setProgress] = useState({ current: 0, total: 0, label: '' });
  const [exportError, setExportError] = useState<string | null>(null);
  const [activePageJump, setActivePageJump] = useState(1);

  const cancelExportRef = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sheetRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    setEcoPrint(Boolean(liveDesign.ecoPrintMode));
  }, [liveDesign.ecoPrintMode]);

  const effectiveDesign = useMemo(
    () => ({ ...liveDesign, ecoPrintMode: ecoPrint }),
    [liveDesign, ecoPrint]
  );
  const effectiveCustomUrl = customImageUrl ?? batch.customTemplateDataUrl;
  const isCustomSheet =
    !ecoPrint && effectiveDesign.templateId.startsWith('custom:') && Boolean(effectiveCustomUrl);
  const [tightGapMode, setTightGapMode] = useState<'touch' | 'tight' | 'normal'>(() => {
    const g = effectiveDesign.cardGapMm;
    if (g === 0) return 'touch';
    if (typeof g === 'number' && g >= 1) return 'normal';
    return 'tight';
  });
  const resolvedGapMm =
    tightGapMode === 'touch'
      ? 0
      : tightGapMode === 'normal'
        ? 1.2
        : typeof effectiveDesign.cardGapMm === 'number'
          ? Math.min(0.6, effectiveDesign.cardGapMm)
          : isCustomSheet
            ? 0.2
            : 0.5;

  // Compute responsive display scale so 210mm A4 sheet (~794px) fits comfortably on mobile screens
  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const horizontalPadding = vw < 640 ? 24 : 48;
      const a4PxWidth = 794; // 210mm @ 96dpi
      const fitScale = Math.min(1, Math.max(0.38, (vw - horizontalPadding) / a4PxWidth));
      setScale(fitScale);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Prevent background body scrolling while modal is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const waitNextFrame = () =>
    new Promise<void>((resolve) => {
      requestAnimationFrame(() => window.setTimeout(resolve, 16));
    });

  const handleExportPdf = async () => {
    setExportError(null);
    cancelExportRef.current = false;
    setExporting(true);
    setProgress({
      current: 0,
      total: totalPages,
      label: 'جاري تجهيز الصفحات...',
    });

    await waitNextFrame();

    const fileName = `BS.NET_${batch.packageSnapshot.profile.replace(/[^\w\-]/g, '_')}_${batch.cards.length}_cards.pdf`;

    try {
      if (totalPages === 1 && sheetRefs.current[0]) {
        // Use html2pdf.js directly for single-page exports with exact A4 scale:2 useCORS:true
        const html2pdfMod = await import('html2pdf.js');
        const html2pdf = html2pdfMod.default;
        setProgress({ current: 1, total: 1, label: 'جاري تجهيز الصفحة 1 من 1...' });
        await waitNextFrame();

        // Clone off-screen at unscaled native A4 dimensions for crisp geometry
        const stage = document.createElement('div');
        stage.style.position = 'fixed';
        stage.style.left = '-9999px';
        stage.style.top = '0';
        stage.style.width = '210mm';
        stage.style.background = '#ffffff';
        const clone = sheetRefs.current[0].cloneNode(true) as HTMLElement;
        clone.style.transform = 'none';
        clone.style.margin = '0';
        clone.style.boxShadow = 'none';
        stage.appendChild(clone);
        document.body.appendChild(stage);

        try {
          await html2pdf()
            .set({
              margin: 0,
              filename: fileName,
              image: { type: 'jpeg', quality: 0.94 },
              html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' },
              jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            })
            .from(clone)
            .save();
        } finally {
          document.body.removeChild(stage);
        }
      } else {
        // Multi-page high-efficiency export (handles 1000 cards / 17 pages smoothly without freezing mobile WebView)
        const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
          import('html2canvas'),
          import('jspdf'),
        ]);

        const pdf = new jsPDF({
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait',
          compress: true,
        });

        const stage = document.createElement('div');
        stage.style.position = 'fixed';
        stage.style.left = '-9999px';
        stage.style.top = '0';
        stage.style.width = '210mm';
        stage.style.height = '297mm';
        stage.style.background = '#ffffff';
        stage.style.overflow = 'hidden';
        document.body.appendChild(stage);

        try {
          for (let i = 0; i < totalPages; i++) {
            if (cancelExportRef.current) {
              throw new Error('CANCELLED');
            }
            const sourceEl = sheetRefs.current[i];
            if (!sourceEl) continue;

            setProgress({
              current: i + 1,
              total: totalPages,
              label: `جاري تجهيز الصفحات... صفحة ${i + 1} من ${totalPages}`,
            });
            await waitNextFrame();

            stage.innerHTML = '';
            const clone = sourceEl.cloneNode(true) as HTMLElement;
            clone.style.transform = 'none';
            clone.style.margin = '0';
            clone.style.boxShadow = 'none';
            stage.appendChild(clone);

            const canvas = await html2canvas(clone, {
              scale: 2,
              useCORS: true,
              logging: false,
              backgroundColor: '#ffffff',
              allowTaint: false,
            });

            const imgData = canvas.toDataURL('image/jpeg', 0.9);
            if (i > 0) pdf.addPage('a4', 'portrait');
            pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

            // Free canvas memory immediately for mobile Safari / Android WebView
            canvas.width = 0;
            canvas.height = 0;
          }

          setProgress({
            current: totalPages,
            total: totalPages,
            label: 'جاري حفظ ملف PDF...',
          });
          await waitNextFrame();
          pdf.save(fileName);
        } finally {
          if (stage.parentNode) document.body.removeChild(stage);
        }
      }

      setExporting(false);
    } catch (err) {
      setExporting(false);
      if (err instanceof Error && err.message === 'CANCELLED') {
        return;
      }
      setExportError(
        'تعذر حفظ ملف PDF مباشرة في هذا المتصفح. يمكنك الضغط على زر "طباعة / حفظ كـ PDF" كبديل فوري.'
      );
    }
  };

  const handleNativePrint = () => {
    window.print();
  };

  const jumpToPage = (pageNum: number) => {
    const clamped = Math.max(1, Math.min(totalPages, pageNum));
    setActivePageJump(clamped);
    const el = sheetRefs.current[clamped - 1];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const lastPageCards = batch.cards.length % 60 === 0 ? 60 : batch.cards.length % 60;
  const pct = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#1E293B] flex flex-col print-only-root">
      {/* Top Preview Action Bar (hidden during print) */}
      <div className="no-print bg-[#0F172A] text-white border-b border-white/10 px-3 sm:px-5 py-2.5 shrink-0">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-sm font-bold truncate">
              معاينة الطباعة A4 — <span className="font-mono" dir="ltr">{batch.packageSnapshot.profile}</span>
            </div>
            <div className="text-[11px] text-[#94A3B8] tabular-nums">
              {batch.cards.length} كرتاً · {totalPages} {totalPages === 1 ? 'صفحة' : 'صفحات'} · 60 كرتاً في الصفحة
              {totalPages > 1 ? ` (الأخيرة: ${lastPageCards})` : ''}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEcoPrint((prev) => !prev)}
              disabled={exporting}
              className={`h-10 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap ${
                ecoPrint
                  ? 'bg-[#15803D] text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Leaf className="w-4 h-4" />
              <span>{ecoPrint ? 'تنسيق خفيف: مفعّل' : 'تنسيق خفيف للطباعة'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setTightGapMode((prev) =>
                  prev === 'tight' ? 'touch' : prev === 'touch' ? 'normal' : 'tight'
                )
              }
              disabled={exporting}
              className="h-10 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <span>
                {tightGapMode === 'touch'
                  ? 'الكروت: متلاصقة (0 مم)'
                  : tightGapMode === 'normal'
                    ? 'الكروت: متباعدة'
                    : 'الكروت: متقاربة'}
              </span>
            </button>

            {canSyncToRouter && onSyncBatch && batch.syncStatus !== 'synced' && (
              <button
                type="button"
                onClick={onSyncBatch}
                disabled={exporting || syncingBatch}
                className="h-10 px-3 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <UploadCloud className="w-4 h-4" />
                <span>{syncingBatch ? 'جاري الإضافة...' : 'إضافة لليوزرمانجر'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onEditDesign}
              disabled={exporting}
              className="h-10 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Palette className="w-4 h-4" />
              <span>تعديل التصميم/المكان</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting}
              className="h-10 px-3.5 rounded-lg bg-[#0B6E7D] hover:bg-[#0E8395] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>حفظ PDF مباشرة</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadBatchCsv(
                  batch.packageSnapshot.profile,
                  batch.packageSnapshot.price,
                  batch.packageSnapshot.currency,
                  batch.cards
                )
              }
              disabled={exporting}
              className="h-10 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>تصدير CSV</span>
            </button>

            <button
              type="button"
              onClick={handleNativePrint}
              disabled={exporting}
              className="h-10 px-3 rounded-lg bg-white text-[#0F172A] hover:bg-[#E2E8F0] text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={exporting}
              className="h-10 px-3 rounded-lg bg-white/10 hover:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>إغلاق المعاينة</span>
            </button>
          </div>
        </div>

        {/* Page Jump Toolbar for multi-page batches */}
        {totalPages > 1 && (
          <div className="max-w-7xl mx-auto mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => jumpToPage(activePageJump - 1)}
                disabled={activePageJump <= 1}
                className="h-8 w-8 rounded-md bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center"
                aria-label="الصفحة السابقة"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="tabular-nums text-[#CBD5E1] px-1">
                انتقال للصفحة:
              </span>
              <select
                value={activePageJump}
                onChange={(e) => jumpToPage(Number(e.target.value))}
                className="h-8 px-2 rounded-md bg-[#1E293B] border border-white/20 text-white font-mono text-xs tabular-nums"
              >
                {pages.map((_, idx) => (
                  <option key={idx} value={idx + 1}>
                    {idx + 1} / {totalPages}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => jumpToPage(activePageJump + 1)}
                disabled={activePageJump >= totalPages}
                className="h-8 w-8 rounded-md bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center"
                aria-label="الصفحة التالية"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
            <span className="text-[#94A3B8] hidden sm:inline tabular-nums">
              نسبة العرض: {Math.round(scale * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* PDF Fallback Error Alert */}
      {exportError && (
        <div className="no-print bg-[#FEF2F2] border-b border-[#FCA5A5] text-[#991B1B] px-4 py-2.5 text-sm flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{exportError}</span>
          </div>
          <button
            type="button"
            onClick={handleNativePrint}
            className="h-9 px-3.5 rounded-lg bg-[#991B1B] text-white text-xs font-bold hover:bg-[#7F1D1D]"
          >
            طباعة / حفظ كـ PDF الآن
          </button>
        </div>
      )}

      {/* Scrollable A4 Pages Viewport */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden py-5 px-3 sm:px-6 print-only-root"
      >
        <div className="flex flex-col items-center gap-5 print:gap-0 print:block">
          {pages.map((pageCards, pageIndex) => {
            const pageNum = pageIndex + 1;
            const scaledHeightPx = Math.round(1123 * scale); // 297mm @ 96dpi ≈ 1123px
            const scaledWidthPx = Math.round(794 * scale);

            return (
              <div
                key={pageNum}
                className="bs-a4-scale-wrap print:w-[210mm] print:h-auto"
                style={{
                  width: `${scaledWidthPx}px`,
                  height: `${scaledHeightPx}px`,
                  position: 'relative',
                }}
              >
                <div
                  ref={(el) => {
                    sheetRefs.current[pageIndex] = el;
                  }}
                  className={`bs-a4-sheet shadow-2xl print:shadow-none ${isCustomSheet ? 'bs-a4-sheet-custom' : ''}`}
                  style={{
                    transform: scale < 1 ? `scale(${scale})` : 'none',
                    transformOrigin: 'top right',
                  }}
                >
                  <div
                    className={`bs-a4-grid ${isCustomSheet ? 'bs-a4-grid-custom' : ''}`}
                    style={{ gap: `${resolvedGapMm}mm` }}
                  >
                    {pageCards.map((card, cardIdx) => (
                      <VoucherCard
                        key={`${pageNum}-${cardIdx}-${card.username}`}
                        card={card}
                        pkg={batch.packageSnapshot}
                        design={effectiveDesign}
                        voucherType={batch.options.voucherType}
                        customImageUrl={effectiveCustomUrl}
                        mode="print"
                      />
                    ))}
                  </div>

                  <div className="bs-a4-footer tabular-nums">
                    <span>
                      {effectiveDesign.networkName.trim()
                        ? `${effectiveDesign.networkName.trim()} · `
                        : ''}
                      <span dir="ltr" className="font-mono">
                        {batch.packageSnapshot.profile}
                      </span>
                      {' · '}
                      {(effectiveDesign.customPriceText ?? '').replace(/\s+/g, ' ').trim() ||
                        getPackagePriceLabel(batch.packageSnapshot)}
                      {' · '}
                      {(effectiveDesign.customDataText ?? '').replace(/\s+/g, ' ').trim() ||
                        getPackageDataLabel(batch.packageSnapshot)}
                    </span>
                    <span className="font-bold">
                      صفحة {pageNum} من {totalPages} ({pageCards.length} كرتاً)
                    </span>
                    <span dir="ltr" className="font-mono">
                      BS.NET
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Progress Overlay During PDF Export */}
      {exporting && (
        <div className="no-print fixed inset-0 z-[60] bg-[#0F172A]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white text-[#0F172A] rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-base font-bold">{progress.label || 'جاري تجهيز الصفحات...'}</h3>

            <div className="w-full h-3 rounded-full bg-[#E2E8F0] overflow-hidden">
              <div
                className="h-full bg-[#0B6E7D] transition-all duration-150"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[#64748B] tabular-nums">
              <span>{pct}%</span>
              <span>
                {progress.current} / {progress.total}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                cancelExportRef.current = true;
              }}
              className="h-10 px-5 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              إلغاء التصدير
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
