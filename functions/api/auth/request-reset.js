/* POST /api/auth/request-reset — email a password-reset code (if the account exists).
 * Uniform answers so account existence is never revealed:
 *   · email delivery not configured (and not local dev) → {sent:false, demo:false} for EVERY
 *     address, before any lookup — the page then says reset isn't available yet (honest,
 *     instead of the old "code sent" that never arrived);
 *   · otherwise → {sent:true} whether or not the account exists.
 * In local dev (no email) the code is returned so the flow can be exercised. */
import { genCode, storeCode, sendEmailCode, emailOK, json, verifyTurnstile } from '../../../src/server/auth-lib.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'server_unconfigured' }, 500);
  let body; try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  if (!emailOK(email)) return json({ error: 'invalid_email' }, 400);
  const ts = await verifyTurnstile(env, body.turnstile, request.headers.get('CF-Connecting-IP'));
  if (!ts.ok) return json({ error: 'captcha' }, 403);

  // SECURITY: a reset code may only ever be surfaced in the response on LOCAL DEV.
  // (Cloudflare's edge answers 403 to a spoofed Host header, so this never matches on
  // the deployed host — but it is still the only place the code may be returned.)
  const localDev = ['localhost', '127.0.0.1'].includes(new URL(request.url).hostname);
  const mailReady = !!(env.EMAIL && env.EMAIL_FROM);
  if (!mailReady && !localDev) return json({ sent: false, demo: false });   // uniform: no lookup yet

  const user = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (!user) return json({ sent: true });                  // don't reveal non-existence

  const code = genCode();
  await storeCode(env, email, code, 'reset');
  const r = await sendEmailCode(env, email, code, 'reset');
  if (localDev && r.demo) return json({ sent: false, demo: true, code });
  return json({ sent: true });
}
