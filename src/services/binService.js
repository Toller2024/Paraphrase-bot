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

// Export only public-address metadata. Recovery phrases are deliberately excluded.
export async function createPublicAddressCsv(onProgress = () => {}) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const parts = ["recordId,createdAt,network,path,address\n"];
    let count = 0;
    let chunk = [];

    let tx;
    try {
      tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          if (chunk.length) parts.push(chunk.join(""));
          return;
        }

        const row = cursor.value || {};
        const fields = [
          row.id ?? "",
          row.createdAt ?? "",
          row.network ?? "",
          row.path ?? "",
          row.address ?? "",
        ];
        const csvRow = fields.map((value) => {
          const safe = String(value).replace(/"/g, '""');
          return '"' + safe + '"';
        }).join(",") + "\n";

        chunk.push(csvRow);
        count += 1;
        if (chunk.length >= 1000) {
          parts.push(chunk.join(""));
          chunk = [];
        }
        if (count % 1000 === 0) onProgress(count);
        cursor.continue();
      };
      request.onerror = () => reject(request.error || new Error("Could not read the local records."));
      tx.oncomplete = () => {
        db.close();
        if (chunk.length) parts.push(chunk.join(""));
        onProgress(count);
        resolve(new Blob(parts, { type: "text/csv;charset=utf-8" }));
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error("The export transaction failed."));
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error || new Error("The export was cancelled."));
      };
    } catch (error) {
      db.close();
      reject(error);
    }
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
      const csv = rows.map((row) => row.join(",")).join("\\r\\n");
      resolve(csv);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error("Could not export the local records."));
    };
  });
}
