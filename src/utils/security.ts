/**
 * Security utilities for Mudeeri Executive Application
 * Provides input sanitization, safe JSON parsing, cryptographic hashing, and URL validation.
 */

/**
 * Strips dangerous HTML tags and script elements from user-supplied strings.
 */
export function sanitizeInput(input: string): string {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/onerror\s*=/gi, '')
    .replace(/onload\s*=/gi, '')
    .trim();
}

/**
 * Safely parses a JSON string with fallback, preventing denial-of-service / crash loops
 * caused by corrupted, injected, or tampered localStorage data.
 */
export function safeJsonParse<T>(jsonString: string | null, fallback: T): T {
  if (!jsonString) return fallback;
  try {
    const parsed = JSON.parse(jsonString);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch (e) {
    console.warn('[Security] Detected invalid or corrupted JSON payload in storage:', e);
    return fallback;
  }
}

/**
 * Generates SHA-256 hex digest for sensitive code comparison without exposing
 * plain text credentials or passcodes in client bundles.
 */
export async function hashStringSHA256(text: string): Promise<string> {
  if (typeof window === 'undefined' || !window.crypto || !window.crypto.subtle) {
    return '';
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

const FOUNDER_CODE_HASHES = new Set([
  'ba361080fcb25f701f0406a4be6c2ac75d361b1d806adc112891c3c6b521090b',
  'dda40fc72eb20d499b38237d09f8082082cf144df3816f513751b903c9dfb52f',
]);

/** Verifies whether the entered code matches the Founder's cryptographic SHA-256 digest. */
export async function isFounderCodeMatch(rawCode: string): Promise<boolean> {
  const clean = rawCode.trim().toLowerCase();
  if (!clean) return false;
  const hashed = await hashStringSHA256(clean);
  return FOUNDER_CODE_HASHES.has(hashed);
}

/**
 * Validates that an external URL is safe to open and uses approved protocols.
 */
export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url, window.location.origin);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}
