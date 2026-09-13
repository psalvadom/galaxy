<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=30, stale-while-revalidate=120');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405); header('Allow: GET'); echo '{"ok":false,"error":"method_not_allowed"}'; exit;
}
$base=rtrim((string)(getenv('RPMX_CATALOG_BASE') ?: 'http://127.0.0.1:18091'),'/');
$ctx=stream_context_create(['http'=>['method'=>'GET','timeout'=>3,'ignore_errors'=>true,'header'=>"Accept: application/json\r\n"]]);
$body=@file_get_contents($base.'/api/v1/establishments',false,$ctx);
$status=0;
foreach(($http_response_header ?? []) as $line){if(preg_match('#^HTTP/\S+\s+(\d{3})#',$line,$m)){$status=(int)$m[1];break;}}
if($body===false || $status<200 || $status>=300){http_response_code(502);echo json_encode(['ok'=>false,'error'=>'catalog_upstream_unavailable'],JSON_UNESCAPED_SLASHES);exit;}
$decoded=json_decode($body,true);
if(!is_array($decoded) || !isset($decoded['items']) || !is_array($decoded['items'])){http_response_code(502);echo json_encode(['ok'=>false,'error'=>'catalog_upstream_invalid'],JSON_UNESCAPED_SLASHES);exit;}
echo json_encode($decoded,JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);
