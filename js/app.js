const LEVEL_LABEL = { ug: "Undergraduate", masters: "Master’s", phd: "PhD" };
const HOME_COUNTRIES = ["Nepal", "India", "Bangladesh", "Pakistan", "Sri Lanka", "Nigeria", "Kenya", "Ghana", "Other"];
const FUNDING_LABEL = { full: "Full funding", partial: "Partial funding" };
const LANGUAGE_LABEL = { english: "English-taught", language_year: "Language year" };
const CHECKS = [
  ["page", "Official page checked"],
  ["form", "Application form"],
  ["docs", "Academic documents"],
  ["test", "English test or waiver"],
  ["refs", "Recommendation letters"]
];
const REPORT_EMAIL = "sahgaurav33@gmail.com";

function $(id) { return document.getElementById(id); }

function reduceMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function go(href) {
  const url = new URL(href, location.href);
  if (reduceMotion()) {
    location.href = url.href;
    return;
  }
  if (document.body.classList.contains("is-leaving")) return;
  document.body.classList.add("is-leaving");
  window.setTimeout(() => { location.href = url.href; }, 160);
}

function rise(nodes) {
  if (reduceMotion()) return;
  [...nodes].forEach((el, i) => {
    el.style.setProperty("--i", String(Math.min(i, 8)));
    el.classList.add("rise");
  });
}

function pulse(el) {
  if (!el || reduceMotion()) return;
  el.classList.remove("pulse");
  void el.offsetWidth;
  el.classList.add("pulse");
}

function preferredTheme() {
  try {
    const saved = localStorage.getItem("sch-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch (e) {}
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = $("theme");
  if (btn) {
    btn.textContent = theme === "dark" ? "Light" : "Dark";
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
}

function bindChrome() {
  applyTheme(preferredTheme());
  const nav = document.querySelector(".nav-inner");
  if (nav && !$("theme")) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "theme";
    btn.className = "theme-toggle";
    nav.appendChild(btn);
    applyTheme(preferredTheme());
    btn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("sch-theme", next); } catch (e) {}
      applyTheme(next);
    });
  }
  if (!$("remind")) {
    const bar = document.createElement("div");
    bar.id = "remind";
    bar.className = "remind";
    bar.hidden = true;
    document.body.insertBefore(bar, document.querySelector("main"));
  }
}

function bindMotion() {
  if (document.body.dataset.motionBound) return;
  document.body.dataset.motionBound = "1";
  bindChrome();
  window.addEventListener("pageshow", () => {
    document.body.classList.remove("is-leaving");
  });
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash === location.hash) return;
    if (reduceMotion()) return;
    event.preventDefault();
    go(url.href);
  });
}

function todayStart() {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
}

function daysLeft(deadline) {
  if (!deadline) return NaN;
  return Math.round((new Date(deadline + "T00:00:00") - todayStart()) / 864e5);
}

function formatDate(deadline) {
  return new Date(deadline + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric"
  });
}

function isClosed(s) {
  return s.deadlineStatus === "closed" || s.fit === "ineligible" || Boolean(s.deadline && daysLeft(s.deadline) < 0);
}

function statusPill(s) {
  if (s.fit === "ineligible") return '<span class="pill closed">Restricted</span>';
  if (isClosed(s)) return '<span class="pill closed">Closed</span>';
  const d = daysLeft(s.deadline);
  if (!Number.isNaN(d)) {
    const label = d === 0 ? "Due today" : (s.deadlineStatus === "expected" ? "~" + d + " days left" : d + " days left");
    return '<span class="pill ' + (d <= 30 ? "soon" : "open") + '">' + label + "</span>";
  }
  return '<span class="pill open">See dates</span>';
}

function levelText(s) {
  return (s.levels || []).map((id) => LEVEL_LABEL[id] || id).join(" · ");
}

function fieldText(s) {
  const fields = s.fields || [];
  if (fields.includes("Any field")) return "Any field";
  return fields.slice(0, 3).join(" · ");
}

function matchesDiscipline(s, discipline) {
  if (!discipline) return true;
  const fields = s.fields || [];
  return fields.includes("Any field") || fields.includes(discipline);
}

function matchesHome(s, home) {
  if (!home || home === "Other") return true;
  if ((s.homeExclude || []).includes(home)) return false;
  const open = s.homeCountries;
  if (!open || !open.length || open.includes("*")) return true;
  return open.includes(home);
}

function matchesFunding(s, funding) {
  if (!funding) return true;
  if (funding === "full") return s.funding === "full";
  if (funding === "partial") return s.funding === "partial" || s.funding === "tuition";
  return s.funding === funding;
}

function matchesLanguage(s, language) {
  if (!language) return true;
  return s.language === language;
}

function matchesProfile(s, profile) {
  if (!profile) return false;
  if (isClosed(s)) return false;
  if (profile.level && !(s.levels || []).includes(profile.level)) return false;
  if (!matchesDiscipline(s, profile.field)) return false;
  return matchesHome(s, profile.home);
}

function profileActive(profile) {
  return Boolean(profile && (profile.home || profile.level || profile.field));
}

function checklistState(state) {
  return (state && state.checks) || {};
}

function checklistDone(state) {
  const checks = checklistState(state);
  return CHECKS.filter(([id]) => checks[id]).length;
}

function sortScholarships(list, sort) {
  const copy = list.slice();
  copy.sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "country") return a.countryCode.localeCompare(b.countryCode) || a.name.localeCompare(b.name);
    const ca = isClosed(a), cb = isClosed(b);
    if (ca !== cb) return ca ? 1 : -1;
    return (a.deadline || "9999").localeCompare(b.deadline || "9999") || a.name.localeCompare(b.name);
  });
  return copy;
}

function emptyBrowseMessage(filters) {
  const bits = [];
  if (filters.level) bits.push(LEVEL_LABEL[filters.level] || filters.level);
  if (filters.field) bits.push(filters.field);
  if (filters.country) bits.push(filters.country);
  if (filters.home) bits.push("applicants from " + filters.home);
  if (filters.funding) bits.push(FUNDING_LABEL[filters.funding] || filters.funding);
  if (filters.language) bits.push(LANGUAGE_LABEL[filters.language] || filters.language);
  if (filters.q) bits.push("“" + filters.q + "”");
  if (!bits.length) return "Nothing matches these filters. Try clearing search or showing closed awards.";
  return "No scholarships match " + bits.join(" · ") + ". Try a wider filter.";
}

async function loadData() {
  try {
    const res = await fetch("./scholarships.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("bad status");
    return await res.json();
  } catch (err) {
    if (window.SCHOLARSHIP_DATA) return window.SCHOLARSHIP_DATA;
    throw err;
  }
}

function storage() {
  try { return JSON.parse(localStorage.getItem("sch") || "{}"); } catch (e) { return {}; }
}

function saveStorage(data) {
  try { localStorage.setItem("sch", JSON.stringify(data)); } catch (e) {}
}

function homePref() {
  try { return localStorage.getItem("sch-home") || ""; } catch (e) { return ""; }
}

function saveHomePref(value) {
  try { localStorage.setItem("sch-home", value || ""); } catch (e) {}
}

function profilePref() {
  try {
    const saved = JSON.parse(localStorage.getItem("sch-profile") || "{}");
    return {
      home: saved.home || homePref() || "",
      level: saved.level || "",
      field: saved.field || ""
    };
  } catch (e) {
    return { home: homePref() || "", level: "", field: "" };
  }
}

function saveProfilePref(profile) {
  const next = {
    home: (profile && profile.home) || "",
    level: (profile && profile.level) || "",
    field: (profile && profile.field) || ""
  };
  try { localStorage.setItem("sch-profile", JSON.stringify(next)); } catch (e) {}
  saveHomePref(next.home);
  return next;
}

function profileQuery(profile) {
  const params = new URLSearchParams();
  if (profile.home) params.set("home", profile.home);
  if (profile.level) params.set("level", profile.level);
  if (profile.field) params.set("field", profile.field);
  return params.toString();
}

function profileNote(profile) {
  const bits = [];
  if (profile.level) bits.push(LEVEL_LABEL[profile.level] || profile.level);
  if (profile.field) bits.push(profile.field);
  if (profile.home) bits.push("from " + profile.home);
  return bits.length ? "Open awards for " + bits.join(" · ") + "." : "";
}

function setUpdated(meta) {
  const el = $("updated");
  if (!el || !meta || !meta.lastUpdated) return;
  el.textContent = "Last checked " + new Date(meta.lastUpdated).toLocaleString("en-GB", {
    dateStyle: "medium", timeStyle: "short"
  });
}

function rowHtml(s) {
  return '<a class="row" href="scholarship.html?id=' + encodeURIComponent(s.id) + '">' +
    "<div><h3>" + s.name + "</h3><div class=\"meta\">" +
    s.location + " · " + levelText(s) + " · " + fieldText(s) +
    "</div></div>" + statusPill(s) + "</a>";
}

function checklistHtml(id, state) {
  const checks = checklistState(state);
  const done = checklistDone(state);
  return '<div class="checklist" data-id="' + id + '">' +
    '<p class="check-progress">' + done + " of " + CHECKS.length + " ready</p>" +
    CHECKS.map(([key, label]) =>
      '<label class="check"><input type="checkbox" data-check="' + key + '"' + (checks[key] ? " checked" : "") + "> " + label + "</label>"
    ).join("") +
    "</div>";
}

function savedItemHtml(s, state) {
  return '<article class="saved-item">' + rowHtml(s) + checklistHtml(s.id, state) + "</article>";
}

function bindChecklist(root) {
  if (!root || root.dataset.checkBound) return;
  root.dataset.checkBound = "1";
  root.addEventListener("change", (event) => {
    const input = event.target.closest("input[data-check]");
    if (!input) return;
    const box = input.closest(".checklist");
    if (!box) return;
    const id = box.dataset.id;
    const next = storage();
    next[id] = next[id] || {};
    next[id].checks = next[id].checks || {};
    next[id].checks[input.dataset.check] = input.checked;
    saveStorage(next);
    const progress = box.querySelector(".check-progress");
    if (progress) progress.textContent = checklistDone(next[id]) + " of " + CHECKS.length + " ready";
  });
}

function fillSelect(select, values, placeholder) {
  if (!select) return;
  select.innerHTML = '<option value="">' + placeholder + "</option>";
  values.forEach((v) => {
    const o = document.createElement("option");
    if (typeof v === "string") { o.value = v; o.textContent = v; }
    else { o.value = v.id; o.textContent = v.label; }
    select.appendChild(o);
  });
}

function query() {
  return new URLSearchParams(location.search);
}

function browseParams() {
  const params = new URLSearchParams();
  const q = $("q") && $("q").value.trim();
  if (q) params.set("q", q);
  if ($("level") && $("level").value) params.set("level", $("level").value);
  if ($("field") && $("field").value) params.set("field", $("field").value);
  if ($("country") && $("country").value) params.set("country", $("country").value);
  if ($("home") && $("home").value) params.set("home", $("home").value);
  if ($("funding") && $("funding").value) params.set("funding", $("funding").value);
  if ($("language") && $("language").value) params.set("lang", $("language").value);
  if ($("sort") && $("sort").value && $("sort").value !== "deadline") params.set("sort", $("sort").value);
  if ($("hc") && !$("hc").checked) params.set("closed", "1");
  return params;
}

function syncBrowseUrl() {
  const params = browseParams();
  const next = "browse.html" + (params.toString() ? "?" + params.toString() : "");
  history.replaceState(null, "", next);
}

function icsText(s) {
  const day = String(s.deadline || "").replace(/-/g, "");
  const safe = (value) => String(value || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Scholar//EN",
    "BEGIN:VEVENT",
    "UID:" + s.id + "@scholar",
    "DTSTAMP:" + day + "T000000Z",
    "DTSTART;VALUE=DATE:" + day,
    "SUMMARY:" + safe(s.name + " deadline"),
    "DESCRIPTION:" + safe((s.deadlineStatus === "expected" ? "Expected date. " : "Confirmed date. ") + "Confirm on the official page: " + s.officialUrl),
    "URL:" + s.officialUrl,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
}

function downloadIcs(s) {
  const blob = new Blob([icsText(s)], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = s.id + "-deadline.ics";
  a.click();
  URL.revokeObjectURL(a.href);
}

function reportHref(s) {
  const subject = encodeURIComponent("Scholarship date check: " + s.name);
  const body = encodeURIComponent("Scholarship: " + s.name + "\nId: " + s.id + "\nListed deadline: " + (s.deadline || "none") + "\nWhat looks wrong:\n");
  return "mailto:" + REPORT_EMAIL + "?subject=" + subject + "&body=" + body;
}

function deadlineCaption(s) {
  if (isClosed(s)) return s.deadlineNote || "Closed this cycle";
  const kind = s.deadlineStatus === "confirmed" ? "Confirmed" : (s.deadline ? "Expected" : "Date varies");
  const date = s.deadline ? formatDate(s.deadline) : "";
  return kind + (date ? " · " + date : "") + (s.deadlineNote ? " · " + s.deadlineNote : "");
}

function showReminders(data) {
  const bar = $("remind");
  if (!bar) return;
  const saved = storage();
  const soon = data.scholarships.filter((s) => {
    const state = saved[s.id] || {};
    if (!state.s && !state.a) return false;
    const d = daysLeft(s.deadline);
    return !isClosed(s) && !Number.isNaN(d) && d >= 0 && d <= 7;
  }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  if (!soon.length) {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }
  const first = soon[0];
  const days = daysLeft(first.deadline);
  bar.hidden = false;
  bar.innerHTML = "<div class=\"wrap remind-inner\"><p><b>" + soon.length + (soon.length === 1 ? " saved deadline" : " saved deadlines") +
    " within 7 days.</b> " + first.name + (days === 0 ? " is due today." : " is due in " + days + " days.") +
    "</p><div class=\"remind-actions\"><a class=\"btn ghost\" href=\"saved.html\">Open saved</a>" +
    "<button class=\"btn\" type=\"button\" id=\"remind-notify\">Notify me</button></div></div>";
  $("remind-notify").onclick = async () => {
    if (!("Notification" in window)) {
      $("remind-notify").textContent = "Notifications unavailable";
      return;
    }
    const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permission !== "granted") {
      $("remind-notify").textContent = "Notifications blocked";
      return;
    }
    notifySoon(soon);
    $("remind-notify").textContent = "Reminder set";
  };
  if ("Notification" in window && Notification.permission === "granted") notifySoon(soon);
}

function notifySoon(list) {
  const today = new Date().toISOString().slice(0, 10);
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem("sch-notified") || "{}"); } catch (e) {}
  list.forEach((s) => {
    if (seen[s.id] === today) return;
    const d = daysLeft(s.deadline);
    new Notification(s.name, {
      body: d === 0 ? "Deadline is today. Confirm it on the official page." : "Deadline in " + d + " days. Confirm it on the official page."
    });
    seen[s.id] = today;
  });
  try { localStorage.setItem("sch-notified", JSON.stringify(seen)); } catch (e) {}
}

function fillProfileControls(data, profile) {
  fillSelect($("home"), HOME_COUNTRIES, "Any nationality");
  fillSelect($("level"), data.meta.levels || [], "All levels");
  fillSelect($("field"), (data.meta.disciplines || []).filter((d) => d !== "Any field"), "All fields");
  if ($("home")) $("home").value = profile.home || "";
  if ($("level")) $("level").value = profile.level || "";
  if ($("field")) $("field").value = profile.field || "";
}

function renderForYou(data, profile) {
  const section = $("for-you-section");
  if (!section) return;
  if (!profileActive(profile)) {
    section.hidden = true;
    return;
  }
  const list = sortScholarships(data.scholarships.filter((s) => matchesProfile(s, profile)), "deadline");
  section.hidden = false;
  if ($("for-you-note")) $("for-you-note").textContent = profileNote(profile);
  $("for-you").innerHTML = list.length
    ? list.slice(0, 6).map(rowHtml).join("")
    : '<div class="empty">No open scholarships match this search. Try a wider field or level.</div>';
  if ($("for-you-more")) {
    const query = profileQuery(profile);
    $("for-you-more").href = "browse.html" + (query ? "?" + query : "");
    $("for-you-more").hidden = !list.length;
  }
  rise($("for-you").children);
}

async function bootHome() {
  bindMotion();
  if ($("soon")) $("soon").innerHTML = '<div class="empty">Loading scholarships…</div>';
  const data = await loadData();
  setUpdated(data.meta);
  showReminders(data);
  let profile = profilePref();
  fillProfileControls(data, profile);
  renderForYou(data, profile);
  ["home", "level", "field"].forEach((id) => {
    if (!$(id)) return;
    $(id).addEventListener("change", () => {
      profile = saveProfilePref({
        home: $("home").value,
        level: $("level").value,
        field: $("field").value
      });
      renderForYou(data, profile);
    });
  });
  const open = data.scholarships
    .filter((s) => !isClosed(s) && s.deadline)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 6);
  $("soon").innerHTML = open.length ? open.map(rowHtml).join("") : '<div class="empty">No upcoming deadlines right now.</div>';
  rise($("soon").children);
  $("home-search").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("q").value.trim();
    const params = new URLSearchParams(profileQuery(profilePref()));
    if (q) params.set("q", q);
    go("browse.html" + (params.toString() ? "?" + params.toString() : ""));
  });
}

async function bootBrowse() {
  bindMotion();
  if ($("list")) $("list").innerHTML = '<div class="empty">Loading scholarships…</div>';
  if ($("count")) $("count").textContent = "Loading…";
  const data = await loadData();
  setUpdated(data.meta);
  showReminders(data);
  const params = query();
  fillSelect($("level"), data.meta.levels || [], "All levels");
  fillSelect($("field"), (data.meta.disciplines || []).filter((d) => d !== "Any field"), "All fields");
  fillSelect($("country"), [...new Set(data.scholarships.map((s) => s.countryCode))].sort(), "All countries");
  fillSelect($("home"), HOME_COUNTRIES, "Any nationality");
  if ($("funding")) {
    $("funding").innerHTML = '<option value="">Any funding</option><option value="full">Full funding</option><option value="partial">Partial funding</option>';
  }
  if ($("language")) {
    $("language").innerHTML = '<option value="">Any language</option><option value="english">English-taught</option><option value="language_year">Language year</option>';
  }
  if ($("sort")) {
    $("sort").innerHTML = '<option value="deadline">Sort by deadline</option><option value="name">Sort by name</option><option value="country">Sort by country</option>';
  }
  if (params.get("q")) $("q").value = params.get("q");
  if (params.get("level")) $("level").value = params.get("level");
  if (params.get("field")) $("field").value = params.get("field");
  if (params.get("country")) $("country").value = params.get("country");
  if (params.get("home")) $("home").value = params.get("home");
  else if (homePref()) $("home").value = homePref();
  if (params.get("funding") && $("funding")) $("funding").value = params.get("funding");
  if (params.get("lang") && $("language")) $("language").value = params.get("lang");
  if (params.get("sort")) $("sort").value = params.get("sort");
  if (params.get("closed") === "1") $("hc").checked = false;

  function render(animate) {
    const filters = {
      q: $("q").value.trim(),
      level: $("level").value,
      field: $("field").value,
      country: $("country").value,
      home: $("home").value,
      funding: $("funding") ? $("funding").value : "",
      language: $("language") ? $("language").value : "",
      sort: $("sort").value || "deadline",
      hideClosed: $("hc").checked
    };
    saveHomePref(filters.home);
    const q = filters.q.toLowerCase();
    let list = data.scholarships.filter((s) => {
      const hay = [s.name, s.location, s.countryCode, s.whoFor, s.eligibility, (s.fields || []).join(" "), levelText(s)].join(" ").toLowerCase();
      return (!q || hay.includes(q))
        && (!filters.level || (s.levels || []).includes(filters.level))
        && matchesDiscipline(s, filters.field)
        && (!filters.country || s.countryCode === filters.country)
        && matchesHome(s, filters.home)
        && matchesFunding(s, filters.funding)
        && matchesLanguage(s, filters.language)
        && (!filters.hideClosed || !isClosed(s));
    });
    list = sortScholarships(list, filters.sort);
    $("count").textContent = list.length + (list.length === 1 ? " scholarship" : " scholarships");
    $("list").innerHTML = list.length ? list.map(rowHtml).join("") : '<div class="empty">' + emptyBrowseMessage(filters) + "</div>";
    syncBrowseUrl();
    if ($("list").dataset.ready) {
      $("list").classList.remove("list-swap");
      void $("list").offsetWidth;
      if (animate && !reduceMotion()) $("list").classList.add("list-swap");
    } else {
      rise($("list").children);
      $("list").dataset.ready = "1";
    }
  }

  if ($("q")) $("q").addEventListener("input", () => render(false));
  ["level", "field", "country", "home", "funding", "language", "sort", "hc"].forEach((id) => {
    if (!$(id)) return;
    $(id).addEventListener("change", () => render(true));
  });
  if ($("share")) {
    $("share").onclick = async () => {
      syncBrowseUrl();
      const url = location.href;
      try {
        await navigator.clipboard.writeText(url);
        $("share").textContent = "Link copied";
      } catch (e) {
        $("share").textContent = "Copy this page link";
      }
      pulse($("share"));
    };
  }
  render(false);
}

async function bootDetail() {
  bindMotion();
  if ($("detail")) $("detail").innerHTML = '<div class="empty">Loading scholarship…</div>';
  const data = await loadData();
  setUpdated(data.meta);
  showReminders(data);
  const id = query().get("id");
  const s = data.scholarships.find((item) => item.id === id);
  if (!s) {
    $("detail").innerHTML = '<div class="empty">Scholarship not found. <a href="browse.html">Browse all</a></div>';
    rise($("detail").children);
    return;
  }
  document.title = s.name + " · Scholar";
  const saved = storage();
  const state = saved[s.id] || {};
  const canCalendar = Boolean(s.deadline) && !isClosed(s);
  $("detail").innerHTML =
    '<div><p class="eyebrow">' + s.countryCode + "</p><h1>" + s.name + "</h1>" +
    '<p class="kicker">' + s.location + " · " + levelText(s) + "</p>" +
    '<div class="facts">' +
    '<div class="fact"><b>Deadline</b>' + deadlineCaption(s) + "</div>" +
    '<div class="fact"><b>Funding</b>' + s.tuition + "</div>" +
    '<div class="fact"><b>Who it is for</b>' + (s.whoFor || s.eligibility) + "</div>" +
    '<div class="fact"><b>Fields</b>' + (s.fields || []).join(" · ") + "</div>" +
    "</div>" +
    '<div class="prose"><p>' + s.eligibility + "</p><p>" + s.notes + "</p><p><b>After study. </b>" + (s.afterStudy || s.afterMasters || "") + "</p>" +
    "<p class=\"muted\">Hostel / food: " + s.hostelFood + " · Allowance: " + s.allowance + " · Intake: " + s.intake + "</p></div></div>" +
    '<aside class="side">' + statusPill(s) +
    '<p class="muted" style="margin:12px 0 0">Confirm every date on the official page before you apply.</p>' +
    '<a class="btn" href="' + s.officialUrl + '" target="_blank" rel="noopener">Official page</a>' +
    (s.applyUrl ? '<a class="btn ghost" href="' + s.applyUrl + '" target="_blank" rel="noopener">Apply</a>' : "") +
    (canCalendar ? '<button class="btn ghost" id="calendar" type="button">Add to calendar</button>' : "") +
    '<button class="btn ghost' + (state.s ? " is-on" : "") + '" id="save" type="button">' + (state.s ? "Saved" : "Save") + "</button>" +
    '<button class="btn ghost' + (state.a ? " is-on" : "") + '" id="applied" type="button">' + (state.a ? "Applied" : "Mark applied") + "</button>" +
    '<div id="detail-check">' + ((state.s || state.a) ? checklistHtml(s.id, state) : "") + "</div>" +
    '<a class="text-link" href="' + reportHref(s) + '">Report a wrong deadline</a>' +
    "</aside>";
  rise($("detail").children);
  bindChecklist($("detail-check"));
  if ($("calendar")) $("calendar").onclick = () => downloadIcs(s);
  function refreshChecklist() {
    const current = storage()[s.id] || {};
    $("detail-check").innerHTML = (current.s || current.a) ? checklistHtml(s.id, current) : "";
  }
  $("save").onclick = () => {
    const next = storage();
    next[s.id] = next[s.id] || {};
    next[s.id].s = !next[s.id].s;
    saveStorage(next);
    $("save").textContent = next[s.id].s ? "Saved" : "Save";
    $("save").classList.toggle("is-on", Boolean(next[s.id].s));
    pulse($("save"));
    refreshChecklist();
    showReminders(data);
  };
  $("applied").onclick = () => {
    const next = storage();
    next[s.id] = next[s.id] || {};
    next[s.id].a = !next[s.id].a;
    saveStorage(next);
    $("applied").textContent = next[s.id].a ? "Applied" : "Mark applied";
    $("applied").classList.toggle("is-on", Boolean(next[s.id].a));
    pulse($("applied"));
    refreshChecklist();
    showReminders(data);
  };
}

function groupHtml(title, list, emptyText, saved) {
  return '<section class="saved-group"><h2>' + title + "</h2>" +
    (list.length ? '<div class="list">' + list.map((s) => savedItemHtml(s, saved[s.id] || {})).join("") + "</div>" : '<div class="empty">' + emptyText + "</div>") +
    "</section>";
}

async function bootSaved() {
  bindMotion();
  if ($("saved-groups")) $("saved-groups").innerHTML = '<div class="empty">Loading saved scholarships…</div>';
  const data = await loadData();
  setUpdated(data.meta);
  showReminders(data);
  const saved = storage();
  const applied = sortScholarships(data.scholarships.filter((s) => (saved[s.id] || {}).a), "deadline");
  const onlySaved = sortScholarships(data.scholarships.filter((s) => (saved[s.id] || {}).s && !(saved[s.id] || {}).a), "deadline");
  if (!applied.length && !onlySaved.length) {
    $("saved-groups").innerHTML = '<div class="empty">Nothing saved yet. Open a scholarship and tap Save.</div>';
  } else {
    $("saved-groups").innerHTML =
      groupHtml("Applied", applied, "No applications marked yet.", saved) +
      groupHtml("Saved", onlySaved, "No other saved scholarships.", saved);
  }
  bindChecklist($("saved-groups"));
  rise($("saved-groups").querySelectorAll(".row, .empty"));
}

async function bootAbout() {
  bindMotion();
  const data = await loadData();
  setUpdated(data.meta);
  showReminders(data);
}

window.ScholarApp = {
  daysLeft, formatDate, isClosed, statusPill, matchesDiscipline, matchesHome, matchesFunding, matchesLanguage, matchesProfile, checklistDone, sortScholarships, emptyBrowseMessage, icsText, loadData, rowHtml
};
