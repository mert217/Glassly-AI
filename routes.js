// The apex serves the application shell while the existing Worker remains
// the single source of accounts, authentication, chats and API traffic.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/app' && ['GET', 'HEAD'].includes(request.method)) {
      url.pathname = '/app/';
      return Response.redirect(url, 308);
    }
    if (/^\/(api|auth|admin|connect|v1|health)(\/|$)/.test(url.pathname)) {
      return env.APP.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
