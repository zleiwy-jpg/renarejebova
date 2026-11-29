<?php
/* SQLite bazası. Baza və yüklənən fayllar veb qovluğundan kənarda saxlanılır:
   brauzerdən açıla bilməz və GitHub-a düşmür. */
declare(strict_types=1);

date_default_timezone_set('Asia/Baku');

const SECTIONS = [
    'numbers' => 'Ədədlər və hesablamalar',
    'algebra' => 'Cəbr',
    'geometry' => 'Həndəsə',
    'functions' => 'Funksiyalar',
    'mentiq' => 'Məntiq',
    'trigonometry' => 'Triqonometriya',
    'probability' => 'Ehtimal və statistika',
    'sequences' => 'Ardıcıllıqlar',
    'sets' => 'Çoxluqlar',
    'calculus' => 'Törəmə və inteqral',
    'coordinates' => 'Koordinatlar və vektorlar',
    'stereometry' => 'Fəza fiqurları',
];

function data_dir(string $sub = ''): string
{
    // standart: C:\xampp\renarejebova-data (htdocs-un yanında)
    $base = getenv('RENA_DATA_DIR') ?: dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . 'renarejebova-data';
    $path = $sub === '' ? $base : $base . DIRECTORY_SEPARATOR . $sub;
    if (!is_dir($path) && !mkdir($path, 0700, true) && !is_dir($path)) {
        throw new RuntimeException('Məlumat qovluğu yaradıla bilmədi.');
    }
    return $path;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) {
        return $pdo;
    }
    $pdo = new PDO('sqlite:' . data_dir() . DIRECTORY_SEPARATOR . 'site.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA busy_timeout = 4000');
    if ((int) $pdo->query('PRAGMA user_version')->fetchColumn() === 0) {
        install($pdo);
    }
    return $pdo;
}

function query(string $sql, array $params = []): PDOStatement
{
    $statement = db()->prepare($sql);
    $statement->execute($params);
    return $statement;
}

function install(PDO $pdo): void
{
    $pdo->beginTransaction();
    $pdo->exec('CREATE TABLE IF NOT EXISTS admin (id INTEGER PRIMARY KEY CHECK (id = 1), username TEXT NOT NULL, password_hash TEXT NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, blocked INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL, last_login TEXT, logins INTEGER NOT NULL DEFAULT 0)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS exams (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, name TEXT NOT NULL, phone TEXT NOT NULL, level TEXT NOT NULL, topic TEXT NOT NULL, score INTEGER NOT NULL, correct INTEGER NOT NULL, wrong INTEGER NOT NULL, blank INTEGER NOT NULL, total INTEGER NOT NULL, duration INTEGER NOT NULL, expired INTEGER NOT NULL, created TEXT NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY AUTOINCREMENT, visitor TEXT NOT NULL, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, page TEXT NOT NULL, created TEXT NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS formulas (id INTEGER PRIMARY KEY AUTOINCREMENT, section TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS materials (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, topic TEXT NOT NULL, title TEXT NOT NULL, info TEXT NOT NULL, price TEXT NOT NULL, access TEXT NOT NULL, visible INTEGER NOT NULL DEFAULT 1, pdf TEXT, poster TEXT, downloads INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL)');
    seed_formulas($pdo);
    seed_materials($pdo);
    $pdo->exec('PRAGMA user_version = 1');
    $pdo->commit();
}

// Saytda artıq olan düsturlar bir dəfə bazaya köçürülür ki, paneldən idarə edilə bilsin.
function seed_formulas(PDO $pdo): void
{
    $file = dirname(__DIR__) . '/pages/dusturlar.html';
    if (!is_file($file)) {
        return;
    }
    $document = new DOMDocument();
    libxml_use_internal_errors(true);
    $document->loadHTML('<?xml encoding="UTF-8">' . file_get_contents($file));
    libxml_clear_errors();
    $xpath = new DOMXPath($document);
    $insert = $pdo->prepare('INSERT INTO formulas (section, title, body) VALUES (?, ?, ?)');
    foreach ($xpath->query('//section[@class="formulas-group"]') as $section) {
        foreach ($xpath->query('.//dl/div', $section) as $row) {
            $insert->execute([
                $section->getAttribute('id'),
                trim($xpath->evaluate('string(dt)', $row)),
                trim($xpath->evaluate('string(dd)', $row)),
            ]);
        }
    }
}

function seed_materials(PDO $pdo): void
{
    $file = dirname(__DIR__) . '/assets/js/materials-list.js';
    if (!is_file($file)) {
        return;
    }
    preg_match_all('/\{ kind: "(\w+)", topic: "(\w+)", title: "([^"]*)", info: "([^"]*)", price: "([^"]*)", poster: "([^"]*)" \}/u', file_get_contents($file), $rows, PREG_SET_ORDER);
    $insert = $pdo->prepare('INSERT INTO materials (kind, topic, title, info, price, access, poster, created) VALUES (?, ?, ?, ?, ?, "paid", ?, ?)');
    foreach ($rows as $row) {
        $insert->execute([$row[1], $row[2], $row[3], $row[4], $row[5], $row[6], date('c')]);
    }
}
