import { useMemo, useState, useEffect, useRef } from "react";
import { createMnemonic, checkMnemonic } from "./services/mnemonicService.js";
import { deriveNetworkAddress } from "./services/networkDerivationService.js";
import { fetchPublicAddressBalance } from "./services/balanceMonitorService.js";
import AutoGenerator from "./components/AutoGenerator.jsx";

export default function App() {
  // --- Existing States ---
  const [wordCount, setWordCount] = useState(12);
  const [phrase, setPhrase] = useState("");
  const [network, setNetwork] = useState("ethereum");
  const [generated, setGenerated] = useState(0);
  const [error, setError] = useState("");
  
  // --- SNIPER STATES ---
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [hits, setHits] = useState([]); // Store wallets with balances here
  const loopRef = useRef(null);

  // This is the core "Sniper" logic
  async function sniperLoop() {
    try {
      // 1. Generate Phrase
      const nextPhrase = createMnemonic(wordCount);
      const selfCheck = checkMnemonic(nextPhrase);
      if (!selfCheck.valid) return sniperLoop(); // Skip and try again immediately

      // 2. Derive Addresses for multiple networks (The "Cast Net")
      const networksToScan = ["ethereum", "tron", "bsc", "polygon"];
      
      for (const net of networksToScan) {
        try {
          const derived = deriveNetworkAddress(nextPhrase, net);
          const address = derived.address;

          // 3. INSTANT BALANCE CHECK (The "Filter")
          // We do this in the background for every single address generated
          const balanceData = await fetchPublicAddressBalance(net === 'ethereum' ? 'ethereum' : net, address);
          
          // If the balance is NOT zero (or exposure tier is not 'NONE')
          if (balanceData && balanceData.exposureTier !== "NONE") {
            console.log(`💰 HIT FOUND! Address: ${address} | Balance: ${balanceData.exposureTier}`);
            setHits(prev => [{ 
              phrase: nextPhrase, 
              address: address, 
              network: net, 
              balance: balanceData.exposureTier 
            }, ...prev]);
          }
        } catch (e) {
          // Ignore derivation/balance errors to keep the loop fast
        }
      }

      // Update UI to show it's working
      setPhrase(nextPhrase);
      setGenerated(prev => prev + 1);

    } catch (err) {
      console.error("Loop Error:", err);
    }

    // Recurse immediately to create an infinite loop
    if (isAutoRunning) {
      setTimeout(sniperLoop, 10); // 10ms delay to prevent browser crash
    }
  }

  // Control the loop starting/stopping
  useEffect(() => {
    if (isAutoRunning) {
      sniperLoop();
    } else {
      clearTimeout(loopRef.current);
    }
  }, [isAutoRunning]);

  // --- UI Logic ---
  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark">PS</div>
        <div><strong>PHRASE SNIPER v1.0</strong><span>AUTO-SCAN MODE</span></div>
        <span className="local-pill" style={{backgroundColor: isAutoRunning ? 'green' : 'red'}}>
          ● {isAutoRunning ? "SNIPING" : "IDLE"}
        </span>
      </header>

      {/* CONTROL PANEL */}
      <section className="panel">
        <div className="panel-heading">
          <div><p className="eyebrow">CONTROL</p><h2>Automation</h2></div>
          <span className="counter">{generated} checked</span>
        </div>
        <button 
          className={`primary ${isAutoRunning ? 'stop-btn' : ''}`} 
          onClick={() => setIsAutoRunning(!isAutoRunning)}
        >
          {isAutoRunning ? "STOP SNIPER" : "START AUTO-GEN & SCAN"} 🚀
        </button>
      </section>

      {/* THE HIT LIST - Where the money is found */}
      <section className="panel" style={{border: '2px solid gold'}}>
        <div className="panel-heading">
          <div><p className="eyebrow">00 / THE VAULT</p><h2>Found Balances</h2></div>
          <span className="tag" style={{backgroundColor: 'gold', color: 'black'}}>{hits.length} HITS</span>
        </div>
        <div className="hit-list">
          {hits.length === 0 ? <p>No balances found yet. Keep sniping...</p> : 
            hits.map((hit, i) => (
              <div key={i} className="hit-item" style={{background: '#222', padding: '10px', margin: '5px 0', borderRadius: '5px'}}>
                <strong>{hit.network.toUpperCase()} | {hit.balance}</strong><br/>
                <code>{hit.address}</code><br/>
                <small>Phrase: {hit.phrase}</small>
              </div>
            ))
          }
        </div>
      </section>

      {/* Keep your existing Phrase Display and Compatibility panels below this... */}
      <section className="panel">
         <div className="panel-heading"><h2>Current Live Phrase</h2></div>
         <div className="phrase-box">{phrase}</div>
      </section>
      {/* ... rest of your existing code ... */}
    </main>
  );
}
