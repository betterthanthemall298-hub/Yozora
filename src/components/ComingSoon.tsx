import React from 'react';
import { useStore } from '../store/useStore';
import { isComingSoon } from '../utils/product';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { Sparkles, Bell } from 'lucide-react';

export const ComingSoon: React.FC = () => {
  const { products, settings } = useStore();
  const items = products.filter(isComingSoon);

  if (settings.comingSoonEnabled === false || items.length === 0) return null;

  const title = settings.comingSoonTitle || 'قريباً في Yozora';
  const subtitle = settings.comingSoonSubtitle || 'ترقبوا قطعاً مميزة بتصاميم حصرية';

  const notifyLink =
    settings.whatsappNumber || settings.whatsappUrl
      ? buildWhatsAppUrl(
          settings.whatsappNumber,
          'مرحباً، أود معرفة موعد توفر القطع القادمة في Yozora.',
          settings.whatsappUrl
        )
      : '';

  return (
    <section id="coming-soon-section" className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-8 sm:py-14">
      <div className="text-center mb-6 sm:mb-10">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-900 border border-stone-700 text-stone-200 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          ترقبوا جديدنا
        </span>
        <h2 className="mt-3 text-xl sm:text-3xl font-black text-stone-100">{title}</h2>
        <p className="mt-1.5 text-xs sm:text-sm text-stone-400">{subtitle}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-6">
        {items.map((p) => (
          <div key={p.id} className="relative overflow-hidden rounded-2xl border border-stone-800 bg-stone-900/60">
            <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-10 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-stone-950/90 border border-stone-700 text-stone-100 text-[10px] font-black">
              قريباً
            </span>
            <div className="aspect-square bg-stone-950">
              {p.images?.[0] && (
                <img
                  src={p.images[0]}
                  alt={p.name}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-80"
                />
              )}
            </div>
            <div className="p-2.5 sm:p-4 text-center">
              <h3 className="text-xs sm:text-sm font-bold text-stone-100 truncate">{p.name}</h3>
              {p.subtitle && <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] text-stone-500 truncate">{p.subtitle}</p>}
            </div>
          </div>
        ))}
      </div>

      {notifyLink && (
        <div className="mt-8 text-center">
          <a
            href={notifyLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold transition-colors"
          >
            <Bell className="w-4 h-4" />
            أعلمني عند التوفر
          </a>
        </div>
      )}
    </section>
  );
};
