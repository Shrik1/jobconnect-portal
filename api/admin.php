<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getPDO();
$action = $_GET['action'] ?? ($_POST['action'] ?? 'overview');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'overview') {
    $applications = $pdo->query(
        "SELECT a.application_id, a.job_id, a.user_id, a.applicant_name, a.applicant_email,
                a.applicant_phone, a.resume, a.cover_letter, a.application_date,
                COALESCE(a.applied_at, a.application_date) AS applied_at, a.status,
                j.job_title, j.location AS job_location, j.job_type,
                c.company_name, u.name AS account_name, u.headline AS candidate_headline, u.skills AS candidate_skills
         FROM applications a
         JOIN jobs j ON j.job_id = a.job_id
         JOIN companies c ON c.company_id = j.company_id
         JOIN users u ON u.user_id = a.user_id
         ORDER BY applied_at DESC, a.application_id DESC"
    )->fetchAll();

    $users = $pdo->query(
        "SELECT user_id, name, email, phone, user_type, headline, location, skills, created_at
         FROM users
         ORDER BY user_id DESC"
    )->fetchAll();

    $jobs = $pdo->query(
        "SELECT j.job_id, j.job_title, c.company_name, j.location, j.job_type, j.salary,
                j.experience, j.status, j.posted_date,
                (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.job_id) AS applicants_count
         FROM jobs j
         JOIN companies c ON c.company_id = j.company_id
         ORDER BY j.job_id DESC"
    )->fetchAll();

    $companies = $pdo->query(
        "SELECT c.company_id, c.company_name, c.industry, c.location, c.owner_user_id, c.created_at,
                (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.company_id) AS total_jobs
         FROM companies c
         ORDER BY c.company_id ASC"
    )->fetchAll();

    $savedJobs = $pdo->query(
        "SELECT s.saved_id, s.user_id, u.name AS user_name, u.email AS user_email,
                s.job_id, j.job_title, c.company_name, s.created_at
         FROM saved_jobs s
         JOIN users u ON u.user_id = s.user_id
         JOIN jobs j ON j.job_id = s.job_id
         JOIN companies c ON c.company_id = j.company_id
         ORDER BY s.saved_id DESC"
    )->fetchAll();

    $seekersCount = count(array_filter($users, static fn (array $u): bool => $u['user_type'] === 'job_seeker'));
    $employersCount = count(array_filter($users, static fn (array $u): bool => $u['user_type'] === 'employer'));

    jsonResponse(200, [
        'success' => true,
        'engine' => 'MySQL (PDO)',
        'database' => DB_NAME,
        'counts' => [
            'users' => count($users),
            'seekers' => $seekersCount,
            'employers' => $employersCount,
            'companies' => count($companies),
            'jobs' => count($jobs),
            'applications' => count($applications),
            'saved_jobs' => count($savedJobs),
        ],
        'tables' => [
            'applications' => $applications,
            'users' => $users,
            'jobs' => $jobs,
            'companies' => $companies,
            'saved_jobs' => $savedJobs,
        ],
    ]);
}

if ($action === 'query') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required for read-only SQL query.']);
    }

    $data = readJsonBody();
    $sql = trim((string) ($data['sql'] ?? ''));
    $sqlNoTrailing = rtrim($sql, "; \t\n\r\0\x0B");

    if ($sqlNoTrailing === '' || !preg_match('/^\s*SELECT\b/i', $sqlNoTrailing)) {
        jsonResponse(400, ['success' => false, 'message' => 'Only read-only SELECT queries are permitted here.']);
    }
    if (str_contains($sqlNoTrailing, ';') || preg_match('/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|REPLACE|GRANT|REVOKE|INTO\s+OUTFILE)\b/i', $sqlNoTrailing)) {
        jsonResponse(400, ['success' => false, 'message' => 'Mutating or multi-statement SQL is blocked in the viewer.']);
    }
    if (preg_match('/\bpassword\b/i', $sqlNoTrailing)) {
        jsonResponse(400, ['success' => false, 'message' => 'Selecting the password column is blocked for privacy.']);
    }

    try {
        $stmt = $pdo->query($sqlNoTrailing);
        $rows = $stmt->fetchAll();
        $columns = count($rows) > 0 ? array_keys($rows[0]) : [];
        jsonResponse(200, [
            'success' => true,
            'columns' => $columns,
            'rows' => array_slice($rows, 0, 200),
            'row_count' => count($rows),
        ]);
    } catch (Throwable $error) {
        jsonResponse(400, ['success' => false, 'message' => 'SQL error: ' . $error->getMessage()]);
    }
}

jsonResponse(400, ['success' => false, 'message' => 'Unsupported admin action.']);
