const key = "steady-gate-2027-v2";
let D,
  P,
  page = "home",
  timer = null,
  remaining = 1500,
  mode = "normal",
  running = false;
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const today = () => {
    let n = new Date();
    return new Date(n - n.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  },
  fmtDate = (x) =>
    new Date(x + "T12:00:00").toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
  fresh = () => ({
    checks: {},
    confidence: {},
    revisions: [],
    pyqs: [],
    errors: [],
    mocks: [],
    sessions: [],
    settings: {
      dailyTarget: 4,
      preferred: "Flexible",
      breakMinutes: 5,
      restDay: "Sunday",
      theme: "light",
    },
    accomplishments: [],
  });
function migrateDiscreteTopicData(data) {
  const oldId = "Engineering Mathematics|Discrete Mathematics";
  const newId = "Discrete Mathematics|Discrete Mathematics";
  let changed = false;
  if (data.checks?.[oldId]) {
    data.checks[newId] = { ...data.checks[oldId], ...data.checks[newId] };
    delete data.checks[oldId];
    changed = true;
  }
  if (data.confidence?.[oldId] !== undefined) {
    data.confidence[newId] ??= data.confidence[oldId];
    delete data.confidence[oldId];
    changed = true;
  }
  for (const list of [data.sessions, data.revisions, data.pyqs, data.errors]) {
    for (const item of list || []) {
      for (const field of ["topic", "topicId"]) {
        if (item[field] === oldId) {
          item[field] = newId;
          changed = true;
        }
      }
      if (item.subject === "Engineering Mathematics" && item.topic === "Discrete Mathematics") {
        item.subject = "Discrete Mathematics";
        changed = true;
      }
    }
  }
  return changed;
}
async function init() {
  D = await (await fetch("syllabus.json")).json();
  try {
    P = JSON.parse(localStorage.getItem(key)) || fresh();
  } catch {
    P = fresh();
  }
  if (migrateDiscreteTopicData(P)) save();
  if (P.settings.theme === "dark") document.body.classList.add("dark");
  $("#theme").onclick = () => {
    document.body.classList.toggle("dark");
    P.settings.theme = document.body.classList.contains("dark")
      ? "dark"
      : "light";
    save();
  };
  $("#nav").onclick = (e) => {
    let b = e.target.closest("[data-page]");
    if (b) go(b.dataset.page);
  };
  $("#menu").onclick = () => $(".sidebar").classList.toggle("show");
  $("#content").onclick = click;
  $("#content").onchange = change;
  $("#content").onsubmit = submit;
  $("#importFile").onchange = importData;
  go("home");
}
function save() {
  localStorage.setItem(key, JSON.stringify(P));
}
function toast(s) {
  let x = $("#toast");
  x.textContent = s;
  x.classList.add("show");
  setTimeout(() => x.classList.remove("show"), 2200);
}
function go(p) {
  page = p;
  $$(".nav-item").forEach((x) =>
    x.classList.toggle("active", x.dataset.page === p),
  );
  $("#crumb").innerHTML = `YOUR STUDY SPACE <span>/</span> ${p.toUpperCase()}`;
  $(".sidebar").classList.remove("show");
  render();
}
function dayNow() {
  let d = D.days.find((x) => x.date === today() && !P.checks[x.date]?.mission);
  return d || D.days.find((x) => !P.checks[x.date]?.mission) || D.days.at(-1);
}
function allDone() {
  return D.topics.filter((t) => P.checks[t.id]?.topic).length;
}
function blockPct(i) {
  let a = D.days.filter((x) => x.block === i);
  return Math.round(
    (a.filter((x) => P.checks[x.date]?.mission).length / (a.length || 1)) * 100,
  );
}
function btn(s, a, c = "btn") {
  return `<button class="${c}" data-act="${a}">${s}</button>`;
}
function render() {
  let f = {
    home,
    syllabus,
    blocks,
    revision,
    pyq,
    mocks,
    progress,
    settings,
    focus,
    ai,
  };
  $("#content").innerHTML = f[page]();
}
function daysToGateWindow() {
  let n = new Date(today() + "T12:00:00"),
    e = new Date("2027-02-06T12:00:00");
  return Math.max(0, Math.ceil((e - n) / 86400000));
}
function todayFocus(d) {
  let topic = D.topics.find((x) => x.id === d.topicId),
    parts = (topic?.detail || "").split(/[;,]/).map((x) => x.trim()).filter(Boolean),
    first = parts[0] || topic?.name || d.focus,
    next = parts[1] || "";
  let guide = first === "Propositional logic"
    ? "Start with propositions and connectives. Build truth tables, then check equivalence and implication."
    : "Learn the key definitions and one basic rule. Work one example from memory before adding another idea.";
  return { first, next, guide };
}
function home() {
  let d = dayNow(),
    focus = todayFocus(d),
    b = D.blocks[d.block],
    pct = Math.round((allDone() / D.topics.length) * 100),
    checks = P.checks[d.date] || {},
    due = P.revisions.filter((x) => !x.done && x.date <= today()),
    qs = P.pyqs.filter((x) => x.attempted),
    acc = qs.length
      ? Math.round((qs.filter((x) => x.correct).length / qs.length) * 100)
      : null;
  return `<div class="welcome"><div><div class="eyebrow">A LITTLE PROGRESS COUNTS</div><h1>Welcome back.</h1><p>Your next step is ready. Start small and let momentum build.</p></div><div class="date-pill">${fmtDate(today())}</div></div><div class="countdown-strip"><strong>${daysToGateWindow()}</strong><span><b>days until GATE exam window</b><small>Opens Feb 6 · exact CS date/session pending</small></span></div><div class="grid hero-grid"><div class="card mission-card"><span class="tag">${d.date === today() ? "TODAY’S MISSION" : "NEXT UNFINISHED MISSION"}</span><h2>${esc(d.title)}</h2><p>${esc(d.objective)}</p><div class="today-focus"><div class="eyebrow">CATCH THIS FIRST</div><strong>${esc(focus.first)}</strong><p>${esc(focus.guide)}</p>${focus.next ? `<small>Then, if time: ${esc(focus.next)}</small>` : ""}</div><div class="mission-meta"><span>◷ ${d.minutes} min planned</span><span>◎ ${d.target} questions</span><span>▦ Block ${d.block + 1}</span></div><div class="actions">${btn("Quick start focus", "focus", "btn primary")} ${btn("Low-energy start", "lowfocus", "btn soft")} ${btn("Mission details", "mission")}</div></div><div class="side-stack"><div class="card progress-card"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div><div class="progress-copy"><h3>Syllabus progress</h3><p>${allDone()} of ${D.topics.length} topic groups complete</p><div class="bar"><i style="width:${pct}%"></i></div></div></div><div class="card"><div class="stat-row"><div class="stat"><b>${P.sessions.length}</b><span>focus sessions</span></div><div class="stat"><b>${qs.length}</b><span>questions tried</span></div><div class="stat"><b>${acc === null ? "—" : acc + "%"}</b><span>accuracy</span></div></div></div></div></div><div class="section-head"><div><h2>Today’s small steps</h2><p>Each item saves as you go. A minimum session counts.</p></div><span class="pill">${d.checklist.filter((_, i) => checks["d" + i]).length}/${d.checklist.length} done</span></div><div class="task-list">${d.checklist.map((t, i) => `<div class="task ${checks["d" + i] ? "done" : ""}"><input class="check" type="checkbox" data-day="${d.date}" data-check="d${i}" ${checks["d" + i] ? "checked" : ""}><label><div class="task-title">${esc(t)}</div><div class="task-sub">${i === 0 ? "Start with " + esc(focus.first) : i === 1 ? "Use " + d.target + " questions on " + esc(focus.first) : i === 2 ? "Recall " + esc(focus.first) + " without notes" : "Write one mistake and the next topic"}</div></label><span class="task-time">${[40, 30, 15, 10][i]} min</span></div>`).join("")}</div><div class="grid lower-grid"><div><div class="section-head"><h2>This week</h2>${btn("View plan →", "page:blocks", "link-btn")}</div><div class="card"><div class="week-strip">${D.days
    .filter((x) => x.date >= today())
    .slice(0, 7)
    .map(
      (x) =>
        `<div class="day-dot ${x.date === today() ? "today" : ""} ${P.checks[x.date]?.mission ? "complete" : ""}">${new Date(x.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2)}<b>${new Date(x.date + "T12:00:00").getDate()}</b></div>`,
    )
    .join(
      "",
    )}</div></div><div class="section-head"><h2>Current milestone</h2></div><div class="card"><b>Block ${d.block + 1} · ${esc(b.name)}</b><small class="tiny"> · Days ${b.startDay}–${b.endDay} · Next: ${esc(b.preview)}</small><div class="bar"><i style="width:${blockPct(d.block)}%"></i></div></div></div><div><div class="section-head"><h2>Coming up</h2>${btn("Revision queue →", "page:revision", "link-btn")}</div><div class="card">${
    due.length
      ? due
          .slice(0, 3)
          .map(
            (r) =>
              `<div class="block-row"><b>${esc(r.topic)}</b>${btn("Reviewed", "rev:" + r.id, "btn soft")}</div>`,
          )
          .join("")
      : '<div class="empty">No reviews due. Your queue is clear.</div>'
  }</div><div class="section-head"><h2>Kind reminder</h2></div><div class="focus-banner">Missed a day? Nothing resets. Pick up the next unfinished mission at your own pace.</div></div></div>`;
}
function syllabus() {
  return `<div class="page-title"><div><div class="eyebrow">OFFICIAL COVERAGE</div><h1>Syllabus map</h1><p>${D.topics.length} mapped topic groups. Mark progress by confidence.</p></div><span class="pill">${allDone()} / ${D.topics.length} complete</span></div><div class="banner">The supplied syllabus contains 10 CS sections. General Aptitude appears separately because the tracker prompt requests it; verify its detailed scope against the official GA syllabus. Counts use topic groups, not individual phrases.</div><div class="filters"><input class="search" id="topicSearch" placeholder="Find a topic…"><select id="subjectFilter"><option value="all">All subjects</option>${D.subjects.map((s) => `<option>${esc(s.n)}</option>`).join("")}</select></div><div id="subjectList">${D.subjects
    .map((s, si) => {
      let ts = D.topics.filter((t) => t.subject === s.n),
        done = ts.filter((t) => P.checks[t.id]?.topic).length;
      return `<section class="card subject-card ${si === 0 ? "open" : ""}" data-subject="${esc(s.n)}"><div class="subject-head" data-act="toggle"><div class="subject-icon">${String(si + 1).padStart(2, "0")}</div><div class="subject-name"><b>${esc(s.n)}</b><small>${done}/${ts.length} groups complete</small></div><div class="bar"><i style="width:${Math.round((done / ts.length) * 100)}%"></i></div><span>⌄</span></div><div class="topic-list">${ts.map((t) => `<div class="topic" data-topic="${esc((t.subject + " " + t.name + " " + t.detail).toLowerCase())}"><input class="check" type="checkbox" data-topic-check="${esc(t.id)}" ${P.checks[t.id]?.topic ? "checked" : ""}><div><b>${esc(t.name)}</b><p>${esc(t.detail)}</p></div><select class="conf" data-confidence="${esc(t.id)}">${["Not understood", "Needs revision", "Partially understood", "Understood", "Confident"].map((c) => `<option ${(P.confidence[t.id] || "Not understood") === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>`).join("")}</div></section>`;
    })
    .join(
      "",
    )}</div><div class="card"><b>Coverage report</b><p class="tiny">Total ${D.topics.length} groups · ${allDone()} completed · ${D.topics.filter((t) => ["Partially understood", "Understood"].includes(P.confidence[t.id])).length} in progress · ${D.topics.filter((t) => !P.checks[t.id]?.topic && !["Partially understood", "Understood"].includes(P.confidence[t.id])).length} pending · ${D.topics.filter((t) => !D.days.some((d) => d.topicId === t.id)).length} without a dated mission</p></div>`;
}
function blocks() {
  return `<div class="page-title"><div><div class="eyebrow">A PLAN THAT CAN FLEX</div><h1>10-day milestones</h1><p>67 days from Dec 1 to Feb 5. Sunday resets; unfinished missions stay pending.</p></div>${btn("Go to next mission", "page:home", "btn primary")}</div><div class="banner">Supplied weekly draft has weekday/date mismatches and ends Jan 30. Dates here are calendar-normalized through Feb 5. Seven blocks span all 67 days. Exam window Feb 6–21; exact CS slot pending.</div>${D.blocks
    .map((b, i) => {
      let xs = D.days.filter((x) => x.block === i);
      return `<section class="card block-card"><div class="block-header"><div><span class="eyebrow">BLOCK ${i + 1} · DAYS ${b.startDay}–${b.endDay}</span><h3>${esc(b.name)}</h3><p>${esc(b.objective)} · Practice target ${b.practiceTarget} questions · ${esc(b.revisionTarget)}</p><small class="tiny">Next: ${esc(b.preview)}</small></div><b>${blockPct(i)}%</b></div><div class="bar"><i style="width:${blockPct(i)}%"></i></div><div class="day-cards">${xs.map((d) => `<div class="day-card"><span class="eyebrow">${fmtDate(d.date)} · DAY ${D.days.indexOf(d) + 1}</span><b>${esc(d.title)}</b><small>${esc(d.focus)}${d.second ? " + " + esc(d.second) : ""}</small><div class="inline-checks">${["L", "Q", "R", "M"].map((x, j) => `<button class="dot-check ${P.checks[d.date]?.["d" + j] ? "on" : ""}" title="${["Learn", "Questions", "Recall", "Mistakes"][j]}" data-day="${d.date}" data-check="d${j}">${x}</button>`).join("")} ${btn("Open", "open:" + d.date, "link-btn")}</div></div>`).join("")}</div></section>`;
    })
    .join("")}`;
}
function revision() {
  let a = P.revisions
    .filter((x) => !x.done)
    .sort((x, y) => x.date.localeCompare(y.date));
  return `<div class="page-title"><div><div class="eyebrow">SPACED RETRIEVAL</div><h1>Revision queue</h1><p>Reviews schedule at +1, +3 and +7 days after study.</p></div></div><div class="card"><form id="revForm"><div class="form-grid"><div class="field wide"><label>Topic</label><select name="topic">${D.topics.map((t) => `<option>${esc(t.subject + " · " + t.name)}</option>`).join("")}</select></div><div class="field"><label>Study date</label><input name="date" type="date" value="${today()}"></div></div><div class="form-actions"><button class="btn primary">Schedule reviews</button></div></form></div><div class="section-head"><h2>Upcoming reviews</h2></div><div class="card">${a.length ? a.map((r) => `<div class="block-row"><div><b>${esc(r.topic)} <span class="pill">${r.interval}</span></b><small>${r.date <= today() ? "Due now" : "Due " + fmtDate(r.date)}</small></div><div>${btn("Mark reviewed", "rev:" + r.id, "btn soft")} ${btn("Remove", "revdel:" + r.id, "link-btn")}</div></div>`).join("") : '<div class="empty">Queue clear. Schedule reviews here or mark a topic complete.</div>'}</div>`;
}
function pyq() {
  let a = P.pyqs.filter((x) => x.attempted),
    ac = a.length
      ? Math.round((a.filter((x) => x.correct).length / a.length) * 100)
      : null;
  return `<div class="page-title"><div><div class="eyebrow">PRACTICE & LEARN</div><h1>PYQ and mistake log</h1><p>Accuracy counts recorded attempts only.</p></div><span class="pill">${a.length} attempts · ${ac === null ? "—" : ac + "% accuracy"}</span></div><div class="card"><h3>Log a question</h3><form id="pyqForm"><div class="form-grid"><div class="field"><label>Subject</label><select name="subject">${D.subjects.map((s) => `<option>${esc(s.n)}</option>`).join("")}</select></div><div class="field"><label>Topic</label><input name="topic" placeholder="Cache mapping" required></div><div class="field"><label>Year</label><input name="year" type="number" min="1980" max="2027"></div><div class="field"><label>Question number</label><input name="number"></div><div class="field"><label>Type</label><select name="type"><option>MCQ</option><option>MSQ</option><option>NAT</option></select></div><div class="field"><label>Attempted?</label><select name="attempted"><option value="true">Yes</option><option value="false">Not yet</option></select></div><div class="field"><label>Correct?</label><select name="correct"><option value="true">Correct</option><option value="false">Incorrect</option></select></div><div class="field"><label>Time minutes</label><input name="time" type="number" min="0" step=".5"></div><div class="field"><label>Difficulty</label><select name="difficulty"><option>Medium</option><option>Easy</option><option>Hard</option></select></div><div class="field"><label>Mistake type</label><select name="error"><option value="">None / correct</option>${["Conceptual error", "Calculation error", "Careless mistake", "Incorrect interpretation", "Time-management issue", "Guessing"].map((x) => `<option>${x}</option>`).join("")}</select></div><div class="field wide"><label>Explanation / learning note</label><textarea name="note" rows="2"></textarea></div></div><div class="form-actions"><button class="btn primary">Save question</button></div></form></div><div class="section-head"><h2>Recorded questions</h2></div><div class="card table-wrap">${P.pyqs.length ? `<table><thead><tr><th>Topic</th><th>Year/no.</th><th>Type</th><th>Attempted</th><th>Result</th><th>Time</th><th>Note</th><th></th></tr></thead><tbody>${P.pyqs.map((q) => `<tr><td>${esc(q.subject)}<br>${esc(q.topic)}</td><td>${esc(q.year || "—")} / ${esc(q.number || "—")}</td><td>${esc(q.type)}</td><td>${q.attempted ? "Yes" : "No"}</td><td>${q.attempted ? (q.correct ? "✓" : "✕") : "—"}</td><td>${esc(q.time || "—")}</td><td>${esc((q.note || q.error || "").slice(0, 35))}</td><td>${btn("×", "delpyq:" + q.id, "link-btn")}</td></tr>`).join("")}</tbody></table>` : '<div class="empty">No questions logged yet. Begin with one you just attempted.</div>'}</div><div class="section-head"><h2>Repeated mistakes</h2></div><div class="card">${mistakes()}</div>`;
}
function mistakes() {
  let m = {};
  P.pyqs
    .filter((x) => x.attempted && !x.correct && x.error)
    .forEach((x) => (m[x.error] = (m[x.error] || 0) + 1));
  let a = Object.entries(m).sort((x, y) => y[1] - x[1]);
  return a.length
    ? a
        .map(
          ([k, v]) =>
            `<div class="block-row"><b>${esc(k)}</b><span class="pill">${v} time${v === 1 ? "" : "s"}</span></div>`,
        )
        .join("")
    : '<div class="empty">Error patterns will appear as you log incorrect attempts.</div>';
}
function mocks() {
  return `<div class="page-title"><div><div class="eyebrow">PERFORMANCE HISTORY</div><h1>Mock tests</h1><p>Record observed results only. Use the review steps after each test.</p></div></div><div class="card"><form id="mockForm"><div class="form-grid"><div class="field"><label>Test name</label><input name="name" required placeholder="Full mock 1"></div><div class="field"><label>Type</label><select name="type"><option>Full-length</option><option>Sectional</option><option>Subject-wise</option></select></div><div class="field"><label>Date</label><input name="date" type="date" value="${today()}"></div><div class="field"><label>Score / 100</label><input name="score" type="number" min="0" max="100" step=".01"></div><div class="field"><label>Correct</label><input name="correct" type="number" min="0"></div><div class="field"><label>Attempted</label><input name="attempted" type="number" min="0"></div><div class="field"><label>Time minutes</label><input name="time" type="number" min="0"></div><div class="field wide"><label>Weak areas / time notes</label><textarea name="notes" rows="2"></textarea></div></div><div class="form-actions"><button class="btn primary">Save mock</button></div></form></div><div class="section-head"><h2>Review checklist</h2></div><div class="card focus-banner">Re-solve incorrect and skipped questions closed-book; classify each error; identify the topic; record one pacing adjustment; schedule a one-week mistake retest.</div><div class="section-head"><h2>Test history</h2></div><div class="card table-wrap">${P.mocks.length ? `<table><thead><tr><th>Test</th><th>Type</th><th>Date</th><th>Score</th><th>Accuracy</th><th>Time</th><th>Notes</th><th></th></tr></thead><tbody>${P.mocks.map((m) => `<tr><td>${esc(m.name)}</td><td>${esc(m.type)}</td><td>${fmtDate(m.date)}</td><td>${esc(m.score || "—")}</td><td>${m.attempted ? Math.round((m.correct / m.attempted) * 100) + "%" : "—"}</td><td>${esc(m.time || "—")}</td><td>${esc(m.notes || "").slice(0, 35)}</td><td>${btn("×", "delmock:" + m.id, "link-btn")}</td></tr>`).join("")}</tbody></table>` : '<div class="empty">No mock results yet.</div>'}</div>`;
}
function progress() {
  let done = allDone(),
    pct = Math.round((done / D.topics.length) * 100),
    qs = P.pyqs.filter((q) => q.attempted),
    acc = qs.length
      ? Math.round((qs.filter((q) => q.correct).length / qs.length) * 100)
      : null;
  let subs = D.subjects.map((s) => {
    let a = D.topics.filter((t) => t.subject === s.n);
    return {
      name: s.n,
      n: a.length,
      d: a.filter((t) => P.checks[t.id]?.topic).length,
    };
  });
  let weeks = Array.from({ length: 10 }, (_, i) => {
      let d = new Date("2026-12-01T12:00:00");
      d.setDate(d.getDate() + i * 7);
      let e = new Date(d);
      e.setDate(e.getDate() + 6);
      return {
        name: "W" + (i + 1),
        n: P.sessions.filter(
          (s) =>
            s.date >= d.toISOString().slice(0, 10) &&
            s.date <= e.toISOString().slice(0, 10),
        ).length,
      };
    }),
    max = Math.max(1, ...weeks.map((w) => w.n));
  let weak = D.topics
    .filter((t) =>
      ["Needs revision", "Not understood", "Partially understood"].includes(
        P.confidence[t.id],
      ),
    )
    .slice(0, 6);
  return `<div class="page-title"><div><div class="eyebrow">SEE WHAT’S WORKING</div><h1>Your progress</h1><p>Time is one signal; recall and completed topics are another.</p></div></div><div class="grid hero-grid"><div class="card progress-card"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div><div class="progress-copy"><h3>Topic groups complete</h3><p>${done}/${D.topics.length} · ${D.days.filter((d) => P.checks[d.date]?.mission).length} mission days complete</p></div></div><div class="card"><div class="stat-row"><div class="stat"><b>${P.sessions.length}</b><span>focus sessions</span></div><div class="stat"><b>${qs.length}</b><span>questions tried</span></div><div class="stat"><b>${acc === null ? "—" : acc + "%"}</b><span>accuracy</span></div></div><div class="tiny" style="margin-top:12px">Focus time: ${Math.round((P.sessions.reduce((a, s) => a + s.minutes, 0) / 60) * 10) / 10} hours</div></div></div><div class="section-head"><h2>Subject coverage</h2></div><div class="subject-grid">${subs.map((s) => `<div class="card subject-progress"><h3>${esc(s.name)}</h3><p>${s.d}/${s.n} · ${Math.round((s.d / s.n) * 100)}%</p><div class="bar"><i style="width:${Math.round((s.d / s.n) * 100)}%"></i></div></div>`).join("")}</div><div class="grid lower-grid"><div><div class="section-head"><h2>Focus sessions by week</h2></div><div class="card"><div class="chart">${weeks.map((w) => `<div class="chart-col"><i style="height:${Math.max(3, (w.n / max) * 100)}%"></i><span>${w.name}</span></div>`).join("")}</div></div></div><div><div class="section-head"><h2>Needs attention</h2></div><div class="card">${weak.length ? weak.map((t) => `<div class="block-row"><div><b>${esc(t.name)}</b><small>${esc(t.subject)} · ${esc(P.confidence[t.id])}</small></div></div>`).join("") : '<div class="empty">Mark confidence on the syllabus page to flag topics for review.</div>'}</div></div></div><div class="section-head"><h2>Recent accomplishments</h2></div><div class="card">${
    P.accomplishments.length
      ? P.accomplishments
          .slice(-8)
          .reverse()
          .map(
            (x) =>
              `<div class="block-row"><b>✦ ${esc(x.text)}</b><span class="tiny">${fmtDate(x.date)}</span></div>`,
          )
          .join("")
      : '<div class="empty">Milestones appear here as you go.</div>'
  }</div>`;
}
function settings() {
  return `<div class="page-title"><div><div class="eyebrow">MAKE IT YOURS</div><h1>Settings & backup</h1><p>Your data stays in this browser unless you export it.</p></div></div><div class="card"><h3>Study preferences</h3><div class="form-grid"><div class="field"><label>Daily study target (hours)</label><input id="dailyTarget" type="number" min=".5" max="14" step=".5" value="${P.settings.dailyTarget}"></div><div class="field"><label>Preferred time</label><select id="preferred">${["Flexible", "Morning", "Afternoon", "Evening", "Night"].map((x) => `<option ${P.settings.preferred === x ? "selected" : ""}>${x}</option>`).join("")}</select></div><div class="field"><label>Break duration</label><input id="breakMinutes" type="number" min="1" max="60" value="${P.settings.breakMinutes}"></div><div class="field"><label>Rest day</label><select id="restDay">${["None", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((x) => `<option ${P.settings.restDay === x ? "selected" : ""}>${x}</option>`).join("")}</select></div></div><div class="form-actions">${btn("Save preferences", "save-settings", "btn primary")}</div></div><div class="section-head"><h2>Your data</h2></div><div class="card"><div class="setting-row"><div><b>Export backup</b><small>Download logs, progress, settings and milestones as JSON.</small></div>${btn("Export JSON", "export", "btn soft")}</div><div class="setting-row"><div><b>Restore backup</b><small>Import a backup; current data will be replaced.</small></div>${btn("Choose file", "import", "btn")}</div><div class="setting-row"><div><b>Reset progress</b><small>Clear saved activity; syllabus and missions remain.</small></div>${btn("Reset", "reset", "btn")}</div></div><div class="section-head"><h2>Plan & exam information</h2></div><div class="card"><div class="setting-row"><div><b>Study period</b><small>Dec 1, 2026 – Feb 5, 2027 · 67 days</small></div></div><div class="setting-row"><div><b>Exam window</b><small>Feb 6–21, 2027 · exact CS date/session pending</small></div></div><div class="setting-row"><div><b>Pattern from supplied research</b><small>65 questions / 100 marks · GA 15 · core CS 85</small></div></div><div class="setting-row"><div><b>Historical topic estimates</b><small>Past-paper ranges from supplementary notes; not guaranteed marks.</small></div>${btn("View estimates", "weights", "btn")}</div></div><div class="banner">ADHD-supportive features here are organizational study aids, not medical treatment. The separate research notes recommend small actions, breaks, active recall and spacing.</div>`;
}
function focus() {
  let d = dayNow();
  return `<div class="page-title"><div><div class="eyebrow">${mode === "low" ? "LOW-ENERGY MODE" : "FOCUS MODE"}</div><h1>One task. One timer.</h1><p>Minimum sessions count as momentum; mission completion is separate.</p></div><div>${btn("Normal · 25 min", "mode:normal", mode === "normal" ? "btn soft" : "btn")} ${btn("Low energy · 5+15+5", "mode:low", mode === "low" ? "btn soft" : "btn")}</div></div><div class="card focus-box"><span class="tag">${mode === "low" ? "LOW-ENERGY START" : "FOCUS SESSION"}</span><h1>${esc(d.title)}</h1><p>${esc(d.objective)}</p><div class="focus-ring" id="timerRing"><span id="timerText">${clock(remaining)}</span></div><div class="tiny">${mode === "low" ? "First prepare your space, then do 15 minutes, then record progress." : "25 minutes focused, then take a 5-minute break."}</div><div class="actions">${btn(running ? "Pause" : "Start timer", "timer", "btn primary")} ${btn("Complete minimum session", "minimum", "btn soft")} ${btn("Mark full mission complete", "fullmission", "btn")}</div><div class="focus-banner" style="margin-top:24px">Immediate action: open your notes and read the first heading.</div></div>`;
}
function clock(n) {
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
function change(e) {
  let t = e.target;
  if (t.dataset.day && t.dataset.check) {
    P.checks[t.dataset.day] ??= {};
    P.checks[t.dataset.day][t.dataset.check] = t.checked;
    if (t.dataset.check === "mission" && t.checked)
      award("Mission day completed");
    save();
    render();
    return;
  }
  if (t.dataset.topicCheck) {
    P.checks[t.dataset.topicCheck] ??= {};
    P.checks[t.dataset.topicCheck].topic = t.checked;
    if (t.checked) award("Topic marked complete");
    save();
    render();
    return;
  }
  if (t.dataset.confidence) {
    P.confidence[t.dataset.confidence] = t.value;
    save();
    render();
    return;
  }
  if (t.id === "topicSearch" || t.id === "subjectFilter") filterTopics();
}
function award(text) {
  P.accomplishments.push({ date: today(), text });
  toast(text + " · saved");
}
function click(e) {
  let b = e.target.closest("button,[data-act],.subject-head");
  if (!b) return;
  if (b.dataset.page) {
    go(b.dataset.page);
    return;
  }
  let a = b.dataset.act;
  if (!a) return;
  if (a.startsWith("page:")) {
    go(a.slice(5));
    return;
  }
  if (a === "toggle") {
    b.closest(".subject-card").classList.toggle("open");
    return;
  }
  if (a.startsWith("open:")) {
    go("home");
    showMission();
    return;
  }
  if (a === "focus" || a === "lowfocus") {
    mode = a === "lowfocus" ? "low" : "normal";
    remaining = mode === "low" ? 900 : 1500;
    go("focus");
    return;
  }
  if (a === "mission") {
    showMission();
    return;
  }
  if (a === "timer") {
    if (running) {
      clearInterval(timer);
      running = false;
    } else {
      running = true;
      timer = setInterval(tick, 1000);
    }
    render();
    return;
  }
  if (a === "minimum") {
    logSession(mode === "low" ? 25 : 5, "minimum");
    clearInterval(timer);
    running = false;
    toast("Minimum session counted.");
    go("home");
    return;
  }
  if (a === "fullmission") {
    logSession(25, "full");
    let d = dayNow();
    P.checks[d.date] ??= {};
    P.checks[d.date].mission = true;
    save();
    award("Mission completed");
    go("home");
    return;
  }
  if (a.startsWith("mode:")) {
    mode = a.slice(5);
    remaining = mode === "low" ? 900 : 1500;
    render();
    return;
  }
  if (a.startsWith("rev:")) {
    let r = P.revisions.find((x) => x.id === a.slice(4));
    if (r) {
      r.done = true;
      award("Reviewed " + r.topic);
    }
    save();
    render();
    return;
  }
  if (a.startsWith("revdel:")) {
    P.revisions = P.revisions.filter((x) => x.id !== a.slice(7));
    save();
    render();
    return;
  }
  if (a.startsWith("delpyq:")) {
    P.pyqs = P.pyqs.filter((x) => x.id !== a.slice(7));
    save();
    render();
    return;
  }
  if (a.startsWith("delmock:")) {
    P.mocks = P.mocks.filter((x) => x.id !== a.slice(8));
    save();
    render();
    return;
  }
  if (a === "save-settings") {
    P.settings.dailyTarget = +$("#dailyTarget").value;
    P.settings.preferred = $("#preferred").value;
    P.settings.breakMinutes = +$("#breakMinutes").value;
    P.settings.restDay = $("#restDay").value;
    save();
    toast("Preferences saved");
    return;
  }
  if (a === "export") {
    exportData();
    return;
  }
  if (a === "import") {
    $("#importFile").click();
    return;
  }
  if (a === "reset") {
    if (
      confirm(
        "Reset all progress, logs, settings and accomplishments in this browser? This cannot be undone unless backed up.",
      )
    ) {
      P = fresh();
      save();
      render();
    }
    return;
  }
  if (a === "weights") {
    weights();
    return;
  }
}
function submit(e) {
  e.preventDefault();
  let f = new FormData(e.target);
  if (e.target.id === "revForm") {
    let topic = f.get("topic"),
      dt = f.get("date");
    [1, 3, 7].forEach((n) => {
      let d = new Date(dt + "T12:00:00");
      d.setDate(d.getDate() + n);
      let date = d.toISOString().slice(0, 10);
      if (!P.revisions.some((x) => x.topic === topic && x.date === date))
        P.revisions.push({
          id: crypto.randomUUID(),
          topic,
          date,
          interval: "+" + n + " day",
          done: false,
        });
    });
    toast("Three reviews scheduled");
  } else if (e.target.id === "pyqForm") {
    let attempted = f.get("attempted") === "true",
      q = {
        id: crypto.randomUUID(),
        subject: f.get("subject"),
        topic: f.get("topic"),
        year: f.get("year"),
        number: f.get("number"),
        type: f.get("type"),
        attempted,
        correct: attempted && f.get("correct") === "true",
        time: f.get("time"),
        difficulty: f.get("difficulty"),
        error: f.get("error"),
        note: f.get("note"),
      };
    P.pyqs.unshift(q);
    if (attempted && !q.correct && q.error)
      P.errors.push({ topic: q.topic, type: q.error, date: today() });
    toast("Question saved");
  } else if (e.target.id === "mockForm") {
    P.mocks.unshift({
      id: crypto.randomUUID(),
      name: f.get("name"),
      type: f.get("type"),
      date: f.get("date"),
      score: f.get("score"),
      correct: +f.get("correct"),
      attempted: +f.get("attempted"),
      time: f.get("time"),
      notes: f.get("notes"),
    });
    award("Recorded " + f.get("name"));
  }
  save();
  render();
}
function filterTopics() {
  let q = ($("#topicSearch")?.value || "").toLowerCase(),
    s = $("#subjectFilter")?.value || "all";
  $$(".subject-card").forEach((c) => {
    let n = 0;
    c.querySelectorAll(".topic").forEach((t) => {
      let ok = t.dataset.topic.includes(q);
      t.style.display = ok ? "grid" : "none";
      if (ok) n++;
    });
    c.style.display =
      (s === "all" || s === c.dataset.subject) && n ? "block" : "none";
    if (q || s !== "all") c.classList.add("open");
  });
}
function logSession(minutes, type) {
  P.sessions.push({
    id: crypto.randomUUID(),
    date: today(),
    minutes,
    type,
    topic: dayNow().topicId,
  });
  if (type === "full")
    P.accomplishments.push({
      date: today(),
      text: "Completed a focus session",
    });
  save();
}
function tick() {
  remaining--;
  if (remaining <= 0) {
    clearInterval(timer);
    running = false;
    toast("Focus interval complete. Take a short break.");
  }
  let t = $("#timerText");
  if (t) t.textContent = clock(remaining);
  let r = $("#timerRing");
  if (r)
    r.style.setProperty("--angle", ((1500 - remaining) / 1500) * 360 + "deg");
}
function showMission() {
  let d = dayNow();
  $("#content").insertAdjacentHTML(
    "beforeend",
    `<div class="modal-back" id="modal"><div class="modal"><button class="close-x" data-act="close">×</button><span class="eyebrow">${fmtDate(d.date)} · BLOCK ${d.block + 1}</span><h2>${esc(d.title)}</h2><p>${esc(d.objective)}</p><div class="focus-banner"><b>Topic:</b> ${esc(d.topicId)}<br><b>Subtopics:</b> ${esc(D.topics.find((x) => x.id === d.topicId)?.detail || "Mixed retrieval practice")}<br><b>Resource:</b> ${esc(d.resources)}<br><b>PYQs:</b> ${esc(d.pyq)}<br><b>Target:</b> ${d.target} questions · ${d.minutes} minutes</div><div class="section-head"><h3>Completion checklist</h3></div>${d.checklist.map((x, i) => `<div class="task"><input class="check" type="checkbox" data-day="${d.date}" data-check="d${i}" ${P.checks[d.date]?.["d" + i] ? "checked" : ""}><label>${esc(x)}</label></div>`).join("")}<div class="form-actions">${btn("Done", "close", "btn primary")}</div></div></div>`,
  );
}
function weights() {
  $("#content").insertAdjacentHTML(
    "beforeend",
    `<div class="modal-back" id="modal"><div class="modal"><button class="close-x" data-act="close">×</button><span class="eyebrow">SUPPLEMENTARY RESEARCH · ESTIMATES</span><h2>Historical topic priorities</h2><p class="tiny">Ranges are approximate 2023–2026 trends from the supplied notes. They are not guaranteed and may overlap.</p>${D.priorityEstimates.map((x) => `<div class="block-row"><b>${esc(x.subject)}</b><span class="pill">${esc(x.range)}</span></div>`).join("")}${btn("Close", "close", "btn")}</div></div>`,
  );
}
document.addEventListener("click", (e) => {
  if (e.target.id === "modal" || e.target.closest('[data-act="close"]'))
    $("#modal")?.remove();
});
function exportData() {
  let blob = new Blob(
      [
        JSON.stringify(
          {
            app: "steady-gate-2027",
            version: 1,
            exportedAt: new Date().toISOString(),
            progress: P,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
    a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "gate-2027-progress-backup.json";
  a.click();
  URL.revokeObjectURL(a.href);
  toast("Backup downloaded");
}
function importData(e) {
  let f = e.target.files[0];
  if (!f) return;
  let r = new FileReader();
  r.onload = () => {
    try {
      let x = JSON.parse(r.result),
        p = x.progress || x;
      if (!p.checks || !p.settings) throw Error();
      if (confirm("Replace current tracker data with this backup?")) {
        P = { ...fresh(), ...p };
        migrateDiscreteTopicData(P);
        save();
        render();
        toast("Backup restored");
      }
    } catch {
      alert("Not a valid tracker backup.");
    }
    e.target.value = "";
  };
  r.readAsText(f);
}
function resetTimer() {}
init();
