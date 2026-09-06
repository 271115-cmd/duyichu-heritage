/* Global error boundary for every /api/* function. If a downstream handler throws
 * (a D1 hiccup, an unexpected runtime error), return a clean JSON 500 instead of an
 * unhandled exception — no stack leak, no broken request. Transparent on success.
 * Each request is its own isolate, so one failure never affects another (this is how
 * the API stays stable under very high, bursty traffic). */
export async function onRequest(context) {
  try {
    return await context.next();
  } catch (err) {
    // Log method + path + message (never bodies or emails) so a 500 is diagnosable in the Pages Functions log.
    try { const u = new URL(context.request.url); console.error('[api]', context.request.method, u.pathname, err && err.message ? err.message : err); } catch { console.error('[api]', err); }
    return new Response(JSON.stringify({ error: 'server_error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
}
