const STORAGE_KEY = "myFitnessProgress.v1";
let data = loadData();
let chart = null;

const $ = (id) => document.getElementById(id);
const today = new Date().toISOString().slice(0, 10);
$("weightDate").value = today;
$("workoutDate").value = today;

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { weights: Array.isArray(saved.weights) ? saved.weights : [], workouts: Array.isArray(saved.workouts) ? saved.workouts : [] };
  } catch {
    return { weights: [], workouts: [] };
  }
}
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  render();
}
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2300);
}
function formatDate(value) {
  if (!value) return "—";
  return new Date(value + "T12:00:00").toLocaleDateString("pt-PT");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}
function render() {
  const weights = [...data.weights].sort((a,b) => a.date.localeCompare(b.date));
  const workouts = [...data.workouts].sort((a,b) => b.date.localeCompare(a.date));
  $("latestWeight").textContent = weights.length ? Number(weights.at(-1).value).toLocaleString("pt-PT",{maximumFractionDigits:1}) : "—";
  $("weightCount").textContent = weights.length;
  $("workoutCount").textContent = workouts.length;

  $("weightRows").innerHTML = weights.length ? [...weights].reverse().map(w =>
    `<tr><td>${formatDate(w.date)}</td><td>${Number(w.value).toLocaleString("pt-PT")} kg</td><td><button class="delete-btn" data-type="weight" data-id="${w.id}">Apagar</button></td></tr>`
  ).join("") : '<tr><td colspan="3" class="empty">Ainda não há pesos registados.</td></tr>';

  $("workoutRows").innerHTML = workouts.length ? workouts.map(w =>
    `<tr><td>${formatDate(w.date)}</td><td>${escapeHtml(w.name)}</td><td>${w.load === "" ? "—" : `${Number(w.load).toLocaleString("pt-PT")} kg`}</td><td>${w.sets} × ${w.reps}</td><td><button class="delete-btn" data-type="workout" data-id="${w.id}">Apagar</button></td></tr>`
  ).join("") : '<tr><td colspan="5" class="empty">Ainda não há treinos registados.</td></tr>';

  renderChart(weights);
}
function renderChart(weights) {
  if (typeof Chart === "undefined") return;
  const ctx = $("weightChart").getContext("2d");
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: weights.map(w => formatDate(w.date)),
      datasets: [{ data: weights.map(w => Number(w.value)), borderColor: "#a3e635", backgroundColor: "rgba(163,230,53,.12)", fill: true, tension: .3, pointRadius: 4, pointBackgroundColor: "#a3e635" }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#98a6bb", maxTicksLimit: 6 }, grid: { color: "rgba(152,166,187,.08)" } },
        y: { ticks: { color: "#98a6bb" }, grid: { color: "rgba(152,166,187,.10)" } }
      }
    }
  });
}
$("weightForm").addEventListener("submit", event => {
  event.preventDefault();
  const date = $("weightDate").value;
  const value = Number($("weightValue").value);
  if (!date || !Number.isFinite(value) || value <= 0) return;
  data.weights.push({ id: crypto.randomUUID(), date, value });
  $("weightValue").value = "";
  saveData();
  showToast("Peso guardado!");
});
$("workoutForm").addEventListener("submit", event => {
  event.preventDefault();
  const workout = {
    id: crypto.randomUUID(),
    date: $("workoutDate").value,
    name: $("exerciseName").value.trim(),
    load: $("exerciseLoad").value,
    sets: Number($("exerciseSets").value),
    reps: Number($("exerciseReps").value)
  };
  if (!workout.date || !workout.name || workout.sets < 1 || workout.reps < 1) return;
  data.workouts.push(workout);
  $("exerciseName").value = "";
  $("exerciseLoad").value = "";
  saveData();
  showToast("Exercício guardado!");
});
document.addEventListener("click", event => {
  const button = event.target.closest("[data-type][data-id]");
  if (!button) return;
  const key = button.dataset.type === "weight" ? "weights" : "workouts";
  data[key] = data[key].filter(item => item.id !== button.dataset.id);
  saveData();
  showToast("Registo apagado.");
});
$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `my-fitness-progress-backup-${today}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Cópia de segurança exportada!");
});
$("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (!Array.isArray(imported.weights) || !Array.isArray(imported.workouts)) throw new Error("invalid");
    if (!confirm("Importar esta cópia vai substituir os registos atuais. Queres continuar?")) return;
    data = {
      weights: imported.weights.filter(x => x && x.date && Number.isFinite(Number(x.value))).map(x => ({ id: x.id || crypto.randomUUID(), date: x.date, value: Number(x.value) })),
      workouts: imported.workouts.filter(x => x && x.date && x.name).map(x => ({ id: x.id || crypto.randomUUID(), date: x.date, name: String(x.name), load: x.load ?? "", sets: Number(x.sets) || 1, reps: Number(x.reps) || 1 }))
    };
    saveData();
    showToast("Cópia importada!");
  } catch {
    alert("Não foi possível importar. Escolhe um ficheiro de cópia válido.");
  } finally {
    event.target.value = "";
  }
});
render();
