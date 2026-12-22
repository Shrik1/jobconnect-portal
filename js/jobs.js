"use strict";

/*
 * JobConnect — Jobs & Job Details Module (Person 2)
 * Connects to api/jobs.php, api/saved_jobs.php, and window.JobConnectStore.
 */
(function () {
  const store = window.JobConnectStore || {};
  const fallbackSamples = store.sampleJobs || [];

  const $ = selector => document.querySelector(selector);
  let allJobs = [];
  let savedJobIds = [];
  let savedOnlyFilter = false;
  let currentPage = 1;
  const pageSize = 5;
  let usingDatabase = false;

  const escapeHTML = store.escapeHTML || (value =>
    String(value || "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]))
  );

  const getField = store.getField || ((job, ...names) => {
    for (const name of names) {
      if (job[name] !== undefined && job[name] !== null) return job[name];
    }
    return "";
  });

  function skillsOf(job) {
    const raw = getField(job, "skills");
    if (Array.isArray(raw)) return raw.map(String).map(s => s.trim()).filter(Boolean);
    return String(raw).split(/[,|]/).map(s => s.trim()).filter(Boolean);
  }

  function salaryNumber(job) {
    const value = Number(getField(job, "salary_min", "salaryMin"));
    if (Number.isFinite(value) && value > 0) return value;
    const salary = String(getField(job, "salary")).replace(/,/g, "");
    const lpa = salary.match(/(\d+(?:\.\d+)?)\s*L/i);
    return lpa ? Number(lpa[1]) * 100000 : 0;
  }

  function postedDate(job) {
    const date = new Date(getField(job, "posted_date", "postedDate") || "2000-01-01");
    return Number.isNaN(date.getTime()) ? new Date("2000-01-01") : date;
  }

  function prettyDate(job) {
    return postedDate(job).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function jobId(job) { return getField(job, "job_id", "id"); }
  function jobTitle(job) { return getField(job, "job_title", "title") || "Untitled role"; }
  function companyName(job) { return getField(job, "company_name", "company") || "Company"; }
  function jobType(job) { return getField(job, "job_type", "type") || "Not specified"; }
  function experience(job) { return getField(job, "experience") || "Not specified"; }
  function locationOf(job) { return getField(job, "location") || "Not specified"; }
  function salaryOf(job) { return getField(job, "salary") || "Salary not specified"; }

  function logoLetters(job) {
    return companyName(job).split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  }

  function fillFilterOptions() {
    const locationSelect = $("#filterLocation");
    const datalist = $("#availableSkills");
    if (locationSelect) {
      const old = locationSelect.value;
      const locations = [...new Set(allJobs.map(locationOf).filter(Boolean))].sort();
      locationSelect.innerHTML = '<option value="">All locations</option>' +
        locations.map(l => `<option value="${escapeHTML(l)}">${escapeHTML(l)}</option>`).join("");
      if (locations.includes(old)) locationSelect.value = old;
    }
    if (datalist) {
      const skills = [...new Set(allJobs.flatMap(skillsOf))].sort();
      datalist.innerHTML = skills.map(s => `<option value="${escapeHTML(s)}"></option>`).join("");
    }
  }

  function updateSavedToggleButton() {
    const btn = $("#savedOnlyToggle");
    if (!btn) return;
    btn.classList.toggle("saved", savedOnlyFilter);
    btn.setAttribute("aria-pressed", String(savedOnlyFilter));
    btn.textContent = savedOnlyFilter ? `♥ Saved (${savedJobIds.length})` : `♡ Saved only (${savedJobIds.length})`;
  }

  function renderCard(job, index) {
    const id = String(jobId(job));
    const saved = savedJobIds.includes(id);
    const skills = skillsOf(job).slice(0, 4);
    const detailsUrl = `job-details.html?id=${encodeURIComponent(id)}`;
    const applyUrl = `apply.html?job_id=${encodeURIComponent(id)}`;

    return `<article class="job-result">
      <div class="job-number">${String(index + 1).padStart(2, "0")}</div>
      <div class="company-logo" aria-hidden="true">${escapeHTML(logoLetters(job))}</div>
      <div class="job-main">
        <div class="job-company">${escapeHTML(companyName(job))}</div>
        <h3 class="job-title"><a href="${detailsUrl}">${escapeHTML(jobTitle(job))}</a></h3>
        <div class="job-meta">
          <span>${escapeHTML(locationOf(job))}</span><span class="meta-dot">•</span>
          <span>${escapeHTML(salaryOf(job))}</span><span class="meta-dot">•</span>
          <span>${escapeHTML(jobType(job))}</span><span class="meta-dot">•</span>
          <span>${escapeHTML(experience(job))}</span>
        </div>
        <p class="job-description">${escapeHTML(getField(job, "description") || "View the full job details to learn more about this opportunity.")}</p>
        <div class="job-tags">${skills.map(s => `<span class="skill-tag">${escapeHTML(s)}</span>`).join("")}</div>
      </div>
      <div class="job-actions">
        <div class="job-posted">${escapeHTML(prettyDate(job))}</div>
        <a class="view-job-btn" href="${detailsUrl}">View details <span>›</span></a>
        <a class="apply-job-btn" href="${applyUrl}">Apply now <span>↗</span></a>
        <button type="button" class="save-job ${saved ? "saved" : ""}" data-save-job="${escapeHTML(id)}" aria-pressed="${saved}" aria-label="${saved ? "Remove saved" : "Save"} ${escapeHTML(jobTitle(job))}">${saved ? "♥ Saved" : "♡ Save job"}</button>
      </div>
    </article>`;
  }

  function getFilteredJobs() {
    const keyword = ($("#keywordSearch")?.value || "").trim().toLowerCase();
    const searchLoc = ($("#locationSearch")?.value || "").trim().toLowerCase();
    const location = $("#filterLocation")?.value || "";
    const type = $("#filterJobType")?.value || "";
    const minSalary = Number($("#filterSalary")?.value || 0);
    const exp = $("#filterExperience")?.value || "";
    const skill = ($("#filterSkills")?.value || "").trim().toLowerCase();

    const result = allJobs.filter(job => {
      if (savedOnlyFilter && !savedJobIds.includes(String(jobId(job)))) return false;

      const searchable = [jobTitle(job), companyName(job), locationOf(job), getField(job, "description"), ...skillsOf(job)].join(" ").toLowerCase();
      const typeMatch = !type || jobType(job).toLowerCase() === type.toLowerCase() || (type === "Remote" && locationOf(job).toLowerCase().includes("remote"));
      const expText = experience(job).toLowerCase();
      let expMatch = !exp;
      if (exp === "fresher") expMatch = /fresh|0\s*[-–]?1|entry/.test(expText);
      else if (exp === "1") expMatch = /1\s*[-–]\s*2|1\s*year|0\s*[-–]\s*2/.test(expText);
      else if (exp === "3") expMatch = /3\s*[-–]\s*5|3\s*year|4\s*year|5\s*year/.test(expText);
      else if (exp === "6") expMatch = /6\+|6\s*year|7\s*year|8\s*year|senior/.test(expText);

      return (!keyword || searchable.includes(keyword)) &&
        (!searchLoc || locationOf(job).toLowerCase().includes(searchLoc)) &&
        (!location || locationOf(job) === location) && typeMatch &&
        (!minSalary || salaryNumber(job) >= minSalary) && expMatch &&
        (!skill || skillsOf(job).some(s => s.toLowerCase().includes(skill)));
    });

    const sort = $("#sortJobs")?.value || "newest";
    result.sort((a, b) => {
      if (sort === "oldest") return postedDate(a) - postedDate(b);
      if (sort === "salary-high") return salaryNumber(b) - salaryNumber(a);
      if (sort === "salary-low") return salaryNumber(a) - salaryNumber(b);
      if (sort === "title") return jobTitle(a).localeCompare(jobTitle(b));
      return postedDate(b) - postedDate(a);
    });

    return result;
  }

  function renderPagination(total) {
    const holder = $("#pagination");
    if (!holder) return;
    const pages = Math.ceil(total / pageSize);
    if (pages <= 1) { holder.innerHTML = ""; return; }

    let html = `<button class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? "disabled" : ""} aria-label="Previous page">‹</button>`;
    for (let p = 1; p <= pages; p++) {
      html += `<button class="page-btn ${p === currentPage ? "active" : ""}" data-page="${p}" aria-current="${p === currentPage ? "page" : "false"}">${p}</button>`;
    }
    html += `<button class="page-btn" data-page="${currentPage + 1}" ${currentPage === pages ? "disabled" : ""} aria-label="Next page">›</button>`;
    holder.innerHTML = html;
  }

  function renderJobs() {
    const container = $("#jobsContainer");
    if (!container) return;
    updateSavedToggleButton();

    const filtered = getFilteredJobs();
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(currentPage, pages);
    const start = (currentPage - 1) * pageSize;
    const visible = filtered.slice(start, start + pageSize);

    $("#resultsCount").textContent = `${filtered.length} ${filtered.length === 1 ? "opportunity" : "opportunities"} found`;
    $("#resultsSubtext").textContent = filtered.length
      ? `Showing ${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} roles.`
      : "Try changing your search or clearing some filters.";

    container.innerHTML = visible.length
      ? visible.map((job, i) => renderCard(job, start + i)).join("")
      : `<div class="empty-state"><h3>No matching jobs found</h3><p>Try changing your keywords or filters.</p><button type="button" class="btn btn-primary rounded-pill px-4" id="emptyClearFilters">Clear filters</button></div>`;

    renderPagination(filtered.length);
  }

  function clearFilters() {
    ["keywordSearch", "locationSearch", "filterLocation", "filterJobType", "filterSalary", "filterExperience", "filterSkills"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    savedOnlyFilter = false;
    if ($("#sortJobs")) $("#sortJobs").value = "newest";
    currentPage = 1;
    renderJobs();
  }

  function detailsSection(title, items) {
    const list = Array.isArray(items)
      ? items
      : String(items || "").split(/\n|\|/).map(s => s.trim()).filter(Boolean);
    return `<section class="detail-panel"><h2>${escapeHTML(title)}</h2>${list.length ? `<ul>${list.map(item => `<li>${escapeHTML(item)}</li>`).join("")}</ul>` : "<p>Details have not been provided for this listing.</p>"}</section>`;
  }

  async function loadJobDetails() {
    const root = $("#jobDetailsContent");
    if (!root) return;
    const id = new URLSearchParams(location.search).get("id");
    if (!id) {
      root.innerHTML = '<div class="empty-state"><h3>No job selected</h3><p>Choose a job from the listing to view its details.</p><a class="view-job-btn" href="jobs.html">Browse jobs</a></div>';
      return;
    }

    const job = store.findJobById ? await store.findJobById(id) : fallbackSamples.find(item => String(jobId(item)) === String(id));
    if (!job) {
      root.innerHTML = '<div class="empty-state"><h3>Job not found</h3><p>This listing may have been removed or is no longer available.</p><a class="view-job-btn" href="jobs.html">Browse jobs</a></div>';
      return;
    }

    document.title = `${jobTitle(job)} | JobConnect`;
    const saved = Boolean(job.is_saved) || savedJobIds.includes(String(jobId(job)));
    const applyButton = job.already_applied
      ? `<a class="apply-job-btn w-100" href="dashboard.html">Already Applied (${escapeHTML(job.application_status || "Pending")}) · Track ↗</a>`
      : `<a class="apply-job-btn w-100" href="apply.html?job_id=${encodeURIComponent(String(jobId(job)))}">Apply for this job ↗</a>`;

    root.innerHTML = `
      <div class="breadcrumb-line"><a href="index.html">Home</a> / <a href="jobs.html">Jobs</a> / ${escapeHTML(jobTitle(job))}</div>
      <header class="detail-header mb-4">
        <div class="d-flex flex-column flex-md-row align-items-md-center gap-3">
          <div class="company-logo" style="width:62px;height:62px;font-size:1.2rem">${escapeHTML(logoLetters(job))}</div>
          <div class="flex-grow-1">
            <span class="skill-tag">${escapeHTML(jobType(job))}</span>
            <h1>${escapeHTML(jobTitle(job))}</h1>
            <div style="color: var(--muted);">${escapeHTML(companyName(job))} · ${escapeHTML(locationOf(job))} · Posted ${escapeHTML(prettyDate(job))}</div>
          </div>
          <button type="button" class="save-job ${saved ? "saved" : ""}" data-save-job="${escapeHTML(String(jobId(job)))}" aria-pressed="${saved}">${saved ? "♥ Saved" : "♡ Save job"}</button>
        </div>
        <div class="job-tags mt-3">${skillsOf(job).map(s => `<span class="skill-tag">${escapeHTML(s)}</span>`).join("")}</div>
      </header>
      <div class="row g-4">
        <div class="col-lg-8">
          <section class="detail-panel"><h2>Job description</h2><p>${escapeHTML(getField(job, "description") || "No description has been provided.")}</p></section>
          ${detailsSection("Responsibilities", getField(job, "responsibilities"))}
          ${detailsSection("Requirements", getField(job, "requirements"))}
          ${job.company_description ? `<section class="detail-panel"><h2>About ${escapeHTML(companyName(job))}</h2><p>${escapeHTML(job.company_description)}</p></section>` : ""}
        </div>
        <aside class="col-lg-4">
          <div class="detail-sidebar">
            <div class="small" style="color: var(--muted);">Salary</div>
            <div class="detail-salary">${escapeHTML(salaryOf(job))}</div>
            <p class="small" style="color: var(--muted);">Applications are stored in the portal database and tracked in your Dashboard.</p>
            ${applyButton}
            <hr><h3>Job overview</h3>
            <div class="detail-info"><span>Company</span><span>${escapeHTML(companyName(job))}</span></div>
            <div class="detail-info"><span>Location</span><span>${escapeHTML(locationOf(job))}</span></div>
            <div class="detail-info"><span>Job type</span><span>${escapeHTML(jobType(job))}</span></div>
            <div class="detail-info"><span>Experience</span><span>${escapeHTML(experience(job))}</span></div>
            <div class="detail-info"><span>Status</span><span>${escapeHTML(job.status || "Open")}</span></div>
            <div class="detail-info"><span>Posted date</span><span>${escapeHTML(prettyDate(job))}</span></div>
          </div>
          <a href="jobs.html" class="view-job-btn w-100">← Back to jobs</a>
        </aside>
      </div>`;
  }

  async function loadJobs() {
    if (store.loadSavedJobIds) {
      savedJobIds = await store.loadSavedJobIds();
    }
    if (store.loadAllJobs) {
      const result = await store.loadAllJobs();
      allJobs = result.jobs;
      usingDatabase = result.usingDatabase;
    } else {
      allJobs = fallbackSamples;
      usingDatabase = false;
    }

    const notice = $("#jobsError");
    if (notice) {
      if (!usingDatabase) {
        notice.textContent = "Database API unavailable; showing fallback sample data. Start the PHP/SQL server to enable full database persistence.";
        notice.classList.remove("d-none");
      } else {
        notice.classList.add("d-none");
      }
    }

    fillFilterOptions();
    if ($("#jobsContainer")) renderJobs();
  }

  document.addEventListener("click", async event => {
    const save = event.target.closest("[data-save-job]");
    if (save && store.toggleSavedJob) {
      const id = String(save.dataset.saveJob);
      try {
        const res = await store.toggleSavedJob(id);
        savedJobIds = res.ids;
        if ($("#jobsContainer")) renderJobs();
        else await loadJobDetails();
      } catch (err) {
        console.warn("Save failed:", err);
      }
      return;
    }

    if (event.target.closest("#savedOnlyToggle")) {
      savedOnlyFilter = !savedOnlyFilter;
      currentPage = 1;
      renderJobs();
      return;
    }

    if (event.target.closest("#clearFilters") || event.target.closest("#emptyClearFilters")) {
      clearFilters();
      return;
    }

    const page = event.target.closest("[data-page]");
    if (page && !page.disabled) {
      currentPage = Number(page.dataset.page);
      renderJobs();
      const jobsContainer = $("#jobsContainer");
      if (jobsContainer) {
        window.scrollTo({
          top: jobsContainer.getBoundingClientRect().top + window.scrollY - 100,
          behavior: "smooth"
        });
      }
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");
    const initialLoc = params.get("location");
    if (initialQuery && $("#keywordSearch")) $("#keywordSearch").value = initialQuery;
    if (initialLoc && $("#locationSearch")) $("#locationSearch").value = initialLoc;

    if ($("#jobsContainer")) {
      $("#jobSearchForm")?.addEventListener("submit", e => {
        e.preventDefault();
        currentPage = 1;
        renderJobs();
      });
      ["keywordSearch", "locationSearch", "filterLocation", "filterJobType", "filterSalary", "filterExperience", "filterSkills", "sortJobs"].forEach(id => {
        document.getElementById(id)?.addEventListener(["keywordSearch", "locationSearch", "filterSkills"].includes(id) ? "input" : "change", () => {
          currentPage = 1;
          renderJobs();
        });
      });
      loadJobs();
    }

    if ($("#jobDetailsContent")) {
      loadJobs().then(loadJobDetails);
    }
  });
})();
