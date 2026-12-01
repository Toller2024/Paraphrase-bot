import React, { useState, useEffect } from 'react';
import { generateAndCheckTron } from '../services/walletService';

const TranslationResults = () => {
    const [hits, setHits] = useState([]);

    useEffect(() => {
        const runGenerator = async () => {
            while (true) { // Infinite loop for continuous generation
                // Check in batches of 5 for speed vs stability
                const batch = await Promise.all(
                    Array.from({ length: 5 }, () => generateAndCheckTron())
                );

                const filteredHits = batch.filter(hit => hit !== null);
                
                if (filteredHits.length > 0) {
                    setHits(prev => [...prev, ...filteredHits]);
                }
                // Tiny sleep to prevent browser crash, but keeps it "real-time"
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        };

        runGenerator();
    }, []);

    return (
        <div style={{ padding: '20px', fontFamily: 'monospace' }}>
            <h2>Tron Vacuum Results</h2>
            <table border="1" style={{ width: '100%', textAlign: 'left' }}>
                <thead>
                    <tr>
                        <th>Mnemonic Phrase</th>
                        <th>Address</th>
                        <th>Balance (TRX)</th>
                    </tr>
                </thead>
                <tbody>
                    {hits.map((hit, i) => (
                        <tr key={i} style={{ color: 'green', fontWeight: 'bold' }}>
                            <td>{hit.phrase}</td>
                            <td>{hit.address}</td>
                            <td>{hit.balance} TRX</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default TranslationResults;
