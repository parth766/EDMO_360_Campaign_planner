import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Simple JSON file store so setup stays zero-config.
 * Locally it writes to ./data/store.json.
 * On serverless hosts like Vercel where the project folder is read-only,
 * it falls back to os.tmpdir()/edmo-360-store.json.
 */
function resolveStorePath() {
  if (process.env.STORE_PATH) {
    return process.env.STORE_PATH;
  }
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'edmo-360-store.json');
  }
  return path.join(process.cwd(), 'data', 'store.json');
}

const EMPTY_DB = {
  campaigns: [],
  auditLogs: [],
};

function readRawStore() {
  const filePath = resolveStorePath();
  if (!fs.existsSync(filePath)) {
    return { campaigns: [], auditLogs: [] };
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
  } catch {
    return { ...EMPTY_DB, campaigns: [], auditLogs: [] };
  }
}

function writeRawStore(data) {
  const filePath = resolveStorePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  // Write to a temp file and rename so partial writes don't corrupt the JSON.
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, filePath);
}

export function listCampaigns() {
  const db = readRawStore();
  return db.campaigns.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export function getCampaignById(id) {
  const db = readRawStore();
  return db.campaigns.find((campaign) => campaign.id === id) || null;
}

export function saveCampaign(campaign) {
  const db = readRawStore();
  const index = db.campaigns.findIndex((item) => item.id === campaign.id);
  const updated = { ...campaign, updatedAt: new Date().toISOString() };
  if (index === -1) {
    db.campaigns.unshift(updated);
  } else {
    db.campaigns[index] = updated;
  }
  writeRawStore(db);
  return updated;
}

export function deleteCampaignById(id) {
  const db = readRawStore();
  const before = db.campaigns.length;
  db.campaigns = db.campaigns.filter((item) => item.id !== id);
  if (db.campaigns.length === before) return false;
  writeRawStore(db);
  return true;
}

export function appendAuditLog(entry) {
  const db = readRawStore();
  const log = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  db.auditLogs.unshift(log);
  // Keep the most recent 250 logs so the JSON file stays small.
  db.auditLogs = db.auditLogs.slice(0, 250);
  writeRawStore(db);
  return log;
}

export function listAuditLogs(campaignId = null) {
  const db = readRawStore();
  if (!campaignId) return db.auditLogs;
  return db.auditLogs.filter((entry) => entry.campaignId === campaignId);
}
