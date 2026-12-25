const LEVEL_LABEL = { ug: "Undergraduate", masters: "Master’s", phd: "PhD" };

function $(id) { return document.getElementById(id); }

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

async function bootHome() {
  const data = await loadData();
  setUpdated(data.meta);
  const open = data.scholarships
    .filter((s) => !isClosed(s) && s.deadline)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 6);
  $("soon").innerHTML = open.length ? open.map(rowHtml).join("") : '<div class="empty">No upcoming deadlines right now.</div>';
  $("home-search").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("q").value.trim();
    location.href = "browse.html" + (q ? "?q=" + encodeURIComponent(q) : "");
  });
}

async function bootBrowse() {
  const data = await loadData();
  setUpdated(data.meta);
  const params = query();
  fillSelect($("level"), data.meta.levels || [], "All levels");
  fillSelect($("field"), (data.meta.disciplines || []).filter((d) => d !== "Any field"), "All fields");
  fillSelect($("country"), [...new Set(data.scholarships.map((s) => s.countryCode))].sort(), "All countries");
  if (params.get("q")) $("q").value = params.get("q");
  if (params.get("level")) $("level").value = params.get("level");
  if (params.get("field")) $("field").value = params.get("field");

  function render() {
    const q = $("q").value.trim().toLowerCase();
    const level = $("level").value;
    const field = $("field").value;
    const country = $("country").value;
    const hideClosed = $("hc").checked;
    const saved = storage();
    const onlySaved = $("so") && $("so").checked;
    let list = data.scholarships.filter((s) => {
      const hay = [s.name, s.location, s.countryCode, s.whoFor, s.eligibility, (s.fields || []).join(" "), levelText(s)].join(" ").toLowerCase();
      return (!q || hay.includes(q))
        && (!level || (s.levels || []).includes(level))
        && matchesDiscipline(s, field)
        && (!country || s.countryCode === country)
        && (!hideClosed || !isClosed(s))
        && (!onlySaved || (saved[s.id] || {}).s);
    });
    list.sort((a, b) => {
      const ca = isClosed(a), cb = isClosed(b);
      if (ca !== cb) return ca ? 1 : -1;
      return (a.deadline || "9999").localeCompare(b.deadline || "9999");
    });
    $("count").textContent = list.length + (list.length === 1 ? " scholarship" : " scholarships");
    $("list").innerHTML = list.length ? list.map(rowHtml).join("") : '<div class="empty">Nothing matches these filters.</div>';
  }

  ["q", "level", "field", "country", "hc", "so"].forEach((id) => {
    if (!$(id)) return;
    $(id).addEventListener("input", render);
    $(id).addEventListener("change", render);
  });
  render();
}

async function bootDetail() {
  const data = await loadData();
  setUpdated(data.meta);
  const id = query().get("id");
  const s = data.scholarships.find((item) => item.id === id);
  if (!s) {
    $("detail").innerHTML = '<div class="empty">Scholarship not found. <a href="browse.html">Browse all</a></div>';
    return;
  }
  document.title = s.name + " · Scholar";
  const saved = storage();
  const state = saved[s.id] || {};
  const deadlineLine = isClosed(s)
    ? (s.deadlineNote || "Closed this cycle")
    : ((s.deadlineStatus === "expected" ? "Expected ~ " : "") + (s.deadline ? formatDate(s.deadline) : "") + (s.deadlineNote ? " · " + s.deadlineNote : ""));
  $("detail").innerHTML =
    '<div><p class="eyebrow">' + s.countryCode + "</p><h1>" + s.name + "</h1>" +
    '<p class="kicker">' + s.location + " · " + levelText(s) + "</p>" +
    '<div class="facts">' +
    '<div class="fact"><b>Deadline</b>' + deadlineLine + "</div>" +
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
    '<button class="btn ghost" id="save" type="button">' + (state.s ? "Saved" : "Save") + "</button>" +
    '<button class="btn ghost" id="applied" type="button">' + (state.a ? "Applied" : "Mark applied") + "</button>" +
    "</aside>";
  $("save").onclick = () => {
    const next = storage();
    next[s.id] = next[s.id] || {};
    next[s.id].s = !next[s.id].s;
    saveStorage(next);
    $("save").textContent = next[s.id].s ? "Saved" : "Save";
  };
  $("applied").onclick = () => {
    const next = storage();
    next[s.id] = next[s.id] || {};
    next[s.id].a = !next[s.id].a;
    saveStorage(next);
    $("applied").textContent = next[s.id].a ? "Applied" : "Mark applied";
  };
}

async function bootSaved() {
  const data = await loadData();
  setUpdated(data.meta);
  const saved = storage();
  const list = data.scholarships.filter((s) => (saved[s.id] || {}).s);
  $("list").innerHTML = list.length ? list.map(rowHtml).join("") : '<div class="empty">Nothing saved yet. Open a scholarship and tap Save.</div>';
}

async function bootAbout() {
  const data = await loadData();
  setUpdated(data.meta);
}

window.ScholarApp = {
  daysLeft, formatDate, isClosed, statusPill, matchesDiscipline, loadData, rowHtml
};
