<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getPDO();
$stmt = $pdo->query(
    "SELECT c.company_id, c.company_name, c.industry, c.location, c.description, c.website,
            COUNT(j.job_id) AS open_roles
     FROM companies c
     LEFT JOIN jobs j ON j.company_id = c.company_id AND j.status = 'Open'
     GROUP BY c.company_id
     ORDER BY open_roles DESC, c.company_name ASC"
);

jsonResponse(200, ['success' => true, 'companies' => $stmt->fetchAll()]);
