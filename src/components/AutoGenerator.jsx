// src/components/AutoGenerator.jsx
import { useEffect, useRef, useState } from "react";
// Import createMnemonicBatch for the ultimate speed boost! ⚡️
import { createMnemonicBatch } from "../services/mnemonicService.js";
import { deriveNetworkAddress } from "../services/networkDerivationService.js";
import { addEntry, storageStats } from "../services/binService.js"; 
import { TARGET_TRX_ADDRESSES } from "../data/targets.js";

// --- ULTIMATE HUNTER SETTINGS ---
const BATCH_SIZE = 500; // 500 phrases per heart-beat! 💓
const UI_UPDATE_INTERVAL = 1000; // Keep UI smooth by updating once per second ⏱️

const NETWORKS = ["tron", "ethereum", "bsc", "polygon"];

export default function AutoGenerator() {
  const [running, setRunning] = useState(false);
  const [network, setNetwork] = useState("tron");
  const [wordCount, setWordCount] = useState(12);
  const [records, setRecords] = useState(0);
  const [stats, setStats] = useState(null);
  const [hits, setHits] = useState([]); 
  const [errors, setErrors] = useState(0);

  const isProcessing = useRef(false);

  // THE MASTER ENGINE ⚙️
  async function generateUltraBatch() {
    if (isProcessing.current) return; 
    isProcessing.current = true;

    try {
      // 1. INSTANT BATCH GENERATION 🏎️💨
      // We grab 500 phrases in one single call to the service!
      const phrases = createMnemonicBatch(BATCH_SIZE, wordCount);
      
      const batchPairs = [];
      let localErrors = 0;

      // 2. HIGH-SPEED DERIVATION & TRIPWIRE 🎯
      for (let i = 0; i < phrases.length; i++) {
        try {
          const phrase = phrases[i];
          const derived = deriveNetworkAddress(phrase, network);
          
          const record = {
            createdAt: new Date().toISOString(),
            phrase: phrase,
            address: derived.address,
            path: derived.path,
            network: derived.network,
          };

          // WHALE TRIPWIRE: Instant memory check 🐋
          if (TARGET_TRX_ADDRESSES.has(record.address)) {
            setHits(prev => [...prev, record]); 
            console.log(`%c 🎯 WHALE DETECTED! ${record.address}`, 'color: gold; font-weight: bold; font-size: 24px; background: black;');
          }

          batchPairs.push(record);
        } catch (e) {
          localErrors++;
        }
      }

      // 3. ASYNC STORAGE DUMP 📦
      // We use Promise.all to fire all save requests simultaneously
      await Promise.all(batchPairs.map(record => addEntry(record)));
      
      setErrors(prev => prev + localErrors);

    } catch (err) {
      console.error("Ultra-Hunter failure 🐾:", err);
    } finally {
      isProcessing.current = false;
    }
  }

  // THE INFINITE HUNT LOOP 🌀
  useEffect(() => {
    let active = false;
    if (running) {
      active = true;
      const runLoop = async () => {
        while (active) {
          await generateUltraBatch();
          // This tiny breath prevents the browser from thinking the page has crashed 🐾
          await new Promise(resolve => setTimeout(resolve, 0)); 
        }
      };
      runLoop();
    }
    return () => { active = false; };
  }, [running, network, wordCount]);

  // UI REFRESH LOOP 🎨
  useEffect(() => {
    const uiTimer = setInterval(async () => {
      if (running) {
        const s = await storageStats();
        setStats(s);
        setRecords(s.records);
      }
    }, UI_UPDATE_INTERVAL);
    return () => clearInterval(uiTimer);
  }, [running]);

  return (
    <section style={{ fontFamily: 'monospace', padding: '20px' }}>
      <h2 style={{ color: '#ff4d4d', textAlign: 'center', textShadow: '2px 2px #000', fontSize: '2rem' }}>
        👑 ULTRA-HUNTER VACUUM v2.0 👑
      </h2>

      {hits.length > 0 && (
        <div style={{ backgroundColor: 'gold', padding: '1rem', border: '5px solid red', marginBottom: '1rem', color: 'black', borderRadius: '15px', boxShadow: '0 0 20px red' }}>
          <h3 style={{ margin: 0, textAlign: 'center' }}>🔥 TARGETS CAPTURED 🔥</h3>
          {hits.map((hit, i) => (
            <div key={i} style={{ fontWeight: 'bold', fontSize: '1.2rem', borderBottom: '1px solid black', margin: '5px 0' }}>
              MATCH: {hit.address} | PHRASE: {hit.phrase}
            </div>
          ))}
        </div>
      )}

      <div style={{ marginBottom: '1rem', padding: '15px', background: '#000', color: '#0f0', borderRadius: '10px', border: '2px solid #0f0', lineHeight: '1.6' }}>
        <div style={{ fontSize: '1.2rem' }}>
          <strong>Status:</strong> {running ? "⚡️ MAXIMUM VELOCITY..." : "💤 Sleeping Kitty"} <br/>
          <strong>Total Scanned:</strong> {records.toLocaleString()} <br/>
          <strong>Processing Power:</strong> {BATCH_SIZE} phrases/burst <br/>
          <strong>Whale Watchlist:</strong> {TARGET_TRX_ADDRESSES.size} addresses
        </div>
      </div]

      <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', marginBottom: '20px' }}>
        <label style={{ color: 'white', display: 'flex', flexDirection: 'column' }}>
          Network:{" "}
          <select value={network} onChange={(e) => setNetwork(e.target.value)} style={{ background: '#333', color: 'white', padding: '5px', borderRadius: '5px' }}>
            {NETWORKS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>

        <label style={{ color: 'white', display: 'flex', flexDirection: 'column' }}>
          Words:{" "}
          <select value={wordCount} onChange={(e) => setWordCount(Number(e.target.value))} style={{ background: '#333', color: 'white', padding: '5px', borderRadius: '5px' }}>
            <option value={12}>12</option>
            <option value={24}>24</option>
          </select>
        </label>

        <button 
          onClick={() => setRunning((r) => !r)} 
          style={{ padding: '10px 30px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem', backgroundColor: running ? '#ff4d4d' : '#4CAF50', color: 'white', border: 'none', borderRadius: '5px', boxShadow: '0 4px #999' }}
        >
          {running ? "🛑 STOP VACUUM" : "🚀 ACTIVATE ULTRA-HUNT"}
        </button>
      </div>
    </section>
  );
}
