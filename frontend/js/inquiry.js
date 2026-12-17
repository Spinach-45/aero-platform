const InquiryView = {
  title: "客戶詢價 - Aero 產品平台",
  productList: [],

  mount(root, params) {
    root.innerHTML = `
      <section class="box">
        <h2>產品詢價單與數量試算</h2>
        <form id="inquiry-form">
          <div class="form-group">
            <label for="customer-name">聯絡人姓名</label>
            <input type="text" id="customer-name" required placeholder="例如：王大明" />
          </div>
          <div class="form-group">
            <label for="company">公司 / 學校單位</label>
            <input type="text" id="company" required placeholder="例如：暨大資工系" />
          </div>
          <div class="form-group">
            <label for="email">聯絡 Email</label>
            <input type="email" id="email" required placeholder="name@example.com" />
          </div>
          <div class="form-group">
            <label for="product-select">詢價產品</label>
            <select id="product-select" required></select>
          </div>
          <div class="form-group">
            <label for="quantity">採購數量</label>
            <input type="number" id="quantity" min="1" step="1" value="2" required />
          </div>

          <div class="estimate-box">
            <div>單價：<span id="unit-price">NT$ 0</span></div>
            <div>固定物流處理費：${money(SHIPPING_FEE)}</div>
            <div class="estimate-total">
              <strong>預估總金額（含運）：<span id="estimated-total">NT$ 0</span></strong>
            </div>
          </div>

          <div class="form-group">
            <label for="notes">備註需求</label>
            <textarea id="notes" rows="3" placeholder="例如：交期需求、開立統編..."></textarea>
          </div>
          <button type="submit">送出詢價單</button>
          <span id="form-message" class="form-message"></span>
        </form>
      </section>

      <section class="box">
        <h2>詢價單狀態追蹤</h2>
        <table>
          <thead>
            <tr><th>單號</th><th>客戶 / 單位</th><th>產品</th><th>數量</th>
                <th>預估總金額</th><th>狀態</th><th>業務回覆</th><th>建立時間</th></tr>
          </thead>
          <tbody id="inquiry-tbody"><tr><td colspan="8">載入中...</td></tr></tbody>
        </table>
      </section>
    `;

    root.querySelector("#product-select").addEventListener("change", () => this.updateEstimate(root));
    root.querySelector("#quantity").addEventListener("input", () => this.updateEstimate(root));
    root.querySelector("#inquiry-form").addEventListener("submit", (e) => this.handleSubmit(e, root));

    this.loadProductOptions(root, params.get("product"));
    this.loadInquiries(root);
  },

  async loadProductOptions(root, preselected) {
    const select = root.querySelector("#product-select");
    try {
      const list = await api("/api/products?active_only=true");
      if (!root.isConnected) return;
      this.productList = list;
      select.innerHTML = list
        .map((p) => `<option value="${esc(p.id)}">${esc(p.id)} - ${esc(p.name)} (${money(p.price)})</option>`)
        .join("");
      if (preselected && list.some((p) => p.id === preselected)) select.value = preselected;
      this.updateEstimate(root);
    } catch (err) {
      if (root.isConnected) select.innerHTML = `<option>載入失敗：${esc(err.message)}</option>`;
    }
  },

  updateEstimate(root) {
    const id = root.querySelector("#product-select").value;
    const selected = this.productList.find((p) => p.id === id);
    if (!selected) return;

    // 單價與數量一律轉成數字再計算，避免變成字串相加
    const unitPrice = Number(selected.price);
    const qty = Math.max(1, Math.floor(Number(root.querySelector("#quantity").value) || 1));
    const total = unitPrice * qty + SHIPPING_FEE;

    root.querySelector("#unit-price").textContent = money(unitPrice);
    root.querySelector("#estimated-total").textContent = money(total);
    this.total = total;
  },

  async loadInquiries(root) {
    const tbody = root.querySelector("#inquiry-tbody");
    try {
      const rows = await api("/api/inquiries");
      if (!root.isConnected) return;
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="8">目前沒有詢價紀錄。</td></tr>';
        return;
      }
      tbody.innerHTML = rows
        .map(
          (r) => `
          <tr>
            <td>#${r.id}</td>
            <td>${esc(r.customer_name)}<br /><span class="muted">${esc(r.company)}</span></td>
            <td>${esc(r.product_name)} (${esc(r.product_id)})</td>
            <td>${r.quantity}</td>
            <td>${money(r.estimated_total)}</td>
            <td><strong>${esc(r.status)}</strong></td>
            <td>${r.admin_reply ? esc(r.admin_reply) : '<span class="muted">尚未回覆</span>'}</td>
            <td>${esc(r.created_at)}</td>
          </tr>`
        )
        .join("");
    } catch (err) {
      if (root.isConnected) tbody.innerHTML = `<tr><td colspan="8" class="error-text">載入失敗：${esc(err.message)}</td></tr>`;
    }
  },

  async handleSubmit(event, root) {
    event.preventDefault();
    const msg = root.querySelector("#form-message");
    msg.className = "form-message";
    msg.textContent = "送出中...";

    this.updateEstimate(root);
    const payload = {
      customer_name: root.querySelector("#customer-name").value.trim(),
      company: root.querySelector("#company").value.trim(),
      email: root.querySelector("#email").value.trim(),
      product_id: root.querySelector("#product-select").value,
      quantity: Math.max(1, Math.floor(Number(root.querySelector("#quantity").value) || 1)),
      estimated_total: this.total || 0, // 後端會重新計算，這裡僅供參考
      notes: root.querySelector("#notes").value.trim(),
    };

    try {
      await api("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      msg.classList.add("ok-text");
      msg.textContent = "詢價單已成功送出，我們將盡快與您聯繫！";
      root.querySelector("#inquiry-form").reset();
      root.querySelector("#quantity").value = "2";
      this.updateEstimate(root);
      this.loadInquiries(root);
    } catch (err) {
      msg.classList.add("error-text");
      msg.textContent = `送出失敗：${err.message}`;
    }
  },
};
