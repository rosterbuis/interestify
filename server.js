require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const SHEET_CSV_URL = process.env.SHEET_CSV_URL || "";
const API_KEY = process.env.API_KEY || "";

const LOCAL_CSV = path.join(__dirname, "data.csv");

function checkKey(req, res, next) {
  if (!API_KEY) return next();

  const supplied =
    req.query.key ||
    req.headers["x-api-key"] ||
    (req.headers.authorization || "").replace(/^Bearer\s+/i, "");

  if (supplied !== API_KEY) {
    return res.status(401).json({ error: "Invalid API key" });
  }
  next();
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const n = text[i + 1];

    if (c === '"' && quoted && n === '"') {
      field += '"';
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && n === "\n") i++;
      row.push(field);
      field = "";
      if (row.some(v => v.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }

  row.push(field);
  if (row.some(v => v.trim() !== "")) rows.push(row);

  if (!rows.length) return [];

  const headers = rows[0].map(h => h.trim().toLowerCase());

  return rows.slice(1).map(values => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = (values[i] ?? "").trim());
    return obj;
  });
}

async function loadData() {
  if (SHEET_CSV_URL) {
    const response = await fetch(SHEET_CSV_URL);
    if (!response.ok) {
      throw new Error(`Google Sheet returned HTTP ${response.status}`);
    }
    return parseCSV(await response.text());
  }

  if (!fs.existsSync(LOCAL_CSV)) {
    throw new Error("data.csv was not found");
  }

  return parseCSV(fs.readFileSync(LOCAL_CSV, "utf8"));
}

function cleanName(name) {
  return String(name || "").trim().toLowerCase();
}

function findFruit(rows, requested) {
  const wanted = cleanName(requested);
  if (!wanted) return null;

  let exact = rows.find(r => cleanName(r.fruit) === wanted);
  if (exact) return exact;

  return rows.find(r => cleanName(r.fruit).includes(wanted)) || null;
}

function formatResult(r) {
  return [
    `🍇 ${r.fruit}`,
    `Demand: ${r.demand}/10`,
    `Trend: ${r.trend}x`,
    `Value: ${r.value}`,
    `Interest: ${r.interest}`
  ].join("\n");
}

app.get("/", (req, res) => {
  res.json({
    name: "Fruit Interest API",
    status: "online",
    endpoints: [
      "/api/interest?fruit=Kitsune",
      "/api/interest-json?fruit=Kitsune",
      "/api/fruits"
    ]
  });
});

app.get("/api/interest", checkKey, async (req, res) => {
  try {
    const rows = await loadData();
    const fruit = findFruit(rows, req.query.fruit);

    if (!fruit) {
      return res.status(404).type("text/plain").send(
        `❌ Fruit not found: ${req.query.fruit || "(empty)"}`
      );
    }

    res.type("text/plain").send(formatResult(fruit));
  } catch (err) {
    console.error(err);
    res.status(500).type("text/plain").send(`❌ API error: ${err.message}`);
  }
});

app.get("/api/interest-json", checkKey, async (req, res) => {
  try {
    const rows = await loadData();
    const fruit = findFruit(rows, req.query.fruit);

    if (!fruit) {
      return res.status(404).json({
        error: "Fruit not found",
        fruit: req.query.fruit || ""
      });
    }

    res.json({
      fruit: fruit.fruit,
      demand: fruit.demand,
      trend: fruit.trend,
      value: fruit.value,
      interest: fruit.interest
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/fruits", checkKey, async (req, res) => {
  try {
    const rows = await loadData();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Fruit Interest API running on port ${PORT}`);
  console.log(`Google Sheet CSV: ${SHEET_CSV_URL ? "configured" : "not configured; using data.csv"}`);
});
