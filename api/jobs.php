<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getPDO();
$mode = $_GET['mode'] ?? ($_POST['mode'] ?? 'list');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($mode === 'list') {
    $includeClosed = ($_GET['include_closed'] ?? '') === '1';
    $where = $includeClosed ? '' : " WHERE j.status = 'Open'";
    $stmt = $pdo->query(jobSelectSql() . $where . " ORDER BY j.posted_date DESC, j.job_id DESC");
    jsonResponse(200, ['success' => true, 'jobs' => $stmt->fetchAll()]);
}

if ($mode === 'detail') {
    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
    if (!$id || $id < 1) {
        jsonResponse(400, ['success' => false, 'message' => 'A valid job ID is required.']);
    }

    $stmt = $pdo->prepare(jobSelectSql() . ' WHERE j.job_id = :id LIMIT 1');
    $stmt->execute(['id' => $id]);
    $job = $stmt->fetch();
    if (!$job) {
        jsonResponse(404, ['success' => false, 'message' => 'Job not found.']);
    }

    $user = currentUser($pdo);
    $job['already_applied'] = false;
    $job['application_status'] = null;
    $job['is_saved'] = false;

    if ($user) {
        $appStmt = $pdo->prepare('SELECT status FROM applications WHERE job_id = :job_id AND user_id = :user_id LIMIT 1');
        $appStmt->execute(['job_id' => $id, 'user_id' => $user['user_id']]);
        $app = $appStmt->fetch();
        if ($app) {
            $job['already_applied'] = true;
            $job['application_status'] = $app['status'];
        }

        $savedStmt = $pdo->prepare('SELECT saved_id FROM saved_jobs WHERE job_id = :job_id AND user_id = :user_id LIMIT 1');
        $savedStmt->execute(['job_id' => $id, 'user_id' => $user['user_id']]);
        $job['is_saved'] = (bool) $savedStmt->fetch();
    }

    jsonResponse(200, ['success' => true, 'job' => $job]);
}

if ($mode === 'create') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required to create a job.']);
    }

    $user = requireAuth($pdo, 'employer');
    $data = readJsonBody();

    $companyName = trim((string) ($data['company_name'] ?? $user['company_name'] ?? ''));
    $jobTitle = trim((string) ($data['job_title'] ?? ''));
    $location = trim((string) ($data['location'] ?? ''));
    $jobType = trim((string) ($data['job_type'] ?? 'Full-time'));
    $salary = trim((string) ($data['salary'] ?? 'Competitive'));
    $salaryMin = max(0, (int) ($data['salary_min'] ?? 0));
    $experience = trim((string) ($data['experience'] ?? 'Fresher'));
    $skills = trim((string) ($data['skills'] ?? ''));
    $description = trim((string) ($data['description'] ?? ''));
    $responsibilities = trim((string) ($data['responsibilities'] ?? ''));
    $requirements = trim((string) ($data['requirements'] ?? ''));

    if ($companyName === '' || $jobTitle === '' || $location === '' || $description === '') {
        jsonResponse(400, ['success' => false, 'message' => 'Company name, job title, location, and description are required.']);
    }

    if ($responsibilities === '') {
        $responsibilities = "Contribute to {$companyName} as {$jobTitle}|Collaborate across engineering and product teams";
    }
    if ($requirements === '') {
        $requirements = "Experience level: {$experience}" . ($skills !== '' ? "|Skills: {$skills}" : '');
    }

    $pdo->beginTransaction();
    try {
        $findCompany = $pdo->prepare('SELECT company_id FROM companies WHERE LOWER(company_name) = LOWER(:name) LIMIT 1');
        $findCompany->execute(['name' => $companyName]);
        $company = $findCompany->fetch();

        if ($company) {
            $companyId = (int) $company['company_id'];
        } else {
            $insertCompany = $pdo->prepare(
                'INSERT INTO companies (owner_user_id, company_name, location, description)
                 VALUES (:owner_id, :name, :location, :description)'
            );
            $insertCompany->execute([
                'owner_id' => $user['user_id'],
                'name' => $companyName,
                'location' => $location,
                'description' => "{$companyName} hiring on JobConnect.",
            ]);
            $companyId = (int) $pdo->lastInsertId();
        }

        $insertJob = $pdo->prepare(
            "INSERT INTO jobs (company_id, employer_id, job_title, location, salary, salary_min, job_type, experience, skills, description, responsibilities, requirements, status, posted_date)
             VALUES (:company_id, :employer_id, :job_title, :location, :salary, :salary_min, :job_type, :experience, :skills, :description, :responsibilities, :requirements, 'Open', CURRENT_DATE)"
        );
        $insertJob->execute([
            'company_id' => $companyId,
            'employer_id' => $user['user_id'],
            'job_title' => $jobTitle,
            'location' => $location,
            'salary' => $salary,
            'salary_min' => $salaryMin,
            'job_type' => $jobType,
            'experience' => $experience,
            'skills' => $skills,
            'description' => $description,
            'responsibilities' => $responsibilities,
            'requirements' => $requirements,
        ]);

        $newJobId = (int) $pdo->lastInsertId();
        $pdo->commit();

        $fetch = $pdo->prepare(jobSelectSql() . ' WHERE j.job_id = :id LIMIT 1');
        $fetch->execute(['id' => $newJobId]);

        jsonResponse(201, [
            'success' => true,
            'message' => 'Job published successfully.',
            'job' => $fetch->fetch(),
        ]);
    } catch (Throwable $error) {
        $pdo->rollBack();
        error_log('Create job error: ' . $error->getMessage());
        jsonResponse(500, ['success' => false, 'message' => 'Unable to publish job.']);
    }
}

if ($mode === 'update') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required.']);
    }

    $user = requireAuth($pdo, 'employer');
    $data = readJsonBody();
    $jobId = (int) ($data['job_id'] ?? 0);
    if ($jobId < 1) {
        jsonResponse(400, ['success' => false, 'message' => 'Valid job_id is required.']);
    }

    $check = $pdo->prepare('SELECT * FROM jobs WHERE job_id = :id AND employer_id = :employer_id LIMIT 1');
    $check->execute(['id' => $jobId, 'employer_id' => $user['user_id']]);
    $existing = $check->fetch();
    if (!$existing) {
        jsonResponse(404, ['success' => false, 'message' => 'Job not found or permission denied.']);
    }

    $status = in_array($data['status'] ?? $existing['status'], ['Open', 'Closed'], true)
        ? ($data['status'] ?? $existing['status'])
        : $existing['status'];

    $stmt = $pdo->prepare(
        'UPDATE jobs
         SET job_title = :title, location = :location, salary = :salary, salary_min = :salary_min,
             job_type = :job_type, experience = :experience, skills = :skills,
             description = :description, status = :status
         WHERE job_id = :id AND employer_id = :employer_id'
    );
    $stmt->execute([
        'title' => trim((string) ($data['job_title'] ?? $existing['job_title'])),
        'location' => trim((string) ($data['location'] ?? $existing['location'])),
        'salary' => trim((string) ($data['salary'] ?? $existing['salary'])),
        'salary_min' => (int) ($data['salary_min'] ?? $existing['salary_min']),
        'job_type' => trim((string) ($data['job_type'] ?? $existing['job_type'])),
        'experience' => trim((string) ($data['experience'] ?? $existing['experience'])),
        'skills' => trim((string) ($data['skills'] ?? $existing['skills'])),
        'description' => trim((string) ($data['description'] ?? $existing['description'])),
        'status' => $status,
        'id' => $jobId,
        'employer_id' => $user['user_id'],
    ]);

    $fetch = $pdo->prepare(jobSelectSql() . ' WHERE j.job_id = :id LIMIT 1');
    $fetch->execute(['id' => $jobId]);
    jsonResponse(200, ['success' => true, 'message' => 'Job updated.', 'job' => $fetch->fetch()]);
}

if ($mode === 'delete') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required.']);
    }

    $user = requireAuth($pdo, 'employer');
    $data = readJsonBody();
    $jobId = (int) ($data['job_id'] ?? 0);
    if ($jobId < 1) {
        jsonResponse(400, ['success' => false, 'message' => 'Valid job_id is required.']);
    }

    $stmt = $pdo->prepare('DELETE FROM jobs WHERE job_id = :id AND employer_id = :employer_id');
    $stmt->execute(['id' => $jobId, 'employer_id' => $user['user_id']]);
    if ($stmt->rowCount() === 0) {
        jsonResponse(404, ['success' => false, 'message' => 'Job not found or permission denied.']);
    }

    jsonResponse(200, ['success' => true, 'message' => 'Job removed.']);
}

jsonResponse(400, ['success' => false, 'message' => 'Unsupported jobs API mode.']);
