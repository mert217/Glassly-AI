// Statik dosyaları Cloudflare sunar. Eski istemciler için yalnızca yönlendirme yap.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (/^\/app(\/|$)/.test(url.pathname)) {
      const target = new URL('https://ai.glassly.biz/');
      if (url.pathname !== '/app' && url.pathname !== '/app/') target.pathname = url.pathname;
      target.search = url.search;
      return Response.redirect(target, 302);
    }
    // HTTP yönlendirmesi eski masaüstü istemcilerinde POST ve başlıkları kaybedebilir.
    if (/^\/(api|auth|admin|connect|v1|health)(\/|$)/.test(url.pathname)) {
      return env.APP.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
