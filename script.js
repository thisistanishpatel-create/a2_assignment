const input = document.querySelector("input");
const button = document.querySelector("button");

const weatherSection = document.querySelector(".c2 .up");
const historySection = document.querySelector(".down");
const consoleBox = document.querySelector(".out");

const HISTORY_KEY = "cities";
const MAX_HISTORY_ITEMS = 10;

function clearConsoleBox() {
    consoleBox.textContent = "";
}

function logToConsoleBox(message) {
    console.log(message);
    if (consoleBox.textContent) {
        consoleBox.textContent += "\n" + message;
    } else {
        consoleBox.textContent = message;
    }
}

function readHistory() {
    try {
        const raw = localStorage.getItem(HISTORY_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
        console.error("[localStorage] Failed to parse history", err);
        return [];
    }
}

function writeHistory(history) {
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (err) {
        console.error("[localStorage] Failed to save history", err);
    }
}

function saveHistory(city) {
    const trimmed = city.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) return;

    let history = readHistory();

    history = history.filter(
        (item) => item.toLowerCase() !== trimmed.toLowerCase()
    );

    history.unshift(trimmed);

    if (history.length > MAX_HISTORY_ITEMS) {
        history.length = MAX_HISTORY_ITEMS;
    }

    writeHistory(history);
    showHistory();
}

function renderWeather(city, temp, weather) {
    weatherSection.innerHTML = `
<h2>Weather Info</h2>
<p>City : ${city}</p>
<p>Temperature : ${temp} °C</p>
<p>Condition : ${weather}</p>
`;
}

function renderError(message) {
    weatherSection.innerHTML = `
<h2>Weather Info</h2>
<p style="color:red">${message}</p>
`;
}

function showHistory() {
    const history = readHistory();

    historySection.innerHTML = "<h2>Search History</h2>";

    if (!history.length) {
        const p = document.createElement("p");
        p.textContent = "No previous searches yet.";
        p.style.fontSize = "0.85rem";
        historySection.appendChild(p);
        return;
    }

    history.forEach((city) => {
        const btn = document.createElement("button");
        btn.textContent = city;
        btn.style.margin = "4px";
        btn.onclick = () => {
            input.value = city;
            runSearch(city);
        };
        historySection.appendChild(btn);
    });
}

async function getWeather(cityFromHistory) {
    logToConsoleBox("[ASYNC] Start fetching");

    const city = (cityFromHistory ?? input.value).trim();

    if (!city) {
        consoleBox.innerText = "Enter city name";
        renderError("Please enter a city name first.");
        return;
    }

    if (city.length < 2) {
        consoleBox.innerText = "Enter city name";
        logToConsoleBox("Validation failed: city too short");
        renderError("Please enter a valid city name (at least 2 characters).");
        return;
    }

    try {
        const cityParam = encodeURIComponent(city);
        const response = await fetch(`https://wttr.in/${cityParam}?format=j1`);

        if (!response.ok) {
            throw new Error("Network error: " + response.status);
        }

        const data = await response.json();
        console.log(data);
        logToConsoleBox("[ASYNC] Data received");

        const payload = data && data.data ? data.data : data;

        if (payload.error && Array.isArray(payload.error) && payload.error[0]) {
            throw new Error(payload.error[0].msg || "City not found");
        }

        const currentCondition =
            payload.current_condition && payload.current_condition[0]
                ? payload.current_condition[0]
                : null;

        if (!currentCondition) {
            console.log("[wttr] Missing current_condition in response:", payload);
            logToConsoleBox("Missing current_condition");
            throw new Error("City not found");
        }

        const temp = currentCondition.temp_C;
        const weather = currentCondition.weatherDesc &&
            currentCondition.weatherDesc[0] &&
            currentCondition.weatherDesc[0].value
            ? currentCondition.weatherDesc[0].value
            : "Unknown conditions";

        renderWeather(city, temp, weather);

        saveHistory(city);
    } catch (error) {
        console.error("[async] Error occurred", error);
        logToConsoleBox("Error fetching weather");
        if (error && error.message) {
            logToConsoleBox("Reason: " + error.message);
        }
        renderError(
            error && error.message
                ? error.message
                : "City not found or network error. Please try again."
        );
    } finally {
        console.log("getWeather() finished");
    }
}

function runSearch(cityFromHistory) {
    clearConsoleBox();
    logToConsoleBox("Sync Start");

    Promise.resolve().then(() => {
        logToConsoleBox("Promise.then (Microtask)");
    });

    setTimeout(() => {
        logToConsoleBox("setTimeout (Macrotask)");
    }, 0);

    getWeather(cityFromHistory);

    logToConsoleBox("Sync End");
}

button.addEventListener("click", () => {
    runSearch();
});

showHistory();