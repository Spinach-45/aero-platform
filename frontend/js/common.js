const API_BASE = "";
const SHIPPING_FEE = 150;

// 全站共用狀態：切換頁面時不會遺失（SPA 的好處）
const state = {
  user: loadStoredUser(),
  draftItems: [],
};

function loadStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("aero_user") || "null");
  } catch {
    return null;
  }
}

function getCurrentUser() {
  return state.user;
}

// 所有會放進 innerHTML 的資料都要先跳脫，避免 XSS
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function money(n) {
  return `NT$ ${Number(n).toLocaleString()}`;
}

async function api(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    let detail = res.status;
    try {
      const body = await res.json();
      detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch { /* 非 JSON 回應 */ }
    throw new Error(String(detail));
  }
  return res.json();
}

async function login(username, password) {
  // 欄位名稱必須是 username，與後端 LoginRequest 一致
  const user = await api("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  state.user = user;
  localStorage.setItem("aero_user", JSON.stringify(user));
  return user;
}

function logout() {
  state.user = null;
  localStorage.removeItem("aero_user");
}

function renderUserPanel(errorMessage = "") {
  const container = document.getElementById("user-panel");
  if (!container) return;

  const user = getCurrentUser();
  if (user) {
    container.innerHTML = `
      <span>登入中：<strong>${esc(user.display_name)}</strong> (${esc(user.role)})</span>
      <button type="button" id="btn-logout">登出</button>
    `;
    document.getElementById("btn-logout").addEventListener("click", () => {
      logout();
      renderUserPanel();
      Router.refresh();
    });
    return;
  }

  container.innerHTML = `
    <input type="text" id="login-user" placeholder="帳號" autocomplete="username" />
    <input type="password" id="login-pass" placeholder="密碼" autocomplete="current-password" />
    <button type="button" id="btn-login">登入</button>
    ${errorMessage ? `<span class="error-text">${esc(errorMessage)}</span>` : ""}
  `;
  const submit = async () => {
    const username = document.getElementById("login-user").value.trim();
    const password = document.getElementById("login-pass").value;
    try {
      await login(username, password);
      renderUserPanel();
      Router.refresh();
    } catch (err) {
      renderUserPanel(`登入失敗：${err.message}`);
    }
  };
  document.getElementById("btn-login").addEventListener("click", submit);
  document.getElementById("login-pass").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submit();
  });
}
