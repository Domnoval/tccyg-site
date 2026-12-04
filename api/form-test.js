// Preview-only stand-in for Formspree, so the quote form can be tested end to
// end on a preview deployment without sending Kurt a fake lead. Production
// never uses it: build.mjs points the form here only when VERCEL_ENV is
// "preview", and this function answers 404 everywhere else.
export default {
  async fetch(request) {
    const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
    if (process.env.VERCEL_ENV !== 'preview') return new Response('{"error":"not found"}', { status: 404, headers });
    if (request.method !== 'POST') return new Response('{"error":"method"}', { status: 405, headers });
    const type = request.headers.get('content-type') || '';
    let fields = {};
    if (type.includes('application/json')) {
      fields = await request.json();
    } else {
      // Behave like the live form service on a plan without file uploads, so
      // previews exercise the photo fallback the way production does today.
      console.log('form-test refused a file upload');
      return new Response('{"errors":[{"code":"FILE_UPLOADS_NOT_PERMITTED"}]}', { status: 422, headers });
      // eslint-disable-next-line no-unreachable
      const fd = await request.formData();
      for (const [k, v] of fd.entries()) fields[k] = typeof v === 'string' ? v : `[file ${v.type} ${v.size} bytes]`;
    }
    // Field names and sizes only, so a stray real visitor's details never land in the logs.
    const isBlob = (v) => /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(String(v));
    const shape = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v).startsWith('[file') ? v : isBlob(v) ? 'photo link' : `${String(v).length} chars`]));
    console.log('form-test received', JSON.stringify({ via: type.split(';')[0], shape }));
    return new Response(JSON.stringify({ ok: true, next: '/thank-you' }), { status: 200, headers });
  },
};
