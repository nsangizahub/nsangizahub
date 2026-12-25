import type { jsPDF } from 'jspdf';

const NH_LOGO_PATH = '/nh-logo.jpg';
const CANVAS_SIZE = 256;
const CORNER_RADIUS = 44;

let cachedLogoDataUrl: string | null = null;
let pendingLogoLoad: Promise<string | null> | null = null;

/**
 * Loads the real Nsangiza Hub NH brand mark from /nh-logo.jpg and renders it
 * onto a 256x256 transparent-corner rounded-square PNG with a subtle green rim
 * so it sits cleanly on dark pine PDF header banners without JPEG corner edges.
 */
export function loadPdfBrandLogo(): Promise<string | null> {
  if (cachedLogoDataUrl) return Promise.resolve(cachedLogoDataUrl);
  if (pendingLogoLoad) return pendingLogoLoad;

  if (typeof window === 'undefined' || typeof Image === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  pendingLogoLoad = new Promise<string | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = CANVAS_SIZE;
        canvas.height = CANVAS_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        const r = CORNER_RADIUS;
        ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        // Clip rounded square
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.lineTo(CANVAS_SIZE - r, 0);
        ctx.quadraticCurveTo(CANVAS_SIZE, 0, CANVAS_SIZE, r);
        ctx.lineTo(CANVAS_SIZE, CANVAS_SIZE - r);
        ctx.quadraticCurveTo(CANVAS_SIZE, CANVAS_SIZE, CANVAS_SIZE - r, CANVAS_SIZE);
        ctx.lineTo(r, CANVAS_SIZE);
        ctx.quadraticCurveTo(0, CANVAS_SIZE, 0, CANVAS_SIZE - r);
        ctx.lineTo(0, r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.closePath();
        ctx.clip();

        // Fill dark pine background so no transparent edge bleeds through
        ctx.fillStyle = '#133614';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        // Slight zoom to match NsangizaLogo.tsx and eliminate outer white JPEG corner pixels
        const scale = 1.14;
        const drawSize = CANVAS_SIZE * scale;
        const offset = (CANVAS_SIZE - drawSize) / 2;
        ctx.drawImage(img, offset, offset, drawSize, drawSize);
        ctx.restore();

        // Crisp subtle brand-green border ring so emblem separates cleanly from dark header
        ctx.beginPath();
        const inset = 3;
        const br = r - inset;
        ctx.moveTo(inset + br, inset);
        ctx.lineTo(CANVAS_SIZE - inset - br, inset);
        ctx.quadraticCurveTo(CANVAS_SIZE - inset, inset, CANVAS_SIZE - inset, inset + br);
        ctx.lineTo(CANVAS_SIZE - inset, CANVAS_SIZE - inset - br);
        ctx.quadraticCurveTo(CANVAS_SIZE - inset, CANVAS_SIZE - inset, CANVAS_SIZE - inset - br, CANVAS_SIZE - inset);
        ctx.lineTo(inset + br, CANVAS_SIZE - inset);
        ctx.quadraticCurveTo(inset, CANVAS_SIZE - inset, inset, CANVAS_SIZE - inset - br);
        ctx.lineTo(inset, inset + br);
        ctx.quadraticCurveTo(inset, inset, inset + br, inset);
        ctx.closePath();
        ctx.strokeStyle = 'rgba(93, 177, 77, 0.72)';
        ctx.lineWidth = 6;
        ctx.stroke();

        cachedLogoDataUrl = canvas.toDataURL('image/png');
        resolve(cachedLogoDataUrl);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      pendingLogoLoad = null;
      resolve(null);
    };

    // Use absolute origin URL when available so canvas export works reliably across routes
    const baseOrigin = window.location.origin;
    img.src = `${baseOrigin}${NH_LOGO_PATH}`;
  });

  return pendingLogoLoad;
}

/**
 * Draws the real Nsangiza Hub logo onto the PDF document at (x, y) with given size.
 * Falls back to a clean NH monogram emblem only if the logo asset cannot be loaded.
 */
export function drawPdfBrandLogo(
  doc: jsPDF,
  x: number,
  y: number,
  size: number,
  logoDataUrl: string | null
): void {
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', x, y, size, size, 'nh-brand-logo', 'FAST');
      return;
    } catch {
      // fall through to monogram fallback
    }
  }

  // Fallback monogram if asset unavailable
  doc.setFillColor(93, 177, 77);
  doc.roundedRect(x, y, size, size, size * 0.18, size * 0.18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(size * 0.4);
  doc.text('NH', x + size / 2, y + size * 0.63, { align: 'center' });
}

// Warm up logo cache eagerly in browser sessions for instant PDF exports
if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
  void loadPdfBrandLogo();
}
