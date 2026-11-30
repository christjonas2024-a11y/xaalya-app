#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APP_DIR = path.resolve(__dirname, "..");
const EXPORTS_DIR = process.env.EXPORTS_DIR
  ? path.resolve(APP_DIR, process.env.EXPORTS_DIR)
  : path.join(APP_DIR, "exports");

const OUTPUT_JSON = process.argv.includes("--json");

function parseCsvLine(line) {
  const fields = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  fields.push(cur);
  return fields;
}

function parseCsvFile(filePath, fallbackCorridor) {
  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) return [];

  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i += 1) {
    const vals = parseCsvLine(lines[i]);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] !== undefined ? vals[idx].trim() : "";
    });

    const clicks = Number(obj.clicks);
    const amountSamples = Number(obj.amount_samples);
    const avgAmtRaw = obj.avg_simulated_amount;
    const avgAmt = avgAmtRaw !== "" && Number.isFinite(Number(avgAmtRaw)) ? Number(avgAmtRaw) : null;

    rows.push({
      category: obj.category || "unknown",
      subVertical: obj.sub_vertical || "",
      itemId: obj.item_id || "unknown",
      corridor: (obj.corridor || fallbackCorridor || "ALL").toUpperCase(),
      country: (obj.country || "UNKNOWN").toUpperCase(),
      clicks: Number.isFinite(clicks) ? clicks : 0,
      amountSamples: Number.isFinite(amountSamples) ? amountSamples : 0,
      avgSimulatedAmount: avgAmt
    });
  }

  return rows;
}

function parseJsonFile(filePath, fallbackCorridor) {
  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) return [];

  const parsed = JSON.parse(raw);
  const corridor = String(parsed.corridor || fallbackCorridor || "ALL").toUpperCase();
  const list = Array.isArray(parsed.rows) ? parsed.rows : [];

  return list.map((r) => ({
    category: String(r.category || "unknown"),
    subVertical: String(r.subVertical || r.sub_vertical || ""),
    itemId: String(r.itemId || r.item_id || "unknown"),
    corridor: String(r.corridor || corridor).toUpperCase(),
    country: String(r.country || "UNKNOWN").toUpperCase(),
    clicks: Number.isFinite(Number(r.clicks)) ? Number(r.clicks) : 0,
    amountSamples: Number.isFinite(Number(r.amountSamples ?? r.amount_samples))
      ? Number(r.amountSamples ?? r.amount_samples)
      : 0,
    avgSimulatedAmount: Number.isFinite(Number(r.avgSimulatedAmount ?? r.avg_simulated_amount))
      ? Number(r.avgSimulatedAmount ?? r.avg_simulated_amount)
      : null
  }));
}

function inferCorridorFromFilename(filename) {
  const m = filename.match(/^stats-([A-Z]{3})-([A-Z]{3})\.(csv|json)$/i);
  if (!m) return "ALL";
  return `${m[1].toUpperCase()}/${m[2].toUpperCase()}`;
}

function collectExportRows(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return { filesScanned: 0, skippedFiles: [], rows: [] };
  }

  const entries = fs
    .readdirSync(dirPath)
    .filter((name) => /^stats-.+\.(csv|json)$/i.test(name))
    .sort();

  const rows = [];
  const skippedFiles = [];

  for (const name of entries) {
    const fullPath = path.join(dirPath, name);
    const stat = fs.statSync(fullPath);
    if (stat.size === 0) {
      skippedFiles.push({ file: name, reason: "0 octets (vide)" });
      continue;
    }

    const fallbackCorridor = inferCorridorFromFilename(name);
    try {
      const parsedRows = name.toLowerCase().endsWith(".json")
        ? parseJsonFile(fullPath, fallbackCorridor)
        : parseCsvFile(fullPath, fallbackCorridor);
      rows.push(...parsedRows);
    } catch (err) {
      skippedFiles.push({ file: name, reason: err.message });
    }
  }

  return { filesScanned: entries.length, skippedFiles, rows };
}

function summarize(rows) {
  const byCorridorMap = new Map();
  const byVerticalMap = new Map();
  let totalClicks = 0;

  for (const r of rows) {
    const clicks = Number(r.clicks || 0);
    const samples = Number(r.amountSamples || 0);
    const avg = r.avgSimulatedAmount;
    const weightedAmt = avg !== null && samples > 0 ? avg * samples : null;

    totalClicks += clicks;

    // Agrégation par couloir
    const corr = r.corridor || "ALL";
    if (!byCorridorMap.has(corr)) {
      byCorridorMap.set(corr, {
        corridor: corr,
        clicks: 0,
        weightedAmountSum: 0,
        amountSamples: 0,
        verticals: new Set(),
        countries: new Set()
      });
    }
    const cEntry = byCorridorMap.get(corr);
    cEntry.clicks += clicks;
    cEntry.verticals.add(r.category);
    if (r.country && r.country !== "UNKNOWN") cEntry.countries.add(r.country);
    if (weightedAmt !== null) {
      cEntry.weightedAmountSum += weightedAmt;
      cEntry.amountSamples += samples;
    }

    // Agrégation par verticale
    const vert = r.category || "unknown";
    if (!byVerticalMap.has(vert)) {
      byVerticalMap.set(vert, {
        category: vert,
        clicks: 0,
        weightedAmountSum: 0,
        amountSamples: 0,
        corridors: new Set(),
        subVerticals: new Set()
      });
    }
    const vEntry = byVerticalMap.get(vert);
    vEntry.clicks += clicks;
    vEntry.corridors.add(corr);
    if (r.subVertical) vEntry.subVerticals.add(r.subVertical);
    if (weightedAmt !== null) {
      vEntry.weightedAmountSum += weightedAmt;
      vEntry.amountSamples += samples;
    }
  }

  const byCorridor = Array.from(byCorridorMap.values())
    .map((c) => ({
      corridor: c.corridor,
      clicks: c.clicks,
      avgSimulatedAmount: c.amountSamples > 0
        ? Number((c.weightedAmountSum / c.amountSamples).toFixed(2))
        : null,
      verticalsCount: c.verticals.size,
      countries: Array.from(c.countries).sort()
    }))
    .sort((a, b) => b.clicks - a.clicks);

  const byVertical = Array.from(byVerticalMap.values())
    .map((v) => ({
      category: v.category,
      subVerticals: Array.from(v.subVerticals).sort(),
      clicks: v.clicks,
      avgSimulatedAmount: v.amountSamples > 0
        ? Number((v.weightedAmountSum / v.amountSamples).toFixed(2))
        : null,
      corridorsCount: v.corridors.size
    }))
    .sort((a, b) => b.clicks - a.clicks);

  return { totalClicks, totalRows: rows.length, byCorridor, byVertical };
}

const collected = collectExportRows(EXPORTS_DIR);
const summary = summarize(collected.rows);

if (OUTPUT_JSON) {
  console.log(
    JSON.stringify(
      {
        exportsDir: EXPORTS_DIR,
        filesScanned: collected.filesScanned,
        skippedFiles: collected.skippedFiles,
        ...summary
      },
      null,
      2
    )
  );
  process.exit(0);
}

console.log("=== RÉSUMÉ CONSOLIDÉ XAALYA STORE ===");
console.log(`Dossier : ${EXPORTS_DIR}`);
console.log(`Fichiers analysés : ${collected.filesScanned} | Lignes agrégées : ${summary.totalRows} | Clics totaux : ${summary.totalClicks}`);

if (collected.skippedFiles.length > 0) {
  console.log("\nFichiers ignorés :");
  for (const s of collected.skippedFiles) {
    console.log(`  - ${s.file} : ${s.reason}`);
  }
}

console.log("\n--- Par couloir ---");
if (summary.byCorridor.length === 0) {
  console.log("Aucune donnée exploitable trouvée dans exports/.");
} else {
  console.table(
    summary.byCorridor.map((c) => ({
      Couloir: c.corridor,
      Clics: c.clicks,
      "Montant moy. simulé": c.avgSimulatedAmount ?? "-",
      Verticales: c.verticalsCount,
      Pays: c.countries.join(", ") || "-"
    }))
  );
}

console.log("\n--- Par verticale ---");
if (summary.byVertical.length === 0) {
  console.log("Aucune donnée verticale trouvée.");
} else {
  console.table(
    summary.byVertical.map((v) => ({
      Verticale: v.category,
      "Sous-verticales": v.subVerticals.join(", ") || "-",
      Clics: v.clicks,
      "Montant moy. simulé": v.avgSimulatedAmount ?? "-",
      Couloirs: v.corridorsCount
    }))
  );
}
