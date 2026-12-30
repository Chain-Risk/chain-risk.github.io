(function () {
  "use strict";

  const base = document.body.dataset.base || ".";
  const resolveURL = (rel) => {
    if (!rel) return base + "/";
    if (/^https?:\/\//.test(rel)) return rel;
    return base === "." ? rel : base + "/" + rel;
  };

  /* Theme toggle */
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("chainrisk-theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    root.setAttribute("data-theme", savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    root.setAttribute("data-theme", "dark");
  }

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("chainrisk-theme", next);
    });
  });

  /* Mobile menu toggle */
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const navLinks = document.querySelector(".nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  /* Copy buttons for code blocks */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy");
      const target = targetId
        ? document.getElementById(targetId)
        : btn.closest(".code-block, .install-bar")?.querySelector("code");
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.innerText.trim());
        const prev = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => { btn.textContent = prev; }, 1400);
      } catch {
        btn.textContent = "Failed";
      }
    });
  });

  /* Blog tag filtering */
  const filterChips = document.querySelectorAll("[data-filter]");
  if (filterChips.length > 0) {
    const cards = document.querySelectorAll("[data-tags]");
    filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const tag = chip.getAttribute("data-filter");
        filterChips.forEach((c) => c.classList.toggle("active", c === chip));
        cards.forEach((card) => {
          const tags = (card.getAttribute("data-tags") || "").split(/\s+/);
          card.style.display = tag === "all" || tags.includes(tag) ? "" : "none";
        });
      });
    });
  }

  /* Live client-side search */
  const searchInput = document.getElementById("site-search");
  const resultsBox = document.getElementById("search-results");
  if (!searchInput || !resultsBox) return;

  let indexData = null;
  let loadPromise = null;
  let activeIndex = -1;

  const escapeHTML = (str) =>
    str.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const loadIndex = async () => {
    if (indexData) return indexData;
    if (!loadPromise) {
      loadPromise = fetch(resolveURL("assets/search-index.json"))
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => {
          indexData = Array.isArray(data) ? data : [];
          return indexData;
        })
        .catch(() => []);
    }
    return loadPromise;
  };

  const scoreItem = (item, terms) => {
    const title = item.title.toLowerCase();
    const keywords = (item.keywords || "").toLowerCase();
    const snippet = (item.snippet || "").toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (title.includes(term)) score += 10;
      else if (keywords.includes(term)) score += 6;
      else if (snippet.includes(term)) score += 3;
      else return 0;
    }
    return score;
  };

  const renderResults = (query, items) => {
    const q = query.trim().toLowerCase();
    activeIndex = -1;
    if (!q) {
      resultsBox.classList.remove("open");
      resultsBox.innerHTML = "";
      return;
    }
    const terms = q.split(/\s+/).filter(Boolean);
    const ranked = items
      .map((item) => ({ item, score: scoreItem(item, terms) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    if (ranked.length === 0) {
      resultsBox.innerHTML = `<div class="search-empty">No results for “${escapeHTML(query.trim())}”.</div>`;
      resultsBox.classList.add("open");
      return;
    }

    resultsBox.innerHTML = ranked
      .map(
        ({ item }) =>
          `<a class="search-result-item" href="${escapeHTML(resolveURL(item.url))}">
            <div class="search-result-meta">
              <span class="search-result-kind">${escapeHTML(item.kind)}</span>
              <span class="search-result-title">${escapeHTML(item.title)}</span>
            </div>
            <p class="search-result-snippet">${escapeHTML(item.snippet)}</p>
          </a>`
      )
      .join("");
    resultsBox.classList.add("open");
  };

  searchInput.addEventListener("focus", () => {
    loadIndex().then((items) => {
      if (searchInput.value.trim()) renderResults(searchInput.value, items);
    });
  });

  searchInput.addEventListener("input", () => {
    loadIndex().then((items) => renderResults(searchInput.value, items));
  });

  searchInput.addEventListener("keydown", (e) => {
    const nodes = resultsBox.querySelectorAll(".search-result-item");
    if (e.key === "Escape") {
      resultsBox.classList.remove("open");
      searchInput.blur();
      return;
    }
    if (!nodes.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % nodes.length;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + nodes.length) % nodes.length;
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      nodes[activeIndex].click();
      return;
    } else {
      return;
    }
    nodes.forEach((n, i) => n.classList.toggle("focused", i === activeIndex));
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap")) {
      resultsBox.classList.remove("open");
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName))) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  });
})();
