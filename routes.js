// The public site owns the apex; its app and API share the same origin.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/app' && ['GET', 'HEAD'].includes(request.method)) {
      url.pathname = '/app/';
      return Response.redirect(url, 308);
    }
    if (/^\/(app|api|auth|admin|connect|v1|health|desktop-verify)(\/|$)/.test(url.pathname)) {
      // Forward the original request, including OAuth callbacks, streaming and authorization.
      return env.APP.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
