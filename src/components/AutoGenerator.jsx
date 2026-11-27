// src/components/AutoGenerator.jsx
import { useEffect, useRef, useState } from "react";
import { createMnemonic } from "../services/mnemonicService.js";
import { deriveNetworkAddress } from "../services/networkDerivationService.js";
import { addEntry, storageStats, formatBytes, exportPublicRecordsCsv, exportEncryptedRecords, clearBin, getAllEntries } from "../services/binService.js";

const BATCH_SIZE = 50; 
const TICK_MS = 100; 

const NETWORKS = ["ethereum", "bsc", "polygon", "tron", "bitcoin-legacy", "bitcoin-segwit", "bitcoin-taproot"];

export default function AutoGenerator() {
  const [running, setRunning] = useState(false);
  const [network, setNetwork] = useState("ethereum");
  const [wordCount, setWordCount] = useState(12);
  const [records, setRecords] = useState(0);
  const [stats, setStats] = useState(null);
  const [lastEntry, setLastEntry] = useState(null);
  const [recent, setRecent] = useState([]);
  const [errors, setErrors] = useState(0);
  const [backupPassword, setBackupPassword] = useState("");
  const [backupConfirm, setBackupConfirm] = useState("");
  const [backupRunning, setBackupRunning] = useState(false);
  const [backupProgress, setBackupProgress] = useState(null);
  
  const timer = useRef(null);
  const isProcessing = useRef(false);

  async function generateBatch() {
    if (isProcessing.current) return; 
    isProcessing.current = true;

    // We use a temporary array to hold the pairs locally first
    const batchPairs = [];
    let localErrors = 0;

    for (let i = 0; i < BATCH_SIZE; i++) {
      try {
        // 1. Generate secure entropy -> Phrase
        const phrase = createMnemonic(wordCount);
        // 2. Immediately derive address from that specific phrase
        const derived = deriveNetworkAddress(phrase, network);
        
        // 3. Bundle them as an inseparable pair (The Adjacency)
        batchPairs.push({
          createdAt: new Date().toISOString(),
          phrase: phrase,           // Locked together
          address: derived.address, // Locked together
          path: derived.path,
          network: derived.network,
        });
      } catch (e) {
        localErrors++;
      }
    }

    try {
      // Commit the bundled pairs to the bin
      // We await each to ensure the sequence is preserved in the DB
      for (const record of batchPairs) {
        await addEntry(record); 
      }

      // UI Update: Only update after the whole batch is safely stored
      if (batchPairs.length > 0) {
        const latest = batchPairs[batchPairs.length - 1];
        setLastEntry(latest);
        // We reverse the batch so the newest is at the top of the 'recent' list
        setRecent((prev) => [...[...batchPairs].reverse(), ...prev].slice(0, 20));
        
        const s = await storageStats();
        setStats(s);
        setRecords(s.records);
      }
      setErrors(prev => prev + localErrors);
    } catch (err) {
      console.error("Storage batch failure", err);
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

  // ... [Keep all your original JSX return logic here] ...
}
