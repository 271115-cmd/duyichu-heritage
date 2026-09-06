/* POST /api/auth/login — verify credentials, start a session. */
import { verifyPassword, hashPassword, createSession, sessionCookie, emailOK, json, verifyTurnstile } from '../../../src/server/auth-lib.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'server_unconfigured' }, 500);
  let body; try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!emailOK(email) || !password) return json({ error: 'invalid' }, 400);
  const ts = await verifyTurnstile(env, body.turnstile, request.headers.get('CF-Connecting-IP'));
  if (!ts.ok) return json({ error: 'captcha' }, 403);

  const u = await env.DB.prepare(
    'SELECT id,email,first_name,last_name,phone,news,pw_salt,pw_hash,pw_iter FROM users WHERE email = ?').bind(email).first();
  // generic message either way (don't reveal which part failed)
  if (!u) {
    await hashPassword(password);   // burn the same PBKDF2 cost so timing doesn't reveal unknown emails
    return json({ error: 'invalid_credentials' }, 401);
  }
  if (!(await verifyPassword(password, u.pw_salt, u.pw_hash, u.pw_iter))) {
    return json({ error: 'invalid_credentials' }, 401);
  }
  const sess = await createSession(env, u.id);
  return json({ user: { email: u.email, first: u.first_name, last: u.last_name, phone: u.phone, news: !!u.news } },
    200, { 'Set-Cookie': sessionCookie(sess.id) });
}
