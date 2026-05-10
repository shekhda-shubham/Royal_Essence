/**
 * Image utility functions
 */
export const FALLBACK_IMG = '/assets/images/perfume-8032808_1280.jpg';

export function normalizeImage(src: string | undefined): string | undefined {
  if (!src) return undefined;
  const s = String(src).trim();
  if (/^(https?:)?\/\//i.test(s) || s.startsWith('data:')) {
    return s;
  }
  return '/' + s.replace(/^\/+/, '');
}

