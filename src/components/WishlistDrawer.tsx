import React, { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { HoodieSize } from '../types';
import { getColorSizeStock, isComingSoon } from '../utils/product';
import { X, Heart, Trash2, ShoppingBag, Package } from 'lucide-react';

export const WishlistDrawer: React.FC = () => {
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    wishlist,
    products,
    removeFromWishlist,
    addToCart,
    setSelectedProduct,
    setActiveView,
    openDeleteModal
  } = useStore();

  useEffect(() => {
    if (!isWishlistOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsWishlistOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWishlistOpen, setIsWishlistOpen]);

  if (!isWishlistOpen) return null;

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));
  const sizes: HoodieSize[] = ['M', 'L', 'XL', '2XL'];

  const handleDeleteWishlistItemPrompt = (productId: string, productName: string) => {
    openDeleteModal({
      title: 'حذف المنتج من المفضلة',
      description: 'هل أنت متأكد من رغبتك في إزالة هذا المنتج من قائمة رغباتك؟',
      itemLabel: productName,
      onConfirm: () => {
        removeFromWishlist(productId);
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="قائمة المفضلة"
      onClick={() => setIsWishlistOpen(false)}
    >
      <div
        id="wishlist-drawer-panel"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-stone-950 border-r border-stone-800 h-full flex flex-col shadow-2xl relative animate-in slide-in-from-right duration-300"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-800/80 flex items-center justify-between bg-stone-900/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-950/40 border border-rose-800/40 flex items-center justify-center text-rose-400">
              <Heart className="w-5 h-5 fill-rose-400/20" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-100">قائمة المفضلة</h2>
              <p className="text-xs text-stone-400">
                {wishlistProducts.length > 0
                  ? `${wishlistProducts.length} منتجات محفوظة`
                  : 'القائمة فارغة'}
              </p>
            </div>
          </div>
          <button
            id="close-wishlist-drawer-btn"
            type="button"
            onClick={() => setIsWishlistOpen(false)}
            aria-label="إغلاق قائمة المفضلة"
            className="text-stone-400 hover:text-stone-200 p-1.5 rounded-lg hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {wishlistProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-400 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-600">
                <Heart className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-200">المفضلة فارغة حالياً</h3>
                <p className="text-xs text-stone-500 mt-1 max-w-xs">
                  تصفح تشكيلة الهوديز وأضف ما يعجبك للمفضلة بالضغط على أيقونة القلب
                </p>
              </div>
            </div>
          ) : (
            wishlistProducts.map((product) => {
              const firstColor = product.colors?.[0];
              const availableSize = sizes.find(
                (sz) => getColorSizeStock(product, firstColor?.name, sz) > 0
              );
              const comingSoon = isComingSoon(product);
              const imgSrc = product.images?.[0] || '';

              const openProductPage = () => {
                setSelectedProduct(product);
                setActiveView('product');
                setIsWishlistOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              };

              return (
                <div
                  key={product.id}
                  id={`wishlist-item-${product.id}`}
                  className="bg-stone-900/80 border border-stone-800 rounded-xl p-3 flex gap-3 group relative"
                >
                  <button
                    type="button"
                    onClick={openProductPage}
                    aria-label={`عرض ${product.name}`}
                    className="w-20 h-24 rounded-lg bg-stone-950 overflow-hidden border border-stone-800 shrink-0 cursor-pointer flex items-center justify-center"
                  >
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <Package className="w-6 h-6 text-stone-600" />
                    )}
                  </button>

                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <button
                          type="button"
                          onClick={openProductPage}
                          className="text-right text-xs sm:text-sm font-bold text-stone-200 line-clamp-1 cursor-pointer hover:text-amber-400 transition-colors"
                        >
                          {product.name}
                        </button>
                        <button
                          id={`delete-wishlist-item-${product.id}`}
                          type="button"
                          onClick={() => handleDeleteWishlistItemPrompt(product.id, product.name)}
                          className="text-rose-400 hover:text-rose-300 bg-rose-950/20 hover:bg-rose-950/60 p-1.5 rounded-lg border border-rose-900/30 transition-all shrink-0"
                          title="إزالة من المفضلة"
                          aria-label={`إزالة ${product.name} من المفضلة`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs font-bold text-amber-400 font-mono tabular-nums mt-1">
                        {product.price} ج.م
                      </p>
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      <button
                        id={`add-to-cart-from-wishlist-${product.id}`}
                        type="button"
                        disabled={comingSoon || !availableSize}
                        onClick={() => {
                          if (!availableSize || comingSoon) return;
                          addToCart(product, availableSize, firstColor?.name, firstColor?.hex, 1);
                        }}
                        className="flex-1 py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 disabled:cursor-not-allowed text-black text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>
                          {comingSoon
                            ? 'قريباً / غير متاح'
                            : availableSize
                            ? `إضافة للسلة (${availableSize})`
                            : 'نفد المخزون'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
