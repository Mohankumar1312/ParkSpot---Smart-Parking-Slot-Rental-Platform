/**
 * Lightweight client-side helpers.
 * React already escapes JSX text nodes — these helpers are for
 * edge-cases like dangerouslySetInnerHTML or dynamic href values.
 */

/** Strip all HTML tags from a string — use for error messages from API */
export const stripHtml = (str = '') =>
  String(str).replace(/<[^>]*>/g, '').trim();

/** Validate that a URL only uses safe protocols */
export const isSafeUrl = (url = '') => {
  try {
    const { protocol } = new URL(url);
    return ['https:', 'http:'].includes(protocol);
  } catch {
    return false;
  }
};

/** Clamp a string to max length to avoid runaway rendering */
export const truncate = (str = '', max = 500) =>
  String(str).slice(0, max);
