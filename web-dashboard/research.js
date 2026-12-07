(function () {
  var REPO_BASE = "https://github.com/lequangtoanthang/vn-propfin-llm-benchmark";
  var corpus = window.VN_PROPFIN_CORPUS || { cases: [], banks: [], skills: [], stats: {} };
  var allCases = corpus.cases || [];
  var allBanks = corpus.banks || [];
  var allSkills = corpus.skills || [];

  function fmtVnd(n) {
    return Math.round(Number(n) || 0).toLocaleString("en-US") + " VND";
  }

  function pct(rate) {
    return (Number(rate) * 100).toFixed(2).replace(/\.00$/, ".0") + "%";
  }

  // Update dynamic stats
  var elNavCount = document.getElementById("nav-case-count");
  var elStatCases = document.getElementById("stat-cases");
  var elStatBanks = document.getElementById("stat-banks");
  var elStatSkills = document.getElementById("stat-skills");
  var elExpCount = document.getElementById("explorer-total-count");
  if (elNavCount && allCases.length) elNavCount.textContent = String(allCases.length);
  if (elStatCases && allCases.length) elStatCases.textContent = String(allCases.length);
  if (elStatBanks && allBanks.length) elStatBanks.textContent = String(allBanks.length);
  if (elStatSkills && allSkills.length) elStatSkills.textContent = String(allSkills.length);
  if (elExpCount && allCases.length) elExpCount.textContent = String(allCases.length);

  // 1. Populate Bank Registry Table & Sandbox Bank Selector
  var bankTbody = document.getElementById("bank-tbody");
  var sbBankSelect = document.getElementById("sb-bank");
  if (bankTbody && allBanks.length) {
    bankTbody.innerHTML = "";
    allBanks.forEach(function (b, idx) {
      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td><code>" + b.id + "</code></td>" +
        "<td><strong>" + b.bank_name + "</strong></td>" +
        "<td class='mono-num'>" + pct(b.max_ltv_rate) + "</td>" +
        "<td class='mono-num'>" + pct(b.promo_fixed_rate_annual) + " (" + b.promo_months + "M)</td>" +
        "<td class='mono-num'>" + pct(b.floating_rate_estimate_annual) + "</td>" +
        "<td class='mono-num'>" + b.max_grace_principal_months + "M</td>" +
        "<td class='mono-num'>" + pct(b.early_repayment_fee_year1_rate) + "</td>" +
        "<td><a href='https://github.com/" + b.contributor_github + "' target='_blank' rel='noopener noreferrer'>@" + b.contributor_github + "</a></td>";
      bankTbody.appendChild(tr);

      if (sbBankSelect) {
        var opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent =
          b.id.toUpperCase() + " · LTV " + pct(b.max_ltv_rate) + " · Float " + pct(b.floating_rate_estimate_annual);
        sbBankSelect.appendChild(opt);
      }
    });
  }

  // 2. Populate Agent Skills Cards
  var skillsGrid = document.getElementById("skills-grid");
  if (skillsGrid && allSkills.length) {
    skillsGrid.innerHTML = "";
    allSkills.forEach(function (s) {
      var card = document.createElement("div");
      card.className = "skill-card";
      card.innerHTML =
        "<div class='arch-head'>" +
        "<span class='file-tag'>skills/" + s.name + "/SKILL.md</span>" +
        "<a class='source-link' href='" + REPO_BASE + "/blob/main/skills/" + s.name + "/SKILL.md' target='_blank' rel='noopener noreferrer'>SKILL.md ↗</a>" +
        "</div>" +
        "<strong>" + s.name + "</strong>" +
        "<p>" + s.description + "</p>";
      skillsGrid.appendChild(card);
    });
  }

  // 3. Live Deterministic Cashflow & Tax Sandbox
  function runSandbox() {
    var basePrice = Number(document.getElementById("sb-price")?.value) || 10000000000;
    var propType = document.getElementById("sb-type")?.value || "highrise";
    var upfrontPct = (Number(document.getElementById("sb-upfront")?.value) || 0) / 100;
    var actRate = (Number(document.getElementById("sb-act-rate")?.value) || 0) / 100;
    var earlyDays = Number(document.getElementById("sb-days")?.value) || 0;
    var graceMonths = Number(document.getElementById("sb-grace")?.value) || 24;
    var landRatio = (Number(document.getElementById("sb-land-ratio")?.value) || 25) / 100;
    var bankIdx = Number(sbBankSelect?.value) || 0;
    var bank = allBanks[bankIdx] || {
      max_ltv_rate: 0.7,
      max_term_months: 240,
      floating_rate_estimate_annual: 0.105
    };

    var afterUpfront = Math.round(basePrice * (1 - upfrontPct));
    var actBonus = Math.round((basePrice * 0.7 * actRate * earlyDays) / 365);
    var earlyNet = Math.max(0, afterUpfront - actBonus);

    // NPV check vs HTLS (6.5% annual opportunity cost)
    var rMonth = 0.065 / 12;
    var earlyNpv = earlyNet * 0.95 + (earlyNet * 0.05) / Math.pow(1 + rMonth, 18);
    var htlsEquity = basePrice * (1 - bank.max_ltv_rate);
    var htlsLoan = basePrice * bank.max_ltv_rate;
    var htlsNpv = htlsEquity + htlsLoan / Math.pow(1 + rMonth, Math.max(1, graceMonths));

    var termMonths = Math.min(240, bank.max_term_months || 240);
    var remMonths = Math.max(1, termMonths - graceMonths);
    var mPrincipal = Math.round(htlsLoan / remMonths);
    var mInterest = Math.round(htlsLoan * (bank.floating_rate_estimate_annual / 12));
    var mTotal = mPrincipal + mInterest;
    var mShock = mPrincipal + Math.round(htlsLoan * ((bank.floating_rate_estimate_annual + 0.02) / 12));

    var vat = Math.round(earlyNet * Math.max(0, 1 - landRatio) * 0.1);
    var kpbtRate = propType === "lowrise" ? 0.005 : 0.02;
    var kpbt = Math.round(earlyNet * kpbtRate);
    var rawStamp = Math.round((earlyNet + vat) * 0.005);
    var stamp = Math.min(500000000, rawStamp);

    var elEarlyNet = document.getElementById("out-early-net");
    var elEarlySave = document.getElementById("out-early-save");
    var elM25 = document.getElementById("out-m25");
    var elStress = document.getElementById("out-stress");
    var elVat = document.getElementById("out-vat");
    var elKpbt = document.getElementById("out-kpbt");
    var elStamp = document.getElementById("out-stamp");
    var elStampNote = document.getElementById("out-stamp-note");
    var elOpt = document.getElementById("sb-optimal-pill");

    if (elEarlyNet) elEarlyNet.textContent = fmtVnd(earlyNet);
    if (elEarlySave) elEarlySave.textContent = "ACT/365 cashflow discount: " + fmtVnd(actBonus);
    if (elM25) elM25.textContent = fmtVnd(mTotal) + "/mo";
    if (elStress) elStress.textContent = "+2% Rate Shock (Mo " + (graceMonths + 1) + "): " + fmtVnd(mShock) + "/mo";
    if (elVat) elVat.textContent = fmtVnd(vat);
    if (elKpbt) elKpbt.textContent = "KPBT (" + (kpbtRate * 100) + "%): " + fmtVnd(kpbt);
    if (elStamp) elStamp.textContent = fmtVnd(stamp);
    if (elStampNote) {
      elStampNote.textContent =
        rawStamp > 500000000
          ? "Capped at 500,000,000 VND (Decree 10/2022)"
          : "0.5% statutory title registration fee";
    }
    if (elOpt) {
      elOpt.textContent =
        earlyNpv <= htlsNpv ? "NPV Optimal: Early Payment" : "NPV Optimal: 0% HTLS Leverage";
    }
  }

  ["sb-price", "sb-type", "sb-upfront", "sb-act-rate", "sb-days", "sb-bank", "sb-grace", "sb-land-ratio"].forEach(
    function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", runSandbox);
        el.addEventListener("change", runSandbox);
      }
    }
  );
  runSandbox();

  // 4. Dynamic Ground-Truth Corpus Explorer
  var tabsWrap = document.getElementById("dataset-tabs");
  var currentFilter = "ALL";
  var filteredCases = allCases.slice();

  function selectCase(item) {
    if (!item) return;
    var elId = document.getElementById("cv-id");
    var elCat = document.getElementById("cv-cat");
    var elSrc = document.getElementById("cv-src");
    var elAuthor = document.getElementById("cv-author");
    var elCtx = document.getElementById("cv-ctx");
    var elQuery = document.getElementById("cv-query");
    var elJson = document.getElementById("cv-json");
    var elGh = document.getElementById("cv-gh-link");

    if (elId) elId.textContent = item.test_id;
    if (elCat) elCat.textContent = item.category;
    if (elSrc) elSrc.textContent = item.source_document_id;
    if (elAuthor) elAuthor.textContent = "@" + (item.contributor_github || "lequangtoanthang");
    if (elCtx) elCtx.textContent = item.context_snippet;
    if (elQuery) elQuery.textContent = item.query;
    if (elJson) elJson.textContent = JSON.stringify(item.expected_ground_truth, null, 2);
    if (elGh) elGh.href = REPO_BASE + "/blob/main/data/cases/" + item.test_id + ".json";
  }

  function renderCaseTabs() {
    if (!tabsWrap) return;
    filteredCases = allCases.filter(function (c) {
      if (currentFilter === "FIN") return c.test_id.indexOf("VN-FIN-") === 0;
      if (currentFilter === "LAW") return c.test_id.indexOf("VN-LAW-") === 0;
      return true;
    });
    tabsWrap.innerHTML = "";
    filteredCases.forEach(function (c, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn" + (idx === 0 ? " active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", idx === 0 ? "true" : "false");
      btn.textContent = c.test_id;
      btn.addEventListener("click", function () {
        var allBtns = tabsWrap.querySelectorAll(".tab-btn");
        for (var i = 0; i < allBtns.length; i++) {
          allBtns[i].classList.toggle("active", i === idx);
          allBtns[i].setAttribute("aria-selected", i === idx ? "true" : "false");
        }
        selectCase(c);
      });
      tabsWrap.appendChild(btn);
    });
    if (filteredCases[0]) selectCase(filteredCases[0]);
  }

  var filterBtns = document.querySelectorAll(".filter-pill");
  for (var f = 0; f < filterBtns.length; f++) {
    filterBtns[f].addEventListener("click", function () {
      currentFilter = this.getAttribute("data-filter") || "ALL";
      for (var k = 0; k < filterBtns.length; k++) {
        filterBtns[k].classList.toggle("active", filterBtns[k] === this);
      }
      renderCaseTabs();
    });
  }
  renderCaseTabs();

  // 5. Zero-Code 1-Click GitHub PR Studio
  var activeContribType = "bank";
  var contribTabs = document.querySelectorAll(".contrib-tab");

  function buildPrPayload() {
    var today = new Date().toISOString().slice(0, 10);
    var pathStr = "";
    var contentStr = "";
    var errors = [];

    if (activeContribType === "bank") {
      var bid = (document.getElementById("b-id")?.value || "").trim().toLowerCase();
      var bgh = (document.getElementById("b-gh")?.value || "").trim().replace(/^@/, "") || "your-github-id";
      var bname = (document.getElementById("b-name")?.value || "").trim();
      var bcountry = (document.getElementById("b-country")?.value || "").trim().toUpperCase();
      var bcurrency = (document.getElementById("b-currency")?.value || "").trim().toUpperCase();
      var bltv = (Number(document.getElementById("b-ltv")?.value) || 70) / 100;
      var bterm = Math.round(Number(document.getElementById("b-term")?.value) || 240);
      var bpromoR = Number(((Number(document.getElementById("b-promo-rate")?.value) || 0) / 100).toFixed(4));
      var bpromoM = Math.round(Number(document.getElementById("b-promo-months")?.value) || 0);
      var bfloatR = Number(((Number(document.getElementById("b-float-rate")?.value) || 10) / 100).toFixed(4));
      var bgrace = Math.round(Number(document.getElementById("b-grace")?.value) || 0);
      var bfee = Number(((Number(document.getElementById("b-fee")?.value) || 0) / 100).toFixed(4));
      var burl = (document.getElementById("b-url")?.value || "").trim();

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(bid)) errors.push("Bank Slug ID must be lowercase kebab-case (e.g. mbbank-vn).");
      if (!/^[A-Z]{2}$/.test(bcountry)) errors.push("Country ISO must be 2 uppercase letters (e.g. VN, SG).");
      if (!/^https?:\/\/.+/.test(burl)) errors.push("Public Rate URL must start with https://");

      pathStr = "registry/banks/" + (bid || "new-bank-vn") + ".json";
      var bankObj = {
        id: bid,
        bank_name: bname,
        country_code: bcountry,
        currency: bcurrency,
        max_ltv_rate: bltv,
        max_term_months: bterm,
        promo_fixed_rate_annual: bpromoR,
        promo_months: bpromoM,
        floating_rate_estimate_annual: bfloatR,
        max_grace_principal_months: bgrace,
        early_repayment_fee_year1_rate: bfee,
        updated_at: today,
        source_url: burl,
        contributor_github: bgh
      };
      contentStr = JSON.stringify(bankObj, null, 2) + "\n";
    } else if (activeContribType === "case") {
      var cid = (document.getElementById("c-id")?.value || "").trim().toUpperCase();
      var cgh = (document.getElementById("c-gh")?.value || "").trim().replace(/^@/, "") || "your-github-id";
      var ccat = document.getElementById("c-cat")?.value || "statutory_citation_grounding";
      var csrc = (document.getElementById("c-src")?.value || "").trim();
      var cctx = (document.getElementById("c-ctx")?.value || "").trim();
      var cquery = (document.getElementById("c-query")?.value || "").trim();
      var ccite = (document.getElementById("c-cite")?.value || "").trim();
      var cforbid = (document.getElementById("c-forbid")?.value || "").trim();

      if (!/^VN-(FIN|LAW)-[0-9]{4}-[0-9]{3}$/.test(cid)) {
        errors.push("Test ID must match VN-FIN-YYYY-NNN or VN-LAW-YYYY-NNN.");
      }
      if (cctx.length < 30) errors.push("Context snippet must be >= 30 characters.");
      if (!ccite || cctx.toLowerCase().indexOf(ccite.toLowerCase()) === -1) {
        errors.push("Required Verbatim Citation must appear inside Context Snippet.");
      }

      pathStr = "data/cases/" + (cid || "VN-LAW-2026-013") + ".json";
      var caseObj = {
        test_id: cid,
        category: ccat,
        source_document_id: csrc,
        contributor_github: cgh,
        context_snippet: cctx,
        query: cquery,
        expected_ground_truth: {
          required_citations: ccite ? [ccite] : [],
          forbidden_hallucinations: cforbid ? [cforbid] : []
        }
      };
      contentStr = JSON.stringify(caseObj, null, 2) + "\n";
    } else {
      var sname = (document.getElementById("s-name")?.value || "").trim().toLowerCase();
      var sgh = (document.getElementById("s-gh")?.value || "").trim().replace(/^@/, "") || "your-github-id";
      var scat = (document.getElementById("s-cat")?.value || "").trim();
      var sdesc = (document.getElementById("s-desc")?.value || "").trim();
      var sbody = (document.getElementById("s-body")?.value || "").trim();

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sname)) errors.push("Skill Slug must be lowercase kebab-case.");
      if (sbody.length < 120) errors.push("Skill instructions body must be at least 120 characters.");

      pathStr = "skills/" + (sname || "new-skill") + "/SKILL.md";
      contentStr =
        "---\n" +
        "name: " + sname + "\n" +
        "description: " + sdesc + "\n" +
        "category: " + scat + "\n" +
        "contributor_github: " + sgh + "\n" +
        "---\n\n" +
        sbody + "\n";
    }

    var elPath = document.getElementById("pr-target-path");
    var elCode = document.getElementById("pr-preview-code");
    var elBadge = document.getElementById("pr-valid-badge");
    var elErr = document.getElementById("pr-error-msg");
    var elSubmit = document.getElementById("pr-submit-link");

    if (elPath) elPath.textContent = pathStr;
    if (elCode) elCode.textContent = contentStr;

    if (errors.length > 0) {
      if (elBadge) {
        elBadge.textContent = "Fix Schema Issue";
        elBadge.classList.add("pill-err");
      }
      if (elErr) {
        elErr.textContent = errors.join(" ");
        elErr.classList.remove("hidden");
      }
    } else {
      if (elBadge) {
        elBadge.textContent = "Zod Schema Valid ✓";
        elBadge.classList.remove("pill-err");
      }
      if (elErr) elErr.classList.add("hidden");
    }

    if (elSubmit) {
      var ghNewUrl =
        REPO_BASE +
        "/new/main?filename=" +
        encodeURIComponent(pathStr) +
        "&value=" +
        encodeURIComponent(contentStr);
      elSubmit.href = ghNewUrl;
    }
  }

  for (var t = 0; t < contribTabs.length; t++) {
    contribTabs[t].addEventListener("click", function () {
      activeContribType = this.getAttribute("data-ctype") || "bank";
      for (var c = 0; c < contribTabs.length; c++) {
        contribTabs[c].classList.toggle("active", contribTabs[c] === this);
      }
      document.getElementById("form-bank")?.classList.toggle("hidden", activeContribType !== "bank");
      document.getElementById("form-case")?.classList.toggle("hidden", activeContribType !== "case");
      document.getElementById("form-skill")?.classList.toggle("hidden", activeContribType !== "skill");
      var titleMap = {
        bank: "BANK MORTGAGE PRESET BUILDER",
        case: "BENCHMARK GROUND-TRUTH CASE BUILDER",
        skill: "AGENT SKILL.MD PLAYBOOK BUILDER"
      };
      var elTitle = document.getElementById("pr-form-title");
      if (elTitle) elTitle.textContent = titleMap[activeContribType];
      buildPrPayload();
    });
  }

  var prInputs = document.querySelectorAll("#contribute input, #contribute select, #contribute textarea");
  for (var p = 0; p < prInputs.length; p++) {
    prInputs[p].addEventListener("input", buildPrPayload);
    prInputs[p].addEventListener("change", buildPrPayload);
  }
  buildPrPayload();

  var prCopyBtn = document.getElementById("pr-copy-btn");
  if (prCopyBtn) {
    prCopyBtn.addEventListener("click", function () {
      var code = document.getElementById("pr-preview-code")?.textContent || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () {
          prCopyBtn.textContent = "Copied File ✓";
          setTimeout(function () {
            prCopyBtn.textContent = "Copy File Content";
          }, 1800);
        });
      }
    });
  }

  var copyBtns = document.querySelectorAll(".copy-btn");
  for (var j = 0; j < copyBtns.length; j++) {
    copyBtns[j].addEventListener("click", function () {
      var btn = this;
      var text = btn.getAttribute("data-copy") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          var prev = btn.textContent;
          btn.textContent = "Copied ✓";
          setTimeout(function () {
            btn.textContent = prev;
          }, 1800);
        });
      }
    });
  }
})();
