/* POST /api/auth/check — does an account exist for this email? Lets the page
 * branch to Sign-in vs Create (like Miu Miu's email step). */
import { emailOK, json, verifyTurnstile } from '../../../src/server/auth-lib.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ exists: false });
  let body; try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  if (!emailOK(email)) return json({ error: 'invalid_email' }, 400);
  const ts = await verifyTurnstile(env, body.turnstile, request.headers.get('CF-Connecting-IP'));
  if (!ts.ok) return json({ error: 'captcha' }, 403);
  const u = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  return json({ exists: !!u });
}
