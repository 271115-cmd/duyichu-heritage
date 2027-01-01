/* ============================================================
   cinema/captions.js — the ONE caption system shared by film + tour.

   Two render paths:
   · /scene (L1): static PRERENDERED .cap figures exist in the HTML — we only
     REVEAL them by id (class toggle; never inject text → SEO stays server-rendered).
   · standalone/harness (no figure with that id): synthesize a heritage-minimal
     caption CARD from the supplied `texts` map (title + one line, fade in ~0.6s
     at gaze-lock, fade out on release/beat end).

   Plus: the compact hotspot PROMPT button for tour, and ONE
   role="status" aria-live="polite" region announcing DWELL captions only.
   ============================================================ */

const CSS = `
.cin-cap-card{position:fixed;left:50%;bottom:max(38px, env(safe-area-inset-bottom, 38px));
  transform:translateX(-50%) translateY(10px);max-width:min(520px,86vw);padding:15px 26px 13px;
  background:rgba(15,10,6,.87);border:1px solid rgba(212,175,55,.26);border-radius:2px;
  color:#efe6d2;text-align:center;z-index:90;pointer-events:none;opacity:0;
  font-family:'Noto Serif SC','Songti SC','STSong',serif;
  transition:opacity .6s ease,transform .6s ease;}
.cin-cap-card.cin-on{opacity:1;transform:translateX(-50%) translateY(0);}
.cin-cap-card .t{font-size:17px;letter-spacing:.18em;}
.cin-cap-card .l{font-size:13px;line-height:1.75;letter-spacing:.06em;opacity:.82;margin-top:7px;}
.cin-cap-card .e{font-size:10px;letter-spacing:.22em;text-transform:uppercase;opacity:.5;margin-top:8px;
  font-family:'Space Grotesk',system-ui,sans-serif;}
.cin-prompt{position:fixed;left:50%;bottom:max(96px, env(safe-area-inset-bottom, 96px));
  transform:translateX(-50%);padding:9px 18px;background:rgba(15,10,6,.82);
  border:1px solid rgba(212,175,55,.22);border-radius:2px;color:#efe6d2;z-index:90;
  pointer-events:none;opacity:0;transition:opacity .35s ease;white-space:normal;
  font-family:'Noto Serif SC','Songti SC',serif;font-size:13px;letter-spacing:.12em;}
.cin-prompt.cin-on{opacity:1;pointer-events:auto;cursor:pointer;touch-action:manipulation;
  min-height:44px;width:max-content;max-width:92vw;}
.cin-prompt:focus-visible{outline:2px solid #efe6d2;outline-offset:3px;}
.cin-prompt .k{white-space:nowrap;text-decoration:underline;text-underline-offset:3px;
  opacity:.95;margin-left:.9em;font-size:12px;}
.cin-hint{position:fixed;left:50%;top:max(24px, env(safe-area-inset-top, 24px));
  transform:translateX(-50%);padding:9px 18px;background:rgba(15,10,6,.82);
  border:1px solid rgba(212,175,55,.22);border-radius:2px;color:#efe6d2;z-index:91;
  pointer-events:none;opacity:0;transition:opacity .35s ease;max-width:min(560px,90vw);
  text-align:center;font-family:'Noto Serif SC','Songti SC',serif;font-size:13px;letter-spacing:.06em;}
.cin-hint.cin-on{opacity:1;}
.cin-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}
@media (prefers-reduced-motion: reduce){.cin-cap-card,.cin-prompt,.cin-hint{transition:opacity .2s linear;transform:translateX(-50%);}}`;

export function createCaptions({ reduce = false, texts = {} } = {}) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const card = document.createElement('div');
  card.className = 'cin-cap-card';
  card.setAttribute('aria-hidden', 'true');          // the aria-live region is the SR channel (no double announce)
  document.body.appendChild(card);

  const prompt = document.createElement('button');
  prompt.type = 'button';
  prompt.className = 'cin-prompt';
  prompt.hidden = true;
  document.body.appendChild(prompt);

  const hint = document.createElement('div');        // transient control hint (top-center; pointer-lock fallback)
  hint.className = 'cin-hint';
  hint.setAttribute('aria-hidden', 'true');          // the live region carries it to AT (no double announce)
  document.body.appendChild(hint);

  const live = document.createElement('div');        // ONE polite region; DWELL captions + tour focus/activation
  live.className = 'cin-sr';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  document.body.appendChild(live);

  let curId = null, curFigure = null, hideT = 0, hintT = 0;

  function showFigure(fig) { fig.classList.add('cap-on'); curFigure = fig; }
  function hideFigure() { if (curFigure) { curFigure.classList.remove('cap-on'); curFigure = null; } }

  function renderCard(t) {
    card.innerHTML = '';
    const tt = document.createElement('div'); tt.className = 't'; tt.lang = 'zh-Hant'; tt.textContent = t.title_cn || ''; card.appendChild(tt);
    if (t.line_cn) { const l = document.createElement('div'); l.className = 'l'; l.lang = 'zh-Hans'; l.textContent = t.line_cn; card.appendChild(l); }
    if (t.title_en || t.line_en) { const e = document.createElement('div'); e.className = 'e'; e.textContent = t.line_en || t.title_en; card.appendChild(e); }
  }

  // one polite-region writer. Alternates an invisible suffix so an IDENTICAL consecutive message
  // (e.g. re-focusing the same hotspot) is still a content change → still announced.
  let liveToggle = false;
  function say(msg) {
    if (!msg) return;
    liveToggle = !liveToggle;
    live.textContent = liveToggle ? msg : msg + '​';
  }

  return {
    // announce(msg) — push arbitrary text to the aria-live channel (tour hotspot focus/activation,
    // the pointer-lock keyboard fallback). Task-2b: the SR channel is no longer DWELL-captions-only.
    announce(msg) { say(msg); },
    // hint(msg, ms) — a transient top-center control chip for sighted users (also spoken to AT).
    hint(msg, ms = 4200) {
      clearTimeout(hintT);
      if (!msg) { hint.classList.remove('cin-on'); return; }
      hint.textContent = msg; hint.classList.add('cin-on');
      hintT = setTimeout(() => hint.classList.remove('cin-on'), ms);
      say(msg);
    },
    // set({id, dwell}) — id null/undefined hides. Static figure wins; else synthesized card from texts.
    set(payload) {
      const id = payload && payload.id;
      if (id === curId) return;
      curId = id;
      clearTimeout(hideT);
      hideFigure();
      if (!id) { card.classList.remove('cin-on'); return; }
      const fig = document.getElementById(id);
      if (fig && fig.classList.contains('cap')) { card.classList.remove('cin-on'); showFigure(fig); }
      else if (texts[id]) { renderCard(texts[id]); card.classList.add('cin-on'); }
      else { card.classList.remove('cin-on'); }
      // announce DWELL captions (the loud/quiet rhythm: quiet beats stay silent)
      if (payload.dwell && texts[id]) say(`${texts[id].title_cn}。${texts[id].line_cn || ''}`);
    },
    prompt(title, action, activate) {
      prompt.hidden = !title;
      prompt.classList.toggle('cin-on', !!title);
      prompt.onclick = title ? activate : null;
      if (!title) return;
      const name = document.createElement('span');
      name.lang = 'zh-Hant';
      name.textContent = title;
      const label = document.createElement('span');
      label.className = 'k';
      label.textContent = action;
      prompt.replaceChildren(name, label);
    },
    dispose() { clearTimeout(hideT); clearTimeout(hintT); hideFigure(); style.remove(); card.remove(); prompt.remove(); hint.remove(); live.remove(); },
  };
}
