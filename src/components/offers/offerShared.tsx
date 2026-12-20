'use client';

/**
 * Offer helpers shared by the tyre and the wheel product pages, so both show
 * shops, payment methods and logos exactly the same way.
 */
import React from 'react';
import Image from 'next/image';

const PAYMENT_NAMES: Record<string, string> = {
  sofort: 'Sofortüberweisung',
  amazonpay: 'Amazon Pay',
  paypal: 'PayPal',
  banktransfer: 'Banküberweisung',
  americanexpress: 'American Express (AMEX)',
  amex: 'American Express (AMEX)',
  sepa: 'SEPA',
  applepay: 'Apple Pay',
  payu: 'PayU',
};

/** "…/american_express.png" → "American Express (AMEX)" */
export function paymentDisplayName(icon: string, idx: number): string {
  const m = icon.match(/\/([^/]+)\.(png|svg|jpg|jpeg|webp)$/i);
  if (!m) return `Zahlungsmethode ${idx + 1}`;
  const normalized = m[1].replace(/[-_]/g, '').toLowerCase();
  return PAYMENT_NAMES[normalized] || m[1].replace(/[-_]/g, ' ');
}

const PAYMENT_FALLBACKS: Record<string, string[]> = {
  'reifen de': [
    '/images/icons/payments/Visa.png',
    '/images/icons/payments/Mastercard.png',
    '/images/icons/payments/paypal.svg',
    '/images/icons/payments/Klarna.svg',
    '/images/icons/payments/sepa.png',
    '/images/icons/payments/amazon-pay.svg',
  ],
  'reifen.com': [
    '/images/icons/payments/paypal.svg',
    '/images/icons/payments/amazon-pay.svg',
    '/images/icons/payments/Klarna.svg',
  ],
  'reifen24 de': [
    '/images/icons/payments/Visa.png',
    '/images/icons/payments/Mastercard.png',
    '/images/icons/payments/paypal.svg',
    '/images/icons/payments/Vorkasse.png',
    '/images/icons/payments/sepa.png',
    '/images/icons/payments/Rechnung.png',
    '/images/icons/payments/apple-pay.png',
  ],
  'reifendirekt.de': [
    '/images/icons/payments/Visa.png',
    '/images/icons/payments/Mastercard.png',
    '/images/icons/payments/paypal.svg',
    '/images/icons/payments/bank-transfer.png',
    '/images/icons/payments/American_Express.png',
    '/images/icons/payments/amazon-pay.svg',
    '/images/icons/payments/sepa.png',
  ],
  'giga tyres eu': [
    '/images/icons/payments/Visa.png',
    '/images/icons/payments/Mastercard.png',
    '/images/icons/payments/American_Express.png',
    '/images/icons/payments/amazon-pay.svg',
    '/images/icons/payments/paypal.svg',
  ],
};

export function resolveOfferPaymentIcons(vendor?: string, paymentIcons?: string[] | null) {
  if (Array.isArray(paymentIcons) && paymentIcons.length > 0) {
    return paymentIcons.filter(Boolean);
  }

  const key = String(vendor || '').trim().toLowerCase();
  return PAYMENT_FALLBACKS[key] || [];
}

export function OfferVendorLogo({
  vendor,
  vendorLogo,
  className,
}: {
  vendor?: string;
  vendorLogo?: string;
  className?: string;
}) {
  const [imageFailed, setImageFailed] = React.useState(false);
  const safeLogo = String(vendorLogo || '').trim();

  if (!safeLogo || safeLogo === '0' || imageFailed) {
    return (
      <span
        className={
          className ||
          'inline-flex h-[37px] min-w-[120px] items-center justify-center rounded-lg border border-[#E4E5EA] bg-white px-3 text-[14px] font-medium text-[#16171A]'
        }
      >
        {vendor || 'Anbieter'}
      </span>
    );
  }

  return (
    <Image
      src={safeLogo}
      alt={vendor || 'Vendor logo'}
      width={140}
      height={37}
      loading="lazy"
      className={className || 'h-[37px] w-auto max-w-[140px] object-contain'}
      onError={() => setImageFailed(true)}
    />
  );
}

