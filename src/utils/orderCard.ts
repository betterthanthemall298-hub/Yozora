import { Order, OrderItem, Product } from '../types';
import { ORDER_STATUS_LABELS } from '../lib/orderExporter';

export interface ResolvedOrderItemDetails {
  productName: string;
  subtitle: string;
  image: string;
  images: string[];
  size: OrderItem['size'];
  fit: string;
  colorName: string;
  colorHex: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderBreakdown {
  totalPieces: number;
  subtotal: number;
  shippingCost: number;
  discount: number;
  couponCode?: string;
  total: number;
  statusLabel: string;
  fullLocation: string;
}

/**
 * Resolves full display info for a requested order item, falling back cleanly
 * to the matching catalog product if image/subtitle/color were omitted.
 */
export function resolveOrderItemDetails(
  item: OrderItem,
  products: Product[]
): ResolvedOrderItemDetails {
  const matchingProduct = products.find((p) => p.id === item.productId);
  const images = Array.from(
    new Set(
      [
        item.image,
        ...(Array.isArray(item.images) ? item.images : []),
        ...(matchingProduct?.images || [])
      ].filter((src): src is string => Boolean(src && String(src).trim()))
    )
  );

  const quantity = Math.max(1, Number(item.quantity) || 1);
  const unitPrice = Math.max(0, Number(item.price) || 0);

  return {
    productName: item.productName || matchingProduct?.name || 'منتج Yozora',
    subtitle: (item.subtitle || matchingProduct?.subtitle || '').trim(),
    image: images[0] || '',
    images,
    size: item.size,
    fit: (item.fit || matchingProduct?.fit || '').trim(),
    colorName: item.colorName || matchingProduct?.colors?.[0]?.name || '',
    colorHex: item.colorHex || matchingProduct?.colors?.[0]?.hex || '#171717',
    quantity,
    unitPrice,
    lineTotal: unitPrice * quantity
  };
}

/**
 * Computes normalized order quantities, pricing breakdown, location label, and Arabic status label.
 */
export function getOrderBreakdown(order: Order): OrderBreakdown {
  const items = Array.isArray(order.items) ? order.items : [];
  const totalPieces = items.reduce((sum, it) => sum + Math.max(1, Number(it?.quantity) || 1), 0);

  const computedItemsSubtotal = items.reduce(
    (sum, it) => sum + Math.max(0, Number(it?.price) || 0) * Math.max(1, Number(it?.quantity) || 1),
    0
  );

  const subtotal =
    typeof order.subtotal === 'number' && order.subtotal > 0
      ? order.subtotal
      : computedItemsSubtotal;

  const shippingCost = Math.max(0, Number(order.shippingCost) || 0);
  const discount = Math.max(0, Number(order.discount) || 0);
  const total =
    typeof order.total === 'number' && order.total >= 0
      ? order.total
      : Math.max(0, subtotal - discount + shippingCost);

  const fullLocation = [order.governorate, order.center].filter(Boolean).join(' — ');

  return {
    totalPieces,
    subtotal,
    shippingCost,
    discount,
    couponCode: order.couponCode,
    total,
    statusLabel: ORDER_STATUS_LABELS[order.status] || order.status,
    fullLocation
  };
}
