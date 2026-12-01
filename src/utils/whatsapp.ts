export function formatEgyptWhatsAppPhone(rawNumber?: string): string {
  const cleanDigits = String(rawNumber || '').replace(/[^0-9]/g, '');
  if (!cleanDigits) return '';
  if (cleanDigits.startsWith('20')) return cleanDigits;
  return '20' + cleanDigits.replace(/^0+/, '');
}

export function buildWhatsAppUrl(
  rawNumber: string | undefined,
  message: string,
  fallbackUrl?: string
): string {
  const waPhone = formatEgyptWhatsAppPhone(rawNumber || '01000000000');
  if (waPhone) {
    return `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(message)}`;
  }
  if (fallbackUrl) {
    const sep = fallbackUrl.includes('?') ? '&' : '?';
    return `${fallbackUrl}${sep}text=${encodeURIComponent(message)}`;
  }
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}

export interface CheckoutWhatsAppPayload {
  storeName?: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  alternatePhone?: string;
  governorate: string;
  center: string;
  address: string;
  notes?: string;
  items: Array<{
    productName: string;
    subtitle?: string;
    size: string;
    fit?: string;
    colorName?: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  shippingCost: number;
  discount: number;
  couponCode?: string;
  total: number;
}

export function buildCheckoutWhatsAppMessage(payload: CheckoutWhatsAppPayload): string {
  const store = payload.storeName?.trim() || 'Yozora';
  const itemsLines = payload.items
    .map((item, idx) => {
      const details = [
        item.subtitle ? `طبعة: ${item.subtitle}` : '',
        `المقاس: ${item.size}`,
        item.fit ? `القصة: ${item.fit}` : '',
        item.colorName ? `اللون: ${item.colorName}` : '',
        `الكمية: ${item.quantity}`
      ]
        .filter(Boolean)
        .join(' | ');
      return `${idx + 1}. *${item.productName}* (${details}) — ${item.price * item.quantity} ج.م`;
    })
    .join('\n');

  const lines = [
    `🛍️ *طلب جديد - ${store}*`,
    `رقم الطلب: *#${payload.orderNumber}*`,
    '',
    '👤 *بيانات العميل:*',
    `• الاسم: ${payload.customerName}`,
    `• الهاتف: ${payload.phone}`,
    payload.alternatePhone ? `• هاتف بديل: ${payload.alternatePhone}` : '',
    `• العنوان: ${payload.governorate} - ${payload.center} - ${payload.address}`,
    payload.notes ? `• ملاحظات: ${payload.notes}` : '',
    '',
    '📦 *المنتجات:*',
    itemsLines,
    '',
    `• المجموع الفرعي: ${payload.subtotal} ج.م`,
    `• مصاريف الشحن: ${payload.shippingCost === 0 ? 'مجاني' : `${payload.shippingCost} ج.م`}`,
    payload.discount > 0
      ? `• الخصم${payload.couponCode ? ` (${payload.couponCode})` : ''}: -${payload.discount} ج.م`
      : '',
    `💰 *الإجمالي المطلوب: ${payload.total} ج.م*`
  ];

  return lines.filter((line, idx) => line !== '' || lines[idx - 1] !== '').join('\n').trim();
}

