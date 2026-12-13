
const KEY = "fitnessProgress";
let weights = JSON.parse(localStorage.getItem(KEY) || "[]");

const $ = id => document.getElementById(id);

$("weightDate").value = new Date().toISOString().slice(0, 10);

let weightChart;
let yearChart;

function save() {
    localStorage.setItem(KEY, JSON.stringify(weights));
    render();
}

function monthlyData() {
    const months = {};

    weights.forEach(item => {
        const month = item.date.slice(0, 7);

        if (!months[month]) {
            months[month] = [];
        }

        months[month].push(Number(item.value));
    });

    return Object.entries(months).map(([month, values]) => ({
        month,
        count: values.length,
        average: values.reduce((a, b) => a + b, 0) / values.length
    })).sort((a, b) => a.month.localeCompare(b.month));
}

function calculateForecast() {
    const sorted = [...weights].sort(
        (a, b) => a.date.localeCompare(b.date)
    );

    if (sorted.length < 2) return null;

    const first = sorted[0];
    const last = sorted[sorted.length - 1];

    const days = (
        new Date(last.date) - new Date(first.date)
    ) / 86400000;

    if (days < 7) return null;

    const average =
        (Number(last.value) - Number(first.value)) / days * 30;

    return {
        last: Number(last.value),
        average,
        estimate: Number(last.value) + average,
        days
    };
}

function render() {
    const sorted = [...weights].sort(
        (a, b) => a.date.localeCompare(b.date)
    );

    const last = sorted.at(-1);
    const months = monthlyData();

    $("latestWeight").textContent =
        last ? last.value : "—";

    $("weightCount").textContent = weights.length;
    $("monthCount").textContent = months.length;

    $("forecastLast").textContent =
        last ? last.value + " kg" : "—";

    const forecast = calculateForecast();

    if (forecast) {
        $("forecastWeight").textContent =
            forecast.estimate.toFixed(1) + " kg";

        $("forecastAverage").textContent =
            forecast.average.toFixed(1) + " kg";

        $("forecastExplanation").textContent =
            "Tendência calculada com base nos teus registos.";
    } else {
        $("forecastWeight").textContent = "—";
        $("forecastAverage").textContent = "—";

        $("forecastExplanation").textContent =
            "Precisas de pelo menos dois registos separados por 7 dias.";
    }

    $("weightRows").innerHTML = sorted
        .slice().reverse().map(item => `
            <tr>
                <td>${item.date}</td>
                <td>${item.value} kg</td>
                <td>
                    <button onclick="deleteWeight('${item.id}')">
                        Apagar
                    </button>
                </td>
            </tr>
        `).join("");

    $("monthlyRows").innerHTML = months
        .slice().reverse().map(item => `
            <tr>
                <td>${item.month}</td>
                <td>${item.count}</td>
                <td>${item.average.toFixed(1)} kg</td>
            </tr>
        `).join("");

    renderAchievements();
    renderCharts(sorted, months);
}

function deleteWeight(id) {
    weights = weights.filter(item => item.id !== id);
    save();
}

function renderAchievements() {
    const milestones = [
        [1, "🌱", "Primeiro registo"],
        [5, "📘", "Cinco registos"],
        [10, "🏅", "Dez registos"],
        [20, "🏆", "Vinte registos"]
    ];

    $("achievements").innerHTML = milestones
        .filter(item => weights.length >= item[0])
        .map(item => `<p>${item[1]} ${item[2]}</p>`)
        .join("") || "<p>Ainda não há conquistas.</p>";
}

function renderCharts(sorted, months) {
    if (typeof Chart === "undefined") return;

    if (weightChart) weightChart.destroy();

    weightChart = new Chart($("weightChart"), {
        type: "line",
        data: {
            labels: sorted.map(item => item.date),
            datasets: [{
                label: "Peso",
                data: sorted.map(item => Number(item.value)),
                borderColor: "#a3e635",
                backgroundColor: "rgba(163,230,53,.12)",
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });

    if (yearChart) yearChart.destroy();

    const year = new Date().getFullYear();

    const labels = Array.from({length: 12}, (_, i) =>
        new Date(year, i, 1).toLocaleDateString("pt-PT", {
            month: "short"
        })
    );

    const values = labels.map((_, i) => {
        const key = `${year}-${String(i + 1).padStart(2, "0")}`;
        const month = months.find(item => item.month === key);
        return month ? month.average : null;
    });

    yearChart = new Chart($("yearChart"), {
        type: "bar",
        data: {
            labels,
            datasets: [{
                label: "Média mensal",
                data: values,
                backgroundColor: "#a3e635"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

$("weightForm").addEventListener("submit", event => {
    event.preventDefault();

    weights.push({
        id: crypto.randomUUID(),
        date: $("weightDate").value,
        value: Number($("weightValue").value)
    });

    $("weightValue").value = "";
    save();
});

$("exportBtn").addEventListener("click", () => {
    const file = new Blob(
        [JSON.stringify(weights, null, 2)],
        {type: "application/json"}
    );

    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "fitness-backup.json";
    link.click();
    URL.revokeObjectURL(link.href);
});

$("importFile").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const imported = JSON.parse(await file.text());

        if (!Array.isArray(imported)) {
            throw new Error("Ficheiro inválido");
        }

        if (!confirm("Substituir os registos atuais?")) return;

        weights = imported;
        save();
        alert("Cópia importada!");
    } catch {
        alert("Não foi possível importar o ficheiro.");
    }

    event.target.value = "";
});

render();
