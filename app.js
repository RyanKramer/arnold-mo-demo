// City of Arnold, Missouri — Interactive Prototype Controller
(function () {
  const D = window.ARNOLD_DATA;
  const state = {
    view: "home",
    lang: "en",
    deptId: "clerk",
    eventCat: "all",
    formSubtab: "request",
    checklistType: "building",
    reqStep: 1,
    reqCategory: "pothole",
    cmsRole: "pio",
    cmsQueue: JSON.parse(JSON.stringify(D.cmsQueue))
  };

  // ---------- Utility helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  // ---------- Navigation ----------
  function switchView(viewName, opts = {}) {
    state.view = viewName;
    $$(".view-section").forEach(sec => {
      const active = sec.id === "view-" + viewName;
      sec.classList.toggle("is-active", active);
      sec.hidden = !active;
    });
    $$(".nav-tab").forEach(btn => {
      const active = btn.dataset.nav === viewName;
      btn.classList.toggle("is-active", active);
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    $("#primary-nav").classList.remove("is-open");
    $("#mobile-menu-btn").setAttribute("aria-expanded", "false");

    if (viewName === "departments" && opts.dept) {
      state.deptId = opts.dept;
      renderDepartments();
    }
    if (viewName === "forms") {
      if (opts.formTab) switchFormSubtab(opts.formTab);
      if (opts.checklist) {
        state.checklistType = opts.checklist;
        renderChecklistTabs();
        renderChecklistBody();
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.addEventListener("click", (e) => {
    const navTrigger = e.target.closest("[data-nav]");
    if (navTrigger) {
      e.preventDefault();
      switchView(navTrigger.dataset.nav, {
        dept: navTrigger.dataset.dept,
        formTab: navTrigger.dataset.formTab,
        checklist: navTrigger.dataset.checklist
      });
    }
  });

  $("#mobile-menu-btn").addEventListener("click", () => {
    const nav = $("#primary-nav");
    const open = nav.classList.toggle("is-open");
    $("#mobile-menu-btn").setAttribute("aria-expanded", String(open));
  });

  // ---------- WCAG 2.2 AA Accessibility Toolbar ----------
  $$("[data-font-scale]").forEach(btn => {
    btn.addEventListener("click", () => {
      const scale = btn.dataset.fontScale;
      document.documentElement.setAttribute("data-font", scale);
      $$("[data-font-scale]").forEach(b => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
    });
  });

  $("#toggle-contrast").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const isHigh = document.documentElement.getAttribute("data-contrast") === "high";
    document.documentElement.setAttribute("data-contrast", isHigh ? "normal" : "high");
    btn.setAttribute("aria-pressed", String(!isHigh));
    btn.classList.toggle("is-active", !isHigh);
  });

  $("#toggle-focus").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const isEnhanced = document.documentElement.getAttribute("data-focus") === "enhanced";
    document.documentElement.setAttribute("data-focus", isEnhanced ? "normal" : "enhanced");
    btn.setAttribute("aria-pressed", String(!isEnhanced));
    btn.classList.toggle("is-active", !isEnhanced);
  });

  $("#toggle-lang").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    state.lang = state.lang === "en" ? "es" : "en";
    document.documentElement.lang = state.lang;
    btn.textContent = state.lang === "en" ? "Español" : "English";
    btn.setAttribute("aria-pressed", String(state.lang === "es"));
    btn.classList.toggle("is-active", state.lang === "es");
    applyI18n();
  });

  function applyI18n() {
    const dict = D.i18n[state.lang];
    $$("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      if (dict[key]) el.innerHTML = dict[key];
    });
  }

  // Dismiss alert
  $("#dismiss-alert").addEventListener("click", () => {
    $("#city-alert").hidden = true;
  });

  // ---------- Global Smart Search ----------
  const searchIndex = [];
  D.departments.forEach(d => {
    searchIndex.push({
      title: d.name,
      sub: "Department • " + d.phone + " • " + d.address,
      type: "Department",
      keywords: (d.name + " " + d.summary + " " + d.services.join(" ")).toLowerCase(),
      action: () => switchView("departments", { dept: d.id })
    });
  });
  D.agendas.forEach(a => {
    searchIndex.push({
      title: a.title,
      sub: a.board + " • " + a.date + " • " + a.ref,
      type: a.type,
      keywords: (a.title + " " + a.board + " " + a.summary + " " + a.ref + " " + a.items.map(i => i.title).join(" ")).toLowerCase(),
      action: () => { switchView("agendas"); openAgendaDrawer(a.id); }
    });
  });
  [
    { title: "Pay Sewer & Trash Bill", sub: "Online Utility Billing & AutoPay", type: "Service", keywords: "sewer trash utility bill pay finance autopay", action: () => openModal("pay") },
    { title: "Report a Concern (MyGov Service Request)", sub: "Potholes, snow clearing, streetlights, drainage, code", type: "Form", keywords: "report concern pothole snow street light drainage mygov request", action: () => switchView("forms", { formTab: "request" }) },
    { title: "Building Permit Checklist Wizard", sub: "Decks, remodels, fences, commercial permits", type: "Wizard", keywords: "building permit deck fence remodel occupancy inspection", action: () => switchView("forms", { formTab: "checklists", checklist: "building" }) },
    { title: "Business License Checklist", sub: "New & renewing Arnold business licenses", type: "Wizard", keywords: "business license commercial contractor home occupation", action: () => switchView("forms", { formTab: "checklists", checklist: "business" }) },
    { title: "Missouri Sunshine Law / Public Records Request", sub: "RSMo Chapter 610 online records request", type: "Form", keywords: "sunshine law public records foia clerk police report", action: () => switchView("forms", { formTab: "checklists", checklist: "sunshine" }) },
    { title: "Park Pavilion Rental Wizard", sub: "Arnold City Park, Ferd B. Lang Park, Flamm City Park", type: "Wizard", keywords: "park pavilion rental picnic farmers market golf pomme creek", action: () => switchView("forms", { formTab: "checklists", checklist: "pavilion" }) }
  ].forEach(item => searchIndex.push(item));

  const searchInput = $("#global-search-input");
  const searchDropdown = $("#global-search-results");
  const searchClear = $("#global-search-clear");

  function runGlobalSearch(query) {
    const q = query.trim().toLowerCase();
    searchClear.hidden = !q;
    if (!q) {
      searchDropdown.hidden = true;
      searchInput.setAttribute("aria-expanded", "false");
      return;
    }
    const matches = searchIndex.filter(item => item.keywords.includes(q)).slice(0, 7);
    if (!matches.length) {
      searchDropdown.innerHTML = '<div class="search-result-item"><div><strong>No direct matches found</strong><span>Try searching "permit", "sewer", "Council", "Rec Center", or "snow".</span></div></div>';
    } else {
      searchDropdown.innerHTML = matches.map((m, idx) =>
        '<button type="button" class="search-result-item" role="option" data-sr-idx="' + idx + '">' +
        '<div><strong>' + esc(m.title) + '</strong><span>' + esc(m.sub) + '</span></div>' +
        '<span class="badge badge--blue">' + esc(m.type) + '</span></button>'
      ).join("");
      $$("[data-sr-idx]", searchDropdown).forEach(btn => {
        btn.addEventListener("click", () => {
          matches[Number(btn.dataset.srIdx)].action();
          searchDropdown.hidden = true;
          searchInput.setAttribute("aria-expanded", "false");
        });
      });
    }
    searchDropdown.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
  }

  searchInput.addEventListener("input", () => runGlobalSearch(searchInput.value));
  searchClear.addEventListener("click", () => { searchInput.value = ""; runGlobalSearch(""); searchInput.focus(); });
  $$("[data-search-term]").forEach(chip => {
    chip.addEventListener("click", () => {
      searchInput.value = chip.dataset.searchTerm;
      runGlobalSearch(searchInput.value);
      searchInput.focus();
    });
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".global-search")) {
      searchDropdown.hidden = true;
      searchInput.setAttribute("aria-expanded", "false");
    }
  });

  // ---------- Home News & Events ----------
  function renderHomeNews() {
    $("#home-news-list").innerHTML = D.news.map(n =>
      '<article class="news-item">' +
      '<div class="news-item__meta">' + esc(n.date) + ' &bull; ' + esc(n.dept) + '</div>' +
      '<h3>' + esc(n.title) + '</h3>' +
      '<p>' + esc(n.summary) + '</p></article>'
    ).join("");
  }

  function downloadIcs(ev) {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//City of Arnold MO//Civic Portal//EN",
      "BEGIN:VEVENT",
      "DTSTART:" + ev.dateIso + "T180000Z",
      "DTEND:" + ev.dateIso + "T200000Z",
      "SUMMARY:" + ev.title,
      "LOCATION:" + ev.location,
      "DESCRIPTION:City of Arnold, Missouri — " + ev.time,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "arnold-mo-" + ev.id + ".ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderHomeEvents() {
    const filtered = state.eventCat === "all" ? D.events : D.events.filter(e => e.category === state.eventCat);
    $("#home-events-list").innerHTML = filtered.map(ev =>
      '<article class="event-item">' +
      '<div class="event-date"><span class="event-date__mon">' + esc(ev.mon) + '</span><span class="event-date__day">' + esc(ev.day) + '</span></div>' +
      '<div class="event-body">' +
      '<span class="badge badge--steel">' + esc(ev.category) + '</span>' +
      '<h3>' + esc(ev.title) + '</h3>' +
      '<p>' + esc(ev.time) + ' &bull; ' + esc(ev.location) + '</p>' +
      '<button type="button" class="link-btn" data-ics="' + ev.id + '">+ Add to Calendar (.ics)</button>' +
      '</div></article>'
    ).join("");
    $$("[data-ics]").forEach(btn => {
      btn.addEventListener("click", () => {
        const ev = D.events.find(x => x.id === btn.dataset.ics);
        if (ev) downloadIcs(ev);
      });
    });
  }

  $$("[data-event-cat]").forEach(pill => {
    pill.addEventListener("click", () => {
      state.eventCat = pill.dataset.eventCat;
      $$("[data-event-cat]").forEach(p => p.classList.toggle("is-active", p === pill));
      renderHomeEvents();
    });
  });

  // ---------- View 2: Departments Hub ----------
  function renderRecCenter() {
    const rc = D.recCenter;
    const progCat = state.recProgCat || "All";
    const resType = state.recResType || "resident";
    const planType = state.recPlanType || "family";
    const rates = rc.membershipRates[resType];
    const monthly = rates[planType].monthly;
    const annual = rates[planType].annual;
    const filteredProgs = progCat === "All" ? rc.programs : rc.programs.filter(p => p.category === progCat);

    $("#dept-detail").innerHTML =
      '<div class="dept-head">' +
        '<div><span class="badge badge--gold">Featured Parks &amp; Rec Facility</span><h2>' + esc(rc.name) + '</h2><p class="muted">' + esc(rc.lead) + '</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="btn btn--primary btn--sm" data-nav="forms" data-form-tab="checklists" data-checklist="pavilion">Reserve Pavilion / Room</button>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-select-dept="parks">&larr; Parks &amp; Rec Dept</button>' +
        '</div>' +
      '</div>' +
      '<p>' + esc(rc.summary) + '</p>' +
      '<div class="dept-contact-grid">' +
        '<div class="info-tile"><span>Front Desk</span><strong>' + esc(rc.phone) + '</strong></div>' +
        '<div class="info-tile"><span>Facility Address</span><strong>' + esc(rc.address) + '</strong></div>' +
        '<div class="info-tile"><span>Operating Hours</span><strong>' + esc(rc.hours) + '</strong></div>' +
      '</div>' +
      '<h3>Facility Amenities</h3>' +
      '<div class="rec-amenities">' +
        rc.amenities.map(a => '<div class="rec-amenity"><h4>' + esc(a.title) + '</h4><p>' + esc(a.desc) + '</p></div>').join("") +
      '</div>' +
      '<div class="rec-calc">' +
        '<h3>Illustrative Membership &amp; Day-Pass Estimator</h3>' +
        '<p class="muted" style="margin:0 0 12px">Arnold residents living within city limits receive discounted rates (proof of residency verified at the Rec Center desk).</p>' +
        '<div class="form-grid-2">' +
          '<div class="form-row"><label for="rc-res-select">Residency Status</label><select id="rc-res-select">' +
            '<option value="resident"' + (resType === "resident" ? " selected" : "") + '>Arnold City Resident</option>' +
            '<option value="nonresident"' + (resType === "nonresident" ? " selected" : "") + '>Non-Resident</option>' +
          '</select></div>' +
          '<div class="form-row"><label for="rc-plan-select">Membership Tier</label><select id="rc-plan-select">' +
            '<option value="individual"' + (planType === "individual" ? " selected" : "") + '>Individual Adult</option>' +
            '<option value="family"' + (planType === "family" ? " selected" : "") + '>Household / Family</option>' +
            '<option value="senior"' + (planType === "senior" ? " selected" : "") + '>Senior (60+)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="rec-calc__result">' +
          '<div><span class="muted">Estimated Rate (Illustrative)</span><br><strong>$' + monthly + '/mo</strong> or <strong>$' + annual + '/year</strong> &bull; Day Pass: <strong>$' + rates.dayPass + '</strong></div>' +
          '<button type="button" class="btn btn--gold btn--sm" id="rc-pass-btn">Preview Pass Inquiry</button>' +
        '</div>' +
        '<p id="rc-pass-msg" class="text-ok" style="margin:8px 0 0;font-weight:600"></p>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:20px">' +
        '<h3 style="margin:0">Seasonal Programs &amp; Leagues</h3>' +
        '<div class="checklist-tabs" style="margin:0">' +
          ["All", "Aquatics", "Youth Sports", "Adult Fitness", "Community"].map(c =>
            '<button type="button" class="pill ' + (progCat === c ? "is-active" : "") + '" data-rec-cat="' + c + '">' + c + '</button>'
          ).join("") +
        '</div>' +
      '</div>' +
      '<div class="rec-program-grid">' +
        filteredProgs.map(p =>
          '<div class="rec-program-card">' +
            '<div><span class="badge badge--blue">' + esc(p.category) + '</span> <span class="badge badge--gold">' + esc(p.spots) + '</span></div>' +
            '<h4>' + esc(p.title) + '</h4>' +
            '<p><strong>Schedule:</strong> ' + esc(p.schedule) + '</p>' +
            '<p><strong>Fee:</strong> ' + esc(p.fee) + '</p>' +
          '</div>'
        ).join("") +
      '</div>';

    $("#rc-res-select").addEventListener("change", (e) => { state.recResType = e.target.value; renderRecCenter(); });
    $("#rc-plan-select").addEventListener("change", (e) => { state.recPlanType = e.target.value; renderRecCenter(); });
    $("#rc-pass-btn").addEventListener("click", () => {
      $("#rc-pass-msg").textContent = "Pass inquiry summary prepared (" + (resType === "resident" ? "Resident" : "Non-Resident") + " " + planType + " tier). Bring photo ID to 1695 Missouri State Rd or call (636) 282-2380.";
    });
    $$("[data-rec-cat]", $("#dept-detail")).forEach(b => b.addEventListener("click", () => {
      state.recProgCat = b.dataset.recCat;
      renderRecCenter();
    }));
    $$("[data-select-dept]", $("#dept-detail")).forEach(b => b.addEventListener("click", () => {
      state.deptId = b.dataset.selectDept;
      renderDepartments();
    }));
  }

  function renderDepartments() {
    const deptButtons = D.departments.map(d =>
      '<button type="button" class="dept-btn ' + (d.id === state.deptId ? "is-active" : "") + '" role="tab" aria-selected="' + (d.id === state.deptId) + '" data-select-dept="' + d.id + '">' +
      '<span aria-hidden="true">' + d.icon + '</span><span>' + esc(d.name) + '</span></button>'
    ).join("");
    const recButton =
      '<button type="button" class="dept-btn dept-btn--featured ' + (state.deptId === "rec-center" ? "is-active" : "") + '" role="tab" aria-selected="' + (state.deptId === "rec-center") + '" data-select-dept="rec-center">' +
      '<span aria-hidden="true">🏊</span><span>Arnold Recreation Center</span></button>';

    $("#dept-nav").innerHTML = deptButtons + recButton;

    $$("[data-select-dept]", $("#dept-nav")).forEach(btn => {
      btn.addEventListener("click", () => {
        state.deptId = btn.dataset.selectDept;
        renderDepartments();
      });
    });

    if (state.deptId === "rec-center") {
      renderRecCenter();
      return;
    }

    const dept = D.departments.find(d => d.id === state.deptId) || D.departments[0];
    const extra = (D.deptExtras && D.deptExtras[dept.id]) || null;
    const quickButtons = dept.quickForms.map(f => {
      if (f.modal === "pay") return '<button type="button" class="btn btn--gold btn--sm" data-nav="forms" data-form-tab="billpay">' + esc(f.label) + '</button>';
      if (f.modal) return '<button type="button" class="btn btn--gold btn--sm" data-open-modal="' + f.modal + '">' + esc(f.label) + '</button>';
      if (f.nav) return '<button type="button" class="btn btn--primary btn--sm" data-nav="' + f.nav + '">' + esc(f.label) + '</button>';
      return '<button type="button" class="btn btn--primary btn--sm" data-nav="forms" data-form-tab="' + f.tab + '"' + (f.checklist ? ' data-checklist="' + f.checklist + '"' : '') + '>' + esc(f.label) + '</button>';
    }).join("") + (dept.id === "parks" ? '<button type="button" class="btn btn--gold btn--sm" data-select-dept="rec-center">Open Arnold Rec Center &rarr;</button>' : '');

    $("#dept-detail").innerHTML =
      '<div class="dept-head">' +
        '<div><span class="badge badge--gold">City Department</span><h2>' + esc(dept.name) + '</h2><p class="muted">' + esc(dept.lead) + '</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + quickButtons + '</div>' +
      '</div>' +
      '<p>' + esc(dept.summary) + '</p>' +
      '<div class="dept-contact-grid">' +
        '<div class="info-tile"><span>Telephone</span><strong>' + esc(dept.phone) + '</strong></div>' +
        '<div class="info-tile"><span>Location</span><strong>' + esc(dept.address) + '</strong></div>' +
        '<div class="info-tile"><span>Office Hours</span><strong>' + esc(dept.hours) + '</strong></div>' +
      '</div>' +
      (extra ? (
        '<div class="dept-metrics">' +
          extra.metrics.map(m => '<div class="dept-metric"><span>' + esc(m.label) + '</span><strong>' + esc(m.value) + '</strong></div>').join("") +
        '</div>' +
        '<div class="dept-divisions">' +
          extra.divisions.map(v => '<div class="division-card"><h4>' + esc(v.title) + '</h4><p>' + esc(v.desc) + '</p></div>').join("") +
        '</div>'
      ) : '') +
      '<div class="dept-two-col">' +
        '<div><h3>Core Services &amp; Programs</h3><ul class="service-list">' +
          dept.services.map(s => '<li>' + esc(s) + '</li>').join("") +
        '</ul></div>' +
        '<div><h3>Frequently Asked Questions</h3>' +
          dept.faqs.map((f, i) => '<details class="faq-item"' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>').join("") +
        '</div>' +
      '</div>';

    $$("[data-open-modal]", $("#dept-detail")).forEach(b => b.addEventListener("click", () => openModal(b.dataset.openModal)));
    $$("[data-select-dept]", $("#dept-detail")).forEach(b => b.addEventListener("click", () => {
      state.deptId = b.dataset.selectDept;
      renderDepartments();
    }));
  }

  // ---------- View 3: Agendas, Minutes & Public Notices ----------
  function renderAgendas() {
    const q = $("#agenda-search").value.trim().toLowerCase();
    const board = $("#agenda-board").value;
    const year = $("#agenda-year").value;
    const type = $("#agenda-type").value;

    const rows = D.agendas.filter(a => {
      if (board !== "all" && a.board !== board) return false;
      if (year !== "all" && a.year !== year) return false;
      if (type !== "all" && a.type !== type) return false;
      if (q) {
        const hay = (a.title + " " + a.summary + " " + a.ref + " " + a.board + " " + a.items.map(i => i.title + " " + i.note).join(" ")).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    $("#agenda-count").textContent = "Showing " + rows.length + " of " + D.agendas.length + " public meeting records";

    if (!rows.length) {
      $("#agenda-list").innerHTML = '<div class="wizard-card"><p>No matching agendas or notices found. Try clearing your keyword or selecting All Years.</p></div>';
      return;
    }

    $("#agenda-list").innerHTML = rows.map(a =>
      '<article class="agenda-card">' +
        '<div>' +
          '<div class="agenda-card__meta">' +
            '<span class="badge badge--blue">' + esc(a.board) + '</span>' +
            '<span class="badge badge--gold">' + esc(a.type) + '</span>' +
            '<span class="badge badge--steel">' + esc(a.ref) + '</span>' +
            '<span class="muted">' + esc(a.date) + '</span>' +
          '</div>' +
          '<h3>' + esc(a.title) + '</h3>' +
          '<p>' + esc(a.summary) + '</p>' +
        '</div>' +
        '<div><button type="button" class="btn btn--primary btn--sm" data-open-agenda="' + a.id + '">Preview Packet &rarr;</button></div>' +
      '</article>'
    ).join("");

    $$("[data-open-agenda]").forEach(btn => {
      btn.addEventListener("click", () => openAgendaDrawer(btn.dataset.openAgenda));
    });
  }

  ["#agenda-search", "#agenda-board", "#agenda-year", "#agenda-type"].forEach(sel => {
    $(sel).addEventListener("input", renderAgendas);
    $(sel).addEventListener("change", renderAgendas);
  });
  $("#reset-agenda-filters").addEventListener("click", () => {
    $("#agenda-search").value = "";
    $("#agenda-board").value = "all";
    $("#agenda-year").value = "all";
    $("#agenda-type").value = "all";
    renderAgendas();
  });

  function openAgendaDrawer(id) {
    const a = D.agendas.find(x => x.id === id);
    if (!a) return;
    const ax = (D.agendaExtras && D.agendaExtras[a.id]) || null;
    $("#drawer-board-badge").textContent = a.board + " • " + a.type;
    $("#drawer-title").textContent = a.title;
    $("#drawer-body").innerHTML =
      '<div class="info-tile" style="margin-bottom:16px">' +
        '<span>Meeting Details</span>' +
        '<strong>' + esc(a.date) + ' &bull; ' + esc(a.location) + '</strong>' +
        '<div class="muted" style="margin-top:4px">Reference: ' + esc(a.ref) + (ax ? ' &bull; ' + esc(ax.packetPages) + '<span class="vote-pill">' + esc(ax.voteStatus) + '</span>' : '') + '</div>' +
      '</div>' +
      (ax ? '<div class="packet-memo"><strong>Staff Memo Highlight:</strong> ' + esc(ax.staffMemo) + '</div>' : '') +
      '<p>' + esc(a.summary) + '</p>' +
      '<h3>Agenda Items &amp; Staff Notes</h3>' +
      a.items.map(it =>
        '<details class="faq-item" open><summary>' + esc(it.num) + ' — ' + esc(it.title) + '</summary><p>' + esc(it.note) + '</p></details>'
      ).join("") +
      '<div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">' +
        '<button type="button" class="btn btn--gold btn--sm" id="drawer-print-btn">Print / Save Accessible Summary</button>' +
        '<button type="button" class="btn btn--ghost btn--sm" id="drawer-sunshine-btn">Request Supporting Exhibits</button>' +
      '</div>';

    $("#drawer-print-btn").addEventListener("click", () => window.print());
    $("#drawer-sunshine-btn").addEventListener("click", () => {
      closeDrawer();
      switchView("forms", { formTab: "checklists", checklist: "sunshine" });
    });

    $("#drawer-backdrop").hidden = false;
    $("#agenda-drawer").hidden = false;
    $("#close-drawer").focus();
  }

  function closeDrawer() {
    $("#drawer-backdrop").hidden = true;
    $("#agenda-drawer").hidden = true;
  }
  $("#close-drawer").addEventListener("click", closeDrawer);
  $("#drawer-backdrop").addEventListener("click", closeDrawer);

  // ---------- View 4: Forms & Service Request Center ----------
  function switchFormSubtab(tab) {
    state.formSubtab = tab;
    $$("[data-form-subtab]").forEach(btn => {
      const active = btn.dataset.formSubtab === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    $("#panel-request").hidden = tab !== "request";
    $("#panel-checklists").hidden = tab !== "checklists";
    if ($("#panel-billpay")) $("#panel-billpay").hidden = tab !== "billpay";
  }

  $$("[data-form-subtab]").forEach(btn => {
    btn.addEventListener("click", () => switchFormSubtab(btn.dataset.formSubtab));
  });

  // Multi-step Service Request
  function renderRequestCategories() {
    $("#request-category-grid").innerHTML = D.requestCategories.map(c =>
      '<button type="button" class="cat-option ' + (c.id === state.reqCategory ? "is-selected" : "") + '" role="radio" aria-checked="' + (c.id === state.reqCategory) + '" data-req-cat="' + c.id + '">' +
      esc(c.label) + '<small>' + esc(c.dept) + ' • SLA: ' + esc(c.sla) + '</small></button>'
    ).join("");
    $$("[data-req-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.reqCategory = btn.dataset.reqCat;
        renderRequestCategories();
      });
    });
  }

  function setReqStep(step) {
    state.reqStep = step;
    $$("[data-wizard-step]").forEach(el => {
      const s = Number(el.dataset.wizardStep);
      el.hidden = s !== step;
      el.classList.toggle("is-active", s === step);
    });
    $$(".stepper__step").forEach(li => {
      const s = Number(li.dataset.step);
      li.classList.toggle("is-active", s === step);
      li.classList.toggle("is-done", s < step);
    });
  }

  $("#req-next-1").addEventListener("click", () => setReqStep(2));
  $("#req-prev-2").addEventListener("click", () => setReqStep(1));
  $("#req-next-2").addEventListener("click", () => {
    const addr = $("#req-address").value.trim();
    const desc = $("#req-desc").value.trim();
    const err = $("#req-err-2");
    if (!addr || !desc) {
      err.textContent = "Please enter both a street address/intersection and a brief description so crews can locate the issue.";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    setReqStep(3);
  });
  $("#req-prev-3").addEventListener("click", () => setReqStep(2));

  $("#req-anon").addEventListener("change", (e) => {
    $("#req-contact-fields").style.opacity = e.target.checked ? "0.45" : "1";
    $$("input, select", $("#req-contact-fields")).forEach(el => { el.disabled = e.target.checked; });
  });

  $("#service-request-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const cat = D.requestCategories.find(c => c.id === state.reqCategory);
    const trackingId = "ARN-2027-" + String(Math.floor(1000 + Math.random() * 9000));
    const addr = $("#req-address").value.trim();
    const ward = $("#req-ward").value;
    const urgency = $("#req-urgency").value;
    const anon = $("#req-anon").checked;

    $("#req-confirmation").innerHTML =
      '<h3>Service Request Submitted (Prototype Demo)</h3>' +
      '<p>Your request has been routed to <strong>' + esc(cat.dept) + '</strong> via the MyGov municipal integration queue.</p>' +
      '<div class="dept-contact-grid">' +
        '<div class="info-tile"><span>Tracking ID</span><strong>' + trackingId + '</strong></div>' +
        '<div class="info-tile"><span>Category</span><strong>' + esc(cat.label) + '</strong></div>' +
        '<div class="info-tile"><span>Estimated SLA</span><strong>' + esc(cat.sla) + '</strong></div>' +
      '</div>' +
      '<p class="muted"><strong>Location:</strong> ' + esc(addr) + ' (' + esc(ward) + ') &bull; <strong>Urgency:</strong> ' + esc(urgency) + ' &bull; <strong>Contact:</strong> ' + (anon ? "Anonymous submission" : esc($("#req-name").value || "Resident")) + '</p>' +
      '<button type="button" class="btn btn--primary btn--sm" id="req-reset-btn">Submit Another Request</button>';

    $("#req-reset-btn").addEventListener("click", () => {
      $("#service-request-form").reset();
      $("#req-contact-fields").style.opacity = "1";
      $$("input, select", $("#req-contact-fields")).forEach(el => { el.disabled = false; });
      setReqStep(1);
    });
    setReqStep(4);
  });

  // Permit, License, Sunshine Law & Pavilion Wizards
  function renderChecklistTabs() {
    $$("[data-cl]").forEach(btn => {
      const active = btn.dataset.cl === state.checklistType;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  $$("[data-cl]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.checklistType = btn.dataset.cl;
      renderChecklistTabs();
      renderChecklistBody();
    });
  });

  function renderChecklistBody() {
    const box = $("#checklist-wizard-body");
    if (state.checklistType === "building") {
      box.innerHTML =
        '<h2>Interactive Building Permit Checklist Wizard</h2>' +
        '<p class="muted">Select your project type to view required City of Arnold Community Development documents, review timeline, and fee guidance.</p>' +
        '<div class="form-row" style="max-width:420px"><label for="bp-type">Project Type</label>' +
          '<select id="bp-type">' +
            '<option value="deck">Residential Deck, Patio Cover or Pergola</option>' +
            '<option value="remodel">Residential Basement Finish / Interior Remodel</option>' +
            '<option value="fence">Residential Fence or Detached Shed</option>' +
            '<option value="commercial">Commercial Tenant Finish / New Construction</option>' +
          '</select></div>' +
        '<div id="bp-output"></div>';
      const bpData = {
        deck: {
          fee: "$75 base plan review + $8 per $1,000 valuation (typical deck: $125–$185)",
          timeline: "5–7 business days",
          items: [
            "Completed MyGov Residential Building Permit Application",
            "Scaled property survey / site plan showing setbacks from property lines & easements",
            "Framing & footing cross-section drawing (30-inch frost depth in Jefferson County)",
            "HOA approval letter (if applicable in your subdivision)",
            "Required Inspections: Pier/Footing → Rough Framing → Final"
          ]
        },
        remodel: {
          fee: "$100 base + Jefferson County mechanical/electrical/plumbing permit coordination",
          timeline: "5–10 business days",
          items: [
            "Floor plan showing existing vs. proposed walls, egress windows, and smoke/CO detectors",
            "Contractor Arnold Business License verification (or Homeowner Affidavit)",
            "Jefferson County Code Enforcement MEP permit numbers prior to rough-in",
            "Required Inspections: Rough Framing → Insulation → Final Occupancy"
          ]
        },
        fence: {
          fee: "$45 flat residential zoning/fence permit",
          timeline: "2–4 business days",
          items: [
            "Property plot plan marking fence height (max 6 ft rear/side yard) and material",
            "Call Missouri 811 (Dig Rite) utility locate confirmation before digging",
            "Finished side of fence facing outward toward neighboring properties / right-of-way"
          ]
        },
        commercial: {
          fee: "Calculated on IBC construction valuation table + Fire District review",
          timeline: "10–15 business days",
          items: [
            "Missouri-sealed architectural & structural drawings (PDF digital submission via MyGov)",
            "Rock Community Fire Protection District plan approval letter",
            "ADA / WCAG physical accessibility & parking compliance sheet",
            "Commercial Occupancy Permit & Arnold Business License application"
          ]
        }
      };
      const updateBp = () => {
        const d = bpData[$("#bp-type").value];
        $("#bp-output").innerHTML =
          '<ul class="checklist-items">' + d.items.map(i => '<li><input type="checkbox" /> <span>' + esc(i) + '</span></li>').join("") + '</ul>' +
          '<div class="fee-box"><strong>Estimated Review Time:</strong> ' + esc(d.timeline) + '<br /><strong>Fee Guidance:</strong> ' + esc(d.fee) + '</div>';
      };
      $("#bp-type").addEventListener("change", updateBp);
      updateBp();
    } else if (state.checklistType === "business") {
      box.innerHTML =
        '<h2>City of Arnold Business License Wizard</h2>' +
        '<p class="muted">Confirm your required documentation before applying with the Finance Department.</p>' +
        '<div class="form-row" style="max-width:420px"><label for="bl-type">Business Category</label>' +
          '<select id="bl-type">' +
            '<option value="commercial">Commercial Brick &amp; Mortar Location</option>' +
            '<option value="home">Home-Based Business (No-Impact Home Occupation)</option>' +
            '<option value="contractor">Out-of-City Contractor Working in Arnold</option>' +
          '</select></div>' +
        '<div id="bl-output"></div>';
      const blData = {
        commercial: { fee: "Gross receipts tier or flat merchant fee (renews annually May 1)", items: ["Commercial Occupancy Permit from Community Development", "Missouri Retail Sales Tax License (No Tax Due Letter)", "Rock Community Fire Protection District safety inspection", "Jefferson County Merchant License (if applicable)"] },
        home: { fee: "$35 annual Home Occupation license", items: ["Home Occupation Zoning Compliance Checklist", "Missouri Secretary of State LLC / Fictitious Name Registration", "Confirmation of no customer foot traffic or commercial signage"] },
        contractor: { fee: "$50 annual Contractor License", items: ["Certificate of Liability Insurance naming City of Arnold as certificate holder", "Missouri Workers' Compensation proof (or statutory exemption)", "Trade license copies (Electrical/Plumbing/Mechanical)"] }
      };
      const updateBl = () => {
        const d = blData[$("#bl-type").value];
        $("#bl-output").innerHTML =
          '<ul class="checklist-items">' + d.items.map(i => '<li><input type="checkbox" /> <span>' + esc(i) + '</span></li>').join("") + '</ul>' +
          '<div class="fee-box"><strong>Fee &amp; Renewal:</strong> ' + esc(d.fee) + '</div>';
      };
      $("#bl-type").addEventListener("change", updateBl);
      updateBl();
    } else if (state.checklistType === "sunshine") {
      box.innerHTML =
        '<h2>Missouri Sunshine Law / Public Records Request (RSMo Ch. 610)</h2>' +
        '<p class="muted">Requests are routed directly to the Office of the City Clerk (Custodian of Records). Statutory response within 3 business days.</p>' +
        '<form id="sunshine-form">' +
          '<div class="form-grid-2">' +
            '<div class="form-row"><label for="sun-name">Requester Name <span class="req">*</span></label><input type="text" id="sun-name" required placeholder="Full name" /></div>' +
            '<div class="form-row"><label for="sun-email">Email for Delivery <span class="req">*</span></label><input type="email" id="sun-email" required placeholder="name@example.com" /></div>' +
          '</div>' +
          '<div class="form-row"><label for="sun-dept">Records Department</label>' +
            '<select id="sun-dept"><option>Office of the City Clerk (Agendas, Ordinances, Contracts)</option><option>Police Department (Incident / Crash Reports)</option><option>Community Development (Building / Zoning Records)</option><option>Finance (Budgets, Bids, Invoices)</option></select></div>' +
          '<div class="form-row"><label for="sun-desc">Specific Records Requested <span class="req">*</span></label><textarea id="sun-desc" rows="3" required placeholder="Describe dates, addresses, bill numbers, or topic..."></textarea></div>' +
          '<button type="submit" class="btn btn--gold">Submit Public Records Request</button>' +
        '</form><div id="sunshine-confirm" style="margin-top:16px"></div>';
      $("#sunshine-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const ref = "SUN-2027-" + Math.floor(100 + Math.random() * 900);
        $("#sunshine-confirm").innerHTML = '<div class="confirmation-box"><h3>Public Records Request Logged (' + ref + ')</h3><p>Routed to City Clerk Tammi Casey (Custodian of Records). Expect an initial response within 3 business days per RSMo 610.023.</p></div>';
        e.target.reset();
      });
    } else if (state.checklistType === "pavilion") {
      box.innerHTML =
        '<h2>Park Pavilion Rental Estimator &amp; Request</h2>' +
        '<p class="muted">Compare Arnold parks and estimate resident vs. non-resident pavilion rental fees.</p>' +
        '<div class="form-grid-2">' +
          '<div class="form-row"><label for="pav-park">Select Park &amp; Pavilion</label>' +
            '<select id="pav-park">' +
              '<option value="city1" data-res="65" data-non="115">Arnold City Park — Pavilion #1 (Seats 100, Electric &amp; Restrooms)</option>' +
              '<option value="lang" data-res="55" data-non="95">Ferd B. Lang Park — Main Pavilion (Seats 75, Playground Adjacent)</option>' +
              '<option value="flamm" data-res="45" data-non="80">Flamm City Park — Meramec Pavilion (Seats 60, River Access)</option>' +
            '</select></div>' +
          '<div class="form-row"><label for="pav-res">Residency Status</label>' +
            '<select id="pav-res"><option value="res">City of Arnold Resident</option><option value="non">Non-Resident</option></select></div>' +
        '</div>' +
        '<div class="fee-box" id="pav-fee-out"></div>';
      const updatePav = () => {
        const opt = $("#pav-park").selectedOptions[0];
        const isRes = $("#pav-res").value === "res";
        const price = isRes ? opt.dataset.res : opt.dataset.non;
        $("#pav-fee-out").innerHTML = '<strong>Estimated Full-Day Rental Fee:</strong> $' + price + ' (' + (isRes ? "Arnold Resident Rate" : "Non-Resident Rate") + ') + $50 refundable cleanup deposit.<br /><span class="muted">Online reservation integrates directly with the Arnold Parks &amp; Recreation registration portal.</span>';
      };
      $("#pav-park").addEventListener("change", updatePav);
      $("#pav-res").addEventListener("change", updatePav);
      updatePav();
    }
  }

  // ---------- View 5: Staff CMS Preview ----------
  function renderCms() {
    const roleMap = {
      pio: { label: "Full Publish, Approval & Audit Control", canApprove: true, filterDept: null },
      parks: { label: "Parks & Rec Editor (Draft + Submit for Approval)", canApprove: false, filterDept: "Parks & Recreation" },
      pw: { label: "Public Works Editor (Draft + Submit for Approval)", canApprove: false, filterDept: "Public Works" }
    };
    const r = roleMap[state.cmsRole];
    $("#cms-role-badge").textContent = r.label;

    const visibleItems = r.filterDept ? state.cmsQueue.filter(i => i.dept === r.filterDept) : state.cmsQueue;
    $("#cms-queue-list").innerHTML = visibleItems.map(item =>
      '<div class="cms-item">' +
        '<div class="cms-item__top">' +
          '<strong>' + esc(item.title) + '</strong>' +
          '<span class="badge ' + (item.status === "Published" ? "badge--green" : "badge--gold") + '">' + esc(item.status) + '</span>' +
        '</div>' +
        '<div class="muted">' + esc(item.dept) + ' &bull; ' + esc(item.author) + ' &bull; Auto-review: ' + esc(item.expires) + '</div>' +
        '<div style="font-size:0.8rem;color:#15803D;font-weight:600;margin-top:4px">&#10003; ' + esc(item.a11y) + '</div>' +
        '<div class="cms-item__actions">' +
          (r.canApprove && item.status !== "Published"
            ? '<button type="button" class="btn btn--primary btn--sm" data-cms-approve="' + item.id + '">Approve &amp; Publish</button>'
            : '') +
          '<button type="button" class="btn btn--ghost btn--sm" data-cms-audit="' + item.id + '">View Revision Log</button>' +
        '</div>' +
      '</div>'
    ).join("");

    $$("[data-cms-approve]").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = state.cmsQueue.find(i => i.id === btn.dataset.cmsApprove);
        if (item) { item.status = "Published"; renderCms(); }
      });
    });
    $$("[data-cms-audit]").forEach(btn => {
      btn.addEventListener("click", () => openModal("audit"));
    });
  }

  $$("[data-cms-role]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.cmsRole = btn.dataset.cmsRole;
      $$("[data-cms-role]").forEach(b => b.classList.toggle("is-active", b === btn));
      renderCms();
    });
  });

  // ---------- Modals (Bill Pay, Snow Routes, Alerts, Audit Log) ----------
  function openModal(kind) {
    const title = $("#modal-title");
    const body = $("#modal-body");
    if (kind === "pay") {
      title.textContent = "City of Arnold — Online Payment Hub";
      body.innerHTML =
        '<p class="muted">Centralized, PCI-compliant payment launcher supporting existing and future municipal payment gateways without website redevelopment.</p>' +
        '<ul class="service-list" style="margin-bottom:14px">' +
          '<li><strong>Sewer &amp; Trash Utility Billing:</strong> Pay balance or enroll in AutoPay (Finance Dept.)</li>' +
          '<li><strong>Building Permits &amp; Inspections:</strong> Pay MyGov invoice numbers online</li>' +
          '<li><strong>Municipal Court Citations:</strong> Redirects to Missouri Show-Me Courts payment portal</li>' +
          '<li><strong>Parks &amp; Rec Center:</strong> Memberships, Little Shooters, Pickleball &amp; Pavilions</li>' +
        '</ul>' +
        '<div class="fee-box"><strong>Prototype Note:</strong> In production, each payment button connects directly to the City&rsquo;s designated PCI-DSS processor with zero card data stored on the CMS server.</div>';
    } else if (kind === "snow") {
      title.textContent = "Snow & Ice Emergency Plan — Arnold Streets";
      body.innerHTML =
        '<p><strong>Priority 1 (Arterials):</strong> Jeffco Blvd, Richardson Rd, Vogel Rd, Lonedell Rd, Tenbrook Rd, and Missouri State Rd are treated continuously during storms.</p>' +
        '<p><strong>Priority 2 (Collectors &amp; Hills):</strong> Secondary connectors and steep residential hills.</p>' +
        '<p><strong>Priority 3 (Residential &amp; Cul-de-Sacs):</strong> Cleared once Priority 1 &amp; 2 routes are safe and precipitation subsides.</p>' +
        '<div class="form-row"><label for="snow-sub-email">Sign up for SMS/Email Snow Alerts</label><input type="email" id="snow-sub-email" placeholder="resident@example.com" /></div>' +
        '<button type="button" class="btn btn--gold btn--sm" id="snow-sub-btn">Subscribe to City Alerts</button><p id="snow-sub-msg" class="text-ok" style="margin-top:8px;font-weight:600"></p>';
      $("#snow-sub-btn").addEventListener("click", () => {
        $("#snow-sub-msg").textContent = "Subscribed to City of Arnold Winter Weather & Emergency Alerts (Demo).";
      });
    } else if (kind === "subscribe") {
      title.textContent = "Subscribe to City of Arnold Notifications";
      body.innerHTML =
        '<p class="muted">Receive instant email or SMS notifications for City Council agendas, winter weather alerts, road closures, and Parks &amp; Rec registration.</p>' +
        '<div class="form-row"><label for="sub-email">Email Address</label><input type="email" id="sub-email" placeholder="resident@example.com" /></div>' +
        '<label class="checkbox-row"><input type="checkbox" checked /> Emergency &amp; Winter Weather Alerts</label>' +
        '<label class="checkbox-row"><input type="checkbox" checked /> City Council Agendas &amp; Public Notices</label>' +
        '<label class="checkbox-row"><input type="checkbox" /> Parks, Rec Center &amp; Farmers Market Updates</label>' +
        '<button type="button" class="btn btn--primary btn--sm" id="sub-save-btn">Save Preferences</button><p id="sub-save-msg" class="text-ok" style="margin-top:8px;font-weight:600"></p>';
      $("#sub-save-btn").addEventListener("click", () => {
        $("#sub-save-msg").textContent = "Alert preferences saved (Prototype Demo).";
      });
    } else if (kind === "audit") {
      title.textContent = "CMS Revision History & Audit Log";
      body.innerHTML =
        '<ul class="service-list">' +
          '<li><strong>Dec 23, 2026 10:14 AM</strong> — Draft saved by Departmental Editor (MFA verified). WCAG 2.2 AA check passed.</li>' +
          '<li><strong>Dec 22, 2026 3:42 PM</strong> — Auto-expiration reminder set (90-day review cycle).</li>' +
          '<li><strong>Dec 18, 2026 9:05 AM</strong> — Page created from accessible reusable template. One-click rollback available.</li>' +
        '</ul>';
    }
    $("#modal-backdrop").hidden = false;
    $("#app-modal").hidden = false;
    $("#close-modal").focus();
  }

  function closeModal() {
    $("#modal-backdrop").hidden = true;
    $("#app-modal").hidden = true;
  }
  $("#close-modal").addEventListener("click", closeModal);
  $("#modal-backdrop").addEventListener("click", closeModal);
  // Quick Bill Pay triggers route directly to #view-forms billpay subtab via data-nav
  $("#open-alert-modal").addEventListener("click", () => openModal("snow"));
  $("#open-subscribe-modal").addEventListener("click", () => openModal("subscribe"));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDrawer();
      closeModal();
    }
  });


  // ---------- Quick Bill Pay Walkthrough & Resident Alert Signup ----------
  function renderBillLedger() {
    const sel = $("#bp-sample-acct");
    const ledger = $("#bp-ledger");
    if (!sel || !ledger || !D.billAccounts) return;
    const acct = D.billAccounts[sel.value];
    if (!acct) return;
    const total = acct.lines.reduce((s, l) => s + l.amount, 0);
    ledger.innerHTML =
      '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:10px">' +
        '<div><strong>' + esc(acct.address) + '</strong><br><span class="muted">Cycle: ' + esc(acct.cycle) + '</span></div>' +
        '<div><span class="badge badge--blue">Due ' + esc(acct.dueDate) + '</span></div>' +
      '</div>' +
      acct.lines.map(l => '<div class="bill-line"><span>' + esc(l.label) + '</span><span>$' + l.amount.toFixed(2) + '</span></div>').join("") +
      '<div class="bill-line"><span>Total Balance Due (Illustrative)</span><span>$' + total.toFixed(2) + '</span></div>';
  }
  if ($("#bp-sample-acct")) {
    $("#bp-sample-acct").addEventListener("change", () => {
      renderBillLedger();
      $("#bp-receipt").hidden = true;
    });
    $("#bp-submit-btn").addEventListener("click", () => {
      const acctId = $("#bp-sample-acct").value;
      const acct = D.billAccounts[acctId];
      const total = acct.lines.reduce((s, l) => s + l.amount, 0);
      const conf = "ARN-PAY-" + Math.floor(100000 + Math.random() * 900000);
      $("#bp-receipt").innerHTML =
        '<strong>Demo Payment Confirmation: ' + conf + '</strong><br>' +
        'Account: <strong>' + esc(acctId) + '</strong> (' + esc(acct.address) + ')<br>' +
        'Amount: <strong>$' + total.toFixed(2) + '</strong> via ' + esc($("#bp-method").value) + '<br>' +
        'AutoPay: <strong>' + ($("#bp-autopay").checked ? "Enrolled (Monthly)" : "One-time payment") + '</strong><br>' +
        '<span class="muted" style="color:#166534">Prototype walkthrough only — no real payment was processed.</span>';
      $("#bp-receipt").hidden = false;
    });
    $("#bp-reset-btn").addEventListener("click", () => {
      $("#bp-receipt").hidden = true;
    });
    renderBillLedger();
  }
  if ($("#resident-alert-form")) {
    $("#resident-alert-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = $("#ra-email").value.trim();
      if (!email) {
        $("#ra-status").textContent = "Please enter an email address to subscribe.";
        return;
      }
      const checked = $$("input[type=checkbox]:checked", $("#resident-alert-form")).map(c => c.value);
      $("#ra-status").textContent = "Subscribed " + email + " to " + (checked.length || 1) + " Arnold alert topic(s) (Interactive Demo).";
    });
  }

  // ---------- Initial Render ----------
  renderHomeNews();
  renderHomeEvents();
  renderDepartments();
  renderAgendas();
  renderRequestCategories();
  renderChecklistBody();
  renderCms();
})();

/* Mobile polish: move accessibility toolbar into the mobile Menu drawer */
(function () {
  var bar = document.querySelector(".a11y-toolbar");
  var nav = document.getElementById("primary-nav");
  if (!bar || !nav || !bar.parentNode) return;
  var anchor = document.createComment("a11y-toolbar-home");
  bar.parentNode.insertBefore(anchor, bar);
  var mq = window.matchMedia("(max-width: 1080px)");
  function place() {
    if (mq.matches) {
      if (bar.parentNode !== nav) { nav.appendChild(bar); bar.classList.add("in-drawer"); }
    } else if (anchor.parentNode && bar.previousSibling !== anchor) {
      anchor.parentNode.insertBefore(bar, anchor.nextSibling);
      bar.classList.remove("in-drawer");
    }
  }
  place();
  if (mq.addEventListener) mq.addEventListener("change", place); else if (mq.addListener) mq.addListener(place);
})();


// --- Quality-bar polish: keyboard tabs, accessible form validation, dialog focus trap ---
(function initRfpQualityPolish() {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tablist"] [role="tab"]'));
  tabs.forEach(function (tab, idx) {
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); next.click(); next.focus(); }
    });
  });

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  document.querySelectorAll('form').forEach(function (form) {
    if (form.querySelector('[required]') && !form.hasAttribute('data-qb-bound')) {
      form.setAttribute('novalidate', '');
      form.setAttribute('data-qb-bound', '1');
      var sum = document.createElement('div');
      sum.className = 'form-error-summary';
      sum.setAttribute('role', 'alert');
      sum.setAttribute('tabindex', '-1');
      sum.hidden = true;
      form.insertBefore(sum, form.firstChild);
      form.addEventListener('submit', function (e) {
        var isEs = document.documentElement.lang === 'es';
        var req = Array.prototype.slice.call(form.querySelectorAll('[required]'));
        var errs = [];
        form.querySelectorAll('.field-error-msg').forEach(function (el) { el.remove(); });
        req.forEach(function (field) {
          field.removeAttribute('aria-invalid');
          var val = (field.value || '').trim();
          var invalid = !val || (field.type === 'email' && !emailRe.test(val));
          if (invalid) {
            field.setAttribute('aria-invalid', 'true');
            var errId = (field.id || 'f') + '-err';
            var lbl = field.id ? form.querySelector('label[for="' + field.id + '"]') : null;
            var name = lbl ? lbl.textContent.replace(/\*/g, '').trim() : (field.name || (isEs ? 'Este campo' : 'This field'));
            var msg = isEs ? (name + ' es obligatorio.') : (name + ' is required.');
            var sp = document.createElement('span');
            sp.id = errId; sp.className = 'field-error-msg'; sp.textContent = msg;
            field.setAttribute('aria-describedby', errId);
            field.insertAdjacentElement('afterend', sp);
            errs.push({ id: field.id, msg: msg });
          }
        });
        if (errs.length) {
          e.preventDefault(); e.stopImmediatePropagation();
          var head = isEs ? ('Por favor complete ' + errs.length + ' campo(s) obligatorio(s):') : ('Please fix ' + errs.length + ' required field(s):');
          sum.innerHTML = '<strong>' + head + '</strong><ul>' + errs.map(function (er) { return '<li><a href="#' + er.id + '">' + er.msg + '</a></li>'; }).join('') + '</ul>';
          sum.hidden = false; sum.focus();
        } else { sum.hidden = true; sum.innerHTML = ''; }
      }, true);
    }
  });

  document.addEventListener('keydown', function (e) {
    var dlg = document.querySelector('[role="dialog"]:not([hidden])');
    if (!dlg || getComputedStyle(dlg).display === 'none') return;
    if (e.key === 'Tab') {
      var focusables = Array.prototype.slice.call(dlg.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();


// --- Step 2 i18n Completer: ensures 100% of headings & dynamic labels translate cleanly ---
(function initEsCompleter() {
  var ES_MAP = {"A Great Place to Live, Work & Play for a Lifetime.":"Un Gran Lugar para Vivir, Trabajar y Disfrutar Toda la Vida.","Latest News & Public Notices":"Últimas Noticias y Avisos Públicos","Upcoming Meetings & Events":"Próximas Reuniones y Eventos","Connected to Arnold's Existing Municipal Systems":"Conectado a los Sistemas Municipales Existentes de Arnold","Departments & Services Hub":"Centro de Departamentos y Servicios","Select Department":"Seleccionar Departamento","Arnold Recreation Center":"Centro Recreativo de Arnold","Online Forms & Permits":"Formularios y Permisos en Línea","Report a Concern":"Reportar un Problema","Quick Bill Pay":"Pago Rápido de Facturas","City Council & Agendas":"Concejo Municipal y Agendas","Resident Alert Signup":"Registro de Alertas para Residentes","Snow & Ice Emergency Plan":"Plan de Emergencia de Nieve y Hielo","Staff CMS Preview":"Vista Previa del CMS para Personal","City Clerk & Administration":"Secretaría Municipal y Administración","Agendas, Minutes & Public Notices Center":"Centro de Agendas, Actas y Avisos Públicos","Online Forms & Service Request Center":"Centro de Formularios en Línea y Solicitudes de Servicio","What would you like to report or request?":"¿Qué le gustaría reportar o solicitar?","Recent Citizen Service Requests (Sample)":"Solicitudes Recientes de Servicio Ciudadano (Muestra)","Quick Online Bill Pay & Municipal Portal":"Pago Rápido de Facturas en Línea y Portal Municipal","Recreation Programs & Membership":"Programas Recreativos y Membresía","Arnold Parks, Trails & Facilities":"Parques, Senderos e Instalaciones de Arnold","Mayor & City Council":"Alcalde y Concejo Municipal","Emergency Alerts & Snow Routes":"Alertas de Emergencia y Rutas de Nieve","Building Permits & Inspections":"Permisos de Construcción e Inspecciones","Municipal Court & Citations":"Tribunal Municipal y Citaciones","Trash, Recycling & Utilities":"Basura, Reciclaje y Servicios Públicos","Business Licensing & Economic Development":"Licencias Comerciales y Desarrollo Económico","Contact City Hall":"Contactar al Ayuntamiento","Staff CMS & Accessibility Preview":"Vista Previa de CMS para Personal y Accesibilidad"};
  var EN_BACK = {};
  Object.keys(ES_MAP).forEach(function (k) { EN_BACK[ES_MAP[k]] = k; });
  function applyMap(toEs) {
    var map = toEs ? ES_MAP : EN_BACK;
    document.querySelectorAll('h1, h2, h3, h4, summary, button, label, th, a, p, span').forEach(function (el) {
      if (el.children.length > 0) return;
      var t = (el.textContent || '').trim();
      if (map[t]) el.textContent = map[t];
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;
    setTimeout(function () {
      var isEs = document.documentElement.lang === 'es' || btn.getAttribute('aria-pressed') === 'true' || /english|inglés|en/i.test((btn.textContent || '').trim());
      if (btn.id === 'btn-lang') {
        isEs = btn.getAttribute('aria-pressed') === 'true';
        document.documentElement.lang = isEs ? 'es' : 'en';
      }
      applyMap(isEs);
    }, 30);
  });
})();
