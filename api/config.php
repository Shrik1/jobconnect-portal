<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if (session_status() === PHP_SESSION_NONE) {
    session_name('JobConnectSession');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 7,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

const DB_HOST = '127.0.0.1';
const DB_NAME = 'online_job_portal';
const DB_USER = 'root';
const DB_PASS = ''; // Default XAMPP local setting. Change if configured.

function jsonResponse(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getPDO(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    try {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
        return $pdo;
    } catch (Throwable $error) {
        error_log('JobConnect DB error: ' . $error->getMessage());
        jsonResponse(500, [
            'success' => false,
            'message' => 'Database connection failed. Start MySQL in XAMPP and import schema.sql.',
        ]);
    }
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function sanitizeUser(array $user): array
{
    unset($user['password']);
    return [
        'user_id' => (int) ($user['user_id'] ?? 0),
        'name' => (string) ($user['name'] ?? ''),
        'email' => (string) ($user['email'] ?? ''),
        'phone' => (string) ($user['phone'] ?? ''),
        'user_type' => (string) ($user['user_type'] ?? 'job_seeker'),
        'headline' => (string) ($user['headline'] ?? ''),
        'location' => (string) ($user['location'] ?? ''),
        'skills' => (string) ($user['skills'] ?? ''),
        'bio' => (string) ($user['bio'] ?? ''),
        'company_name' => (string) ($user['company_name'] ?? ''),
        'created_at' => (string) ($user['created_at'] ?? ''),
    ];
}

function currentUser(PDO $pdo): ?array
{
    $userId = $_SESSION['user_id'] ?? null;
    if (!$userId) {
        return null;
    }

    $stmt = $pdo->prepare(
        "SELECT u.*, c.company_name
         FROM users u
         LEFT JOIN companies c ON c.owner_user_id = u.user_id
         WHERE u.user_id = :id
         LIMIT 1"
    );
    $stmt->execute(['id' => (int) $userId]);
    $user = $stmt->fetch();
    if (!$user) {
        unset($_SESSION['user_id'], $_SESSION['user_type']);
        return null;
    }

    return sanitizeUser($user);
}

function requireAuth(PDO $pdo, ?string $requiredRole = null): array
{
    $user = currentUser($pdo);
    if (!$user) {
        jsonResponse(401, ['success' => false, 'message' => 'Please log in to continue.']);
    }
    if ($requiredRole !== null && $user['user_type'] !== $requiredRole) {
        jsonResponse(403, [
            'success' => false,
            'message' => 'This action requires a ' . str_replace('_', ' ', $requiredRole) . ' account.',
        ]);
    }
    return $user;
}

function jobSelectSql(): string
{
    return "SELECT j.job_id, j.company_id, j.employer_id, j.job_title, j.location,
                   j.salary, j.salary_min, j.job_type, j.experience, j.skills,
                   j.description, j.responsibilities, j.requirements, j.status, j.posted_date,
                   c.company_name, c.industry AS company_industry, c.website AS company_website,
                   c.description AS company_description,
                   (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.job_id) AS applicants_count
            FROM jobs j
            JOIN companies c ON c.company_id = j.company_id";
}
