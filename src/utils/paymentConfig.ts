/**
 * Official Payment Gateway Checkout Links configuration.
 * Client-side apps must NEVER handle raw card charges directly or store bank card credentials;
 * instead, subscriptions route to a licensed PSP checkout page (Moyasar, Tap, Stripe, Lemon Squeezy)
 * connected to the merchant's IBAN / bank account.
 */

export interface PaymentLinksConfig {
  providerName: string;
  proCheckoutUrl: string;
  vipCheckoutUrl: string;
}

const STORAGE_KEY = 'mudeeri_payment_links';

const DEFAULT_CONFIG: PaymentLinksConfig = {
  providerName: '',
  proCheckoutUrl: '',
  vipCheckoutUrl: '',
};

export function getPaymentLinksConfig(): PaymentLinksConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PaymentLinksConfig>;
    return {
      providerName: parsed.providerName?.trim() || '',
      proCheckoutUrl: parsed.proCheckoutUrl?.trim() || '',
      vipCheckoutUrl: parsed.vipCheckoutUrl?.trim() || '',
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function savePaymentLinksConfig(config: PaymentLinksConfig): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function isValidCheckoutUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
