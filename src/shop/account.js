/* shop/account.js — the account page (after Miu Miu's login-register):
 *   1  "Enter your email" → Next            (benefits shown)
 *   2a "Create your account" — email verification code + register form + REQUIRED
 *       privacy consent (benefits removed)
 *   2b "Enter your password" for a returning email  (+ "Forgot password?")
 *   2c "Reset your password" — reset code + new password
 *   → a signed-in dashboard with "Delete my account".
 *
 * Talks to the real Cloudflare Pages Functions at /api/auth/* (D1 + PBKDF2 hashes +
 * session cookies + email codes). The password is hashed server-side and never kept
 * in the browser. Where email delivery isn't configured yet, the code endpoints
 * return the code so the page shows it ("demo" mode) — the flow still works. Where
 * the whole API isn't present (the vite dev server), it falls back to a localStorage
 * mock so the UI still works. */
import { saved } from './saved.js';
import { cart } from './cart.js';

const L = (en, zh) => ((document.documentElement.lang || 'en').split('-')[0] === 'zh' ? zh : en);
const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
const KEY = 'duyichu_account', DIR = 'duyichu_accounts';
const emailOK = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const passOK = (v) => v.length >= 10 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v);
const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } };
const stash = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let demo = false;
// the localStorage demo fallback is for LOCAL dev only (the vite server has no
// Functions). On the real site we fail closed — never show an insecure mock login
// if the API hiccups; surface an error instead.
const canDemo = () => location.hostname === 'localhost' || location.hostname === '127.0.0.1';

// Turnstile (bot / brute-force / enumeration protection). INERT until a sitekey is set
// in <meta name="turnstile-sitekey"> AND TURNSTILE_SECRET is set on the server: with no
// sitekey no widget renders and an empty token is sent, which the server skips.
const TS_SITEKEY = (document.querySelector('meta[name="turnstile-sitekey"]') || {}).content || '';
let _tsReady = false; const _tsQueue = [];
if (TS_SITEKEY) window.onloadTurnstileCallback = () => { _tsReady = true; _tsQueue.forEach((f) => f()); _tsQueue.length = 0; };
function ensureTsScript(cb) {
  if (!TS_SITEKEY) return; if (_tsReady) return cb(); _tsQueue.push(cb);
  if (!document.getElementById('cf-ts-script')) {
    const s = document.createElement('script'); s.id = 'cf-ts-script';
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback&render=explicit';
    s.async = true; s.defer = true; document.head.append(s);
  }
}
function mountTurnstile(container) {
  if (!TS_SITEKEY) return () => '';
  const holder = el('div', 'acct-turnstile'); container.append(holder);
  let widgetId = null;
  ensureTsScript(() => { if (window.turnstile && widgetId === null) { try { widgetId = window.turnstile.render(holder, { sitekey: TS_SITEKEY }); } catch {} } });
  return () => { try { return (window.turnstile && widgetId !== null) ? (window.turnstile.getResponse(widgetId) || '') : ''; } catch { return ''; } };
}
async function api(path, method, body) {
  const res = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: body ? JSON.stringify(body) : undefined });
  const ct = res.headers.get('Content-Type') || '';
  if (!ct.includes('application/json')) throw new Error('no-api');
  return { status: res.status, data: await res.json() };
}
async function opCheck(email, turnstile) {
  if (demo) return !!load(DIR, {})[email];
  try { const r = await api('/api/auth/check', 'POST', { email, turnstile });
    if (r.status === 403) return { error: 'captcha' };
    if (r.status !== 200) return { error: r.data.error || 'server_error' };   // an error is NOT "no account"
    return !!r.data.exists; }
  catch { if (!canDemo()) return { error: 'server_error' }; demo = true; return !!load(DIR, {})[email]; }
}
async function opSendCode(email, turnstile) {
  if (demo) return { demo: true, skip: true };
  try { const r = await api('/api/auth/send-code', 'POST', { email, turnstile });
    if (r.status === 409) return { error: 'email_taken' };
    if (r.status === 403) return { error: 'captcha' };
    if (r.status !== 200) return { error: r.data.error || 'server_error' };
    return r.data; }
  catch { if (!canDemo()) return { error: 'server_error' }; demo = true; return { demo: true, skip: true }; }
}
async function opRegister(p) {
  if (demo) { const dir = load(DIR, {}); dir[p.email] = { first: p.first, last: p.last, phone: p.phone }; stash(DIR, dir);
    const u = { email: p.email, first: p.first, last: p.last, phone: p.phone, news: p.news }; stash(KEY, u); return { ok: true, user: u }; }
  try { const r = await api('/api/auth/register', 'POST', p);
    return r.status === 200 ? { ok: true, user: r.data.user } : { ok: false, error: r.data.error }; }
  catch { if (!canDemo()) return { ok: false, error: 'server_error' }; demo = true; return opRegister(p); }
}
async function opLogin(email, password, turnstile) {
  if (demo) { const d = load(DIR, {})[email]; if (!d) return { ok: false, error: 'invalid_credentials' };
    const u = { email, first: d.first, last: d.last, phone: d.phone }; stash(KEY, u); return { ok: true, user: u }; }
  try { const r = await api('/api/auth/login', 'POST', { email, password, turnstile });
    return r.status === 200 ? { ok: true, user: r.data.user } : { ok: false, error: r.data.error }; }
  catch { if (!canDemo()) return { ok: false, error: 'server_error' }; demo = true; return opLogin(email, password); }
}
async function opRequestReset(email, turnstile) {
  if (demo) return { demo: true, skip: true };
  try { const r = await api('/api/auth/request-reset', 'POST', { email, turnstile });
    if (r.status === 403) return { error: 'captcha' };
    if (r.status !== 200) return { error: r.data.error || 'server_error' };
    return r.data; }
  catch { if (!canDemo()) return { skip: true }; demo = true; return { demo: true, skip: true }; }
}
async function opReset(email, code, password, turnstile) {
  if (demo) return { ok: true };
  try { const r = await api('/api/auth/reset', 'POST', { email, code, password, turnstile });
    return r.status === 200 ? { ok: true } : { ok: false, error: r.data.error }; }
  catch { if (!canDemo()) return { ok: false, error: 'server_error' }; demo = true; return { ok: true }; }
}
async function opLogout() {
  let ok = true;
  if (!demo) { try { const r = await api('/api/auth/logout', 'POST'); ok = r.status === 200; } catch { ok = canDemo(); demo = ok; } }
  try { localStorage.removeItem(KEY); } catch {}
  return ok;
}
async function opDelete() {
  // PIPL: only report "deleted" when the server actually did it (a 401/500 used to look like success)
  let ok = true;
  if (!demo) { try { const r = await api('/api/auth/delete', 'POST'); ok = r.status === 200; } catch { ok = canDemo(); demo = ok; } }
  if (ok) { try { localStorage.removeItem(KEY); } catch {} }
  return ok;
}
async function opMe() { try { const r = await api('/api/auth/me', 'GET'); return r.data.user; } catch { if (!canDemo()) return null; demo = true; return load(KEY, null); } }

const BENEFITS = [
  ['<path d="M3 7h11v7H3zM14 10h4l3 3v1h-7z"/><circle cx="7" cy="17" r="1.6"/><circle cx="17.5" cy="17" r="1.6"/>', 'Track your gift orders and delivery status.', '追踪礼盒订单与配送状态。'],
  ['<path d="M12 20.5C7 16 4 13.3 4 9.9 4 7.6 5.8 5.8 8 5.8c1.4 0 2.8.7 3.6 1.9l.4.6.4-.6C13.2 6.5 14.6 5.8 16 5.8c2.2 0 4 1.8 4 4.1 0 3.4-3 6.1-8 10.6z"/>', 'Keep a wishlist of your favourite dishes and gifts.', '收藏喜爱的菜品与礼盒。'],
  ['<rect x="3.5" y="5" width="17" height="16" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>', 'View and manage your table reservations.', '查看与管理您的订位。'],
  ['<path d="M4 5h16v11H9l-5 4z"/>', 'Personalised assistance from the house.', '门店为您提供专属服务。'],
  ['<path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 21l-4.9 2.6.9-5.5-4-3.9L9.5 8z"/>', 'Members-only seasonal previews and events.', '会员专享的时令预览与活动。'],
];
const ERR = {
  email_taken: ['That email is already registered — please sign in.', '该邮箱已注册——请登录。'],
  weak_password: ['Password doesn’t meet the requirements above.', '密码不符合上述要求。'],
  invalid_credentials: ['Email or password is incorrect.', '邮箱或密码不正确。'],
  bad_code: ['That code is incorrect or has expired.', '验证码不正确或已过期。'],
  consent_required: ['Please agree to the Privacy Policy to continue.', '请同意隐私政策后继续。'],
};
const errMsg = (c) => { const e = ERR[c]; return e ? L(e[0], e[1]) : L('Something went wrong. Please try again.', '出错了，请重试。'); };

export async function mountAccount() {
  const root = document.getElementById('acct-root');
  if (!root) return;
  let email = '';
  const clear = () => { root.textContent = ''; };
  const field = (labelTxt, type, ac) => {
    const row = el('div', 'acct-row');
    row.append(el('label', 'acct-label', labelTxt));
    const i = el('input', 'acct-input'); i.type = type; if (ac) i.autocomplete = ac; row.append(i);
    const err = el('p', 'acct-err'); row.append(err);
    return { row, input: i, err };
  };
  const emailBanner = () => {
    const b = el('div', 'acct-banner');
    b.append(el('span', 'acct-banner__email', email));
    const ed = el('button', 'acct-banner__edit'); ed.type = 'button'; ed.textContent = L('Edit', '修改');
    ed.addEventListener('click', showEmail); b.append(ed); return b;
  };
  const busy = (btn, on) => { btn.disabled = on; btn.style.opacity = on ? '.6' : ''; };
  const demoCode = (parent, code) => {
    if (!code) return;
    const d = el('div', 'acct-demo');
    d.append(el('b', null, L('Email delivery isn’t set up yet.', '邮件发送尚未配置。')));
    d.append(el('span', null, ' ' + L('For this demo, your code is', '本演示中，您的验证码为') + ' '));
    d.append(el('code', null, code));
    parent.append(d);
  };

  /* 1 — email */
  function showEmail() {
    clear();
    const wrap = el('div', 'acct');
    wrap.append(el('h1', null, L('Enter your email', '请输入邮箱')));
    const f = field(L('E-mail address', '电子邮箱'), 'email', 'email'); wrap.append(f.row);
    const tsToken = mountTurnstile(wrap);
    const next = el('button', 'ap-btn acct-next'); next.type = 'button'; next.textContent = L('Next', '下一步'); wrap.append(next);
    const benefits = el('div', 'acct-benefits');
    benefits.append(el('p', 'acct-benefits__lede', L('Enjoy a more personal experience with your account.', '登录后享受更贴心的体验。')));
    BENEFITS.forEach(([p, en, zh]) => { const r = el('div', 'acct-benefit'); r.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">${p}</svg>`; r.append(el('span', null, L(en, zh))); benefits.append(r); });
    wrap.append(benefits); root.append(wrap);
    const go = async () => {
      if (!emailOK(f.input.value)) { f.input.setAttribute('aria-invalid', 'true'); f.err.textContent = L('Please enter a valid email address.', '请输入有效的邮箱地址。'); f.input.focus(); return; }
      if (TS_SITEKEY && !tsToken()) { f.err.textContent = L('Please complete the verification.', '请完成人机验证。'); return; }
      email = f.input.value.trim().toLowerCase(); busy(next, true);
      const res = await opCheck(email, tsToken()); busy(next, false);
      if (res && typeof res === 'object') {   // server or captcha error — say so, don't guess "no account"
        f.err.textContent = res.error === 'captcha' ? L('Please complete the verification.', '请完成人机验证。') : errMsg(res.error);
        return;
      }
      if (res) showSignIn(); else showCreate();
    };
    next.addEventListener('click', go); f.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); f.input.focus();
  }

  /* 2a — create (verification code + form + REQUIRED consent; benefits removed) */
  async function showCreate() {
    clear();
    const wrap = el('div', 'acct');
    wrap.append(el('h1', null, L('Create your account', '创建账户')));
    wrap.append(el('p', 'acct-intro', L('Create your account for a personal experience — track gift orders, keep a wishlist, and manage your table reservations at 都一处.',
      '创建账户，享受专属体验——追踪礼盒订单、收藏心愿、管理在都一处的订位。')));
    wrap.append(emailBanner());
    root.append(wrap);

    // Request a verification code. Turnstile tokens are single-use and the email step already
    // spent one on /check, so once Turnstile is active this step shows its own widget + a
    // "Send code" button; with no sitekey (today) it sends immediately, as before.
    const afterCode = (codeInfo) => {
      if (codeInfo && codeInfo.error === 'email_taken') { showSignIn(); return; }
      let needCode = false;
      if (!demo) {
        const sent = codeInfo && (codeInfo.sent === true || (codeInfo.demo && codeInfo.code));
        if (sent) {
          needCode = true;
          wrap.append(el('p', 'acct-sent', L('We’ve sent a 6-digit verification code to your email.', '我们已向您的邮箱发送 6 位验证码。')));
          if (codeInfo.code) demoCode(wrap, codeInfo.code);   // local dev only — the server returns the code
        } else {
          // No code could be sent — email verification isn't wired on this host yet. Be honest
          // instead of showing a code field that can never be fulfilled (was a signup dead-end).
          wrap.append(el('p', 'acct-sent', L('Online sign-up isn’t available just yet — email verification is still being set up. You can create your account in-store, or contact us and we’ll help.',
            '在线注册暂未开放——邮箱验证仍在配置中。您可到店创建账户，或联系我们协助。')));
          wrap.append(makeAlt(L('Already have an account? ', '已有账户？'), L('Sign in', '登录'), showSignIn));
          return;
        }
      }
      buildCreateForm(wrap, needCode);
    };
    if (demo || !TS_SITEKEY) { afterCode(await opSendCode(email, '')); return; }
    const tsToken = mountTurnstile(wrap);
    const send = el('button', 'ap-btn acct-next'); send.type = 'button'; send.textContent = L('Send verification code', '发送验证码'); wrap.append(send);
    const sendErr = el('p', 'acct-err'); wrap.append(sendErr);
    send.addEventListener('click', async () => {
      if (!tsToken()) { sendErr.textContent = L('Please complete the verification.', '请完成人机验证。'); return; }
      busy(send, true); const info = await opSendCode(email, tsToken()); busy(send, false);
      if (info && info.error === 'captcha') { sendErr.textContent = L('Verification failed — please try again.', '人机验证未通过，请重试。'); return; }
      send.remove(); sendErr.remove(); const h = wrap.querySelector('.acct-turnstile'); if (h) h.remove();
      afterCode(info);
    });
  }

  /* 2a (continued) — the registration form itself */
  function buildCreateForm(wrap, needCode) {
    wrap.append(el('p', 'acct-mandatory', L('Mandatory fields *', '必填项 *')));

    let code = null;
    if (needCode) { code = field(L('Verification code *', '验证码 *'), 'text', 'one-time-code'); code.input.inputMode = 'numeric'; code.input.maxLength = 6; wrap.append(code.row); }
    const first = field(L('First name *', '名 *'), 'text', 'given-name');
    const last = field(L('Last name *', '姓 *'), 'text', 'family-name');
    const names = el('div', 'acct-two'); names.append(first.row, last.row); wrap.append(names);
    const phone = field(L('Phone number', '手机号'), 'tel', 'tel'); phone.input.placeholder = '+86'; wrap.append(phone.row);
    const pass = field(L('Password *', '密码 *'), 'password', 'new-password'); wrap.append(pass.row);
    wrap.append(el('p', 'acct-hint', L('At least 10 characters, with 1 uppercase, 1 lowercase, 1 number and 1 special character.',
      '至少 10 位，包含大写、小写字母、数字与特殊字符各一。')));

    // REQUIRED privacy consent (PIPL) + optional marketing
    const consent = el('label', 'acct-check');
    const cc = el('input'); cc.type = 'checkbox'; consent.append(cc);
    const cspan = el('span'); cspan.append(L('I agree to the ', '我已阅读并同意'));
    const pl = el('a', null, L('Privacy Policy', '《隐私政策》')); pl.href = '/privacy.html'; pl.target = '_blank'; pl.rel = 'noopener';
    cspan.append(pl, L(' and to 都一处 storing my account information. *', '，并同意都一处存储我的账户信息。*'));
    consent.append(cspan); wrap.append(consent);
    const news = el('label', 'acct-check');
    const nc = el('input'); nc.type = 'checkbox'; news.append(nc);
    news.append(el('span', null, L('I’d like to receive news and seasonal offers. You can unsubscribe anytime.', '我愿意接收资讯与时令优惠，可随时取消。')));
    wrap.append(news);

    const tsToken = mountTurnstile(wrap);
    const create = el('button', 'ap-btn acct-next'); create.type = 'button'; create.textContent = L('Create account', '创建账户'); wrap.append(create);
    const formErr = el('p', 'acct-err acct-formerr'); wrap.append(formErr);
    wrap.append(makeAlt(L('Already have an account? ', '已有账户？'), L('Sign in', '登录'), showSignIn));
    wrap.append(noteEl()); root.append(wrap);

    const submit = async () => {
      formErr.textContent = ''; let bad = null;
      const need = (fl, cond, msg) => { if (!cond) { fl.input.setAttribute('aria-invalid', 'true'); fl.err.textContent = msg; bad = bad || fl; } else { fl.input.removeAttribute('aria-invalid'); fl.err.textContent = ''; } };
      if (needCode) need(code, /^\d{6}$/.test(code.input.value.trim()), L('Enter the 6-digit code.', '请输入 6 位验证码。'));
      need(first, first.input.value.trim(), L('Please enter your first name.', '请输入名字。'));
      need(last, last.input.value.trim(), L('Please enter your last name.', '请输入姓氏。'));
      need(pass, passOK(pass.input.value), errMsg('weak_password'));
      if (bad) { bad.input.focus(); return; }
      if (!cc.checked) { formErr.textContent = errMsg('consent_required'); return; }
      if (TS_SITEKEY && !tsToken()) { formErr.textContent = L('Please complete the verification.', '请完成人机验证。'); return; }
      busy(create, true);
      const r = await opRegister({ email, password: pass.input.value, first: first.input.value.trim(), last: last.input.value.trim(), phone: phone.input.value.trim(), news: nc.checked, consent: true, code: needCode ? code.input.value.trim() : '', turnstile: tsToken() });
      pass.input.value = ''; busy(create, false);
      if (r.ok) showDashboard(r.user);
      else if (r.error === 'email_taken') showSignIn();
      else if (r.error === 'bad_code' && needCode) { code.input.setAttribute('aria-invalid', 'true'); code.err.textContent = errMsg('bad_code'); }
      else formErr.textContent = errMsg(r.error);
    };
    create.addEventListener('click', submit);
    (needCode ? code.input : first.input).focus();
  }

  /* 2b — sign in (+ forgot password) */
  function showSignIn(msg) {
    clear();
    const wrap = el('div', 'acct');
    wrap.append(el('h1', null, L('Enter your password', '请输入密码')));
    wrap.append(emailBanner());
    const pass = field(L('Password', '密码'), 'password', 'current-password'); wrap.append(pass.row);
    const tsToken = mountTurnstile(wrap);
    const signin = el('button', 'ap-btn acct-next'); signin.type = 'button'; signin.textContent = L('Sign in', '登录'); wrap.append(signin);
    wrap.append(makeAlt('', L('Forgot your password?', '忘记密码？'), () => startReset(tsToken())));
    wrap.append(makeAlt(L('New here? ', '第一次来？'), L('Create an account', '创建账户'), showCreate));
    wrap.append(noteEl()); root.append(wrap);
    const go = async () => {
      if (!pass.input.value) { pass.input.setAttribute('aria-invalid', 'true'); pass.err.textContent = L('Please enter your password.', '请输入密码。'); pass.input.focus(); return; }
      if (TS_SITEKEY && !tsToken()) { pass.err.textContent = L('Please complete the verification.', '请完成人机验证。'); return; }
      busy(signin, true);
      const r = await opLogin(email, pass.input.value, tsToken()); pass.input.value = ''; busy(signin, false);
      if (r.ok) showDashboard(r.user);
      else { pass.input.setAttribute('aria-invalid', 'true'); pass.err.textContent = errMsg(r.error); pass.input.focus(); }
    };
    signin.addEventListener('click', go); pass.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); pass.input.focus();
    if (typeof msg === 'string' && msg) pass.err.textContent = msg;
  }

  /* 2c — reset password */
  async function startReset(turnstile) {
    const info = await opRequestReset(email, turnstile || '');
    if (info && info.error === 'captcha') { showSignIn(L('Please complete the verification, then choose “Forgot your password?” again.', '请先完成人机验证，再点击“忘记密码？”。')); return; }
    showReset(info);
  }
  function showReset(info) {
    const code = info && info.code;
    clear();
    const wrap = el('div', 'acct');
    wrap.append(el('h1', null, L('Reset your password', '重置密码')));
    wrap.append(emailBanner());
    // Honest state: the server says it cannot send codes on this host (no email configured), or it errored.
    // Never show a code field that can't be fulfilled (the page used to claim "code sent").
    const unavailable = !demo && (!info || info.error || (info.sent === false && !code));
    if (unavailable) {
      wrap.append(el('p', 'acct-sent', info && info.error && info.error !== 'server_error'
        ? errMsg(info.error)
        : L('Password reset by email isn’t available just yet — it’s still being set up. Please contact us and we’ll help you regain access.',
            '邮件重置密码暂未开放——仍在配置中。请联系我们，我们将协助您恢复访问。')));
      wrap.append(makeAlt('', L('← Back to sign in', '← 返回登录'), showSignIn));
      root.append(wrap);
      return;
    }
    if (!demo) { wrap.append(el('p', 'acct-sent', L('If an account exists for this email, we’ve sent a reset code to it.', '若该邮箱存在账户，我们已发送重置验证码。'))); demoCode(wrap, code); }
    const cf = field(L('Reset code', '重置验证码'), 'text', 'one-time-code'); cf.input.inputMode = 'numeric'; cf.input.maxLength = 6; wrap.append(cf.row);
    const pass = field(L('New password', '新密码'), 'password', 'new-password'); wrap.append(pass.row);
    wrap.append(el('p', 'acct-hint', L('At least 10 characters, with 1 uppercase, 1 lowercase, 1 number and 1 special character.', '至少 10 位，包含大写、小写字母、数字与特殊字符各一。')));
    const tsToken = mountTurnstile(wrap);
    const go = el('button', 'ap-btn acct-next'); go.type = 'button'; go.textContent = L('Reset password', '重置密码'); wrap.append(go);
    const formErr = el('p', 'acct-err'); wrap.append(formErr);
    wrap.append(makeAlt('', L('← Back to sign in', '← 返回登录'), showSignIn));
    wrap.append(noteEl()); root.append(wrap);
    const submit = async () => {
      formErr.textContent = '';
      if (!demo && !/^\d{6}$/.test(cf.input.value.trim())) { cf.input.setAttribute('aria-invalid', 'true'); cf.err.textContent = L('Enter the 6-digit code.', '请输入 6 位验证码。'); return; }
      if (!passOK(pass.input.value)) { pass.input.setAttribute('aria-invalid', 'true'); pass.err.textContent = errMsg('weak_password'); return; }
      if (TS_SITEKEY && !tsToken()) { formErr.textContent = L('Please complete the verification.', '请完成人机验证。'); return; }
      busy(go, true);
      const r = await opReset(email, cf.input.value.trim(), pass.input.value, tsToken()); pass.input.value = ''; busy(go, false);
      if (r.ok) { clear(); const w = el('div', 'acct'); w.append(el('h1', null, L('Password updated', '密码已更新'))); w.append(el('p', 'acct-intro', L('Your password has been reset. Please sign in with your new password.', '密码已重置，请使用新密码登录。'))); const b = el('button', 'ap-btn'); b.type = 'button'; b.textContent = L('Sign in', '登录'); b.addEventListener('click', showSignIn); w.append(b); root.append(w); }
      else formErr.textContent = errMsg(r.error);
    };
    go.addEventListener('click', submit);
  }

  /* dashboard (+ delete account) */
  function showDashboard(sess, notice) {
    clear();
    const wrap = el('div', 'acct-dash');
    if (notice) wrap.append(el('p', 'acct-err acct-formerr', notice));
    const name = (sess.first || '').trim();
    wrap.append(el('h1', 'acct-hi', name ? L('Welcome back, ', '欢迎回来，') + name : L('Welcome back', '欢迎回来')));
    wrap.append(el('p', 'acct-email', sess.email));
    const cards = el('div', 'acct-cards');
    const card = (href, k, v) => { const a = el('a', 'acct-card'); a.href = href; a.append(el('div', 'acct-card__k', k), el('div', 'acct-card__v', v)); return a; };
    cards.append(
      card('/reserve.html', L('Reservations', '订位'), L('Book a table', '预订餐桌')),
      card('/wishlist.html', L('Wishlist', '心愿单'), (saved.count ? saved.count() : saved.list().length) + ' ' + L('saved', '收藏')),
      card('/bag.html', L('Shopping bag', '购物袋'), (cart.count() || 0) + ' ' + L('items', '件')),
    );
    wrap.append(cards);
    const acts = el('div', 'acct-acts');
    const out = el('button', 'acct-signout'); out.type = 'button'; out.textContent = L('Sign out', '退出登录');
    out.addEventListener('click', async () => { busy(out, true); const ok = await opLogout(); busy(out, false); if (ok) showEmail(); else showDashboard(sess, L('Sign-out didn’t go through. Please try again.', '退出未成功，请重试。')); });
    const del = el('button', 'acct-delete'); del.type = 'button'; del.textContent = L('Delete my account', '删除我的账户');
    del.addEventListener('click', () => confirmDelete(wrap, del, sess));
    acts.append(out, del); wrap.append(acts);
    root.append(wrap);
  }
  function confirmDelete(wrap, delBtn, sess) {
    if (wrap.querySelector('.acct-confirm')) return;
    const box = el('div', 'acct-confirm');
    box.append(el('p', null, L('Delete your account and all its data permanently? This can’t be undone.', '永久删除您的账户及全部数据？此操作无法撤销。')));
    const row = el('div', 'acct-confirm__btns');
    const yes = el('button', 'ap-btn'); yes.type = 'button'; yes.textContent = L('Yes, delete', '确认删除'); yes.style.background = '#a5241c';
    yes.addEventListener('click', async () => {
      busy(yes, true); const ok = await opDelete(); busy(yes, false);
      if (ok) showEmail();
      else { box.remove(); showDashboard(sess, L('We couldn’t delete your account just now — nothing was removed. Please try again or contact us.', '暂时无法删除您的账户——未删除任何数据。请重试或联系我们。')); }
    });
    const no = el('button', 'ap-btn ap-btn--ghost'); no.type = 'button'; no.textContent = L('Cancel', '取消');
    no.addEventListener('click', () => box.remove());
    row.append(yes, no); box.append(row); delBtn.after(box);
  }

  const makeAlt = (lead, linkTxt, onClick) => {
    const p = el('p', 'acct-alt'); if (lead) p.append(lead);
    const a = el('a', null, linkTxt); a.setAttribute('role', 'button'); a.tabIndex = 0;
    a.addEventListener('click', onClick); a.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } });
    p.append(a); return p;
  };
  const noteEl = () => el('p', 'acct-note', L('Your password is protected — hashed on our server, never stored in your browser.', '您的密码受保护——在服务器端加密处理，绝不保存在浏览器中。'));

  root.append(el('div', 'acct', L('Loading…', '加载中…')));
  const me = await opMe();
  if (me && me.email) showDashboard(me); else showEmail();
}
