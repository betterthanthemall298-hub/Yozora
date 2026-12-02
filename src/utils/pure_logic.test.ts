import test from 'node:test';
import assert from 'node:assert/strict';
import { getColorSizeStock, getTotalStock, isComingSoon } from './product';
import { getOrderTimestamp, formatOrderDateTime } from './date';
import { normalizeGovName } from '../store/useStore';
import { Product } from '../types';

test('normalizeGovName strips brackets and extra spaces', () => {
  assert.equal(normalizeGovName('القليوبية (بنها)'), 'القليوبية');
  assert.equal(normalizeGovName('القاهرة'), 'القاهرة');
  assert.equal(normalizeGovName('  الجيزة  '), 'الجيزة');
  assert.equal(normalizeGovName(''), '');
});

test('getColorSizeStock returns stock correctly with color and fallback', () => {
  const dummyProduct: Product = {
    id: 'prod-1',
    name: 'Yozora Oversized',
    subtitle: 'Signature Hoodie',
    category: 'oversized',
    price: 890,
    description: 'Test description',
    fit: 'Oversized',
    sizesStock: { M: 5, L: 10, XL: 8, '2XL': 2 },
    colors: [
      {
        name: 'أسود',
        hex: '#000000',
        sizesStock: { M: 2, L: 4, XL: 3, '2XL': 1 }
      },
      {
        name: 'رمادي',
        hex: '#888888',
        sizesStock: { M: 3, L: 6, XL: 5, '2XL': 1 }
      }
    ],
    images: ['https://example.com/img1.jpg'],
    isFeatured: true,
    rating: 5,
    reviewsCount: 10
  };

  // Color specific stock
  assert.equal(getColorSizeStock(dummyProduct, 'أسود', 'M'), 2);
  assert.equal(getColorSizeStock(dummyProduct, 'أسود', 'L'), 4);
  assert.equal(getColorSizeStock(dummyProduct, 'رمادي', 'L'), 6);

  // Fallback when color has no specific size defined
  assert.equal(getColorSizeStock(dummyProduct, 'أبيض', 'M'), 5);

  // Fallback when colorName is undefined
  assert.equal(getColorSizeStock(dummyProduct, undefined, 'XL'), 8);

  // Undefined product
  assert.equal(getColorSizeStock(undefined, 'أسود', 'M'), 0);
});

test('getTotalStock calculates sum across colors or general sizesStock', () => {
  const productWithColors: Product = {
    id: 'prod-1',
    name: 'Yozora Oversized',
    subtitle: 'Signature Hoodie',
    category: 'oversized',
    price: 890,
    description: 'Test',
    fit: 'Oversized',
    sizesStock: { M: 0, L: 0, XL: 0, '2XL': 0 },
    colors: [
      { name: 'أسود', hex: '#000', sizesStock: { M: 2, L: 3, XL: 0, '2XL': 0 } },
      { name: 'أبيض', hex: '#fff', sizesStock: { M: 1, L: 4, XL: 0, '2XL': 0 } }
    ],
    images: [],
    isFeatured: true,
    rating: 5,
    reviewsCount: 1
  };
  assert.equal(getTotalStock(productWithColors), 10);

  const productWithoutColors: Product = {
    id: 'prod-2',
    name: 'Beyond Basic',
    subtitle: 'Basic Hoodie',
    category: 'basic',
    price: 750,
    description: 'Test',
    fit: 'Regular',
    sizesStock: { M: 5, L: 5, XL: 5, '2XL': 5 },
    colors: [],
    images: [],
    isFeatured: false,
    rating: 5,
    reviewsCount: 1
  };
  assert.equal(getTotalStock(productWithoutColors), 20);
});

test('isComingSoon returns true if comingSoon flag is true or total stock <= 0', () => {
  const comingSoonProd: Product = {
    id: 'p-1',
    name: 'Coming Soon Hoodie',
    subtitle: 'Soon',
    category: 'oversized',
    price: 900,
    description: '',
    fit: '',
    comingSoon: true,
    sizesStock: { M: 10, L: 10, XL: 10, '2XL': 10 },
    colors: [],
    images: [],
    isFeatured: false,
    rating: 5,
    reviewsCount: 0
  };
  assert.equal(isComingSoon(comingSoonProd), true);

  const outOfStockProd: Product = {
    ...comingSoonProd,
    comingSoon: false,
    sizesStock: { M: 0, L: 0, XL: 0, '2XL': 0 }
  };
  assert.equal(isComingSoon(outOfStockProd), true);

  const inStockProd: Product = {
    ...comingSoonProd,
    comingSoon: false,
    sizesStock: { M: 1, L: 0, XL: 0, '2XL': 0 }
  };
  assert.equal(isComingSoon(inStockProd), false);
});

test('getOrderTimestamp parses iso string or ms timestamp safely', () => {
  assert.equal(getOrderTimestamp(undefined, 1700000000000), 1700000000000);
  const iso = '2026-10-24T12:00:00.000Z';
  assert.equal(getOrderTimestamp(iso), new Date(iso).getTime());
  assert.equal(getOrderTimestamp(undefined, undefined), 0);
  assert.equal(getOrderTimestamp('invalid-date-string'), 0);
});

test('formatOrderDateTime formats Arabic relative and full datetime', () => {
  const now = Date.now();
  const resNow = formatOrderDateTime(undefined, now);
  assert.equal(resNow.relative, 'الآن');
  assert.ok(resNow.dateOnly.includes('2026') || resNow.dateOnly.includes('202'));

  const oneHourAgo = now - 65 * 60 * 1000;
  const resPast = formatOrderDateTime(undefined, oneHourAgo);
  assert.ok(resPast.timeOnly.length > 0);
});

test('store sections sort correctly by order ascending and default sections exist', () => {
  const sections = [
    { id: 'custom_prints', name: 'الطبعات الخاصة', order: 1, active: true },
    { id: 'ready_prints', name: 'الطبعات الجاهزة', order: 0, active: true },
    { id: 'sec-3', name: 'قسم جديد', order: 2, active: false }
  ];

  const activeSorted = sections
    .filter((s) => s.active)
    .sort((a, b) => a.order - b.order);

  assert.equal(activeSorted.length, 2);
  assert.equal(activeSorted[0].id, 'ready_prints');
  assert.equal(activeSorted[0].name, 'الطبعات الجاهزة');
  assert.equal(activeSorted[1].id, 'custom_prints');
  assert.equal(activeSorted[1].name, 'الطبعات الخاصة');
});

test('products group into designated sections with fallback to default section', () => {
  const products: Partial<Product>[] = [
    { id: 'p1', name: 'هودي 1', sectionId: 'ready_prints' },
    { id: 'p2', name: 'هودي 2', sectionId: 'custom_prints' },
    { id: 'p3', name: 'هودي 3' } // fallback to default
  ];

  const defaultSec = 'ready_prints';
  const readyList: string[] = [];
  const customList: string[] = [];

  for (const p of products) {
    const secId = p.sectionId || defaultSec;
    if (secId === 'custom_prints') {
      customList.push(p.id!);
    } else {
      readyList.push(p.id!);
    }
  }

  assert.deepEqual(readyList, ['p1', 'p3']);
  assert.deepEqual(customList, ['p2']);
});

test('sound effects execute safely in headless Node environment without throwing', async () => {
  const { playPurchaseSuccessSound, triggerSuccessVibration } = await import('./soundEffects');
  assert.doesNotThrow(() => {
    playPurchaseSuccessSound();
    triggerSuccessVibration();
  });
});

test('formatEgyptWhatsAppPhone, buildWhatsAppUrl, and buildCheckoutWhatsAppMessage format full order message', async () => {
  const { formatEgyptWhatsAppPhone, buildWhatsAppUrl, buildCheckoutWhatsAppMessage } = await import('./whatsapp');

  assert.equal(formatEgyptWhatsAppPhone('01012345678'), '201012345678');
  assert.equal(formatEgyptWhatsAppPhone('+20 101 234 5678'), '201012345678');
  assert.equal(formatEgyptWhatsAppPhone(''), '');

  const msg = buildCheckoutWhatsAppMessage({
    storeName: 'Yozora',
    orderNumber: '1042',
    customerName: 'أحمد محمد',
    phone: '01012345678',
    governorate: 'القاهرة',
    center: 'مدينة نصر',
    address: 'شارع عباس العقاد 15',
    items: [
      {
        productName: 'هودي يوزورا أوفرسايز',
        subtitle: 'Dragon',
        size: 'XL',
        colorName: 'أسود',
        quantity: 2,
        price: 890
      }
    ],
    subtotal: 1780,
    shippingCost: 0,
    discount: 100,
    couponCode: 'YOZ10',
    total: 1680
  });

  assert.ok(msg.includes('#1042'));
  assert.ok(msg.includes('أحمد محمد'));
  assert.ok(msg.includes('01012345678'));
  assert.ok(msg.includes('هودي يوزورا أوفرسايز'));
  assert.ok(msg.includes('1680 ج.م'));
  assert.equal(msg.includes('الدفع عند الاستلام'), false);

  const url = buildWhatsAppUrl('01098765432', msg);
  assert.ok(url.startsWith('https://api.whatsapp.com/send?phone=201098765432&text='));
  assert.ok(url.includes(encodeURIComponent('#1042')));
});

test('createTemplatePayload and applyTemplateToFormValues preserve template immutability', async () => {
  const {
    createTemplatePayload,
    applyTemplateToFormValues,
    computeStockFromColors
  } = await import('./productTemplate');

  const payload = createTemplatePayload({
    templateName: 'قالب أوفر سايز 890',
    name: 'Yozora Printed Hoodie',
    subtitle: 'Limited Edition',
    category: 'oversized',
    sectionId: 'ready_prints',
    price: 890,
    originalPrice: 1100,
    description: 'قطن ميلتون تقيل 450 جرام',
    fabric: 'قطن مصري 100%',
    fit: 'Oversized',
    colors: [
      { name: 'أسود', hex: '#171717', sizesStock: { M: 5, L: 10, XL: 8, '2XL': 2 } },
      { name: 'رمادي', hex: '#4b5563', sizesStock: { M: 3, L: 4, XL: 2, '2XL': 1 } }
    ]
  });

  assert.deepEqual(payload.sizesStock, { M: 8, L: 14, XL: 10, '2XL': 3 });

  const savedTemplate = {
    ...payload,
    id: 'tpl-1',
    createdAt: '2026-12-01T00:00:00.000Z'
  };

  const formValues = applyTemplateToFormValues(savedTemplate);
  // Mutating applied form values must NOT mutate the saved template
  formValues.colors[0].sizesStock!.M = 999;
  formValues.name = 'هودي جديد بصورة مختلفة';

  assert.equal(savedTemplate.colors[0].sizesStock?.M, 5);
  assert.equal(savedTemplate.name, 'Yozora Printed Hoodie');

  const computed = computeStockFromColors(savedTemplate.colors);
  assert.deepEqual(computed, { M: 8, L: 14, XL: 10, '2XL': 3 });
});

test('getSectionVisibleProducts slices to 4 items when collapsed and returns all when expanded', async () => {
  const { getSectionVisibleProducts, canExpandSection } = await import('./product');

  const makeProd = (id: string): Product => ({
    id,
    name: `هودي ${id}`,
    subtitle: 'Drop',
    category: 'oversized',
    price: 800,
    description: '',
    fit: 'Oversized',
    sizesStock: { M: 1, L: 1, XL: 1, '2XL': 1 },
    colors: [],
    images: [],
    isFeatured: false,
    rating: 5,
    reviewsCount: 0
  });

  const fourItems = ['1', '2', '3', '4'].map(makeProd);
  const sixItems = ['1', '2', '3', '4', '5', '6'].map(makeProd);

  assert.equal(canExpandSection(fourItems), false);
  assert.equal(canExpandSection(sixItems), true);

  assert.equal(getSectionVisibleProducts(sixItems, false).length, 4);
  assert.deepEqual(
    getSectionVisibleProducts(sixItems, false).map((p) => p.id),
    ['1', '2', '3', '4']
  );
  assert.equal(getSectionVisibleProducts(sixItems, true).length, 6);
});

test('resolveOrderItemDetails falls back to catalog product images/color and getOrderBreakdown computes totals', async () => {
  const { resolveOrderItemDetails, getOrderBreakdown } = await import('./orderCard');

  const catalogProducts: Product[] = [
    {
      id: 'h-1',
      name: 'هودي ميلتون',
      subtitle: 'Melton Drop',
      category: 'oversized',
      price: 750,
      description: '',
      fit: 'Oversized',
      sizesStock: { M: 2, L: 2, XL: 2, '2XL': 2 },
      colors: [{ name: 'برجندي', hex: '#5b1e2d' }],
      images: ['https://example.com/hoodie-main.jpg', 'https://example.com/hoodie-back.jpg'],
      isFeatured: false,
      rating: 5,
      reviewsCount: 0
    }
  ];

  const resolved = resolveOrderItemDetails(
    {
      productId: 'h-1',
      productName: 'هودي ميلتون',
      image: '',
      size: 'XL',
      price: 750,
      quantity: 2
    },
    catalogProducts
  );

  assert.equal(resolved.image, 'https://example.com/hoodie-main.jpg');
  assert.equal(resolved.images.length, 2);
  assert.equal(resolved.subtitle, 'Melton Drop');
  assert.equal(resolved.colorName, 'برجندي');
  assert.equal(resolved.lineTotal, 1500);

  const breakdown = getOrderBreakdown({
    id: 'ord-1',
    orderNumber: '1050',
    customerName: 'كريم أحمد',
    phone: '01012345678',
    governorate: 'القاهرة',
    center: 'المعادي',
    address: 'شارع 9',
    items: [
      {
        productId: 'h-1',
        productName: 'هودي ميلتون',
        image: 'https://example.com/hoodie-main.jpg',
        size: 'XL',
        price: 750,
        quantity: 2
      }
    ],
    subtotal: 1500,
    shippingCost: 45,
    discount: 100,
    couponCode: 'YOZ100',
    total: 1445,
    status: 'pending',
    createdAt: '2026-12-01T12:00:00.000Z'
  });

  assert.equal(breakdown.totalPieces, 2);
  assert.equal(breakdown.subtotal, 1500);
  assert.equal(breakdown.shippingCost, 45);
  assert.equal(breakdown.discount, 100);
  assert.equal(breakdown.total, 1445);
  assert.equal(breakdown.statusLabel, 'قيد المراجعة');
  assert.equal(breakdown.fullLocation, 'القاهرة — المعادي');
});

test('getProductFitOptions, getDefaultFit, and formatCompactFitLabel handle custom & legacy fits cleanly', async () => {
  const {
    DEFAULT_FIT_OPTIONS,
    getProductFitOptions,
    getDefaultFit,
    formatCompactFitLabel
  } = await import('./product');

  // Legacy product with single oversized fit gets non-duplicate standard options
  const legacyOptions = getProductFitOptions({ fit: 'أوفر سايز مريح (Dropped Shoulder)' });
  assert.equal(legacyOptions[0], 'أوفر سايز مريح (Dropped Shoulder)');
  assert.equal(legacyOptions.length, 3);
  assert.ok(legacyOptions.includes('بوكس فيت (Boxfit)'));
  assert.ok(legacyOptions.includes('ريجيولار فيت (Regular)'));
  assert.equal(getDefaultFit({ fit: 'أوفر سايز مريح (Dropped Shoulder)' }), 'أوفر سايز مريح (Dropped Shoulder)');

  // Product with custom availableFits respects exact list without duplicates
  const customOptions = getProductFitOptions({
    fit: 'Oversized',
    availableFits: ['بوكس فيت (Boxfit)', 'أوفر سايز (Oversized)', 'بوكس فيت (Boxfit)']
  });
  assert.deepEqual(customOptions, ['بوكس فيت (Boxfit)', 'أوفر سايز (Oversized)']);
  assert.equal(getDefaultFit({ availableFits: ['بوكس فيت (Boxfit)'] }), 'بوكس فيت (Boxfit)');

  // Empty/null fallback
  assert.deepEqual(getProductFitOptions(null), [...DEFAULT_FIT_OPTIONS]);
  assert.equal(getDefaultFit(undefined), DEFAULT_FIT_OPTIONS[0]);

  // Compact labels
  assert.equal(formatCompactFitLabel('أوفر سايز (Oversized)'), 'أوفر سايز');
  assert.equal(formatCompactFitLabel('بوكس فيت (Boxfit)'), 'بوكس فيت');
  assert.equal(formatCompactFitLabel('ريجيولار فيت (Regular)'), 'ريجيولار');
});

test('buildCheckoutWhatsAppMessage includes selected fit and resolveOrderItemDetails preserves fit', async () => {
  const { buildCheckoutWhatsAppMessage } = await import('./whatsapp');
  const { resolveOrderItemDetails } = await import('./orderCard');

  const msg = buildCheckoutWhatsAppMessage({
    storeName: 'Yozora',
    orderNumber: '1088',
    customerName: 'سيف الدين',
    phone: '01099887766',
    governorate: 'الإسكندرية',
    center: 'سموحة',
    address: 'شارع فوزي معاذ',
    items: [
      {
        productName: 'هودي التنين الأسود',
        size: 'L',
        colorName: 'أسود',
        fit: 'بوكس فيت (Boxfit)',
        quantity: 1,
        price: 920
      }
    ],
    subtotal: 920,
    shippingCost: 60,
    discount: 0,
    total: 980
  });

  assert.ok(msg.includes('القصة: بوكس فيت (Boxfit)'));

  const resolvedWithOrderFit = resolveOrderItemDetails(
    {
      productId: 'p-fit',
      productName: 'هودي التنين الأسود',
      image: '',
      size: 'L',
      fit: 'بوكس فيت (Boxfit)',
      price: 920,
      quantity: 1
    },
    []
  );
  assert.equal(resolvedWithOrderFit.fit, 'بوكس فيت (Boxfit)');

  const resolvedFallbackFit = resolveOrderItemDetails(
    {
      productId: 'p-fit-2',
      productName: 'هودي كلاسيك',
      image: '',
      size: 'M',
      price: 800,
      quantity: 1
    },
    [
      {
        id: 'p-fit-2',
        name: 'هودي كلاسيك',
        subtitle: '',
        category: 'basic',
        price: 800,
        description: '',
        fit: 'ريجيولار فيت (Regular)',
        sizesStock: { M: 5, L: 5, XL: 5, '2XL': 5 },
        colors: [],
        images: [],
        isFeatured: false,
        rating: 5,
        reviewsCount: 0
      }
    ]
  );
  assert.equal(resolvedFallbackFit.fit, 'ريجيولار فيت (Regular)');
});

test('filterImageFiles, dataTransferHasFiles, moveItemInArray, and processImageBatch handle multi-image uploads cleanly', async () => {
  const {
    filterImageFiles,
    dataTransferHasFiles,
    moveItemInArray,
    processImageBatch
  } = await import('./imageFiles');

  const fakeImg1 = { name: 'front.jpg', type: 'image/jpeg' } as unknown as File;
  const fakeImg2 = { name: 'back.webp', type: '' } as unknown as File; // fallback by extension when MIME is empty
  const fakePdf = { name: 'invoice.pdf', type: 'application/pdf' } as unknown as File;

  const filtered = filterImageFiles([fakeImg1, fakePdf, fakeImg2]);
  assert.equal(filtered.validFiles.length, 2);
  assert.equal(filtered.rejectedCount, 1);
  assert.deepEqual(
    filtered.validFiles.map((f) => f.name),
    ['front.jpg', 'back.webp']
  );

  assert.equal(dataTransferHasFiles({ types: ['Files'] }), true);
  assert.equal(dataTransferHasFiles({ types: ['text/plain'] }), false);
  assert.equal(dataTransferHasFiles(null), false);

  const original = ['img1', 'img2', 'img3'];
  const reordered = moveItemInArray(original, 2, 0);
  assert.deepEqual(reordered, ['img3', 'img1', 'img2']);
  assert.deepEqual(original, ['img1', 'img2', 'img3']); // immutable

  const progressUpdates: Array<[number, number]> = [];
  const batchResult = await processImageBatch(
    [fakeImg1, fakePdf, fakeImg2],
    async (file) => {
      if (file.name.endsWith('.pdf')) {
        throw new Error('bad file');
      }
      return `uploaded:${file.name}`;
    },
    {
      concurrency: 2,
      onProgress: (done, total) => progressUpdates.push([done, total])
    }
  );

  assert.deepEqual(batchResult.results, ['uploaded:front.jpg', 'uploaded:back.webp']);
  assert.equal(batchResult.failedCount, 1);
  assert.equal(progressUpdates.length, 3);
  assert.deepEqual(progressUpdates[2], [3, 3]);
});

test('computeSquareCropRect computes centered 1:1 square crop and bounded target size', async () => {
  const { computeSquareCropRect } = await import('./imageFiles');

  // Landscape 1920x1080 -> centered 1080x1080 crop
  const landscape = computeSquareCropRect(1920, 1080, 1200);
  assert.deepEqual(landscape, {
    sx: 420,
    sy: 0,
    sw: 1080,
    sh: 1080,
    targetSize: 1080
  });

  // Portrait 1080x1350 -> centered 1080x1080 crop
  const portrait = computeSquareCropRect(1080, 1350, 1200);
  assert.deepEqual(portrait, {
    sx: 0,
    sy: 135,
    sw: 1080,
    sh: 1080,
    targetSize: 1080
  });

  // Oversized portrait 2000x3000 with maxDimension 1200 -> 2000x2000 source scaled to 1200x1200
  const oversized = computeSquareCropRect(2000, 3000, 1200);
  assert.deepEqual(oversized, {
    sx: 0,
    sy: 500,
    sw: 2000,
    sh: 2000,
    targetSize: 1200
  });

  // Already square 900x900 -> kept at 900x900
  const square = computeSquareCropRect(900, 900, 1200);
  assert.deepEqual(square, {
    sx: 0,
    sy: 0,
    sw: 900,
    sh: 900,
    targetSize: 900
  });
});





