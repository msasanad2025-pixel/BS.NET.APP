/**
 * Automatically downscales and compresses uploaded card design images to a
 * lightweight print-optimized resolution. Each voucher on an A4 sheet (5×12)
 * is ~39mm × 22mm, so ~480×320 stays sharp while keeping PDF export and
 * localStorage very fast and light.
 */
export function readAndCompressImageFile(
  file: File,
  maxWidth = 600,
  quality = 0.72,
  maxHeight = 360
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('الرجاء اختيار ملف صورة صالح (JPG أو PNG أو WebP).'));
      return;
    }

    const renderScaled = (img: HTMLImageElement, capW: number, capH: number, q: number): string | null => {
      const ratio = Math.min(1, capW / img.width, capH / img.height);
      const targetW = Math.max(1, Math.round(img.width * ratio));
      const targetH = Math.max(1, Math.round(img.height * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      return canvas.toDataURL('image/jpeg', q);
    };

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة من الجهاز.'));
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('تعذر معالجة الصورة المختارة.'));
      img.onload = () => {
        try {
          let dataUrl = renderScaled(img, maxWidth, maxHeight, quality) ?? src;
          // Adaptive extra compression if the image is still heavy
          if (dataUrl.length > 95_000) {
            dataUrl = renderScaled(img, Math.min(480, maxWidth), Math.min(300, maxHeight), 0.6) ?? dataUrl;
          }
          if (dataUrl.length > 75_000) {
            dataUrl = renderScaled(img, 420, 260, 0.52) ?? dataUrl;
          }
          resolve(dataUrl);
        } catch {
          resolve(src);
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function estimateDataUrlKB(dataUrl: string): number {
  const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  return Math.max(1, Math.round((base64.length * 0.75) / 1024));
}
