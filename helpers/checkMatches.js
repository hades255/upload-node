import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { closePool, getPool } from "../db/client.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, "..");
const MATCHES_DIR = path.join(PROJECT_ROOT, "matches");
const FILE_PATTERN = /^(?:(\d+)_)?(\d+)\.json$/;

async function loadRichestAddresses() {
  const pool = getPool();
  const client = await pool.connect();

  try {
    const { rows } = await client.query(
      "SELECT address, balance FROM addresses",
    );
    const byAddress = new Map();
    for (const row of rows) {
      byAddress.set(row.address.toLowerCase(), Number(row.balance));
    }

    console.log(`Loaded ${byAddress.size} addresses from database`);
    return byAddress;
  } finally {
    client.release();
    await closePool();
  }
}

function listWalletFiles(folder) {
  if (!fs.existsSync(folder)) {
    return [];
  }

  return fs
    .readdirSync(folder)
    .map((name) => {
      const match = name.match(FILE_PATTERN);
      if (!match) return null;
      const prefix = match[1] ?? "";
      const index = parseInt(match[2], 10);
      return { name, prefix, index, path: path.join(folder, name) };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.prefix !== b.prefix) return a.prefix.localeCompare(b.prefix);
      return a.index - b.index;
    });
}

function checkWalletFile(filePath, richest) {
  const entries = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!Array.isArray(entries)) {
    throw new Error("Expected JSON array");
  }

  const matches = [];

  for (const entry of entries) {
    const seed = entry.seed;
    const privateKey = entry.privateKey;
    const addresses = entry.addresses;
    if (!Array.isArray(addresses)) continue;

    for (const item of addresses) {
      const addr = item?.address;
      if (!addr) continue;

      const key = addr.toLowerCase();
      if (!richest.has(key)) continue;

      matches.push({
        seed,
        privateKey,
        label: item.label,
        address: addr,
        path: item.path,
        balance: richest.get(key),
      });
    }
  }

  return matches;
}

/** Same logic as check.cjs — scan output/ against DB, write matches/ */
export async function runWalletCheck({
  walletFolder = path.join(PROJECT_ROOT, "output"),
  matchesDir = MATCHES_DIR,
} = {}) {
  const richest = await loadRichestAddresses();
  const files = listWalletFiles(walletFolder);

  if (files.length === 0) {
    console.log(`No wallet files found in ${walletFolder}`);
    return { filesChecked: 0, totalMatches: 0, filesWithMatches: 0 };
  }

  fs.mkdirSync(matchesDir, { recursive: true });

  let totalMatches = 0;
  let filesWithMatches = 0;

  for (const file of files) {
    const matches = checkWalletFile(file.path, richest);
    if (matches.length === 0) continue;

    const outPath = path.join(matchesDir, file.name);
    fs.writeFileSync(outPath, JSON.stringify(matches, null, 2) + "\n");

    totalMatches += matches.length;
    filesWithMatches += 1;
    console.log(
      `${file.name}: ${matches.length} match(es) -> matches/${file.name}`,
    );
  }

  console.log(
    `\nDone. Checked ${files.length} file(s). ${totalMatches} match(es) in ${filesWithMatches} file(s), saved to ${matchesDir}`,
  );

  return {
    filesChecked: files.length,
    totalMatches,
    filesWithMatches,
  };
}
