const axios = require('axios');

export default async function handler(req, res) {
  const { address } = req.body;
  if (!address) return res.status(400).json({ error: 'No address, no treat! 🍬' });

  try {
    const response = await axios.get(`https://apilist.tronscan.org/api/account/${address}`);
    const balance = response.data.balance / 1000000;
    res.status(200).json({ balance });
  } catch (e) {
    res.status(500).json({ error: 'Kitty tripped! 🐾' });
  }
}
