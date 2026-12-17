const AdminView = {
  title: "後台管理 - Aero 產品平台",

  mount(root) {
    const user = getCurrentUser();
    if (!user || user.role !== "admin") {
      root.innerHTML = `
        <section class="box">
          <h2>後台管理</h2>
          <p>請先以管理員帳號（jack / merry）登入，才能使用後台。</p>
        </section>`;
      return;
    }

    root.innerHTML = `
      <section class="box">
        <h2>商品定價與上下架管理</h2>
        <p class="muted">調整商品定價或切換上架狀態，儲存後立即生效。</p>
        <table>
          <thead><tr><th>編號</th><th>產品名稱</th><th>分類</th><th>目前狀態</th><th>定價 (NT$)</th><th>操作</th></tr></thead>
          <tbody id="admin-products-tbody"><tr><td colspan="6">載入中...</td></tr></tbody>
        </table>
      </section>

      <section class="box">
        <h2>客戶詢價單管理</h2>
        <table>
          <thead><tr><th>單號</th><th>客戶 / 單位</th><th>產品 / 數量</th><th>預估總金額</th><th>狀態</th><th>回覆內容</th><th>儲存</th></tr></thead>
          <tbody id="admin-inquiries-tbody"><tr><td colspan="7">載入中...</td></tr></tbody>
        </table>
      </section>
    `;

    root.querySelector("#admin-products-tbody").addEventListener("click", (e) => {
      const save = e.target.closest("[data-save-price]");
      const toggle = e.target.closest("[data-toggle]");
      if (save) this.savePrice(root, save.dataset.savePrice);
      if (toggle) this.toggleActive(root, toggle.dataset.toggle, toggle.dataset.next === "true");
    });
    root.querySelector("#admin-inquiries-tbody").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-save-reply]");
      if (btn) this.saveReply(root, btn.dataset.saveReply);
    });

    this.loadProducts(root);
    this.loadInquiries(root);
  },

  async loadProducts(root) {
    const tbody = root.querySelector("#admin-products-tbody");
    try {
      const products = await api("/api/products");
      if (!root.isConnected) return;
      tbody.innerHTML = products
        .map(
          (p) => `
          <tr>
            <td>${esc(p.id)}</td>
            <td>${esc(p.name)}</td>
            <td>${esc(p.category)}</td>
            <td>${p.is_active ? '<span class="badge-on">上架中</span>' : '<span class="badge-off">已下架</span>'}</td>
            <td><input type="number" id="price-${esc(p.id)}" value="${Number(p.price)}" min="0" step="1" class="price-input" /></td>
            <td>
              <button type="button" data-save-price="${esc(p.id)}">更新定價</button>
              <button type="button" data-toggle="${esc(p.id)}" data-next="${!p.is_active}">
                ${p.is_active ? "設為下架" : "重新上架"}
              </button>
            </td>
          </tr>`
        )
        .join("");
    } catch (err) {
      if (root.isConnected) tbody.innerHTML = `<tr><td colspan="6" class="error-text">載入失敗：${esc(err.message)}</td></tr>`;
    }
  },

  async patchProduct(id, body) {
    return api(`/api/products/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  },

  async savePrice(root, id) {
    const price = Math.floor(Number(root.querySelector(`#price-${CSS.escape(id)}`).value));
    if (!Number.isFinite(price) || price < 0) return alert("請輸入有效的定價");
    try {
      await this.patchProduct(id, { price });
      alert(`已更新 ${id} 定價為 ${money(price)}`);
      this.loadProducts(root);
    } catch (err) {
      alert(`更新定價失敗：${err.message}`);
    }
  },

  async toggleActive(root, id, nextActive) {
    try {
      await this.patchProduct(id, { is_active: nextActive });
      alert(`已將 ${id} 狀態改為：${nextActive ? "上架中" : "已下架"}`);
      this.loadProducts(root);
    } catch (err) {
      alert(`切換上下架失敗：${err.message}`);
    }
  },

  async loadInquiries(root) {
    const tbody = root.querySelector("#admin-inquiries-tbody");
    const STATUSES = ["待處理", "報價中", "已回覆", "已結案"];
    try {
      const rows = await api("/api/inquiries");
      if (!root.isConnected) return;
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="7">目前沒有詢價單。</td></tr>';
        return;
      }
      tbody.innerHTML = rows
        .map(
          (r) => `
          <tr>
            <td>#${r.id}</td>
            <td>${esc(r.customer_name)}<br /><span class="muted">${esc(r.company)}</span><br /><span class="muted">${esc(r.email)}</span></td>
            <td>${esc(r.product_name)}<br />數量：${r.quantity}</td>
            <td>${money(r.estimated_total)}</td>
            <td>
              <select id="status-${r.id}">
                ${STATUSES.map((s) => `<option value="${s}" ${r.status === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </td>
            <td><textarea id="reply-${r.id}" rows="2" class="reply-input">${esc(r.admin_reply || "")}</textarea></td>
            <td><button type="button" data-save-reply="${r.id}">儲存回覆</button></td>
          </tr>`
        )
        .join("");
    } catch (err) {
      if (root.isConnected) tbody.innerHTML = `<tr><td colspan="7" class="error-text">載入失敗：${esc(err.message)}</td></tr>`;
    }
  },

  async saveReply(root, id) {
    const status = root.querySelector(`#status-${id}`).value;
    const admin_reply = root.querySelector(`#reply-${id}`).value.trim();
    try {
      await api(`/api/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, admin_reply }),
      });
      alert(`已更新詢價單 #${id}`);
      this.loadInquiries(root);
    } catch (err) {
      alert(`更新詢價單失敗：${err.message}`);
    }
  },
};
