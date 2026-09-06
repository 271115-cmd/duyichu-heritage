/* POST /api/auth/reset — set a new password using a reset code. Invalidates all
 * existing sessions for that account. */
import { verifyCode, passwordOK, hashPassword, emailOK, json, verifyTurnstile } from '../../../src/server/auth-lib.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'server_unconfigured' }, 500);
  let body; try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  const code = String(body.code || '').trim();
  const password = String(body.password || '');
  if (!emailOK(email)) return json({ error: 'invalid_email' }, 400);
  if (!passwordOK(password)) return json({ error: 'weak_password' }, 400);
  const ts = await verifyTurnstile(env, body.turnstile, request.headers.get('CF-Connecting-IP'));
  if (!ts.ok) return json({ error: 'captcha' }, 403);
  if (!(await verifyCode(env, email, code, 'reset'))) return json({ error: 'bad_code' }, 400);

  const user = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (!user) return json({ error: 'bad_code' }, 400);
  const { salt, hash, iter } = await hashPassword(password);
  await env.DB.prepare('UPDATE users SET pw_salt=?, pw_hash=?, pw_iter=? WHERE id=?').bind(salt, hash, iter, user.id).run();
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run();   // sign out everywhere
  return json({ ok: true });
}
