import React, { useState, useEffect } from 'react';

const TranslationResults = () => {
    const [hits, setHits] = useState([]);
    const [isRunning, setIsRunning] = useState(true);

    const checkBalanceOnServer = async (address) => {
        try {
            const res = await fetch('/api/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ address }),
            });
            const data = await res.json();
            return data.balance;
        } catch (err) {
            return null;
        }
    };

    useEffect(() => {
        let active = true;

        const runGenerator = async () => {
            while (active && isRunning) {
                try {
                    const { generateAndCheckTron } = await import('../services/walletService');
                    const wallet = await generateAndCheckTron();

                    if (wallet && wallet.address) {
                        const balance = await checkBalanceOnServer(wallet.address);
                        if (balance && balance > 0) {
                            setHits(prev => [...prev, { 
                                phrase: wallet.phrase, 
                                address: wallet.address, 
                                balance: balance 
                            }]);
                        }
                    }
                } catch (error) {
                    console.log("Kitty tripped! 🐾", error);
                }
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        };

        runGenerator();
        return () => { active = false; };
    }, [isRunning]);

    return (
        <div className="shell">
            <div className="panel">
                <div className="panel-heading">
                    <h2>🐱 Tron Vacuum Results</h2>
                    <button 
                        className="secondary" 
                        onClick={() => setIsRunning(!isRunning)}
                        style={{ padding: '5px 15px', fontSize: '10px' }}
                    >
                        {isRunning ? '⏸ Pause Hunting' : '▶ Resume Hunting'}
                    </button>
                </div>

                <div className="results-heading">
                    <span>Found Treasures</span>
                    <span>{hits.length} Hits</span>
                </div>

                <div className="sample-results">
                    {hits.length === 0 ? (
                        <div className="sample-card" style={{ textAlign: 'center', color: '#9ca9bf' }}>
                            <p>Searching the blockchain... <br/>No treasure found yet, keep the kitty hunting! 🐾💤</p>
                        </div>
                    ) : (
                        hits.map((hit, i) => (
                            <div key={i} className="sample-card">
                                <div className="sample-card-heading">
                                    <strong>Hit #{i + 1}</strong>
                                    <span className="status good">MATCHED ✨</span>
                                </div>
                                <div className="sample-meta">Mnemonic Phrase:</div>
                                <div className="sample-words">
                                    <span>{hit.phrase}</span>
                                </div>
                                <div className="sample-meta" style={{ marginTop: '10px' }}>Address & Balance:</div>
                                <code className="sample-address">{hit.address}</code>
                                <div className="balance-result" style={{ marginTop: '10px', padding: '10px' }}>
                                    <strong>{hit.balance} TRX</strong>
                                    <p>Balance verified via Tronscan API 🐾</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default TranslationResults;
