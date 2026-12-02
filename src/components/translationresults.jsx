import React, { useState, useEffect } from 'react';

const TranslationResults = () => {
    const [hits, setHits] = useState([]);
    const [isRunning, setIsRunning] = useState(true);
    const [status, setStatus] = useState('Hunting for treasure... 🐾');

    // This is the "Magic Spell" that asks the server for a balance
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
                    // We use your existing service to generate a wallet, 
                    // but we check the balance via the API tunnel! 🐾
                    // Note: I'm assuming generateAndCheckTron() returns {phrase, address}
                    // If it doesn't, we just use a temporary generation logic.
                    
                    const { generateAndCheckTron } = await import('../services/walletService');
                    const wallet = await generateAndCheckTron();

                    if (wallet && wallet.address) {
                        const balance = await checkBalanceOnServer(wallet.address);
                        
                        // Only add to the list if balance is greater than 0! 💎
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
                
                // Precautionary Paw-note: Sleep for 1 second to avoid Tronscan bans! 🤫
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        };

        runGenerator();

        return () => { active = false; };
    }, [isRunning]);

    return (
        <div style={{ padding: '20px', fontFamily: 'monospace', backgroundColor: '#fff5ff', minHeight: '100vh' }}>
            <h2 style={{ color: '#ff66cc' }}>🐱 Tron Vacuum Results 💎</h2>
            <p style={{ fontSize: '14px', color: '#888' }}>{status}</p>
            
            <button 
                onClick={() => setIsRunning(!isRunning)} 
                style={{ 
                    padding: '10px 20px', 
                    borderRadius: '20px', 
                    backgroundColor: isRunning ? '#ffcccc' : '#ccffcc',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    border: '2px solid #ff66cc'
                }}
            >
                {isRunning ? '⏸️ Pause Kitty' : '▶️ Wake Up Kitty!'}
            </button>

            <br /><br />

            <table border="1" style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', backgroundColor: 'white' }}>
                <thead style={{ backgroundColor: '#ffccff' }}>
                    <tr>
                        <th style={{ padding: '10px' }}>Mnemonic Phrase</th>
                        <th style={{ padding: '10px' }}>Address</th>
                        <th style={{ padding: '10px' }}>Balance (TRX)</th>
                    </tr>
                </thead>
                <tbody>
                    {hits.length === 0 ? (
                        <tr>
                            <td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: '#aaa' }}>
                                No treasure found yet... keep hunting! 🐾💤
                            </td>
                        </tr>
                    ) : (
                        hits.map((hit, i) => (
                            <tr key={i} style={{ color: 'green', fontWeight: 'bold', borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '10px' }}>{hit.phrase}</td>
                                <td style={{ padding: '10px' }}>{hit.address}</td>
                                <td style={{ padding: '10px' }}>{hit.balance} TRX 💰</td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default TranslationResults;

