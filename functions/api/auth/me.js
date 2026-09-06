/* GET /api/auth/me — the current signed-in user (or null). */
import { getSessionUser, json, publicUser } from '../../../src/server/auth-lib.js';

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ user: null });
  const u = await getSessionUser(env, request);
  return json({ user: u ? publicUser(u) : null });
}
