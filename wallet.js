const STORAGE_PREFIX = "web3wallet:";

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
  void dial.offsetWidth;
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
  if (!username) {
    return "Enter a wallet name.";
  }
  if (!/^\d{4}$/.test(pin)) {
    return "PIN must be exactly 4 digits.";
  }
  return null;
}

function loadWallet(username) {
  const raw = localStorage.getItem(STORAGE_PREFIX + username);
  return raw ? JSON.parse(raw) : null;
}

function saveWallet(username, wallet) {
  localStorage.setItem(STORAGE_PREFIX + username, JSON.stringify(wallet));
}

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
    portfolio: {
      BTC: 0,
      ETH: 0,
      SOL: 0,
      USDT: 0
    },
    history: [],
    // keep a simple total balance property for UI compatibility
    balance: 0,
  };
  saveWallet(username, wallet);

  setMessage("Wallet created.", "success");
  localStorage.setItem("currentWallet", username);
  window.location.href = "dashboard.html";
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

  setMessage("");
  localStorage.setItem("currentWallet", username);
  window.location.href = "dashboard.html";
}

function showDashboard(username, wallet, { sealed }) {
  getEl("loginCard").classList.add("hidden");
  const dashboard = getEl("dashboard");
  dashboard.classList.remove("hidden");

  getEl("dashWalletName").textContent = username;
  getEl("dashAddress").textContent = wallet.address;
  getEl("dashBalance").textContent = wallet.balance.toFixed(4);

  const stamp = getEl("stamp");
  stamp.classList.toggle("show", sealed);

  getEl("pin").value = "";
}

function lockWallet() {
  getEl("dashboard").classList.add("hidden");
  getEl("stamp").classList.remove("show");
  getEl("loginCard").classList.remove("hidden");
  getEl("username").value = "";
  getEl("pin").value = "";
  setMessage("");
}

window.addEventListener("DOMContentLoaded", () => {
  getEl("createBtn").addEventListener("click", createWallet);
  getEl("loginBtn").addEventListener("click", login);
  getEl("lockBtn").addEventListener("click", lockWallet);
});
