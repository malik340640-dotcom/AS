import type { CartItem } from '../types';

export function formatPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs. ${safe.toLocaleString('en-PK')}`;
}

export function validatePakistanPhone(raw: string): { valid: boolean; normalized: string; error?: string } {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (!cleaned) {
    return { valid: false, normalized: '', error: 'Phone number is required.' };
  }
  const pakRegex = /^(?:\+?92|0)?3\d{9}$/;
  const landlineRegex = /^(?:\+?92|0)?\d{9,11}$/;
  if (!pakRegex.test(cleaned) && !landlineRegex.test(cleaned)) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'Enter a valid Pakistan phone number (e.g. 0300-1234567).',
    };
  }
  return { valid: true, normalized: raw.trim() };
}

export interface WhatsAppOrderPayload {
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  items: CartItem[];
  totalAmount: number;
  orderId?: string;
}

export function buildWhatsAppOrderMessage(payload: WhatsAppOrderPayload): string {
  const lines: string[] = [
    '*A&S FOODS — NEW ORDER*',
    'Saddar Cantt, Lahore',
    '────────────────────',
  ];

  if (payload.orderId) {
    lines.push(`*Reference ID:* ${payload.orderId}`);
  }

  lines.push(
    `*Customer:* ${payload.customerName.trim()}`,
    `*Phone:* ${payload.phone.trim()}`,
    `*Delivery Address:* ${payload.address.trim()}`,
    '',
    '*Ordered Items:*',
  );

  payload.items.forEach((item, index) => {
    const lineTotal = item.unitPrice * item.quantity;
    lines.push(
      `${index + 1}. ${item.productName} (${item.packSize}) × ${item.quantity} — ${formatPKR(item.unitPrice)} each = ${formatPKR(lineTotal)}`,
    );
  });

  lines.push(
    '',
    `*Total Amount:* ${formatPKR(payload.totalAmount)}`,
  );

  if (payload.notes.trim()) {
    lines.push(`*Special Instructions:* ${payload.notes.trim()}`);
  }

  lines.push('', 'Please confirm availability and delivery time. Thank you!');

  return lines.join('\n');
}

export function buildWhatsAppUrl(internationalNumber: string, message: string): string {
  return `https://wa.me/${internationalNumber}?text=${encodeURIComponent(message)}`;
}

export function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'category';
}

export function generateUniqueOrderId(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `AS-${datePart}-${randomPart}`;
}
