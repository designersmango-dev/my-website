import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_SITE_DATA } from '../src/data/seedData';
import type { Inquiry, SiteData } from '../src/types/travel';

export interface AdminCredentialRecord {
  email: string;
  salt: string;
  passwordHash: string;
  claimedAt: string;
}

export interface PersistedDatabase {
  site: SiteData;
  inquiries: Inquiry[];
  adminAuth: AdminCredentialRecord | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'store.json');

function assertConfinedPath(filePath: string): void {
  const normalizedBase = DATA_DIR + path.sep;
  if (!filePath.startsWith(normalizedBase)) {
    throw new Error('Storage path outside confined data directory.');
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function cloneInitialDatabase(): PersistedDatabase {
  return {
    site: structuredClone(INITIAL_SITE_DATA),
    inquiries: [],
    adminAuth: null,
  };
}

let cachedDb: PersistedDatabase | null = null;

export function readDatabase(): PersistedDatabase {
  if (cachedDb) {
    return cachedDb;
  }
  assertConfinedPath(DB_FILE);
  ensureDataDir();

  if (!fs.existsSync(DB_FILE)) {
    const initial = cloneInitialDatabase();
    writeDatabase(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    const hydrated: PersistedDatabase = {
      site: parsed.site ?? structuredClone(INITIAL_SITE_DATA),
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      adminAuth: parsed.adminAuth ?? null,
    };
    cachedDb = hydrated;
    return hydrated;
  } catch {
    const fallback = cloneInitialDatabase();
    writeDatabase(fallback);
    return fallback;
  }
}

export function writeDatabase(db: PersistedDatabase): void {
  assertConfinedPath(DB_FILE);
  ensureDataDir();
  cachedDb = db;
  const tempFile = path.resolve(DATA_DIR, `store.${process.pid}.tmp`);
  assertConfinedPath(tempFile);
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}
