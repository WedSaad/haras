const securityHeaders = {
  'Referrer-Policy':'strict-origin-when-cross-origin',
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'SAMEORIGIN',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy':'same-origin'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') url.pathname = '/index.html';

    let response = await env.ASSETS.fetch(new Request(url, request));
    if (response.status === 404 && request.headers.get('accept')?.includes('text/html')) {
      const fallback = new URL('/index.html', request.url);
      response = await env.ASSETS.fetch(new Request(fallback, request));
    }

    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(securityHeaders)) headers.set(key, value);
    if (/\.(?:css|js|png)$/i.test(url.pathname)) {
      headers.set('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    } else {
      headers.set('Cache-Control', 'no-cache');
    }
    return new Response(response.body, { status:response.status, statusText:response.statusText, headers });
  }
};
