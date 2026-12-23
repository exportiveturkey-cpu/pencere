import React, { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2, FileWarning, Download } from 'lucide-react';

// Configure PDF.js worker via Vite-bundled asset URL (offline & CSP-friendly)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface RenderedPdfPage {
  pageNum: number;
  dataUrl: string;
  width: number;
  height: number;
}

const pageCache = new Map<string, RenderedPdfPage[]>();

function makeCacheKey(source: string, scale: number): string {
  const len = source.length;
  return `${scale}:${len}:${source.slice(0, 64)}:${source.slice(-48)}`;
}

async function sourceToUint8Array(source: string): Promise<Uint8Array> {
  if (source.startsWith('data:')) {
    const commaIdx = source.indexOf(',');
    if (commaIdx === -1) {
      throw new Error('Invalid PDF data URL');
    }
    const header = source.slice(0, commaIdx);
    const payload = source.slice(commaIdx + 1);
    if (header.includes(';base64')) {
      const binary = atob(payload.replace(/\s+/g, ''));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    }
    const decoded = decodeURIComponent(payload);
    return new TextEncoder().encode(decoded);
  }
  const res = await fetch(source);
  if (!res.ok) throw new Error(`Failed to fetch PDF (${res.status})`);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

interface PdfPagesRendererProps {
  dataUrl: string;
  fileName?: string;
  scale?: number;
  /** When true, each PDF page starts on a fresh A4 print page and fills the page cleanly. */
  pageBreakPerPage?: boolean;
  /** Optional small caption displayed above each rendered page. */
  pageLabelPrefix?: string;
  isTr?: boolean;
  darkMode?: boolean;
}

export const PdfPagesRenderer: React.FC<PdfPagesRendererProps> = ({
  dataUrl,
  fileName = 'document.pdf',
  scale = 2.2,
  pageBreakPerPage = false,
  pageLabelPrefix,
  isTr = true,
  darkMode = false,
}) => {
  const [pages, setPages] = useState<RenderedPdfPage[]>(() => {
    if (!dataUrl) return [];
    return pageCache.get(makeCacheKey(dataUrl, scale)) || [];
  });
  const [loading, setLoading] = useState<boolean>(() => {
    if (!dataUrl) return false;
    return !pageCache.has(makeCacheKey(dataUrl, scale));
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dataUrl) {
      setPages([]);
      setLoading(false);
      setError(null);
      return;
    }

    const cacheKey = makeCacheKey(dataUrl, scale);
    const cached = pageCache.get(cacheKey);
    if (cached) {
      setPages(cached);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      let pdfDoc: any = null;
      try {
        const bytes = await sourceToUint8Array(dataUrl);
        if (cancelled) return;

        const loadingTask = pdfjsLib.getDocument({
          data: bytes,
          // Keep standard font fallback working even if embedded fonts are minimal
          useSystemFonts: true,
        });
        pdfDoc = await loadingTask.promise;
        if (cancelled) return;

        const total = pdfDoc.numPages;
        const rendered: RenderedPdfPage[] = [];

        for (let pageNum = 1; pageNum <= total; pageNum++) {
          const page = await pdfDoc.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          // Cap maximum canvas width to ~2200px so huge pages stay crisp without blowing memory
          const safeScale =
            baseViewport.width * scale > 2200
              ? Math.max(1, 2200 / Math.max(1, baseViewport.width))
              : scale;
          const viewport = page.getViewport({ scale: safeScale });

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          // Pure white background so transparent PDFs print crisply
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({
            canvasContext: ctx,
            viewport,
            canvas,
          }).promise;

          rendered.push({
            pageNum,
            dataUrl: canvas.toDataURL('image/png'),
            width: canvas.width,
            height: canvas.height,
          });
        }

        if (!cancelled) {
          pageCache.set(cacheKey, rendered);
          setPages(rendered);
          setLoading(false);
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error('PdfPagesRenderer failed:', err);
          setError(
            err?.message ||
              (isTr ? 'PDF sayfası görüntülenemedi.' : 'Could not render PDF page.')
          );
          setLoading(false);
        }
      } finally {
        try {
          if (pdfDoc && typeof pdfDoc.destroy === 'function') {
            await pdfDoc.destroy();
          }
        } catch {}
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dataUrl, scale, isTr]);

  if (loading) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 py-12 rounded-xl border ${
          darkMode
            ? 'bg-slate-900 border-slate-800 text-slate-300'
            : 'bg-slate-50 border-slate-200 text-slate-600'
        }`}
      >
        <Loader2 size={24} className="animate-spin text-teal-500" />
        <span className="text-xs font-bold">
          {isTr ? 'PDF sayfaları yüksek çözünürlükte hazırlanıyor...' : 'Rendering PDF pages at print resolution...'}
        </span>
      </div>
    );
  }

  if (error || pages.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 py-10 px-4 rounded-xl border text-center ${
          darkMode
            ? 'bg-slate-900 border-slate-800 text-slate-300'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        <FileWarning size={26} className="text-amber-500" />
        <div className="text-xs font-bold">
          {isTr
            ? 'PDF dosyası önizleme olarak oluşturulamadı. Aşağıdan indirebilirsiniz.'
            : 'Could not render PDF preview. You can download the original file below.'}
        </div>
        {error && <div className="text-[10px] opacity-70 font-mono">{error}</div>}
        <a
          href={dataUrl}
          download={fileName}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition print:hidden"
        >
          <Download size={13} />
          <span>{isTr ? 'Orijinal PDF İndir' : 'Download Original PDF'}</span>
        </a>
      </div>
    );
  }

  return (
    <div className={pageBreakPerPage ? 'space-y-6 print:space-y-0' : 'space-y-4'}>
      {pages.map(page => (
        <div
          key={`pdf-page-${page.pageNum}`}
          className={
            pageBreakPerPage
              ? 'break-before-page print:break-before-page avoid-break print:break-inside-avoid bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden print:border-none print:rounded-none print:shadow-none print:m-0 print:p-0'
              : `rounded-xl overflow-hidden border shadow-sm ${
                  darkMode ? 'bg-white border-slate-700' : 'bg-white border-slate-200'
                }`
          }
        >
          {pageLabelPrefix && (
            <div
              className={`flex items-center justify-between px-3 py-1.5 text-[10px] font-bold border-b ${
                darkMode
                  ? 'bg-slate-800 text-slate-200 border-slate-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              } print:bg-white print:border-slate-300 print:px-0 print:py-1 print:mb-1`}
            >
              <span className="truncate font-mono uppercase">{pageLabelPrefix}</span>
              <span className="shrink-0 ml-2 font-mono text-slate-500">
                {isTr ? 'Sayfa' : 'Page'} {page.pageNum} / {pages.length}
              </span>
            </div>
          )}
          <div className="w-full bg-white flex items-center justify-center p-1 print:p-0">
            <img
              src={page.dataUrl}
              alt={`${fileName} - ${isTr ? 'Sayfa' : 'Page'} ${page.pageNum}`}
              className="w-full h-auto block object-contain"
              style={
                pageBreakPerPage
                  ? {
                      maxWidth: '100%',
                      maxHeight: pageLabelPrefix ? '268mm' : '278mm',
                    }
                  : undefined
              }
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export default PdfPagesRenderer;
