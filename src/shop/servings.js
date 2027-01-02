import { t, yuan } from './catalog.js';

const standard = {
  en:'8 per basket', zh:'每屉8个', ja:'1せいろ8個', ko:'한 찜기 8개',
  de:'8 Stück pro Korb', fr:'8 pièces par panier', es:'8 unidades por cesta', ru:'8 штук в корзинке',
};
const basket = {
  en:'per basket', zh:'每屉', ja:'1せいろ', ko:'한 찜기',
  de:'pro Korb', fr:'par panier', es:'por cesta', ru:'за корзинку',
};
export const portionCheck = {
  en:'Please confirm the number of pieces per basket with the restaurant.',
  zh:'请向门店确认每屉的数量。', ja:'1せいろの個数は店舗にご確認ください。', ko:'한 찜기당 수량은 매장에 확인해 주세요.',
  de:'Bitte fragen Sie im Restaurant nach der Stückzahl pro Korb.',
  fr:'Veuillez confirmer le nombre de pièces par panier auprès du restaurant.',
  es:'Consulte con el restaurante cuántas unidades contiene cada cesta.',
  ru:'Уточните количество штук в корзинке в ресторане.',
};
export function serving(p) {
  return p?.category === 'shaomai' ? t(p.slug === 'shaomai-crab' ? basket : standard) : '';
}
export function unitLabel(p, price = p.price) {
  if (!serving(p)) return yuan(price);
  const lang = document.documentElement.lang.split('-')[0];
  if (p.slug === 'shaomai-crab') {
    return ['zh','ja','ko'].includes(lang) ? serving(p)+' '+yuan(price) : yuan(price)+' '+serving(p);
  }
  return yuan(price) + (lang === 'zh' ? '，' : lang === 'ja' ? '、' : ', ') + serving(p);
}
