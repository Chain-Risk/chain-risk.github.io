(function () {
  "use strict";

  const ROUNDS = [
    {
      id: "inspect",
      tool: "chainrisk CLI · Round 1",
      title: "Inspect the SBOM around hackme.enc",
      prompt: "Before running risk scores, confirm the SBOM format, node count, PURL coverage, and whether any dangling references exist in hackme.cdx.json.",
      hint: "Look for the read-only subcommand that prints format, packages, cycles, and dangling refs for a single SBOM file.",
      evidence: "CycloneDX 1.6 · 7 packages · 1 dangling ref (optional-telemetry)",
      graphState: "Topology parsed",
      highlightNodes: [],
      highlightEdges: [],
      options: [
        {
          key: "A",
          cmd: "chainrisk inspect hackme.cdx.json",
          correct: true,
          status: "EXIT 0 · OK",
          output: `FORMAT      CycloneDX 1.6 (JSON)
PACKAGES    7 components (6 PURLs, 1 root artifact: hackme.enc)
EDGES       6 dependency links · 0 cycles (SCCs)
DANGLING    1 unresolved ref: optional-telemetry
NEW PKG     pkg:npm/codec-fast@1.0.4 (added in HEAD)`,
          feedback: "Good start. You confirmed hackme.cdx.json is valid CycloneDX 1.6 JSON, discovered 1 dangling ref (remember that for ChainRisk-Lens!), and flagged codec-fast@1.0.4."
        },
        {
          key: "B",
          cmd: "chainrisk fleet hackme.cdx.json",
          correct: false,
          status: "TIP · WRONG SCOPE",
          output: `FLEET SUMMARY (1 SBOM scanned)
Top shared dependencies across services: none (>= 2 services required)
Tip: use 'chainrisk inspect' for a single SBOM's structure and dangling refs.`,
          feedback: "fleet is designed to rank shared dependencies across multiple microservice SBOMs. Pick the single-file inspection command instead."
        },
        {
          key: "C",
          cmd: "chainrisk policy explain .chainrisk.json",
          correct: false,
          status: "INFO · CONFIG ONLY",
          output: `POLICY PROFILE  strict
Expiring waivers: 0 active, 0 expired
Note: policy explain audits rules — it does not inspect hackme.cdx.json.`,
          feedback: "policy explain only audits your .chainrisk.json rules and waivers. You need to inspect hackme.cdx.json itself."
        },
        {
          key: "D",
          cmd: "chainrisk completion bash",
          correct: false,
          status: "INFO · SHELL HELPER",
          output: `# bash completion V2 for chainrisk
_chainrisk_completions() { ... }`,
          feedback: "That generates shell autocomplete scripts rather than analyzing an SBOM."
        }
      ]
    },
    {
      id: "blast",
      tool: "chainrisk CLI · Round 2",
      title: "Trace whether the compromised package hits hackme.enc",
      prompt: "Offline advisory intel flags codec-fast@1.0.4 (demo advisory ADV-DEMO-01). Run a deterministic blast-radius check enriched with local EPSS and CISA KEV snapshots and print the shortest propagation paths.",
      hint: "Use 'blast' targeting pkg:npm/codec-fast@1.0.4 with --epss, --kev, --score, and --show-paths.",
      evidence: "Blast path confirmed: codec-fast@1.0.4 → crypto-wrap → vault-cli → hackme.enc",
      graphState: "Critical path lit",
      targetNode: "codec-fast",
      highlightNodes: ["crypto-wrap", "vault-cli", "hackme.enc"],
      highlightEdges: ["codec-fast->crypto-wrap", "crypto-wrap->vault-cli", "vault-cli->hackme.enc"],
      options: [
        {
          key: "A",
          cmd: "chainrisk metrics hackme.cdx.json",
          correct: false,
          status: "EXIT 0 · SUMMARY",
          output: `GRADE       C (72/100)
ECOSYSTEMS  npm (6), artifact (1)
Note: metrics gives overall health, not shortest paths from codec-fast.`,
          feedback: "metrics gives a helpful health overview, but it does not trace reachability from the compromised package to hackme.enc."
        },
        {
          key: "B",
          cmd: "chainrisk blast hackme.cdx.json --target pkg:npm/codec-fast@1.0.4 --epss epss.csv --kev kev.json --score --show-paths",
          correct: true,
          status: "EXIT 0 · CRITICAL",
          output: `TARGET      pkg:npm/codec-fast@1.0.4 (ADV-DEMO-01 · offline EPSS/KEV boost: 1.4x cap)
DOWNSTREAM  3 impacted components · max depth 3
RISK SCORE  88.4 / 100  CRITICAL
PATHS:
  codec-fast@1.0.4 -> crypto-wrap -> vault-cli -> hackme.enc`,
          feedback: "Confirmed! Offline EPSS/KEV enrichment kept zero net/http calls and proved codec-fast@1.0.4 reaches hackme.enc in 3 hops."
        },
        {
          key: "C",
          cmd: "chainrisk blast hackme.cdx.json --target pkg:npm/fmt-lite@2.1.0 --show-paths",
          correct: false,
          status: "EXIT 0 · CLUE",
          output: `TARGET      pkg:npm/fmt-lite@2.1.0
DOWNSTREAM  2 impacted (env-sync -> vault-cli)
ADVISORIES  0 matched in offline snapshot
Note: fmt-lite is not the compromised dependency.`,
          feedback: "Useful sanity check — fmt-lite has no matched advisory. Now trace the compromised package codec-fast@1.0.4 with offline intel."
        },
        {
          key: "D",
          cmd: "chainrisk inspect hackme.cdx.xml",
          correct: false,
          status: "EXIT 1 · REJECTED",
          output: `error: XML SBOM format is not supported (exit 1)
Provide SPDX 2.3/3.0 or CycloneDX 1.4-1.7 JSON.`,
          feedback: "Chain-Risk rejects XML SBOMs deterministically with exit code 1. Keep using JSON and run blast on codec-fast@1.0.4."
        }
      ]
    },
    {
      id: "diff",
      tool: "chainrisk CLI · Round 3",
      title: "Prove what changed in this pull request",
      prompt: "You need a PR-ready delta comparing base.cdx.json against hackme.cdx.json to show which downstream artifacts became newly impacted.",
      hint: "Pick the command that compares two SBOMs (<base> <head>) and emits Markdown for a PR comment.",
      evidence: "PR diff: newlyImpacted = [crypto-wrap, vault-cli, hackme.enc]",
      graphState: "PR delta verified",
      targetNode: "codec-fast",
      highlightNodes: ["crypto-wrap", "vault-cli", "hackme.enc"],
      highlightEdges: ["codec-fast->crypto-wrap", "crypto-wrap->vault-cli", "vault-cli->hackme.enc"],
      options: [
        {
          key: "A",
          cmd: "chainrisk diff base.cdx.json hackme.cdx.json --format markdown",
          correct: true,
          status: "EXIT 0 · DELTA",
          output: `### chainrisk PR diff
- **Added package:** \`pkg:npm/codec-fast@1.0.4\`
- **Newly impacted (3):** \`crypto-wrap\`, \`vault-cli\`, \`hackme.enc\`
- **No longer impacted:** 0
Canonical versionless matching: no patch-bump noise.`,
          feedback: "Exact match. Now you have deterministic proof for the PR reviewer that hackme.enc entered the blast radius in this change."
        },
        {
          key: "B",
          cmd: "chainrisk chokepoints hackme.cdx.json",
          correct: false,
          status: "EXIT 0 · SINGLE SNAPSHOT",
          output: `TOP CHOKEPOINTS (SCC-condensed DAG)
  1. crypto-wrap   (2 downstream)
  2. codec-fast    (3 downstream)
Note: chokepoints inspects one snapshot, not base vs head deltas.`,
          feedback: "chokepoints ranks wide fan-out nodes inside one snapshot, but does not compare base.cdx.json against hackme.cdx.json."
        },
        {
          key: "C",
          cmd: "chainrisk metrics hackme.cdx.json --fail-on-copyleft",
          correct: false,
          status: "EXIT 0 · LICENSE PASS",
          output: `LICENSE BREAKDOWN: MIT (5), Apache-2.0 (1), proprietary (1)
Copyleft gate: PASS (0 copyleft packages detected)
Note: this checks license policy, not PR dependency deltas.`,
          feedback: "--fail-on-copyleft is great for license governance, but all packages here are permissive. Use diff to compare base vs head."
        },
        {
          key: "D",
          cmd: "chainrisk policy check base.cdx.json",
          correct: false,
          status: "EXIT 2 · USAGE",
          output: `error: expected .chainrisk.json policy schema, got CycloneDX SBOM (exit 2)`,
          feedback: "policy check validates a policy configuration file, not an SBOM comparison."
        }
      ]
    },
    {
      id: "lens-analyze",
      tool: "ChainRisk-Lens · Round 4",
      title: "Gate CI deterministically with ChainRisk-Lens",
      prompt: "Remember Round 1 found a dangling ref (optional-telemetry). Run ChainRisk-Lens offline in CI so it accepts the dangling ref, emits v1 JSON, and fails the gate when 3 or more downstream nodes are impacted.",
      hint: "You need 'analyze', --allow-dangling, --fail-on-impact=3, and --format json.",
      evidence: "Lens analyze exit 3: policy gate blocked merge (impact=3 >= threshold 3)",
      graphState: "CI gate triggered",
      targetNode: "codec-fast",
      highlightNodes: ["crypto-wrap", "vault-cli", "hackme.enc"],
      highlightEdges: ["codec-fast->crypto-wrap", "crypto-wrap->vault-cli", "vault-cli->hackme.enc"],
      options: [
        {
          key: "A",
          cmd: "chainrisk-lens analyze hackme.cdx.json --target codec-fast",
          correct: false,
          status: "EXIT 1 · DANGLING REF",
          output: `error: unresolved dependency ref "optional-telemetry" (exit 1)
Re-run with --allow-dangling if your SBOM contains optional unresolved refs.`,
          feedback: "Good instinct using analyze, but strict mode stops on the dangling ref you spotted in Round 1. Add --allow-dangling and the impact gate."
        },
        {
          key: "B",
          cmd: "chainrisk-lens auth status",
          correct: false,
          status: "EXIT 0 · AUTH",
          output: `local/ollama   no login required (ready)
claude         not logged in
openai         not logged in`,
          feedback: "auth status only reports local BYOC credential state — it does not analyze hackme.cdx.json."
        },
        {
          key: "C",
          cmd: "chainrisk-lens analyze hackme.cdx.json --target codec-fast --allow-dangling --fail-on-impact=3 --format json",
          correct: true,
          status: "EXIT 3 · BLOCKED",
          output: `{
  "schemaVersion": "v1",
  "target": "codec-fast",
  "impactCount": 3,
  "impactedRefs": ["crypto-wrap", "vault-cli", "hackme.enc"],
  "policyFailed": true,
  "reason": "impactCount 3 >= fail-on-impact 3"
}`,
          feedback: "Clean CI gate! ChainRisk-Lens tolerated the dangling ref, kept the deterministic schemaVersion v1 contract, and blocked the merge with exit code 3."
        },
        {
          key: "D",
          cmd: "chainrisk-lens investigate hackme.cdx.json --provider claude --question \"what broke?\"",
          correct: false,
          status: "EXIT 2 · EGRESS GUARD",
          output: `error: remote provider "claude" requires explicit --allow-remote and credentials (exit 2)
Refusing to send SBOM data off-machine without consent.`,
          feedback: "ChainRisk-Lens never sends SBOMs to a cloud AI without explicit --allow-remote and user-owned auth. First run deterministic analyze."
        }
      ]
    },
    {
      id: "lens-investigate",
      tool: "ChainRisk-Lens · Round 5",
      title: "Ask ChainRisk-Lens what is going on & what to fix first",
      prompt: "Now turn the graph evidence into a concise developer briefing using a local fine-tuned Ollama model (free, offline, zero login). Select the correct command so ChainRisk-Lens explains what happened and what needs immediate attention.",
      hint: "Use 'investigate' with --allow-dangling, --provider ollama, --model chainrisk-lens-ft:v1, --format markdown, and a clear --question.",
      evidence: "Lens briefing verified: 0 invented IDs · 3 remediation priorities issued",
      graphState: "Case resolved",
      targetNode: "codec-fast",
      highlightNodes: ["crypto-wrap", "vault-cli", "hackme.enc"],
      highlightEdges: ["codec-fast->crypto-wrap", "crypto-wrap->vault-cli", "vault-cli->hackme.enc"],
      options: [
        {
          key: "A",
          cmd: "chainrisk-lens investigate hackme.cdx.json --target codec-fast --provider openai --question \"fix it\"",
          correct: false,
          status: "EXIT 2 · EGRESS GUARD",
          output: `error: remote provider "openai" requires --allow-remote and stored/env API credentials (exit 2).`,
          feedback: "Cloud providers require explicit --allow-remote and BYOC login. Pick the offline local Ollama fine-tuned model instead."
        },
        {
          key: "B",
          cmd: "chainrisk-lens investigate hackme.cdx.json --target codec-fast --allow-dangling --provider ollama --model chainrisk-lens-ft:v1 --format markdown --question \"What is going on and what needs immediate attention?\"",
          correct: true,
          status: "EXIT 0 · VERIFIED",
          output: `## ChainRisk-Lens Verdict (ollama / chainrisk-lens-ft:v1)
Evidence check: PASS (0 unverified advisory IDs, 4/4 refs confirmed)
Path: codec-fast@1.0.4 -> crypto-wrap -> vault-cli -> hackme.enc
Action: block merge, replace codec-fast, rotate affected secrets, gate CI.`,
          feedback: "Case solved! Scroll below to review the full evidence-verified ChainRisk-Lens Incident Briefing."
        },
        {
          key: "C",
          cmd: "chainrisk-lens auth login --provider ollama",
          correct: false,
          status: "INFO · NO LOGIN",
          output: `Provider "ollama" is local and free — no login or API key is required.
Run 'chainrisk-lens investigate' directly with --provider ollama.`,
          feedback: "You never need to log in for local Ollama or your fine-tuned model. Only cloud providers use BYOC auth."
        },
        {
          key: "D",
          cmd: "chainrisk-lens analyze hackme.cdx.json --target fmt-lite --allow-dangling",
          correct: false,
          status: "EXIT 0 · WRONG TARGET",
          output: `target: fmt-lite -> 2 downstream nodes (no matched advisories)
Note: this does not generate an AI briefing for compromised codec-fast.`,
          feedback: "fmt-lite is benign. Run investigate against codec-fast with the local fine-tuned Ollama model."
        }
      ]
    }
  ];

  const els = {
    hudStep: document.getElementById("hud-step"),
    hudScore: document.getElementById("hud-score"),
    hudStreak: document.getElementById("hud-streak"),
    progressFill: document.getElementById("game-progress-fill"),
    progressBar: document.querySelector(".game-progress"),
    stage: document.getElementById("game-stage"),
    stageTool: document.getElementById("stage-tool"),
    stageTag: document.getElementById("stage-tag"),
    stageTitle: document.getElementById("stage-title"),
    stagePrompt: document.getElementById("stage-prompt"),
    mcqList: document.getElementById("mcq-list"),
    termPanel: document.getElementById("terminal-panel"),
    termLabel: document.getElementById("terminal-cmd-label"),
    termStatus: document.getElementById("terminal-status"),
    termOut: document.getElementById("terminal-out"),
    feedback: document.getElementById("stage-feedback"),
    hintBtn: document.getElementById("hint-btn"),
    nextBtn: document.getElementById("next-btn"),
    resetBtn: document.getElementById("game-reset"),
    replayBtn: document.getElementById("replay-btn"),
    verdict: document.getElementById("verdict-card"),
    verdictScore: document.getElementById("verdict-score"),
    verdictRank: document.getElementById("verdict-rank"),
    graphState: document.getElementById("graph-state"),
    evidenceCount: document.getElementById("evidence-count"),
    evidenceList: document.getElementById("evidence-list")
  };

  if (!els.stage || !els.mcqList) return;

  let current = 0;
  let score = 0;
  let firstTryWins = 0;
  let attemptsThisRound = 0;
  let solvedThisRound = false;
  let hintUsed = false;
  let clues = [];

  const updateGraph = (round) => {
    els.graphState.textContent = round ? round.graphState : "Awaiting inspect";
    document.querySelectorAll("[data-case-node]").forEach((node) => {
      const id = node.getAttribute("data-case-node");
      node.classList.remove("is-target", "is-impacted");
      if (!round) return;
      if (id === round.targetNode) node.classList.add("is-target");
      else if (round.highlightNodes.includes(id)) node.classList.add("is-impacted");
    });
    document.querySelectorAll("[data-case-edge]").forEach((edge) => {
      const id = edge.getAttribute("data-case-edge");
      edge.classList.toggle("is-hit", Boolean(round && round.highlightEdges.includes(id)));
    });
  };

  const updateHUD = () => {
    const doneCount = clues.length;
    els.hudStep.textContent = `${Math.min(current + 1, ROUNDS.length)} / ${ROUNDS.length}`;
    els.hudScore.textContent = String(score);
    els.hudStreak.textContent = `${firstTryWins} / ${ROUNDS.length}`;
    els.progressFill.style.width = `${(doneCount / ROUNDS.length) * 100}%`;
    els.progressBar.setAttribute("aria-valuenow", String(doneCount));
    els.evidenceCount.textContent = `${doneCount} / ${ROUNDS.length} clues`;

    if (clues.length === 0) {
      els.evidenceList.innerHTML = '<li class="evidence-empty">Run the right command in each round to collect verified evidence.</li>';
    } else {
      els.evidenceList.innerHTML = clues
        .map((c) => `<li><span class="glyph glyph-done" aria-hidden="true"></span><span>${c}</span></li>`)
        .join("");
    }
  };

  const selectOption = (opt, btn) => {
    if (solvedThisRound) return;
    attemptsThisRound += 1;

    els.termPanel.hidden = false;
    els.termLabel.textContent = `$ ${opt.cmd}`;
    els.termOut.textContent = opt.output;
    els.termStatus.textContent = opt.status;
    els.termStatus.classList.toggle("is-ok", opt.correct);
    els.termStatus.classList.toggle("is-warn", !opt.correct);

    els.feedback.hidden = false;
    els.feedback.textContent = opt.feedback;
    els.feedback.className = "stage-feedback " + (opt.correct ? "is-ok" : "is-warn");

    els.mcqList.querySelectorAll(".mcq-btn").forEach((b) => b.classList.remove("is-selected"));
    btn.classList.add("is-selected");

    if (opt.correct) {
      solvedThisRound = true;
      btn.classList.add("is-correct");
      els.mcqList.querySelectorAll(".mcq-btn").forEach((b) => { b.disabled = true; });
      if (attemptsThisRound === 1 && !hintUsed) {
        score += 100;
        firstTryWins += 1;
      } else {
        score += 60;
      }
      const round = ROUNDS[current];
      clues.push(round.evidence);
      updateGraph(round);
      updateHUD();
      els.hintBtn.hidden = true;
      els.nextBtn.hidden = false;
      els.nextBtn.textContent = current === ROUNDS.length - 1 ? "View Lens verdict →" : "Next round →";
    } else {
      btn.classList.add("is-wrong");
      btn.disabled = true;
    }
  };

  const renderRound = () => {
    const round = ROUNDS[current];
    attemptsThisRound = 0;
    solvedThisRound = false;
    hintUsed = false;

    els.stage.hidden = false;
    els.verdict.hidden = true;
    els.stageTool.textContent = round.tool;
    els.stageTag.textContent = `Round ${current + 1} of ${ROUNDS.length}`;
    els.stageTitle.textContent = round.title;
    els.stagePrompt.textContent = round.prompt;
    els.termPanel.hidden = true;
    els.feedback.hidden = true;
    els.hintBtn.hidden = false;
    els.hintBtn.disabled = false;
    els.nextBtn.hidden = true;

    els.mcqList.innerHTML = "";
    round.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mcq-btn";
      btn.setAttribute("data-key", opt.key);
      btn.innerHTML = `<span class="mcq-key">${opt.key}</span><code class="mcq-cmd"></code>`;
      btn.querySelector(".mcq-cmd").textContent = opt.cmd;
      btn.addEventListener("click", () => selectOption(opt, btn));
      els.mcqList.appendChild(btn);
    });

    updateHUD();
  };

  const showVerdict = () => {
    els.stage.hidden = true;
    els.verdict.hidden = false;
    els.verdictScore.textContent = `${score} / ${ROUNDS.length * 100}`;
    let rank = "Rank: Graph Detective";
    if (score === ROUNDS.length * 100) rank = "Rank: Lead Supply-Chain Responder (perfect run)";
    else if (score >= 380) rank = "Rank: Supply-Chain Responder";
    else rank = "Rank: Incident Investigator";
    els.verdictRank.textContent = rank;
    els.verdict.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const resetGame = () => {
    current = 0;
    score = 0;
    firstTryWins = 0;
    clues = [];
    updateGraph(null);
    renderRound();
  };

  els.hintBtn.addEventListener("click", () => {
    hintUsed = true;
    els.feedback.hidden = false;
    els.feedback.className = "stage-feedback";
    els.feedback.textContent = `Hint: ${ROUNDS[current].hint}`;
    els.hintBtn.disabled = true;
  });

  els.nextBtn.addEventListener("click", () => {
    if (current < ROUNDS.length - 1) {
      current += 1;
      renderRound();
      els.stage.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      showVerdict();
    }
  });

  els.resetBtn.addEventListener("click", resetGame);
  els.replayBtn.addEventListener("click", () => {
    resetGame();
    els.stage.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.addEventListener("keydown", (e) => {
    const tag = e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || els.stage.hidden) return;
    const keyMap = { a: "A", b: "B", c: "C", d: "D", "1": "A", "2": "B", "3": "C", "4": "D" };
    const mapped = keyMap[e.key.toLowerCase()];
    if (!mapped) return;
    const btn = els.mcqList.querySelector(`.mcq-btn[data-key="${mapped}"]`);
    if (btn && !btn.disabled) btn.click();
  });

  resetGame();
})();
