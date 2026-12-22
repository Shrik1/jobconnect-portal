"use strict";

/*
 * JobConnect Shared Store, Authentication, Navigation, Theme & Page Workflows
 * Connects all frontend pages to the PHP + Database APIs (api/*.php).
 */
(function () {
  const THEME_KEY = "jobconnectTheme";

  const sampleJobs = [
    {
      job_id: 1,
      job_title: "Junior Frontend Developer",
      company_name: "Nova Labs",
      company_id: 1,
      employer_id: 1,
      location: "Bengaluru, Karnataka",
      salary: "₹4.5L – ₹6L",
      salary_min: 450000,
      job_type: "Full-time",
      experience: "Fresher",
      skills: "React, JavaScript, CSS",
      description: "Build thoughtful, accessible product experiences alongside a small team that cares deeply about craft.",
      responsibilities: "Build responsive user interfaces|Collaborate with designers and backend developers|Improve accessibility and page performance",
      requirements: "HTML, CSS and JavaScript fundamentals|Basic React knowledge|Git and responsive design basics",
      status: "Open",
      posted_date: "2026-10-26"
    },
    {
      job_id: 2,
      job_title: "Graduate Software Engineer",
      company_name: "Orbit Systems",
      company_id: 2,
      employer_id: 1,
      location: "Pune, Maharashtra",
      salary: "₹5L – ₹7.5L",
      salary_min: 500000,
      job_type: "Full-time",
      experience: "Fresher",
      skills: "Java, SQL, Git",
      description: "Join our engineering cohort to ship reliable web products and learn through real ownership from day one.",
      responsibilities: "Implement and test software features|Work with relational databases|Participate in code reviews",
      requirements: "Knowledge of one programming language|Basic SQL and problem solving|Willingness to learn",
      status: "Open",
      posted_date: "2026-10-25"
    },
    {
      job_id: 3,
      job_title: "Python Developer Intern",
      company_name: "Pixel & Co.",
      company_id: 3,
      employer_id: 1,
      location: "Remote",
      salary: "₹15k – ₹25k/month",
      salary_min: 180000,
      job_type: "Internship",
      experience: "Fresher",
      skills: "Python, Flask, MySQL",
      description: "Help build small backend features, connect APIs and learn how production web applications work.",
      responsibilities: "Write Python code|Help test REST endpoints|Work with a SQL database",
      requirements: "Python fundamentals|Basic HTML and SQL|Curiosity and attention to detail",
      status: "Open",
      posted_date: "2026-10-23"
    }
  ];

  let currentUser = null;
  let authPromise = null;

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, ch => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function getField(job, ...names) {
    if (!job) return "";
    for (const name of names) {
      if (job[name] !== undefined && job[name] !== null) return job[name];
    }
    return "";
  }

  function jobId(job) { return getField(job, "job_id", "id"); }
  function jobTitle(job) { return getField(job, "job_title", "title") || "Untitled role"; }
  function companyName(job) { return getField(job, "company_name", "company") || "Company"; }
  function jobType(job) { return getField(job, "job_type", "type") || "Full-time"; }
  function locationOf(job) { return getField(job, "location") || "Remote"; }
  function salaryOf(job) { return getField(job, "salary") || "Salary not specified"; }

  function safeRedirectTarget(raw) {
    if (!raw) return "dashboard.html";
    if (/^https?:\/\//i.test(raw) || raw.startsWith("//")) return "dashboard.html";
    return raw;
  }

  let usingStaticFallback = false;

  async function apiJson(url, options = {}) {
    const fallback = window.JobConnectStaticBackend;
    if (usingStaticFallback && fallback) {
      return await fallback.handle(url, options);
    }

    const config = {
      credentials: "same-origin",
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      }
    };

    let response;
    let text = "";
    try {
      response = await fetch(url, config);
      text = await response.text();
    } catch (networkErr) {
      if (fallback) {
        usingStaticFallback = true;
        return await fallback.handle(url, options);
      }
      throw networkErr;
    }

    let payload = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      if (fallback) {
        usingStaticFallback = true;
        return await fallback.handle(url, options);
      }
      throw new Error("Server returned an unexpected response.");
    }

    if (!response.ok || payload.success === false) {
      throw new Error(payload.message || `Request failed (${response.status}).`);
    }
    return payload;
  }

  function fetchCurrentUser(force = false) {
    if (authPromise && !force) return authPromise;
    authPromise = apiJson("api/auth.php?action=me")
      .then(payload => {
        currentUser = payload.authenticated ? payload.user : null;
        updateAuthUI(currentUser);
        return currentUser;
      })
      .catch(() => {
        currentUser = null;
        updateAuthUI(null);
        return null;
      });
    return authPromise;
  }

  function initialsOf(name = "") {
    return String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "U";
  }

  function updateAuthUI(user) {
    const actionsBox = document.getElementById("authNavActions");
    const mobileGuest = document.querySelectorAll("[data-mobile-guest]");
    const mobileAuth = document.querySelectorAll("[data-mobile-auth]");

    if (user) {
      mobileGuest.forEach(el => el.classList.add("d-none"));
      mobileAuth.forEach(el => el.classList.remove("d-none"));

      if (actionsBox) {
        const roleLabel = user.user_type === "employer" ? "Employer" : "Seeker";
        const cta = user.user_type === "employer"
          ? `<a href="post-job.html" class="pill pill-dark nav-desktop-action">Post a Job</a>`
          : `<a href="jobs.html" class="pill pill-dark nav-desktop-action">Browse Jobs</a>`;

        actionsBox.innerHTML = `
          <a href="dashboard.html" class="user-pill nav-desktop-action" title="Open Dashboard">
            <span class="user-avatar">${escapeHTML(initialsOf(user.name))}</span>
            <span>${escapeHTML(user.name.split(" ")[0])} · ${roleLabel}</span>
          </a>
          ${cta}
          <button type="button" class="text-link nav-desktop-action border-0 bg-transparent" data-logout-btn>Log Out</button>
        `;
      }
    } else {
      mobileGuest.forEach(el => el.classList.remove("d-none"));
      mobileAuth.forEach(el => el.classList.add("d-none"));

      if (actionsBox) {
        actionsBox.innerHTML = `
          <a href="login.html" class="text-link nav-desktop-action">Log In</a>
          <a href="register.html" class="text-link nav-desktop-action">Register</a>
          <a href="post-job.html" class="pill pill-dark nav-desktop-action">Post a Job</a>
        `;
      }
    }

    document.querySelectorAll("[data-logout-btn]").forEach(btn => {
      if (btn.dataset.boundLogout) return;
      btn.dataset.boundLogout = "true";
      btn.addEventListener("click", async () => {
        try {
          await apiJson("api/auth.php?action=logout", { method: "POST" });
        } catch {}
        currentUser = null;
        authPromise = null;
        window.location.href = "index.html";
      });
    });
  }

  async function loadAllJobs() {
    try {
      const payload = await apiJson("api/jobs.php?mode=list");
      return { jobs: payload.jobs || [], usingDatabase: true };
    } catch {
      return { jobs: sampleJobs, usingDatabase: false };
    }
  }

  async function findJobById(id) {
    if (!id) return null;
    try {
      const payload = await apiJson(`api/jobs.php?mode=detail&id=${encodeURIComponent(String(id))}`);
      return payload.job || null;
    } catch {
      return sampleJobs.find(j => String(jobId(j)) === String(id)) || null;
    }
  }

  async function loadSavedJobIds() {
    try {
      const user = await fetchCurrentUser();
      if (user) {
        const payload = await apiJson("api/saved_jobs.php");
        return (payload.saved_ids || []).map(String);
      }
    } catch {}
    try {
      return JSON.parse(localStorage.getItem("jobspaceSavedJobs") || "[]").map(String);
    } catch {
      return [];
    }
  }

  async function toggleSavedJob(id) {
    const user = await fetchCurrentUser();
    if (user) {
      const payload = await apiJson("api/saved_jobs.php", {
        method: "POST",
        body: JSON.stringify({ job_id: Number(id) })
      });
      return { saved: Boolean(payload.saved), ids: (payload.saved_ids || []).map(String) };
    }

    let ids = [];
    try {
      ids = JSON.parse(localStorage.getItem("jobspaceSavedJobs") || "[]").map(String);
    } catch {}
    const strId = String(id);
    const exists = ids.includes(strId);
    const next = exists ? ids.filter(x => x !== strId) : [...ids, strId];
    try { localStorage.setItem("jobspaceSavedJobs", JSON.stringify(next)); } catch {}
    return { saved: !exists, ids: next };
  }

  window.JobConnectStore = {
    sampleJobs,
    escapeHTML,
    getField,
    jobId,
    jobTitle,
    companyName,
    jobType,
    locationOf,
    salaryOf,
    apiJson,
    fetchCurrentUser,
    getCurrentUser: () => currentUser,
    loadAllJobs,
    findJobById,
    loadSavedJobIds,
    toggleSavedJob
  };

  /* -------------------- Shared Theme & Navigation -------------------- */
  function applyTheme(theme) {
    const dark = theme === "dark";
    document.body.classList.toggle("dark", dark);
    document.body.classList.toggle("dark-mode", dark);
    document.documentElement.setAttribute("data-bs-theme", dark ? "dark" : "light");

    const toggleBtn = document.getElementById("themeToggle");
    if (toggleBtn) {
      toggleBtn.textContent = dark ? "☀" : "☾";
      toggleBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      toggleBtn.setAttribute("title", dark ? "Switch to light theme" : "Switch to dark theme");
    }
  }

  function initSharedHeader() {
    let savedTheme = "light";
    try { savedTheme = localStorage.getItem(THEME_KEY) || "light"; } catch {}
    applyTheme(savedTheme);

    const toggleBtn = document.getElementById("themeToggle");
    if (toggleBtn && !toggleBtn.dataset.boundTheme) {
      toggleBtn.dataset.boundTheme = "true";
      toggleBtn.addEventListener("click", () => {
        const nextTheme = document.body.classList.contains("dark") ? "light" : "dark";
        applyTheme(nextTheme);
        try { localStorage.setItem(THEME_KEY, nextTheme); } catch {}
      });
    }

    const menuBtn = document.getElementById("menuToggle");
    const nav = document.getElementById("mainNav");
    if (menuBtn && nav) {
      const setOpen = open => {
        nav.classList.toggle("open", open);
        menuBtn.classList.toggle("open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
      };
      menuBtn.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
      nav.querySelectorAll("a, button").forEach(item => item.addEventListener("click", () => setOpen(false)));
      document.addEventListener("keydown", e => { if (e.key === "Escape") setOpen(false); });
      window.addEventListener("resize", () => { if (window.innerWidth > 991) setOpen(false); });
    }
  }

  /* -------------------- Home Page (index.html) -------------------- */
  function initHomePage() {
    const resultsContainer = document.getElementById("jobResultsContainer");
    if (!resultsContainer) return;

    const searchForm = document.getElementById("homeSearchForm");
    const searchInput = document.getElementById("jobSearchInput");
    const browseAllLink = document.getElementById("browseAllJobsLink");
    const resultsSection = document.getElementById("searchResultsSection");
    let homeJobs = sampleJobs;

    function updateBrowseLink(query) {
      if (!browseAllLink) return;
      browseAllLink.href = query ? `jobs.html?q=${encodeURIComponent(query)}` : "jobs.html";
    }

    function displayFeaturedJobs(jobs) {
      resultsContainer.innerHTML = "";
      if (jobs.length === 0) {
        resultsContainer.innerHTML = `
          <div class="process-card" style="grid-column: 1 / -1; text-align: center;">
            <h3>No matching featured jobs found</h3>
            <p>Try a different keyword or view the full searchable directory on Find Jobs.</p>
            <a href="jobs.html" class="pill pill-dark mt-3">Open Full Job Search ↗</a>
          </div>
        `;
        return;
      }

      jobs.slice(0, 6).forEach(job => {
        const id = encodeURIComponent(String(jobId(job)));
        const card = document.createElement("div");
        card.className = "process-card d-flex flex-column justify-content-between";
        card.innerHTML = `
          <div>
            <span class="card-kicker">${escapeHTML(jobType(job))} • ${escapeHTML(locationOf(job))}</span>
            <h3>${escapeHTML(jobTitle(job))}</h3>
            <p><strong>${escapeHTML(companyName(job))}</strong></p>
            <p class="card-salary">${escapeHTML(salaryOf(job))}</p>
            <p>${escapeHTML(getField(job, "description"))}</p>
          </div>
          <div class="card-actions">
            <a href="job-details.html?id=${id}" class="pill pill-outline">View Details ›</a>
            <a href="apply.html?job_id=${id}" class="pill pill-dark">Apply ↗</a>
          </div>
        `;
        resultsContainer.appendChild(card);
      });
    }

    function runHomeSearch(scrollToResults) {
      const query = (searchInput?.value || "").trim().toLowerCase();
      updateBrowseLink(query);
      const filtered = !query
        ? homeJobs
        : homeJobs.filter(job => [
            jobTitle(job),
            companyName(job),
            locationOf(job),
            jobType(job),
            getField(job, "skills"),
            getField(job, "description")
          ].join(" ").toLowerCase().includes(query));

      displayFeaturedJobs(filtered);
      if (scrollToResults && resultsSection) {
        resultsSection.scrollIntoView({ behavior: "smooth" });
      }
    }

    searchForm?.addEventListener("submit", e => { e.preventDefault(); runHomeSearch(true); });
    searchInput?.addEventListener("input", () => runHomeSearch(false));
    document.querySelectorAll("[data-skill-query]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (!searchInput) return;
        searchInput.value = btn.dataset.skillQuery || "";
        runHomeSearch(true);
      });
    });

    loadAllJobs().then(({ jobs }) => {
      homeJobs = jobs;
      displayFeaturedJobs(homeJobs);
    });
  }

  /* -------------------- Login Page (login.html) -------------------- */
  function initLoginPage() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    const redirect = safeRedirectTarget(params.get("redirect"));
    const toRegister = document.getElementById("toRegisterLink");
    if (toRegister && params.get("redirect")) {
      toRegister.href = `register.html?redirect=${encodeURIComponent(redirect)}`;
    }

    fetchCurrentUser().then(user => {
      if (user) window.location.href = redirect;
    });

    const errorBox = document.getElementById("loginError");
    const submitBtn = document.getElementById("loginSubmitBtn");

    form.addEventListener("submit", async e => {
      e.preventDefault();
      errorBox.classList.add("d-none");
      submitBtn.disabled = true;
      submitBtn.textContent = "Signing in…";
      try {
        await apiJson("api/auth.php?action=login", {
          method: "POST",
          body: JSON.stringify({
            email: document.getElementById("loginEmail").value.trim(),
            password: document.getElementById("loginPassword").value
          })
        });
        window.location.href = redirect;
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove("d-none");
        submitBtn.disabled = false;
        submitBtn.textContent = "Log In ↗";
      }
    });

    document.querySelectorAll("[data-demo-login]").forEach(btn => {
      btn.addEventListener("click", async () => {
        errorBox.classList.add("d-none");
        btn.disabled = true;
        try {
          await apiJson("api/auth.php?action=demo", {
            method: "POST",
            body: JSON.stringify({ role: btn.dataset.demoLogin })
          });
          window.location.href = redirect;
        } catch (err) {
          errorBox.textContent = err.message;
          errorBox.classList.remove("d-none");
          btn.disabled = false;
        }
      });
    });
  }

  /* -------------------- Register Page (register.html) -------------------- */
  function initRegisterPage() {
    const form = document.getElementById("registerForm");
    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    const redirect = safeRedirectTarget(params.get("redirect"));
    const toLogin = document.getElementById("toLoginLink");
    if (toLogin && params.get("redirect")) {
      toLogin.href = `login.html?redirect=${encodeURIComponent(redirect)}`;
    }

    const roleCards = document.querySelectorAll("[data-role-card]");
    const employerFields = document.getElementById("employerFields");
    const seekerFields = document.getElementById("seekerFields");
    const companyInput = document.getElementById("regCompanyName");
    const errorBox = document.getElementById("registerError");
    const submitBtn = document.getElementById("registerSubmitBtn");

    function syncRoleUI(role) {
      roleCards.forEach(card => {
        const active = card.dataset.roleCard === role;
        card.classList.toggle("active", active);
        const radio = card.querySelector("input[type='radio']");
        if (radio) radio.checked = active;
      });
      const isEmployer = role === "employer";
      employerFields.classList.toggle("d-none", !isEmployer);
      seekerFields.classList.toggle("d-none", isEmployer);
      if (companyInput) companyInput.required = isEmployer;
    }

    roleCards.forEach(card => {
      card.addEventListener("click", () => syncRoleUI(card.dataset.roleCard));
    });
    if (params.get("role") === "employer") syncRoleUI("employer");

    form.addEventListener("submit", async e => {
      e.preventDefault();
      errorBox.classList.add("d-none");

      const password = document.getElementById("regPassword").value;
      const confirm = document.getElementById("regConfirmPassword").value;
      if (password !== confirm) {
        errorBox.textContent = "Passwords do not match.";
        errorBox.classList.remove("d-none");
        return;
      }

      const role = document.querySelector("input[name='userType']:checked")?.value || "job_seeker";
      submitBtn.disabled = true;
      submitBtn.textContent = "Creating account…";

      try {
        await apiJson("api/auth.php?action=register", {
          method: "POST",
          body: JSON.stringify({
            user_type: role,
            name: document.getElementById("regName").value.trim(),
            email: document.getElementById("regEmail").value.trim(),
            phone: document.getElementById("regPhone").value.trim(),
            location: document.getElementById("regLocation").value.trim(),
            company_name: companyInput ? companyInput.value.trim() : "",
            headline: document.getElementById("regHeadline").value.trim(),
            skills: document.getElementById("regSkills").value.trim(),
            password
          })
        });
        window.location.href = redirect;
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove("d-none");
        submitBtn.disabled = false;
        submitBtn.textContent = "Create Account ↗";
      }
    });
  }

  /* -------------------- Post a Job Page (post-job.html) -------------------- */
  function initPostJobPage() {
    const form = document.getElementById("postJobForm");
    if (!form) return;

    const authPrompt = document.getElementById("postJobAuthPrompt");
    const feedback = document.getElementById("postJobFeedback");
    const errorBox = document.getElementById("postJobError");
    const submitBtn = document.getElementById("postJobSubmitBtn");

    function updatePostJobAccess(user) {
      if (!user) {
        authPrompt.innerHTML = `
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <div class="fw-bold">Employer account required</div>
              <div class="small" style="color: var(--muted);">Sign in or register as an Employer to publish jobs into the database.</div>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <a href="login.html?redirect=post-job.html" class="pill pill-dark">Log In</a>
              <a href="register.html?role=employer&redirect=post-job.html" class="pill pill-outline">Register Employer</a>
              <button type="button" id="quickDemoEmployerBtn" class="pill pill-accent">Try Demo Employer</button>
            </div>
          </div>
        `;
        authPrompt.classList.remove("d-none");
        submitBtn.disabled = true;

        document.getElementById("quickDemoEmployerBtn")?.addEventListener("click", async () => {
          try {
            await apiJson("api/auth.php?action=demo", {
              method: "POST",
              body: JSON.stringify({ role: "employer" })
            });
            const refreshed = await fetchCurrentUser(true);
            updatePostJobAccess(refreshed);
          } catch (err) {
            errorBox.textContent = err.message;
            errorBox.classList.remove("d-none");
          }
        });
        return;
      }

      if (user.user_type !== "employer") {
        authPrompt.innerHTML = `
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <div class="fw-bold">Signed in as Job Seeker (${escapeHTML(user.name)})</div>
              <div class="small" style="color: var(--muted);">Only Employer accounts can post job openings. Switch to an Employer account to publish.</div>
            </div>
            <button type="button" id="switchEmployerDemoBtn" class="pill pill-accent">Switch to Demo Employer</button>
          </div>
        `;
        authPrompt.classList.remove("d-none");
        submitBtn.disabled = true;
        document.getElementById("switchEmployerDemoBtn")?.addEventListener("click", async () => {
          await apiJson("api/auth.php?action=demo", {
            method: "POST",
            body: JSON.stringify({ role: "employer" })
          });
          const refreshed = await fetchCurrentUser(true);
          updatePostJobAccess(refreshed);
        });
        return;
      }

      authPrompt.classList.add("d-none");
      submitBtn.disabled = false;
      if (user.company_name && !document.getElementById("companyName").value) {
        document.getElementById("companyName").value = user.company_name;
      }
      if (user.name && !document.getElementById("employerName").value) {
        document.getElementById("employerName").value = user.name;
      }
      if (user.email && !document.getElementById("employerEmail").value) {
        document.getElementById("employerEmail").value = user.email;
      }
    }

    fetchCurrentUser().then(updatePostJobAccess);

    form.addEventListener("submit", async e => {
      e.preventDefault();
      feedback.classList.add("d-none");
      errorBox.classList.add("d-none");

      const company = document.getElementById("companyName").value.trim();
      const title = document.getElementById("jobTitle").value.trim();
      const location = document.getElementById("jobLocation").value.trim();
      const type = document.getElementById("jobType").value;
      const monthlyRaw = Number(document.getElementById("jobSalary").value || 0);
      const experience = document.getElementById("jobExperience").value;
      const skills = document.getElementById("jobSkills").value.trim() || "Communication, Teamwork";
      const description = document.getElementById("jobDescription").value.trim();
      const respLines = document.getElementById("jobResponsibilities").value.split(/\r?\n|\|/).map(s => s.trim()).filter(Boolean).join("|");
      const reqLines = document.getElementById("jobRequirements").value.split(/\r?\n|\|/).map(s => s.trim()).filter(Boolean).join("|");

      const annualSalary = monthlyRaw > 0 ? monthlyRaw * 12 : 300000;
      const salaryDisplay = monthlyRaw > 0 ? `₹${monthlyRaw.toLocaleString("en-IN")}/month` : "Competitive";

      submitBtn.disabled = true;
      submitBtn.textContent = "Publishing…";

      try {
        const payload = await apiJson("api/jobs.php?mode=create", {
          method: "POST",
          body: JSON.stringify({
            company_name: company,
            job_title: title,
            location,
            job_type: type,
            salary: salaryDisplay,
            salary_min: annualSalary,
            experience,
            skills,
            description,
            responsibilities: respLines,
            requirements: reqLines
          })
        });
        const newId = payload.job?.job_id;
        form.reset();
        feedback.innerHTML = `
          <strong>Job published to database!</strong> "${escapeHTML(title)}" at ${escapeHTML(company)} is now live.
          <div class="d-flex flex-wrap gap-2 mt-3">
            ${newId ? `<a href="job-details.html?id=${encodeURIComponent(String(newId))}" class="pill pill-dark">View Job Details ↗</a>` : ""}
            <a href="dashboard.html" class="pill pill-outline">Manage in Dashboard</a>
            <a href="jobs.html" class="pill pill-outline">Browse Find Jobs</a>
          </div>
        `;
        feedback.classList.remove("d-none");
        feedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove("d-none");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Publish Job ↗";
      }
    });
  }

  /* -------------------- Apply Page (apply.html) -------------------- */
  function initApplyPage() {
    const form = document.getElementById("applyForm");
    if (!form) return;

    const authPrompt = document.getElementById("applyAuthPrompt");
    const jobSelect = document.getElementById("jobSelect");
    const jobPositionInput = document.getElementById("jobPosition");
    const selectedBanner = document.getElementById("selectedJobBanner");
    const feedback = document.getElementById("applyFeedback");
    const errorBox = document.getElementById("applyError");
    const submitBtn = document.getElementById("applySubmitBtn");
    let availableJobs = [];

    const params = new URLSearchParams(window.location.search);
    const requestedJobId = params.get("job_id");
    const redirectBack = `apply.html${requestedJobId ? `?job_id=${encodeURIComponent(requestedJobId)}` : ""}`;

    function renderSelectedBanner(job) {
      if (!selectedBanner) return;
      if (!job) {
        selectedBanner.classList.add("d-none");
        selectedBanner.innerHTML = "";
        return;
      }
      const id = encodeURIComponent(String(jobId(job)));
      selectedBanner.innerHTML = `
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <div class="small fw-bold text-uppercase" style="color: var(--accent);">Applying for role</div>
            <div class="fw-bold fs-5">${escapeHTML(jobTitle(job))}</div>
            <div class="small" style="color: var(--muted);">${escapeHTML(companyName(job))} · ${escapeHTML(locationOf(job))} · ${escapeHTML(salaryOf(job))}</div>
          </div>
          <a href="job-details.html?id=${id}" class="pill pill-outline">View Job Details</a>
        </div>
      `;
      selectedBanner.classList.remove("d-none");
    }

    function updateApplyAccess(user) {
      if (!user) {
        authPrompt.innerHTML = `
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <div class="fw-bold">Sign in to submit your application</div>
              <div class="small" style="color: var(--muted);">Your applications and resume statuses are tracked in your Dashboard.</div>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <a href="login.html?redirect=${encodeURIComponent(redirectBack)}" class="pill pill-dark">Log In</a>
              <a href="register.html?redirect=${encodeURIComponent(redirectBack)}" class="pill pill-outline">Register</a>
              <button type="button" id="quickDemoSeekerBtn" class="pill pill-accent">Try Demo Seeker</button>
            </div>
          </div>
        `;
        authPrompt.classList.remove("d-none");
        submitBtn.disabled = true;

        document.getElementById("quickDemoSeekerBtn")?.addEventListener("click", async () => {
          try {
            await apiJson("api/auth.php?action=demo", {
              method: "POST",
              body: JSON.stringify({ role: "job_seeker" })
            });
            const refreshed = await fetchCurrentUser(true);
            updateApplyAccess(refreshed);
          } catch (err) {
            errorBox.textContent = err.message;
            errorBox.classList.remove("d-none");
          }
        });
        return;
      }

      if (user.user_type === "employer") {
        authPrompt.innerHTML = `
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <div class="fw-bold">Signed in as Employer (${escapeHTML(user.name)})</div>
              <div class="small" style="color: var(--muted);">Switch to a Job Seeker account to submit job applications.</div>
            </div>
            <button type="button" id="switchSeekerDemoBtn" class="pill pill-accent">Switch to Demo Seeker</button>
          </div>
        `;
        authPrompt.classList.remove("d-none");
        submitBtn.disabled = true;
        document.getElementById("switchSeekerDemoBtn")?.addEventListener("click", async () => {
          await apiJson("api/auth.php?action=demo", {
            method: "POST",
            body: JSON.stringify({ role: "job_seeker" })
          });
          const refreshed = await fetchCurrentUser(true);
          updateApplyAccess(refreshed);
        });
        return;
      }

      authPrompt.classList.add("d-none");
      submitBtn.disabled = false;
      if (user.name && !document.getElementById("applicantName").value) {
        document.getElementById("applicantName").value = user.name;
      }
      if (user.email && !document.getElementById("applicantEmail").value) {
        document.getElementById("applicantEmail").value = user.email;
      }
      if (user.phone && !document.getElementById("applicantPhone").value) {
        document.getElementById("applicantPhone").value = user.phone;
      }
    }

    fetchCurrentUser().then(updateApplyAccess);

    loadAllJobs().then(({ jobs }) => {
      availableJobs = jobs;
      jobSelect.innerHTML = '<option value="">Choose an open position…</option>' +
        availableJobs.map(j => `<option value="${escapeHTML(String(jobId(j)))}">${escapeHTML(jobTitle(j))} — ${escapeHTML(companyName(j))}</option>`).join("");

      jobSelect.addEventListener("change", () => {
        const chosen = availableJobs.find(j => String(jobId(j)) === jobSelect.value) || null;
        if (chosen) jobPositionInput.value = jobTitle(chosen);
        renderSelectedBanner(chosen);
      });

      if (requestedJobId) {
        const matched = availableJobs.find(j => String(jobId(j)) === String(requestedJobId)) || null;
        if (matched) {
          jobSelect.value = String(jobId(matched));
          jobPositionInput.value = jobTitle(matched);
          renderSelectedBanner(matched);
        }
      }
    });

    form.addEventListener("submit", async e => {
      e.preventDefault();
      feedback.classList.add("d-none");
      errorBox.classList.add("d-none");

      const formData = new FormData();
      formData.append("job_id", jobSelect.value);
      formData.append("applicant_name", document.getElementById("applicantName").value.trim());
      formData.append("applicant_email", document.getElementById("applicantEmail").value.trim());
      formData.append("applicant_phone", document.getElementById("applicantPhone").value.trim());
      formData.append("cover_letter", document.getElementById("coverLetter").value.trim());
      const resumeFile = document.getElementById("resumeFile").files?.[0];
      if (resumeFile) formData.append("resume", resumeFile);

      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting…";

      try {
        await apiJson("api/applications.php?action=apply", {
          method: "POST",
          body: formData
        });
        const appliedPosition = jobPositionInput.value;
        form.reset();
        renderSelectedBanner(null);
        feedback.innerHTML = `
          <strong>Application submitted!</strong> Your application for <strong>${escapeHTML(appliedPosition)}</strong> is now recorded in the database.
          <div class="d-flex flex-wrap gap-2 mt-3">
            <a href="dashboard.html" class="pill pill-dark">Track Status in Dashboard ↗</a>
            <a href="jobs.html" class="pill pill-outline">Browse More Jobs</a>
          </div>
        `;
        feedback.classList.remove("d-none");
        feedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove("d-none");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Application ↗";
      }
    });
  }

  /* -------------------- Companies Page (companies.html) -------------------- */
  function initCompaniesPage() {
    const grid = document.getElementById("companiesGrid");
    if (!grid) return;

    const searchInput = document.getElementById("companySearchInput");
    let companiesList = [];

    function renderCompanies(list) {
      if (!list.length) {
        grid.innerHTML = '<div class="col-12"><div class="empty-state"><h3>No matching companies</h3><p>Try clearing your filter.</p></div></div>';
        return;
      }

      grid.innerHTML = list.map(c => {
        const letters = String(c.company_name || "C").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
        const openCount = Number(c.open_roles || 0);
        return `
          <div class="col-md-6 col-lg-4">
            <article class="company-card">
              <div>
                <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                  <div class="company-logo">${escapeHTML(letters)}</div>
                  <span class="skill-tag">${openCount} open ${openCount === 1 ? "role" : "roles"}</span>
                </div>
                <h3 style="font: 600 22px 'Space Grotesk', sans-serif; margin-bottom: 4px;">${escapeHTML(c.company_name)}</h3>
                <div class="small mb-3" style="color: var(--muted);">
                  ${escapeHTML(c.industry || "Technology")} · ${escapeHTML(c.location || "India")}
                </div>
                <p class="small mb-4" style="color: var(--muted);">${escapeHTML(c.description || "Hiring talented professionals through JobConnect.")}</p>
              </div>
              <a href="jobs.html?q=${encodeURIComponent(c.company_name)}" class="pill pill-outline w-100">View Open Jobs ↗</a>
            </article>
          </div>
        `;
      }).join("");
    }

    apiJson("api/companies.php")
      .then(payload => {
        companiesList = payload.companies || [];
        renderCompanies(companiesList);
      })
      .catch(() => {
        grid.innerHTML = '<div class="col-12"><div class="empty-state"><h3>Unable to load companies</h3><p>Start the PHP/MySQL server to view company records.</p></div></div>';
      });

    searchInput?.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      renderCompanies(
        !q
          ? companiesList
          : companiesList.filter(c => [c.company_name, c.industry, c.location, c.description].join(" ").toLowerCase().includes(q))
      );
    });
  }

  /* -------------------- Dashboard Page (dashboard.html) -------------------- */
  function initDashboardPage() {
    const content = document.getElementById("dashContent");
    if (!content) return;

    const greeting = document.getElementById("dashGreeting");
    const roleBadge = document.getElementById("dashRoleBadge");
    const subtitle = document.getElementById("dashSubtitle");
    const quickActions = document.getElementById("dashQuickActions");
    const statsGrid = document.getElementById("dashStatsGrid");
    const tabsBar = document.getElementById("dashTabsBar");
    const feedback = document.getElementById("dashFeedback");
    const errorBox = document.getElementById("dashError");

    let dashData = null;
    let activeTab = "";
    let applicantFilterJobId = "";

    function showFeedback(msg) {
      feedback.textContent = msg;
      feedback.classList.remove("d-none");
      errorBox.classList.add("d-none");
    }

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.classList.remove("d-none");
      feedback.classList.add("d-none");
    }

    function statusClass(status = "") {
      const s = status.toLowerCase();
      if (s === "open" || s === "hired") return "status-open";
      if (s === "shortlisted" || s === "interview") return "status-shortlisted";
      if (s === "closed" || s === "rejected") return "status-closed";
      return "status-pending";
    }

    function renderProfileForm(user) {
      const isEmployer = user.user_type === "employer";
      return `
        <div class="form-card" style="max-width: 760px;">
          <h3 class="mb-3">${isEmployer ? "Company &amp; Account Profile" : "Candidate Profile"}</h3>
          <form id="profileForm">
            <div class="row">
              <div class="col-md-6 mb-3">
                <label for="profName" class="form-label">Full Name</label>
                <input type="text" id="profName" class="form-control" value="${escapeHTML(user.name)}" required>
              </div>
              <div class="col-md-6 mb-3">
                <label for="profPhone" class="form-label">Phone</label>
                <input type="tel" id="profPhone" class="form-control" value="${escapeHTML(user.phone)}">
              </div>
            </div>
            ${isEmployer ? `
              <div class="mb-3">
                <label for="profCompanyName" class="form-label">Company Name</label>
                <input type="text" id="profCompanyName" class="form-control" value="${escapeHTML(user.company_name)}">
              </div>
            ` : ""}
            <div class="row">
              <div class="col-md-6 mb-3">
                <label for="profHeadline" class="form-label">Headline</label>
                <input type="text" id="profHeadline" class="form-control" value="${escapeHTML(user.headline)}">
              </div>
              <div class="col-md-6 mb-3">
                <label for="profLocation" class="form-label">Location</label>
                <input type="text" id="profLocation" class="form-control" value="${escapeHTML(user.location)}">
              </div>
            </div>
            ${!isEmployer ? `
              <div class="mb-3">
                <label for="profSkills" class="form-label">Skills</label>
                <input type="text" id="profSkills" class="form-control" value="${escapeHTML(user.skills)}">
              </div>
            ` : ""}
            <div class="mb-4">
              <label for="profBio" class="form-label">Bio / Summary</label>
              <textarea id="profBio" class="form-control" rows="3">${escapeHTML(user.bio)}</textarea>
            </div>
            <button type="submit" class="pill pill-dark">Save Profile Changes</button>
          </form>
        </div>
      `;
    }

    function renderSeekerView() {
      const apps = dashData.applications || [];
      const saved = dashData.saved_jobs || [];
      const stats = dashData.stats || {};

      statsGrid.innerHTML = `
        <div class="stat-card"><span>Applications Sent</span><strong>${stats.applications_sent ?? apps.length}</strong></div>
        <div class="stat-card"><span>Shortlisted / Interview</span><strong>${stats.shortlisted ?? 0}</strong></div>
        <div class="stat-card"><span>Saved Jobs</span><strong>${stats.saved_jobs ?? saved.length}</strong></div>
      `;

      const tabs = [
        { id: "applications", label: `My Applications (${apps.length})` },
        { id: "saved", label: `Saved Jobs (${saved.length})` },
        { id: "profile", label: "Edit Profile" }
      ];
      if (!activeTab) activeTab = "applications";
      tabsBar.innerHTML = tabs.map(t => `<button type="button" class="dash-tab-btn ${activeTab === t.id ? "active" : ""}" data-dash-tab="${t.id}">${t.label}</button>`).join("");

      if (activeTab === "applications") {
        if (!apps.length) {
          content.innerHTML = `
            <div class="empty-state">
              <h3>No applications yet</h3>
              <p>Start exploring open jobs and submit your resume.</p>
              <a href="jobs.html" class="pill pill-accent mt-2">Browse Open Jobs ↗</a>
            </div>
          `;
          return;
        }
        content.innerHTML = `<div class="d-grid gap-3">` + apps.map(a => `
          <div class="dash-item-card d-flex justify-content-between align-items-start flex-wrap gap-3">
            <div>
              <div class="small fw-bold text-uppercase" style="color: var(--muted);">${escapeHTML(a.company_name)} · ${escapeHTML(a.location)}</div>
              <h3 class="mt-1 mb-1" style="font: 600 22px 'Space Grotesk', sans-serif;">
                <a href="job-details.html?id=${encodeURIComponent(String(a.job_id))}">${escapeHTML(a.job_title)}</a>
              </h3>
              <div class="small" style="color: var(--muted);">
                Applied on ${escapeHTML(a.application_date)} · ${escapeHTML(a.salary || "")}
                ${a.resume ? ` · <a href="${escapeHTML(a.resume)}" target="_blank" style="color: var(--accent); text-decoration: underline;">View Uploaded Resume</a>` : ""}
              </div>
            </div>
            <span class="status-badge ${statusClass(a.status)}">${escapeHTML(a.status)}</span>
          </div>
        `).join("") + `</div>`;
        return;
      }

      if (activeTab === "saved") {
        if (!saved.length) {
          content.innerHTML = `
            <div class="empty-state">
              <h3>No saved jobs</h3>
              <p>Click "Save job" on any listing to keep track of it here.</p>
              <a href="jobs.html" class="pill pill-accent mt-2">Explore Jobs ↗</a>
            </div>
          `;
          return;
        }
        content.innerHTML = `<div class="d-grid gap-3">` + saved.map(j => `
          <div class="dash-item-card d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <div class="small fw-bold text-uppercase" style="color: var(--muted);">${escapeHTML(j.company_name)} · ${escapeHTML(j.location)}</div>
              <h3 class="mt-1 mb-1" style="font: 600 22px 'Space Grotesk', sans-serif;">
                <a href="job-details.html?id=${encodeURIComponent(String(j.job_id))}">${escapeHTML(j.job_title)}</a>
              </h3>
              <div class="small" style="color: var(--muted);">${escapeHTML(j.salary)} · ${escapeHTML(j.job_type)}</div>
            </div>
            <div class="d-flex gap-2 flex-wrap">
              <a href="apply.html?job_id=${encodeURIComponent(String(j.job_id))}" class="pill pill-dark">Apply Now ↗</a>
              <button type="button" class="pill pill-outline" data-unsave-id="${escapeHTML(String(j.job_id))}">Remove</button>
            </div>
          </div>
        `).join("") + `</div>`;
        return;
      }

      content.innerHTML = renderProfileForm(dashData.user);
    }

    function renderEmployerView() {
      const jobs = dashData.jobs || [];
      const applicants = dashData.applicants || [];
      const stats = dashData.stats || {};

      statsGrid.innerHTML = `
        <div class="stat-card"><span>Posted Jobs</span><strong>${stats.posted_jobs ?? jobs.length}</strong></div>
        <div class="stat-card"><span>Open Roles</span><strong>${stats.open_jobs ?? 0}</strong></div>
        <div class="stat-card"><span>Total Applicants</span><strong>${stats.total_applicants ?? applicants.length}</strong></div>
        <div class="stat-card"><span>Shortlisted / Hired</span><strong>${stats.shortlisted ?? 0}</strong></div>
      `;

      const tabs = [
        { id: "my-jobs", label: `My Job Listings (${jobs.length})` },
        { id: "applicants", label: `Applicants (${applicants.length})` },
        { id: "profile", label: "Company & Profile" }
      ];
      if (!activeTab) activeTab = "my-jobs";
      tabsBar.innerHTML = tabs.map(t => `<button type="button" class="dash-tab-btn ${activeTab === t.id ? "active" : ""}" data-dash-tab="${t.id}">${t.label}</button>`).join("");

      if (activeTab === "my-jobs") {
        if (!jobs.length) {
          content.innerHTML = `
            <div class="empty-state">
              <h3>No jobs posted yet</h3>
              <p>Create your first job listing so candidates can start applying.</p>
              <a href="post-job.html" class="pill pill-accent mt-2">+ Post a Job ↗</a>
            </div>
          `;
          return;
        }
        content.innerHTML = `<div class="d-grid gap-3">` + jobs.map(j => {
          const isOpen = (j.status || "Open") === "Open";
          return `
            <div class="dash-item-card d-flex justify-content-between align-items-start flex-wrap gap-3">
              <div>
                <div class="d-flex align-items-center gap-2 mb-1">
                  <span class="status-badge ${statusClass(j.status || "Open")}">${escapeHTML(j.status || "Open")}</span>
                  <span class="small fw-bold text-uppercase" style="color: var(--muted);">${escapeHTML(j.company_name)} · ${escapeHTML(j.location)}</span>
                </div>
                <h3 class="mt-1 mb-1" style="font: 600 22px 'Space Grotesk', sans-serif;">
                  <a href="job-details.html?id=${encodeURIComponent(String(j.job_id))}">${escapeHTML(j.job_title)}</a>
                </h3>
                <div class="small" style="color: var(--muted);">${escapeHTML(j.job_type)} · ${escapeHTML(j.salary)} · Posted ${escapeHTML(j.posted_date)} · <strong>${Number(j.applicants_count || 0)} ${Number(j.applicants_count || 0) === 1 ? "applicant" : "applicants"}</strong></div>
              </div>
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="pill pill-outline" data-view-job-applicants="${escapeHTML(String(j.job_id))}">Applicants (${Number(j.applicants_count || 0)})</button>
                <button type="button" class="pill pill-outline" data-edit-job="${escapeHTML(String(j.job_id))}">Edit</button>
                <button type="button" class="pill pill-outline" data-toggle-status="${escapeHTML(String(j.job_id))}" data-next-status="${isOpen ? "Closed" : "Open"}">${isOpen ? "Close" : "Reopen"}</button>
                <button type="button" class="pill pill-outline" style="border-color: #dc2626; color: #dc2626;" data-delete-job="${escapeHTML(String(j.job_id))}">Delete</button>
              </div>
            </div>
          `;
        }).join("") + `</div>`;
        return;
      }

      if (activeTab === "applicants") {
        const filtered = applicantFilterJobId
          ? applicants.filter(a => String(a.job_id) === String(applicantFilterJobId))
          : applicants;

        const filterBar = `
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <label for="applicantJobFilter" class="small fw-bold" style="color: var(--muted);">Filter by job:</label>
            <select id="applicantJobFilter" class="form-select" style="max-width: 320px;">
              <option value="">All posted jobs</option>
              ${jobs.map(j => `<option value="${escapeHTML(String(j.job_id))}" ${String(j.job_id) === String(applicantFilterJobId) ? "selected" : ""}>${escapeHTML(j.job_title)}</option>`).join("")}
            </select>
          </div>
        `;

        if (!filtered.length) {
          content.innerHTML = filterBar + `<div class="empty-state"><h3>No applications received yet</h3><p>Applications submitted by candidates will appear here for review.</p></div>`;
          return;
        }

        content.innerHTML = filterBar + `<div class="d-grid gap-3">` + filtered.map(a => `
          <div class="dash-item-card">
            <div class="d-flex justify-content-between align-items-start flex-wrap gap-3">
              <div>
                <div class="small fw-bold text-uppercase" style="color: var(--accent);">${escapeHTML(a.job_title)}</div>
                <h3 class="mt-1 mb-1" style="font: 600 22px 'Space Grotesk', sans-serif;">${escapeHTML(a.applicant_name || "Candidate")}</h3>
                <div class="small mb-2" style="color: var(--muted);">
                  ${escapeHTML(a.applicant_email || "")} ${a.applicant_phone ? `· ${escapeHTML(a.applicant_phone)}` : ""} · Applied ${escapeHTML(a.application_date)}
                </div>
                ${a.candidate_skills ? `<div class="small mb-2"><strong>Skills:</strong> ${escapeHTML(a.candidate_skills)}</div>` : ""}
                ${a.cover_letter ? `<p class="small mb-2" style="color: var(--muted); max-width: 720px;">${escapeHTML(a.cover_letter)}</p>` : ""}
                ${a.resume ? `<a href="${escapeHTML(a.resume)}" target="_blank" class="pill pill-outline mt-1">Open Resume File ↗</a>` : ""}
              </div>
              <div style="min-width: 185px;">
                <label class="form-label small mb-1" style="color: var(--muted);">Application Status</label>
                <select class="form-select" data-app-status="${escapeHTML(String(a.application_id))}">
                  ${["Pending", "Shortlisted", "Interview", "Hired", "Rejected"].map(st => `<option value="${st}" ${a.status === st ? "selected" : ""}>${st}</option>`).join("")}
                </select>
              </div>
            </div>
          </div>
        `).join("") + `</div>`;
        return;
      }

      content.innerHTML = renderProfileForm(dashData.user);
    }

    function renderDashboard() {
      const user = dashData.user;
      const isEmployer = user.user_type === "employer";
      roleBadge.textContent = isEmployer ? "EMPLOYER WORKSPACE" : "CANDIDATE WORKSPACE";
      greeting.textContent = `Welcome back, ${user.name}`;
      subtitle.textContent = isEmployer
        ? `${user.company_name || "Your Company"} · Manage job openings and review applicants.`
        : `${user.headline || "Job Seeker"} · Track applications and saved opportunities.`;

      quickActions.innerHTML = isEmployer
        ? `<a href="post-job.html" class="pill pill-dark">+ Post New Job ↗</a><a href="jobs.html" class="pill pill-outline">View Job Board</a>`
        : `<a href="jobs.html" class="pill pill-dark">Browse Open Jobs ↗</a><a href="companies.html" class="pill pill-outline">Explore Companies</a>`;

      if (isEmployer) renderEmployerView();
      else renderSeekerView();
    }

    async function loadDashboard() {
      try {
        dashData = await apiJson("api/dashboard.php");
        renderDashboard();
      } catch {
        window.location.href = "login.html?redirect=dashboard.html";
      }
    }

    content.addEventListener("change", async e => {
      if (e.target.id === "applicantJobFilter") {
        applicantFilterJobId = e.target.value;
        renderDashboard();
        return;
      }
      const statusSel = e.target.closest("[data-app-status]");
      if (statusSel) {
        try {
          await apiJson("api/applications.php?action=update_status", {
            method: "POST",
            body: JSON.stringify({
              application_id: Number(statusSel.dataset.appStatus),
              status: statusSel.value
            })
          });
          showFeedback(`Updated candidate status to "${statusSel.value}".`);
          await loadDashboard();
        } catch (err) {
          showError(err.message);
        }
      }
    });

    content.addEventListener("submit", async e => {
      if (e.target.id !== "profileForm") return;
      e.preventDefault();
      try {
        const res = await apiJson("api/auth.php?action=update_profile", {
          method: "POST",
          body: JSON.stringify({
            name: document.getElementById("profName").value.trim(),
            phone: document.getElementById("profPhone").value.trim(),
            headline: document.getElementById("profHeadline").value.trim(),
            location: document.getElementById("profLocation").value.trim(),
            skills: document.getElementById("profSkills")?.value.trim() || "",
            bio: document.getElementById("profBio").value.trim(),
            company_name: document.getElementById("profCompanyName")?.value.trim() || ""
          })
        });
        dashData.user = res.user;
        updateAuthUI(res.user);
        renderDashboard();
        showFeedback("Profile updated successfully.");
      } catch (err) {
        showError(err.message);
      }
    });

    tabsBar.addEventListener("click", e => {
      const btn = e.target.closest("[data-dash-tab]");
      if (!btn) return;
      activeTab = btn.dataset.dashTab;
      renderDashboard();
    });

    content.addEventListener("click", async e => {
      const unsave = e.target.closest("[data-unsave-id]");
      if (unsave) {
        await apiJson("api/saved_jobs.php", {
          method: "POST",
          body: JSON.stringify({ job_id: Number(unsave.dataset.unsaveId) })
        });
        showFeedback("Removed job from Saved Jobs.");
        await loadDashboard();
        return;
      }

      const viewApps = e.target.closest("[data-view-job-applicants]");
      if (viewApps) {
        applicantFilterJobId = viewApps.dataset.viewJobApplicants;
        activeTab = "applicants";
        renderDashboard();
        return;
      }

      const toggleBtn = e.target.closest("[data-toggle-status]");
      if (toggleBtn) {
        try {
          await apiJson("api/jobs.php?mode=update", {
            method: "POST",
            body: JSON.stringify({
              job_id: Number(toggleBtn.dataset.toggleStatus),
              status: toggleBtn.dataset.nextStatus
            })
          });
          showFeedback(`Job marked as ${toggleBtn.dataset.nextStatus}.`);
          await loadDashboard();
        } catch (err) {
          showError(err.message);
        }
        return;
      }

      const deleteBtn = e.target.closest("[data-delete-job]");
      if (deleteBtn) {
        try {
          await apiJson("api/jobs.php?mode=delete", {
            method: "POST",
            body: JSON.stringify({ job_id: Number(deleteBtn.dataset.deleteJob) })
          });
          showFeedback("Job listing deleted.");
          await loadDashboard();
        } catch (err) {
          showError(err.message);
        }
        return;
      }

      const editBtn = e.target.closest("[data-edit-job]");
      if (editBtn) {
        const job = (dashData.jobs || []).find(j => String(j.job_id) === editBtn.dataset.editJob);
        if (!job) return;
        document.getElementById("editJobId").value = job.job_id;
        document.getElementById("editJobTitle").value = job.job_title;
        document.getElementById("editJobLocation").value = job.location;
        document.getElementById("editJobType").value = job.job_type;
        document.getElementById("editJobSalary").value = job.salary;
        document.getElementById("editJobStatus").value = job.status || "Open";
        document.getElementById("editJobExperience").value = job.experience || "";
        document.getElementById("editJobSkills").value = job.skills || "";
        document.getElementById("editJobDescription").value = job.description || "";
        const modalEl = document.getElementById("editJobModal");
        if (modalEl && window.bootstrap) {
          bootstrap.Modal.getOrCreateInstance(modalEl).show();
        }
      }
    });

    document.getElementById("editJobForm")?.addEventListener("submit", async e => {
      e.preventDefault();
      try {
        await apiJson("api/jobs.php?mode=update", {
          method: "POST",
          body: JSON.stringify({
            job_id: Number(document.getElementById("editJobId").value),
            job_title: document.getElementById("editJobTitle").value.trim(),
            location: document.getElementById("editJobLocation").value.trim(),
            job_type: document.getElementById("editJobType").value,
            salary: document.getElementById("editJobSalary").value.trim(),
            status: document.getElementById("editJobStatus").value,
            experience: document.getElementById("editJobExperience").value.trim(),
            skills: document.getElementById("editJobSkills").value.trim(),
            description: document.getElementById("editJobDescription").value.trim()
          })
        });
        const modalEl = document.getElementById("editJobModal");
        if (modalEl && window.bootstrap) {
          bootstrap.Modal.getInstance(modalEl)?.hide();
        }
        showFeedback("Job details updated.");
        await loadDashboard();
      } catch (err) {
        showError(err.message);
      }
    });

    loadDashboard();
  }

  /* -------------------- Database Viewer Page (admin.html) -------------------- */
  function initAdminPage() {
    const appsBody = document.getElementById("adminAppsTableBody");
    if (!appsBody) return;

    const engineBadge = document.getElementById("adminEngineBadge");
    const dbLocation = document.getElementById("adminDbLocation");
    const statsGrid = document.getElementById("adminStatsGrid");
    const errorBox = document.getElementById("adminError");
    const searchInput = document.getElementById("adminAppSearch");
    const statusFilter = document.getElementById("adminAppStatusFilter");
    const tableTabs = document.getElementById("adminTableTabs");
    const tableContainer = document.getElementById("adminTableContainer");
    const refreshBtn = document.getElementById("adminRefreshBtn");
    const autoRefreshBtn = document.getElementById("adminAutoRefreshBtn");
    const exportCsvBtn = document.getElementById("exportAppsCsvBtn");
    const sqlForm = document.getElementById("adminSqlForm");
    const sqlInput = document.getElementById("adminSqlInput");
    const sqlMeta = document.getElementById("adminSqlMeta");
    const sqlError = document.getElementById("adminSqlError");
    const sqlResult = document.getElementById("adminSqlResult");

    let adminData = null;
    let activeTable = "applications";
    let autoTimer = null;

    function statusClass(status = "") {
      const s = String(status).toLowerCase();
      if (s === "open" || s === "hired") return "status-open";
      if (s === "shortlisted" || s === "interview") return "status-shortlisted";
      if (s === "closed" || s === "rejected") return "status-closed";
      return "status-pending";
    }

    function renderApplicationsLog() {
      const apps = adminData?.tables?.applications || [];
      const q = (searchInput?.value || "").trim().toLowerCase();
      const st = statusFilter?.value || "";

      const filtered = apps.filter(a => {
        if (st && a.status !== st) return false;
        if (!q) return true;
        return [
          a.applicant_name,
          a.applicant_email,
          a.applicant_phone,
          a.job_title,
          a.company_name,
          a.cover_letter
        ].join(" ").toLowerCase().includes(q);
      });

      if (!filtered.length) {
        appsBody.innerHTML = `<tr><td colspan="6" class="text-center py-4" style="color: var(--muted);">No applications match your filter yet. Submit one on Apply or Find Jobs to see it appear live.</td></tr>`;
        return;
      }

      appsBody.innerHTML = filtered.map(a => `
        <tr>
          <td><strong>#${escapeHTML(String(a.application_id))}</strong></td>
          <td style="white-space: nowrap;">
            <div class="fw-bold">${escapeHTML(a.applied_at || a.application_date)}</div>
            <div class="small" style="color: var(--muted);">Date: ${escapeHTML(a.application_date)}</div>
          </td>
          <td>
            <div class="fw-bold">${escapeHTML(a.applicant_name || a.account_name)}</div>
            <div class="small" style="color: var(--muted);">${escapeHTML(a.applicant_email || "")}</div>
            ${a.applicant_phone ? `<div class="small" style="color: var(--muted);">${escapeHTML(a.applicant_phone)}</div>` : ""}
          </td>
          <td>
            <div class="fw-bold"><a href="job-details.html?id=${encodeURIComponent(String(a.job_id))}" style="color: var(--accent);">${escapeHTML(a.job_title)}</a></div>
            <div class="small" style="color: var(--muted);">${escapeHTML(a.company_name)} · ${escapeHTML(a.job_location || "")}</div>
            ${a.cover_letter ? `<div class="small mt-1" style="color: var(--muted); max-width: 320px;">“${escapeHTML(a.cover_letter.slice(0, 120))}${a.cover_letter.length > 120 ? "…" : ""}”</div>` : ""}
          </td>
          <td>
            ${a.resume
              ? `<a href="${escapeHTML(a.resume)}" target="_blank" class="pill pill-outline" style="padding: 6px 12px; font-size: 11px;">Open File ↗</a>`
              : `<span class="small" style="color: var(--muted);">No file</span>`}
          </td>
          <td><span class="status-badge ${statusClass(a.status)}">${escapeHTML(a.status)}</span></td>
        </tr>
      `).join("");
    }

    function renderGenericTable(rows, containerEl) {
      if (!rows || !rows.length) {
        containerEl.innerHTML = `<div class="empty-state"><h3>No rows in this table</h3><p>Records created in the portal will appear here.</p></div>`;
        return;
      }
      const cols = Object.keys(rows[0]);
      containerEl.innerHTML = `
        <table class="db-table">
          <thead>
            <tr>${cols.map(c => `<th>${escapeHTML(c)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${rows.map(row => `
              <tr>
                ${cols.map(c => {
                  const val = row[c];
                  const str = val === null || val === undefined ? "NULL" : String(val);
                  return `<td title="${escapeHTML(str)}">${escapeHTML(str.length > 110 ? str.slice(0, 110) + "…" : str)}</td>`;
                }).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    function renderTableBrowser() {
      const tables = adminData?.tables || {};
      const keys = ["applications", "users", "jobs", "companies", "saved_jobs"];
      if (!tables[activeTable]) activeTable = keys[0];

      tableTabs.innerHTML = keys.map(k => {
        const count = (tables[k] || []).length;
        return `<button type="button" class="dash-tab-btn ${activeTable === k ? "active" : ""}" data-admin-table="${k}">${escapeHTML(k)} (${count})</button>`;
      }).join("");

      renderGenericTable(tables[activeTable] || [], tableContainer);
    }

    async function loadAdminOverview() {
      try {
        adminData = await apiJson("api/admin.php?action=overview");
        errorBox.classList.add("d-none");

        engineBadge.textContent = `LIVE DATABASE · ${adminData.engine || "SQL"}`;
        if (adminData.database) {
          dbLocation.textContent = `Connected database: ${adminData.database} · Live view of users, jobs, companies, saved jobs, and applications.`;
        }

        const c = adminData.counts || {};
        statsGrid.innerHTML = `
          <div class="stat-card"><span>Applications</span><strong>${c.applications ?? 0}</strong></div>
          <div class="stat-card"><span>Registered Users</span><strong>${c.users ?? 0}</strong></div>
          <div class="stat-card"><span>Jobs Posted</span><strong>${c.jobs ?? 0}</strong></div>
          <div class="stat-card"><span>Companies</span><strong>${c.companies ?? 0}</strong></div>
          <div class="stat-card"><span>Saved Jobs</span><strong>${c.saved_jobs ?? 0}</strong></div>
        `;

        renderApplicationsLog();
        renderTableBrowser();
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove("d-none");
      }
    }

    async function runSqlQuery(sql) {
      sqlError.classList.add("d-none");
      sqlMeta.textContent = "Running query…";
      try {
        const payload = await apiJson("api/admin.php?action=query", {
          method: "POST",
          body: JSON.stringify({ sql })
        });
        sqlMeta.textContent = `Returned ${payload.row_count ?? (payload.rows || []).length} row(s).`;
        renderGenericTable(payload.rows || [], sqlResult);
      } catch (err) {
        sqlMeta.textContent = "";
        sqlResult.innerHTML = "";
        sqlError.textContent = err.message;
        sqlError.classList.remove("d-none");
      }
    }

    searchInput?.addEventListener("input", renderApplicationsLog);
    statusFilter?.addEventListener("change", renderApplicationsLog);
    refreshBtn?.addEventListener("click", loadAdminOverview);

    tableTabs?.addEventListener("click", e => {
      const btn = e.target.closest("[data-admin-table]");
      if (!btn) return;
      activeTable = btn.dataset.adminTable;
      renderTableBrowser();
    });

    autoRefreshBtn?.addEventListener("click", () => {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
        autoRefreshBtn.textContent = "Auto-refresh: Off";
        autoRefreshBtn.setAttribute("aria-pressed", "false");
        autoRefreshBtn.classList.remove("pill-accent");
        autoRefreshBtn.classList.add("pill-outline");
      } else {
        autoTimer = setInterval(loadAdminOverview, 5000);
        autoRefreshBtn.textContent = "Auto-refresh: On (5s)";
        autoRefreshBtn.setAttribute("aria-pressed", "true");
        autoRefreshBtn.classList.remove("pill-outline");
        autoRefreshBtn.classList.add("pill-accent");
      }
    });

    exportCsvBtn?.addEventListener("click", () => {
      const apps = adminData?.tables?.applications || [];
      const headers = ["application_id", "applied_at", "applicant_name", "applicant_email", "applicant_phone", "job_title", "company_name", "status", "resume", "cover_letter"];
      const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const csv = [headers.join(","), ...apps.map(row => headers.map(h => esc(row[h])).join(","))].join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "jobconnect_applications.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    document.querySelectorAll(".admin-preset-sql").forEach(btn => {
      btn.addEventListener("click", () => {
        sqlInput.value = btn.dataset.sql || "";
        runSqlQuery(sqlInput.value);
      });
    });

    sqlForm?.addEventListener("submit", e => {
      e.preventDefault();
      runSqlQuery(sqlInput.value);
    });

    loadAdminOverview().then(() => {
      if (sqlInput?.value) runSqlQuery(sqlInput.value);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initSharedHeader();
    fetchCurrentUser();
    initHomePage();
    initLoginPage();
    initRegisterPage();
    initPostJobPage();
    initApplyPage();
    initCompaniesPage();
    initDashboardPage();
    initAdminPage();
  });
})();
