<?php
/* Saytın və idarəetmə panelinin API-si: api/index.php?action=...
   "admin." ilə başlayan əməliyyatlar yalnız bu kompüterdən və daxil olmuş admin üçündür. */
declare(strict_types=1);

require __DIR__ . '/db.php';

ini_set('display_errors', '0');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

session_name('rena_session');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();

class ApiError extends Exception
{
}

function respond(array $data = [], int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => $status < 400] + $data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $message, int $status = 400): void
{
    throw new ApiError($message, $status);
}

function input(): array
{
    static $data = null;
    if ($data === null) {
        $type = $_SERVER['CONTENT_TYPE'] ?? '';
        $data = str_starts_with($type, 'application/json')
            ? (json_decode((string) file_get_contents('php://input'), true) ?: [])
            : $_POST;
    }
    return $data;
}

function text(string $key, int $max = 200, bool $required = true): string
{
    $value = input()[$key] ?? '';
    $value = is_scalar($value) ? trim((string) $value) : '';
    if ($required && $value === '') {
        fail('Bütün vacib xanaları doldurun.');
    }
    if (mb_strlen($value) > $max) {
        fail('Mətn həddən artıq uzundur.');
    }
    return $value;
}

function number(string $key, int $min = 0, int $max = PHP_INT_MAX): int
{
    $value = input()[$key] ?? 0;
    return max($min, min($max, is_numeric($value) ? (int) $value : 0));
}

function choice(string $key, array $allowed): string
{
    $value = text($key, 40);
    if (!in_array($value, $allowed, true)) {
        fail('Yanlış seçim.');
    }
    return $value;
}

function password_input(string $key = 'password'): string
{
    $value = input()[$key] ?? '';
    // bcrypt yalnız ilk 72 baytı nəzərə alır
    if (!is_string($value) || strlen($value) < 6 || strlen($value) > 72) {
        fail('Şifrə 6–72 simvol olmalıdır.');
    }
    return $value;
}

function is_local(): bool
{
    return in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
}

function require_admin(): void
{
    if (!is_local() || empty($_SESSION['admin'])) {
        fail('Admin girişi tələb olunur.', 401);
    }
}

function current_user(): ?array
{
    if (empty($_SESSION['user'])) {
        return null;
    }
    $user = query('SELECT id, name, email, username FROM users WHERE id = ? AND blocked = 0', [$_SESSION['user']])->fetch();
    return $user ?: null;
}

function sign_in_user(int $id): void
{
    session_regenerate_id(true);
    $_SESSION['user'] = $id;
    query('UPDATE users SET last_login = ?, logins = logins + 1 WHERE id = ?', [date('c'), $id]);
}

/* ---------- Fayllar ---------- */

function store_upload(string $field, array $types, string $folder, int $maxBytes): ?string
{
    $file = $_FILES[$field] ?? null;
    if (!$file || $file['error'] === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['size'] > $maxBytes) {
        fail('Fayl çox böyükdür.');
    }
    if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
        fail('Fayl yüklənmədi.');
    }
    // uzantıya yox, faylın məzmununa baxılır
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!isset($types[$mime])) {
        fail('Bu fayl növü qəbul edilmir.');
    }
    $name = bin2hex(random_bytes(12)) . '.' . $types[$mime];
    if (!move_uploaded_file($file['tmp_name'], data_dir($folder) . DIRECTORY_SEPARATOR . $name)) {
        fail('Fayl saxlanılmadı.', 500);
    }
    return 'up/' . $name;
}

// "up/..." — paneldən yüklənən fayl; qalanları saytın öz posterləridir
function uploaded_path(?string $stored, string $folder): ?string
{
    if (!$stored || !str_starts_with($stored, 'up/')) {
        return null;
    }
    $path = data_dir($folder) . DIRECTORY_SEPARATOR . basename($stored);
    return is_file($path) ? $path : null;
}

function remove_upload(?string $stored, string $folder): void
{
    $path = uploaded_path($stored, $folder);
    if ($path) {
        unlink($path);
    }
}

function send_file(string $path, string $mime, ?string $downloadName = null): void
{
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . filesize($path));
    if ($downloadName !== null) {
        header("Content-Disposition: attachment; filename=\"material.pdf\"; filename*=UTF-8''" . rawurlencode($downloadName . '.pdf'));
    }
    readfile($path);
    exit;
}

function material_view(array $row): array
{
    $poster = null;
    if ($row['poster']) {
        $poster = str_starts_with($row['poster'], 'up/')
            ? 'api/index.php?action=poster&id=' . $row['id']
            : 'assets/materials/posters/' . rawurlencode($row['poster']);
    }
    $free = $row['access'] === 'free' && uploaded_path($row['pdf'], 'pdf');
    return [
        'id' => (int) $row['id'],
        'kind' => $row['kind'],
        'topic' => $row['topic'],
        'title' => $row['title'],
        'info' => $row['info'],
        'price' => $row['price'],
        'access' => $row['access'],
        'poster' => $poster,
        'download' => $free ? 'api/index.php?action=download&id=' . $row['id'] : null,
    ];
}

function save_material(): void
{
    $id = number('id');
    $old = $id ? query('SELECT * FROM materials WHERE id = ?', [$id])->fetch() : null;
    if ($id && !$old) {
        fail('Material tapılmadı.', 404);
    }
    $values = [
        choice('kind', ['rules', 'tests']),
        choice('topic', array_keys(SECTIONS)),
        text('title', 120),
        text('info', 120, false),
        text('price', 40, false),
        choice('access', ['free', 'paid']),
        number('visible', 0, 1),
    ];
    $pdf = store_upload('pdf', ['application/pdf' => 'pdf'], 'pdf', 40 * 1024 * 1024);
    $poster = store_upload('poster', ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'], 'posters', 5 * 1024 * 1024);
    if ($values[5] === 'free' && !$pdf && empty($old['pdf'])) {
        remove_upload($poster, 'posters');
        fail('Pulsuz material üçün PDF faylı əlavə edin.');
    }
    if ($old) {
        query('UPDATE materials SET kind = ?, topic = ?, title = ?, info = ?, price = ?, access = ?, visible = ?, pdf = ?, poster = ? WHERE id = ?',
            [...$values, $pdf ?? $old['pdf'], $poster ?? $old['poster'], $id]);
        if ($pdf) {
            remove_upload($old['pdf'], 'pdf');
        }
        if ($poster) {
            remove_upload($old['poster'], 'posters');
        }
    } else {
        query('INSERT INTO materials (kind, topic, title, info, price, access, visible, pdf, poster, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [...$values, $pdf, $poster, date('c')]);
    }
}

function overview(): array
{
    $today = date('Y-m-d');
    $week = date('Y-m-d', strtotime('-6 days'));
    $one = fn (string $sql, array $params = []) => (int) query($sql, $params)->fetchColumn();
    $days = [];
    for ($offset = 6; $offset >= 0; $offset--) {
        $day = date('Y-m-d', strtotime("-$offset days"));
        $days[] = [
            'day' => $day,
            'visitors' => $one('SELECT COUNT(DISTINCT visitor) FROM visits WHERE substr(created, 1, 10) = ?', [$day]),
            'views' => $one('SELECT COUNT(*) FROM visits WHERE substr(created, 1, 10) = ?', [$day]),
            'users' => $one('SELECT COUNT(*) FROM users WHERE substr(created, 1, 10) = ?', [$day]),
            'exams' => $one('SELECT COUNT(*) FROM exams WHERE substr(created, 1, 10) = ?', [$day]),
        ];
    }
    return [
        'totals' => [
            'users' => $one('SELECT COUNT(*) FROM users'),
            'exams' => $one('SELECT COUNT(*) FROM exams'),
            'average' => $one('SELECT ROUND(AVG(score)) FROM exams'),
            'visitorsToday' => $one('SELECT COUNT(DISTINCT visitor) FROM visits WHERE substr(created, 1, 10) = ?', [$today]),
            'visitorsWeek' => $one('SELECT COUNT(DISTINCT visitor) FROM visits WHERE substr(created, 1, 10) >= ?', [$week]),
        ],
        'days' => $days,
        'pages' => query('SELECT page, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors FROM visits WHERE substr(created, 1, 10) >= ? GROUP BY page ORDER BY views DESC LIMIT 10', [$week])->fetchAll(),
    ];
}

/* ---------- Əməliyyatlar ---------- */

function handle(string $action): void
{
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    // Başqa saytdan göndərilən sorğu bu başlığı əlavə edə bilməz (CSRF qoruması)
    if ($post && ($_SERVER['HTTP_X_RENA'] ?? '') !== '1') {
        fail('Sorğu rədd edildi.', 403);
    }
    $reads = ['formulas', 'materials', 'poster', 'download', 'me', 'admin.status', 'admin.overview', 'admin.users', 'admin.exams', 'admin.formulas', 'admin.materials', 'admin.pdf', 'admin.backup'];
    if (!$post && !in_array($action, $reads, true)) {
        fail('Sorğu rədd edildi.', 405);
    }
    if (str_starts_with($action, 'admin.') && !in_array($action, ['admin.status', 'admin.setup', 'admin.login'], true)) {
        require_admin();
    }
    $id = (int) ($_GET['id'] ?? 0) ?: number('id');

    switch ($action) {
        /* --- sayt --- */
        case 'formulas':
            respond(['sections' => SECTIONS, 'formulas' => query('SELECT id, section, title, body FROM formulas ORDER BY id')->fetchAll()]);

        case 'materials':
            respond(['sections' => SECTIONS, 'materials' => array_map('material_view', query('SELECT * FROM materials WHERE visible = 1 ORDER BY id')->fetchAll())]);

        case 'poster':
            $row = query('SELECT poster FROM materials WHERE id = ? AND (visible = 1 OR ?)', [$id, (int) !empty($_SESSION['admin'])])->fetch();
            $path = $row ? uploaded_path($row['poster'], 'posters') : null;
            if (!$path) {
                fail('Tapılmadı.', 404);
            }
            send_file($path, (new finfo(FILEINFO_MIME_TYPE))->file($path));

        case 'download':
            // yalnız pulsuz və görünən material
            $row = query('SELECT title, pdf FROM materials WHERE id = ? AND access = "free" AND visible = 1', [$id])->fetch();
            $path = $row ? uploaded_path($row['pdf'], 'pdf') : null;
            if (!$path) {
                fail('Fayl tapılmadı.', 404);
            }
            query('UPDATE materials SET downloads = downloads + 1 WHERE id = ?', [$id]);
            send_file($path, 'application/pdf', $row['title']);

        case 'register':
            $name = text('name', 80);
            $email = mb_strtolower(text('email', 120));
            $username = mb_strtolower(text('username', 40));
            $password = password_input();
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                fail('E-poçt ünvanı düzgün deyil.');
            }
            if (!preg_match('/^[\p{L}\p{N}._-]{3,40}$/u', $username)) {
                fail('İstifadəçi adı 3–40 simvol olmalıdır (hərf, rəqəm, nöqtə, tire).');
            }
            if (empty(input()['consent'])) {
                fail('Məxfilik siyasətini qəbul edin.');
            }
            if (query('SELECT 1 FROM users WHERE email = ? OR username = ?', [$email, $username])->fetch()) {
                fail('Bu e-poçt və ya istifadəçi adı artıq qeydiyyatdadır.');
            }
            query('INSERT INTO users (name, email, username, password_hash, created) VALUES (?, ?, ?, ?, ?)',
                [$name, $email, $username, password_hash($password, PASSWORD_DEFAULT), date('c')]);
            sign_in_user((int) db()->lastInsertId());
            respond(['user' => current_user()]);

        case 'login':
            $login = mb_strtolower(text('username', 120));
            $user = query('SELECT id, password_hash, blocked FROM users WHERE email = ? OR username = ?', [$login, $login])->fetch();
            if (!$user || !password_verify((string) (input()['password'] ?? ''), $user['password_hash'])) {
                sleep(1);
                fail('İstifadəçi adı və ya şifrə yanlışdır.', 401);
            }
            if ($user['blocked']) {
                fail('Hesab bloklanıb. Müəllimlə əlaqə saxlayın.', 403);
            }
            sign_in_user((int) $user['id']);
            respond(['user' => current_user()]);

        case 'logout':
            unset($_SESSION['user']);
            session_regenerate_id(true);
            respond();

        case 'me':
            respond(['user' => current_user()]);

        case 'exam':
            $total = number('total', 1, 100);
            query('INSERT INTO exams (user_id, name, phone, level, topic, score, correct, wrong, blank, total, duration, expired, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
                current_user()['id'] ?? null,
                text('name', 80),
                text('phone', 30, false),
                choice('level', ['middle-school', 'abituriyent']),
                text('topic', 40, false) ?: 'all',
                number('score', 0, 100),
                number('correct', 0, $total),
                number('wrong', 0, $total),
                number('blank', 0, $total),
                $total,
                number('durationSeconds', 0, 7200),
                empty(input()['expired']) ? 0 : 1,
                date('c'),
            ]);
            respond();

        case 'visit':
            $visitor = text('visitor', 40);
            query('INSERT INTO visits (visitor, user_id, page, created) VALUES (?, ?, ?, ?)',
                [$visitor, current_user()['id'] ?? null, text('page', 60), date('c')]);
            respond();

        /* --- idarəetmə paneli --- */
        case 'admin.status':
            if (!is_local()) {
                fail('Panel yalnız bu kompüterdən açılır.', 403);
            }
            respond([
                'needsSetup' => !query('SELECT 1 FROM admin')->fetch(),
                'signedIn' => !empty($_SESSION['admin']),
            ]);

        case 'admin.setup':
            if (!is_local() || query('SELECT 1 FROM admin')->fetch()) {
                fail('Sorğu rədd edildi.', 403);
            }
            query('INSERT INTO admin (id, username, password_hash) VALUES (1, ?, ?)', [text('username', 40), password_hash(password_input(), PASSWORD_DEFAULT)]);
            session_regenerate_id(true);
            $_SESSION['admin'] = true;
            respond();

        case 'admin.login':
            $admin = query('SELECT username, password_hash FROM admin')->fetch();
            if (!is_local() || !$admin || text('username', 40) !== $admin['username'] || !password_verify((string) (input()['password'] ?? ''), $admin['password_hash'])) {
                sleep(1);
                fail('İstifadəçi adı və ya şifrə yanlışdır.', 401);
            }
            session_regenerate_id(true);
            $_SESSION['admin'] = true;
            respond();

        case 'admin.logout':
            unset($_SESSION['admin']);
            session_regenerate_id(true);
            respond();

        case 'admin.password':
            $hash = query('SELECT password_hash FROM admin')->fetchColumn();
            if (!password_verify((string) (input()['current'] ?? ''), (string) $hash)) {
                fail('Cari şifrə yanlışdır.');
            }
            query('UPDATE admin SET password_hash = ?', [password_hash(password_input(), PASSWORD_DEFAULT)]);
            respond();

        case 'admin.overview':
            respond(overview());

        case 'admin.users':
            respond(['users' => query('SELECT u.id, u.name, u.email, u.username, u.blocked, u.created, u.last_login, u.logins,
                (SELECT COUNT(*) FROM exams e WHERE e.user_id = u.id) AS exams,
                (SELECT ROUND(AVG(score)) FROM exams e WHERE e.user_id = u.id) AS average
                FROM users u ORDER BY u.id DESC')->fetchAll()]);

        case 'admin.user.block':
            query('UPDATE users SET blocked = ? WHERE id = ?', [number('blocked', 0, 1), $id]);
            respond();

        case 'admin.user.password':
            query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash(password_input(), PASSWORD_DEFAULT), $id]);
            respond();

        case 'admin.user.delete':
            query('DELETE FROM users WHERE id = ?', [$id]);
            respond();

        case 'admin.exams':
            respond(['sections' => SECTIONS, 'exams' => query('SELECT e.*, u.username FROM exams e LEFT JOIN users u ON u.id = e.user_id ORDER BY e.id DESC LIMIT 2000')->fetchAll()]);

        case 'admin.exam.delete':
            query('DELETE FROM exams WHERE id = ?', [$id]);
            respond();

        case 'admin.formulas':
            respond(['sections' => SECTIONS, 'formulas' => query('SELECT id, section, title, body FROM formulas ORDER BY id')->fetchAll()]);

        case 'admin.formula.save':
            $values = [choice('section', array_keys(SECTIONS)), text('title', 100), text('body', 200)];
            if ($id) {
                query('UPDATE formulas SET section = ?, title = ?, body = ? WHERE id = ?', [...$values, $id]);
            } else {
                query('INSERT INTO formulas (section, title, body) VALUES (?, ?, ?)', $values);
            }
            respond();

        case 'admin.formula.delete':
            query('DELETE FROM formulas WHERE id = ?', [$id]);
            respond();

        case 'admin.materials':
            $rows = query('SELECT * FROM materials ORDER BY id DESC')->fetchAll();
            respond(['sections' => SECTIONS, 'materials' => array_map(fn (array $row) => material_view($row) + [
                'visible' => (int) $row['visible'],
                'hasPdf' => (bool) uploaded_path($row['pdf'], 'pdf'),
                'downloads' => (int) $row['downloads'],
            ], $rows)]);

        case 'admin.material.save':
            // fayl post_max_size həddini keçəndə PHP bütün sahələri boş göndərir
            if (!$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
                fail('Fayl çox böyükdür.');
            }
            save_material();
            respond();

        case 'admin.material.delete':
            $row = query('SELECT pdf, poster FROM materials WHERE id = ?', [$id])->fetch();
            if ($row) {
                query('DELETE FROM materials WHERE id = ?', [$id]);
                remove_upload($row['pdf'], 'pdf');
                remove_upload($row['poster'], 'posters');
            }
            respond();

        case 'admin.pdf':
            $row = query('SELECT title, pdf FROM materials WHERE id = ?', [$id])->fetch();
            $path = $row ? uploaded_path($row['pdf'], 'pdf') : null;
            if (!$path) {
                fail('Fayl tapılmadı.', 404);
            }
            send_file($path, 'application/pdf', $row['title']);

        case 'admin.backup':
            $copy = data_dir() . DIRECTORY_SEPARATOR . 'backup.tmp';
            if (is_file($copy)) {
                unlink($copy);
            }
            db()->exec('VACUUM INTO ' . db()->quote($copy));
            header('Content-Type: application/octet-stream');
            header('Content-Length: ' . filesize($copy));
            header('Content-Disposition: attachment; filename="rena-baza-' . date('Y-m-d') . '.sqlite"');
            readfile($copy);
            unlink($copy);
            exit;

        default:
            fail('Naməlum əməliyyat.', 404);
    }
}

try {
    handle((string) ($_GET['action'] ?? ''));
} catch (ApiError $error) {
    respond(['error' => $error->getMessage()], $error->getCode() ?: 400);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'Server xətası baş verdi.'], 500);
}
