
const STORAGE_KEY = "myProgressData_v2";

const defaultData = {
  weights: [],
  workouts: [],
  goals: {}
};

let data = loadData();
let chart = null;
let calendarDate = new Date();

const $ = id => document.getElementById(id);

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return structuredClone(defaultData);

    return {
      weights: Array.isArray(saved.weights) ? saved.weights : [],
      workouts: Array.isArray(saved.workouts) ? saved.workouts : [],
      goals: saved.goals && typeof saved.goals === "object" ? saved.goals : {}
    };
  } catch {
    return structuredClone(defaultData);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function todayString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(dateString) {
  return new Date(`${dateString}T12:00:00`);
}

function formatDate(dateString) {
  return parseDate(dateString).toLocaleDateString("pt-PT");
}

function monthKey(dateString) {
  return dateString.slice(0, 7);
}

function monthName(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("pt-PT", {
    month: "long",
    year: "numeric"
  });
}

function sortedWeights() {
  return [...data.weights].sort((a, b) => a.date.localeCompare(b.date));
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function renderAll() {
  renderStats();
  renderForecast();
  renderChart();
  renderGoal();
  renderCalendar();
  renderMonthlyTable();
  renderAchievements();
  renderHistory();
}

function renderStats() {
  const weights = sortedWeights();
  const latest = weights[weights.length - 1];
  const currentMonth = todayString().slice(0, 7);
  const workouts = data.workouts.filter(day => monthKey(day) === currentMonth);
  const goal = Number(data.goals[currentMonth]) || 0;
  const percent = goal ? Math.min(100, Math.round(workouts.length / goal * 100)) : 0;

  $("latestWeight").textContent = latest ? `${Number(latest.value).toFixed(1)} kg` : "—";
  $("latestDate").textContent = latest ? formatDate(latest.date) : "Ainda sem registos";
  $("totalEntries").textContent = data.weights.length;
  $("monthWorkouts").textContent = workouts.length;
  $("goalProgress").textContent = `${percent}%`;
  $("goalFoot").textContent = goal ? `${workouts.length} de ${goal} dias` : "Define a tua meta mensal";
}

function renderForecast() {
  const weights = sortedWeights();

  if (weights.length < 2) {
    $("forecastValue").textContent = "—";
    $("forecastDescription").textContent =
      "Adiciona pelo menos dois registos em datas diferentes.";
    return;
  }

  const first = weights[0];
  const last = weights[weights.length - 1];
  const firstTime = parseDate(first.date).getTime();
  const lastTime = parseDate(last.date).getTime();
  const days = (lastTime - firstTime) / 86400000;

  if (days < 7) {
    $("forecastValue").textContent = "—";
    $("forecastDescription").textContent =
      "São necessários pelo menos 7 dias entre o primeiro e o último registo.";
    return;
  }

  const difference = Number(last.value) - Number(first.value);
  const dailyAverage = difference / days;
  const estimate = Number(last.value) + dailyAverage * 30;

  $("forecastValue").textContent = `${estimate.toFixed(1)} kg`;
  $("forecastDescription").textContent =
    `Extrapolação da tendência média dos últimos ${Math.round(days)} dias.`;
}

function renderChart() {
  if (!window.Chart) return;

  const weights = sortedWeights();
  const range = $("chartRange").value;
  let filtered = weights;

  if (range !== "all" && weights.length) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(range));
    filtered = weights.filter(item => parseDate(item.date) >= cutoff);
  }

  const labels = filtered.map(item => formatDate(item.date));
  const values = filtered.map(item => Number(item.value));

  if (chart) chart.destroy();

  chart = new Chart($("weightChart"), {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Registo (kg)",
        data: values,
        borderColor: "#39e58c",
        backgroundColor: "rgba(57,229,140,.10)",
        fill: true,
        tension: .35,
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointBackgroundColor: "#39e58c"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: "#91a399" } }
      },
      scales: {
        x: {
          ticks: { color: "#91a399" },
          grid: { color: "rgba(130,180,145,.08)" }
        },
        y: {
          ticks: { color: "#91a399" },
          grid: { color: "rgba(130,180,145,.08)" }
        }
      }
    }
  });
}

function getCurrentGoal() {
  const key = todayString().slice(0, 7);
  return Number(data.goals[key]) || 0;
}

function renderGoal() {
  const key = todayString().slice(0, 7);
  const goal = getCurrentGoal();
  const count = data.workouts.filter(day => monthKey(day) === key).length;
  const percent = goal ? Math.min(100, Math.round(count / goal * 100)) : 0;

  $("monthLabel").textContent = monthName(key);
  $("monthlyGoal").value = goal || 12;
  $("ringPercent").textContent = `${percent}%`;
  $("progressRing").style.background =
    `conic-gradient(#39e58c ${percent}%, #24342a ${percent}%)`;

  $("goalSummary").textContent = goal
    ? `${count} de ${goal} dias assinalados este mês.`
    : "Define uma meta mensal para acompanhar os teus dias de treino.";
}

function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const key = `${year}-${String(month + 1).padStart(2, "0")}`;

  $("calendarTitle").textContent = new Date(year, month, 1)
    .toLocaleDateString("pt-PT", { month: "long", year: "numeric" });

  const weekdays = ["S", "T", "Q", "Q", "S", "S", "D"];
  let html = weekdays.map(day =>
    `<div class="calendar-cell day-name">${day}</div>`
  ).join("");

  for (let i = 0; i < offset; i++) {
    html += `<div class="calendar-cell"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${key}-${String(day).padStart(2, "0")}`;
    const selected = data.workouts.includes(date);
    const today = date === todayString();

    html += `
      <button type="button"
        class="calendar-cell day ${selected ? "selected" : ""} ${today ? "today" : ""}"
        data-date="${date}"
        aria-label="${day}${selected ? ", treino assinalado" : ""}">
        ${day}
      </button>`;
  }

  $("calendar").innerHTML = html;
}

function renderMonthlyTable() {
  const months = new Set();

  data.weights.forEach(item => months.add(monthKey(item.date)));
  data.workouts.forEach(day => months.add(monthKey(day)));
  Object.keys(data.goals).forEach(key => months.add(key));

  const ordered = [...months].sort().reverse().slice(0, 12);

  if (!ordered.length) {
    $("monthlyTable").innerHTML =
      `<tr><td colspan="4" class="empty">Ainda não existem dados.</td></tr>`;
    return;
  }

  $("monthlyTable").innerHTML = ordered.map(key => {
    const entries = data.weights.filter(item => monthKey(item.date) === key).length;
    const workouts = data.workouts.filter(day => monthKey(day) === key).length;
    const goal = Number(data.goals[key]) || 0;
    const goalText = goal ? `${workouts}/${goal}` : "Não definida";

    return `<tr>
      <td>${escapeHTML(monthName(key))}</td>
      <td>${entries}</td>
      <td>${workouts}</td>
      <td>${goalText}</td>
    </tr>`;
  }).join("");
}

function renderAchievements() {
  const workoutCount = data.workouts.length;
  const weightCount = data.weights.length;

  const achievements = [
    { icon: "🌱", name: "Primeiro passo", description: "1 registo de peso", unlocked: weightCount >= 1 },
    { icon: "📘", name: "Consistente", description: "5 registos de peso", unlocked: weightCount >= 5 },
    { icon: "📚", name: "Organizado", description: "15 registos de peso", unlocked: weightCount >= 15 },
    { icon: "🏅", name: "Arquivo completo", description: "30 registos de peso", unlocked: weightCount >= 30 },
    { icon: "👟", name: "Em movimento", description: "1 dia de treino", unlocked: workoutCount >= 1 },
    { icon: "✨", name: "Ritmo criado", description: "10 dias de treino", unlocked: workoutCount >= 10 },
    { icon: "🌟", name: "Dedicação", description: "25 dias de treino", unlocked: workoutCount >= 25 },
    { icon: "🏆", name: "Marco especial", description: "50 dias de treino", unlocked: workoutCount >= 50 }
  ];

  $("achievements").innerHTML = achievements.map(item => `
    <div class="achievement ${item.unlocked ? "unlocked" : ""}">
      <div class="achievement-icon">${item.icon}</div>
      <strong>${item.name}</strong>
      <span>${item.unlocked ? "Conquistada" : item.description}</span>
    </div>
  `).join("");
}

function renderHistory() {
  const weights = [...data.weights].sort((a, b) => b.date.localeCompare(a.date));
  $("historyCount").textContent = `${weights.length} registos`;

  if (!weights.length) {
    $("historyTable").innerHTML =
      `<tr><td colspan="3" class="empty">Ainda não existem registos.</td></tr>`;
    return;
  }

  $("historyTable").innerHTML = weights.map(item => `
    <tr>
      <td>${formatDate(item.date)}</td>
      <td>${Number(item.value).toFixed(1)} kg</td>
      <td>
        <button class="action-button" data-edit="${escapeHTML(item.id)}">Editar</button>
        <button class="action-button" data-delete="${escapeHTML(item.id)}">Apagar</button>
      </td>
    </tr>
  `).join("");
}

// Adicionar registo de peso
$("weightForm").addEventListener("submit", event => {
  event.preventDefault();

  const value = Number($("weightInput").value);
  const date = $("weightDate").value;

  if (!Number.isFinite(value) || value <= 0 || value > 500 || !date) {
    showToast("Verifica os dados introduzidos.");
    return;
  }

  data.weights.push({
    id: crypto.randomUUID(),
    value,
    date
  });

  saveData();
  $("weightForm").reset();
  $("weightDate").value = todayString();
  renderAll();
  showToast("Registo guardado!");
});

// Editar ou apagar registos
$("historyTable").addEventListener("click", event => {
  const editId = event.target.dataset.edit;
  const deleteId = event.target.dataset.delete;

  if (editId) {
    const item = data.weights.find(entry => entry.id === editId);
    if (!item) return;

    const newValue = prompt("Novo peso em kg:", item.value);
    if (newValue === null) return;

    const value = Number(newValue);
    if (!Number.isFinite(value) || value <= 0 || value > 500) {
      showToast("Valor inválido.");
      return;
    }

    const newDate = prompt("Nova data (AAAA-MM-DD):", item.date);
    if (newDate === null) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) ||
        Number.isNaN(parseDate(newDate).getTime())) {
      showToast("Data inválida.");
      return;
    }

    item.value = value;
    item.date = newDate;
    saveData();
    renderAll();
    showToast("Registo atualizado!");
  }

  if (deleteId) {
    if (!confirm("Queres mesmo apagar este registo?")) return;
    data.weights = data.weights.filter(item => item.id !== deleteId);
    saveData();
    renderAll();
    showToast("Registo apagado.");
  }
});

// Guardar meta mensal
$("saveGoal").addEventListener("click", () => {
  const goal = Number($("monthlyGoal").value);

  if (!Number.isInteger(goal) || goal < 1 || goal > 31) {
    showToast("Escolhe um número entre 1 e 31.");
    return;
  }

  const key = todayString().slice(0, 7);
  data.goals[key] = goal;
  saveData();
  renderAll();
  showToast("Meta mensal guardada!");
});

// Marcar dias de treino no calendário
$("calendar").addEventListener("click", event => {
  const button = event.target.closest("[data-date]");
  if (!button) return;

  const date = button.dataset.date;
  const index = data.workouts.indexOf(date);

  if (index >= 0) {
    data.workouts.splice(index, 1);
    showToast("Dia de treino desmarcado.");
  } else {
    data.workouts.push(date);
    data.workouts.sort();
    showToast("Dia de treino assinalado!");
  }

  saveData();
  renderAll();
});

$("prevMonth").addEventListener("click", () => {
  calendarDate.setMonth(calendarDate.getMonth() - 1);
  renderCalendar();
});

$("nextMonth").addEventListener("click", () => {
  calendarDate.setMonth(calendarDate.getMonth() + 1);
  renderCalendar();
});

$("chartRange").addEventListener("change", renderChart);

// Exportar cópia de segurança
$("exportBtn").addEventListener("click", () => {
  const file = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `my-progress-backup-${todayString()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Cópia de segurança exportada!");
});

// Validar e importar cópia de segurança
$("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const imported = JSON.parse(await file.text());

    if (!imported || typeof imported !== "object" ||
        !Array.isArray(imported.weights) ||
        !Array.isArray(imported.workouts) ||
        !imported.goals || typeof imported.goals !== "object") {
      throw new Error("Formato inválido");
    }

    const validWeights = imported.weights.every(item =>
      item && typeof item.id === "string" &&
      Number.isFinite(Number(item.value)) &&
      Number(item.value) > 0 &&
      typeof item.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    );

    const validWorkouts = imported.workouts.every(day =>
      typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)
    );

    const validGoals = Object.values(imported.goals).every(goal =>
      Number.isInteger(Number(goal)) && Number(goal) >= 1 && Number(goal) <= 31
    );

    if (!validWeights || !validWorkouts || !validGoals) {
      throw new Error("Existem dados inválidos");
    }

    if (!confirm("A importação vai substituir os dados atuais. Queres continuar?")) {
      event.target.value = "";
      return;
    }

    data = {
      weights: imported.weights,
      workouts: [...new Set(imported.workouts)],
      goals: imported.goals
    };

    saveData();
    renderAll();
    showToast("Cópia importada com sucesso!");
  } catch {
    showToast("Não foi possível importar este ficheiro.");
  }

  event.target.value = "";
});

// Menu ativo conforme a secção visível
const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".nav-link");

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => {
        link.classList.toggle(
          "active",
          link.getAttribute("href") === `#${entry.target.id}`
        );
      });
    }
  });
}, { rootMargin: "-25% 0px -65% 0px" });

sections.forEach(section => observer.observe(section));

// Inicialização
$("currentDate").textContent = new Date().toLocaleDateString("pt-PT", {
  weekday: "short",
  day: "numeric",
  month: "long",
  year: "numeric"
});

$("weightDate").value = todayString();
renderAll();
