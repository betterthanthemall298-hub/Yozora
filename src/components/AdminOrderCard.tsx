import React, { useState } from 'react';
import {
  Clock,
  Trash2,
  Package,
  Image as ImageIcon,
  User,
  Phone,
  MapPin,
  FileText,
  Receipt,
  MessageCircle,
  Tag
} from 'lucide-react';
import { Order, OrderStatus, Product } from '../types';
import { formatOrderDateTime } from '../utils/date';
import { getOrderBreakdown, resolveOrderItemDetails } from '../utils/orderCard';
import { buildWhatsAppUrl } from '../utils/whatsapp';

interface AdminOrderCardProps {
  order: Order;
  products: Product[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string, orderNumber: string) => void;
}

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  processing: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  shipped: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  delivered: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  cancelled: 'bg-rose-500/15 text-rose-400 border-rose-500/30'
};

const OrderItemInlineRow: React.FC<{
  item: Order['items'][number];
  products: Product[];
}> = ({ item, products }) => {
  const details = resolveOrderItemDetails(item, products);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const displayedImg = details.images[activeImgIdx] || details.image;

  return (
    <div className="bg-stone-950/90 border border-stone-800 rounded-2xl p-3 sm:p-3.5 flex gap-3 sm:gap-4 items-start">
      {/* Large Clear Product Image right inside the card */}
      <div className="shrink-0 space-y-1.5">
        <div className="w-24 h-24 sm:w-28 sm:h-28 aspect-square rounded-xl overflow-hidden border border-stone-700/80 bg-stone-900 shadow-md">
          {displayedImg ? (
            <img
              src={displayedImg}
              alt={details.productName}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-stone-600 gap-1">
              <ImageIcon className="w-6 h-6" />
              <span className="text-[10px]">بدون صورة</span>
            </div>
          )}
        </div>

        {/* Inline thumbnail switcher if product has more than 1 image (never leaves card) */}
        {details.images.length > 1 && (
          <div className="flex items-center justify-center gap-1">
            {details.images.slice(0, 4).map((imgUrl, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveImgIdx(i)}
                aria-label={`عرض صورة ${i + 1} لـ ${details.productName}`}
                className={`w-5 h-5 rounded-md overflow-hidden border transition-all ${
                  activeImgIdx === i
                    ? 'border-amber-400 scale-105'
                    : 'border-stone-700 opacity-60 hover:opacity-100'
                }`}
              >
                <img
                  src={imgUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Full Piece Details */}
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <h4 className="text-sm sm:text-base font-black text-stone-100 leading-snug">
            {details.productName}
          </h4>
          {details.subtitle && (
            <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-bold">
              الطبعة: {details.subtitle}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="px-2.5 py-1 rounded-xl bg-stone-900 border border-stone-800 inline-flex items-center gap-1.5">
            <span className="text-stone-400 text-[11px]">المقاس:</span>
            <strong className="text-amber-400 font-mono font-black">{details.size}</strong>
          </span>

          {details.fit && (
            <span className="px-2.5 py-1 rounded-xl bg-stone-900 border border-stone-800 inline-flex items-center gap-1.5">
              <span className="text-stone-400 text-[11px]">القصة:</span>
              <strong className="text-stone-100">{details.fit}</strong>
            </span>
          )}

          <span className="px-2.5 py-1 rounded-xl bg-stone-900 border border-stone-800 inline-flex items-center gap-1.5">
            <span className="text-stone-400 text-[11px]">الكمية:</span>
            <strong className="text-amber-300 font-mono font-black">
              {details.quantity} {details.quantity > 1 ? 'قطع' : 'قطعة'}
            </strong>
          </span>

          {details.colorName && (
            <span className="px-2.5 py-1 rounded-xl bg-stone-900 border border-stone-800 inline-flex items-center gap-1.5">
              <span className="text-stone-400 text-[11px]">اللون:</span>
              <span
                className="w-3 h-3 rounded-full border border-stone-600 shrink-0"
                style={{ backgroundColor: details.colorHex }}
              />
              <strong className="text-stone-100">{details.colorName}</strong>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-stone-800/80 text-xs">
          <span className="text-stone-400 font-mono">
            سعر القطعة: <strong className="text-stone-200">{details.unitPrice} ج.م</strong>
          </span>
          <span className="font-mono font-black text-amber-400 text-sm">
            {details.lineTotal} ج.م
          </span>
        </div>
      </div>
    </div>
  );
};

export const AdminOrderCard: React.FC<AdminOrderCardProps> = ({
  order,
  products,
  onUpdateStatus,
  onDeleteOrder
}) => {
  const dt = formatOrderDateTime(order.createdAt, order.createdAtMs);
  const breakdown = getOrderBreakdown(order);
  const customerWaUrl = order.phone
    ? buildWhatsAppUrl(
        order.phone,
        `مرحباً ${order.customerName}، بخصوص طلبك رقم #${order.orderNumber} من متجر Yozora.`
      )
    : '';

  return (
    <article
      id={`admin-order-card-${order.id}`}
      className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden shadow-lg"
    >
      {/* Top Card Header: Order Number, Status Pill, Date/Time, Status Selector & Delete */}
      <div className="p-3.5 sm:p-4 bg-stone-950/75 border-b border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-black text-amber-400 bg-amber-500/15 px-3 py-1 rounded-xl border border-amber-500/30 text-sm">
              #{order.orderNumber}
            </span>
            <span
              className={`px-2.5 py-1 rounded-xl border text-xs font-bold ${
                STATUS_BADGE_CLASSES[order.status] || STATUS_BADGE_CLASSES.pending
              }`}
            >
              {breakdown.statusLabel}
            </span>
            <span className="text-xs font-semibold text-stone-200 bg-stone-900 px-2.5 py-1 rounded-xl border border-stone-800">
              {dt.relative}
            </span>
          </div>

          {dt.full && (
            <div className="flex items-center gap-1.5 text-xs text-stone-400">
              <Clock className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
              <span>{dt.full}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <select
            id={`order-status-select-${order.id}`}
            aria-label={`تغيير حالة الطلب رقم ${order.orderNumber}`}
            value={order.status}
            onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderStatus)}
            className="bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs font-bold text-stone-100 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="pending">قيد المراجعة</option>
            <option value="processing">جاري التجهيز</option>
            <option value="shipped">تم الشحن</option>
            <option value="delivered">تم التوصيل</option>
            <option value="cancelled">ملغي</option>
          </select>

          <button
            id={`admin-delete-order-btn-${order.id}`}
            type="button"
            onClick={() => onDeleteOrder(order.id, order.orderNumber)}
            className="p-2 rounded-xl bg-rose-950/40 hover:bg-rose-950/80 text-rose-400 border border-rose-900/50 transition-colors cursor-pointer"
            title="حذف سجل الطلب"
            aria-label={`حذف الطلب رقم ${order.orderNumber}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3.5 sm:p-5 space-y-4">
        {/* Requested Items with Large Photos */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h5 className="text-xs sm:text-sm font-bold text-stone-200 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-amber-400" />
              <span>القطع المطلوبة ({breakdown.totalPieces} قطع):</span>
            </h5>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {(order.items || []).map((item, idx) => (
              <OrderItemInlineRow
                key={`${order.id}-item-${item.productId}-${item.size}-${idx}`}
                item={item}
                products={products}
              />
            ))}
          </div>
        </div>

        {/* Customer Details & Complete Order Financial Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Customer Details Box */}
          <div className="bg-stone-950/65 border border-stone-800/90 rounded-2xl p-3.5 sm:p-4 space-y-2.5 text-xs sm:text-sm">
            <h5 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 border-b border-stone-800 pb-2">
              <User className="w-4 h-4" />
              <span>بيانات العميل والعنوان</span>
            </h5>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-400 text-xs">الاسم:</span>
                <span className="font-bold text-stone-100">{order.customerName}</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-stone-400 text-xs flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-amber-500" />
                  <span>الهاتف:</span>
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${order.phone}`}
                    dir="ltr"
                    className="font-mono font-bold text-amber-400 hover:underline"
                  >
                    {order.phone}
                  </a>
                  {customerWaUrl && (
                    <a
                      href={customerWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/30 text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>واتساب</span>
                    </a>
                  )}
                </div>
              </div>

              {order.alternatePhone && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-stone-400 text-xs">هاتف بديل:</span>
                  <a
                    href={`tel:${order.alternatePhone}`}
                    dir="ltr"
                    className="font-mono font-semibold text-stone-200 hover:underline"
                  >
                    {order.alternatePhone}
                  </a>
                </div>
              )}

              <div className="pt-1 border-t border-stone-800/70 space-y-1">
                <div className="flex items-start gap-1.5 text-xs">
                  <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="text-stone-200 font-semibold">
                      {breakdown.fullLocation || order.governorate}
                    </div>
                    <div className="text-stone-300 leading-relaxed">{order.address}</div>
                  </div>
                </div>
              </div>

              {order.notes && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs flex items-start gap-1.5">
                  <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">ملاحظة العميل: </span>
                    <span>{order.notes}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Financial Summary Box */}
          <div className="bg-stone-950/65 border border-stone-800/90 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between space-y-3 text-xs sm:text-sm">
            <div className="space-y-2.5">
              <h5 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 border-b border-stone-800 pb-2">
                <Receipt className="w-4 h-4" />
                <span>تفاصيل وحساب الطلب</span>
              </h5>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">إجمالي القطع:</span>
                  <span className="font-mono font-bold text-stone-200">
                    {breakdown.totalPieces} {breakdown.totalPieces > 1 ? 'قطع' : 'قطعة'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-stone-400">سعر المنتجات:</span>
                  <span className="font-mono font-bold text-stone-200">{breakdown.subtotal} ج.م</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-stone-400">مصاريف الشحن:</span>
                  <span className="font-mono font-bold text-stone-200">
                    {breakdown.shippingCost === 0 ? 'مجاني (0 ج.م)' : `${breakdown.shippingCost} ج.م`}
                  </span>
                </div>

                {(breakdown.discount > 0 || breakdown.couponCode) && (
                  <div className="flex items-center justify-between text-emerald-400 font-bold">
                    <span className="flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5" />
                      <span>الخصم {breakdown.couponCode ? `(${breakdown.couponCode})` : ''}:</span>
                    </span>
                    <span className="font-mono">-{breakdown.discount} ج.م</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2.5 border-t border-stone-800 flex items-center justify-between">
              <span className="text-sm font-bold text-stone-100">الإجمالي المطلوب:</span>
              <span className="text-lg sm:text-xl font-mono font-black text-amber-400">
                {breakdown.total} ج.م
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
