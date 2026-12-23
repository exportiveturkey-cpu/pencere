/**
 * Self-contained A4 printing & export utilities (iframe-safe, zero window.open).
 */

const BASE_PRINT_CSS = `
  @page {
    size: A4 portrait;
    margin: 8mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff !important;
    color: #0f172a !important;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 11px;
    line-height: 1.35;
  }
  .standalone-toolbar {
    position: sticky;
    top: 0;
    z-index: 999;
    background: #0f172a;
    color: #f8fafc;
    padding: 10px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
  }
  .standalone-toolbar button {
    background: #d97706;
    color: #ffffff;
    border: none;
    border-radius: 8px;
    padding: 8px 16px;
    font-weight: 700;
    font-size: 12px;
    cursor: pointer;
  }
  .standalone-toolbar button:hover {
    background: #b45309;
  }
  .print-sheet-wrapper {
    max-width: 210mm;
    margin: 0 auto;
    padding: 10px;
  }
  .print-sheet-wrapper > article,
  .print-sheet-wrapper > section {
    background: #ffffff !important;
    color: #0f172a !important;
    border: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    padding: 4mm 2mm !important;
    margin: 0 0 12px 0 !important;
  }
  table {
    border-collapse: collapse;
    width: 100%;
  }
  .break-after-page {
    page-break-after: always;
    break-after: page;
  }
  .break-before-page {
    page-break-before: always;
    break-before: page;
  }
  .break-inside-avoid {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  svg {
    max-width: 100%;
  }
  img {
    max-width: 100%;
    object-fit: contain;
  }
  /* Offline minimal layout fallback if Tailwind CDN isn't reachable */
  .grid { display: grid; gap: 10px; }
  .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .grid-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .grid-cols-12 { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; }
  .col-span-1 { grid-column: span 1 / span 1; }
  .col-span-2 { grid-column: span 2 / span 2; }
  .col-span-3 { grid-column: span 3 / span 3; }
  .shrink-0 { flex-shrink: 0; }
  .relative { position: relative; }
  @media (min-width: 768px) {
    .md\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .md\\:grid-cols-12 { grid-template-columns: repeat(12, minmax(0, 1fr)); }
    .md\\:col-span-8 { grid-column: span 8 / span 8; }
    .md\\:col-span-4 { grid-column: span 4 / span 4; }
  }
  .flex { display: flex; }
  .flex-col { flex-direction: column; }
  .flex-wrap { flex-wrap: wrap; }
  .items-center { align-items: center; }
  .items-start { align-items: flex-start; }
  .justify-between { justify-content: space-between; }
  .justify-center { justify-content: center; }
  .border { border: 1px solid #cbd5e1; }
  .border-2 { border: 2px solid #0f172a; }
  .border-slate-800 { border-color: #1e293b; }
  .border-slate-900 { border-color: #0f172a; }
  .border-b-2 { border-bottom: 2px solid #0f172a; }
  .border-t-2 { border-top: 2px solid #0f172a; }
  .bg-slate-200 { background: #e2e8f0; }
  .bg-slate-50 { background: #f8fafc; }
  .text-right { text-align: right; }
  .text-center { text-align: center; }
  .font-bold { font-weight: 700; }
  .font-black { font-weight: 900; }
  .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .rounded-full { border-radius: 9999px; }
  .rounded { border-radius: 4px; }
  @media print {
    .standalone-toolbar, .print\\:hidden {
      display: none !important;
    }
    .print-sheet-wrapper {
      max-width: none !important;
      width: 100% !important;
      padding: 0 !important;
      margin: 0 !important;
    }
    .print-sheet-wrapper > article,
    .print-sheet-wrapper > section {
      padding: 0 !important;
      margin: 0 !important;
    }
    .print-sheet-wrapper > article:last-of-type {
      page-break-after: auto;
      break-after: auto;
    }
    .grid-cols-1.md\\:grid-cols-12 {
      grid-template-columns: repeat(12, minmax(0, 1fr)) !important;
    }
    .md\\:col-span-8 { grid-column: span 8 / span 8 !important; }
    .md\\:col-span-4 { grid-column: span 4 / span 4 !important; }
    .grid-cols-1.md\\:grid-cols-2 {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    }
    .grid-cols-2.sm\\:grid-cols-4 {
      grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
    }
    .border-slate-300 { border-color: #cbd5e1 !important; }
    tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
  }
`;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Convert an existing <img> URL (same-origin) into a base64 data URI for offline HTML export.
 */
async function imageUrlToDataUrl(url: string): Promise<string | null> {
  if (!url || url.startsWith('data:')) return url;
  try {
    const absUrl = new URL(url, window.location.origin).href;
    const res = await fetch(absUrl);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function buildStandaloneHtmlDocument(
  bodyHtml: string,
  title: string,
  includeToolbar: boolean,
  printButtonLabel: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
): string {
  const isLandscape = orientation === 'landscape';
  const orientationCss = isLandscape
    ? `@page { size: A4 landscape; margin: 6mm; }
       .print-sheet-wrapper { max-width: 297mm !important; padding: 6px !important; }
       .print-sheet-wrapper > article { max-width: 285mm !important; width: 100% !important; }`
    : '';
  const toolbar = includeToolbar
    ? `<div class="standalone-toolbar">
        <div>
          <strong>${escapeHtml(title)}</strong>
          <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${isLandscape ? 'A4 Yatay (Landscape)' : 'A4 Dikey'} yazdırmaya hazır — Tarayıcıda PDF olarak kaydedebilir veya yazıcıya gönderebilirsiniz.</div>
        </div>
        <button type="button" onclick="window.print()">${escapeHtml(printButtonLabel)}</button>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>${BASE_PRINT_CSS}${orientationCss}</style>
</head>
<body>
  ${toolbar}
  <div class="print-sheet-wrapper">${bodyHtml}</div>
</body>
</html>`;
}

/**
 * Prints the given DOM element via a clean hidden iframe (isolated from dark-mode app shell).
 */
export function printElementViaIframe(
  containerEl: HTMLElement,
  title: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
): void {
  const clone = containerEl.cloneNode(true) as HTMLElement;

  // Resolve relative image URLs to absolute origin URLs so iframe finds them reliably
  clone.querySelectorAll('img').forEach(img => {
    const rawSrc = img.getAttribute('src');
    if (rawSrc && !rawSrc.startsWith('data:') && !rawSrc.startsWith('http')) {
      try {
        img.setAttribute('src', new URL(rawSrc, window.location.origin).href);
      } catch {}
    }
  });

  // Remove any hidden controls inside the print block
  clone.querySelectorAll('.print\\:hidden').forEach(el => el.remove());

  const html = buildStandaloneHtmlDocument(clone.innerHTML, title, false, 'Yazdır', orientation);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    }
    setTimeout(() => {
      try {
        document.body.removeChild(iframe);
      } catch {}
    }, 2000);
  };

  iframe.onload = () => {
    setTimeout(triggerPrint, 600);
  };
  // Safety fallback in case onload already fired or Tailwind CDN is slow
  setTimeout(triggerPrint, 1800);
}

/**
 * Downloads a standalone, offline-ready A4 HTML document with all images embedded as base64.
 */
export async function downloadElementAsHtml(
  containerEl: HTMLElement,
  filename: string,
  title: string,
  printButtonLabel = 'Yazdır / PDF Kaydet',
  orientation: 'portrait' | 'landscape' = 'portrait'
): Promise<void> {
  const clone = containerEl.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.print\\:hidden').forEach(el => el.remove());

  // Inline same-origin images so the downloaded file works completely offline
  const imgs = Array.from(clone.querySelectorAll('img'));
  const cache = new Map<string, string>();
  await Promise.all(
    imgs.map(async img => {
      const src = img.getAttribute('src');
      if (!src || src.startsWith('data:')) return;
      if (cache.has(src)) {
        img.setAttribute('src', cache.get(src)!);
        return;
      }
      const dataUrl = await imageUrlToDataUrl(src);
      if (dataUrl) {
        cache.set(src, dataUrl);
        img.setAttribute('src', dataUrl);
      }
    })
  );

  const html = buildStandaloneHtmlDocument(clone.innerHTML, title, true, printButtonLabel, orientation);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.html') ? filename : `${filename}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads a UTF-8 BOM semicolon-delimited CSV file tailored for Turkish Excel.
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    if (/[;"\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(esc).join(';'), ...rows.map(r => r.map(esc).join(';'))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
