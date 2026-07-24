async function updatePrices() {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,tether&vs_currencies=usd"
    );
    if (!res.ok) throw new Error('Network response was not ok');
    const prices = await res.json();

    const fmt = (n) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(n));

    // update multiple possible IDs used in your HTML
    const mappings = [
      ["btcPrice", prices.bitcoin?.usd],
      ["ethPrice", prices.ethereum?.usd],
      ["solPrice", prices.solana?.usd],
      ["usdtPrice", prices.tether?.usd],

      // also update existing USD cells in dashboard.html
      ["btcUSD", prices.bitcoin?.usd],
      ["ethUSD", prices.ethereum?.usd],
      ["solUSD", prices.solana?.usd],
      ["usdtUSD", prices.tether?.usd],
    ];

    for (const [id, value] of mappings) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.textContent = (value == null) ? '—' : fmt(value);
    }
    // compute portfolio total USD if a wallet is open
    const current = localStorage.getItem('currentWallet');
    if (current) {
      try {
        const raw = localStorage.getItem('web3wallet:' + current);
        if (raw) {
          const wallet = JSON.parse(raw);
          const btc = Number(wallet.portfolio?.BTC || 0);
          const eth = Number(wallet.portfolio?.ETH || 0);
          const sol = Number(wallet.portfolio?.SOL || 0);
          const usdt = Number(wallet.portfolio?.USDT || 0);
          const total = (btc * (prices.bitcoin?.usd || 0)) + (eth * (prices.ethereum?.usd || 0)) + (sol * (prices.solana?.usd || 0)) + (usdt * (prices.tether?.usd || 0));
          const pEl = document.getElementById('portfolioUSD');
          if (pEl) pEl.textContent = 'Total value: ' + fmt(total);
        }
      } catch (e) {
        console.error('portfolio total error', e);
      }
    }
  } catch (e) {
    console.error('updatePrices error', e);
  }
}

// initial call and periodic refresh
let priceInterval = null;

function startPricePolling(){
  // run immediately then every 30s
  updatePrices();
  if (priceInterval) clearInterval(priceInterval);
  priceInterval = setInterval(updatePrices, 30000);
}

function stopPricePolling(){
  if (priceInterval) clearInterval(priceInterval);
  priceInterval = null;
}

// visibility handling: pause when page hidden to avoid wasted requests
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPricePolling(); else startPricePolling();
});

startPricePolling();
