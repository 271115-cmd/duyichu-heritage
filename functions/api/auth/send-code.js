/* POST /api/auth/send-code — email a 6-digit verification code for signup.
 * If email delivery isn't configured yet (no domain), returns demo:true + the code
 * so the page can show it (the flow still works end-to-end as a demo). */
import { genCode, storeCode, sendEmailCode, emailOK, json, verifyTurnstile } from '../../../src/server/auth-lib.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'server_unconfigured' }, 500);
  let body; try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  if (!emailOK(email)) return json({ error: 'invalid_email' }, 400);
  const ts = await verifyTurnstile(env, body.turnstile, request.headers.get('CF-Connecting-IP'));
  if (!ts.ok) return json({ error: 'captcha' }, 403);

  // No email delivery configured (and not local dev): answer uniformly BEFORE any lookup or
  // write — no code is stored, and account existence isn't revealed. (Cloudflare's edge
  // answers 403 to a spoofed Host header, so localDev never matches on the deployed host.)
  const localDev = ['localhost', '127.0.0.1'].includes(new URL(request.url).hostname);
  const mailReady = !!(env.EMAIL && env.EMAIL_FROM);
  if (!mailReady && !localDev) return json({ sent: false, demo: false });

  const taken = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (taken) return json({ error: 'email_taken' }, 409);   // sign in instead

  const code = genCode();
  await storeCode(env, email, code, 'verify');
  const r = await sendEmailCode(env, email, code, 'verify');
  // SECURITY: the verification code is only surfaced in the response on LOCAL DEV.
  // On a deployed host it must be delivered by email and never returned — otherwise
  // anyone could "verify" an address they don't control.
  if (localDev && r.demo) return json({ sent: false, demo: true, code });
  return json({ sent: r.sent === true, demo: false });
}
