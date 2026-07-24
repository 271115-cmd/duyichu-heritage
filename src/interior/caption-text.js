/* ============================================================
   interior/caption-text.js — the caption DATA (and THE data handoff table to L1,
   who owns scene.html where the static .cap figures render).

   VERBATIM-HEROES POLICY (binding): every line below was pulled from
   refs/duyichu-interior-detail-bible.md with its CONTRADICTIONS-OVERRIDE applied —
   only UNCONTESTED lines. Unresolved glyphs (the 郭沫若 seal) are NEVER invented;
   where no uncontested line exists the card shows the title only.
   Sources: bible §140 (signboard) · §71+ADDENDUM §B (Qianlong scroll; founding year
   1738 = 乾隆三年 per CORRECTIONS-OVERRIDE §14) · §97–98 (lanterns) · §84+§431
   (scroll wall) · §54–55 (eave gateway). Tour-only titles = the plan's cutscene list.
   ============================================================ */

export const CAPTION_TEXT = {
  // ── the five film hero captions ──
  'cap-jinzipian':  { title_cn: '金字匾 · 郭沫若題', title_en: 'The gilt signboard · Guo Moruo',
                      line_cn: '黑漆地，赤漆邊，四字鎏金' },
  'cap-zuxianxiang':{ title_cn: '祖龕 · 乾隆御影', title_en: 'The ancestral scroll · Qianlong',
                      line_cn: '乾隆帝，黄绫裱，冬朝冠，龙袍補子' },
  'cap-gongdeng':   { title_cn: '宮燈 · 工筆花鳥', title_en: 'Palace lanterns',
                      line_cn: '六面冰裂紋，紅絲結，白鼓燈' },
  'cap-zihua':      { title_cn: '花窗 · 字畫', title_en: 'The lattice & scroll wall',
                      line_cn: '四軸豎軸，工筆花鳥，絹地紅印' },
  'cap-baoxiang':   { title_cn: '垂花門 · 院中院', title_en: 'A courtyard within the courtyard',
                      line_cn: '小青瓦，灰瓦當，紅木柱' },
  // ── tour-only cutscene cards (plan-authored titles; verbatim lines pending — title-only, never invented) ──
  'cap-mennei':     { title_cn: '門內 · 一條脊線', title_en: 'One store, one place — since 1738' },
  'cap-mingdang':   { title_cn: '明檔 · 蒸汽與燈', title_en: 'Steam and lantern light' },
  'cap-hutou':      { title_cn: '虎頭匾 · 真跡', title_en: 'The tiger-head board, the original' },
  'cap-linchuang':  { title_cn: '臨窗一席 · 老宋', title_en: 'A seat by the window' },
  // 中柱 · 紅匾 — the central column's red board gets its OWN card (was borrowing cap-jinzipian, the
  //   neighbouring signboard's, so two 1F discs told one story). Tour-only → title-only, never invented.
  'cap-zhongzhu':   { title_cn: '中柱 · 紅匾', title_en: 'The central column · its red board' },
  // 肇建 · 乾隆三年 — the 1738 founding wall (gilt niches + incised founding-story marble), a 2F highlight
  //   the film walks past. 乾隆三年 = the third year of the Qianlong reign = 1738 (bible §14 CORRECTIONS).
  'cap-founding':   { title_cn: '肇建 · 乾隆三年', title_en: 'Founded in 1738 — the third year of Qianlong' },
  // ── R2 · the three 1F picture-surface stops. ALL title-only (no line_cn) per the VERBATIM-HEROES POLICY:
  //   the storefront glazing (§39/§49) and the left menu/light-well wall (§43) are English-only in the bible,
  //   and the right feature wall's substrate is explicitly CONTESTED (§116-118 "Sources diverge … confirm"),
  //   so none carries a clean uncontested 中文 line — never invented. Titles are plan-authored (allowed). ──
  'cap-linjie':     { title_cn: '臨街玻璃 · 內暖外涼', title_en: 'Street-facing glass · warm within, cool without' },
  // 花鳥四屏 — rooms rebuilt the LEFT wall as a flagship row of four vertical 工筆花鳥 国画 (兰竹 · 荷 · 花鳥 ·
  //   水仙) + flanking calligraphy scrolls + 团花 roundels + the 中华老字号 certificate & B/W shop photos to the
  //   left (bible §101-102 + §43). The hotspot frames the painting row → the caption names it (title-only).
  'cap-reception':  { title_cn: '花鳥四屏 · 字畫牆', title_en: 'Four bird-and-flower panels · the picture wall' },
  'cap-featurewall':{ title_cn: '烏石金匾 · 珠玉之壁', title_en: 'Black gloss, gilt board — the jewel-box wall' },
};
