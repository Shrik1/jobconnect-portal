import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const TMP_STATE_FILE = path.join(os.tmpdir(), "jobconnect_netlify_state.json");
const TMP_RESUME_DIR = path.join(os.tmpdir(), "jobconnect_resumes");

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

function createInitialState() {
  return {
    secret: crypto.randomBytes(32).toString("hex"),
    seq: { user: 3, company: 10, job: 10, application: 1, saved: 1 },
    users: [
      {
        user_id: 1,
        name: "Aarav Mehta (Nova Labs)",
        email: "employer@jobconnect.local",
        password: hashPassword("Demo@123"),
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
        password: hashPassword("Demo@123"),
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

async function getBlobStore() {
  try {
    const mod = await import("@netlify/blobs");
    const store = mod.getStore("jobconnect-db");
    // Quick probe to see if Netlify Blobs environment is configured
    await store.get("__probe__");
    return store;
  } catch {
    return null;
  }
}

async function loadState(blobStore) {
  if (blobStore) {
    const raw = await blobStore.get("state.json", { type: "json" });
    if (raw && Array.isArray(raw.jobs)) return raw;
    const initial = createInitialState();
    await blobStore.setJSON("state.json", initial);
    return initial;
  }

  try {
    if (fs.existsSync(TMP_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(TMP_STATE_FILE, "utf8"));
      if (parsed && Array.isArray(parsed.jobs)) return parsed;
    }
  } catch {}
  const initial = createInitialState();
  fs.writeFileSync(TMP_STATE_FILE, JSON.stringify(initial));
  return initial;
}

async function saveState(blobStore, state) {
  if (blobStore) {
    await blobStore.setJSON("state.json", state);
    return;
  }
  fs.writeFileSync(TMP_STATE_FILE, JSON.stringify(state));
}

function nowParts() {
  const iso = new Date().toISOString();
  return {
    date: iso.slice(0, 10),
    datetime: `${iso.slice(0, 10)} ${iso.slice(11, 19)}`
  };
}

function json(status, payload, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-JobConnect-Backend": "netlify-function",
      ...headers
    }
  });
}

function parseCookies(req) {
  const header = req.headers.get("cookie") || "";
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function signSession(userId, secret, isHttps) {
  const payload = Buffer.from(JSON.stringify({
    uid: Number(userId),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const secure = isHttps ? "; Secure" : "";
  return { "Set-Cookie": `JobConnectSession=${payload}.${sig}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}` };
}

function clearSessionCookie() {
  return { "Set-Cookie": "JobConnectSession=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" };
}

function verifySessionUser(req, state) {
  const token = parseCookies(req).JobConnectSession;
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", state.secret).update(payload).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed.uid || parsed.exp < Date.now()) return null;
    const u = state.users.find(x => x.user_id === Number(parsed.uid));
    if (!u) return null;
    return sanitizeUser(u, state);
  } catch {
    return null;
  }
}

function sanitizeUser(u, state) {
  const comp = state.companies.find(c => c.owner_user_id === u.user_id);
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

function enrichJob(job, state) {
  const comp = state.companies.find(c => c.company_id === job.company_id) || {};
  const applicantsCount = state.applications.filter(a => a.job_id === job.job_id).length;
  return {
    ...job,
    company_name: comp.company_name || "Company",
    company_industry: comp.industry || "Technology",
    company_website: comp.website || "",
    company_description: comp.description || "",
    applicants_count: applicantsCount
  };
}

async function readBodyJson(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

function runSelectQuery(sql, state) {
  const clean = sql.trim().replace(/[;\s]+$/, "");
  if (!clean || !/^\s*SELECT\b/i.test(clean)) {
    throw new Error("Only read-only SELECT queries are permitted here.");
  }
  if (clean.includes(";") || /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|REPLACE)\b/i.test(clean)) {
    throw new Error("Mutating or multi-statement SQL is blocked in the viewer.");
  }
  if (/\bpassword\b/i.test(clean)) {
    throw new Error("Selecting the password column is blocked for privacy.");
  }

  const lower = clean.toLowerCase();
  if (lower.includes("from applications")) {
    return state.applications
      .map(a => {
        const j = state.jobs.find(x => x.job_id === a.job_id) || {};
        const c = state.companies.find(x => x.company_id === j.company_id) || {};
        return {
          application_id: a.application_id,
          applied_at: a.applied_at,
          applicant_name: a.applicant_name,
          applicant_email: a.applicant_email,
          job_title: j.job_title || "",
          company_name: c.company_name || "",
          status: a.status
        };
      })
      .sort((a, b) => String(b.applied_at).localeCompare(String(a.applied_at)));
  }
  if (lower.includes("from jobs")) {
    return state.jobs
      .map(j => {
        const c = state.companies.find(x => x.company_id === j.company_id) || {};
        return {
          job_id: j.job_id,
          job_title: j.job_title,
          company_name: c.company_name || "",
          status: j.status,
          total_applicants: state.applications.filter(a => a.job_id === j.job_id).length
        };
      })
      .sort((a, b) => b.total_applicants - a.total_applicants);
  }
  if (lower.includes("from users")) {
    return state.users
      .map(u => ({
        user_id: u.user_id,
        name: u.name,
        email: u.email,
        user_type: u.user_type,
        location: u.location,
        created_at: u.created_at
      }))
      .sort((a, b) => b.user_id - a.user_id);
  }
  if (lower.includes("from companies")) {
    return state.companies
      .map(c => ({
        company_name: c.company_name,
        industry: c.industry,
        location: c.location,
        jobs_count: state.jobs.filter(j => j.company_id === c.company_id).length
      }))
      .sort((a, b) => b.jobs_count - a.jobs_count);
  }
  if (lower.includes("from saved_jobs")) {
    return state.saved_jobs.map(s => {
      const u = state.users.find(x => x.user_id === s.user_id) || {};
      const j = state.jobs.find(x => x.job_id === s.job_id) || {};
      return {
        saved_id: s.saved_id,
        user_name: u.name || "",
        job_title: j.job_title || "",
        created_at: s.created_at
      };
    });
  }
  throw new Error("Query targets an unknown table. Available: applications, jobs, users, companies, saved_jobs.");
}

export default async function handler(req) {
  const url = new URL(req.url);
  const rawPath = req.headers.get("x-nf-original-pathname") || url.pathname;
  const endpoint = rawPath.replace(/^\/\.netlify\/functions\/api/, "") || rawPath;
  const method = req.method || "GET";
  const isHttps = url.protocol === "https:";

  const blobStore = await getBlobStore();
  const state = await loadState(blobStore);
  const engineLabel = blobStore ? "Netlify Functions + Netlify Blobs" : "Netlify Functions (/tmp fallback)";

  // 1. Resume file serving
  if (endpoint.endsWith("/resume.php")) {
    const key = url.searchParams.get("key") || "";
    if (!key || !/^[a-zA-Z0-9_.-]+$/.test(key)) {
      return new Response("Invalid file key", { status: 400 });
    }
    if (blobStore) {
      const item = await blobStore.getWithMetadata(`resume:${key}`, { type: "arrayBuffer" });
      if (!item || !item.data) return new Response("Resume not found", { status: 404 });
      return new Response(item.data, {
        status: 200,
        headers: {
          "Content-Type": item.metadata?.contentType || "application/pdf",
          "Content-Disposition": `inline; filename="${item.metadata?.filename || key}"`
        }
      });
    }
    const filePath = path.join(TMP_RESUME_DIR, key);
    if (!fs.existsSync(filePath)) return new Response("Resume not found", { status: 404 });
    return new Response(fs.readFileSync(filePath), {
      status: 200,
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${key}"` }
    });
  }

  // 2. Auth endpoints
  if (endpoint.endsWith("/auth.php")) {
    const action = url.searchParams.get("action") || "me";
    if (action === "me") {
      const user = verifySessionUser(req, state);
      return json(200, { success: true, authenticated: Boolean(user), user });
    }
    if (action === "register" && method === "POST") {
      const data = await readBodyJson(req);
      const name = String(data.name || "").trim();
      const email = String(data.email || "").trim().toLowerCase();
      const password = String(data.password || "");
      const phone = String(data.phone || "").trim();
      const userType = data.user_type === "employer" ? "employer" : "job_seeker";
      const companyName = String(data.company_name || "").trim();
      const location = String(data.location || "").trim();
      const headline = String(data.headline || "").trim();
      const skills = String(data.skills || "").trim();

      if (!name || !email || !password) return json(400, { success: false, message: "Name, email, and password are required." });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { success: false, message: "Please enter a valid email address." });
      if (password.length < 6) return json(400, { success: false, message: "Password must be at least 6 characters." });
      if (userType === "employer" && !companyName) return json(400, { success: false, message: "Company name is required for employer accounts." });
      if (state.users.some(u => u.email === email)) return json(409, { success: false, message: "An account with this email already exists." });

      const userId = state.seq.user++;
      const now = nowParts().datetime;
      const newUser = {
        user_id: userId,
        name,
        email,
        password: hashPassword(password),
        phone,
        user_type: userType,
        headline: headline || (userType === "employer" ? "Hiring Manager" : "Job Seeker"),
        location,
        skills,
        bio: "",
        created_at: now
      };
      state.users.push(newUser);

      if (userType === "employer") {
        state.companies.push({
          company_id: state.seq.company++,
          owner_user_id: userId,
          company_name: companyName,
          industry: "Technology",
          location: location || "India",
          description: `${companyName} hiring profile on JobConnect.`,
          website: "",
          created_at: now
        });
      }

      await saveState(blobStore, state);
      return json(201, { success: true, message: "Account created successfully.", user: sanitizeUser(newUser, state) }, signSession(userId, state.secret, isHttps));
    }
    if (action === "login" && method === "POST") {
      const data = await readBodyJson(req);
      const email = String(data.email || "").trim().toLowerCase();
      const password = String(data.password || "");
      const row = state.users.find(u => u.email === email);
      if (!row || !verifyPassword(password, row.password)) {
        return json(401, { success: false, message: "Invalid email or password." });
      }
      return json(200, { success: true, message: "Signed in successfully.", user: sanitizeUser(row, state) }, signSession(row.user_id, state.secret, isHttps));
    }
    if (action === "demo" && method === "POST") {
      const data = await readBodyJson(req);
      const email = data.role === "employer" ? "employer@jobconnect.local" : "seeker@jobconnect.local";
      const row = state.users.find(u => u.email === email) || state.users[0];
      return json(200, { success: true, message: "Signed in with demo account.", user: sanitizeUser(row, state) }, signSession(row.user_id, state.secret, isHttps));
    }
    if (action === "logout") {
      return json(200, { success: true, message: "Signed out." }, clearSessionCookie());
    }
    if (action === "update_profile" && method === "POST") {
      const user = verifySessionUser(req, state);
      if (!user) return json(401, { success: false, message: "Please log in to continue." });
      const data = await readBodyJson(req);
      const row = state.users.find(u => u.user_id === user.user_id);
      const name = String(data.name || row.name).trim();
      if (!name) return json(400, { success: false, message: "Full name cannot be empty." });

      row.name = name;
      row.phone = String(data.phone ?? row.phone).trim();
      row.headline = String(data.headline ?? row.headline).trim();
      row.location = String(data.location ?? row.location).trim();
      row.skills = String(data.skills ?? row.skills).trim();
      row.bio = String(data.bio ?? row.bio).trim();

      if (row.user_type === "employer" && String(data.company_name || "").trim()) {
        const compName = String(data.company_name).trim();
        const existing = state.companies.find(c => c.owner_user_id === row.user_id);
        if (existing) {
          existing.company_name = compName;
          existing.location = row.location || existing.location;
        } else {
          state.companies.push({
            company_id: state.seq.company++,
            owner_user_id: row.user_id,
            company_name: compName,
            industry: "Technology",
            location: row.location || "India",
            description: `${compName} hiring on JobConnect.`,
            website: "",
            created_at: nowParts().datetime
          });
        }
      }
      await saveState(blobStore, state);
      return json(200, { success: true, message: "Profile updated.", user: sanitizeUser(row, state) });
    }
    return json(400, { success: false, message: "Unsupported auth action." });
  }

  // 3. Jobs endpoints
  if (endpoint.endsWith("/jobs.php") || endpoint.endsWith("/jobs_api.php")) {
    const mode = url.searchParams.get("mode") || "list";
    if (mode === "list") {
      const includeClosed = url.searchParams.get("include_closed") === "1";
      const jobs = state.jobs
        .filter(j => includeClosed || j.status === "Open")
        .map(j => enrichJob(j, state))
        .sort((a, b) => String(b.posted_date).localeCompare(String(a.posted_date)) || b.job_id - a.job_id);
      return json(200, { success: true, jobs });
    }
    if (mode === "detail") {
      const id = Number(url.searchParams.get("id"));
      const raw = state.jobs.find(j => j.job_id === id);
      if (!raw) return json(404, { success: false, message: "Job not found." });
      const job = enrichJob(raw, state);
      const user = verifySessionUser(req, state);
      job.already_applied = false;
      job.application_status = null;
      job.is_saved = false;
      if (user) {
        const app = state.applications.find(a => a.job_id === id && a.user_id === user.user_id);
        if (app) {
          job.already_applied = true;
          job.application_status = app.status;
        }
        job.is_saved = state.saved_jobs.some(s => s.job_id === id && s.user_id === user.user_id);
      }
      return json(200, { success: true, job });
    }
    if (mode === "create" && method === "POST") {
      const user = verifySessionUser(req, state);
      if (!user) return json(401, { success: false, message: "Please log in to continue." });
      if (user.user_type !== "employer") return json(403, { success: false, message: "Only employer accounts can post jobs." });
      const data = await readBodyJson(req);
      const companyName = String(data.company_name || user.company_name || "").trim();
      const jobTitle = String(data.job_title || "").trim();
      const location = String(data.location || "").trim();
      const description = String(data.description || "").trim();
      if (!companyName || !jobTitle || !location || !description) {
        return json(400, { success: false, message: "Company name, job title, location, and description are required." });
      }

      let comp = state.companies.find(c => c.company_name.toLowerCase() === companyName.toLowerCase());
      if (!comp) {
        comp = {
          company_id: state.seq.company++,
          owner_user_id: user.user_id,
          company_name: companyName,
          industry: "Technology",
          location,
          description: `${companyName} hiring on JobConnect.`,
          website: "",
          created_at: nowParts().datetime
        };
        state.companies.push(comp);
      }

      const newJob = {
        job_id: state.seq.job++,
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
      state.jobs.push(newJob);
      await saveState(blobStore, state);
      return json(201, { success: true, message: "Job published successfully.", job: enrichJob(newJob, state) });
    }
    if (mode === "update" && method === "POST") {
      const user = verifySessionUser(req, state);
      if (!user || user.user_type !== "employer") return json(403, { success: false, message: "Employer account required." });
      const data = await readBodyJson(req);
      const job = state.jobs.find(j => j.job_id === Number(data.job_id) && j.employer_id === user.user_id);
      if (!job) return json(404, { success: false, message: "Job not found or permission denied." });

      job.job_title = String(data.job_title ?? job.job_title).trim();
      job.location = String(data.location ?? job.location).trim();
      job.salary = String(data.salary ?? job.salary).trim();
      job.salary_min = Number(data.salary_min ?? job.salary_min);
      job.job_type = String(data.job_type ?? job.job_type).trim();
      job.experience = String(data.experience ?? job.experience).trim();
      job.skills = String(data.skills ?? job.skills).trim();
      job.description = String(data.description ?? job.description).trim();
      if (["Open", "Closed"].includes(data.status)) job.status = data.status;

      await saveState(blobStore, state);
      return json(200, { success: true, message: "Job updated.", job: enrichJob(job, state) });
    }
    if (mode === "delete" && method === "POST") {
      const user = verifySessionUser(req, state);
      if (!user || user.user_type !== "employer") return json(403, { success: false, message: "Employer account required." });
      const data = await readBodyJson(req);
      const id = Number(data.job_id);
      const idx = state.jobs.findIndex(j => j.job_id === id && j.employer_id === user.user_id);
      if (idx === -1) return json(404, { success: false, message: "Job not found or permission denied." });
      state.jobs.splice(idx, 1);
      state.applications = state.applications.filter(a => a.job_id !== id);
      state.saved_jobs = state.saved_jobs.filter(s => s.job_id !== id);
      await saveState(blobStore, state);
      return json(200, { success: true, message: "Job removed." });
    }
  }

  // 4. Applications endpoints
  if (endpoint.endsWith("/applications.php")) {
    const action = url.searchParams.get("action") || "my_applications";
    if (action === "apply" && method === "POST") {
      const user = verifySessionUser(req, state);
      if (!user) return json(401, { success: false, message: "Please log in to apply." });
      if (user.user_type === "employer") return json(403, { success: false, message: "Please use a Job Seeker account to apply." });

      let fields = {};
      let resumePath = "";
      const ct = (req.headers.get("content-type") || "").toLowerCase();

      if (ct.includes("multipart/form-data")) {
        const fd = await req.formData();
        for (const [k, v] of fd.entries()) {
          if (typeof v === "string") {
            fields[k] = v;
          } else if (k === "resume" && v && v.size > 0) {
            if (v.size > 5 * 1024 * 1024) return json(400, { success: false, message: "Resume must be 5 MB or smaller." });
            const ext = path.extname(v.name || "").toLowerCase();
            if (![".pdf", ".doc", ".docx"].includes(ext)) return json(400, { success: false, message: "Only PDF, DOC, or DOCX resumes are supported." });
            const key = `resume_${user.user_id}_${Date.now()}${ext}`;
            const buf = await v.arrayBuffer();
            if (blobStore) {
              await blobStore.set(`resume:${key}`, buf, {
                metadata: { contentType: v.type || "application/pdf", filename: v.name || key }
              });
            } else {
              fs.mkdirSync(TMP_RESUME_DIR, { recursive: true });
              fs.writeFileSync(path.join(TMP_RESUME_DIR, key), Buffer.from(buf));
            }
            resumePath = `api/resume.php?key=${key}`;
          }
        }
      } else {
        fields = await readBodyJson(req);
      }

      const jobId = Number(fields.job_id || 0);
      const job = state.jobs.find(j => j.job_id === jobId);
      if (!job) return json(404, { success: false, message: "Selected job was not found." });
      if (job.status !== "Open") return json(400, { success: false, message: "This job is closed." });
      if (state.applications.some(a => a.job_id === jobId && a.user_id === user.user_id)) {
        return json(409, { success: false, message: "You have already applied for this position." });
      }

      const now = nowParts();
      const appId = state.seq.application++;
      state.applications.push({
        application_id: appId,
        job_id: jobId,
        user_id: user.user_id,
        applicant_name: String(fields.applicant_name || user.name).trim(),
        applicant_email: String(fields.applicant_email || user.email).trim(),
        applicant_phone: String(fields.applicant_phone || user.phone).trim(),
        resume: resumePath,
        cover_letter: String(fields.cover_letter || "").trim(),
        application_date: now.date,
        applied_at: now.datetime,
        status: "Pending"
      });
      await saveState(blobStore, state);
      return json(201, { success: true, message: "Application submitted successfully.", application_id: appId });
    }
    if (action === "update_status" && method === "POST") {
      const user = verifySessionUser(req, state);
      if (!user || user.user_type !== "employer") return json(403, { success: false, message: "Employer account required." });
      const data = await readBodyJson(req);
      const status = String(data.status || "");
      if (!["Pending", "Shortlisted", "Interview", "Rejected", "Hired"].includes(status)) {
        return json(400, { success: false, message: "Invalid status." });
      }
      const app = state.applications.find(a => a.application_id === Number(data.application_id));
      const job = app && state.jobs.find(j => j.job_id === app.job_id && j.employer_id === user.user_id);
      if (!app || !job) return json(404, { success: false, message: "Application not found." });
      app.status = status;
      await saveState(blobStore, state);
      return json(200, { success: true, message: "Application status updated.", status });
    }
  }

  // 5. Saved Jobs endpoints
  if (endpoint.endsWith("/saved_jobs.php")) {
    const user = verifySessionUser(req, state);
    if (method === "GET") {
      if (!user) return json(200, { success: true, saved_ids: [], jobs: [] });
      const userSaves = state.saved_jobs.filter(s => s.user_id === user.user_id);
      const jobs = userSaves.map(s => state.jobs.find(j => j.job_id === s.job_id)).filter(Boolean).map(j => enrichJob(j, state));
      return json(200, { success: true, saved_ids: jobs.map(j => String(j.job_id)), jobs });
    }
    if (method === "POST") {
      if (!user) return json(401, { success: false, message: "Please log in to save jobs." });
      const data = await readBodyJson(req);
      const jobId = Number(data.job_id || 0);
      const idx = state.saved_jobs.findIndex(s => s.user_id === user.user_id && s.job_id === jobId);
      let saved;
      if (idx > -1) {
        state.saved_jobs.splice(idx, 1);
        saved = false;
      } else {
        state.saved_jobs.push({ saved_id: state.seq.saved++, user_id: user.user_id, job_id: jobId, created_at: nowParts().datetime });
        saved = true;
      }
      await saveState(blobStore, state);
      const ids = state.saved_jobs.filter(s => s.user_id === user.user_id).map(s => String(s.job_id));
      return json(200, { success: true, saved, saved_ids: ids });
    }
  }

  // 6. Dashboard endpoint
  if (endpoint.endsWith("/dashboard.php")) {
    const user = verifySessionUser(req, state);
    if (!user) return json(401, { success: false, message: "Please log in to continue." });
    if (user.user_type === "employer") {
      const jobs = state.jobs.filter(j => j.employer_id === user.user_id).map(j => enrichJob(j, state)).reverse();
      const jobIds = new Set(jobs.map(j => j.job_id));
      const applicants = state.applications
        .filter(a => jobIds.has(a.job_id))
        .map(a => {
          const j = state.jobs.find(x => x.job_id === a.job_id) || {};
          const c = state.companies.find(x => x.company_id === j.company_id) || {};
          const u = state.users.find(x => x.user_id === a.user_id) || {};
          return { ...a, job_title: j.job_title || "", company_name: c.company_name || "", candidate_skills: u.skills || "", candidate_headline: u.headline || "" };
        })
        .reverse();
      return json(200, {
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

    const applications = state.applications
      .filter(a => a.user_id === user.user_id)
      .map(a => {
        const j = state.jobs.find(x => x.job_id === a.job_id) || {};
        const c = state.companies.find(x => x.company_id === j.company_id) || {};
        return { ...a, job_title: j.job_title || "", location: j.location || "", salary: j.salary || "", job_type: j.job_type || "", company_name: c.company_name || "" };
      })
      .reverse();
    const savedJobs = state.saved_jobs
      .filter(s => s.user_id === user.user_id)
      .map(s => state.jobs.find(j => j.job_id === s.job_id))
      .filter(Boolean)
      .map(j => enrichJob(j, state));
    return json(200, {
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

  // 7. Companies endpoint
  if (endpoint.endsWith("/companies.php")) {
    const companies = state.companies
      .map(c => ({
        ...c,
        open_roles: state.jobs.filter(j => j.company_id === c.company_id && j.status === "Open").length
      }))
      .sort((a, b) => b.open_roles - a.open_roles || a.company_name.localeCompare(b.company_name));
    return json(200, { success: true, companies });
  }

  // 8. Admin Database Viewer endpoint
  if (endpoint.endsWith("/admin.php")) {
    const action = url.searchParams.get("action") || "overview";
    if (action === "overview") {
      const applications = state.applications
        .map(a => {
          const j = state.jobs.find(x => x.job_id === a.job_id) || {};
          const c = state.companies.find(x => x.company_id === j.company_id) || {};
          const u = state.users.find(x => x.user_id === a.user_id) || {};
          return {
            ...a,
            job_title: j.job_title || "",
            job_location: j.location || "",
            job_type: j.job_type || "",
            company_name: c.company_name || "",
            account_name: u.name || "",
            candidate_headline: u.headline || "",
            candidate_skills: u.skills || ""
          };
        })
        .sort((a, b) => String(b.applied_at).localeCompare(String(a.applied_at)) || b.application_id - a.application_id);

      const users = state.users
        .map(({ password: _pw, ...safe }) => safe)
        .sort((a, b) => b.user_id - a.user_id);

      const jobs = state.jobs
        .map(j => {
          const c = state.companies.find(x => x.company_id === j.company_id) || {};
          return {
            job_id: j.job_id,
            job_title: j.job_title,
            company_name: c.company_name || "",
            location: j.location,
            job_type: j.job_type,
            salary: j.salary,
            experience: j.experience,
            status: j.status,
            posted_date: j.posted_date,
            applicants_count: state.applications.filter(a => a.job_id === j.job_id).length
          };
        })
        .sort((a, b) => b.job_id - a.job_id);

      const companies = state.companies.map(c => ({
        company_id: c.company_id,
        company_name: c.company_name,
        industry: c.industry,
        location: c.location,
        owner_user_id: c.owner_user_id,
        created_at: c.created_at,
        total_jobs: state.jobs.filter(j => j.company_id === c.company_id).length
      }));

      const saved_jobs = state.saved_jobs
        .map(s => {
          const u = state.users.find(x => x.user_id === s.user_id) || {};
          const j = state.jobs.find(x => x.job_id === s.job_id) || {};
          const c = state.companies.find(x => x.company_id === j.company_id) || {};
          return {
            saved_id: s.saved_id,
            user_id: s.user_id,
            user_name: u.name || "",
            user_email: u.email || "",
            job_id: s.job_id,
            job_title: j.job_title || "",
            company_name: c.company_name || "",
            created_at: s.created_at
          };
        })
        .sort((a, b) => b.saved_id - a.saved_id);

      return json(200, {
        success: true,
        engine: engineLabel,
        database: "jobconnect-db (Netlify Cloud Store)",
        counts: {
          users: users.length,
          seekers: users.filter(u => u.user_type === "job_seeker").length,
          employers: users.filter(u => u.user_type === "employer").length,
          companies: companies.length,
          jobs: jobs.length,
          applications: applications.length,
          saved_jobs: saved_jobs.length
        },
        tables: { applications, users, jobs, companies, saved_jobs }
      });
    }

    if (action === "query" && method === "POST") {
      const data = await readBodyJson(req);
      try {
        const rows = runSelectQuery(String(data.sql || ""), state);
        return json(200, {
          success: true,
          columns: rows.length ? Object.keys(rows[0]) : [],
          rows: rows.slice(0, 200),
          row_count: rows.length
        });
      } catch (err) {
        return json(400, { success: false, message: err.message });
      }
    }
  }

  return json(404, { success: false, message: "API endpoint not found." });
}
