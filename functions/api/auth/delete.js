/* POST /api/auth/delete — permanently delete the signed-in user's account and all
 * their data (PIPL right to erasure). Clears the session cookie. */
import { getSessionUser, clearedCookie, json } from '../../../src/server/auth-lib.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'server_unconfigured' }, 500);
  const u = await getSessionUser(env, request);
  if (!u) return json({ error: 'not_signed_in' }, 401);
  // one D1 batch (a single transaction): sessions + codes + the user go together or not at all
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id),
    env.DB.prepare('DELETE FROM email_codes WHERE email = ?').bind(u.email),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(u.id),
  ]);
  return json({ ok: true }, 200, { 'Set-Cookie': clearedCookie() });
}
