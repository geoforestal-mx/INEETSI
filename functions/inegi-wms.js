// Cloudflare Pages Function: Proxy CORS para INEGI WMS (Ortofotos, c101, c100)
export async function onRequest(context) {
  const url = new URL(context.request.url);
  const target = "https://gaia.inegi.org.mx/NLB/tunnel/wms/wms61" + url.search;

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
