// Cloudflare Pages Function: Proxy CORS para INEGI mdmCache WMS
export async function onRequest(context) {
  const url = new URL(context.request.url);
  const target = "https://gaiamapas1.inegi.org.mx/mdmCache/service/wms" + url.search;

  const upstream = await fetch(target, {
    headers: { "User-Agent": "INEETSI-Geoportal/1.0" }
  });

  const headers = new Headers(upstream.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Cache-Control", "public, max-age=3600");

  return new Response(upstream.body, {
    status: upstream.status,
    headers
  });
}
