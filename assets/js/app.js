/* ==========================================================================
   Portfolio UI Engine | Shared Rendering, Filtering, BibTeX & Theme Controls
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.PORTFOLIO_DATA;

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    let toast = document.getElementById("site-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "site-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(label || "Copied to clipboard"),
        () => fallbackCopy(text, label)
      );
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(label || "Copied to clipboard");
    } catch (_) {
      showToast("Copy failed, please copy manually");
    }
    document.body.removeChild(ta);
  }

  /* ---------------- Theme & Navigation ---------------- */

  function initTheme() {
    const stored = localStorage.getItem("portfolio-theme");
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = stored || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
    updateThemeButton(theme);

    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("portfolio-theme", next);
        updateThemeButton(next);
      });
    }
  }

  function updateThemeButton(theme) {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    btn.innerHTML =
      theme === "dark"
        ? '<span aria-hidden="true">☀</span> Light'
        : '<span aria-hidden="true">☾</span> Dark';
  }

  function initMobileMenu() {
    const toggle = document.getElementById("menu-toggle");
    const nav = document.getElementById("nav-links");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  function initCopyButtons() {
    document.addEventListener("click", (e) => {
      const emailBtn = e.target.closest("[data-copy-email]");
      if (emailBtn) {
        copyText(DATA.profile.email, "Email copied: " + DATA.profile.email);
        return;
      }

      const cmdBtn = e.target.closest("[data-copy-cmd]");
      if (cmdBtn) {
        const cmd = cmdBtn.getAttribute("data-copy-cmd");
        copyText(cmd, "Copied: " + cmd);
        return;
      }

      const bibBtn = e.target.closest("[data-copy-bib]");
      if (bibBtn) {
        const id = bibBtn.getAttribute("data-copy-bib");
        const paper = DATA.papers.find((p) => p.id === id);
        if (paper) {
          copyText(buildBibtex(paper), "BibTeX copied for " + paper.year + " paper");
        }
      }
    });
  }

  /* ---------------- Authors & BibTeX ---------------- */

  function formatAuthors(authors) {
    if (!authors || !authors.length) return "";
    const highlight = (name) =>
      name.toLowerCase().includes("abdelmageed")
        ? `<strong>${escapeHtml(name)}</strong>`
        : escapeHtml(name);

    if (authors.length <= 8) {
      return authors.map(highlight).join(", ");
    }

    const ahmedIdx = authors.findIndex((a) => a.toLowerCase().includes("abdelmageed"));
    const picked = new Set([0, 1, 2, authors.length - 1]);
    if (ahmedIdx >= 0) picked.add(ahmedIdx);

    const sorted = Array.from(picked).sort((a, b) => a - b);
    const parts = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
        parts.push("…");
      }
      parts.push(highlight(authors[sorted[i]]));
    }
    return `${parts.join(", ")} <span class="badge">(${authors.length} authors)</span>`;
  }

  function buildBibtex(p) {
    const key = p.id.replace(/[^a-zA-Z0-9]/g, "");
    const entryType = p.kind === "preprint" ? "misc" : "article";
    const lines = [`@${entryType}{${key},`];
    lines.push(`  title   = {${p.title}},`);
    lines.push(`  author  = {${(p.authors || []).join(" and ")}},`);
    lines.push(`  journal = {${p.journal}},`);
    lines.push(`  year    = {${p.year}},`);
    if (p.volume) lines.push(`  volume  = {${p.volume}},`);
    if (p.issue) lines.push(`  number  = {${p.issue}},`);
    if (p.pages) lines.push(`  pages   = {${p.pages}},`);
    if (p.doi) lines.push(`  doi     = {${p.doi}},`);
    if (p.fullTextUrl) lines.push(`  url     = {${p.fullTextUrl}},`);
    lines.push("}");
    return lines.join("\n");
  }

  /* ---------------- Renderers ---------------- */

  function renderPaperCard(p) {
    const badges = [];
    if (p.openAccess && p.kind === "journal-article") {
      badges.push('<span class="badge badge-oa">Open Access Full Text</span>');
    } else if (p.kind === "preprint") {
      badges.push('<span class="badge badge-oa">Open-Access Preprint</span>');
    } else if (p.kind === "abstract") {
      badges.push('<span class="badge">Conference Abstract</span>');
    }

    if (p.roleBadge) {
      badges.push(`<span class="badge badge-pi">${escapeHtml(p.roleBadge)}</span>`);
    }
    if (p.methodTag) {
      badges.push(`<span class="badge">${escapeHtml(p.methodTag)}</span>`);
    }
    if (p.citations && p.citations > 0) {
      badges.push(`<span class="badge badge-code">${p.citations} citations</span>`);
    }

    const actions = [];
    if (p.pdfUrl) {
      actions.push(
        `<a class="btn btn-sm btn-oa" href="${escapeHtml(p.pdfUrl)}" target="_blank" rel="noopener">Full Text PDF ↗</a>`
      );
    }
    if (p.doi) {
      actions.push(
        `<a class="btn btn-sm btn-secondary" href="https://doi.org/${escapeHtml(p.doi)}" target="_blank" rel="noopener">DOI ↗</a>`
      );
    } else if (p.fullTextUrl) {
      actions.push(
        `<a class="btn btn-sm btn-secondary" href="${escapeHtml(p.fullTextUrl)}" target="_blank" rel="noopener">Record ↗</a>`
      );
    }

    if (p.companionRepo) {
      actions.push(
        `<a class="btn btn-sm btn-secondary" href="${escapeHtml(p.companionRepo)}" target="_blank" rel="noopener">R Code &amp; Data ↗</a>`
      );
    }
    if (p.supplementUrl) {
      actions.push(
        `<a class="btn btn-sm btn-secondary" href="${escapeHtml(p.supplementUrl)}" target="_blank" rel="noopener">Supplement ↗</a>`
      );
    }
    actions.push(
      `<button type="button" class="btn btn-sm btn-secondary" data-copy-bib="${escapeHtml(p.id)}">Copy BibTeX</button>`
    );

    const idParts = [];
    if (p.doi) idParts.push(`DOI: ${p.doi}`);
    if (p.pmid) idParts.push(`PMID: ${p.pmid}`);
    if (p.wosId) idParts.push(p.wosId);

    const venueParts = [`<strong>${escapeHtml(p.journal)}</strong>`, escapeHtml(p.year)];
    if (p.volume) {
      venueParts.push(
        p.issue ? `${escapeHtml(p.volume)}(${escapeHtml(p.issue)})` : escapeHtml(p.volume)
      );
    }
    if (p.pages) venueParts.push(`pp. ${escapeHtml(p.pages)}`);

    return `
      <article class="paper-card ${p.openAccess ? "paper-oa" : ""}">
        <div class="badge-row">${badges.join("")}</div>
        <h3 class="paper-title">${escapeHtml(p.title)}</h3>
        <div class="paper-meta">${venueParts.join(" · ")}</div>
        <div class="paper-authors">${formatAuthors(p.authors)}</div>
        <div class="paper-actions">
          ${actions.join("")}
          ${idParts.length ? `<span class="paper-id-note">${escapeHtml(idParts.join(" · "))}</span>` : ""}
        </div>
      </article>
    `;
  }

  function renderRepoCard(r) {
    const badges = (r.badges || []).map((b) => {
      const cls = b.includes("CRAN") || b.includes("Live") || b.includes("Downloads")
        ? "badge-oa"
        : b.includes("Zotero") || b.includes("Reproducible")
        ? "badge-pi"
        : "badge-code";
      return `<span class="badge ${cls}">${escapeHtml(b)}</span>`;
    });

    const installHtml = r.installCmd
      ? `<div class="repo-install">
           <code>${escapeHtml(r.installCmd)}</code>
           <button type="button" class="btn btn-sm btn-secondary" data-copy-cmd="${escapeHtml(r.installCmd)}">Copy</button>
         </div>`
      : "";

    const actions = [
      `<a class="btn btn-sm btn-primary" href="${escapeHtml(r.repoUrl)}" target="_blank" rel="noopener">GitHub Repo ↗</a>`
    ];
    if (r.liveUrl) {
      actions.push(
        `<a class="btn btn-sm btn-secondary" href="${escapeHtml(r.liveUrl)}" target="_blank" rel="noopener">${escapeHtml(
          r.liveLabel || "Live App"
        )} ↗</a>`
      );
    }
    if (r.cranUrl) {
      actions.push(
        `<a class="btn btn-sm btn-secondary" href="${escapeHtml(r.cranUrl)}" target="_blank" rel="noopener">CRAN ↗</a>`
      );
    }
    if (r.doi) {
      actions.push(
        `<a class="btn btn-sm btn-secondary" href="https://doi.org/${escapeHtml(r.doi)}" target="_blank" rel="noopener">DOI ↗</a>`
      );
    }

    return `
      <article class="repo-card">
        <div>
          <div class="badge-row">${badges.join("")}</div>
          <div class="repo-head">
            <h3 class="repo-title">${escapeHtml(r.name)}</h3>
            <span class="badge">${escapeHtml(r.language)}</span>
          </div>
          <div class="repo-subtitle">${escapeHtml(r.subtitle)}${r.role ? " · " + escapeHtml(r.role) : ""}</div>
          <p class="repo-desc">${escapeHtml(r.description)}</p>
        </div>
        <div>
          ${installHtml}
          <div class="repo-actions">${actions.join("")}</div>
        </div>
      </article>
    `;
  }

  function renderTimelineCard(item) {
    return `
      <article class="timeline-card">
        <div class="timeline-top">
          <h3 class="timeline-role">${escapeHtml(item.role || item.degree || item.title)}</h3>
          <span class="timeline-period">${escapeHtml(item.period || item.kind)}</span>
        </div>
        <div class="timeline-org">${escapeHtml(item.org || item.institution || item.venue)}${
      item.location ? " · " + escapeHtml(item.location) : ""
    }</div>
        ${item.description || item.detail ? `<p class="timeline-desc">${escapeHtml(item.description || item.detail)}</p>` : ""}
      </article>
    `;
  }

  /* ---------------- Page Initializers ---------------- */

  function initHomePage() {
    const metricsEl = document.getElementById("home-metrics");
    if (metricsEl) {
      metricsEl.innerHTML = DATA.metrics
        .map(
          (m) => `
          <div class="metric-card">
            <div class="metric-value">${escapeHtml(m.value)}</div>
            <div class="metric-label">${escapeHtml(m.label)}</div>
            <div class="metric-sub">${escapeHtml(m.sub)}</div>
          </div>`
        )
        .join("");
    }

    const featuredPapersEl = document.getElementById("home-featured-papers");
    if (featuredPapersEl) {
      const oaPapers = DATA.papers.filter((p) => p.featured);
      featuredPapersEl.innerHTML = oaPapers.map(renderPaperCard).join("");
    }

    const featuredReposEl = document.getElementById("home-featured-repos");
    if (featuredReposEl) {
      const flagship = DATA.repos.filter((r) => r.featured);
      featuredReposEl.innerHTML = flagship.map(renderRepoCard).join("");
    }

    const expEl = document.getElementById("home-experience");
    if (expEl) {
      expEl.innerHTML = DATA.experience.slice(0, 4).map(renderTimelineCard).join("");
    }

    const awardsEl = document.getElementById("home-awards");
    if (awardsEl) {
      awardsEl.innerHTML = DATA.awards.slice(0, 4).map(renderTimelineCard).join("");
    }
  }

  function initPapersPage() {
    const listEl = document.getElementById("papers-list");
    const abstractsEl = document.getElementById("abstracts-list");
    const countEl = document.getElementById("papers-count");
    const searchEl = document.getElementById("paper-search");
    if (!listEl) return;

    let activeFilter = "all";
    let query = "";

    const fullWorks = DATA.papers.filter((p) => p.kind !== "abstract");
    const abstracts = DATA.papers.filter((p) => p.kind === "abstract");

    function update() {
      const q = query.trim().toLowerCase();
      const filtered = fullWorks.filter((p) => {
        const matchesFilter =
          activeFilter === "all" ||
          (activeFilter === "oa" && p.openAccess) ||
          (activeFilter === "preprint" && p.kind === "preprint") ||
          p.category === activeFilter;

        if (!matchesFilter) return false;
        if (!q) return true;
        const hay = [p.title, p.journal, p.doi, ...(p.authors || [])]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${fullWorks.length} full-length articles & preprints`;
      }
      listEl.innerHTML = filtered.length
        ? filtered.map(renderPaperCard).join("")
        : '<div class="timeline-card">No papers match your current filter.</div>';
    }

    document.querySelectorAll("[data-paper-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll("[data-paper-filter]")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeFilter = btn.getAttribute("data-paper-filter");
        update();
      });
    });

    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        query = e.target.value;
        update();
      });
    }

    if (abstractsEl) {
      abstractsEl.innerHTML = abstracts.map(renderPaperCard).join("");
    }

    update();
  }

  function initSoftwarePage() {
    const flagshipEl = document.getElementById("software-flagship");
    const ecosystemEl = document.getElementById("software-ecosystem");
    const countEl = document.getElementById("repos-count");
    if (!flagshipEl) return;

    let activeCat = "all";

    function update() {
      const flagship = DATA.repos.filter(
        (r) => r.tier === "flagship" && (activeCat === "all" || r.category === activeCat)
      );
      const ecosystem = DATA.repos.filter(
        (r) => r.tier === "ecosystem" && (activeCat === "all" || r.category === activeCat)
      );

      flagshipEl.innerHTML = flagship.length
        ? flagship.map(renderRepoCard).join("")
        : '<div class="timeline-card">No flagship tools in this filter.</div>';

      if (ecosystemEl) {
        ecosystemEl.innerHTML = ecosystem.length
          ? ecosystem.map(renderRepoCard).join("")
          : '<div class="timeline-card">No ecosystem utilities in this filter.</div>';
      }

      if (countEl) {
        countEl.textContent = `Showing ${flagship.length + ecosystem.length} curated repositories (of 37+ public repos on GitHub)`;
      }
    }

    document.querySelectorAll("[data-repo-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll("[data-repo-filter]")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeCat = btn.getAttribute("data-repo-filter");
        update();
      });
    });

    update();
  }

  function initExperiencePage() {
    const researchExpEl = document.getElementById("exp-research");
    const ventureExpEl = document.getElementById("exp-ventures");
    const eduEl = document.getElementById("exp-education");
    const awardsEl = document.getElementById("exp-awards");
    const volunteerEl = document.getElementById("exp-volunteering");
    const certsEl = document.getElementById("exp-certs");
    const skillsResearchEl = document.getElementById("skills-research");
    const skillsEngEl = document.getElementById("skills-engineering");

    if (researchExpEl) {
      researchExpEl.innerHTML = DATA.experience
        .filter((e) => e.track === "research")
        .map(renderTimelineCard)
        .join("");
    }
    if (ventureExpEl) {
      ventureExpEl.innerHTML = DATA.experience
        .filter((e) => e.track === "venture")
        .map(renderTimelineCard)
        .join("");
    }
    if (eduEl) {
      eduEl.innerHTML = DATA.education.map(renderTimelineCard).join("");
    }
    if (awardsEl) {
      awardsEl.innerHTML = DATA.awards.map(renderTimelineCard).join("");
    }
    if (volunteerEl && DATA.volunteering) {
      volunteerEl.innerHTML = DATA.volunteering.map(renderTimelineCard).join("");
    }
    if (certsEl) {
      certsEl.innerHTML = DATA.certifications
        .map((c) => `<span class="chip">${escapeHtml(c)}</span>`)
        .join("");
    }
    if (skillsResearchEl) {
      skillsResearchEl.innerHTML = DATA.skills.research
        .map((s) => `<span class="chip">${escapeHtml(s)}</span>`)
        .join("");
    }
    if (skillsEngEl) {
      skillsEngEl.innerHTML = DATA.skills.engineering
        .concat(DATA.skills.languages)
        .map((s) => `<span class="chip">${escapeHtml(s)}</span>`)
        .join("");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initMobileMenu();
    initCopyButtons();

    const page = document.body.getAttribute("data-page");
    if (page === "home") initHomePage();
    if (page === "papers") initPapersPage();
    if (page === "software") initSoftwarePage();
    if (page === "experience") initExperiencePage();
  });
})();
