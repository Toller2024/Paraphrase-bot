// src/components/AutoGenerator.jsx
import { useEffect, useRef, useState } from "react";
import { createMnemonic } from "../services/mnemonicService.js";
import { deriveNetworkAddress } from "../services/networkDerivationService.js";
import { addEntry, storageStats, clearBin } from "../services/binService.js"; // Assuming addEntry can handle arrays or we loop efficiently
import { TARGET_TRX_ADDRESSES } from "../data/targets.js";

// --- TURBO SETTINGS ---
const BATCH_SIZE = 500; // Generate 500 phrases per burst! ⚡️
const UI_UPDATE_INTERVAL = 1000; // Only update screen every 1 second to save CPU ⏱️

const NETWORKS = ["tron", "ethereum", "bsc", "polygon"];

export default function AutoGenerator() {
  const [running, setRunning] = useState(false);
  const [network, setNetwork] = useState("tron");
  const [wordCount, setWordCount] = useState(12);
  const [records, setRecords] = useState(0);
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [hits, setHits] = useState([]); 
  const [errors, setErrors] = useState(0);

  const isProcessing = useRef(false);
  const totalProcessedInSession = useRef(0);

  // This function does the heavy lifting! 🏋️‍♂️
  async function generateTurboBatch() {
    if (isProcessing.current) return; 
    isProcessing.current = true;

    const batchPairs = [];
    let localErrors = 0;

    // 1. HIGH-SPEED GENERATION PHASE 🏎️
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

        // TRIPWIRE: Instant check against your whale list 🎯
        if (TARGET_TRX_ADDRESSES.has(record.address)) {
          setHits(prev => [...prev, record]); 
          console.log(`%c 🎯 WHALE FOUND! ${record.address}`, 'color: gold; font-weight: bold; font-size: 20px;');
        }

        batchPairs.push(record);
      } catch (e) {
        localErrors++;
      }
    }

    try {
      // 2. BATCH STORAGE PHASE 📦
      // Instead of awaiting each one, we push them all to the service
      // Optimization: If your binService supports addEntries(array), use that!
      await Promise.all(batchPairs.map(record => addEntry(record)));

      totalProcessedInSession.current += batchPairs.length;
    } catch (err) {
      console.error("Turbo Storage failure", err);
    } finally {
      isProcessing.current = false;
    }
  }

  // Loop for generation - runs as fast as possible ⚡️
  useEffect(() => {
    let active = false;
    if (running) {
      active = true;
      const runLoop = async () => {
        while (active) {
          await generateTurboBatch();
          // Tiny pause to prevent browser total freeze
          await new Promise(resolve => setTimeout(resolve, 0)); 
        }
      };
      runLoop();
    }
    return () => { active = false; };
  }, [running, network, wordCount]);

  // Separate Loop for UI Updates - only once per second! ⏱️
  useEffect(() => {
    const uiTimer = setInterval(async () => {
      if (running) {
        const s = await storageStats();
        setStats(s);
        setRecords(s.records);
        // We only update the "recent" list occasionally to keep it smooth
      }
    }, UI_UPDATE_INTERVAL);
    return () => clearInterval(uiTimer);
  }, [running]);

  return (
    <section style={{ fontFamily: 'monospace' }}>
      <h2 style={{ color: '#ff4d4d', textAlign: 'center', textShadow: '2px 2px #000' }}>
        🚀 HYPER-VACUUM MODE ACTIVE 🚀
      </h2>

      {hits.length > 0 && (
        <div style={{ backgroundColor: 'gold', padding: '1rem', border: '5px solid red', marginBottom: '1rem', color: 'black', borderRadius: '15px', animation: 'blink 1s infinite' }}>
          <h3 style={{ margin: 0 }}>🔥 TARGETS DETECTED 🔥</h3>
          {hits.map((hit, i) => (
            <div key={i} style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>
              MATCH: {hit.address} | PHRASE: {hit.phrase}
            </div>
          ))}
        </div>
      )}

      <div style={{ marginBottom: '1rem', padding: '15px', background: '#111', color: '#0f0', borderRadius: '10px', border: '1px solid #0f0' }}>
        <div style={{ fontSize: '1.2rem' }}>
          <strong>Status:</strong> {running ? "⚡️ TURBO HUNTING..." : "💤 Idle"} <br/>
          <strong>Total Scanned:</strong> {records.toLocaleString()} <br/>
          <strong>Batch Speed:</strong> {BATCH_SIZE} phrases/burst <br/>
          <strong>Whales Monitored:</strong> {TARGET_TRX_ADDRESSES.size}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '20px' }}>
        <label style={{ color: 'white' }}>
          Network:{" "}
          <select value={network} onChange={(e) => setNetwork(e.target.value)} style={{ background: '#333', color: 'white' }}>
            {NETWORKS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>

        <label style={{ color: 'white' }}>
          Words:{" "}
          <select value={wordCount} onChange={(e) => setWordCount(Number(e.target.value))} style={{ background: '#333', color: 'white' }}>
            <option value={12}>12</option>
            <option value={24}>24</option>
          </select>
        </label>

        <button 
          onClick={() => setRunning((r) => !r)} 
          style={{ padding: '5px 20px', cursor: 'pointer', fontWeight: 'bold', backgroundColor: running ? '#ff4d4d' : '#4CAF50', color: 'white', border: 'none', borderRadius: '5px' }}
        >
          {running ? "🛑 STOP VACUUM" : "🚀 START TURBO HUNT"}
        </button>
      </div>
      {/* Keep your other buttons/tables below here */}
    </section>
  );
}
