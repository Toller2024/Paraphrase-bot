// src/services/binService.js
// Local storage "bin" for auto-generated phrase + address records.
// Uses IndexedDB; all data stays in the browser — nothing is uploaded.

const DB_NAME = "paraphrase-bin";
const STORE = "entries";
const VERSION = 1;

function openDb() {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is unavailable in this browser context."));
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        store.createIndex("createdAt", "createdAt");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function addEntry(record) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).add(record);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function countEntries() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).count();
    req.onsuccess = () => { resolve(req.result); db.close(); };
    req.onerror = () => { reject(req.error); db.close(); };
  });
}

export async function getAllEntries(limit = 100) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll(null, limit);
    req.onsuccess = () => { resolve(req.result); db.close(); };
    req.onerror = () => { reject(req.error); db.close(); };
  });
}

export async function clearBin() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).clear();
    req.onsuccess = () => { resolve(); db.close(); };
    req.onerror = () => { reject(req.error); db.close(); };
  });
}

// Total records + exact storage usage of this origin (the bin) + browser quota.
export async function storageStats() {
  const count = await countEntries();
  const est = globalThis.navigator?.storage?.estimate
    ? await navigator.storage.estimate()
    : {};
  return {
    records: count,
    usageBytes: est.usage ?? 0,
    quotaBytes: est.quota ?? 0,
  };
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(2)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}


// Export only non-secret metadata. Recovery phrases are deliberately excluded.
export async function exportPublicRecordsCsv() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const rows = [
      ["recordId", "createdAt", "network", "path", "address"]
    ];
    const req = store.openCursor();

    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const record = cursor.value || {};
      const fields = [
        record.id ?? "",
        record.createdAt ?? "",
        record.network ?? "",
        record.path ?? "",
        record.address ?? "",
      ];
      rows.push(fields.map((value) => {
        const text = String(value);
        return `"${text.replace(/"/g, '""')}"`;
      }));
      cursor.continue();
    };

    req.onerror = () => {
      db.close();
      reject(req.error || new Error("Could not read the local records."));
    };
    tx.oncomplete = () => {
      db.close();
      const csv = rows.map((row) => row.join(",")).join("\r\n");
      resolve(csv);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error("Could not export the local records."));
    };
  });
}


// Encrypted local-only backup: every phrase stays paired with its original record.
function backupBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
async function readBackupBatch(afterId, limit) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const range = afterId == null ? null : IDBKeyRange.lowerBound(afterId, true);
    const request = tx.objectStore(STORE).openCursor(range);
    const rows = [];
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      rows.push(cursor.value);
      if (rows.length < limit) cursor.continue();
    };
    request.onerror = () => { db.close(); reject(request.error || new Error("Could not read records.")); };
    tx.oncomplete = () => { db.close(); resolve(rows); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error("Could not read records.")); };
  });
}
export async function exportEncryptedRecords(password, onProgress = () => {}) {
  if (!globalThis.crypto?.subtle || !globalThis.isSecureContext) throw new Error("Secure encryption is unavailable. Open this site over HTTPS.");
  if (typeof password !== "string" || password.length < 14) throw new Error("Use a backup password with at least 14 characters.");
  const total = await countEntries();
  if (!total) throw new Error("There are no stored records to back up.");
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
  const iterations = 600000;
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt"]
  );
  const header = {
    format: "Paraphrase Bot encrypted local backup", version: 1,
    createdAt: new Date().toISOString(), recordCount: total,
    encryption: { algorithm: "AES-GCM-256", kdf: "PBKDF2-SHA-256", iterations, salt: backupBase64(salt) },
    chunks: []
  };
  const parts = [JSON.stringify(header).slice(0, -1) + ',"chunks":['];
  let afterId = null, completed = 0, chunkIndex = 0;
  while (completed < total) {
    const rows = await readBackupBatch(afterId, 250);
    if (!rows.length) break;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(rows)));
    if (chunkIndex) parts.push(",");
    parts.push(JSON.stringify({ index: chunkIndex++, iv: backupBase64(iv), data: backupBase64(new Uint8Array(ciphertext)) }));
    completed += rows.length;
    afterId = rows[rows.length - 1].id;
    onProgress({ completed, total });
  }
  if (completed !== total) throw new Error(`Backup stopped early: ${completed} of ${total} records read. The original bin was not changed.`);
  parts.push("]}");
  return { blob: new Blob(parts, { type: "application/json" }), count: completed };
}
