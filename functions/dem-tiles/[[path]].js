// Cloudflare Pages Function: Proxy CORS para teselas DEM 3D (AWS Terrarium)
export async function onRequest(context) {
  const pathParts = context.params.path;
  const tilePath = Array.isArray(pathParts) ? pathParts.join("/") : String(pathParts || "");

  if (!/^\d+\/\d+\/\d+\.png$/.test(tilePath)) {
    return new Response("Invalid DEM tile path", { status: 400 });
  }

  const target = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${tilePath}`;
  const upstream = await fetch(target, {
    headers: { "User-Agent": "INEETSI-Geoportal/1.0" }
  });

  const headers = new Headers(upstream.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Cache-Control", "public, max-age=86400");

  return new Response(upstream.body, {
    status: upstream.status,
    headers
  });
}
