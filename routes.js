import application from './app-worker/src/index.js';

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/app' && ['GET', 'HEAD'].includes(request.method)) {
      url.pathname = '/app/';
      return Response.redirect(url, 308);
    }
    if (/^\/(api|auth|admin|connect|v1|health)(\/|$)/.test(url.pathname)) {
      return application.fetch(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },
};
