const ProductsView = {
  title: "產品展示 - Aero 產品平台",

  mount(root) {
    root.innerHTML = `
      <section class="box">
        <h2>Aero 新品規格與篩選</h2>
        <div class="filter-row">
          <label>分類：
            <select id="category-select">
              <option value="全部">全部</option>
              <option value="輸入裝置">輸入裝置</option>
              <option value="簡報配件">簡報配件</option>
              <option value="儲存裝置">儲存裝置</option>
              <option value="音訊裝置">音訊裝置</option>
              <option value="電腦主機">電腦主機</option>
            </select>
          </label>
          <label>關鍵字：
            <input type="text" id="keyword-input" placeholder="輸入產品名稱或規格..." />
          </label>
          <button type="button" id="btn-search">篩選</button>
        </div>
        <div id="product-grid" class="product-grid">載入中...</div>
      </section>

      <section class="box">
        <h2>詢價暫存清單</h2>
        <ul id="draft-list"></ul>
        <button type="button" id="btn-clear-draft">清空清單</button>
      </section>
    `;

    const load = () => this.loadProducts(root);
    root.querySelector("#btn-search").addEventListener("click", load);
    root.querySelector("#category-select").addEventListener("change", load);
    root.querySelector("#keyword-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") load();
    });
    root.querySelector("#btn-clear-draft").addEventListener("click", () => {
      state.draftItems = [];
      this.renderDraftList(root);
    });

    // 事件委派：不再用 inline onclick 拼字串
    root.querySelector("#product-grid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add]");
      if (!btn) return;
      const p = this.products.find((x) => x.id === btn.dataset.add);
      if (p) {
        state.draftItems.push({ id: p.id, name: p.name, price: p.price });
        this.renderDraftList(root);
      }
    });
    root.querySelector("#draft-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove]");
      if (!btn) return;
      state.draftItems.splice(Number(btn.dataset.remove), 1);
      this.renderDraftList(root);
    });

    this.products = [];
    this.renderDraftList(root);
    this.loadProducts(root);
  },

  async loadProducts(root) {
    const category = root.querySelector("#category-select").value;
    const keyword = root.querySelector("#keyword-input").value.trim();
    const grid = root.querySelector("#product-grid");

    const params = new URLSearchParams({ active_only: "true" });
    if (category && category !== "全部") params.set("category", category);
    if (keyword) params.set("keyword", keyword);

    grid.textContent = "載入中...";
    try {
      const products = await api(`/api/products?${params}`);
      if (!root.isConnected) return; // 使用者已切到別頁
      this.products = products;

      if (!products.length) {
        grid.innerHTML = "<p>找不到符合條件的產品。</p>";
        return;
      }
      grid.innerHTML = products
        .map(
          (p) => `
          <div class="product-card">
            <img src="${esc(p.image_url)}" alt="${esc(p.name)}" />
            <h3>${esc(p.name)}</h3>
            <div class="muted">編號：${esc(p.id)} ｜ 分類：${esc(p.category)}</div>
            <p>${esc(p.specs)}</p>
            <div class="price-text">${money(p.price)}</div>
            <div class="card-actions">
              <button type="button" data-add="${esc(p.id)}">加入暫存清單</button>
              <a href="/inquiry?product=${encodeURIComponent(p.id)}" data-link><button type="button">立即詢價</button></a>
            </div>
          </div>`
        )
        .join("");
    } catch (err) {
      if (root.isConnected) grid.innerHTML = `<p class="error-text">載入產品失敗：${esc(err.message)}</p>`;
    }
  },

  renderDraftList(root) {
    const ul = root.querySelector("#draft-list");
    if (!state.draftItems.length) {
      ul.innerHTML = '<li class="muted">尚未加入任何產品</li>';
      return;
    }
    ul.innerHTML = state.draftItems
      .map(
        (item, idx) =>
          `<li>#${idx + 1} [${esc(item.id)}] ${esc(item.name)} - ${money(item.price)}
             <button type="button" data-remove="${idx}">移除</button></li>`
      )
      .join("");
  },
};
