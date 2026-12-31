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

  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const horizontalPadding = vw < 640 ? 24 : 48;
      const a4PxWidth = 794;
      const fitScale = Math.min(1, Math.max(0.38, (vw - horizontalPadding) / a4PxWidth));
      setScale(fitScale);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const waitNextFrame = () =>
    new Promise<void>((resolve) => {
      requestAnimationFrame(() => window.setTimeout(resolve, 24));
    });

  const saveAndOpenPdfOnMobile = async (pdfInstance: any, fileName: string) => {
    try {
      const { Capacitor } = await import('@capacitor/core');
      if (Capacitor.isNativePlatform()) {
        const { Filesystem, Directory } = await import('@capacitor/filesystem');
        const { Share } = await import('@capacitor/share');

        const dataUri: string = pdfInstance.output('datauristring');
        const base64Data = dataUri.split(',')[1];

        const savedFile = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });

        await Share.share({
          title: fileName,
          text: 'ملف كروت BS.NET جاهز للطباعة والحفظ',
          url: savedFile.uri,
          dialogTitle: 'حفظ في الجوال أو فتح للطباعة والتقريب',
        });
        return;
      }
    } catch (nativeErr) {
      console.error('Native save fallback to web:', nativeErr);
    }
    pdfInstance.save(fileName);
  };

  const handleExportPdf = async () => {
    setExportError(null);
    cancelExportRef.current = false;
    setExporting(true);
    setProgress({
      current: 0,
      total: totalPages,
      label: 'جاري تجهيز الصفحات بدقة عالية...',
    });

    await waitNextFrame();
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const fileName = `BS.NET_${batch.packageSnapshot.profile.replace(/[^\w\-]/g, '_')}_${batch.cards.length}_cards.pdf`;

    // أبعاد A4 ثابتة بالبكسل عند 96 DPI لمنع انزياح الأرقام على شاشات الجوال
    const A4_PX_W = 794;
    const A4_PX_H = 1123;

    try {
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
      stage.style.left = '0';
      stage.style.top = '0';
      stage.style.width = `${A4_PX_W}px`;
      stage.style.height = `${A4_PX_H}px`;
      stage.style.background = '#ffffff';
      stage.style.overflow = 'hidden';
      stage.style.zIndex = '-9999';
      stage.style.pointerEvents = 'none';
      stage.style.opacity = '0.01';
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
          clone.style.width = `${A4_PX_W}px`;
          clone.style.height = `${A4_PX_H}px`;
          clone.style.minWidth = `${A4_PX_W}px`;
          clone.style.maxWidth = `${A4_PX_W}px`;
          clone.style.minHeight = `${A4_PX_H}px`;
          clone.style.maxHeight = `${A4_PX_H}px`;
          stage.appendChild(clone);

          const canvas = await html2canvas(clone, {
            scale: 2.5,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff',
            allowTaint: false,
            width: A4_PX_W,
            height: A4_PX_H,
            windowWidth: A4_PX_W,
            windowHeight: A4_PX_H,
            scrollX: 0,
            scrollY: 0,
            onclone: (clonedDoc) => {
              // تصحيح إزاحة النص العمودية المعروفة في html2canvas على الجوال
              const styleFix = clonedDoc.createElement('style');
              styleFix.textContent = `
                .bs-a4-sheet * {
                  box-sizing: border-box !important;
                }
                .bs-a4-sheet .font-mono,
                .bs-a4-sheet [dir="ltr"] {
                  line-height: 1.15 !important;
                }
              `;
              clonedDoc.head.appendChild(styleFix);
            },
          });

          const imgData = canvas.toDataURL('image/jpeg', 0.95);
          if (i > 0) pdf.addPage('a4', 'portrait');
          pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

          canvas.width = 0;
          canvas.height = 0;
        }

        setProgress({
          current: totalPages,
          total: totalPages,
          label: 'جاري تجهيز ملف PDF للحفظ في الجوال...',
        });
        await waitNextFrame();

        await saveAndOpenPdfOnMobile(pdf, fileName);
      } finally {
        if (stage.parentNode) document.body.removeChild(stage);
      }

      setExporting(false);
    } catch (err) {
      setExporting(false);
      if (err instanceof Error && err.message === 'CANCELLED') {
        return;
      }
      setExportError(
        'حدث خطأ أثناء إنشاء ملف PDF. يرجى المحاولة مرة أخرى أو تقليل عدد الكروت في الدفعة.'
      );
    }
  };

  const handleNativePrint = async () => {
    await handleExportPdf();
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
      {/* Top Preview Action Bar */}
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
                  prev === 'touch' ? 'tight' : prev === 'tight' ? 'normal' : 'touch'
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
              <span>حفظ ومشاركة PDF</span>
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
              <span>طباعة PDF</span>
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

        {/* Page Jump Toolbar */}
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

      {/* PDF Error Alert */}
      {exportError && (
        <div className="no-print bg-[#FEF2F2] border-b border-[#FCA5A5] text-[#991B1B] px-4 py-2.5 text-sm flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{exportError}</span>
          </div>
          <button
            type="button"
            onClick={handleExportPdf}
            className="h-9 px-3.5 rounded-lg bg-[#991B1B] text-white text-xs font-bold hover:bg-[#7F1D1D]"
          >
            إعادة المحاولة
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
            const scaledHeightPx = Math.round(1123 * scale);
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
