<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getPDO();
$action = $_GET['action'] ?? ($_POST['action'] ?? 'me');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'me') {
    $user = currentUser($pdo);
    jsonResponse(200, [
        'success' => true,
        'authenticated' => $user !== null,
        'user' => $user,
    ]);
}

if ($action === 'register') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required for registration.']);
    }

    $data = readJsonBody();
    $name = trim((string) ($data['name'] ?? ''));
    $email = strtolower(trim((string) ($data['email'] ?? '')));
    $password = (string) ($data['password'] ?? '');
    $phone = trim((string) ($data['phone'] ?? ''));
    $userType = ($data['user_type'] ?? 'job_seeker') === 'employer' ? 'employer' : 'job_seeker';
    $companyName = trim((string) ($data['company_name'] ?? ''));
    $location = trim((string) ($data['location'] ?? ''));
    $headline = trim((string) ($data['headline'] ?? ''));
    $skills = trim((string) ($data['skills'] ?? ''));

    if ($name === '' || $email === '' || $password === '') {
        jsonResponse(400, ['success' => false, 'message' => 'Name, email, and password are required.']);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(400, ['success' => false, 'message' => 'Please enter a valid email address.']);
    }
    if (strlen($password) < 6) {
        jsonResponse(400, ['success' => false, 'message' => 'Password must be at least 6 characters.']);
    }
    if ($userType === 'employer' && $companyName === '') {
        jsonResponse(400, ['success' => false, 'message' => 'Company name is required for employer accounts.']);
    }

    $exists = $pdo->prepare('SELECT user_id FROM users WHERE email = :email LIMIT 1');
    $exists->execute(['email' => $email]);
    if ($exists->fetch()) {
        jsonResponse(409, ['success' => false, 'message' => 'An account with this email already exists.']);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO users (name, email, password, phone, user_type, headline, location, skills)
             VALUES (:name, :email, :password, :phone, :user_type, :headline, :location, :skills)'
        );
        $stmt->execute([
            'name' => $name,
            'email' => $email,
            'password' => $hash,
            'phone' => $phone,
            'user_type' => $userType,
            'headline' => $headline !== '' ? $headline : ($userType === 'employer' ? 'Hiring Manager' : 'Job Seeker'),
            'location' => $location,
            'skills' => $skills,
        ]);
        $userId = (int) $pdo->lastInsertId();

        if ($userType === 'employer' && $companyName !== '') {
            $companyStmt = $pdo->prepare(
                'INSERT INTO companies (owner_user_id, company_name, location, description)
                 VALUES (:owner_id, :company_name, :location, :description)'
            );
            $companyStmt->execute([
                'owner_id' => $userId,
                'company_name' => $companyName,
                'location' => $location !== '' ? $location : 'India',
                'description' => $companyName . ' hiring profile on JobConnect.',
            ]);
        }

        $pdo->commit();
        session_regenerate_id(true);
        $_SESSION['user_id'] = $userId;
        $_SESSION['user_type'] = $userType;

        $user = currentUser($pdo);
        jsonResponse(201, [
            'success' => true,
            'message' => 'Account created successfully.',
            'user' => $user,
        ]);
    } catch (Throwable $error) {
        $pdo->rollBack();
        error_log('Register error: ' . $error->getMessage());
        jsonResponse(500, ['success' => false, 'message' => 'Unable to create account.']);
    }
}

if ($action === 'login') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required for login.']);
    }

    $data = readJsonBody();
    $email = strtolower(trim((string) ($data['email'] ?? '')));
    $password = (string) ($data['password'] ?? '');

    if ($email === '' || $password === '') {
        jsonResponse(400, ['success' => false, 'message' => 'Email and password are required.']);
    }

    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
    $stmt->execute(['email' => $email]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($password, (string) $row['password'])) {
        jsonResponse(401, ['success' => false, 'message' => 'Invalid email or password.']);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $row['user_id'];
    $_SESSION['user_type'] = (string) $row['user_type'];

    $user = currentUser($pdo);
    jsonResponse(200, [
        'success' => true,
        'message' => 'Signed in successfully.',
        'user' => $user,
    ]);
}

if ($action === 'demo') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required for demo sign-in.']);
    }

    $data = readJsonBody();
    $role = ($data['role'] ?? 'job_seeker') === 'employer' ? 'employer' : 'job_seeker';
    $demoEmail = $role === 'employer' ? 'employer@jobconnect.local' : 'seeker@jobconnect.local';

    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
    $stmt->execute(['email' => $demoEmail]);
    $row = $stmt->fetch();

    if (!$row) {
        $hash = password_hash('Demo@123', PASSWORD_DEFAULT);
        $pdo->beginTransaction();
        try {
            $insert = $pdo->prepare(
                'INSERT INTO users (name, email, password, phone, user_type, headline, location, skills)
                 VALUES (:name, :email, :password, :phone, :user_type, :headline, :location, :skills)'
            );
            $insert->execute([
                'name' => $role === 'employer' ? 'Aarav Mehta (Nova Labs)' : 'Riya Sharma',
                'email' => $demoEmail,
                'password' => $hash,
                'phone' => $role === 'employer' ? '9876543210' : '9123456780',
                'user_type' => $role,
                'headline' => $role === 'employer' ? 'Engineering Hiring Lead' : 'Frontend & Full-Stack Candidate',
                'location' => $role === 'employer' ? 'Bengaluru, Karnataka' : 'Pune, Maharashtra',
                'skills' => $role === 'employer' ? 'Hiring, Engineering' : 'HTML, CSS, JavaScript, React, SQL',
            ]);
            $userId = (int) $pdo->lastInsertId();

            if ($role === 'employer') {
                $pdo->prepare(
                    'INSERT INTO companies (owner_user_id, company_name, industry, location, description)
                     VALUES (:owner_id, :name, :industry, :location, :description)'
                )->execute([
                    'owner_id' => $userId,
                    'name' => 'Nova Labs',
                    'industry' => 'Technology',
                    'location' => 'Bengaluru, Karnataka',
                    'description' => 'Product engineering studio hiring across frontend and backend tracks.',
                ]);
            }
            $pdo->commit();
        } catch (Throwable $error) {
            $pdo->rollBack();
            jsonResponse(500, ['success' => false, 'message' => 'Failed to initialize demo account.']);
        }
    }

    $stmt->execute(['email' => $demoEmail]);
    $row = $stmt->fetch();

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $row['user_id'];
    $_SESSION['user_type'] = (string) $row['user_type'];

    jsonResponse(200, [
        'success' => true,
        'message' => 'Signed in with demo account.',
        'user' => currentUser($pdo),
    ]);
}

if ($action === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], (bool) $params['secure'], (bool) $params['httponly']);
    }
    session_destroy();
    jsonResponse(200, ['success' => true, 'message' => 'Signed out.']);
}

if ($action === 'update_profile') {
    if ($method !== 'POST') {
        jsonResponse(405, ['success' => false, 'message' => 'POST required.']);
    }

    $user = requireAuth($pdo);
    $data = readJsonBody();

    $name = trim((string) ($data['name'] ?? $user['name']));
    $phone = trim((string) ($data['phone'] ?? $user['phone']));
    $headline = trim((string) ($data['headline'] ?? $user['headline']));
    $location = trim((string) ($data['location'] ?? $user['location']));
    $skills = trim((string) ($data['skills'] ?? $user['skills']));
    $bio = trim((string) ($data['bio'] ?? $user['bio']));
    $companyName = trim((string) ($data['company_name'] ?? ''));

    if ($name === '') {
        jsonResponse(400, ['success' => false, 'message' => 'Full name cannot be empty.']);
    }

    $stmt = $pdo->prepare(
        'UPDATE users SET name = :name, phone = :phone, headline = :headline, location = :location, skills = :skills, bio = :bio
         WHERE user_id = :id'
    );
    $stmt->execute([
        'name' => $name,
        'phone' => $phone,
        'headline' => $headline,
        'location' => $location,
        'skills' => $skills,
        'bio' => $bio,
        'id' => $user['user_id'],
    ]);

    if ($user['user_type'] === 'employer' && $companyName !== '') {
        $checkCompany = $pdo->prepare('SELECT company_id FROM companies WHERE owner_user_id = :id LIMIT 1');
        $checkCompany->execute(['id' => $user['user_id']]);
        if ($checkCompany->fetch()) {
            $pdo->prepare('UPDATE companies SET company_name = :name, location = :location WHERE owner_user_id = :id')
                ->execute(['name' => $companyName, 'location' => $location, 'id' => $user['user_id']]);
        } else {
            $pdo->prepare('INSERT INTO companies (owner_user_id, company_name, location) VALUES (:id, :name, :location)')
                ->execute(['id' => $user['user_id'], 'name' => $companyName, 'location' => $location]);
        }
    }

    jsonResponse(200, [
        'success' => true,
        'message' => 'Profile updated.',
        'user' => currentUser($pdo),
    ]);
}

jsonResponse(400, ['success' => false, 'message' => 'Unsupported auth action.']);
