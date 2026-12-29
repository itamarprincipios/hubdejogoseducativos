<?php
// Cadastro do professor e da turma, e entrada do aluno com nome e senha. Os dados ficam no MySQL (tabelas em banco.sql).
// O acesso ao banco fica em ../dados-jogos/config.php, FORA da pasta do site e do Git.
// Da criança guarda-se só nome curto, ícone, cor e senha de 3 dígitos.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// Jogos com ranking e quantos níveis cada um tem.
const JOGOS = ['leitura' => 5, 'calculo' => 5, 'associacao' => 6, 'geografia' => 5, 'forca' => 5];
const COOKIE = 'jogos', DIAS_PROFESSOR = 60, HORAS_ALUNO = 12;
const ICONES = ['🐶','🐱','🐭','🐹','🐰','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🐤','🦆','🦉','🐺','🐴','🦄','🐝','🐛','🦋','🐌','🐞','🐢','🐙','🦀','🐠','🐬','🐳','🐊','🐘','🐫','🐑','🍎','🍌','🍉','🍓','🍍','⚽','🎸','🚀','🚲','🌻','🌈','⭐'];

function sair(int $http, array $d): never { http_response_code($http); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function erro(string $m, int $http = 400, array $mais = []): never { sair($http, ['erro' => $m] + $mais); }

// Sem banco ligado, o site avisa e os jogos continuam abertos.
function semBanco(string $motivo): never { erro('O cadastro ainda não está ligado.', 503, ['semBanco' => $motivo]); }
function banco(): PDO {
    static $b; if ($b) return $b;
    $arquivo = getenv('JOGOS_CONFIG') ?: dirname($_SERVER['DOCUMENT_ROOT']) . '/dados-jogos/config.php';
    $c = is_file($arquivo) ? include $arquivo : null; if (!is_array($c)) semBanco('config');
    try {
        return $b = new PDO("mysql:host={$c['servidor']};dbname={$c['banco']};charset=utf8mb4", $c['usuario'], $c['senha'],
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_TIMEOUT => 5]);
    } catch (PDOException $x) { error_log('jogos banco: ' . $x->getCode()); semBanco('conexao'); }
}
function sql(string $q, array $v = []): PDOStatement { $s = banco()->prepare($q); $s->execute($v); return $s; }

/* limite de tentativas: segura quem tenta adivinhar senha */
function chaveIp(string $tipo): string { return $tipo . ':' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? ''); }
function limite(string $chave, int $max, int $janela): void {
    sql('DELETE FROM tentativas WHERE quando < ?', [time() - 3600]);
    if ((int) sql('SELECT COUNT(*) FROM tentativas WHERE chave=? AND quando>?', [$chave, time() - $janela])->fetchColumn() >= $max) erro('Muitas tentativas. Espere alguns minutos e tente de novo.', 429);
}
function anotar(string $chave): void { sql('INSERT INTO tentativas VALUES(?,?)', [$chave, time()]); }

/* Uma sessão por aparelho: quando um aluno entra, a do professor acaba naquele tablet. */
function cookie(string $v, int $expira): void { setcookie(COOKIE, $v, ['expires' => $expira, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => !in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)]); }
function fecharSessao(): void { if ($s = sessao()) sql('DELETE FROM sessoes WHERE token=?', [$s['token']]); }
function abrirSessao(?int $professor, ?int $aluno): array {
    fecharSessao(); sql('DELETE FROM sessoes WHERE expira < ?', [time()]);
    $t = bin2hex(random_bytes(32)); $expira = time() + ($professor ? DIAS_PROFESSOR * 86400 : HORAS_ALUNO * 3600);
    sql('INSERT INTO sessoes VALUES(?,?,?,?)', [hash('sha256', $t), $professor, $aluno, $expira]); cookie($t, $expira);
    return ['professor' => $professor, 'aluno' => $aluno];
}
function sessao(): ?array {
    $t = $_COOKIE[COOKIE] ?? ''; if (!is_string($t) || $t === '') return null;
    return sql('SELECT * FROM sessoes WHERE token=? AND expira>?', [hash('sha256', $t), time()])->fetch() ?: null;
}
function exigirProfessor(): array { $s = sessao(); return $s && $s['professor'] ? $s : erro('Entre com seu login e senha.', 401, ['entrar' => true]); }

function turma(array $s): array { return sql('SELECT * FROM turmas WHERE professor=? ORDER BY id LIMIT 1', [$s['professor']])->fetch(); }
function dados(array $s): array {
    if ($s['aluno']) {
        $a = sql('SELECT a.nome, a.icone, a.cor, t.ano, t.letra FROM alunos a JOIN turmas t ON t.id=a.turma WHERE a.id=?', [$s['aluno']])->fetch();
        return ['quem' => ['tipo' => 'aluno'] + $a];
    }
    $t = turma($s); $nome = sql('SELECT nome FROM professores WHERE id=?', [$s['professor']])->fetchColumn();
    return ['quem' => ['tipo' => 'professor', 'nome' => $nome, 'ano' => (int) $t['ano'], 'letra' => $t['letra']],
        'alunos' => sql('SELECT id, nome, icone, cor, senha FROM alunos WHERE turma=? ORDER BY id', [$t['id']])->fetchAll()];
}
// "jose" e "José" são o mesmo nome: a criança não precisa acertar acento nem maiúscula.
function chaveNome(string $n): string { return strtr(mb_strtolower($n), ['á'=>'a','à'=>'a','â'=>'a','ã'=>'a','ä'=>'a','é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','í'=>'i','ì'=>'i','î'=>'i','ï'=>'i','ó'=>'o','ò'=>'o','ô'=>'o','õ'=>'o','ö'=>'o','ú'=>'u','ù'=>'u','û'=>'u','ü'=>'u','ç'=>'c','ñ'=>'n','ý'=>'y','.'=>'','’'=>'','\''=>'','-'=>' ']); }

function texto(array $e, string $c): string { $v = $e[$c] ?? ''; return is_string($v) ? trim((string) preg_replace('/\s+/u', ' ', $v)) : ''; }
function jogo(array $e): string { $j = texto($e, 'jogo'); return isset(JOGOS[$j]) ? $j : erro('Jogo inválido.'); }
function anoLetra(array $e): array {
    $ano = filter_var($e['ano'] ?? null, FILTER_VALIDATE_INT); $letra = mb_strtoupper(texto($e, 'letra'));
    if (!$ano || $ano < 1 || $ano > 5) erro('Escolha o ano da turma.');
    if (!preg_match('/^[A-Z]$/', $letra)) erro('Escolha a letra da turma.');
    return [$ano, $letra];
}

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ($_SERVER['HTTP_X_JOGOS'] ?? '') !== '1') erro('Pedido inválido.', 405);
    $e = json_decode((string) file_get_contents('php://input', false, null, 0, 20000), true); if (!is_array($e)) erro('Pedido inválido.');
    switch ($e['acao'] ?? '') {
        case 'eu': sql('SELECT 1 FROM sessoes LIMIT 1'); $s = sessao(); sair(200, $s ? dados($s) : ['quem' => null]);

        case 'cadastrar':
            $nome = texto($e, 'nome'); $login = mb_strtolower(texto($e, 'login')); $senha = is_string($e['senha'] ?? null) ? $e['senha'] : '';
            if (mb_strlen($nome) < 2 || mb_strlen($nome) > 40) erro('Escreva o seu nome.');
            if (!preg_match('/^[a-z0-9._@-]{3,60}$/', $login)) erro('O login precisa ter pelo menos 3 letras ou números, sem espaço e sem acento.');
            if (strlen($senha) < 6 || strlen($senha) > 72) erro('A senha precisa ter pelo menos 6 caracteres.');
            [$ano, $letra] = anoLetra($e); limite($k = chaveIp('cadastro'), 40, 3600);
            banco()->beginTransaction();
            if (sql('SELECT 1 FROM professores WHERE login=?', [$login])->fetch()) { banco()->rollBack(); erro('Esse login já existe. Escolha outro.', 409); }
            sql('INSERT INTO professores(nome,login,senha,criado) VALUES(?,?,?,?)', [$nome, $login, password_hash($senha, PASSWORD_DEFAULT), time()]); $id = (int) banco()->lastInsertId();
            sql('INSERT INTO turmas(professor,ano,letra) VALUES(?,?,?)', [$id, $ano, $letra]); anotar($k);
            banco()->commit(); sair(200, dados(abrirSessao($id, null)));

        case 'entrar':
            $login = mb_strtolower(texto($e, 'login')); $senha = is_string($e['senha'] ?? null) ? $e['senha'] : '';
            limite($kl = 'login:' . hash('sha256', $login), 8, 600); limite($ki = chaveIp('login'), 60, 600);
            $p = sql('SELECT id, senha FROM professores WHERE login=?', [$login])->fetch();
            // Compara sempre, para o tempo de resposta não revelar se o login existe.
            $ok = password_verify($senha, $p['senha'] ?? '$2y$10$87eSCl.zmTAWJkwTcJaDCuHdJ3MdZhzPIVqar51VtEMTxUPb71oWO');
            if (!$p || !$ok) { anotar($kl); anotar($ki); erro('Login ou senha não conferem.', 401); }
            sql('DELETE FROM tentativas WHERE chave=?', [$kl]); sair(200, dados(abrirSessao((int) $p['id'], null)));

        case 'entrarAluno':
            $chave = chaveNome(texto($e, 'nome')); $senha = texto($e, 'senha');
            limite($k = 'aluno:' . hash('sha256', $chave . ($_SERVER['REMOTE_ADDR'] ?? '')), 15, 600); limite($ki = chaveIp('alunos'), 150, 600);
            $a = sql('SELECT id FROM alunos WHERE chave=? AND senha=?', [$chave, $senha])->fetchColumn();
            if (!$a) { anotar($k); anotar($ki); erro('Nome ou senha não conferem. Peça ajuda ao professor.', 401); }
            sql('DELETE FROM tentativas WHERE chave=?', [$k]); sair(200, dados(abrirSessao(null, (int) $a)));

        case 'turma': $s = exigirProfessor(); [$ano, $letra] = anoLetra($e); sql('UPDATE turmas SET ano=?, letra=? WHERE id=?', [$ano, $letra, turma($s)['id']]); sair(200, dados($s));

        case 'aluno':
            $s = exigirProfessor(); $nome = texto($e, 'nome');
            if ($nome === mb_strtolower($nome)) $nome = mb_convert_case($nome, MB_CASE_TITLE); // "maria" vira "Maria"
            if (!preg_match("/^[\\p{L}\\p{M}][\\p{L}\\p{M}.'’ -]{0,19}$/u", $nome) || substr_count($nome, ' ') > 2) erro('Escreva só o primeiro nome, como José ou Antônio José.');
            $cor = $e['cor'] ?? ''; if (!in_array($cor, ['rosa', 'azul'], true)) erro('Toque em menina ou menino.');
            $chave = chaveNome($nome); banco()->beginTransaction();
            $t = sql('SELECT id FROM turmas WHERE id=? FOR UPDATE', [turma($s)['id']])->fetchColumn(); $l = sql('SELECT chave, icone FROM alunos WHERE turma=?', [$t])->fetchAll();
            if (in_array($chave, array_column($l, 'chave'), true)) { banco()->rollBack(); erro("Já tem $nome na turma. Ponha uma letra do sobrenome, como \"$nome P.\".", 409); }
            $icones = array_values(array_diff(ICONES, array_column($l, 'icone'))); if (!$icones) { banco()->rollBack(); erro('A turma já tem ' . count(ICONES) . ' alunos.'); }
            // O aluno entra só com nome e senha: o par nunca se repete, nem em outra turma.
            $senhas = array_values(array_diff(array_map('strval', range(100, 999)), sql('SELECT senha FROM alunos WHERE chave=?', [$chave])->fetchAll(PDO::FETCH_COLUMN)));
            if (!$senhas) { banco()->rollBack(); erro("Já há muitos alunos com esse nome. Ponha uma letra do sobrenome, como \"$nome P.\"."); }
            sql('INSERT INTO alunos(turma,nome,chave,cor,icone,senha) VALUES(?,?,?,?,?,?)', [$t, $nome, $chave, $cor, $icones[random_int(0, count($icones) - 1)], $senhas[random_int(0, count($senhas) - 1)]]);
            banco()->commit(); sair(200, dados($s));

        case 'tirarAluno': $s = exigirProfessor(); sql('DELETE FROM alunos WHERE id=? AND turma=?', [(int) ($e['id'] ?? 0), turma($s)['id']]); sair(200, dados($s));

        // Guarda o melhor de cada nível e devolve o que o aluno já tem, para o progresso seguir com ele em qualquer tablet.
        case 'pontuar':
            $s = sessao(); if (!$s || !$s['aluno']) erro('Entre com o seu nome e a sua senha.', 401, ['entrar' => true]);
            $jogo = jogo($e); $q = dados($s)['quem'];
            // O tablet pode ter trocado de aluno: os pontos de um nunca vão para o outro.
            if (texto($e, 'nome') !== $q['nome'] || texto($e, 'icone') !== $q['icone']) erro('Outro aluno entrou neste aparelho.', 409);
            foreach (is_array($e['niveis'] ?? null) ? $e['niveis'] : [] as $n => $v) {
                $pontos = filter_var($v['melhor'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 20000]]);
                if (!is_int($n) || $n < 1 || $n > JOGOS[$jogo] || $pontos === false) erro('Pontuação inválida.');
                sql('INSERT INTO recordes(aluno,jogo,nivel,pontos,passou,quando) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE quando=IF(VALUES(pontos)>pontos,VALUES(quando),quando), pontos=GREATEST(pontos,VALUES(pontos)), passou=GREATEST(passou,VALUES(passou))',
                    [$s['aluno'], $jogo, $n, $pontos, empty($v['passou']) ? 0 : 1, time()]);
            }
            $niveis = []; foreach (sql('SELECT nivel, pontos, passou FROM recordes WHERE aluno=? AND jogo=?', [$s['aluno'], $jogo]) as $r) $niveis[$r['nivel']] = ['melhor' => (int) $r['pontos'], 'passou' => (bool) $r['passou']];
            sair(200, ['niveis' => (object) $niveis]);

        // Pontos do aluno = soma do melhor de cada nível. A turma vale a média por aluno, para turma grande e pequena competirem igual.
        case 'ranking':
            $s = sessao(); if (!$s) erro('Entre para ver o ranking.', 401, ['entrar' => true]); $jogo = jogo($e);
            $t = $s['aluno'] ? sql('SELECT t.* FROM turmas t JOIN alunos a ON a.turma=t.id WHERE a.id=?', [$s['aluno']])->fetch() : turma($s);
            $l = sql('SELECT a.id, a.nome, a.icone, a.cor, COALESCE(SUM(r.pontos),0) pontos, COALESCE(SUM(r.passou),0) niveis FROM alunos a LEFT JOIN recordes r ON r.aluno=a.id AND r.jogo=? WHERE a.turma=? GROUP BY a.id, a.nome, a.icone, a.cor ORDER BY pontos DESC, MAX(r.quando), a.id', [$jogo, $t['id']])->fetchAll();
            $alunos = []; foreach ($l as $i => $a) {
                $eu = (int) $a['id'] === (int) $s['aluno'];
                // A criança vê os cinco primeiros e ela mesma; o professor vê a turma toda.
                if ($s['professor'] || $eu || ($i < 5 && $a['pontos'] > 0)) $alunos[] = ['pos' => $i + 1, 'nome' => $a['nome'], 'icone' => $a['icone'], 'cor' => $a['cor'], 'pontos' => (int) $a['pontos'], 'niveis' => (int) $a['niveis'], 'eu' => $eu];
            }
            // Só turmas do mesmo ano, sem nome de nenhum aluno das outras.
            $l = sql('SELECT t.id, t.letra, p.nome, COUNT(DISTINCT a.id) alunos, COUNT(DISTINCT r.aluno) jogaram, COALESCE(SUM(r.pontos),0) pontos FROM turmas t JOIN professores p ON p.id=t.professor JOIN alunos a ON a.turma=t.id LEFT JOIN recordes r ON r.aluno=a.id AND r.jogo=? WHERE t.ano=? GROUP BY t.id, t.letra, p.nome ORDER BY COALESCE(SUM(r.pontos),0)/COUNT(DISTINCT a.id) DESC, t.id', [$jogo, $t['ano']])->fetchAll();
            $turmas = []; foreach ($l as $i => $x) {
                $minha = (int) $x['id'] === (int) $t['id'];
                if ($i < 10 || $minha) $turmas[] = ['pos' => $i + 1, 'letra' => $x['letra'], 'professor' => explode(' ', $x['nome'])[0], 'alunos' => (int) $x['alunos'], 'jogaram' => (int) $x['jogaram'], 'media' => (int) round($x['pontos'] / $x['alunos']), 'minha' => $minha];
            }
            sair(200, ['ano' => (int) $t['ano'], 'letra' => $t['letra'], 'alunos' => $alunos, 'turmas' => $turmas]);

        case 'sair': fecharSessao(); cookie('', 1); sair(200, ['ok' => true]);
    }
    erro('Pedido inválido.');
} catch (PDOException $x) {
    if ($x->getCode() === '42S02') semBanco('tabelas');
    if (($x->errorInfo[1] ?? 0) === 1062) erro('Alguém cadastrou a mesma coisa neste instante. Tente de novo.', 409);
    error_log('jogos api: ' . $x->getMessage()); erro('Algo deu errado. Tente de novo.', 500);
} catch (Throwable $x) { error_log('jogos api: ' . $x->getMessage()); erro('Algo deu errado. Tente de novo.', 500); }
