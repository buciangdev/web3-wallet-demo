/**
 * Transaction history for the Web3 Wallet demo.
 *
 * Each wallet carries a `history` array of entries shaped like:
 *   { type: "Deposit" | "Send" | "Receive", amount, currency, date }
 *
 * This file only manages that array and renders it — auth.js is still
 * responsible for balances and persistence via saveWallet()/loadWallet().
 */

const MAX_HISTORY = 8;
const DEFAULT_CURRENCY = "ETH";

function addHistoryEntry(wallet, type, amount, currency = DEFAULT_CURRENCY) {
  wallet.history = wallet.history || [];

  wallet.history.push({
    type,
    amount,
    currency,
    date: new Date(),
  });

  // cap the log so it doesn't grow forever; oldest entries drop off first
  if (wallet.history.length > MAX_HISTORY) {
    wallet.history = wallet.history.slice(-MAX_HISTORY);
  }
}

function formatHistoryDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderHistory(wallet) {
  const list = document.getElementById("historyList");
  if (!list) return;

  const entries = (wallet.history || []).slice().reverse(); // newest first

  if (entries.length === 0) {
    list.innerHTML = '<li class="history-empty">No transactions yet.</li>';
    return;
  }

  list.innerHTML = entries
    .map((entry) => {
      const sign = entry.type === "Send" ? "-" : "+";
      const typeClass = entry.type.toLowerCase();
      return `<li class="history-item history-${typeClass}">
        <span class="history-type">${entry.type}</span>
        <span class="history-amount">${sign}${Number(entry.amount).toFixed(4)} ${entry.currency}</span>
        <span class="history-date">${formatHistoryDate(entry.date)}</span>
      </li>`;
    })
    .join("");
}
