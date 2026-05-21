import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, "..", "output");
const MAX_PER_FILE = 100;

let filePrefix = "0";
let fileIndex = 1;
let buffer = [];

export function initSave(mode) {
  filePrefix = String(mode);
  fileIndex = 1;
  buffer = [];
}

export function resetSave(startIndex = 1) {
  fileIndex = startIndex;
  buffer = [];
}

export function getSaveState() {
  return { filePrefix, fileIndex, bufferCount: buffer.length };
}

function fileName(index) {
  return `${filePrefix}_${String(index).padStart(16, "0")}.json`;
}

async function flush(index, entries) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const filePath = path.join(OUTPUT_DIR, fileName(index));
  await fs.writeFile(filePath, JSON.stringify(entries, null, 2), "utf8");
  console.log(`saved ${entries.length} entries -> ${filePath}`);
}

export async function appendRecord(record) {
  buffer.push(record);
  if (buffer.length > MAX_PER_FILE) {
    const savedIndex = fileIndex;
    await flush(fileIndex, buffer);
    buffer = [];
    fileIndex++;
    return savedIndex;
  }
  return null;
}

export async function flushRemaining() {
  if (buffer.length > 0) {
    await flush(fileIndex, buffer);
    buffer = [];
    fileIndex++;
  }
}
