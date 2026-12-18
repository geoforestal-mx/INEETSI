// Cloudflare Pages Function: Proxy CORS para Ortofotos SEMARNAT (2000 1:20k)
export async function onRequest(context) {
  const url = new URL(context.request.url);
  const target = "https://app.semarnat.gob.mx/nodeforestacion/geoserver-proxy" + url.search;

  try {
    const upstream = await fetch(target, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        "Accept": "image/avif,image/webp,image/png,image/*,*/*;q=0.8",
        "Referer": "https://app.semarnat.gob.mx/nodeforestacion/"
      }
    });

    const headers = new Headers(upstream.headers);
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Cache-Control", "public, max-age=86400");

    return new Response(upstream.body, {
      status: upstream.status,
      headers
    });
  } catch (err) {
    return new Response("Upstream SEMARNAT WMS unavailable: " + String(err), {
      status: 502,
      headers: { "Access-Control-Allow-Origin": "*" }
    });
  }
}
