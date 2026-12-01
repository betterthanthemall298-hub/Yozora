import { HoodieSize, Product } from '../types';

/**
 * Returns available stock for a specific size of a given color,
 * falling back to the product's general sizesStock if color-specific stock is not defined.
 */
export function getColorSizeStock(product: Product | undefined, colorName?: string, size?: HoodieSize): number {
  if (!product) return 0;
  if (colorName && product.colors && product.colors.length > 0) {
    const matchedColor = product.colors.find((c) => c.name === colorName);
    if (matchedColor?.sizesStock && size && matchedColor.sizesStock[size] !== undefined) {
      return Math.max(0, Number(matchedColor.sizesStock[size]) || 0);
    }
  }
  if (size && product.sizesStock && product.sizesStock[size] !== undefined) {
    return Math.max(0, Number(product.sizesStock[size]) || 0);
  }
  return 0;
}

export function getTotalStock(product: Product | undefined): number {
  if (!product) return 0;
  const hasColorStock = product.colors?.some((c) => c.sizesStock && Object.keys(c.sizesStock).length > 0);
  if (hasColorStock && product.colors) {
    return product.colors.reduce((total, c) => {
      if (!c.sizesStock) return total;
      return total + Object.values(c.sizesStock).reduce((sum, n) => sum + Math.max(0, Number(n) || 0), 0);
    }, 0);
  }
  return Object.values(product?.sizesStock || {}).reduce((sum, n) => sum + Math.max(0, Number(n) || 0), 0);
}

/** المنتج قريباً إذا تم تفعيله يدوياً أو إذا نفد المخزون بالكامل. */
export function isComingSoon(product: Product): boolean {
  return product?.comingSoon === true || getTotalStock(product) <= 0;
}

export const SECTION_PREVIEW_COUNT = 4;

/** إرجاع منتجات القسم المرئية: صف واحد (4 منتجات) عند الطي أو الكل عند التوسيع. */
export function getSectionVisibleProducts(products: Product[], isExpanded: boolean): Product[] {
  if (isExpanded) return products;
  return products.slice(0, SECTION_PREVIEW_COUNT);
}

/** هل يوجد أكثر من 4 منتجات لإظهار زر التوسيع أعلى القسم؟ */
export function canExpandSection(products: Product[]): boolean {
  return products.length > SECTION_PREVIEW_COUNT;
}

export const DEFAULT_FIT_OPTIONS = [
  'أوفر سايز (Oversized)',
  'بوكس فيت (Boxfit)',
  'ريجيولار فيت (Regular)'
] as const;

function getFitCategoryKey(fit: string): string {
  const lower = fit.toLowerCase();
  if (lower.includes('oversiz') || lower.includes('أوفر') || lower.includes('اوفر')) return 'oversized';
  if (lower.includes('box') || lower.includes('بوكس')) return 'boxfit';
  if (lower.includes('regular') || lower.includes('ريجيولار') || lower.includes('عادي') || lower.includes('كلاسيك')) return 'regular';
  return lower.trim();
}

/**
 * إرجاع قائمة القصات المتاحة للمنتج لاختيار العميل.
 * يحترم القصات المخصصة إن وجدت في المنتج، مع الحفاظ على القصة الافتراضية وإضافة الخيارات القياسية دون تكرار.
 */
export function getProductFitOptions(product?: { fit?: string; availableFits?: string[] } | null): string[] {
  const customFits = Array.isArray(product?.availableFits)
    ? product!.availableFits.map((f) => String(f || '').trim()).filter(Boolean)
    : [];

  if (customFits.length > 0) {
    return Array.from(new Set(customFits));
  }

  const primaryFit = String(product?.fit || '').trim();
  const result: string[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (label: string) => {
    const clean = label.trim();
    if (!clean) return;
    const key = getFitCategoryKey(clean);
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    result.push(clean);
  };

  if (primaryFit) pushUnique(primaryFit);
  for (const fallback of DEFAULT_FIT_OPTIONS) {
    pushUnique(fallback);
  }

  return result;
}

export function getDefaultFit(product?: { fit?: string; availableFits?: string[] } | null): string {
  return getProductFitOptions(product)[0] || DEFAULT_FIT_OPTIONS[0];
}

/** صيغة مختصرة لعرض القصة داخل الأزرار الضيقة على كروت الموبايل */
export function formatCompactFitLabel(fit: string): string {
  const clean = String(fit || '').trim();
  if (!clean) return 'أوفر سايز';
  const key = getFitCategoryKey(clean);
  if (key === 'oversized') return 'أوفر سايز';
  if (key === 'boxfit') return 'بوكس فيت';
  if (key === 'regular') return 'ريجيولار';
  return clean.replace(/\s*\([^)]*\)\s*/g, '').trim() || clean;
}

