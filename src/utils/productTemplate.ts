import { HoodieCategory, HoodieSize, Product, ProductColor, ProductTemplate } from '../types';

const SIZES: HoodieSize[] = ['M', 'L', 'XL', '2XL'];

export function cloneProductColors(colors: ProductColor[] | undefined): ProductColor[] {
  if (!Array.isArray(colors)) return [];
  return colors.map((c) => ({
    name: String(c?.name || '').trim() || 'أساسي',
    hex: String(c?.hex || '#171717'),
    sizesStock: {
      M: Math.max(0, Number(c?.sizesStock?.M) || 0),
      L: Math.max(0, Number(c?.sizesStock?.L) || 0),
      XL: Math.max(0, Number(c?.sizesStock?.XL) || 0),
      '2XL': Math.max(0, Number(c?.sizesStock?.['2XL']) || 0)
    }
  }));
}

export function computeStockFromColors(
  colors: ProductColor[] | undefined,
  fallbackStock?: Partial<Record<HoodieSize, number>>
): Record<HoodieSize, number> {
  if (Array.isArray(colors) && colors.length > 0 && colors.some((c) => c?.sizesStock)) {
    return {
      M: colors.reduce((sum, c) => sum + Math.max(0, Number(c?.sizesStock?.M) || 0), 0),
      L: colors.reduce((sum, c) => sum + Math.max(0, Number(c?.sizesStock?.L) || 0), 0),
      XL: colors.reduce((sum, c) => sum + Math.max(0, Number(c?.sizesStock?.XL) || 0), 0),
      '2XL': colors.reduce((sum, c) => sum + Math.max(0, Number(c?.sizesStock?.['2XL']) || 0), 0)
    };
  }
  return {
    M: Math.max(0, Number(fallbackStock?.M) || 0),
    L: Math.max(0, Number(fallbackStock?.L) || 0),
    XL: Math.max(0, Number(fallbackStock?.XL) || 0),
    '2XL': Math.max(0, Number(fallbackStock?.['2XL']) || 0)
  };
}

export interface ProductTemplateInput {
  templateName: string;
  name: string;
  subtitle?: string;
  category?: HoodieCategory;
  sectionId?: string;
  price: number;
  originalPrice?: number;
  description: string;
  fabric?: string;
  fit?: string;
  availableFits?: string[];
  weightRange?: string;
  careInstructions?: string;
  badge?: string;
  comingSoon?: boolean;
  isFeatured?: boolean;
  colors: ProductColor[];
  sizesStock?: Partial<Record<HoodieSize, number>>;
}

function normalizeFitsArray(fits: string[] | undefined): string[] | undefined {
  if (!Array.isArray(fits)) return undefined;
  const cleaned = Array.from(new Set(fits.map((f) => String(f || '').trim()).filter(Boolean)));
  return cleaned.length > 0 ? cleaned : undefined;
}

export function createTemplatePayload(
  input: ProductTemplateInput,
  fallbackSectionId = 'ready_prints'
): Omit<ProductTemplate, 'id' | 'createdAt' | 'updatedAt'> {
  const clonedColors = cloneProductColors(input.colors);
  const sizesStock = computeStockFromColors(clonedColors, input.sizesStock);
  const finalColors =
    clonedColors.length > 0
      ? clonedColors
      : [{ name: 'أسود فاحم', hex: '#171717', sizesStock }];

  const cleanOriginalPrice =
    input.originalPrice !== undefined && Number(input.originalPrice) > 0
      ? Number(input.originalPrice)
      : undefined;

  const cleanAvailableFits = normalizeFitsArray(input.availableFits);

  return {
    templateName: input.templateName.trim() || input.name.trim() || 'قالب هودي',
    name: input.name.trim(),
    subtitle: (input.subtitle || '').trim() || 'Yozora Oversized Hoodie',
    category: input.category || 'oversized',
    sectionId: (input.sectionId || '').trim() || fallbackSectionId,
    price: Math.max(0, Number(input.price) || 0),
    ...(cleanOriginalPrice !== undefined ? { originalPrice: cleanOriginalPrice } : {}),
    description: (input.description || '').trim(),
    fabric: (input.fabric || '').trim(),
    fit: (input.fit || '').trim() || 'أوفر سايز مريح (Dropped Shoulder)',
    ...(cleanAvailableFits ? { availableFits: cleanAvailableFits } : {}),
    weightRange: (input.weightRange || '').trim(),
    careInstructions: (input.careInstructions || '').trim(),
    ...(input.badge && input.badge.trim() ? { badge: input.badge.trim() } : {}),
    comingSoon: Boolean(input.comingSoon),
    isFeatured: input.isFeatured !== false,
    colors: finalColors,
    sizesStock
  };
}

export function createTemplateInputFromProduct(
  product: Product,
  templateName?: string
): ProductTemplateInput {
  return {
    templateName: (templateName || `قالب ${product.name}`).trim(),
    name: product.name,
    subtitle: product.subtitle,
    category: product.category,
    sectionId: product.sectionId,
    price: product.price,
    originalPrice: product.originalPrice,
    description: product.description,
    fabric: product.fabric,
    fit: product.fit,
    availableFits: normalizeFitsArray(product.availableFits),
    weightRange: product.weightRange,
    careInstructions: product.careInstructions,
    badge: product.badge,
    comingSoon: product.comingSoon,
    isFeatured: product.isFeatured,
    colors: cloneProductColors(product.colors),
    sizesStock: { ...product.sizesStock }
  };
}

export function applyTemplateToFormValues(
  template: ProductTemplate,
  fallbackSectionId = 'ready_prints'
) {
  const clonedColors = cloneProductColors(template.colors);
  const sizesStock = computeStockFromColors(clonedColors, template.sizesStock);

  return {
    name: template.name || '',
    subtitle: template.subtitle || '',
    category: (template.category || 'oversized') as HoodieCategory,
    sectionId: template.sectionId || fallbackSectionId,
    price: Number(template.price) || 0,
    originalPrice:
      template.originalPrice !== undefined && Number(template.originalPrice) > 0
        ? Number(template.originalPrice)
        : ('' as const),
    description: template.description || '',
    fabric: template.fabric || '',
    fit: template.fit || '',
    availableFits: normalizeFitsArray(template.availableFits) || [],
    weightRange: template.weightRange || '',
    careInstructions: template.careInstructions || '',
    badge: template.badge || '',
    comingSoon: Boolean(template.comingSoon),
    isFeatured: template.isFeatured !== false,
    colors: clonedColors,
    sizesStock: SIZES.reduce((acc, sz) => {
      acc[sz] = sizesStock[sz] ?? 0;
      return acc;
    }, {} as Record<HoodieSize, number>)
  };
}

export function normalizeProductTemplate(
  raw: Partial<ProductTemplate> & { id?: string },
  fallbackSectionId = 'ready_prints'
): ProductTemplate {
  const clonedColors = cloneProductColors(raw.colors);
  const sizesStock = computeStockFromColors(clonedColors, raw.sizesStock);
  const cleanAvailableFits = normalizeFitsArray(raw.availableFits);
  return {
    id: String(raw.id || 'tpl-' + Date.now().toString(36)),
    templateName: String(raw.templateName || raw.name || 'قالب هودي').trim(),
    name: String(raw.name || '').trim(),
    subtitle: String(raw.subtitle || '').trim(),
    category: (raw.category || 'oversized') as HoodieCategory,
    sectionId: String(raw.sectionId || fallbackSectionId),
    price: Math.max(0, Number(raw.price) || 0),
    ...(raw.originalPrice !== undefined && Number(raw.originalPrice) > 0
      ? { originalPrice: Number(raw.originalPrice) }
      : {}),
    description: String(raw.description || '').trim(),
    fabric: String(raw.fabric || '').trim(),
    fit: String(raw.fit || '').trim(),
    ...(cleanAvailableFits ? { availableFits: cleanAvailableFits } : {}),
    weightRange: String(raw.weightRange || '').trim(),
    careInstructions: String(raw.careInstructions || '').trim(),
    ...(raw.badge ? { badge: String(raw.badge).trim() } : {}),
    comingSoon: Boolean(raw.comingSoon),
    isFeatured: raw.isFeatured !== false,
    colors: clonedColors,
    sizesStock,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    ...(raw.updatedAt ? { updatedAt: String(raw.updatedAt) } : {})
  };
}
