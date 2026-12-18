<?php
// Proxy CORS ligero con lista blanca para hosting Apache / cPanel (INEETSI Geoportal)
// Solo permite reenviar peticiones de teselas cartográficas autorizadas.

$service = isset($_GET['service_target']) ? $_GET['service_target'] : '';
$allowed = [
  'mosaico'     => 'https://mosaiconacional.agricultura.gob.mx/proxy.php',
  'inegi'       => 'https://gaia.inegi.org.mx/NLB/tunnel/wms/wms61',
  'inegi_cache' => 'https://gaiamapas1.inegi.org.mx/mdmCache/service/wms',
  'dem'         => 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'
];

if (!isset($allowed[$service])) {
  http_response_code(400);
  exit('Invalid service_target');
}

if ($service === 'dem') {
  $tile = isset($_GET['tile']) ? $_GET['tile'] : '';
  if (!preg_match('/^\d+\/\d+\/\d+\.png$/', $tile)) {
    http_response_code(400);
    exit('Invalid DEM tile path');
  }
  $targetUrl = $allowed['dem'] . $tile;
} else {
  $params = $_GET;
  unset($params['service_target']);
  $targetUrl = $allowed[$service] . '?' . http_build_query($params);
}

$ch = curl_init($targetUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);
curl_setopt($ch, CURLOPT_USERAGENT, 'INEETSI-Geoportal/1.0');
$data = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
curl_close($ch);

header('Access-Control-Allow-Origin: *');
header('Cache-Control: public, max-age=3600');
header('Content-Type: ' . ($contentType ? $contentType : 'image/png'));
http_response_code($status ? $status : 502);
echo $data;
