(function () {
  "use strict";

  var KEYS = {
    products: "nanxiang-products-v1",
    cart: "nanxiang-cart-v1",
    orders: "nanxiang-orders-v1"
  };

  var DEFAULT_PRODUCTS = [
    { id: "sesame", name: "熟黑芝麻", spec: "300 公克", price: 180, stock: 18, listed: true, image: "p-sesame", desc: "烘熟的黑芝麻，可灑在飯、麵或甜湯上。" },
    { id: "sugar", name: "手工二砂糖", spec: "500 公克", price: 120, stock: 24, listed: true, image: "p-sugar", desc: "色澤偏深的二砂糖，適合煮甜湯或入菜。" },
    { id: "oats", name: "原味燕麥片", spec: "500 公克", price: 150, stock: 16, listed: true, image: "p-oats", desc: "原味燕麥片，可煮粥或泡牛奶。" },
    { id: "dates", name: "紅棗", spec: "300 公克", price: 160, stock: 14, listed: true, image: "p-dates", desc: "乾燥紅棗，可泡茶或入菜。" },
    { id: "almonds", name: "原味杏仁", spec: "200 公克", price: 220, stock: 10, listed: true, image: "p-almonds", desc: "烘焙杏仁，當點心或料理配料。" },
    { id: "rose", name: "玫瑰花茶", spec: "50 公克", price: 160, stock: 12, listed: true, image: "p-rose", desc: "乾燥玫瑰花瓣，可單獨沖泡，或搭配其他茶。" }
  ];

  var STATUS = {
    pending: "待出貨",
    shipped: "已出貨",
    done: "已完成"
  };

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null || raw === "") return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }
  function saveJSON(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function cloneProducts() {
    return DEFAULT_PRODUCTS.map(function (p) { return Object.assign({}, p); });
  }

  function seedOrders() {
    return [
      {
        id: "NX-DEMO-001",
        createdAt: "2026-12-01T10:30:00+08:00",
        status: "pending",
        name: "示範顧客甲",
        phone: "0912-000-001",
        address: "示範地址（不會寄出）",
        note: "這是預先放入的示範訂單，方便查看後台。",
        items: [
          { id: "sesame", name: "熟黑芝麻", spec: "300 公克", price: 180, qty: 1 },
          { id: "rose", name: "玫瑰花茶", spec: "50 公克", price: 160, qty: 1 }
        ],
        total: 340
      },
      {
        id: "NX-DEMO-002",
        createdAt: "2026-12-02T15:05:00+08:00",
        status: "shipped",
        name: "示範顧客乙",
        phone: "0922-000-002",
        address: "示範地址（不會寄出）",
        note: "",
        items: [
          { id: "oats", name: "原味燕麥片", spec: "500 公克", price: 150, qty: 2 }
        ],
        total: 300
      }
    ];
  }

  function getProducts() {
    var list = loadJSON(KEYS.products, null);
    if (!Array.isArray(list) || !list.length) {
      list = cloneProducts();
      saveJSON(KEYS.products, list);
    }
    return list;
  }
  function setProducts(list) { saveJSON(KEYS.products, list); }
  function findProduct(id) {
    for (var i = 0; i < getProducts().length; i++) {
      if (getProducts()[i].id === id) return getProducts()[i];
    }
    var list = getProducts();
    for (var j = 0; j < list.length; j++) if (list[j].id === id) return list[j];
    return null;
  }

  function getCart() { return loadJSON(KEYS.cart, []) || []; }
  function setCart(list) { saveJSON(KEYS.cart, list); updateCartBadge(); }

  function getOrders() {
    if (localStorage.getItem(KEYS.orders) === null) {
      var seed = seedOrders();
      saveJSON(KEYS.orders, seed);
      return seed;
    }
    var list = loadJSON(KEYS.orders, []);
    return Array.isArray(list) ? list : [];
  }
  function setOrders(list) { saveJSON(KEYS.orders, list); }

  function money(n) {
    return "NT$" + Number(n).toLocaleString("zh-Hant-TW");
  }
  function cartCount() {
    return getCart().reduce(function (s, i) { return s + (i.qty || 0); }, 0);
  }
  function cartLineCount(id) {
    var c = getCart();
    for (var i = 0; i < c.length; i++) if (c[i].id === id) return c[i].qty;
    return 0;
  }

  function picture(stem, alt, size) {
    size = size || 900;
    return '<picture><source type="image/webp" srcset="images/' + stem + '.webp">' +
      '<img src="images/' + stem + '.jpg" width="' + size + '" height="' + size + '" alt="' + escapeHtml(alt) + '"></picture>';
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function updateCartBadge() {
    var n = cartCount();
    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.textContent = n ? String(n) : "";
      el.classList.toggle("is-empty", !n);
    });
  }

  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  function addToCart(id, qty) {
    qty = Math.max(1, parseInt(qty, 10) || 1);
    var p = findProduct(id);
    if (!p || !p.listed) { toast("這件商品目前沒有上架。"); return false; }
    if (p.stock <= 0) { toast("這件商品目前沒有庫存。"); return false; }
    var cart = getCart();
    var line = null;
    for (var i = 0; i < cart.length; i++) if (cart[i].id === id) line = cart[i];
    var already = line ? line.qty : 0;
    if (already + qty > p.stock) {
      toast("庫存不足，目前最多還能再加入 " + Math.max(0, p.stock - already) + " 件。");
      return false;
    }
    if (line) line.qty = already + qty;
    else cart.push({ id: id, qty: qty });
    setCart(cart);
    toast("已加入購物車");
    return true;
  }

  function setCartQty(id, qty) {
    qty = parseInt(qty, 10) || 0;
    var p = findProduct(id);
    var cart = getCart();
    if (qty <= 0) {
      setCart(cart.filter(function (i) { return i.id !== id; }));
      return;
    }
    if (p && qty > p.stock) qty = p.stock;
    var found = false;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].id === id) { cart[i].qty = qty; found = true; }
    }
    if (!found && qty > 0) cart.push({ id: id, qty: qty });
    setCart(cart);
  }

  function formatTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, "0");
      var day = String(d.getDate()).padStart(2, "0");
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      return y + "/" + m + "/" + day + " " + hh + ":" + mm;
    } catch (e) { return iso; }
  }

  function nextOrderId() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    var n = String(getOrders().length + 1).padStart(3, "0");
    var r = String(Math.floor(Math.random() * 90) + 10);
    return "NX" + y + m + day + "-" + n + r;
  }

  /* ----- pages ----- */
  function renderHome() {
    var root = document.getElementById("product-grid");
    if (!root) return;
    var items = getProducts().filter(function (p) { return p.listed; });
    if (!items.length) {
      root.innerHTML = '<p class="empty">目前沒有上架中的商品。您可以到後台把商品重新上架，或還原示範資料。</p>';
      return;
    }
    root.innerHTML = items.map(function (p) {
      var stockText = p.stock > 0 ? "庫存 " + p.stock : "目前無庫存";
      var btn = p.stock > 0
        ? '<button class="btn" type="button" data-add="' + p.id + '">加入購物車</button>'
        : '<button class="btn" type="button" disabled>目前無庫存</button>';
      return '<article class="product-card">' +
        '<a class="thumb" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
        picture(p.image, p.name + " " + p.spec) + "</a>" +
        '<div class="body"><h2><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + escapeHtml(p.name) + "</a></h2>" +
        '<p class="spec">' + escapeHtml(p.spec) + "</p>" +
        '<p class="price">' + money(p.price) + "</p>" +
        '<p class="stock' + (p.stock <= 3 ? " is-low" : "") + '">' + stockText + "</p>" +
        '<div class="actions"><a class="btn btn-ghost" href="product.html?id=' + encodeURIComponent(p.id) + '">查看商品</a>' +
        btn + "</div></div></article>";
    }).join("");
    root.querySelectorAll("[data-add]").forEach(function (btn) {
      btn.addEventListener("click", function () { addToCart(btn.getAttribute("data-add"), 1); });
    });
  }

  function renderProduct() {
    var root = document.getElementById("product-detail");
    if (!root) return;
    var params = new URLSearchParams(location.search);
    var id = params.get("id") || "";
    var p = findProduct(id);
    if (!p || !p.listed) {
      root.innerHTML = '<div class="empty"><h1>找不到這件商品</h1><p>這件商品可能已下架，或不在示範清單裡。</p>' +
        '<p class="btn-row" style="justify-content:center"><a class="btn" href="index.html">回到商品列表</a></p></div>';
      document.title = "找不到商品｜南巷糧舖";
      return;
    }
    document.title = p.name + "｜南巷糧舖";
    var max = Math.max(0, p.stock);
    var disabled = max <= 0;
    root.innerHTML =
      '<div class="detail-media">' + picture(p.image, p.name + " " + p.spec) + "</div>" +
      '<div class="detail-body">' +
      "<h1>" + escapeHtml(p.name) + "</h1>" +
      '<p class="spec">' + escapeHtml(p.spec) + "</p>" +
      '<p class="price">' + money(p.price) + "</p>" +
      '<p class="desc">' + escapeHtml(p.desc) + "</p>" +
      '<p class="stock' + (p.stock <= 3 ? " is-low" : "") + '">' + (p.stock > 0 ? "庫存 " + p.stock : "目前無庫存") + "</p>" +
      '<div class="qty-row"><label for="qty">數量</label>' +
      '<div class="qty-ctrl">' +
      '<button type="button" data-qty="-1" aria-label="減少數量">−</button>' +
      '<input id="qty" type="number" min="1" max="' + max + '" value="1" ' + (disabled ? "disabled" : "") + ">" +
      '<button type="button" data-qty="1" aria-label="增加數量">+</button></div></div>' +
      '<div class="btn-row">' +
      '<button class="btn" type="button" id="add-btn"' + (disabled ? " disabled" : "") + ">加入購物車</button>" +
      '<a class="btn btn-ghost" href="cart.html">查看購物車</a></div>' +
      '<p><a class="back-link" href="index.html">← 回到商品列表</a></p>' +
      "</div>";
    var input = document.getElementById("qty");
    function clamp() {
      var v = parseInt(input.value, 10) || 1;
      if (v < 1) v = 1;
      if (max && v > max) v = max;
      input.value = v;
      return v;
    }
    root.querySelectorAll("[data-qty]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (disabled) return;
        input.value = (parseInt(input.value, 10) || 1) + parseInt(b.getAttribute("data-qty"), 10);
        clamp();
      });
    });
    input && input.addEventListener("change", clamp);
    var addBtn = document.getElementById("add-btn");
    if (addBtn) addBtn.addEventListener("click", function () { addToCart(p.id, clamp()); });
  }

  function cartRows() {
    var cart = getCart();
    var rows = [];
    cart.forEach(function (line) {
      var p = findProduct(line.id);
      if (!p) return;
      rows.push({ p: p, qty: line.qty, ok: p.listed && p.stock >= line.qty, line: line });
    });
    return rows;
  }

  function renderCart() {
    var root = document.getElementById("cart-list");
    var totals = document.getElementById("cart-totals");
    var actions = document.getElementById("cart-actions");
    if (!root) return;
    var rows = cartRows();
    if (!rows.length) {
      root.innerHTML = '<div class="empty"><p>購物車目前是空的。</p><p class="btn-row" style="justify-content:center"><a class="btn" href="index.html">去看商品</a></p></div>';
      if (totals) totals.textContent = "";
      if (actions) actions.hidden = true;
      return;
    }
    if (actions) actions.hidden = false;
    var sum = 0;
    var warn = "";
    root.innerHTML = rows.map(function (r) {
      var sub = r.p.price * r.qty;
      if (r.p.listed && r.p.stock >= r.qty) sum += sub;
      else warn = "有商品已下架或庫存不足，請先調整數量後再結帳。";
      var note = "";
      if (!r.p.listed) note = '<p class="field-error">這件商品已下架，結帳前請先刪除。</p>';
      else if (r.p.stock < r.qty) note = '<p class="field-error">庫存只剩 ' + r.p.stock + " 件，請減少數量。</p>";
      return '<article class="cart-item">' + picture(r.p.image, r.p.name, 200) +
        "<div><h2>" + escapeHtml(r.p.name) + "</h2>" +
        '<p class="cart-meta">' + escapeHtml(r.p.spec) + "｜單價 " + money(r.p.price) + "</p>" +
        '<div class="row"><div class="qty-ctrl">' +
        '<button type="button" data-id="' + r.p.id + '" data-qty="-1" aria-label="減少數量">−</button>' +
        '<input type="number" min="1" max="' + r.p.stock + '" value="' + r.qty + '" data-id="' + r.p.id + '" aria-label="' + escapeHtml(r.p.name) + '的數量">' +
        '<button type="button" data-id="' + r.p.id + '" data-qty="1" aria-label="增加數量">+</button></div>' +
        "<strong>" + money(sub) + "</strong>" +
        '<button class="btn btn-danger" type="button" data-remove="' + r.p.id + '">刪除</button></div>' +
        note + "</div></article>";
    }).join("");
    if (totals) totals.textContent = "合計 " + money(sum);
    if (warn) {
      var w = document.createElement("p");
      w.className = "field-error";
      w.textContent = warn;
      root.appendChild(w);
    }
    root.querySelectorAll("[data-remove]").forEach(function (b) {
      b.addEventListener("click", function () {
        setCartQty(b.getAttribute("data-remove"), 0);
        renderCart();
      });
    });
    root.querySelectorAll("[data-qty]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-id");
        var now = cartLineCount(id) + parseInt(b.getAttribute("data-qty"), 10);
        setCartQty(id, now);
        renderCart();
      });
    });
    root.querySelectorAll("input[data-id]").forEach(function (inp) {
      inp.addEventListener("change", function () {
        setCartQty(inp.getAttribute("data-id"), inp.value);
        renderCart();
      });
    });
    var checkoutBtn = document.getElementById("go-checkout");
    if (checkoutBtn) {
      var can = rows.length && rows.every(function (r) { return r.p.listed && r.p.stock >= r.qty; });
      checkoutBtn.toggleAttribute("disabled", !can);
      checkoutBtn.setAttribute("aria-disabled", can ? "false" : "true");
    }
  }

  function renderCheckout() {
    var summary = document.getElementById("order-summary");
    var form = document.getElementById("checkout-form");
    var done = document.getElementById("checkout-done");
    if (!summary || !form) return;
    var rows = cartRows();
    var ready = rows.length && rows.every(function (r) { return r.p.listed && r.p.stock >= r.qty; });
    if (!rows.length) {
      summary.innerHTML = '<div class="empty"><p>購物車目前是空的，沒有可結帳的商品。</p>' +
        '<p class="btn-row" style="justify-content:center"><a class="btn" href="index.html">去看商品</a></p></div>';
      form.hidden = true;
      return;
    }
    var sum = 0;
    summary.innerHTML = rows.map(function (r) {
      var sub = r.p.price * r.qty;
      if (r.p.listed && r.p.stock >= r.qty) sum += sub;
      var err = "";
      if (!r.p.listed) err = '<p class="field-error">這件商品已下架。</p>';
      else if (r.p.stock < r.qty) err = '<p class="field-error">庫存不足。</p>';
      return '<article class="summary-item">' + picture(r.p.image, r.p.name, 200) +
        "<div><h2>" + escapeHtml(r.p.name) + "</h2>" +
        '<p class="cart-meta">' + escapeHtml(r.p.spec) + " × " + r.qty + "</p>" +
        "<p>" + money(sub) + "</p>" + err + "</div></article>";
    }).join("") + '<p class="totals">合計 ' + money(sum) + "</p>" +
      (ready ? "" : '<p class="field-error">請先回到購物車調整商品，再送出訂單。</p>');
    form.hidden = !ready;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var rowsNow = cartRows();
      var ok = rowsNow.length && rowsNow.every(function (r) { return r.p.listed && r.p.stock >= r.qty; });
      if (!ok) { renderCheckout(); return; }
      var name = (form.elements.name.value || "").trim();
      var phone = (form.elements.phone.value || "").trim();
      var address = (form.elements.address.value || "").trim();
      var note = (form.elements.note.value || "").trim();
      var err = false;
      function setErr(field, msg) {
        var el = document.getElementById("err-" + field);
        if (el) el.textContent = msg || "";
        if (msg) err = true;
      }
      setErr("name", name ? "" : "請填寫收件人姓名。");
      setErr("phone", phone ? "" : "請填寫電話。");
      setErr("address", address ? "" : "請填寫地址。");
      if (err) return;
      var items = rowsNow.map(function (r) {
        return { id: r.p.id, name: r.p.name, spec: r.p.spec, price: r.p.price, qty: r.qty };
      });
      var total = items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
      var order = {
        id: nextOrderId(),
        createdAt: new Date().toISOString(),
        status: "pending",
        name: name,
        phone: phone,
        address: address,
        note: note,
        items: items,
        total: total
      };
      var products = getProducts();
      items.forEach(function (it) {
        products.forEach(function (p) {
          if (p.id === it.id) p.stock = Math.max(0, p.stock - it.qty);
        });
      });
      setProducts(products);
      var orders = getOrders();
      orders.unshift(order);
      setOrders(orders);
      setCart([]);
      form.hidden = true;
      summary.hidden = true;
      var notice = document.querySelector(".checkout-notice");
      if (notice) notice.hidden = true;
      if (done) {
        done.hidden = false;
        document.getElementById("done-id").textContent = order.id;
        document.getElementById("done-total").textContent = money(order.total);
        done.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  function renderAdmin() {
    var stats = document.getElementById("admin-stats");
    var plist = document.getElementById("admin-products");
    var olist = document.getElementById("admin-orders");
    if (!plist || !olist) return;

    function refresh() {
      var products = getProducts();
      var orders = getOrders();
      var listed = products.filter(function (p) { return p.listed; }).length;
      var pending = orders.filter(function (o) { return o.status === "pending"; }).length;
      var shipped = orders.filter(function (o) { return o.status === "shipped"; }).length;
      if (stats) {
        stats.innerHTML =
          '<div class="stat"><span class="num">' + listed + '</span><span class="lbl">上架中商品</span></div>' +
          '<div class="stat"><span class="num">' + pending + '</span><span class="lbl">待出貨訂單</span></div>' +
          '<div class="stat"><span class="num">' + shipped + '</span><span class="lbl">已出貨訂單</span></div>';
      }
      plist.innerHTML = products.map(function (p) {
        return '<article class="admin-card" data-product="' + p.id + '">' +
          "<h3>" + escapeHtml(p.name) + "</h3>" +
          '<p class="cart-meta">' + escapeHtml(p.spec) + "</p>" +
          '<div class="admin-grid">' +
          '<div class="field"><label for="price-' + p.id + '">價格（元）</label>' +
          '<input id="price-' + p.id + '" type="number" min="0" step="1" value="' + p.price + '"></div>' +
          '<div class="field"><label for="stock-' + p.id + '">庫存</label>' +
          '<input id="stock-' + p.id + '" type="number" min="0" step="1" value="' + p.stock + '"></div></div>' +
          '<div class="field" style="margin-top:12px"><span>上下架</span>' +
          '<div class="toggle">' +
          '<button type="button" class="' + (p.listed ? "is-on" : "") + '" data-list="1">上架</button>' +
          '<button type="button" class="' + (!p.listed ? "is-off-on" : "") + '" data-list="0">下架</button></div></div>' +
          '<p class="save-hint" data-hint></p></article>';
      }).join("");

      plist.querySelectorAll(".admin-card").forEach(function (card) {
        var id = card.getAttribute("data-product");
        function save(partial) {
          var list = getProducts();
          for (var i = 0; i < list.length; i++) {
            if (list[i].id === id) Object.assign(list[i], partial);
          }
          setProducts(list);
          var hint = card.querySelector("[data-hint]");
          if (hint) hint.textContent = "已儲存";
          setTimeout(function () { if (hint) hint.textContent = ""; }, 1500);
        }
        var price = card.querySelector("#price-" + id);
        var stock = card.querySelector("#stock-" + id);
        price.addEventListener("change", function () {
          var v = Math.max(0, Math.round(Number(price.value) || 0));
          price.value = v;
          save({ price: v });
        });
        stock.addEventListener("change", function () {
          var v = Math.max(0, Math.round(Number(stock.value) || 0));
          stock.value = v;
          save({ stock: v });
        });
        card.querySelectorAll("[data-list]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var listed = btn.getAttribute("data-list") === "1";
            save({ listed: listed });
            refresh();
          });
        });
      });

      if (!orders.length) {
        olist.innerHTML = '<div class="empty">目前沒有訂單。請先到前台加入商品並送出示範結帳，或按「還原示範資料」。</div>';
        return;
      }
      olist.innerHTML = orders.map(function (o) {
        var lines = o.items.map(function (it) {
          return escapeHtml(it.name) + " × " + it.qty + "（" + money(it.price * it.qty) + "）";
        }).join("<br>");
        var opts = Object.keys(STATUS).map(function (k) {
          return '<option value="' + k + '"' + (o.status === k ? " selected" : "") + ">" + STATUS[k] + "</option>";
        }).join("");
        var badge = STATUS[o.status] || o.status;
        var bclass = "badge badge-" + (o.status || "pending");
        return '<article class="admin-card">' +
          '<div class="order-head"><h3>' + escapeHtml(o.id) + "</h3>" +
          '<span class="' + bclass + '">' + escapeHtml(badge) + "</span></div>" +
          '<p class="cart-meta">' + escapeHtml(formatTime(o.createdAt)) + "｜合計 " + money(o.total) + "</p>" +
          '<p class="order-lines">' + lines + "</p>" +
          '<p class="order-cust">收件人：' + escapeHtml(o.name) + "｜" + escapeHtml(o.phone) + "<br>地址：" + escapeHtml(o.address) +
          (o.note ? "<br>備註：" + escapeHtml(o.note) : "") + "</p>" +
          '<div class="status-row"><label for="st-' + escapeHtml(o.id) + '">出貨狀態</label>' +
          '<select id="st-' + escapeHtml(o.id) + '" data-order="' + escapeHtml(o.id) + '">' + opts + "</select></div>" +
          "</article>";
      }).join("");
      olist.querySelectorAll("select[data-order]").forEach(function (sel) {
        sel.addEventListener("change", function () {
          var id = sel.getAttribute("data-order");
          var list = getOrders();
          list.forEach(function (o) { if (o.id === id) o.status = sel.value; });
          setOrders(list);
          refresh();
        });
      });
    }

    var resetBtn = document.getElementById("reset-demo");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (!confirm("要還原成最初的示範商品、購物車和訂單嗎？您目前的示範操作會被清除。")) return;
        setProducts(cloneProducts());
        setCart([]);
        setOrders(seedOrders());
        toast("已還原示範資料");
        refresh();
      });
    }
    refresh();
  }

  updateCartBadge();
  var page = document.body.getAttribute("data-page");
  if (page === "home") renderHome();
  if (page === "product") renderProduct();
  if (page === "cart") renderCart();
  if (page === "checkout") renderCheckout();
  if (page === "admin") renderAdmin();
})();
