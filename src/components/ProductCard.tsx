import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Product, HoodieSize } from '../types';
import {
  getColorSizeStock,
  getTotalStock,
  getProductFitOptions,
  getDefaultFit,
  formatCompactFitLabel
} from '../utils/product';
import { ShoppingBag, Check, Eye, Package } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, priority = false }) => {
  const {
    setSelectedProduct,
    setActiveView,
    addToCart,
    openQuickLook
  } = useStore();

  const sizes: HoodieSize[] = ['M', 'L', 'XL', '2XL'];
  const colors = product.colors || [];
  const fitOptions = getProductFitOptions(product);
  const [chosenColorIndex, setChosenColorIndex] = useState(0);
  const currentColor = colors[chosenColorIndex] || colors[0];
  const totalStock = getTotalStock(product);
  const isAllOutOfStock = totalStock <= 0;

  const firstAvailableSize =
    sizes.find((sz) => getColorSizeStock(product, currentColor?.name, sz) > 0) || 'L';
  const [chosenSize, setChosenSize] = useState<HoodieSize>(firstAvailableSize);
  const [chosenFit, setChosenFit] = useState<string>(() => getDefaultFit(product));

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(priority);

  const currentStock = getColorSizeStock(product, currentColor?.name, chosenSize);
  const isCurrentSizeOutOfStock = currentStock <= 0;

  React.useEffect(() => {
    setChosenFit(getDefaultFit(product));
  }, [product.id]);

  React.useEffect(() => {
    if (!isHovered || !product.images || product.images.length <= 1) {
      setActiveImageIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % product.images.length);
    }, 1100);
    return () => clearInterval(interval);
  }, [isHovered, product.images]);

  const handleCardClick = () => {
    setSelectedProduct(product);
    setActiveView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, chosenSize, currentColor?.name, currentColor?.hex, 1, chosenFit);
  };

  const activeImgSrc = product.images?.[activeImageIndex] || product.images?.[0] || '';

  return (
    <div
      id={`product-card-${product.id}`}
      role="button"
      tabIndex={0}
      aria-label={`عرض تفاصيل ${product.name}`}
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick();
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group bg-stone-900/60 border border-stone-800/80 hover:border-stone-500/80 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-2xl hover:shadow-black/70 cursor-pointer relative focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
    >
      {/* Image Container */}
      <div className="relative aspect-square bg-stone-950 overflow-hidden">
        {isAllOutOfStock && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] flex items-center justify-center z-20 pointer-events-none">
            <span className="px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-xl bg-rose-600/90 text-white font-black text-[10px] sm:text-xs tracking-wider shadow-lg border border-rose-500/40">
              نفد المخزون
            </span>
          </div>
        )}

        {activeImgSrc && !imageLoaded && (
          <div className="absolute inset-0 bg-stone-900/80 flex items-center justify-center pointer-events-none">
            <div className="w-6 h-6 rounded-full border-2 border-stone-700 border-t-stone-300 animate-spin opacity-60" />
          </div>
        )}

        {activeImgSrc ? (
          <img
            src={activeImgSrc}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageLoaded(true)}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-all duration-300 transform group-hover:scale-105 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-600">
            <Package className="w-10 h-10" />
          </div>
        )}

        {/* Multiple Images Dots Indicator */}
        {product.images && product.images.length > 1 && (
          <div className="absolute bottom-2 left-0 right-0 flex items-center justify-center gap-1 sm:gap-1.5 z-10">
            {product.images.map((_, idx) => (
              <span
                key={idx}
                className={`h-1 sm:h-1.5 rounded-full transition-all ${
                  idx === activeImageIndex
                    ? 'w-3 sm:w-4 bg-stone-100'
                    : 'w-1 sm:w-1.5 bg-white/40'
                }`}
              />
            ))}
          </div>
        )}

        {/* Badge */}
        {product.badge && (
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-stone-950/90 border border-stone-700/80 text-stone-100 text-[9px] sm:text-[11px] font-bold shadow-md z-10 backdrop-blur-sm">
            {product.badge}
          </div>
        )}

        {/* Quick Look (Eye Icon Only) */}
        <button
          id={`quick-look-btn-${product.id}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openQuickLook(product);
          }}
          className="absolute bottom-2 left-2 sm:bottom-2.5 sm:left-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full backdrop-blur-md bg-stone-950/85 hover:bg-stone-100 hover:text-black border border-stone-700/80 text-stone-200 flex items-center justify-center transition-all shadow-lg z-10 group/btn"
          title="نظرة سريعة"
          aria-label="نظرة سريعة"
        >
          <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-200 group-hover/btn:text-black transition-colors" />
        </button>
      </div>

      {/* Product Information */}
      <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between space-y-2 sm:space-y-3">
        <div>
          <span className="text-[9px] sm:text-[11px] font-semibold text-stone-400 uppercase tracking-wider block mb-0.5 sm:mb-1 truncate">
            {product.subtitle}
          </span>
          <h3 className="text-xs sm:text-sm font-bold text-stone-100 line-clamp-1 group-hover:text-white transition-colors">
            {product.name}
          </h3>
        </div>

        {/* Sizes, Fit and Colors Section */}
        <div className="space-y-1.5 sm:space-y-2 pt-1 border-t border-stone-800/50">
          {/* Sizes Row */}
          <div>
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-stone-400 mb-1">
              <span>المقاس: <span className="text-stone-100 font-bold">{chosenSize}</span></span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {sizes.map((sz) => {
                const inStock = getColorSizeStock(product, currentColor?.name, sz) > 0;
                const isSelected = chosenSize === sz;
                return (
                  <button
                    key={sz}
                    id={`card-${product.id}-size-${sz}`}
                    type="button"
                    disabled={!inStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      setChosenSize(sz);
                    }}
                    className={`py-0.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold border transition-all ${
                      isSelected
                        ? 'bg-stone-100 text-stone-950 border-stone-100 shadow-sm'
                        : inStock
                        ? 'bg-stone-950 border-stone-800 text-stone-300 hover:border-stone-600'
                        : 'bg-stone-950/30 border-stone-900 text-stone-600 line-through cursor-not-allowed'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fit Row */}
          {fitOptions.length > 0 && (
            <div>
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-stone-400 mb-1">
                <span className="truncate">
                  القصة: <span className="text-stone-200 font-medium">{formatCompactFitLabel(chosenFit)}</span>
                </span>
              </div>
              <div className="flex flex-wrap sm:grid sm:grid-cols-3 gap-1">
                {fitOptions.slice(0, 3).map((fitOpt, fIdx) => {
                  const isSelected = chosenFit === fitOpt;
                  return (
                    <button
                      key={`${product.id}-fit-${fIdx}`}
                      id={`card-${product.id}-fit-${fIdx}`}
                      type="button"
                      title={fitOpt}
                      onClick={(e) => {
                        e.stopPropagation();
                        setChosenFit(fitOpt);
                      }}
                      className={`py-0.5 sm:py-1 px-1.5 sm:px-1 rounded-md text-[9px] sm:text-[10px] font-bold border transition-all whitespace-nowrap sm:truncate ${
                        isSelected
                          ? 'bg-stone-800 text-stone-100 border-stone-400 shadow-sm'
                          : 'bg-stone-950 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700'
                      }`}
                    >
                      {formatCompactFitLabel(fitOpt)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Colors Row */}
          {colors.length > 0 && (
            <div>
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-stone-400 mb-1">
                <span className="truncate">اللون: <span className="text-stone-300 font-medium">{currentColor?.name}</span></span>
              </div>
              <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                {colors.map((clr, idx) => {
                  const isSelected = chosenColorIndex === idx;
                  return (
                    <button
                      key={`${product.id}-color-${clr.name}-${clr.hex || ''}-${idx}`}
                      id={`card-${product.id}-color-${idx}`}
                      type="button"
                      title={clr.name}
                      aria-label={`اختيار اللون ${clr.name}`}
                      aria-pressed={isSelected}
                      onClick={(e) => {
                        e.stopPropagation();
                        setChosenColorIndex(idx);
                        const targetColor = colors[idx];
                        const stockInCurrent = getColorSizeStock(product, targetColor?.name, chosenSize);
                        if (stockInCurrent <= 0) {
                          const firstAvailable = sizes.find((sz) => getColorSizeStock(product, targetColor?.name, sz) > 0);
                          if (firstAvailable) setChosenSize(firstAvailable);
                        }
                      }}
                      className={`relative w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 transition-all flex items-center justify-center ${
                        isSelected
                          ? 'border-stone-100 scale-110 shadow-sm shadow-black/60'
                          : 'border-stone-700 hover:border-stone-500 opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: clr.hex }}
                    >
                      {isSelected && (
                        <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Pricing and Action */}
        <div className="pt-1.5 sm:pt-2 border-t border-stone-800/80 flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-1 sm:gap-2 tabular-nums">
              <span className="text-sm sm:text-base font-black text-stone-100 leading-none">
                <span className="font-mono">{product.price}</span>{' '}
                <span className="text-[10px] sm:text-xs font-bold text-stone-300">ج.م</span>
              </span>
              {product.originalPrice != null && product.originalPrice > product.price && (
                <span className="text-[10px] sm:text-xs font-bold text-stone-500 line-through">
                  <span className="font-mono">{product.originalPrice}</span> ج.م
                </span>
              )}
            </div>
          </div>
          <button
            id={`quick-add-${product.id}`}
            type="button"
            disabled={isAllOutOfStock || isCurrentSizeOutOfStock}
            onClick={handleQuickAdd}
            className={`shrink-0 py-1.5 px-2.5 sm:py-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1 sm:gap-1.5 transition-all shadow-md ${
              isAllOutOfStock || isCurrentSizeOutOfStock
                ? 'bg-stone-800 text-stone-500 cursor-not-allowed border border-stone-700/50'
                : 'bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-black shadow-black/40'
            }`}
            title={isAllOutOfStock ? 'نفد المخزون' : isCurrentSizeOutOfStock ? 'المقاس نفد' : 'إضافة سريعة للسلة'}
          >
            <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>
              {isAllOutOfStock
                ? 'نفد'
                : isCurrentSizeOutOfStock
                ? 'نفد'
                : 'إضافة'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
