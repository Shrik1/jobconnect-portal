"use strict";

/*
 * JobConnect Self-Contained Local Server & SQLite Database Runner
 * Run anytime via: node server.js  (or double-click Start_JobConnect_Server.bat)
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");

const root = __dirname;
const dataDir = path.join(root, "data");
fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, "jobconnect.db");
const port = Number(process.env.PORT || 8795);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".json": "application/json; charset=utf-8",
  ".sql": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

const sessions = new Map();
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = String(stored || "").split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(Buffer.from(key, "hex"), derived);
}

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      phone TEXT DEFAULT '',
      user_type TEXT NOT NULL DEFAULT 'job_seeker',
      headline TEXT DEFAULT '',
      location TEXT DEFAULT '',
      skills TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      created_at TEXT DEFAULT (DATETIME('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS companies (
      company_id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_user_id INTEGER NULL,
      company_name TEXT NOT NULL,
      industry TEXT DEFAULT 'Technology',
      location TEXT DEFAULT '',
      description TEXT DEFAULT '',
      website TEXT DEFAULT '',
      created_at TEXT DEFAULT (DATETIME('now', 'localtime')),
      FOREIGN KEY (owner_user_id) REFERENCES users(user_id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS jobs (
      job_id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      employer_id INTEGER NOT NULL,
      job_title TEXT NOT NULL,
      location TEXT NOT NULL,
      salary TEXT DEFAULT 'Competitive',
      salary_min INTEGER DEFAULT 0,
      job_type TEXT NOT NULL,
      experience TEXT DEFAULT 'Fresher',
      skills TEXT DEFAULT '',
      description TEXT NOT NULL,
      responsibilities TEXT DEFAULT '',
      requirements TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Open',
      posted_date TEXT NOT NULL DEFAULT (DATE('now', 'localtime')),
      FOREIGN KEY (company_id) REFERENCES companies(company_id),
      FOREIGN KEY (employer_id) REFERENCES users(user_id)
    );

    CREATE TABLE IF NOT EXISTS applications (
      application_id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      applicant_name TEXT DEFAULT '',
      applicant_email TEXT DEFAULT '',
      applicant_phone TEXT DEFAULT '',
      resume TEXT DEFAULT '',
      cover_letter TEXT DEFAULT '',
      application_date TEXT NOT NULL DEFAULT (DATE('now', 'localtime')),
      applied_at TEXT NOT NULL DEFAULT (DATETIME('now', 'localtime')),
      status TEXT NOT NULL DEFAULT 'Pending',
      FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
      UNIQUE(job_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS saved_jobs (
      saved_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      job_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (DATETIME('now', 'localtime')),
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
      FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE,
      UNIQUE(user_id, job_id)
    );
  `);

  // Safe migration for pre-existing database files missing applied_at
  const appCols = db.prepare("PRAGMA table_info(applications)").all().map(c => c.name);
  if (!appCols.includes("applied_at")) {
    db.exec("ALTER TABLE applications ADD COLUMN applied_at TEXT DEFAULT '';");
    db.exec("UPDATE applications SET applied_at = application_date || ' 12:00:00' WHERE applied_at IS NULL OR applied_at = '';");
  }

  const count = db.prepare("SELECT COUNT(*) AS c FROM jobs").get().c;
  if (count === 0) {
    db.prepare(`
      INSERT INTO users (user_id, name, email, password, phone, user_type, headline, location, skills)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(1, "Aarav Mehta (Nova Labs)", "employer@jobconnect.local", hashPassword("Demo@123"), "9876543210", "employer", "Engineering Hiring Lead", "Bengaluru, Karnataka", "Hiring, Engineering");

    db.prepare(`
      INSERT INTO users (user_id, name, email, password, phone, user_type, headline, location, skills)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(2, "Riya Sharma", "seeker@jobconnect.local", hashPassword("Demo@123"), "9123456780", "job_seeker", "Frontend & Full-Stack Candidate", "Pune, Maharashtra", "HTML, CSS, JavaScript, React, SQL");

    const companies = [
      [1, 1, "Nova Labs", "Technology", "Bengaluru, Karnataka", "Product engineering company focused on accessible frontend interfaces."],
      [2, 1, "Orbit Systems", "Software", "Pune, Maharashtra", "Enterprise software services and engineering cohort."],
      [3, 1, "Pixel & Co.", "Technology", "Remote", "Digital product studio building modern web APIs and apps."],
      [4, 1, "Stackline", "Analytics", "Mumbai, Maharashtra", "Data analytics and business intelligence team."],
      [5, 1, "Cloudnine Tech", "Software", "Hyderabad, Telangana", "Quality engineering and automation specialists."],
      [6, 1, "Brightworks", "Web Development", "Pune, Maharashtra", "Responsive websites and digital solutions for small businesses."],
      [7, 1, "BrightPath Digital", "Design", "Remote", "User-centered UI/UX design and prototyping studio."],
      [8, 1, "Vertex Infotech", "Software", "Bengaluru, Karnataka", "Scalable enterprise Java backend engineering."],
      [9, 1, "GrowthSpring Media", "Marketing", "Pune, Maharashtra", "Digital marketing, SEO, and growth strategy agency."]
    ];
    const insertComp = db.prepare("INSERT INTO companies (company_id, owner_user_id, company_name, industry, location, description) VALUES (?, ?, ?, ?, ?, ?)");
    for (const c of companies) insertComp.run(...c);

    const jobs = [
      [1, 1, 1, "Junior Frontend Developer", "Bengaluru, Karnataka", "₹4.5L – ₹6L", 450000, "Full-time", "Fresher", "React, JavaScript, CSS", "Build thoughtful, accessible product experiences alongside a small team that cares deeply about craft.", "Build responsive user interfaces|Collaborate with designers and backend developers|Improve accessibility and page performance", "HTML, CSS and JavaScript fundamentals|Basic React knowledge|Git and responsive design basics", "Open", "2026-10-26"],
      [2, 2, 1, "Graduate Software Engineer", "Pune, Maharashtra", "₹5L – ₹7.5L", 500000, "Full-time", "Fresher", "Java, SQL, Git", "Join our engineering cohort to ship reliable web products and learn through real ownership from day one.", "Implement and test software features|Work with relational databases|Participate in code reviews", "Knowledge of one programming language|Basic SQL and problem solving|Willingness to learn", "Open", "2026-10-25"],
      [3, 3, 1, "Python Developer Intern", "Remote", "₹15k – ₹25k/month", 180000, "Internship", "Fresher", "Python, Flask, MySQL", "Help build small backend features, connect APIs and learn how production web applications work.", "Write Python code|Help test REST endpoints|Work with a SQL database", "Python fundamentals|Basic HTML and SQL|Curiosity and attention to detail", "Open", "2026-10-23"],
      [4, 4, 1, "Associate Data Analyst", "Mumbai, Maharashtra", "₹4L – ₹5.5L", 400000, "Full-time", "1–2 years", "Python, SQL, Tableau", "Help teams find the story in their data through crisp dashboards, reliable reports and practical analysis.", "Clean and validate datasets|Create SQL queries and reports|Present insights clearly", "Excel and SQL knowledge|Python or BI tool exposure|Analytical thinking", "Open", "2026-10-22"],
      [5, 5, 1, "Junior QA Engineer", "Hyderabad, Telangana", "₹3.8L – ₹5L", 380000, "Full-time", "0–1 years", "Selenium, Testing, Java", "Champion quality across responsive web applications with exploratory and automated testing practices.", "Write and execute test cases|Report and verify defects|Support regression testing", "Software testing fundamentals|Clear bug reporting|Java or Selenium basics are helpful", "Open", "2026-10-21"],
      [6, 6, 1, "WordPress Developer", "Pune, Maharashtra", "₹3L – ₹4.8L", 300000, "Contract", "1–2 years", "HTML, CSS, WordPress", "Create and maintain responsive websites for small businesses with a focus on performance and usability.", "Build and update pages|Customise themes and styles|Test across screen sizes", "HTML and CSS|WordPress familiarity|Basic SEO and performance awareness", "Open", "2026-10-19"],
      [7, 7, 1, "UI/UX Design Intern", "Remote", "₹15k – ₹20k/month", 180000, "Internship", "Fresher", "Figma, Wireframing, Prototyping", "Support the design team with wireframes, prototypes and user-friendly interface concepts.", "Create wireframes|Build Figma prototypes|Apply feedback from design reviews", "Basic Figma familiarity|Interest in user-centred design|Portfolio/class project is helpful", "Open", "2026-10-18"],
      [8, 8, 1, "Java Backend Developer", "Bengaluru, Karnataka", "₹8L – ₹14L", 800000, "Full-time", "3–5 years", "Java, Spring Boot, MySQL, REST API", "Develop secure backend services and scalable APIs for business applications.", "Develop Java services|Design REST APIs|Optimise SQL queries", "Java and Spring Boot experience|Relational database knowledge|API testing", "Open", "2026-10-16"],
      [9, 9, 1, "Digital Marketing Assistant", "Pune, Maharashtra", "₹3L – ₹4.5L", 300000, "Part-time", "Fresher", "SEO, Content, Analytics, Social Media", "Assist with content planning, SEO research and performance reporting across digital channels.", "Schedule content|Research keywords|Prepare campaign reports", "Interest in digital marketing|Basic spreadsheet skills|Good writing", "Open", "2026-10-14"]
    ];
    const insertJob = db.prepare(`
      INSERT INTO jobs (job_id, company_id, employer_id, job_title, location, salary, salary_min, job_type, experience, skills, description, responsibilities, requirements, status, posted_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const j of jobs) insertJob.run(...j);
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", c => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req) {
  const buf = await readRawBody(req);
  const str = buf.toString("utf8").trim();
  if (!str) return {};
  return JSON.parse(str);
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders
  });
  res.end(JSON.stringify(payload));
}

function getCurrentUser(req) {
  const cookies = parseCookies(req);
  const sid = cookies.JobConnectSession;
  if (!sid || !sessions.has(sid)) return null;
  const userId = sessions.get(sid);
  return db.prepare(`
    SELECT u.user_id, u.name, u.email, u.phone, u.user_type, u.headline, u.location, u.skills, u.bio, u.created_at,
           c.company_name
    FROM users u
    LEFT JOIN companies c ON c.owner_user_id = u.user_id
    WHERE u.user_id = ?
    LIMIT 1
  `).get(userId) || null;
}

function createSessionHeader(userId) {
  const sid = crypto.randomBytes(24).toString("hex");
  sessions.set(sid, userId);
  return { "Set-Cookie": `JobConnectSession=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800` };
}

const JOB_SELECT = `
  SELECT j.job_id, j.company_id, j.employer_id, j.job_title, j.location,
         j.salary, j.salary_min, j.job_type, j.experience, j.skills,
         j.description, j.responsibilities, j.requirements, j.status, j.posted_date,
         c.company_name, c.industry AS company_industry, c.website AS company_website,
         c.description AS company_description,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.job_id) AS applicants_count
  FROM jobs j
  JOIN companies c ON c.company_id = j.company_id
`;

async function handleApi(req, res, pathname, searchParams) {
  const method = req.method || "GET";

  if (pathname === "/api/auth.php") {
    const action = searchParams.get("action") || "me";
    if (action === "me") {
      const user = getCurrentUser(req);
      return sendJson(res, 200, { success: true, authenticated: Boolean(user), user });
    }
    if (action === "register" && method === "POST") {
      const data = await readJson(req);
      const name = String(data.name || "").trim();
      const email = String(data.email || "").trim().toLowerCase();
      const password = String(data.password || "");
      const phone = String(data.phone || "").trim();
      const userType = data.user_type === "employer" ? "employer" : "job_seeker";
      const companyName = String(data.company_name || "").trim();
      const location = String(data.location || "").trim();
      const headline = String(data.headline || "").trim();
      const skills = String(data.skills || "").trim();

      if (!name || !email || !password) return sendJson(res, 400, { success: false, message: "Name, email, and password are required." });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { success: false, message: "Please enter a valid email address." });
      if (password.length < 6) return sendJson(res, 400, { success: false, message: "Password must be at least 6 characters." });
      if (userType === "employer" && !companyName) return sendJson(res, 400, { success: false, message: "Company name is required for employer accounts." });

      if (db.prepare("SELECT user_id FROM users WHERE email = ?").get(email)) {
        return sendJson(res, 409, { success: false, message: "An account with this email already exists." });
      }

      const info = db.prepare(`
        INSERT INTO users (name, email, password, phone, user_type, headline, location, skills)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(name, email, hashPassword(password), phone, userType, headline || (userType === "employer" ? "Hiring Manager" : "Job Seeker"), location, skills);
      const userId = Number(info.lastInsertRowid);

      if (userType === "employer") {
        db.prepare("INSERT INTO companies (owner_user_id, company_name, location, description) VALUES (?, ?, ?, ?)")
          .run(userId, companyName, location || "India", `${companyName} hiring profile on JobConnect.`);
      }

      const headers = createSessionHeader(userId);
      const user = db.prepare("SELECT u.user_id, u.name, u.email, u.phone, u.user_type, u.headline, u.location, u.skills, u.bio, u.created_at, c.company_name FROM users u LEFT JOIN companies c ON c.owner_user_id = u.user_id WHERE u.user_id = ?").get(userId);
      return sendJson(res, 201, { success: true, message: "Account created successfully.", user }, headers);
    }
    if (action === "login" && method === "POST") {
      const data = await readJson(req);
      const email = String(data.email || "").trim().toLowerCase();
      const password = String(data.password || "");
      const row = db.prepare("SELECT * FROM users WHERE email = ? LIMIT 1").get(email);
      if (!row || !verifyPassword(password, row.password)) {
        return sendJson(res, 401, { success: false, message: "Invalid email or password." });
      }
      const headers = createSessionHeader(row.user_id);
      const user = db.prepare("SELECT u.user_id, u.name, u.email, u.phone, u.user_type, u.headline, u.location, u.skills, u.bio, u.created_at, c.company_name FROM users u LEFT JOIN companies c ON c.owner_user_id = u.user_id WHERE u.user_id = ?").get(row.user_id);
      return sendJson(res, 200, { success: true, message: "Signed in successfully.", user }, headers);
    }
    if (action === "demo" && method === "POST") {
      const data = await readJson(req);
      const email = data.role === "employer" ? "employer@jobconnect.local" : "seeker@jobconnect.local";
      const row = db.prepare("SELECT * FROM users WHERE email = ? LIMIT 1").get(email);
      const headers = createSessionHeader(row.user_id);
      const user = db.prepare("SELECT u.user_id, u.name, u.email, u.phone, u.user_type, u.headline, u.location, u.skills, u.bio, u.created_at, c.company_name FROM users u LEFT JOIN companies c ON c.owner_user_id = u.user_id WHERE u.user_id = ?").get(row.user_id);
      return sendJson(res, 200, { success: true, message: "Signed in with demo account.", user }, headers);
    }
    if (action === "logout") {
      const cookies = parseCookies(req);
      if (cookies.JobConnectSession) sessions.delete(cookies.JobConnectSession);
      return sendJson(res, 200, { success: true, message: "Signed out." }, {
        "Set-Cookie": "JobConnectSession=; Path=/; HttpOnly; Max-Age=0"
      });
    }
    if (action === "update_profile" && method === "POST") {
      const user = getCurrentUser(req);
      if (!user) return sendJson(res, 401, { success: false, message: "Please log in to continue." });
      const data = await readJson(req);
      const name = String(data.name || user.name).trim();
      if (!name) return sendJson(res, 400, { success: false, message: "Full name cannot be empty." });

      db.prepare("UPDATE users SET name = ?, phone = ?, headline = ?, location = ?, skills = ?, bio = ? WHERE user_id = ?")
        .run(name, String(data.phone ?? user.phone).trim(), String(data.headline ?? user.headline).trim(), String(data.location ?? user.location).trim(), String(data.skills ?? user.skills).trim(), String(data.bio ?? user.bio).trim(), user.user_id);

      if (user.user_type === "employer" && String(data.company_name || "").trim()) {
        const compName = String(data.company_name).trim();
        const existing = db.prepare("SELECT company_id FROM companies WHERE owner_user_id = ? LIMIT 1").get(user.user_id);
        if (existing) {
          db.prepare("UPDATE companies SET company_name = ?, location = ? WHERE owner_user_id = ?").run(compName, String(data.location ?? user.location).trim(), user.user_id);
        } else {
          db.prepare("INSERT INTO companies (owner_user_id, company_name, location) VALUES (?, ?, ?)").run(user.user_id, compName, String(data.location ?? user.location).trim());
        }
      }
      return sendJson(res, 200, { success: true, message: "Profile updated.", user: getCurrentUser(req) });
    }
    return sendJson(res, 400, { success: false, message: "Unsupported auth action." });
  }

  if (pathname === "/api/jobs.php" || pathname === "/jobs_api.php") {
    const mode = searchParams.get("mode") || "list";
    if (mode === "list") {
      const includeClosed = searchParams.get("include_closed") === "1";
      const jobs = db.prepare(`${JOB_SELECT} ${includeClosed ? "" : "WHERE j.status = 'Open'"} ORDER BY j.posted_date DESC, j.job_id DESC`).all();
      return sendJson(res, 200, { success: true, jobs });
    }
    if (mode === "detail") {
      const id = Number(searchParams.get("id"));
      if (!Number.isInteger(id) || id < 1) return sendJson(res, 400, { success: false, message: "A valid job ID is required." });
      const job = db.prepare(`${JOB_SELECT} WHERE j.job_id = ? LIMIT 1`).get(id);
      if (!job) return sendJson(res, 404, { success: false, message: "Job not found." });
      const user = getCurrentUser(req);
      job.already_applied = false;
      job.application_status = null;
      job.is_saved = false;
      if (user) {
        const app = db.prepare("SELECT status FROM applications WHERE job_id = ? AND user_id = ? LIMIT 1").get(id, user.user_id);
        if (app) {
          job.already_applied = true;
          job.application_status = app.status;
        }
        job.is_saved = Boolean(db.prepare("SELECT saved_id FROM saved_jobs WHERE job_id = ? AND user_id = ? LIMIT 1").get(id, user.user_id));
      }
      return sendJson(res, 200, { success: true, job });
    }
    if (mode === "create" && method === "POST") {
      const user = getCurrentUser(req);
      if (!user) return sendJson(res, 401, { success: false, message: "Please log in to continue." });
      if (user.user_type !== "employer") return sendJson(res, 403, { success: false, message: "Only employer accounts can post jobs." });
      const data = await readJson(req);
      const companyName = String(data.company_name || user.company_name || "").trim();
      const jobTitle = String(data.job_title || "").trim();
      const location = String(data.location || "").trim();
      const description = String(data.description || "").trim();
      if (!companyName || !jobTitle || !location || !description) {
        return sendJson(res, 400, { success: false, message: "Company name, job title, location, and description are required." });
      }

      const comp = db.prepare("SELECT company_id FROM companies WHERE LOWER(company_name) = LOWER(?) LIMIT 1").get(companyName);
      const companyId = comp ? comp.company_id : Number(db.prepare("INSERT INTO companies (owner_user_id, company_name, location, description) VALUES (?, ?, ?, ?)").run(user.user_id, companyName, location, `${companyName} hiring on JobConnect.`).lastInsertRowid);

      const resp = String(data.responsibilities || "").trim() || `Contribute to ${companyName} as ${jobTitle}|Collaborate across teams`;
      const reqs = String(data.requirements || "").trim() || `Experience: ${data.experience || "Fresher"}|Skills: ${data.skills || "Relevant domain skills"}`;

      const info = db.prepare(`
        INSERT INTO jobs (company_id, employer_id, job_title, location, salary, salary_min, job_type, experience, skills, description, responsibilities, requirements, status, posted_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open', DATE('now', 'localtime'))
      `).run(companyId, user.user_id, jobTitle, location, String(data.salary || "Competitive"), Number(data.salary_min || 0), String(data.job_type || "Full-time"), String(data.experience || "Fresher"), String(data.skills || ""), description, resp, reqs);

      const created = db.prepare(`${JOB_SELECT} WHERE j.job_id = ? LIMIT 1`).get(Number(info.lastInsertRowid));
      return sendJson(res, 201, { success: true, message: "Job published successfully.", job: created });
    }
    if (mode === "update" && method === "POST") {
      const user = getCurrentUser(req);
      if (!user || user.user_type !== "employer") return sendJson(res, 403, { success: false, message: "Employer account required." });
      const data = await readJson(req);
      const jobId = Number(data.job_id || 0);
      const existing = db.prepare("SELECT * FROM jobs WHERE job_id = ? AND employer_id = ? LIMIT 1").get(jobId, user.user_id);
      if (!existing) return sendJson(res, 404, { success: false, message: "Job not found or permission denied." });
      const status = ["Open", "Closed"].includes(data.status) ? data.status : existing.status;

      db.prepare(`
        UPDATE jobs SET job_title = ?, location = ?, salary = ?, salary_min = ?, job_type = ?, experience = ?, skills = ?, description = ?, status = ?
        WHERE job_id = ? AND employer_id = ?
      `).run(
        String(data.job_title ?? existing.job_title).trim(),
        String(data.location ?? existing.location).trim(),
        String(data.salary ?? existing.salary).trim(),
        Number(data.salary_min ?? existing.salary_min),
        String(data.job_type ?? existing.job_type).trim(),
        String(data.experience ?? existing.experience).trim(),
        String(data.skills ?? existing.skills).trim(),
        String(data.description ?? existing.description).trim(),
        status,
        jobId,
        user.user_id
      );
      const job = db.prepare(`${JOB_SELECT} WHERE j.job_id = ? LIMIT 1`).get(jobId);
      return sendJson(res, 200, { success: true, message: "Job updated.", job });
    }
    if (mode === "delete" && method === "POST") {
      const user = getCurrentUser(req);
      if (!user || user.user_type !== "employer") return sendJson(res, 403, { success: false, message: "Employer account required." });
      const data = await readJson(req);
      const jobId = Number(data.job_id || 0);
      const info = db.prepare("DELETE FROM jobs WHERE job_id = ? AND employer_id = ?").run(jobId, user.user_id);
      if (info.changes === 0) return sendJson(res, 404, { success: false, message: "Job not found or permission denied." });
      return sendJson(res, 200, { success: true, message: "Job removed." });
    }
    return sendJson(res, 400, { success: false, message: "Unsupported jobs mode." });
  }

  if (pathname === "/api/applications.php") {
    const action = searchParams.get("action") || "my_applications";
    if (action === "apply" && method === "POST") {
      const user = getCurrentUser(req);
      if (!user) return sendJson(res, 401, { success: false, message: "Please log in to apply." });
      if (user.user_type === "employer") return sendJson(res, 403, { success: false, message: "Please use a Job Seeker account to apply." });

      const raw = await readRawBody(req);
      const ct = String(req.headers["content-type"] || "");
      let fields = {};
      let resumePath = "";

      if (ct.toLowerCase().includes("multipart/form-data")) {
        const formData = await new Response(raw, { headers: { "content-type": ct } }).formData();
        for (const [k, v] of formData.entries()) {
          if (typeof v === "string") {
            fields[k] = v;
          } else if (k === "resume" && v && v.size > 0) {
            if (v.size > 5 * 1024 * 1024) return sendJson(res, 400, { success: false, message: "Resume must be 5 MB or smaller." });
            const ext = path.extname(v.name || "").toLowerCase();
            if (![".pdf", ".doc", ".docx"].includes(ext)) return sendJson(res, 400, { success: false, message: "Only PDF, DOC, or DOCX resumes are supported." });
            const uploadDir = path.join(root, "uploads", "resumes");
            fs.mkdirSync(uploadDir, { recursive: true });
            const safeName = `resume_${user.user_id}_${Date.now()}${ext}`;
            fs.writeFileSync(path.join(uploadDir, safeName), Buffer.from(await v.arrayBuffer()));
            resumePath = `uploads/resumes/${safeName}`;
          }
        }
      } else {
        fields = JSON.parse(raw.toString("utf8") || "{}");
      }

      const jobId = Number(fields.job_id || 0);
      const job = db.prepare("SELECT job_id, status FROM jobs WHERE job_id = ?").get(jobId);
      if (!job) return sendJson(res, 404, { success: false, message: "Selected job was not found." });
      if (job.status !== "Open") return sendJson(res, 400, { success: false, message: "This job is closed." });
      if (db.prepare("SELECT application_id FROM applications WHERE job_id = ? AND user_id = ?").get(jobId, user.user_id)) {
        return sendJson(res, 409, { success: false, message: "You have already applied for this position." });
      }

      const info = db.prepare(`
        INSERT INTO applications (job_id, user_id, applicant_name, applicant_email, applicant_phone, resume, cover_letter, application_date, applied_at, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, DATE('now', 'localtime'), DATETIME('now', 'localtime'), 'Pending')
      `).run(
        jobId,
        user.user_id,
        String(fields.applicant_name || user.name).trim(),
        String(fields.applicant_email || user.email).trim(),
        String(fields.applicant_phone || user.phone).trim(),
        resumePath,
        String(fields.cover_letter || "").trim()
      );
      return sendJson(res, 201, { success: true, message: "Application submitted successfully.", application_id: Number(info.lastInsertRowid) });
    }
    if (action === "update_status" && method === "POST") {
      const user = getCurrentUser(req);
      if (!user || user.user_type !== "employer") return sendJson(res, 403, { success: false, message: "Employer account required." });
      const data = await readJson(req);
      const appId = Number(data.application_id || 0);
      const status = String(data.status || "");
      if (!["Pending", "Shortlisted", "Interview", "Rejected", "Hired"].includes(status)) {
        return sendJson(res, 400, { success: false, message: "Invalid status." });
      }
      const owned = db.prepare("SELECT a.application_id FROM applications a JOIN jobs j ON j.job_id = a.job_id WHERE a.application_id = ? AND j.employer_id = ?").get(appId, user.user_id);
      if (!owned) return sendJson(res, 404, { success: false, message: "Application not found." });
      db.prepare("UPDATE applications SET status = ? WHERE application_id = ?").run(status, appId);
      return sendJson(res, 200, { success: true, message: "Application status updated.", status });
    }
  }

  if (pathname === "/api/saved_jobs.php") {
    const user = getCurrentUser(req);
    if (method === "GET") {
      if (!user) return sendJson(res, 200, { success: true, saved_ids: [], jobs: [] });
      const jobs = db.prepare(`${JOB_SELECT} JOIN saved_jobs s ON s.job_id = j.job_id WHERE s.user_id = ? ORDER BY s.created_at DESC`).all(user.user_id);
      return sendJson(res, 200, { success: true, saved_ids: jobs.map(j => String(j.job_id)), jobs });
    }
    if (method === "POST") {
      if (!user) return sendJson(res, 401, { success: false, message: "Please log in to save jobs." });
      const data = await readJson(req);
      const jobId = Number(data.job_id || 0);
      const existing = db.prepare("SELECT saved_id FROM saved_jobs WHERE user_id = ? AND job_id = ?").get(user.user_id, jobId);
      let saved;
      if (existing) {
        db.prepare("DELETE FROM saved_jobs WHERE saved_id = ?").run(existing.saved_id);
        saved = false;
      } else {
        db.prepare("INSERT INTO saved_jobs (user_id, job_id) VALUES (?, ?)").run(user.user_id, jobId);
        saved = true;
      }
      const ids = db.prepare("SELECT job_id FROM saved_jobs WHERE user_id = ?").all(user.user_id).map(r => String(r.job_id));
      return sendJson(res, 200, { success: true, saved, saved_ids: ids });
    }
  }

  if (pathname === "/api/dashboard.php") {
    const user = getCurrentUser(req);
    if (!user) return sendJson(res, 401, { success: false, message: "Please log in to continue." });
    if (user.user_type === "employer") {
      const jobs = db.prepare(`${JOB_SELECT} WHERE j.employer_id = ? ORDER BY j.posted_date DESC, j.job_id DESC`).all(user.user_id);
      const applicants = db.prepare(`
        SELECT a.*, j.job_title, c.company_name, u.skills AS candidate_skills, u.headline AS candidate_headline
        FROM applications a
        JOIN jobs j ON j.job_id = a.job_id
        JOIN companies c ON c.company_id = j.company_id
        JOIN users u ON u.user_id = a.user_id
        WHERE j.employer_id = ?
        ORDER BY COALESCE(a.applied_at, a.application_date) DESC, a.application_id DESC
      `).all(user.user_id);
      return sendJson(res, 200, {
        success: true,
        user,
        stats: {
          posted_jobs: jobs.length,
          open_jobs: jobs.filter(j => j.status === "Open").length,
          total_applicants: applicants.length,
          shortlisted: applicants.filter(a => ["Shortlisted", "Interview", "Hired"].includes(a.status)).length
        },
        jobs,
        applicants
      });
    }
    const applications = db.prepare(`
      SELECT a.*, j.job_title, j.location, j.salary, j.job_type, c.company_name
      FROM applications a
      JOIN jobs j ON j.job_id = a.job_id
      JOIN companies c ON c.company_id = j.company_id
      WHERE a.user_id = ?
      ORDER BY COALESCE(a.applied_at, a.application_date) DESC, a.application_id DESC
    `).all(user.user_id);
    const savedJobs = db.prepare(`${JOB_SELECT} JOIN saved_jobs s ON s.job_id = j.job_id WHERE s.user_id = ? ORDER BY s.created_at DESC`).all(user.user_id);
    return sendJson(res, 200, {
      success: true,
      user,
      stats: {
        applications_sent: applications.length,
        shortlisted: applications.filter(a => ["Shortlisted", "Interview", "Hired"].includes(a.status)).length,
        saved_jobs: savedJobs.length
      },
      applications,
      saved_jobs: savedJobs
    });
  }

  if (pathname === "/api/companies.php") {
    const companies = db.prepare(`
      SELECT c.company_id, c.company_name, c.industry, c.location, c.description, c.website,
             COUNT(j.job_id) AS open_roles
      FROM companies c
      LEFT JOIN jobs j ON j.company_id = c.company_id AND j.status = 'Open'
      GROUP BY c.company_id
      ORDER BY open_roles DESC, c.company_name ASC
    `).all();
    return sendJson(res, 200, { success: true, companies });
  }

  if (pathname === "/api/admin.php") {
    const action = searchParams.get("action") || "overview";
    if (action === "overview") {
      const applications = db.prepare(`
        SELECT a.application_id, a.job_id, a.user_id, a.applicant_name, a.applicant_email,
               a.applicant_phone, a.resume, a.cover_letter, a.application_date,
               COALESCE(NULLIF(a.applied_at, ''), a.application_date) AS applied_at, a.status,
               j.job_title, j.location AS job_location, j.job_type,
               c.company_name, u.name AS account_name, u.headline AS candidate_headline, u.skills AS candidate_skills
        FROM applications a
        JOIN jobs j ON j.job_id = a.job_id
        JOIN companies c ON c.company_id = j.company_id
        JOIN users u ON u.user_id = a.user_id
        ORDER BY applied_at DESC, a.application_id DESC
      `).all();

      const users = db.prepare(`
        SELECT user_id, name, email, phone, user_type, headline, location, skills, created_at
        FROM users
        ORDER BY user_id DESC
      `).all();

      const jobs = db.prepare(`
        SELECT j.job_id, j.job_title, c.company_name, j.location, j.job_type, j.salary,
               j.experience, j.status, j.posted_date,
               (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.job_id) AS applicants_count
        FROM jobs j
        JOIN companies c ON c.company_id = j.company_id
        ORDER BY j.job_id DESC
      `).all();

      const companies = db.prepare(`
        SELECT c.company_id, c.company_name, c.industry, c.location, c.owner_user_id, c.created_at,
               (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.company_id) AS total_jobs
        FROM companies c
        ORDER BY c.company_id ASC
      `).all();

      const savedJobs = db.prepare(`
        SELECT s.saved_id, s.user_id, u.name AS user_name, u.email AS user_email,
               s.job_id, j.job_title, c.company_name, s.created_at
        FROM saved_jobs s
        JOIN users u ON u.user_id = s.user_id
        JOIN jobs j ON j.job_id = s.job_id
        JOIN companies c ON c.company_id = j.company_id
        ORDER BY s.saved_id DESC
      `).all();

      return sendJson(res, 200, {
        success: true,
        engine: "SQLite (Node.js built-in)",
        database: dbPath,
        counts: {
          users: users.length,
          seekers: users.filter(u => u.user_type === "job_seeker").length,
          employers: users.filter(u => u.user_type === "employer").length,
          companies: companies.length,
          jobs: jobs.length,
          applications: applications.length,
          saved_jobs: savedJobs.length
        },
        tables: {
          applications,
          users,
          jobs,
          companies,
          saved_jobs: savedJobs
        }
      });
    }

    if (action === "query" && method === "POST") {
      const data = await readJson(req);
      const sqlNoTrailing = String(data.sql || "").trim().replace(/[;\s]+$/, "");
      if (!sqlNoTrailing || !/^\s*SELECT\b/i.test(sqlNoTrailing)) {
        return sendJson(res, 400, { success: false, message: "Only read-only SELECT queries are permitted here." });
      }
      if (sqlNoTrailing.includes(";") || /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|REPLACE|PRAGMA|ATTACH|DETACH)\b/i.test(sqlNoTrailing)) {
        return sendJson(res, 400, { success: false, message: "Mutating or multi-statement SQL is blocked in the viewer." });
      }
      if (/\bpassword\b/i.test(sqlNoTrailing)) {
        return sendJson(res, 400, { success: false, message: "Selecting the password column is blocked for privacy." });
      }
      try {
        const rows = db.prepare(sqlNoTrailing).all();
        const columns = rows.length ? Object.keys(rows[0]) : [];
        return sendJson(res, 200, {
          success: true,
          columns,
          rows: rows.slice(0, 200),
          row_count: rows.length
        });
      } catch (err) {
        return sendJson(res, 400, { success: false, message: `SQL error: ${err.message}` });
      }
    }
  }

  return sendJson(res, 404, { success: false, message: "Endpoint not found." });
}

initDatabase();

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || "/", `http://127.0.0.1:${port}`);
    if (reqUrl.pathname.startsWith("/api/") || reqUrl.pathname === "/jobs_api.php") {
      return await handleApi(req, res, reqUrl.pathname, reqUrl.searchParams);
    }

    let rel = reqUrl.pathname === "/" ? "index.html" : reqUrl.pathname.replace(/^\/+/, "");
    const filePath = path.resolve(root, rel);
    if (!filePath.startsWith(root)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end("Not found");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream" });
      res.end(data);
    });
  } catch (err) {
    console.error("Server error:", err);
    sendJson(res, 500, { success: false, message: err.message || "Internal server error." });
  }
});

server.on("error", err => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use. JobConnect may already be running at http://127.0.0.1:${port}`);
    process.exit(1);
  }
  throw err;
});

server.listen(port, "127.0.0.1", () => {
  console.log("====================================================");
  console.log("  JobConnect Portal Server is Running!");
  console.log("====================================================");
  console.log(`  Website:         http://127.0.0.1:${port}/index.html`);
  console.log(`  Database Viewer: http://127.0.0.1:${port}/admin.html`);
  console.log(`  SQLite DB File:  ${dbPath}`);
  console.log("  Press Ctrl+C or close this window to stop.");
  console.log("====================================================");
});
