require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const PTERO_URL = (process.env.PTERO_URL || "").replace(/\/+$/, "");
const API_KEY = process.env.PTERO_CLIENT_API_KEY || "";

app.get("/health", (_req, res) => res.json({ ok: true, app: "NEXUS PANEL" }));

// The API key stays on the server. Never put it in browser JavaScript.
async function ptero(pathname, options = {}) {
  if (!PTERO_URL || !API_KEY || API_KEY.includes("REPLACE_ME")) {
    const err = new Error("Pterodactyl is not configured. Set PTERO_URL and PTERO_CLIENT_API_KEY.");
    err.status = 503;
    throw err;
  }
  const response = await fetch(`${PTERO_URL}/api/client${pathname}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      Accept: "Application/vnd.pterodactyl.v1+json",
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(body.errors?.[0]?.detail || `Pterodactyl returned HTTP ${response.status}`);
    err.status = response.status;
    throw err;
  }
  return body;
}

app.get("/api/servers", async (_req, res) => {
  try {
    const data = await ptero("/?include=resources");
    res.json(data.data.map(item => ({
      identifier: item.attributes.identifier,
      name: item.attributes.name,
      description: item.attributes.description,
      status: item.attributes.status,
      limits: item.attributes.limits,
      resources: item.attributes.relationships?.resources?.attributes || null
    })));
  } catch (e) { res.status(e.status || 502).json({ error: e.message }); }
});

app.get("/api/servers/:id/resources", async (req, res) => {
  try {
    const data = await ptero(`/servers/${encodeURIComponent(req.params.id)}/resources`);
    res.json(data.attributes);
  } catch (e) { res.status(e.status || 502).json({ error: e.message }); }
});

app.post("/api/servers/:id/power", async (req, res) => {
  const signal = req.body?.signal;
  if (!["start", "stop", "restart", "kill"].includes(signal)) {
    return res.status(400).json({ error: "signal must be start, stop, restart, or kill" });
  }
  try {
    await ptero(`/servers/${encodeURIComponent(req.params.id)}/power`, {
      method: "POST", body: JSON.stringify({ signal })
    });
    res.json({ ok: true, message: `Power signal '${signal}' sent.` });
  } catch (e) { res.status(e.status || 502).json({ error: e.message }); }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log(`NEXUS PANEL listening on ${PORT}`));
