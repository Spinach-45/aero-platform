// SPA Router：只抽換 #app 主內容與網址，Header / 導覽列 / User Panel 不重載
const ROUTES = {
  "/": ProductsView,
  "/inquiry": InquiryView,
  "/admin": AdminView,
};

const Router = {
  current: null,

  // 相容舊的 MPA 網址（/index.html、/inquiry.html、/admin.html）
  normalize(pathname) {
    let p = pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
    if (p.length > 1) p = p.replace(/\/+$/, "");
    return p || "/";
  },

  navigate(url) {
    history.pushState({}, "", url);
    this.render();
  },

  refresh() {
    this.render();
  },

  render() {
    const root = document.getElementById("app");
    const path = this.normalize(location.pathname);
    const view = ROUTES[path] || NotFoundView;
    const params = new URLSearchParams(location.search);

    this.current = view;
    document.title = view.title;
    document.querySelectorAll("#nav-bar a").forEach((a) => {
      a.classList.toggle("active", a.dataset.route === path);
    });
    root.innerHTML = "";
    view.mount(root, params);
  },
};

const NotFoundView = {
  title: "找不到頁面 - Aero 產品平台",
  mount(root) {
    root.innerHTML = `
      <section class="box">
        <h2>找不到頁面</h2>
        <p><a href="/" data-link>回到產品展示</a></p>
      </section>`;
  },
};

document.addEventListener("click", (e) => {
  const link = e.target.closest("a[data-link]");
  if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  Router.navigate(link.getAttribute("href"));
});

window.addEventListener("popstate", () => Router.render());

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  Router.render();
});
