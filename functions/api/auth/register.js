/* POST /api/auth/register — verify the email code, record consent, create the
 * account, start a session. */
import { hashPassword, createSession, sessionCookie, uuid, emailOK, passwordOK, verifyCode, json, POLICY_VERSION, verifyTurnstile } from '../../../src/server/auth-lib.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'server_unconfigured' }, 500);
  let body; try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const first = String(body.first || '').trim().slice(0, 100);
  const last = String(body.last || '').trim().slice(0, 100);
  const phone = String(body.phone || '').trim().slice(0, 40);
  const news = body.news ? 1 : 0;
  const code = String(body.code || '').trim();

  if (!emailOK(email)) return json({ error: 'invalid_email' }, 400);
  if (!first || !last) return json({ error: 'name_required' }, 400);
  if (!passwordOK(password)) return json({ error: 'weak_password' }, 400);
  if (!body.consent) return json({ error: 'consent_required' }, 400);      // PIPL: explicit consent
  const ts = await verifyTurnstile(env, body.turnstile, request.headers.get('CF-Connecting-IP'));
  if (!ts.ok) return json({ error: 'captcha' }, 403);
  if (!(await verifyCode(env, email, code, 'verify'))) return json({ error: 'bad_code' }, 400);

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) return json({ error: 'email_taken' }, 409);

  const { salt, hash, iter } = await hashPassword(password);
  const id = uuid(); const now = Date.now();
  try {
    await env.DB.prepare(
      'INSERT INTO users (id,email,first_name,last_name,phone,pw_salt,pw_hash,pw_iter,news,created_at,consent_at,consent_ver,email_verified) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)')
      .bind(id, email, first, last, phone, salt, hash, iter, news, now, now, POLICY_VERSION).run();
  } catch (e) {
    // two registrations racing on the same email: the UNIQUE index wins — answer 409, not 500
    if (/UNIQUE/i.test(String(e && e.message))) return json({ error: 'email_taken' }, 409);
    throw e;
  }

  const sess = await createSession(env, id);
  return json({ user: { email, first, last, phone, news: !!news } }, 200, { 'Set-Cookie': sessionCookie(sess.id) });
}
