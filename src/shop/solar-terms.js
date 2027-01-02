// Beijing civil days. Source: Hong Kong Observatory calendar tables.
// https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2026e.pdf
// https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2027e.pdf
export const terms = '小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ');
export const english = [
  'Minor Cold', 'Major Cold', 'Beginning of Spring', 'Rain Water', 'Awakening of Insects', 'Spring Equinox',
  'Clear and Bright', 'Grain Rain', 'Beginning of Summer', 'Grain Buds', 'Grain in Ear', 'Summer Solstice',
  'Minor Heat', 'Major Heat', 'Beginning of Autumn', 'End of Heat', 'White Dew', 'Autumn Equinox',
  'Cold Dew', 'Frost Descent', 'Beginning of Winter', 'Minor Snow', 'Major Snow', 'Winter Solstice',
];
// 2028 through 2030 use the same Observatory series, files/2028e.pdf through files/2030e.pdf.
const days = {
  2026: [105,120,204,218,305,320,405,420,505,521,605,621,707,723,807,823,907,923,1008,1023,1107,1122,1207,1222],
  2027: [105,120,204,219,306,321,405,420,506,521,606,621,707,723,808,823,908,923,1008,1023,1107,1122,1207,1222],
  2028: [106,120,204,219,305,320,404,419,505,520,605,621,706,722,807,822,907,922,1008,1023,1107,1122,1206,1221],
  2029: [105,120,203,218,305,320,404,420,505,521,605,621,707,722,807,823,907,923,1008,1023,1107,1122,1207,1221],
  2030: [105,120,204,218,305,320,405,420,505,521,605,621,707,723,807,823,907,923,1008,1023,1107,1122,1207,1222],
};

export function term(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  if (!days[year] || !month || !day) return -1;
  const i = days[year].findLastIndex(start => start <= month * 100 + day);
  return i < 0 ? 23 : i; // First days of January still belong to the December solstice.
}
