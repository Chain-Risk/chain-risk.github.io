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

  /* Mobile nav & search drawer toggles (mutually exclusive so phones never clutter) */
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const navLinks = document.querySelector(".nav-links");
  const searchToggleBtn = document.querySelector("[data-search-toggle]");
  const mobileSearchBar = document.getElementById("mobile-search-bar");
  const mobileSearchInput = document.getElementById("mobile-site-search");
  const mobileResultsBox = document.getElementById("mobile-search-results");

  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
      if (open && mobileSearchBar) {
        mobileSearchBar.classList.remove("open");
        searchToggleBtn?.setAttribute("aria-expanded", "false");
      }
    });
  }

  if (searchToggleBtn && mobileSearchBar) {
    searchToggleBtn.addEventListener("click", () => {
      const open = mobileSearchBar.classList.toggle("open");
      searchToggleBtn.setAttribute("aria-expanded", String(open));
      if (open) {
        navLinks?.classList.remove("open");
        menuBtn?.setAttribute("aria-expanded", "false");
        setTimeout(() => mobileSearchInput?.focus(), 40);
      }
    });
  }

  /* Copy buttons */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy");
      const target = targetId
        ? document.getElementById(targetId)
        : btn.closest(".code-block, .code-panel")?.querySelector("code");
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.innerText.trim());
        const prev = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => { btn.textContent = prev; }, 1300);
      } catch {
        btn.textContent = "Failed";
      }
    });
  });

  /* Blog tag filtering */
  const filterChips = document.querySelectorAll("[data-filter]");
  if (filterChips.length > 0) {
    const rows = document.querySelectorAll("[data-tags]");
    filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const tag = chip.getAttribute("data-filter");
        filterChips.forEach((c) => c.classList.toggle("active", c === chip));
        rows.forEach((row) => {
          const tags = (row.getAttribute("data-tags") || "").split(/\s+/);
          row.style.display = tag === "all" || tags.includes(tag) ? "" : "none";
        });
      });
    });
  }

  /* Live client-side search (shared by desktop & mobile drawers) */
  let indexData = null;
  let loadPromise = null;
  const escapeHTML = (str) =>
    str.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const loadIndex = async () => {
    if (indexData) return indexData;
    if (!loadPromise) {
      loadPromise = fetch(resolveURL("assets/search-index.json"))
        .then((r) => {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then((data) => {
          indexData = Array.isArray(data) ? data : [];
          return indexData;
        })
        .catch(() => {
          loadPromise = null;
          return [];
        });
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

  const bindSearch = (input, box) => {
    if (!input || !box) return;
    let activeIdx = -1;
    const render = (query, items) => {
      const q = query.trim().toLowerCase();
      activeIdx = -1;
      if (!q) {
        box.classList.remove("open");
        box.innerHTML = "";
        return;
      }
      const terms = q.split(/\s+/).filter(Boolean);
      const ranked = items
        .map((item) => ({ item, score: scoreItem(item, terms) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 7);

      if (!ranked.length) {
        box.innerHTML = `<div class="search-empty">No results for “${escapeHTML(query.trim())}”.</div>`;
      } else {
        box.innerHTML = ranked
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
      }
      box.classList.add("open");
    };

    input.addEventListener("focus", () => loadIndex().then((items) => { if (input.value.trim()) render(input.value, items); }));
    input.addEventListener("input", () => loadIndex().then((items) => render(input.value, items)));
    input.addEventListener("keydown", (e) => {
      const nodes = box.querySelectorAll(".search-result-item");
      if (e.key === "Escape") {
        box.classList.remove("open");
        mobileSearchBar?.classList.remove("open");
        input.blur();
        return;
      }
      if (!nodes.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % nodes.length;
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + nodes.length) % nodes.length;
      } else if (e.key === "Enter" && activeIdx >= 0) {
        e.preventDefault();
        nodes[activeIdx].click();
        return;
      } else {
        return;
      }
      nodes.forEach((n, i) => n.classList.toggle("focused", i === activeIdx));
    });
  };

  const deskInput = document.getElementById("site-search");
  const deskBox = document.getElementById("search-results");
  bindSearch(deskInput, deskBox);
  bindSearch(mobileSearchInput, mobileResultsBox);

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap")) {
      deskBox?.classList.remove("open");
    }
  });

  document.addEventListener("keydown", (e) => {
    const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
      e.preventDefault();
      if (window.matchMedia("(max-width: 820px)").matches && mobileSearchBar && mobileSearchInput) {
        mobileSearchBar.classList.add("open");
        mobileSearchInput.focus();
      } else if (deskInput) {
        deskInput.focus();
        deskInput.select();
      }
    }
  });

  /* Interactive Hero Blast-Radius Simulation */
  const graphSVG = document.getElementById("blast-graph");
  if (graphSVG) {
    const edges = {
      lodash: ["auth-sdk", "cart-svc"],
      "auth-sdk": ["checkout-api", "billing-worker"],
      "cart-svc": ["checkout-api", "shop-web"],
      "checkout-api": ["shop-web"],
      "billing-worker": ["ledger-job"],
      openssl: ["auth-sdk", "billing-worker"],
      logger: ["cart-svc", "ledger-job"],
    };

    const getImpacts = (target) => {
      const visited = new Set([target]);
      const depth = { [target]: 0 };
      const parent = {};
      const queue = [target];
      const hitEdges = new Set();
      let maxDepth = 0;
      let deepest = target;

      for (let h = 0; h < queue.length; h++) {
        const u = queue[h];
        for (const v of edges[u] || []) {
          hitEdges.add(`${u}->${v}`);
          if (!visited.has(v)) {
            visited.add(v);
            depth[v] = depth[u] + 1;
            parent[v] = u;
            if (depth[v] > maxDepth) {
              maxDepth = depth[v];
              deepest = v;
            }
            queue.push(v);
          }
        }
      }
      visited.delete(target);
      const path = [];
      for (let cur = deepest; cur; cur = parent[cur]) path.unshift(cur);
      return { impacted: visited, hitEdges, maxDepth, path };
    };

    const pkgButtons = document.querySelectorAll("[data-pkg]");
    const nodeEls = graphSVG.querySelectorAll("[data-node]");
    const edgeEls = graphSVG.querySelectorAll("[data-edge]");
    const outCount = document.getElementById("sim-count");
    const outDepth = document.getElementById("sim-depth");
    const outPath = document.getElementById("sim-path");

    const selectTarget = (target) => {
      const { impacted, hitEdges, maxDepth, path } = getImpacts(target);
      pkgButtons.forEach((b) => b.classList.toggle("active", b.dataset.pkg === target));
      nodeEls.forEach((n) => {
        const id = n.dataset.node;
        n.classList.toggle("is-target", id === target);
        n.classList.toggle("is-impacted", impacted.has(id));
      });
      edgeEls.forEach((el) => el.classList.toggle("is-hit", hitEdges.has(el.dataset.edge)));
      if (outCount) outCount.textContent = `${impacted.size} downstream`;
      if (outDepth) outDepth.textContent = `depth ${maxDepth}`;
      if (outPath) outPath.textContent = path.length > 1 ? `Path: ${path.join(" -> ")}` : `Path: ${target} (no downstream dependents)`;
    };

    pkgButtons.forEach((b) => b.addEventListener("click", () => selectTarget(b.dataset.pkg)));
    nodeEls.forEach((n) => {
      n.addEventListener("click", () => {
        if (edges[n.dataset.node]) selectTarget(n.dataset.node);
      });
    });
    selectTarget("lodash");
  }

  /* Interactive 3-way workbench ("One SBOM, three ways") */
  const wbTarget = document.getElementById("wb-target");
  const wbProfile = document.getElementById("wb-profile");
  const wbProvider = document.getElementById("wb-provider");
  const wbIntel = document.getElementById("wb-intel");
  if (wbTarget && wbProfile && wbProvider && wbIntel) {
    const outCLI = document.getElementById("wb-cli-out");
    const outPolicy = document.getElementById("wb-policy-out");
    const outLens = document.getElementById("wb-lens-out");

    const updateWorkbench = () => {
      const target = wbTarget.value;
      const profile = wbProfile.value;
      const provider = wbProvider.value;
      const intelOn = wbIntel.getAttribute("aria-pressed") === "true";

      const intelFlags = intelOn ? " \\\n  --epss epss.csv \\\n  --kev kev.json" : "";
      const isRemote = provider !== "ollama";
      const modelFlag = provider === "ollama" ? " \\\n  --model chainrisk-lens-ft:v1" : "";
      const remoteFlag = isRemote ? " \\\n  --allow-remote" : "";

      if (outCLI) {
        outCLI.textContent =
          `chainrisk blast sbom.cdx.json \\\n  --target ${target} \\\n  --policy .chainrisk.json \\\n  --score${intelFlags} \\\n  --format markdown`;
      }
      if (outPolicy) {
        outPolicy.textContent = JSON.stringify(
          {
            extends: profile,
            failOnCopyleft: profile === "strict",
            ignore: [{ key: "pkg:npm/legacy-helper", reason: "Removal in Q1", expires: "2027-03-01" }],
          },
          null,
          2
        );
      }
      if (outLens) {
        outLens.textContent =
          `chainrisk-lens investigate sbom.cdx.json \\\n  --target ${target} \\\n  --provider ${provider}${modelFlag}${remoteFlag} \\\n  --allow-dangling \\\n  --format markdown \\\n  --question "What breaks and what should we upgrade?"`;
      }
    };

    wbIntel.addEventListener("click", () => {
      const next = wbIntel.getAttribute("aria-pressed") !== "true";
      wbIntel.setAttribute("aria-pressed", String(next));
      wbIntel.textContent = next ? "EPSS + KEV: Included" : "EPSS + KEV: Off";
      updateWorkbench();
    });
    [wbTarget, wbProfile, wbProvider].forEach((el) => el.addEventListener("change", updateWorkbench));
    updateWorkbench();
  }
})();
