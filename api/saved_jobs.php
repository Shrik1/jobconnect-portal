<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getPDO();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $user = currentUser($pdo);
    if (!$user) {
        jsonResponse(200, ['success' => true, 'saved_ids' => [], 'jobs' => []]);
    }

    $stmt = $pdo->prepare(
        jobSelectSql() . " JOIN saved_jobs s ON s.job_id = j.job_id WHERE s.user_id = :user_id ORDER BY s.created_at DESC"
    );
    $stmt->execute(['user_id' => $user['user_id']]);
    $jobs = $stmt->fetchAll();
    $ids = array_map(static fn (array $row): string => (string) $row['job_id'], $jobs);

    jsonResponse(200, ['success' => true, 'saved_ids' => $ids, 'jobs' => $jobs]);
}

if ($method === 'POST') {
    $user = requireAuth($pdo);
    $data = readJsonBody();
    $jobId = (int) ($data['job_id'] ?? 0);

    if ($jobId < 1) {
        jsonResponse(400, ['success' => false, 'message' => 'Valid job_id is required.']);
    }

    $check = $pdo->prepare('SELECT saved_id FROM saved_jobs WHERE user_id = :user_id AND job_id = :job_id LIMIT 1');
    $check->execute(['user_id' => $user['user_id'], 'job_id' => $jobId]);
    $existing = $check->fetch();

    if ($existing) {
        $pdo->prepare('DELETE FROM saved_jobs WHERE saved_id = :id')->execute(['id' => $existing['saved_id']]);
        $saved = false;
    } else {
        $pdo->prepare('INSERT INTO saved_jobs (user_id, job_id) VALUES (:user_id, :job_id)')->execute([
            'user_id' => $user['user_id'],
            'job_id' => $jobId,
        ]);
        $saved = true;
    }

    $list = $pdo->prepare('SELECT job_id FROM saved_jobs WHERE user_id = :user_id');
    $list->execute(['user_id' => $user['user_id']]);
    $ids = array_map(static fn (array $row): string => (string) $row['job_id'], $list->fetchAll());

    jsonResponse(200, ['success' => true, 'saved' => $saved, 'saved_ids' => $ids]);
}

jsonResponse(405, ['success' => false, 'message' => 'Unsupported method.']);
