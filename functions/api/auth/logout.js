/* POST /api/auth/logout — end the session. */
import { destroySession, clearedCookie, json } from '../../../src/server/auth-lib.js';

export async function onRequestPost({ request, env }) {
  if (env.DB) await destroySession(env, request);
  return json({ ok: true }, 200, { 'Set-Cookie': clearedCookie() });
}
