const API = "/api";
const MAX_LOG_LINES = 80;

function setOut(el, text, cls) {
    el.textContent = text;
    el.classList.remove("muted", "ok", "err");
    el.classList.add(cls || "ok");
}

function formatTime(date = new Date()) {
    return date.toLocaleTimeString("ru-RU", { hour12: false });
}

function escapeHtml(text) {
    const d = document.createElement("span");
    d.textContent = text;
    return d.innerHTML;
}

function appendToLogPanel(source, level, message) {
    const panel = document.getElementById("log-panel");
    if (!panel) return;

    const el = document.createElement("div");
    el.className = `log-line log-${level.toLowerCase()} log-src-${source}`;
    el.innerHTML =
        `<span class="log-time">${formatTime()}</span>` +
        `<span class="log-src">${source}</span>` +
        `<span class="log-lvl">${level}</span>` +
        `<span class="log-msg">${escapeHtml(message)}</span>`;

    panel.prepend(el);
    while (panel.children.length > MAX_LOG_LINES) {
        panel.removeChild(panel.lastChild);
    }
}

async function sendLog(message, level = "INFO") {
    appendToLogPanel("frontend", level, message);
    try {
        const res = await fetch(`${API}/log`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ message, level }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
            appendToLogPanel("frontend", "ERROR", `Не удалось отправить в Loki: ${body.error || res.status}`);
            return false;
        }
        if (body.ok === false) {
            appendToLogPanel("frontend", "WARN", "Loki не принял запись (см. docker logs backend)");
            return false;
        }
        return true;
    } catch (e) {
        appendToLogPanel("frontend", "ERROR", `Сеть: ${e.message}`);
        return false;
    }
}

async function fetchJson(path) {
    const res = await fetch(`${API}${path}`, { headers: { Accept: "application/json" } });
    const text = await res.text();
    let body;
    try {
        body = JSON.parse(text);
    } catch {
        body = text;
    }
    if (!res.ok) {
        let msg;
        if (typeof body === "string") {
            msg = body;
        } else if (body && typeof body === "object" && typeof body.error === "string") {
            msg = body.error;
        } else {
            msg = JSON.stringify(body);
        }
        const err = new Error(msg);
        err.status = res.status;
        throw err;
    }
    return body;
}

document.getElementById("btn-clear-logs")?.addEventListener("click", () => {
    const panel = document.getElementById("log-panel");
    if (panel) panel.innerHTML = "";
    sendLog("Панель логов очищена", "INFO");
});

document.getElementById("btn-health").addEventListener("click", async () => {
    const out = document.getElementById("out-status");
    await sendLog("Запрос GET /api/health", "INFO");
    try {
        const data = await fetchJson("/health");
        setOut(out, JSON.stringify(data, null, 2), "ok");
        await sendLog("Ответ health: ok", "INFO");
    } catch (e) {
        setOut(out, `Ошибка: ${e.message}`, "err");
        await sendLog(`Ошибка health: ${e.message}`, "ERROR");
    }
});

document.getElementById("btn-info").addEventListener("click", async () => {
    const out = document.getElementById("out-status");
    await sendLog("Запрос GET /api/info", "INFO");
    try {
        const data = await fetchJson("/info");
        setOut(out, JSON.stringify(data, null, 2), "ok");
        await sendLog("Ответ info получен", "INFO");
    } catch (e) {
        setOut(out, `Ошибка: ${e.message}`, "err");
        await sendLog(`Ошибка info: ${e.message}`, "ERROR");
    }
});

document.querySelectorAll("[data-op]").forEach((btn) => {
    btn.addEventListener("click", async () => {
        const op = btn.getAttribute("data-op");
        const a = document.getElementById("a").value;
        const b = document.getElementById("b").value;
        const out = document.getElementById("out-calc");
        const path = `/${op}/${a}/${b}`;
        await sendLog(`Запрос GET /api${path}`, "INFO");
        try {
            const data = await fetchJson(path);
            setOut(out, `${path}\n\n${JSON.stringify(data, null, 2)}`, "ok");
            await sendLog(`Успех ${op}: ${JSON.stringify(data)}`, "INFO");
        } catch (e) {
            setOut(out, `${path}\n\nОшибка: ${e.message}`, "err");
            await sendLog(`Ошибка ${op}: ${e.message}`, "ERROR");
        }
    });
});

sendLog("Страница загружена, панель логов активна", "INFO");
