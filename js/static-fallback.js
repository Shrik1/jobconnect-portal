"use strict";

/*
 * JobConnect Static Hosting Fallback Engine
 * Activates automatically only when PHP / Node / Netlify Functions are unavailable
 * (e.g., static drag-and-drop hosting on Netlify Drop or file:// previews).
 */
(function () {
  const DB_KEY = "jobconnect_static_db_v1";
  const SESSION_KEY = "jobconnect_static_session_uid";

  function nowParts() {
    const d = new Date();
    const pad = n => String(n).padStart(2, "0");
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    return { date, datetime: `${date} ${time}` };
  }

  function initialDb() {
    return {
      seq: { user: 3, company: 10, job: 10, application: 1, saved: 1 },
      users: [
        {
          user_id: 1,
          name: "Aarav Mehta (Nova Labs)",
          email: "employer@jobconnect.local",
          password_hash: "demo:Demo@123",
          phone: "9876543210",
          user_type: "employer",
          headline: "Engineering Hiring Lead",
          location: "Bengaluru, Karnataka",
          skills: "Hiring, Engineering",
          bio: "Leading technical hiring at Nova Labs.",
          created_at: "2026-10-14 09:30:00"
        },
        {
          user_id: 2,
          name: "Riya Sharma",
          email: "seeker@jobconnect.local",
          password_hash: "demo:Demo@123",
          phone: "9123456780",
          user_type: "job_seeker",
          headline: "Frontend & Full-Stack Candidate",
          location: "Pune, Maharashtra",
          skills: "HTML, CSS, JavaScript, React, SQL",
          bio: "SYBCA student seeking frontend and full-stack software engineering roles.",
          created_at: "2026-10-15 10:15:00"
        }
      ],
      companies: [
        { company_id: 1, owner_user_id: 1, company_name: "Nova Labs", industry: "Technology", location: "Bengaluru, Karnataka", description: "Product engineering company focused on accessible frontend interfaces.", website: "", created_at: "2026-10-14 09:30:00" },
        { company_id: 2, owner_user_id: 1, company_name: "Orbit Systems", industry: "Software", location: "Pune, Maharashtra", description: "Enterprise software services and engineering cohort.", website: "", created_at: "2026-10-14 09:30:00" },
        { company_id: 3, owner_user_id: 1, company_name: "Pixel & Co.", industry: "Technology", location: "Remote", description: "Digital product studio building modern web APIs and apps.", website: "", created_at: "2026-10-14 09:30:00" },
        { company_id: 4, owner_user_id: 1, company_name: "Stackline", industry: "Analytics", location: "Mumbai, Maharashtra", description: "Data analytics and business intelligence team.", website: "", created_at: "2026-10-14 09:30:00" },
        { company_id: 5, owner_user_id: 1, company_name: "Cloudnine Tech", industry: "Software", location: "Hyderabad, Telangana", description: "Quality engineering and automation specialists.", website: "", created_at: "2026-10-14 09:30:00" },
        { company_id: 6, owner_user_id: 1, company_name: "Brightworks", industry: "Web Development", location: "Pune, Maharashtra", description: "Responsive websites and digital solutions for small businesses.", website: "", created_at: "2026-10-14 09:30:00" },
        { company_id: 7, owner_user_id: 1, company_name: "BrightPath Digital", industry: "Design", location: "Remote", description: "User-centered UI/UX design and prototyping studio.", website: "", created_at: "2026-10-14 09:30:00" },
        { company_id: 8, owner_user_id: 1, company_name: "Vertex Infotech", industry: "Software", location: "Bengaluru, Karnataka", description: "Scalable enterprise Java backend engineering.", website: "", created_at: "2026-10-14 09:30:00" },
        { company_id: 9, owner_user_id: 1, company_name: "GrowthSpring Media", industry: "Marketing", location: "Pune, Maharashtra", description: "Digital marketing, SEO, and growth strategy agency.", website: "", created_at: "2026-10-14 09:30:00" }
      ],
      jobs: [
        { job_id: 1, company_id: 1, employer_id: 1, job_title: "Junior Frontend Developer", location: "Bengaluru, Karnataka", salary: "₹4.5L – ₹6L", salary_min: 450000, job_type: "Full-time", experience: "Fresher", skills: "React, JavaScript, CSS", description: "Build thoughtful, accessible product experiences alongside a small team that cares deeply about craft.", responsibilities: "Build responsive user interfaces|Collaborate with designers and backend developers|Improve accessibility and page performance", requirements: "HTML, CSS and JavaScript fundamentals|Basic React knowledge|Git and responsive design basics", status: "Open", posted_date: "2026-10-26" },
        { job_id: 2, company_id: 2, employer_id: 1, job_title: "Graduate Software Engineer", location: "Pune, Maharashtra", salary: "₹5L – ₹7.5L", salary_min: 500000, job_type: "Full-time", experience: "Fresher", skills: "Java, SQL, Git", description: "Join our engineering cohort to ship reliable web products and learn through real ownership from day one.", responsibilities: "Implement and test software features|Work with relational databases|Participate in code reviews", requirements: "Knowledge of one programming language|Basic SQL and problem solving|Willingness to learn", status: "Open", posted_date: "2026-10-25" },
        { job_id: 3, company_id: 3, employer_id: 1, job_title: "Python Developer Intern", location: "Remote", salary: "₹15k – ₹25k/month", salary_min: 180000, job_type: "Internship", experience: "Fresher", skills: "Python, Flask, MySQL", description: "Help build small backend features, connect APIs and learn how production web applications work.", responsibilities: "Write Python code|Help test REST endpoints|Work with a SQL database", requirements: "Python fundamentals|Basic HTML and SQL|Curiosity and attention to detail", status: "Open", posted_date: "2026-10-23" },
        { job_id: 4, company_id: 4, employer_id: 1, job_title: "Associate Data Analyst", location: "Mumbai, Maharashtra", salary: "₹4L – ₹5.5L", salary_min: 400000, job_type: "Full-time", experience: "1–2 years", skills: "Python, SQL, Tableau", description: "Help teams find the story in their data through crisp dashboards, reliable reports and practical analysis.", responsibilities: "Clean and validate datasets|Create SQL queries and reports|Present insights clearly", requirements: "Excel and SQL knowledge|Python or BI tool exposure|Analytical thinking", status: "Open", posted_date: "2026-10-22" },
        { job_id: 5, company_id: 5, employer_id: 1, job_title: "Junior QA Engineer", location: "Hyderabad, Telangana", salary: "₹3.8L – ₹5L", salary_min: 380000, job_type: "Full-time", experience: "0–1 years", skills: "Selenium, Testing, Java", description: "Champion quality across responsive web applications with exploratory and automated testing practices.", responsibilities: "Write and execute test cases|Report and verify defects|Support regression testing", requirements: "Software testing fundamentals|Clear bug reporting|Java or Selenium basics are helpful", status: "Open", posted_date: "2026-10-21" },
        { job_id: 6, company_id: 6, employer_id: 1, job_title: "WordPress Developer", location: "Pune, Maharashtra", salary: "₹3L – ₹4.8L", salary_min: 300000, job_type: "Contract", experience: "1–2 years", skills: "HTML, CSS, WordPress", description: "Create and maintain responsive websites for small businesses with a focus on performance and usability.", responsibilities: "Build and update pages|Customise themes and styles|Test across screen sizes", requirements: "HTML and CSS|WordPress familiarity|Basic SEO and performance awareness", status: "Open", posted_date: "2026-10-19" },
        { job_id: 7, company_id: 7, employer_id: 1, job_title: "UI/UX Design Intern", location: "Remote", salary: "₹15k – ₹20k/month", salary_min: 180000, job_type: "Internship", experience: "Fresher", skills: "Figma, Wireframing, Prototyping", description: "Support the design team with wireframes, prototypes and user-friendly interface concepts.", responsibilities: "Create wireframes|Build Figma prototypes|Apply feedback from design reviews", requirements: "Basic Figma familiarity|Interest in user-centred design|Portfolio/class project is helpful", status: "Open", posted_date: "2026-10-18" },
        { job_id: 8, company_id: 8, employer_id: 1, job_title: "Java Backend Developer", location: "Bengaluru, Karnataka", salary: "₹8L – ₹14L", salary_min: 800000, job_type: "Full-time", experience: "3–5 years", skills: "Java, Spring Boot, MySQL, REST API", description: "Develop secure backend services and scalable APIs for business applications.", responsibilities: "Develop Java services|Design REST APIs|Optimise SQL queries", requirements: "Java and Spring Boot experience|Relational database knowledge|API testing", status: "Open", posted_date: "2026-10-16" },
        { job_id: 9, company_id: 9, employer_id: 1, job_title: "Digital Marketing Assistant", location: "Pune, Maharashtra", salary: "₹3L – ₹4.5L", salary_min: 300000, job_type: "Part-time", experience: "Fresher", skills: "SEO, Content, Analytics, Social Media", description: "Assist with content planning, SEO research and performance reporting across digital channels.", responsibilities: "Schedule content|Research keywords|Prepare campaign reports", requirements: "Interest in digital marketing|Basic spreadsheet skills|Good writing", status: "Open", posted_date: "2026-10-14" }
      ],
      applications: [],
      saved_jobs: []
    };
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.jobs) && Array.isArray(parsed.companies)) return parsed;
      }
    } catch {}
    const init = initialDb();
    saveDb(init);
    return init;
  }

  function saveDb(db) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch {}
  }

  function getSessionUid() {
    try {
      const v = localStorage.getItem(SESSION_KEY);
      return v ? Number(v) : null;
    } catch {
      return null;
    }
  }

  function setSessionUid(uid) {
    try {
      if (uid) localStorage.setItem(SESSION_KEY, String(uid));
      else localStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  function sanitizeUser(u, db) {
    const comp = db.companies.find(c => c.owner_user_id === u.user_id);
    return {
      user_id: u.user_id,
      name: u.name || "",
      email: u.email || "",
      phone: u.phone || "",
      user_type: u.user_type || "job_seeker",
      headline: u.headline || "",
      location: u.location || "",
      skills: u.skills || "",
      bio: u.bio || "",
      company_name: comp ? comp.company_name : "",
      created_at: u.created_at || ""
    };
  }

  function currentUser(db) {
    const uid = getSessionUid();
    if (!uid) return null;
    const u = db.users.find(x => x.user_id === uid);
    return u ? sanitizeUser(u, db) : null;
  }

  function enrichJob(job, db) {
    const comp = db.companies.find(c => c.company_id === job.company_id) || {};
    return {
      ...job,
      company_name: comp.company_name || "Company",
      company_industry: comp.industry || "Technology",
      company_website: comp.website || "",
      company_description: comp.description || "",
      applicants_count: db.applications.filter(a => a.job_id === job.job_id).length
    };
  }

  function encodePw(pw) {
    return "local:" + btoa(unescape(encodeURIComponent(pw)));
  }

  function verifyPw(pw, stored) {
    if (String(stored).startsWith("demo:")) return pw === stored.slice(5);
    if (String(stored).startsWith("local:")) return encodePw(pw) === stored;
    return false;
  }

  function fileToDataUrl(file) {
    return new Promise(resolve => {
      if (!file || file.size > 1200000) {
        resolve("");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
  }

  async function parseBody(body) {
    if (!body) return {};
    if (body instanceof FormData) {
      const out = {};
      for (const [k, v] of body.entries()) {
        if (typeof v === "string") out[k] = v;
        else if (k === "resume" && v && v.size > 0) {
          out._resumeFile = v;
          out._resumeName = v.name || "resume.pdf";
        }
      }
      return out;
    }
    if (typeof body === "string") {
      try { return JSON.parse(body); } catch { return {}; }
    }
    return body;
  }

  function runSelectQuery(sql, db) {
    const clean = sql.trim().replace(/[;\s]+$/, "");
    if (!clean || !/^\s*SELECT\b/i.test(clean)) throw new Error("Only read-only SELECT queries are permitted here.");
    if (clean.includes(";") || /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|REPLACE)\b/i.test(clean)) {
      throw new Error("Mutating or multi-statement SQL is blocked in the viewer.");
    }
    if (/\bpassword\b/i.test(clean)) throw new Error("Selecting the password column is blocked for privacy.");

    const lower = clean.toLowerCase();
    if (lower.includes("from applications")) {
      return db.applications.map(a => {
        const j = db.jobs.find(x => x.job_id === a.job_id) || {};
        const c = db.companies.find(x => x.company_id === j.company_id) || {};
        return {
          application_id: a.application_id,
          applied_at: a.applied_at,
          applicant_name: a.applicant_name,
          applicant_email: a.applicant_email,
          job_title: j.job_title || "",
          company_name: c.company_name || "",
          status: a.status
        };
      });
    }
    if (lower.includes("from jobs")) {
      return db.jobs.map(j => {
        const c = db.companies.find(x => x.company_id === j.company_id) || {};
        return {
          job_id: j.job_id,
          job_title: j.job_title,
          company_name: c.company_name || "",
          status: j.status,
          total_applicants: db.applications.filter(a => a.job_id === j.job_id).length
        };
      }).sort((a, b) => b.total_applicants - a.total_applicants);
    }
    if (lower.includes("from users")) {
      return db.users.map(u => ({
        user_id: u.user_id,
        name: u.name,
        email: u.email,
        user_type: u.user_type,
        location: u.location,
        created_at: u.created_at
      })).sort((a, b) => b.user_id - a.user_id);
    }
    if (lower.includes("from companies")) {
      return db.companies.map(c => ({
        company_name: c.company_name,
        industry: c.industry,
        location: c.location,
        jobs_count: db.jobs.filter(j => j.company_id === c.company_id).length
      }));
    }
    if (lower.includes("from saved_jobs")) {
      return db.saved_jobs.map(s => ({
        saved_id: s.saved_id,
        user_id: s.user_id,
        job_id: s.job_id,
        created_at: s.created_at
      }));
    }
    throw new Error("Unknown table. Available: applications, jobs, users, companies, saved_jobs.");
  }

  async function handle(rawUrl, options = {}) {
    const parsed = new URL(rawUrl, window.location.href);
    const path = parsed.pathname;
    const method = (options.method || "GET").toUpperCase();
    const data = await parseBody(options.body);
    const db = loadDb();

    if (path.endsWith("/auth.php")) {
      const action = parsed.searchParams.get("action") || "me";
      if (action === "me") {
        const u = currentUser(db);
        return { success: true, authenticated: Boolean(u), user: u };
      }
      if (action === "register" && method === "POST") {
        const name = String(data.name || "").trim();
        const email = String(data.email || "").trim().toLowerCase();
        const password = String(data.password || "");
        const userType = data.user_type === "employer" ? "employer" : "job_seeker";
        const companyName = String(data.company_name || "").trim();
        if (!name || !email || !password) throw new Error("Name, email, and password are required.");
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");
        if (userType === "employer" && !companyName) throw new Error("Company name is required for employer accounts.");
        if (db.users.some(u => u.email === email)) throw new Error("An account with this email already exists.");

        const uid = db.seq.user++;
        const now = nowParts().datetime;
        const userRow = {
          user_id: uid,
          name,
          email,
          password_hash: encodePw(password),
          phone: String(data.phone || "").trim(),
          user_type: userType,
          headline: String(data.headline || "").trim() || (userType === "employer" ? "Hiring Manager" : "Job Seeker"),
          location: String(data.location || "").trim(),
          skills: String(data.skills || "").trim(),
          bio: "",
          created_at: now
        };
        db.users.push(userRow);
        if (userType === "employer") {
          db.companies.push({
            company_id: db.seq.company++,
            owner_user_id: uid,
            company_name: companyName,
            industry: "Technology",
            location: userRow.location || "India",
            description: `${companyName} hiring profile on JobConnect.`,
            website: "",
            created_at: now
          });
        }
        saveDb(db);
        setSessionUid(uid);
        return { success: true, message: "Account created successfully.", user: sanitizeUser(userRow, db) };
      }
      if (action === "login" && method === "POST") {
        const email = String(data.email || "").trim().toLowerCase();
        const password = String(data.password || "");
        const row = db.users.find(u => u.email === email);
        if (!row || !verifyPw(password, row.password_hash)) throw new Error("Invalid email or password.");
        setSessionUid(row.user_id);
        return { success: true, message: "Signed in successfully.", user: sanitizeUser(row, db) };
      }
      if (action === "demo" && method === "POST") {
        const email = data.role === "employer" ? "employer@jobconnect.local" : "seeker@jobconnect.local";
        const row = db.users.find(u => u.email === email) || db.users[0];
        setSessionUid(row.user_id);
        return { success: true, message: "Signed in with demo account.", user: sanitizeUser(row, db) };
      }
      if (action === "logout") {
        setSessionUid(null);
        return { success: true, message: "Signed out." };
      }
      if (action === "update_profile" && method === "POST") {
        const user = currentUser(db);
        if (!user) throw new Error("Please log in to continue.");
        const row = db.users.find(u => u.user_id === user.user_id);
        row.name = String(data.name || row.name).trim();
        row.phone = String(data.phone ?? row.phone).trim();
        row.headline = String(data.headline ?? row.headline).trim();
        row.location = String(data.location ?? row.location).trim();
        row.skills = String(data.skills ?? row.skills).trim();
        row.bio = String(data.bio ?? row.bio).trim();
        if (row.user_type === "employer" && String(data.company_name || "").trim()) {
          const compName = String(data.company_name).trim();
          const comp = db.companies.find(c => c.owner_user_id === row.user_id);
          if (comp) comp.company_name = compName;
          else db.companies.push({ company_id: db.seq.company++, owner_user_id: row.user_id, company_name: compName, industry: "Technology", location: row.location || "India", description: `${compName} hiring on JobConnect.`, website: "", created_at: nowParts().datetime });
        }
        saveDb(db);
        return { success: true, message: "Profile updated.", user: sanitizeUser(row, db) };
      }
    }

    if (path.endsWith("/jobs.php") || path.endsWith("/jobs_api.php")) {
      const mode = parsed.searchParams.get("mode") || "list";
      if (mode === "list") {
        const includeClosed = parsed.searchParams.get("include_closed") === "1";
        const jobs = db.jobs.filter(j => includeClosed || j.status === "Open").map(j => enrichJob(j, db)).sort((a, b) => String(b.posted_date).localeCompare(String(a.posted_date)) || b.job_id - a.job_id);
        return { success: true, jobs };
      }
      if (mode === "detail") {
        const id = Number(parsed.searchParams.get("id"));
        const raw = db.jobs.find(j => j.job_id === id);
        if (!raw) throw new Error("Job not found.");
        const job = enrichJob(raw, db);
        const user = currentUser(db);
        job.already_applied = false;
        job.application_status = null;
        job.is_saved = false;
        if (user) {
          const app = db.applications.find(a => a.job_id === id && a.user_id === user.user_id);
          if (app) { job.already_applied = true; job.application_status = app.status; }
          job.is_saved = db.saved_jobs.some(s => s.job_id === id && s.user_id === user.user_id);
        }
        return { success: true, job };
      }
      if (mode === "create" && method === "POST") {
        const user = currentUser(db);
        if (!user || user.user_type !== "employer") throw new Error("Employer account required.");
        const companyName = String(data.company_name || user.company_name || "").trim();
        const jobTitle = String(data.job_title || "").trim();
        const location = String(data.location || "").trim();
        const description = String(data.description || "").trim();
        if (!companyName || !jobTitle || !location || !description) throw new Error("Required fields missing.");
        let comp = db.companies.find(c => c.company_name.toLowerCase() === companyName.toLowerCase());
        if (!comp) {
          comp = { company_id: db.seq.company++, owner_user_id: user.user_id, company_name: companyName, industry: "Technology", location, description: `${companyName} hiring on JobConnect.`, website: "", created_at: nowParts().datetime };
          db.companies.push(comp);
        }
        const job = {
          job_id: db.seq.job++,
          company_id: comp.company_id,
          employer_id: user.user_id,
          job_title: jobTitle,
          location,
          salary: String(data.salary || "Competitive"),
          salary_min: Number(data.salary_min || 0),
          job_type: String(data.job_type || "Full-time"),
          experience: String(data.experience || "Fresher"),
          skills: String(data.skills || ""),
          description,
          responsibilities: String(data.responsibilities || "").trim() || `Contribute to ${companyName} as ${jobTitle}|Collaborate across teams`,
          requirements: String(data.requirements || "").trim() || `Experience: ${data.experience || "Fresher"}|Skills: ${data.skills || "Relevant skills"}`,
          status: "Open",
          posted_date: nowParts().date
        };
        db.jobs.push(job);
        saveDb(db);
        return { success: true, message: "Job published successfully.", job: enrichJob(job, db) };
      }
      if (mode === "update" && method === "POST") {
        const user = currentUser(db);
        if (!user || user.user_type !== "employer") throw new Error("Employer account required.");
        const job = db.jobs.find(j => j.job_id === Number(data.job_id) && j.employer_id === user.user_id);
        if (!job) throw new Error("Job not found.");
        Object.assign(job, {
          job_title: String(data.job_title ?? job.job_title).trim(),
          location: String(data.location ?? job.location).trim(),
          salary: String(data.salary ?? job.salary).trim(),
          salary_min: Number(data.salary_min ?? job.salary_min),
          job_type: String(data.job_type ?? job.job_type).trim(),
          experience: String(data.experience ?? job.experience).trim(),
          skills: String(data.skills ?? job.skills).trim(),
          description: String(data.description ?? job.description).trim(),
          status: ["Open", "Closed"].includes(data.status) ? data.status : job.status
        });
        saveDb(db);
        return { success: true, message: "Job updated.", job: enrichJob(job, db) };
      }
      if (mode === "delete" && method === "POST") {
        const user = currentUser(db);
        if (!user || user.user_type !== "employer") throw new Error("Employer account required.");
        const id = Number(data.job_id);
        const idx = db.jobs.findIndex(j => j.job_id === id && j.employer_id === user.user_id);
        if (idx === -1) throw new Error("Job not found.");
        db.jobs.splice(idx, 1);
        db.applications = db.applications.filter(a => a.job_id !== id);
        db.saved_jobs = db.saved_jobs.filter(s => s.job_id !== id);
        saveDb(db);
        return { success: true, message: "Job removed." };
      }
    }

    if (path.endsWith("/applications.php")) {
      const action = parsed.searchParams.get("action") || "my_applications";
      if (action === "apply" && method === "POST") {
        const user = currentUser(db);
        if (!user) throw new Error("Please log in to apply.");
        if (user.user_type === "employer") throw new Error("Please use a Job Seeker account to apply.");
        const jobId = Number(data.job_id || 0);
        const job = db.jobs.find(j => j.job_id === jobId);
        if (!job) throw new Error("Selected job was not found.");
        if (db.applications.some(a => a.job_id === jobId && a.user_id === user.user_id)) throw new Error("You have already applied for this position.");
        const resumeUrl = data._resumeFile ? await fileToDataUrl(data._resumeFile) : "";
        const now = nowParts();
        const appId = db.seq.application++;
        db.applications.push({
          application_id: appId,
          job_id: jobId,
          user_id: user.user_id,
          applicant_name: String(data.applicant_name || user.name).trim(),
          applicant_email: String(data.applicant_email || user.email).trim(),
          applicant_phone: String(data.applicant_phone || user.phone).trim(),
          resume: resumeUrl,
          resume_name: data._resumeName || "",
          cover_letter: String(data.cover_letter || "").trim(),
          application_date: now.date,
          applied_at: now.datetime,
          status: "Pending"
        });
        saveDb(db);
        return { success: true, message: "Application submitted successfully.", application_id: appId };
      }
      if (action === "update_status" && method === "POST") {
        const user = currentUser(db);
        if (!user || user.user_type !== "employer") throw new Error("Employer account required.");
        const app = db.applications.find(a => a.application_id === Number(data.application_id));
        const job = app && db.jobs.find(j => j.job_id === app.job_id && j.employer_id === user.user_id);
        if (!app || !job) throw new Error("Application not found.");
        app.status = String(data.status || "Pending");
        saveDb(db);
        return { success: true, message: "Application status updated.", status: app.status };
      }
    }

    if (path.endsWith("/saved_jobs.php")) {
      const user = currentUser(db);
      if (method === "GET") {
        if (!user) return { success: true, saved_ids: [], jobs: [] };
        const jobs = db.saved_jobs.filter(s => s.user_id === user.user_id).map(s => db.jobs.find(j => j.job_id === s.job_id)).filter(Boolean).map(j => enrichJob(j, db));
        return { success: true, saved_ids: jobs.map(j => String(j.job_id)), jobs };
      }
      if (method === "POST") {
        if (!user) throw new Error("Please log in to save jobs.");
        const jobId = Number(data.job_id || 0);
        const idx = db.saved_jobs.findIndex(s => s.user_id === user.user_id && s.job_id === jobId);
        let saved;
        if (idx > -1) { db.saved_jobs.splice(idx, 1); saved = false; }
        else { db.saved_jobs.push({ saved_id: db.seq.saved++, user_id: user.user_id, job_id: jobId, created_at: nowParts().datetime }); saved = true; }
        saveDb(db);
        return { success: true, saved, saved_ids: db.saved_jobs.filter(s => s.user_id === user.user_id).map(s => String(s.job_id)) };
      }
    }

    if (path.endsWith("/dashboard.php")) {
      const user = currentUser(db);
      if (!user) throw new Error("Please log in to continue.");
      if (user.user_type === "employer") {
        const jobs = db.jobs.filter(j => j.employer_id === user.user_id).map(j => enrichJob(j, db)).reverse();
        const jobIds = new Set(jobs.map(j => j.job_id));
        const applicants = db.applications.filter(a => jobIds.has(a.job_id)).map(a => {
          const j = db.jobs.find(x => x.job_id === a.job_id) || {};
          const c = db.companies.find(x => x.company_id === j.company_id) || {};
          const u = db.users.find(x => x.user_id === a.user_id) || {};
          return { ...a, job_title: j.job_title || "", company_name: c.company_name || "", candidate_skills: u.skills || "", candidate_headline: u.headline || "" };
        }).reverse();
        return {
          success: true,
          user,
          stats: { posted_jobs: jobs.length, open_jobs: jobs.filter(j => j.status === "Open").length, total_applicants: applicants.length, shortlisted: applicants.filter(a => ["Shortlisted", "Interview", "Hired"].includes(a.status)).length },
          jobs,
          applicants
        };
      }
      const applications = db.applications.filter(a => a.user_id === user.user_id).map(a => {
        const j = db.jobs.find(x => x.job_id === a.job_id) || {};
        const c = db.companies.find(x => x.company_id === j.company_id) || {};
        return { ...a, job_title: j.job_title || "", location: j.location || "", salary: j.salary || "", job_type: j.job_type || "", company_name: c.company_name || "" };
      }).reverse();
      const saved_jobs = db.saved_jobs.filter(s => s.user_id === user.user_id).map(s => db.jobs.find(j => j.job_id === s.job_id)).filter(Boolean).map(j => enrichJob(j, db));
      return {
        success: true,
        user,
        stats: { applications_sent: applications.length, shortlisted: applications.filter(a => ["Shortlisted", "Interview", "Hired"].includes(a.status)).length, saved_jobs: saved_jobs.length },
        applications,
        saved_jobs
      };
    }

    if (path.endsWith("/companies.php")) {
      const companies = db.companies.map(c => ({ ...c, open_roles: db.jobs.filter(j => j.company_id === c.company_id && j.status === "Open").length }))
        .sort((a, b) => b.open_roles - a.open_roles || a.company_name.localeCompare(b.company_name));
      return { success: true, companies };
    }

    if (path.endsWith("/admin.php")) {
      const action = parsed.searchParams.get("action") || "overview";
      if (action === "overview") {
        const applications = db.applications.map(a => {
          const j = db.jobs.find(x => x.job_id === a.job_id) || {};
          const c = db.companies.find(x => x.company_id === j.company_id) || {};
          const u = db.users.find(x => x.user_id === a.user_id) || {};
          return { ...a, job_title: j.job_title || "", job_location: j.location || "", job_type: j.job_type || "", company_name: c.company_name || "", account_name: u.name || "", candidate_headline: u.headline || "", candidate_skills: u.skills || "" };
        }).sort((a, b) => String(b.applied_at).localeCompare(String(a.applied_at)));

        const users = db.users.map(({ password_hash: _p, ...safe }) => safe).sort((a, b) => b.user_id - a.user_id);
        const jobs = db.jobs.map(j => {
          const c = db.companies.find(x => x.company_id === j.company_id) || {};
          return { job_id: j.job_id, job_title: j.job_title, company_name: c.company_name || "", location: j.location, job_type: j.job_type, salary: j.salary, experience: j.experience, status: j.status, posted_date: j.posted_date, applicants_count: db.applications.filter(a => a.job_id === j.job_id).length };
        }).sort((a, b) => b.job_id - a.job_id);
        const companies = db.companies.map(c => ({ company_id: c.company_id, company_name: c.company_name, industry: c.industry, location: c.location, owner_user_id: c.owner_user_id, created_at: c.created_at, total_jobs: db.jobs.filter(j => j.company_id === c.company_id).length }));
        const saved_jobs = db.saved_jobs.map(s => {
          const u = db.users.find(x => x.user_id === s.user_id) || {};
          const j = db.jobs.find(x => x.job_id === s.job_id) || {};
          const c = db.companies.find(x => x.company_id === j.company_id) || {};
          return { saved_id: s.saved_id, user_id: s.user_id, user_name: u.name || "", user_email: u.email || "", job_id: s.job_id, job_title: j.job_title || "", company_name: c.company_name || "", created_at: s.created_at };
        });
        return {
          success: true,
          engine: "Browser Storage Mode (Static Hosting)",
          database: "localStorage (Static Preview — deploy via Netlify CLI or Git to enable shared Netlify Blobs)",
          counts: { users: users.length, seekers: users.filter(u => u.user_type === "job_seeker").length, employers: users.filter(u => u.user_type === "employer").length, companies: companies.length, jobs: jobs.length, applications: applications.length, saved_jobs: saved_jobs.length },
          tables: { applications, users, jobs, companies, saved_jobs }
        };
      }
      if (action === "query" && method === "POST") {
        const rows = runSelectQuery(String(data.sql || ""), db);
        return { success: true, columns: rows.length ? Object.keys(rows[0]) : [], rows: rows.slice(0, 200), row_count: rows.length };
      }
    }

    throw new Error("Unsupported endpoint.");
  }

  window.JobConnectStaticBackend = { handle, loadDb };
})();
