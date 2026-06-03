import fs from "node:fs";
import path from "node:path";
import { homedir } from "node:os";
import type { DeploymentRecord } from "./types.js";

const STORE_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(homedir(), ".agents-html-hub");
const STORE_FILE = path.join(STORE_DIR, "deployments.json");

function ensureStoreDir(): void {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
}

function ensureStoreFile(): void {
  ensureStoreDir();
  if (!fs.existsSync(STORE_FILE)) {
    fs.writeFileSync(STORE_FILE, JSON.stringify([], null, 2), "utf-8");
  }
}

function readStore(): DeploymentRecord[] {
  ensureStoreFile();
  const raw = fs.readFileSync(STORE_FILE, "utf-8");
  try {
    return JSON.parse(raw) as DeploymentRecord[];
  } catch {
    return [];
  }
}

function writeStore(records: DeploymentRecord[]): void {
  ensureStoreDir();
  fs.writeFileSync(STORE_FILE, JSON.stringify(records, null, 2), "utf-8");
}

export function getDeployments(): DeploymentRecord[] {
  const records = readStore();
  return records.sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );
}

export function getDeployment(folder: string, filename: string): DeploymentRecord | undefined {
  return readStore().find((r) => r.folder === folder && r.filename === filename);
}

export function upsertDeployment(record: DeploymentRecord): void {
  const records = readStore();
  const idx = records.findIndex((r) => r.folder === record.folder && r.filename === record.filename);
  if (idx >= 0) {
    records[idx] = record;
  } else {
    records.push(record);
  }
  writeStore(records);
}

export function removeDeployment(folder: string, filename: string): DeploymentRecord | null {
  const records = readStore();
  const idx = records.findIndex((r) => r.folder === folder && r.filename === filename);
  if (idx === -1) return null;
  const [removed] = records.splice(idx, 1);
  writeStore(records);
  return removed;
}
