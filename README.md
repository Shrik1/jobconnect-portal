# JobConnect — Full-Stack Online Job Portal

A full-stack university web portal connecting **Job Seekers** and **Employers** with authentication, role-based dashboards, job search & filtering, resume uploads, and a live database inspector.

**Live Site:** https://jobconnect2.netlify.app  
**Live Database Viewer:** https://jobconnect2.netlify.app/admin.html

---

## Features

- **Role-Based Authentication (`register.html`, `login.html`)**: Separate signup flows for **Job Seekers** and **Employers / Recruiters**, hashed passwords (`scrypt` / PHP `password_hash`), `HttpOnly` session cookies, and 1-click Demo accounts.
- **Job Search & Discovery (`index.html`, `jobs.html`, `job-details.html`, `companies.html`)**: Search by keyword/location, filter by location, job type, minimum salary (LPA), experience, skills, and saved bookmarks; sort and paginate results; persistent Light/Dark mode.
- **Role-Based Workspace (`dashboard.html`)**:
  - **Job Seekers**: Track application statuses (`Pending`, `Shortlisted`, `Interview`, `Hired`, `Rejected`), view uploaded resumes, manage saved jobs, and edit profile.
  - **Employers**: Publish new roles (`post-job.html`), edit/close/delete jobs, review candidate applications, open resumes, and update candidate statuses.
- **Resume Upload Applications (`apply.html`)**: Accepts PDF/DOC/DOCX uploads (up to 5 MB) with duplicate-application protection.
- **Live Database Inspector (`admin.html`)**: Displays exact `applied_at` timestamps of who applied and when, 5-table inspector (`applications`, `users`, `jobs`, `companies`, `saved_jobs`), CSV export, auto-refresh, and a read-only `SELECT` SQL query console.

---

## Tech Stack & Deployment Modes

| Mode | Backend | Database | How to Run |
|---|---|---|---|
| **Netlify Cloud** | `netlify/functions/api.mjs` | Netlify Blobs (`@netlify/blobs`) | `npx netlify-cli deploy --prod` or connect GitHub repo |
| **Local Demo Server** | `server.js` (Node.js) | SQLite (`data/jobconnect.db`) | Double-click `Start_JobConnect_Server.bat` |
| **XAMPP (SRS Stack)** | PHP 8 PDO (`api/*.php`) | MySQL (`schema.sql`) | Import `schema.sql` in phpMyAdmin & copy to `htdocs` |
| **Static Fallback** | `js/static-fallback.js` | Browser `localStorage` | Automatic fallback on static-only hosts |

---

## Demo Credentials

- **Job Seeker:** `seeker@jobconnect.local` / `Demo@123`
- **Employer:** `employer@jobconnect.local` / `Demo@123`
