/**
 * Web3 Wallet — demo auth + activity logic.
 *
 * This is a local, client-side demo: wallets are stored in the browser's
 * localStorage, "addresses" are randomly generated (not real on-chain
 * addresses), and deposits/sends are simulated — nothing here touches a
 * real blockchain. The PIN is hashed with SHA-256 before it's stored,
 * which is a basic safeguard for a demo, not a substitute for real key
 * custody (seed phrases, hardware wallets, etc.) that a funds-holding
 * wallet would need.
 */

const STORAGE_PREFIX = "web3wallet:";

let currentUser = null; // wallet name of the session that's currently unlocked

function getEl(id) {
  return document.getElementById(id);
}

function setMessage(text, type) {
  const el = getEl("message");
  el.textContent = text;
  el.className = "message" + (type ? " " + type : "");
}

function spinDial() {
  const dial = getEl("dial");
  dial.classList.remove("spin");
  void dial.offsetWidth; // restart the animation
  dial.classList.add("spin");
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomHex(length) {
  const bytes = new Uint8Array(length / 2);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function generateAddress() {
  return "0x" + randomHex(40);
}

function readInputs() {
  const username = getEl("username").value.trim();
  const pin = getEl("pin").value.trim();
  return { username, pin };
}

function validateInputs(username, pin) {
  if (!username) return "Enter a wallet name.";
  if (!/^\d{4}$/.test(pin)) return "PIN must be exactly 4 digits.";
  return null;
}

/* ---------- storage ---------- */

function loadWallet(username) {
  const raw = localStorage.getItem(STORAGE_PREFIX + username);
  return raw ? JSON.parse(raw) : null;
}

function saveWallet(username, wallet) {
  localStorage.setItem(STORAGE_PREFIX + username, JSON.stringify(wallet));
}

/* ---------- auth ---------- */

async function createWallet() {
  const { username, pin } = readInputs();
  const validationError = validateInputs(username, pin);
  spinDial();

  if (validationError) {
    setMessage(validationError, "error");
    return;
  }
  if (loadWallet(username)) {
    setMessage("A wallet with that name already exists. Try logging in instead.", "error");
    return;
  }

  const pinHash = await sha256Hex(pin);
  const wallet = {
    pinHash,
    address: generateAddress(),
    balance: 0,
    history: [],
  };
  saveWallet(username, wallet);

  currentUser = username;
  setMessage("Wallet created.", "success");
  openDashboard({ sealed: true });
}

async function login() {
  const { username, pin } = readInputs();
  const validationError = validateInputs(username, pin);
  spinDial();

  if (validationError) {
    setMessage(validationError, "error");
    return;
  }

  const wallet = loadWallet(username);
  if (!wallet) {
    setMessage("No wallet found with that name.", "error");
    return;
  }

  const pinHash = await sha256Hex(pin);
  if (pinHash !== wallet.pinHash) {
    setMessage("Incorrect PIN.", "error");
    return;
  }

  currentUser = username;
  setMessage("");
  openDashboard({ sealed: false });
}

function logout() {
  currentUser = null;
  getEl("dashboard").classList.add("hidden");
  getEl("stamp").classList.remove("show");
  getEl("loginCard").classList.remove("hidden");
  getEl("username").value = "";
  getEl("pin").value = "";
  setMessage("");
}

/* ---------- dashboard ---------- */

function openDashboard({ sealed }) {
  getEl("loginCard").classList.add("hidden");
  getEl("dashboard").classList.remove("hidden");
  getEl("stamp").classList.toggle("show", sealed);
  getEl("pin").value = "";
  refreshDashboard();
}

function refreshDashboard() {
  if (!currentUser) return;
  const wallet = loadWallet(currentUser);
  if (!wallet) return;

  getEl("dashWalletName").textContent = currentUser;
  getEl("dashAddress").textContent = wallet.address;
  getEl("dashBalance").textContent = wallet.balance.toFixed(4);
  renderHistory(wallet); // defined in history.js
}

/* ---------- wallet actions ---------- */

function deposit() {
  if (!currentUser) return;
  const input = getEl("depositAmount");
  const amount = parseFloat(input.value);

  if (!Number.isFinite(amount) || amount <= 0) {
    setMessage("Enter a deposit amount greater than 0.", "error");
    return;
  }

  const wallet = loadWallet(currentUser);
  wallet.balance += amount;
  addHistoryEntry(wallet, "Deposit", amount); // defined in history.js
  saveWallet(currentUser, wallet);

  input.value = "";
  setMessage(`Deposited ${amount.toFixed(4)} ETH.`, "success");
  refreshDashboard();
}

function send() {
  if (!currentUser) return;
  const addressInput = getEl("sendAddress");
  const amountInput = getEl("sendAmount");
  const toAddress = addressInput.value.trim();
  const amount = parseFloat(amountInput.value);

  if (!/^0x[0-9a-fA-F]{40}$/.test(toAddress)) {
    setMessage("Enter a valid recipient address (0x + 40 hex characters).", "error");
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    setMessage("Enter a send amount greater than 0.", "error");
    return;
  }

  const wallet = loadWallet(currentUser);
  if (amount > wallet.balance) {
    setMessage("Insufficient balance for that send.", "error");
    return;
  }

  wallet.balance -= amount;
  addHistoryEntry(wallet, "Send", amount); // defined in history.js
  saveWallet(currentUser, wallet);

  addressInput.value = "";
  amountInput.value = "";
  setMessage(`Sent ${amount.toFixed(4)} ETH.`, "success");
  refreshDashboard();
}

async function receive() {
  if (!currentUser) return;
  const wallet = loadWallet(currentUser);

  try {
    await navigator.clipboard.writeText(wallet.address);
    setMessage("Your address was copied to the clipboard.", "success");
  } catch {
    setMessage(`Your address: ${wallet.address}`, "success");
  }
}

/* ---------- import / export / delete ---------- */

function exportWallet() {
  if (!currentUser) return;
  const wallet = loadWallet(currentUser);
  if (!wallet) return;
  const data = JSON.stringify(wallet, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentUser}-wallet.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function importWalletFromFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      const suggested = data.name || data.username || '';
      const name = prompt('Save imported wallet under name:', suggested) || null;
      if (!name) return;
      saveWallet(name, data);
      currentUser = name;
      setMessage('Wallet imported.', 'success');
      openDashboard({ sealed: false });
    } catch (e) {
      setMessage('Invalid wallet file.', 'error');
    }
  };
  reader.readAsText(file);
}

function handleImportClick() {
  const input = getEl('importFile');
  if (!input) return;
  input.value = '';
  input.click();
  input.onchange = (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (f) importWalletFromFile(f);
  };
}

function deleteWallet() {
  if (!currentUser) return;
  if (!confirm(`Delete wallet "${currentUser}"? This cannot be undone.`)) return;
  localStorage.removeItem(STORAGE_PREFIX + currentUser);
  localStorage.removeItem('currentWallet');
  currentUser = null;
  setMessage('Wallet deleted.', 'success');
  window.location.href = 'index.html';
}
