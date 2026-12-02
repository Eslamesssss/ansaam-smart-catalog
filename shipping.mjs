// Kuwait storefront delivery rules. Prices are represented in fils.
export const areas = [
  [
    "العاصمة",
    [
      "قرطبة",
      "مدينة الكويت",
      "دسمان",
      "شرق",
      "المرقاب",
      "القبلة",
      "الصالحية",
      "الوطية",
      "الشامية",
      "الشويخ",
      "الشويخ الصناعية",
      "عبد الله السالم",
      "النزهة",
      "الفيحاء",
      "كيفان",
      "الروضة",
      "العديلية",
      "الخالدية",
      "اليرموك",
      "القادسية",
      "الدسمة",
      "بنيد القار",
      "المنصورية",
      "الصليبيخات",
      "الدوحة",
      "غرناطة",
      "السرة"
    ]
  ],
  [
    "حولي",
    [
      "حولي",
      "السالمية",
      "الرميثية",
      "بيان",
      "مشرف",
      "الجابرية",
      "سلوى",
      "الشعب",
      "واجهة السالمية البحرية",
      "النقرة",
      "ميدان حولي",
      "مبارك العبد الله",
      "الصديق",
      "حطين",
      "الشهداء",
      "السلام",
      "الزهراء"
    ]
  ],
  [
    "الفروانية",
    [
      "الفروانية",
      "خيطان",
      "جليب الشيوخ",
      "العمرية",
      "العارضية",
      "العارضية الصناعية",
      "إشبيلية",
      "الفردوس",
      "الأندلس",
      "الرحاب",
      "الرابية",
      "الري",
      "صباح الناصر",
      "عبد الله المبارك",
      "الضجيج",
      "مطار الكويت الدولي"
    ]
  ],
  [
    "الأحمدي",
    [
      "الأحمدي",
      "الفحيحيل",
      "المنقف",
      "المهبولة",
      "الصباحية",
      "الرقة",
      "الهدية",
      "العقيلة",
      "جابر العلي",
      "الظهر",
      "الفنطاس",
      "العقيلة الساحلية",
      "الوفرة",
      "الخيران",
      "صباح الأحمد",
      "علي صباح السالم"
    ]
  ],
  [
    "الجهراء",
    [
      "الجهراء",
      "النسيم",
      "عيون الجهراء",
      "القصر",
      "سعد العبد الله",
      "الصليبية",
      "الصليبية الصناعية",
      "أمغرة",
      "تيماء",
      "الواحة",
      "النعيم",
      "جابر الأحمد",
      "المطلاع"
    ]
  ],
  [
    "مبارك الكبير",
    [
      "مبارك الكبير",
      "صباح السالم",
      "العدان",
      "القصور",
      "القرين",
      "الفنيطيس",
      "المسيلة",
      "أبو الحصانية",
      "أبو فطيرة",
      "صبحان",
      "جنوب الصباحية"
    ]
  ]
];
export const threshold = 15000;
const exceptions = new Set(['الوفرة','الخيران','صباح الأحمد','علي صباح السالم','المطلاع']);
const promoIds = new Set(["collection-87956f6e-dbc7-4bd8-988d-4f5471407b14","collection-c50f4b03-ef34-494a-8bd2-00e0968541ae","collection-d669784e-c85c-4a35-b231-1db24a621202","collection-0b8c5c98-150c-4325-beb6-08321b866aba"]);
export const kwd = fils => (fils/1000).toLocaleString('ar-KW',{maximumFractionDigits:3})+' د.ك';
export function isArea(governorate,area){
  return !!area && (areas.find(([name])=>name===governorate)?.[1].includes(area)??false);
}
export function deliveryQuote(cart,products,governorate,area){
  const byId=new Map(products.map(p=>[p.id,p]));
  const items=cart.map(x=>[x,byId.get(x.id)]);
  const priced=items.every(([,p])=>Number.isFinite(p?.priceKwd));
  const subtotal=priced?items.reduce((n,[x,p])=>n+Math.round(p.priceKwd*1000)*x.qty,0):null;
  const remaining=subtotal===null?null:Math.max(0,threshold-subtotal);
  const selected=isArea(governorate,area), remote=selected&&exceptions.has(area);
  const hasPromo=items.some(([,p])=>promoIds.has(p?.id));
  const onlyPromos=hasPromo&&items.every(([,p])=>promoIds.has(p?.id));
  let fee=null, status='choose';
  if(selected){
    if(!priced || !items.length) status='confirm';
    else if(remote && hasPromo) status='remote-promo';
    else if(remote){fee=5000;status='remote';}
    else if(remaining===0){fee=0;status='free';}
    else if(onlyPromos){fee=0;status='promo-free';}
    else if(hasPromo)status='mixed-promo';
    else{fee=2000;status='standard';}
  }
  return {subtotal,remaining,selected,remote,fee,status,total:fee===null||subtotal===null?null:subtotal+fee};
}
export function shippingMessage(quote,governorate,area){
  const money=fils=>(fils/1000).toLocaleString('ar-KW-u-nu-arab',{maximumFractionDigits:3})+' د.ك';
  const subtotal=quote.subtotal===null?'':'مجموع المنتجات: '+money(quote.subtotal);
  if(!quote.selected)return [subtotal,'الإجمالي بعد الشحن: يتحدّد بعد اختيار المنطقة'].filter(Boolean).join('\n');
  return ['منطقة التوصيل: '+area,subtotal,
    'التوصيل: '+(quote.fee===null?'يتأكد على واتساب':quote.fee===0?'مجاني':money(quote.fee)),
    'الإجمالي بعد الشحن: '+(quote.total===null?'يتأكد على واتساب':money(quote.total))].filter(Boolean).join('\n');
}
