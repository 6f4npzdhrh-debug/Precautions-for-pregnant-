const STORAGE_KEY = "pregnancy-planner-state-v1";
const BUDGET_KEY = "pregnancy-planner-budgets-v1";

let appData = null;
let state = {};
let budgets = {};

function parseDate(dateString) {
  return new Date(`${dateString}T12:00:00`);
}

function formatDate(dateString) {
  const d = parseDate(dateString);
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short"
  }).format(d);
}

function formatShortDate(dateString) {
  const d = parseDate(dateString);
  return new Intl.DateTimeFormat("zh-TW", {
    month: "numeric",
    day: "numeric"
  }).format(d);
}

function daysBetween(a, b) {
  return Math.ceil((b - a) / 86400000);
}

function getPregnancyProgress(currentDate, dueDate) {
  const fullTermDays = 280;
  const conceptionReference = new Date(dueDate);
  conceptionReference.setDate(conceptionReference.getDate() - fullTermDays);
  const elapsed = Math.max(0, Math.min(fullTermDays, daysBetween(conceptionReference, currentDate)));
  const weeks = Math.floor(elapsed / 7);
  const days = elapsed % 7;
  return { weeks, days, percent: Math.round((elapsed / fullTermDays) * 100) };
}

function loadState() {
  try {
    state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    budgets = JSON.parse(localStorage.getItem(BUDGET_KEY)) || {};
  } catch {
    state = {};
    budgets = {};
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function saveBudgets() {
  localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
}

function getAllChecklistItems() {
  return appData.categories.flatMap(category => category.items);
}

function getCompletedCount() {
  const items = getAllChecklistItems();
  return items.filter(item => state[item.id] === true).length;
}

function updateSummary() {
  const today = parseDate(appData.meta.startDate);
  const due = parseDate(appData.meta.dueDate);
  const progress = getPregnancyProgress(today, due);
  const daysLeft = Math.max(0, daysBetween(today, due));

  document.getElementById("pregnancy-week").textContent = `${progress.weeks} 週 ${progress.days} 天`;
  document.getElementById("pregnancy-day").textContent = `孕期進度 ${progress.percent}%`;
  document.getElementById("pregnancy-progress").style.width = `${progress.percent}%`;
  document.getElementById("days-left").textContent = `${daysLeft} 天`;
  document.getElementById("due-date").textContent = `預產期 ${formatDate(appData.meta.dueDate)}`;

  const next = appData.milestones
    .filter(item => parseDate(item.date) >= today)
    .sort((a, b) => parseDate(a.date) - parseDate(b.date))[0];

  if (next) {
    document.getElementById("next-title").textContent = next.title;
    document.getElementById("next-date").textContent = next.dateLabel || formatDate(next.date);
  }

  const total = getAllChecklistItems().length;
  const done = getCompletedCount();
  const rate = total ? Math.round((done / total) * 100) : 0;
  document.getElementById("completion-rate").textContent = `${rate}%`;
  document.getElementById("completion-count").textContent = `${done} / ${total} 項`;
  document.getElementById("footer-summary").textContent =
    `${appData.meta.postpartumCenter}｜${appData.meta.daycareTarget}｜資料基準日 ${formatDate(appData.meta.startDate)}`;
}

function setupHeader() {
  document.getElementById("app-title").textContent = appData.meta.title;
  document.getElementById("app-subtitle").textContent = appData.meta.subtitle;
}

function setupFilter() {
  const select = document.getElementById("filter-select");
  const categories = [...new Set(appData.milestones.map(item => item.category))];
  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    select.appendChild(option);
  });

  select.addEventListener("change", () => {
    renderUpcoming(select.value);
  });
}

function renderUpcoming(filter = "all") {
  const today = parseDate(appData.meta.startDate);
  const end = new Date(today);
  end.setDate(end.getDate() + 45);

  const items = appData.milestones
    .filter(item => {
      const d = parseDate(item.date);
      const inRange = d >= today && d <= end;
      const matches = filter === "all" || item.category === filter;
      return inRange && matches;
    })
    .sort((a, b) => parseDate(a.date) - parseDate(b.date));

  const container = document.getElementById("upcoming-list");
  container.innerHTML = "";

  if (!items.length) {
    container.innerHTML = `<div class="card empty">目前篩選條件下，未來 45 天沒有事項。</div>`;
    return;
  }

  items.forEach(item => {
    const card = document.createElement("article");
    card.className = "card upcoming-card";
    card.innerHTML = `
      <div class="date">${item.dateLabel || formatDate(item.date)}</div>
      <h3>${item.title}</h3>
      <div class="meta-row">
        <span class="pill">${item.category}</span>
        <span class="pill status-${item.status}">${statusLabel(item.status)}</span>
      </div>
      ${item.notes ? `<p>${item.notes}</p>` : ""}
    `;
    container.appendChild(card);
  });
}

function statusLabel(status) {
  return {
    booked: "已安排",
    todo: "待處理",
    pending: "待確認",
    done: "已完成",
    research: "研究中",
    later: "稍後採買"
  }[status] || status;
}

function renderTimeline() {
  const container = document.getElementById("timeline");
  container.innerHTML = "";

  appData.milestones
    .slice()
    .sort((a, b) => parseDate(a.date) - parseDate(b.date))
    .forEach(item => {
      const el = document.createElement("article");
      el.className = "timeline-item";
      el.innerHTML = `
        <div class="timeline-dot"></div>
        <div class="timeline-date">${item.dateLabel || formatShortDate(item.date)}</div>
        <div class="timeline-content card">
          <div class="meta-row">
            <span class="pill">${item.category}</span>
            <span class="pill status-${item.status}">${statusLabel(item.status)}</span>
          </div>
          <h3>${item.title}</h3>
          ${item.location ? `<div class="hero-caption">${item.location}</div>` : ""}
          ${item.notes ? `<p>${item.notes}</p>` : ""}
        </div>
      `;
      container.appendChild(el);
    });
}

function renderCategories() {
  const grid = document.getElementById("category-grid");
  grid.innerHTML = "";

  appData.categories.forEach(category => {
    const done = category.items.filter(item => state[item.id]).length;
    const card = document.createElement("section");
    card.className = "card category-card";
    card.innerHTML = `
      <header>
        <div>
          <h3>${category.title}</h3>
          <p>${category.description}</p>
        </div>
        <span class="category-count">${done}/${category.items.length}</span>
      </header>
      <div class="checklist"></div>
    `;

    const list = card.querySelector(".checklist");
    category.items.forEach(item => {
      const label = document.createElement("label");
      label.className = `check-item ${state[item.id] ? "done" : ""}`;
      label.innerHTML = `
        <input type="checkbox" ${state[item.id] ? "checked" : ""} />
        <span>${item.text}</span>
      `;

      const input = label.querySelector("input");
      input.addEventListener("change", () => {
        state[item.id] = input.checked;
        saveState();
        renderCategories();
        updateSummary();
      });

      list.appendChild(label);
    });

    grid.appendChild(card);
  });
}

function renderShopping() {
  const grid = document.getElementById("shopping-grid");
  grid.innerHTML = "";

  appData.shopping.forEach(item => {
    const card = document.createElement("article");
    card.className = "card shopping-card";
    card.innerHTML = `
      <div class="meta-row">
        <span class="pill">${item.priority}</span>
        <span class="pill status-${item.status}">${statusLabel(item.status)}</span>
      </div>
      <h3>${item.name}</h3>
      <div class="shopping-time">${item.plannedTime}</div>
      <ul>${item.checkpoints.map(point => `<li>${point}</li>`).join("")}</ul>
      <div class="budget-row">
        <label for="budget-${item.id}">預算</label>
        <input id="budget-${item.id}" type="number" inputmode="numeric" placeholder="尚未設定" value="${budgets[item.id] || ""}" />
      </div>
    `;

    const input = card.querySelector("input");
    input.addEventListener("input", () => {
      budgets[item.id] = input.value;
      saveBudgets();
    });

    grid.appendChild(card);
  });
}

function renderQuestions() {
  const list = document.getElementById("daycare-questions");
  list.innerHTML = appData.daycare.questions.map(q => `<li>${q}</li>`).join("");
}

function setupReset() {
  document.getElementById("reset-btn").addEventListener("click", () => {
    const ok = confirm("確定要清除目前裝置上的所有勾選狀態嗎？");
    if (!ok) return;
    state = {};
    saveState();
    renderCategories();
    updateSummary();
  });
}

async function init() {
  try {
    const response = await fetch("data.json");
    if (!response.ok) throw new Error("無法載入 data.json");
    appData = await response.json();

    loadState();
    setupHeader();
    setupFilter();
    setupReset();
    renderUpcoming();
    renderTimeline();
    renderCategories();
    renderShopping();
    renderQuestions();
    updateSummary();
  } catch (error) {
    document.body.innerHTML = `
      <div style="max-width:720px;margin:80px auto;padding:24px;font-family:sans-serif;">
        <h1>資料載入失敗</h1>
        <p>${error.message}</p>
        <p>請使用本機伺服器或部署到 GitHub Pages，不要直接以 file:// 開啟。</p>
      </div>
    `;
  }
}

init();
