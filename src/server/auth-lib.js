/* server/auth-lib.js — shared auth helpers for the Cloudflare Pages Functions
 * (bundled into functions/api/auth/*). Runs on the Workers runtime, so it uses
 * Web Crypto (crypto.subtle) — no Node APIs, no npm deps.
 *
 * Security model:
 *  · Passwords → PBKDF2-SHA256 with a per-user 16-byte random salt (stored as hex).
 *    The plaintext is received over HTTPS, hashed, and discarded — never stored.
 *  · Sessions → an opaque 32-byte random token, stored in D1 with an expiry, sent
 *    as an HttpOnly + Secure + SameSite=Lax cookie (same-origin /api → cookies work).
 */

export const SESSION_COOKIE = 'dyc_sess';
export const SESSION_DAYS = 30;
export const PBKDF2_ITER = 100000;

const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array((hex.match(/.{1,2}/g) || []).map((h) => parseInt(h, 16)));

export function uuid() { return crypto.randomUUID(); }
export function randomToken(bytes = 32) { return toHex(crypto.getRandomValues(new Uint8Array(bytes))); }

export async function hashPassword(password, iter = PBKDF2_ITER) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, iter);
  return { salt: toHex(salt), hash: toHex(hash), iter };
}
export async function verifyPassword(password, saltHex, hashHex, iter) {
  const hash = await pbkdf2(password, fromHex(saltHex), iter);
  return timingSafeEqual(toHex(hash), hashHex);
}
async function pbkdf2(password, saltBytes, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' }, key, 256);
  return new Uint8Array(bits);
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

/* ---- sessions ---- */
export async function createSession(env, userId) {
  const id = randomToken(32);
  const now = Date.now();
  const expires = now + SESSION_DAYS * 86400 * 1000;
  await env.DB.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?,?,?,?)')
    .bind(id, userId, now, expires).run();
  return { id, expires };
}
export async function getSessionUser(env, request) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.news, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ? LIMIT 1`).bind(token).first();
  if (!row) return null;
  if (row.expires_at < Date.now()) { await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(token).run(); return null; }
  return { id: row.id, email: row.email, first: row.first_name, last: row.last_name, phone: row.phone, news: !!row.news };
}
export async function destroySession(env, request) {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(token).run();
}

/* ---- cookies ---- */
export function sessionCookie(token) {
  const maxAge = SESSION_DAYS * 86400;
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}
export function clearedCookie() {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}
function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) { try { return decodeURIComponent(v.join('=')); } catch { return v.join('='); } }
  }
  return null;
}

/* ---- helpers ---- */
export const emailOK = (v) => typeof v === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
export const passwordOK = (v) => typeof v === 'string' && v.length >= 10 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v);
export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders } });
}
export function publicUser(u) { return { email: u.email, first: u.first, last: u.last, phone: u.phone, news: u.news }; }

/* ---- privacy consent (PIPL) ---- */
export const POLICY_VERSION = '2026-08';

/* ---- Turnstile (bot / brute-force / enumeration protection) ----
 * Verifies a Cloudflare Turnstile token server-side. INERT until configured:
 * with no TURNSTILE_SECRET set it skips (so the auth forms keep working before the
 * keys are added). Once TURNSTILE_SECRET is set, a missing/invalid token is rejected. */
export async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return { ok: true, skip: true };   // not configured → don't block
  if (!token || typeof token !== 'string') return { ok: false };
  try {
    const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
    if (ip) form.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const data = await res.json();
    return { ok: data.success === true };
  } catch { return { ok: false }; }
}

/* ---- email verification / password-reset codes ---- */
const sha256hex = async (s) => toHex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export function genCode() { return String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0'); }
export async function storeCode(env, email, code, purpose, ttlMs = 15 * 60 * 1000) {
  await env.DB.prepare('DELETE FROM email_codes WHERE email = ? AND purpose = ?').bind(email, purpose).run();
  const now = Date.now();
  await env.DB.prepare('INSERT INTO email_codes (id,email,code_hash,purpose,expires_at,attempts,created_at) VALUES (?,?,?,?,?,0,?)')
    .bind(uuid(), email, await sha256hex(code), purpose, now + ttlMs, now).run();
}
export async function verifyCode(env, email, code, purpose) {
  const row = await env.DB.prepare(
    'SELECT id, code_hash, expires_at, attempts FROM email_codes WHERE email = ? AND purpose = ? ORDER BY created_at DESC LIMIT 1')
    .bind(email, purpose).first();
  if (!row) return false;
  if (row.expires_at < Date.now() || row.attempts >= 5) { await env.DB.prepare('DELETE FROM email_codes WHERE id = ?').bind(row.id).run(); return false; }
  if (timingSafeEqual(row.code_hash, await sha256hex(String(code || '')))) {
    await env.DB.prepare('DELETE FROM email_codes WHERE id = ?').bind(row.id).run();
    return true;
  }
  await env.DB.prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?').bind(row.id).run();
  return false;
}
/* Send the code by email if the Email binding + a verified from-address are set;
 * otherwise return demo:true + the code so the page can show it (no domain yet). */
export async function sendEmailCode(env, email, code, purpose) {
  const subject = purpose === 'reset' ? '都一处 Duyichu — password reset code' : '都一处 Duyichu — your verification code';
  const line = purpose === 'reset'
    ? 'Use this code to reset your 都一处 Duyichu password'
    : 'Use this code to verify your email and finish creating your 都一处 Duyichu account';
  if (env.EMAIL && env.EMAIL_FROM) {
    try {
      await env.EMAIL.send({
        to: email, from: { email: env.EMAIL_FROM, name: '都一处 Duyichu' }, subject,
        text: `${line}:\n\n    ${code}\n\nThe code expires in 15 minutes. If you didn't request it, you can ignore this email.`,
        html: `<div style="font-family:Helvetica,Arial,sans-serif;color:#1a140e"><p>${line}:</p>`
            + `<p style="font-size:26px;letter-spacing:6px;font-weight:700;margin:18px 0">${code}</p>`
            + `<p style="color:#666;font-size:13px">The code expires in 15 minutes. If you didn't request it, you can ignore this email.</p></div>`,
      });
      return { sent: true };
    } catch (e) { return { sent: false, error: 'send_failed' }; }
  }
  return { sent: false, demo: true, code };
}
