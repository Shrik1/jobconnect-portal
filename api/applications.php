<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getPDO();
$action = $_GET['action'] ?? ($_POST['action'] ?? 'my_applications');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'apply') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required to submit application.']);
    }

    $user = requireAuth($pdo);
    if ($user['user_type'] === 'employer') {
        jsonResponse(403, ['success' => false, 'message' => 'Please use a Job Seeker account to apply for jobs.']);
    }

    $isMultipart = str_contains(strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? '')), 'multipart/form-data');
    $data = $isMultipart ? $_POST : readJsonBody();

    $jobId = (int) ($data['job_id'] ?? 0);
    $applicantName = trim((string) ($data['applicant_name'] ?? $user['name']));
    $applicantEmail = trim((string) ($data['applicant_email'] ?? $user['email']));
    $applicantPhone = trim((string) ($data['applicant_phone'] ?? $user['phone']));
    $coverLetter = trim((string) ($data['cover_letter'] ?? ''));

    if ($jobId < 1) {
        jsonResponse(400, ['success' => false, 'message' => 'Please select a valid job to apply for.']);
    }
    if ($applicantName === '' || $applicantEmail === '') {
        jsonResponse(400, ['success' => false, 'message' => 'Full name and email are required.']);
    }

    $jobStmt = $pdo->prepare("SELECT job_id, job_title, status FROM jobs WHERE job_id = :id LIMIT 1");
    $jobStmt->execute(['id' => $jobId]);
    $job = $jobStmt->fetch();
    if (!$job) {
        jsonResponse(404, ['success' => false, 'message' => 'Selected job was not found.']);
    }
    if (($job['status'] ?? 'Open') !== 'Open') {
        jsonResponse(400, ['success' => false, 'message' => 'This job is no longer accepting applications.']);
    }

    $dupStmt = $pdo->prepare('SELECT application_id FROM applications WHERE job_id = :job_id AND user_id = :user_id LIMIT 1');
    $dupStmt->execute(['job_id' => $jobId, 'user_id' => $user['user_id']]);
    if ($dupStmt->fetch()) {
        jsonResponse(409, ['success' => false, 'message' => 'You have already applied for this position.']);
    }

    $resumeStoredPath = '';
    if (isset($_FILES['resume']) && is_array($_FILES['resume']) && ($_FILES['resume']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
        $file = $_FILES['resume'];
        if (($file['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) {
            jsonResponse(400, ['success' => false, 'message' => 'Resume upload failed. Please try again.']);
        }
        if (($file['size'] ?? 0) > 5 * 1024 * 1024) {
            jsonResponse(400, ['success' => false, 'message' => 'Resume file must be 5 MB or smaller.']);
        }

        $ext = strtolower(pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));
        if (!in_array($ext, ['pdf', 'doc', 'docx'], true)) {
            jsonResponse(400, ['success' => false, 'message' => 'Only PDF, DOC, or DOCX resumes are supported.']);
        }

        $uploadDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'resumes';
        if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
            jsonResponse(500, ['success' => false, 'message' => 'Unable to prepare resume upload directory.']);
        }

        $safeName = 'resume_' . $user['user_id'] . '_' . $jobId . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        $target = $uploadDir . DIRECTORY_SEPARATOR . $safeName;
        if (!move_uploaded_file((string) $file['tmp_name'], $target)) {
            jsonResponse(500, ['success' => false, 'message' => 'Could not save uploaded resume.']);
        }
        $resumeStoredPath = 'uploads/resumes/' . $safeName;
    } else {
        $resumeStoredPath = trim((string) ($data['resume_name'] ?? ''));
    }

    $insert = $pdo->prepare(
        "INSERT INTO applications (job_id, user_id, applicant_name, applicant_email, applicant_phone, resume, cover_letter, application_date, status)
         VALUES (:job_id, :user_id, :name, :email, :phone, :resume, :cover, CURRENT_DATE, 'Pending')"
    );
    $insert->execute([
        'job_id' => $jobId,
        'user_id' => $user['user_id'],
        'name' => $applicantName,
        'email' => $applicantEmail,
        'phone' => $applicantPhone,
        'resume' => $resumeStoredPath,
        'cover' => $coverLetter,
    ]);

    jsonResponse(201, [
        'success' => true,
        'message' => 'Application submitted successfully.',
        'application_id' => (int) $pdo->lastInsertId(),
    ]);
}

if ($action === 'my_applications') {
    $user = requireAuth($pdo);
    $stmt = $pdo->prepare(
        "SELECT a.*, j.job_title, j.location, j.salary, j.job_type, c.company_name
         FROM applications a
         JOIN jobs j ON j.job_id = a.job_id
         JOIN companies c ON c.company_id = j.company_id
         WHERE a.user_id = :user_id
         ORDER BY a.application_date DESC, a.application_id DESC"
    );
    $stmt->execute(['user_id' => $user['user_id']]);
    jsonResponse(200, ['success' => true, 'applications' => $stmt->fetchAll()]);
}

if ($action === 'employer_applicants') {
    $user = requireAuth($pdo, 'employer');
    $jobId = filter_input(INPUT_GET, 'job_id', FILTER_VALIDATE_INT);

    $sql = "SELECT a.*, j.job_title, c.company_name, u.skills AS candidate_skills, u.headline AS candidate_headline
            FROM applications a
            JOIN jobs j ON j.job_id = a.job_id
            JOIN companies c ON c.company_id = j.company_id
            JOIN users u ON u.user_id = a.user_id
            WHERE j.employer_id = :employer_id";
    $params = ['employer_id' => $user['user_id']];

    if ($jobId) {
        $sql .= ' AND j.job_id = :job_id';
        $params['job_id'] = $jobId;
    }
    $sql .= ' ORDER BY a.application_date DESC, a.application_id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    jsonResponse(200, ['success' => true, 'applicants' => $stmt->fetchAll()]);
}

if ($action === 'update_status') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required.']);
    }

    $user = requireAuth($pdo, 'employer');
    $data = readJsonBody();
    $applicationId = (int) ($data['application_id'] ?? 0);
    $status = trim((string) ($data['status'] ?? ''));

    $allowed = ['Pending', 'Shortlisted', 'Interview', 'Rejected', 'Hired'];
    if ($applicationId < 1 || !in_array($status, $allowed, true)) {
        jsonResponse(400, ['success' => false, 'message' => 'Valid application_id and status are required.']);
    }

    $check = $pdo->prepare(
        "SELECT a.application_id
         FROM applications a
         JOIN jobs j ON j.job_id = a.job_id
         WHERE a.application_id = :app_id AND j.employer_id = :employer_id
         LIMIT 1"
    );
    $check->execute(['app_id' => $applicationId, 'employer_id' => $user['user_id']]);
    if (!$check->fetch()) {
        jsonResponse(404, ['success' => false, 'message' => 'Application not found or permission denied.']);
    }

    $stmt = $pdo->prepare('UPDATE applications SET status = :status WHERE application_id = :app_id');
    $stmt->execute(['status' => $status, 'app_id' => $applicationId]);

    jsonResponse(200, ['success' => true, 'message' => 'Application status updated.', 'status' => $status]);
}

jsonResponse(400, ['success' => false, 'message' => 'Unsupported applications action.']);
