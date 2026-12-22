<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getPDO();
$user = requireAuth($pdo);

if ($user['user_type'] === 'employer') {
    $jobsStmt = $pdo->prepare(jobSelectSql() . ' WHERE j.employer_id = :employer_id ORDER BY j.posted_date DESC, j.job_id DESC');
    $jobsStmt->execute(['employer_id' => $user['user_id']]);
    $jobs = $jobsStmt->fetchAll();

    $appStmt = $pdo->prepare(
        "SELECT a.*, j.job_title, c.company_name, u.skills AS candidate_skills, u.headline AS candidate_headline
         FROM applications a
         JOIN jobs j ON j.job_id = a.job_id
         JOIN companies c ON c.company_id = j.company_id
         JOIN users u ON u.user_id = a.user_id
         WHERE j.employer_id = :employer_id
         ORDER BY a.application_date DESC, a.application_id DESC"
    );
    $appStmt->execute(['employer_id' => $user['user_id']]);
    $applicants = $appStmt->fetchAll();

    $openCount = count(array_filter($jobs, static fn (array $j): bool => ($j['status'] ?? 'Open') === 'Open'));
    $shortlistedCount = count(array_filter($applicants, static fn (array $a): bool => in_array($a['status'] ?? '', ['Shortlisted', 'Interview', 'Hired'], true)));

    jsonResponse(200, [
        'success' => true,
        'user' => $user,
        'stats' => [
            'posted_jobs' => count($jobs),
            'open_jobs' => $openCount,
            'total_applicants' => count($applicants),
            'shortlisted' => $shortlistedCount,
        ],
        'jobs' => $jobs,
        'applicants' => $applicants,
    ]);
}

$appsStmt = $pdo->prepare(
    "SELECT a.*, j.job_title, j.location, j.salary, j.job_type, c.company_name
     FROM applications a
     JOIN jobs j ON j.job_id = a.job_id
     JOIN companies c ON c.company_id = j.company_id
     WHERE a.user_id = :user_id
     ORDER BY a.application_date DESC, a.application_id DESC"
);
$appsStmt->execute(['user_id' => $user['user_id']]);
$applications = $appsStmt->fetchAll();

$savedStmt = $pdo->prepare(
    jobSelectSql() . ' JOIN saved_jobs s ON s.job_id = j.job_id WHERE s.user_id = :user_id ORDER BY s.created_at DESC'
);
$savedStmt->execute(['user_id' => $user['user_id']]);
$savedJobs = $savedStmt->fetchAll();

$shortlistedCount = count(array_filter($applications, static fn (array $a): bool => in_array($a['status'] ?? '', ['Shortlisted', 'Interview', 'Hired'], true)));

jsonResponse(200, [
    'success' => true,
    'user' => $user,
    'stats' => [
        'applications_sent' => count($applications),
        'shortlisted' => $shortlistedCount,
        'saved_jobs' => count($savedJobs),
    ],
    'applications' => $applications,
    'saved_jobs' => $savedJobs,
]);
