import TronWeb from 'tronweb';
import * as bip39 from 'bip39';
import { Buffer } from 'buffer';

// Initialize TronWeb with TronGrid
const tronWeb = new TronWeb({ 
    fullHost: 'https://api.trongrid.io', 
    privateKey: 'NOT_NEEDED_FOR_CHECKING' 
});

export const generateAndCheckTron = async () => {
    try {
        // 1. Generate high-speed mnemonic
        const mnemonic = bip39.generateMnemonic();
        
        // 2. Derive Tron Address from Mnemonic
        const seed = bip39.mnemonicToSeedSync(mnemonic);
        // Tron uses a specific derivation; for brute-force, we derive the private key
        const privateKey = seed.slice(0, 32).toString('hex'); 
        const address = tronWeb.address.fromPrivateKey(privateKey);

        // 3. Check Balance via TronGrid (Fastest way)
        const balanceSun = await tronWeb.trx.getBalance(address);
        const balanceTRX = balanceSun / 1000000; // Convert SUN to TRX

        // 4. The Filter: Only keep if balance > 0
        if (balanceTRX > 0) {
            return {
                phrase: mnemonic,
                address: address,
                balance: balanceTRX
            };
        }
    } catch (error) {
        console.error("Generation error: ", error);
    }
    return null; // Dispose of empty wallets immediately
};
