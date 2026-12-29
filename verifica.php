<?php
// Verificação temporária da hospedagem: responde só sim/não, sem caminhos nem dados.
header('Content-Type: application/json'); header('Cache-Control: no-store');
$fora = dirname($_SERVER['DOCUMENT_ROOT']) . '/dados-jogos';
$existia = @is_file("$fora/marca");
$grava = (@is_dir($fora) || @mkdir($fora, 0700)) && @file_put_contents("$fora/marca", '1') !== false;
echo json_encode(['php' => PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION, 'sqlite' => extension_loaded('pdo_sqlite'), 'mysql' => extension_loaded('pdo_mysql'), 'grava_fora_do_site' => $grava, 'ja_existia' => $existia]);
