<?php
declare(strict_types=1);
header('X-Content-Type-Options: nosniff');
header('Cross-Origin-Resource-Policy: same-origin');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') { http_response_code(405); header('Allow: GET'); exit; }
$slug=(string)($_GET['slug'] ?? '');
$kind=(string)($_GET['kind'] ?? 'logo');
if (!preg_match('/^[a-z0-9-]+$/',$slug) || !in_array($kind,['logo','cover'],true)) { http_response_code(400); exit; }
$base=rtrim((string)(getenv('RPMX_CATALOG_BASE') ?: 'http://127.0.0.1:18091'),'/');
$ctx=stream_context_create(['http'=>['method'=>'GET','timeout'=>3,'ignore_errors'=>true,'header'=>"Accept: application/json\r\nUser-Agent: RPMX-Tiny-Planet/1.0\r\n"]]);
$body=@file_get_contents($base.'/api/v1/establishments/'.$slug,false,$ctx);
if($body===false){http_response_code(502);exit;}
$data=json_decode($body,true);
if(!is_array($data)){http_response_code(502);exit;}
$media=$data['media'] ?? [];
$url=(string)($media[$kind]['url'] ?? '');
if($url==='' && $kind==='logo') $url=(string)($media['cover']['url'] ?? '');
if($url==='' && $kind==='cover') $url=(string)($media['logo']['url'] ?? '');
$parts=parse_url($url);
$host=strtolower((string)($parts['host'] ?? ''));$path=(string)($parts['path'] ?? '');$scheme=strtolower((string)($parts['scheme'] ?? ''));
if($scheme!=='https' || $host!=='restaurantesenpuertomorelos.com' || strpos($path,'/wp-content/uploads/')!==0){http_response_code(404);exit;}
$imgCtx=stream_context_create(['http'=>['method'=>'GET','timeout'=>5,'follow_location'=>1,'max_redirects'=>2,'ignore_errors'=>false,'header'=>"User-Agent: RPMX-Tiny-Planet/1.0\r\n"]]);
$bytes=@file_get_contents($url,false,$imgCtx,0,5*1024*1024+1);
if($bytes===false || strlen($bytes)>5*1024*1024){http_response_code(502);exit;}
$info=@getimagesizefromstring($bytes);$mime=is_array($info)?(string)($info['mime']??''):'';
if(!in_array($mime,['image/jpeg','image/png','image/webp'],true)){http_response_code(415);exit;}
header('Content-Type: '.$mime);header('Content-Length: '.strlen($bytes));header('Cache-Control: public, max-age=3600, stale-while-revalidate=86400');
echo $bytes;
