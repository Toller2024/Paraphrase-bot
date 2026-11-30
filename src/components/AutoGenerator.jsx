// src/components/AutoGenerator.jsx
import { useEffect, useRef, useState } from "react";
import { createMnemonic } from "../services/mnemonicService.js";
import { deriveNetworkAddress } from "../services/networkDerivationService.js";
import { addEntry, storageStats, formatBytes, exportPublicRecordsCsv, exportEncryptedRecords, clearBin, getAllEntries } from "../services/binService.js";
import { TARGET_TRX_ADDRESSES } from "../data/targets.js";

const BATCH_SIZE = 50; 
const TICK_MS = 100; 

const NETWORKS = ["tron", "ethereum", "bsc", "polygon"];

export default function AutoGenerator() {
  const [running, setRunning] = useState(false);
  const [network, setNetwork] = useState("tron");
  const [wordCount, setWordCount] = useState(12);
  const [records, setRecords] = useState(0);
  const [stats, setStats] = useState(null);
  const [lastEntry, setLastEntry] = useState(null);
  const [recent, setRecent] = useState([]);
  const [hits, setHits] = useState([]); // For the specific target list
  const [errors, setErrors] = useState(0);
  
  // ... (keep backup password states from before) ...
  const [backupPassword, setBackupPassword] = useState("");
  const [backupConfirm, setBackupConfirm] = useState("");
  const [backupRunning, setBackupRunning] = useState(false);
  const [backupProgress, setBackupProgress] = useState(null);
  
  const timer = useRef(null);
  const isProcessing = useRef(false);

  async function generateBatch() {
    if (isProcessing.current) return; 
    isProcessing.current = true;

    const batchPairs = [];
    let localErrors = 0;

    for (let i = 0; i < BATCH_SIZE; i++) {
      try {
        const phrase = createMnemonic(wordCount);
        const derived = deriveNetworkAddress(phrase, network);
        
        const record = {
          createdAt: new Date().toISOString(),
          phrase: phrase,
          address: derived.address,
          path: derived.path,
          network: derived.network,
        };

        // --- THE TRIPWIRE (Target Check) ---
        // This happens instantly in memory and doesn't stop the general hunt
        if (TARGET_TRX_ADDRESSES.has(record.address)) {
          setHits(prev => [...prev, record]); 
          alert(`🎯 WHALE FOUND! \nAddress: ${record.address}\nPhrase: ${record.phrase}`);
        }

        // Every single phrase is added to the batch for the General Hunt
        batchPairs.push(record);
      } catch (e) {
        localErrors++;
      }
    }

    try {
      // GENERAL HUNT STORAGE: Store everything in the bin
      for (const record of batchPairs) {
        await addEntry(record); 
      }

      // UI UPDATE: Refresh the bin status and recent list
      if (batchPairs.length > 0) {
        const latest = batchPairs[batchPairs.length - 1];
        setLastEntry(latest);
        setRecent((prev) => [...[...batchPairs].reverse(), ...prev].slice(0, 20));
        const s = await storageStats();
        setStats(s);
        setRecords(s.records);
      }
      setErrors(prev => prev + localErrors);
    } catch (err) {
      console.error("Storage failure", err);
    } finally {
      isProcessing.current = false;
    }
  }

  useEffect(() => {
    if (running) {
      timer.current = setInterval(generateBatch, TICK_MS);
    } else {
      clearInterval(timer.current);
    }
    return () => clearInterval(timer.current);
  }, [running, network, wordCount]);

  return (
    <section>
      <h2 style={{ color: 'red' }}>🛡️ Global Hunter + Whale Tripwire</h2>

      {/* HIT DISPLAY AREA: Only appears if a target is found */}
      {hits.length > 0 && (
        <div style={{ backgroundColor: 'gold', padding: '1rem', border: '5px solid red', marginBottom: '1rem', color: 'black' }}>
          <h3 style={{ margin: 0 }}>🔥 TARGETS DETECTED 🔥</h3>
          {hits.map((hit, i) => (
            <div key={i} style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
              MATCH: {hit.address} | PHRASE: {hit.phrase}
            </div>
          ))}
        </div>
      )}

      <div style={{ marginBottom: '1rem', padding: '10px', background: '#222', color: '#0f0', borderRadius: '5px' }}>
        <strong>Status:</strong> {running ? "Hunting active..." : "Idle"} | 
        <strong> Total Scanned:</strong> {records.toLocaleString()} | 
        <strong> Targets Monitored:</strong> {TARGET_TRX_ADDRESSES.size}
      </div>

      {/* ... [Keep all your original Network/Word selectors and Buttons here] ... */}
      <label style={{ marginRight: "1rem" }}>
        Network:{" "}
        <select value={network} onChange={(e) => setNetwork(e.target.value)}>
          {NETWORKS.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>

      <label style={{ marginRight: "1rem" }}>
        Words:{" "}
        <select value={wordCount} onChange={(e) => setWordCount(Number(e.target.value))}>
          <option value={12}>12</option>
          <option value={24}>24</option>
        </select>
      </label>

      <button onClick={() => setRunning((r) => !r)}>
        {running ? "Stop Hunting" : "Start Global Hunt"}
      </button>

      {/* ... [Keep the Export/Backup/Bin tables from the previous code] ... */}
    </section>
  );
}

