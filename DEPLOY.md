# Guía de Publicación — Sitio Web y Geoportal INEETSI

El proyecto está configurado para funcionar **sin errores de CORS** (incluyendo el Mosaico Nacional SPOT `CNv1–CNv21`, Ortofotos INEGI, Límite Municipal y Relieve 3D DEM) en **Cloudflare Pages**, **Netlify** y **cPanel / Apache**.

---

## Opción 1 (Recomendada con tu dominio en Cloudflare): Cloudflare Pages

Como ya tienes tu dominio en Cloudflare, **Cloudflare Pages** te da hosting gratuito ilimitado, SSL automático y conexión en 1 clic con tu dominio, además de ejecutar las funciones proxy en `functions/`.

1. Sube la carpeta `c:\ANTIGRAVITY\INEETSI` a un repositorio de **GitHub** (público o privado).
2. En tu panel de **Cloudflare** ve a **Workers & Pages → Create → Pages → Connect to Git**.
3. Selecciona tu repositorio de INEETSI:
   - **Framework preset**: `None`
   - **Build command**: *(dejar vacío)*
   - **Build output directory**: `/` (o `.`)
4. Haz clic en **Save and Deploy**. Cloudflare detectará automáticamente la carpeta `functions/` (`mosaico-wms.js`, `inegi-wms.js`, `inegi-cache-wms.js`, `dem-tiles/[[path]].js`) y `_headers`.
5. En tu proyecto de Pages ve a **Custom domains → Set up a custom domain**, escribe tu dominio de Cloudflare y acepta: Cloudflare configurará los registros DNS y el certificado HTTPS automáticamente en segundos.

---

## Opción 2 (Sin GitHub, 1 minuto): Netlify Drop + DNS en Cloudflare

Si prefieres no usar GitHub hoy:
1. Abre **https://app.netlify.com/drop** y arrastra `dist/INEETSI-produccion.zip`.
2. Netlify activará `netlify.toml` (proxy CORS automático para Mosaico Nacional, INEGI y 3D DEM).
3. En Netlify agrega tu dominio en **Domain management**, y en el panel DNS de **Cloudflare** crea el registro `CNAME` que te indique Netlify apuntando a `tu-sitio.netlify.app`.

---

## Opción 3: Hosting Propio (cPanel / FTP)

Sube y extrae `dist/INEETSI-produccion.zip` en `public_html` (incluye `.htaccess` y `proxy-wms.php`).
