const API = "/api";

function setOut(el, text, cls) {
    el.textContent = text;
    el.classList.remove("muted", "ok", "err");
    el.classList.add(cls || "ok");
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

document.getElementById("btn-health").addEventListener("click", async () => {
    const out = document.getElementById("out-status");
    try {
        const data = await fetchJson("/health");
        setOut(out, JSON.stringify(data, null, 2), "ok");
    } catch (e) {
        setOut(out, `Ошибка: ${e.message}`, "err");
    }
});

document.getElementById("btn-info").addEventListener("click", async () => {
    const out = document.getElementById("out-status");
    try {
        const data = await fetchJson("/info");
        setOut(out, JSON.stringify(data, null, 2), "ok");
    } catch (e) {
        setOut(out, `Ошибка: ${e.message}`, "err");
    }
});

document.querySelectorAll("[data-op]").forEach((btn) => {
    btn.addEventListener("click", async () => {
        const op = btn.getAttribute("data-op");
        const a = document.getElementById("a").value;
        const b = document.getElementById("b").value;
        const out = document.getElementById("out-calc");
        const path = `/${op}/${a}/${b}`;
        try {
            const data = await fetchJson(path);
            setOut(out, `${path}\n\n${JSON.stringify(data, null, 2)}`, "ok");
        } catch (e) {
            setOut(out, `${path}\n\nОшибка: ${e.message}`, "err");
        }
    });
});
