const $ = (id) => document.getElementById(id);

const PRESETS = {
  laravel: {
    job: `Laravel Developer Intern
Requirements:
- Solid knowledge of PHP and the Laravel framework.
- Experience with MySQL and building REST API endpoints.
- Comfortable with Git and GitHub workflows.
- Basic HTML, CSS and JavaScript for working with front-end views.
- Good communication and teamwork skills.`,
    resume: `Sample Candidate
sample.candidate@example.com | +92 300 1234567
github.com/samplecandidate | linkedin.com/in/samplecandidate

Education
BS Software Engineering, 2022 - 2026

Skills
PHP, Laravel, MySQL, HTML, CSS, JavaScript, Git, GitHub, Bootstrap, REST API

Experience
Laravel Developer Intern
- Built admin dashboards and CRUD modules with Laravel and MySQL.
- Developed REST API endpoints for a mobile app.
- Improved page load time by optimizing database queries.

Projects
- Student Management System: designed the database and implemented login, roles and reports.
- Portfolio Website: created a responsive site with HTML, CSS and JavaScript.`,
  },
  frontend: {
    job: `Frontend Developer
Requirements:
- Strong HTML, CSS and JavaScript skills.
- Experience building interfaces with React and Tailwind.
- Familiar with Figma and turning designs into pages.
- Uses Git for version control and works well in a team (teamwork).`,
    resume: `Sample Candidate
sample.candidate@example.com | +92 300 1234567
github.com/samplecandidate

Education
BS Information Technology, 2022 - 2026

Skills
HTML, CSS, JavaScript, Bootstrap, Git, GitHub

Experience
Web Development Intern
- Developed responsive landing pages with HTML, CSS and Bootstrap.
- Created interactive features with JavaScript.
- Delivered 5 client pages on time.

Projects
- Flip-book portfolio website built with vanilla JavaScript.
- Restaurant menu page with a mobile-first layout.`,
  },
  data: {
    job: `Data Analyst
Requirements:
- Proficiency in Python and SQL.
- Strong data analysis skills and an interest in machine learning.
- Clear communication of findings to non-technical teams.
- Experience with Git.`,
    resume: `Sample Candidate
sample.candidate@example.com | +92 300 1234567
linkedin.com/in/samplecandidate

Education
BS Computer Science, 2021 - 2025

Skills
Python, SQL, MySQL, data analysis, Git, Linux

Experience
Data Intern
- Analyzed sales data with Python and SQL.
- Built weekly reports that improved decision making.
- Optimized slow queries on a MySQL database.

Projects
- Sales dashboard using Python.
- Student results analysis project.`,
  },
};

const DEFAULT_FILE_TEXT = "Click to choose a file or drop it here";
const DEFAULT_FILE_HINT = "PDF, DOCX or TXT, up to 5 MB";

const el = {
  file: $("file"),
  dropzone: $("dropzone"),
  fileName: $("fileName"),
  fileHint: $("fileHint"),
  text: $("text"),
  job: $("job"),
  textCount: $("textCount"),
  jobCount: $("jobCount"),
  btn: $("analyzeBtn"),
  error: $("error"),
  empty: $("emptyState"),
  loading: $("loadingState"),
  results: $("resultsDashboard"),
  scanStep: $("scanStep"),
  scanBar: $("scanBar"),
  ring: $("scoreRing"),
  scoreValue: $("scoreValue"),
  scoreRating: $("scoreRating"),
  verdictTitle: $("verdictTitle"),
  verdictText: $("verdictText"),
  metricSections: $("metricSections"),
  metricSkills: $("metricSkills"),
  metricMatch: $("metricMatch"),
  skillsCount: $("skillsCount"),
  skillTags: $("skillTags"),
  sectionTags: $("sectionTags"),
  missingCount: $("missingCount"),
  missingTags: $("missingTags"),
  checklist: $("checklistItems"),
  presetMenu: $("presetMenu"),
  themeBtn: $("themeBtn"),
};

let lastReport = "";

/* ---------- Helpers ---------- */
function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

let toastTimer;
function toast(message) {
  $("toastText").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2600);
}

async function copyText(value, message) {
  try {
    await navigator.clipboard.writeText(value);
  } catch (err) {
    const box = document.createElement("textarea");
    box.value = value;
    document.body.appendChild(box);
    box.select();
    document.execCommand("copy");
    document.body.removeChild(box);
  }
  toast(message || "Copied to clipboard");
}

function countText(value) {
  const trimmed = value.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  return `${words} words · ${trimmed.length} characters`;
}

function updateCounts() {
  el.textCount.textContent = countText(el.text.value);
  el.jobCount.textContent = countText(el.job.value);
}

function setStage(name) {
  el.empty.classList.toggle("hidden", name !== "empty");
  el.loading.classList.toggle("hidden", name !== "loading");
  el.results.classList.toggle("hidden", name !== "results");
}

/* ---------- Theme ---------- */
function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  el.themeBtn.innerHTML =
    mode === "dark"
      ? '<i class="fa-solid fa-sun"></i>'
      : '<i class="fa-solid fa-moon"></i>';
}

let savedTheme = null;
try {
  savedTheme = localStorage.getItem("theme");
} catch (err) {}
applyTheme(savedTheme === "dark" ? "dark" : "light");

el.themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem("theme", next);
  } catch (err) {}
});

/* ---------- Sample dropdown ---------- */
$("presetBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  el.presetMenu.classList.toggle("hidden");
});

document.addEventListener("click", (e) => {
  if (!el.presetMenu.contains(e.target)) el.presetMenu.classList.add("hidden");
});

el.presetMenu.addEventListener("click", (e) => {
  const item = e.target.closest("[data-preset]");
  if (item) loadPreset(item.dataset.preset);
});

$("sampleBtn").addEventListener("click", () => loadPreset("laravel"));

function loadPreset(key) {
  const preset = PRESETS[key];
  if (!preset) return;
  resetFile();
  el.text.value = preset.resume;
  el.job.value = preset.job;
  updateCounts();
  el.presetMenu.classList.add("hidden");
  toast("Sample loaded. Press Analyze Resume.");
}

/* ---------- File upload ---------- */
function resetFile() {
  el.file.value = "";
  el.fileName.textContent = DEFAULT_FILE_TEXT;
  el.fileHint.textContent = DEFAULT_FILE_HINT;
  el.dropzone.classList.remove("has-file");
}

function showFile(file) {
  el.fileName.textContent = file.name;
  el.fileHint.textContent = `${(file.size / 1024).toFixed(1)} KB · ready to analyze`;
  el.dropzone.classList.add("has-file");
}

el.file.addEventListener("change", () => {
  if (el.file.files[0]) showFile(el.file.files[0]);
  else resetFile();
});

["dragenter", "dragover"].forEach((name) =>
  el.dropzone.addEventListener(name, (e) => {
    e.preventDefault();
    el.dropzone.classList.add("dragging");
  })
);

["dragleave", "drop"].forEach((name) =>
  el.dropzone.addEventListener(name, (e) => {
    e.preventDefault();
    el.dropzone.classList.remove("dragging");
  })
);

el.dropzone.addEventListener("drop", (e) => {
  const file = e.dataTransfer.files[0];
  if (!file) return;
  if (!/\.(pdf|docx|txt)$/i.test(file.name)) {
    toast("Please choose a PDF, DOCX or TXT file.");
    return;
  }
  el.file.files = e.dataTransfer.files;
  showFile(file);
});

/* ---------- Clear buttons ---------- */
$("clearResume").addEventListener("click", () => {
  resetFile();
  el.text.value = "";
  updateCounts();
  toast("Resume cleared");
});

$("clearJob").addEventListener("click", () => {
  el.job.value = "";
  updateCounts();
  toast("Job description cleared");
});

$("clearAllBtn").addEventListener("click", () => {
  resetFile();
  el.text.value = "";
  el.job.value = "";
  el.error.textContent = "";
  lastReport = "";
  updateCounts();
  setStage("empty");
  toast("All inputs and results cleared");
});

el.text.addEventListener("input", updateCounts);
el.job.addEventListener("input", updateCounts);

/* ---------- Analyze ---------- */
function runLoader() {
  const steps = [
    { pct: "25%", msg: "Reading your resume..." },
    { pct: "50%", msg: "Finding sections and contact info..." },
    { pct: "75%", msg: "Matching skills..." },
    { pct: "100%", msg: "Calculating your score..." },
  ];

  return new Promise((resolve) => {
    let i = 0;
    el.scanBar.style.width = "0%";
    const tick = () => {
      if (i >= steps.length) return resolve();
      el.scanStep.textContent = steps[i].msg;
      el.scanBar.style.width = steps[i].pct;
      i++;
      setTimeout(tick, 450);
    };
    tick();
  });
}

el.btn.addEventListener("click", async () => {
  el.error.textContent = "";

  const file = el.file.files[0];
  if (!file && !el.text.value.trim()) {
    el.error.textContent = "Please upload a resume file or paste your text.";
    return;
  }

  const formData = new FormData();
  if (file) formData.append("file", file);
  formData.append("text", el.text.value);
  formData.append("job_desc", el.job.value);

  el.btn.disabled = true;
  el.btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Analyzing...</span>';
  setStage("loading");
  const loader = runLoader();

  try {
    const [res] = await Promise.all([
      fetch("/analyze", { method: "POST", body: formData }),
      loader,
    ]);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Could not analyze this file. Try a smaller file or paste the text.");
    }
    setStage("results");
    showResult(data);
  } catch (err) {
    setStage("empty");
    el.error.textContent =
      err.message === "Failed to fetch" ? "Could not connect to the server." : err.message;
  } finally {
    el.btn.disabled = false;
    el.btn.innerHTML =
      '<i class="fa-solid fa-magnifying-glass-chart"></i><span>Analyze Resume</span>';
  }
});

/* ---------- Results ---------- */
function animateScore(target) {
  el.ring.style.setProperty("--pct", 0);
  el.scoreValue.textContent = "0";
  setTimeout(() => el.ring.style.setProperty("--pct", target), 60);

  let current = 0;
  const timer = setInterval(() => {
    current += Math.max(1, target / 60);
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }
    el.scoreValue.textContent = Math.round(current);
  }, 16);
}

function showResult(d) {
  animateScore(d.score);
  const ratingPill = document.querySelector(".pill");
  ratingPill.classList.remove("warning", "danger");

  if (d.score >= 80) {
    el.scoreRating.textContent = "Excellent";
    el.verdictTitle.textContent = "Strong resume";
    el.verdictText.textContent = "Your resume covers the key sections, contact details and skills recruiters look for.";
  } else if (d.score >= 60) {
    ratingPill.classList.add("warning");
    el.scoreRating.textContent = "Good";
    el.verdictTitle.textContent = "Good foundation";
    el.verdictText.textContent = "A few fixes below will make it noticeably stronger.";
  } else {
    ratingPill.classList.add("danger");
    el.scoreRating.textContent = "Needs work";
    el.verdictTitle.textContent = "Room to improve";
    el.verdictText.textContent = "Follow the fix list below to raise your score quickly.";
  }

  el.metricSections.textContent = `${d.sections.length}/4`;
  el.metricSkills.textContent = d.skills.length;
  el.metricMatch.textContent = d.match ? `${d.match.percent}%` : "-";

  el.skillsCount.textContent = d.skills.length;
  el.skillTags.innerHTML = d.skills.length
    ? d.skills.map((s) => `<span class="tag">${esc(capitalize(s))}</span>`).join("")
    : '<p class="muted">No known skills detected yet.</p>';

  el.sectionTags.innerHTML = d.sections.length
    ? d.sections.map((s) => `<span class="tag">${esc(capitalize(s))}</span>`).join("")
    : '<p class="muted">No standard sections detected.</p>';

  if (!d.match) {
    el.missingCount.textContent = "0";
    el.missingTags.innerHTML =
      '<p class="muted">Add a job description to see which skills you are missing.</p>';
  } else if (d.match.missing.length === 0) {
    el.missingCount.textContent = "0";
    el.missingTags.innerHTML =
      '<p class="muted">Great! You have every skill the job asks for.</p>';
  } else {
    el.missingCount.textContent = d.match.missing.length;
    el.missingTags.innerHTML = d.match.missing
      .map(
        (s) =>
          `<button type="button" class="tag missing" data-copy="${esc(s)}"><i class="fa-solid fa-plus"></i> ${esc(capitalize(s))}</button>`
      )
      .join("");
  }

  el.checklist.innerHTML = d.suggestions.length
    ? d.suggestions
        .map((s) => `<label class="check"><input type="checkbox"><span>${esc(s)}</span></label>`)
        .join("")
    : '<p class="muted">Nothing to fix. Great resume!</p>';

  lastReport =
    `AI Resume Analyzer report\n` +
    `Score: ${d.score}/100\n` +
    `Sections found: ${d.sections.join(", ") || "none"}\n` +
    `Skills found: ${d.skills.join(", ") || "none"}\n` +
    (d.match ? `Job match: ${d.match.percent}%\nMissing skills: ${d.match.missing.join(", ") || "none"}\n` : "") +
    (d.suggestions.length ? `To improve:\n- ${d.suggestions.join("\n- ")}` : "");

  if (d.score >= 80 && window.confetti) {
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#2563eb", "#7c3aed", "#60a5fa", "#a78bfa"],
    });
  }
}

el.missingTags.addEventListener("click", (e) => {
  const tag = e.target.closest("[data-copy]");
  if (tag) copyText(tag.dataset.copy, `Copied "${tag.dataset.copy}"`);
});

$("copyBtn").addEventListener("click", () => copyText(lastReport, "Summary copied"));

$("checklistBtn").addEventListener("click", () => {
  $("checklistCard").scrollIntoView({ behavior: "smooth", block: "center" });
});

updateCounts();