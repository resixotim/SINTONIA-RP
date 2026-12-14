const ADMIN_USER = "GLE27";
const ADMIN_PASSWORD = "RESI2090";

const PIX_KEY = "8de9789e-f33f-4fa1-bdfd-0d0ebb29b85b";

const DEFAULT_PRODUCTS = [
  { id: 1, name: "Fuzil Ninja", price: 8.50, stock: 10, art: "ninja" },
  { id: 2, name: "HK Natalina", price: 12.00, stock: 10, art: "natal" },
  { id: 3, name: "Fuzil Páscoa", price: 10.00, stock: 10, art: "pascoa" },
  { id: 4, name: "Natalina", price: 10.00, stock: 10, art: "natalina" }
];

const $ = id => document.getElementById(id);

function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

let products = load("resi_products", DEFAULT_PRODUCTS);
let orders = load("resi_orders", []);
let settings = load("resi_settings", { discordUrl: "" });
let selectedProduct = null;
let currentOrderId = null;

function save() {
  localStorage.setItem("resi_products", JSON.stringify(products));
  localStorage.setItem("resi_orders", JSON.stringify(orders));
  localStorage.setItem("resi_settings", JSON.stringify(settings));
}

function money(value) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function toast(message) {
  const element = $("toast");
  element.textContent = message;
  element.classList.add("show");
  setTimeout(() => element.classList.remove("show"), 2500);
}

function openModal(id) {
  $(id).classList.remove("hidden");
}

function closeModal(id) {
  $(id).classList.add("hidden");
}

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => closeModal(button.dataset.close));
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal(modal.id);
  });
});

/* Ilustrações decorativas dos produtos */
function productArtwork(type) {
  const themes = {
    ninja: { a: "#a6ff00", b: "#263d16", c: "#e2f7c5" },
    natal: { a: "#ff4545", b: "#552020", c: "#f5e7d0" },
    pascoa: { a: "#c88cff", b: "#42305c", c: "#f5d7ff" },
    natalina: { a: "#e9e9e9", b: "#4b2020", c: "#ff6262" }
  };

  const t = themes[type] || themes.ninja;

  return `
    <svg viewBox="0 0 360 180" role="img" aria-label="Ilustração temática do item">
      <defs>
        <linearGradient id="metal-${type}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${t.c}"/>
          <stop offset=".45" stop-color="${t.b}"/>
          <stop offset="1" stop-color="#101510"/>
        </linearGradient>
      </defs>
      <circle cx="180" cy="90" r="67" fill="${t.a}" opacity=".08"/>
      <path d="M65 88 L112 74 L245 74 L284 85 L245 98 L112 98 Z"
        fill="url(#metal-${type})" stroke="${t.a}" stroke-width="3"/>
      <path d="M115 75 L145 55 L220 55 L245 75 Z"
        fill="${t.b}" stroke="${t.a}" stroke-width="2"/>
      <path d="M145 98 L170 98 L160 137 L137 137 Z"
        fill="${t.b}" stroke="${t.a}" stroke-width="2"/>
      <path d="M210 98 L230 98 L239 119 L218 119 Z"
        fill="${t.b}" stroke="${t.a}" stroke-width="2"/>
      <path d="M83 87 L112 87 M248 86 L279 86"
        stroke="${t.c}" stroke-width="4" stroke-linecap="round"/>
      <path d="M155 64 L190 64" stroke="${t.a}" stroke-width="4"/>
      <circle cx="180" cy="88" r="7" fill="${t.a}"/>
      <path d="M95 110 L265 110" stroke="${t.a}" opacity=".5" stroke-width="2"/>
      <text x="180" y="163" fill="${t.c}" font-size="11"
        font-family="Arial" text-anchor="middle" letter-spacing="4">RESILIÊNCIA</text>
    </svg>
  `;
}

function renderProducts() {
  $("productGrid").innerHTML = products.map(product => `
    <article class="product-card">
      <div class="product-art">${productArtwork(product.art)}</div>
      <div class="product-info">
        <h3>${escapeHTML(product.name)}</h3>
        <div class="price">${money(product.price)}</div>
        <p class="stock ${product.stock <= 0 ? "out" : ""}">
          ${product.stock > 0 ? `${product.stock} disponível(is)` : "ESGOTADO"}
        </p>
        <button
          class="main-button"
          ${product.stock <= 0 ? "disabled" : ""}
          onclick="startPurchase(${product.id})">
          ${product.stock > 0 ? "COMPRAR AGORA" : "SEM ESTOQUE"}
        </button>
      </div>
    </article>
  `).join("");
}

function startPurchase(id) {
  selectedProduct = products.find(product => product.id === id);

  if (!selectedProduct || selectedProduct.stock <= 0) {
    toast("Produto sem estoque.");
    return;
  }

  $("buyTitle").textContent = selectedProduct.name;
  $("buyPrice").textContent = money(selectedProduct.price);
  $("buyForm").reset();
  openModal("buyModal");
}

$("buyForm").addEventListener("submit", event => {
  event.preventDefault();

  if (!selectedProduct || selectedProduct.stock <= 0) {
    toast("Produto indisponível.");
    return;
  }

  const nick = $("gameNick").value.trim();
  const discord = $("discordNick").value.trim();

  if (!nick || !discord) {
    toast("Preencha os campos.");
    return;
  }

  const order = {
    id: "RS-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
    productId: selectedProduct.id,
    productName: selectedProduct.name,
    price: selectedProduct.price,
    gameNick: nick,
    discord: discord,
    status: "Aguardando pagamento",
    code: "",
    createdAt: new Date().toLocaleString("pt-BR"),
    stockDeducted: false
  };

  orders.unshift(order);
  currentOrderId = order.id;
  save();

  $("pixKey").textContent = PIX_KEY;
  $("paymentInfo").textContent =
    `Pedido ${order.id} • ${order.productName} • ${money(order.price)}`;

  closeModal("buyModal");
  openModal("paymentModal");
});

$("copyPix").addEventListener("click", async () => {
  await copyText(PIX_KEY);
  toast("Chave PIX copiada!");
});

$("paidButton").addEventListener("click", () => {
  const order = orders.find(item => item.id === currentOrderId);
  if (!order) return;

  order.status = "Aguardando conferência do pagamento";
  save();

  closeModal("paymentModal");
  toast("Pedido enviado para conferência!");
  renderAdmin();
});

$("cancelOrder").addEventListener("click", () => {
  const order = orders.find(item => item.id === currentOrderId);
  if (order && order.status === "Aguardando pagamento") {
    order.status = "Cancelado";
    save();
  }

  closeModal("paymentModal");
  toast("Pedido cancelado.");
});

/* Consulta de pedido */
$("trackButton").addEventListener("click", () => {
  const id = $("trackInput").value.trim().toUpperCase();
  const order = orders.find(item => item.id === id);

  if (!order) {
    $("trackResult").innerHTML = `<p class="error">Pedido não encontrado.</p>`;
    return;
  }

  $("trackResult").innerHTML = `
    <div class="order-card">
      <p>Produto: <strong>${escapeHTML(order.productName)}</strong></p>
      <p>Pedido: ${escapeHTML(order.id)}</p>
      <p>Status: <strong>${escapeHTML(order.status)}</strong></p>
      ${order.code ? `<p>Código: <strong>${escapeHTML(order.code)}</strong></p>` : ""}
    </div>
  `;
});

/* Copiar texto */
async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const input = document.createElement("textarea");
    input.value = value;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  }
}

/* Exibe código depois da aprovação */
function showDeliveryCode(code) {
  $("deliveryCode").textContent = code;
  openModal("receiptModal");
}

$("copyCode").addEventListener("click", async () => {
  await copyText($("deliveryCode").textContent);
  toast("Código copiado!");
});

/* Login administrativo */
$("adminOpen").addEventListener("click", () => {
  $("adminLoginForm").reset();
  $("loginError").textContent = "";
  openModal("adminLogin");
});

$("adminLoginForm").addEventListener("submit", event => {
  event.preventDefault();

  const user = $("adminUser").value.trim();
  const password = $("adminPassword").value;

  if (user !== ADMIN_USER || password !== ADMIN_PASSWORD) {
    $("loginError").textContent = "Nome ou senha incorretos.";
    return;
  }

  closeModal("adminLogin");
  renderAdmin();
  openModal("adminPanel");
});

$("adminLogout").addEventListener("click", () => {
  closeModal("adminPanel");
  toast("Você saiu do painel.");
});

/* Painel administrativo */
function renderAdmin() {
  const pending = orders.filter(order =>
    order.status === "Aguardando conferência do pagamento"
  ).length;

  const approved = orders.filter(order =>
    order.status === "Aprovado"
  ).length;

  $("adminStats").innerHTML = `
    <div class="stat"><strong>${orders.length}</strong><span>Pedidos</span></div>
    <div class="stat"><strong>${pending}</strong><span>Aguardando análise</span></div>
    <div class="stat"><strong>${approved}</strong><span>Aprovados</span></div>
  `;

  $("adminProducts").innerHTML = products.map(product => `
    <div class="admin-product">
      <div><strong>${escapeHTML(product.name)}</strong></div>
      <label>Preço (R$)
        <input type="number" min="0" step="0.01"
          id="price-${product.id}" value="${Number(product.price).toFixed(2)}">
      </label>
      <label>Estoque
        <input type="number" min="0" step="1"
          id="stock-${product.id}" value="${product.stock}">
      </label>
      <button class="secondary-button"
        onclick="updateProduct(${product.id})">SALVAR</button>
    </div>
  `).join("");

  $("adminOrders").innerHTML = orders.length ? orders.map(order => `
    <div class="order-card">
      <p><strong>${escapeHTML(order.productName)}</strong> — ${money(order.price)}</p>
      <p>Pedido: ${escapeHTML(order.id)}</p>
      <p>Nick: ${escapeHTML(order.gameNick)}</p>
      <p>Discord: ${escapeHTML(order.discord)}</p>
      <p>Data: ${escapeHTML(order.createdAt)}</p>
      <p>Status: <strong>${escapeHTML(order.status)}</strong></p>
      ${order.code ? `<p>Código de entrega: <strong>${escapeHTML(order.code)}</strong></p>` : ""}
      <div class="order-actions">
        ${order.status === "Aguardando conferência do pagamento" ? `
          <button onclick="approveOrder('${order.id}')">APROVAR PAGAMENTO</button>
          <button class="reject" onclick="rejectOrder('${order.id}')">RECUSAR</button>
        ` : ""}
        ${order.code ? `<button class="code-btn" onclick="copyOrderCode('${order.id}')">COPIAR CÓDIGO</button>` : ""}
      </div>
    </div>
  `).join("") : "<p>Nenhum pedido recebido ainda.</p>";

  $("discordUrl").value = settings.discordUrl || "";
}

function updateProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  const price = Number($(`price-${id}`).value);
  const stock = Number($(`stock-${id}`).value);

  if (!Number.isFinite(price) || price < 0 ||
      !Number.isInteger(stock) || stock < 0) {
    toast("Confira o preço e o estoque.");
    return;
  }

  product.price = price;
  product.stock = stock;
  save();
  renderProducts();
  renderAdmin();
  toast("Produto atualizado!");
}

/* Aprovação manual: confira o PIX recebido antes de aprovar */
function approveOrder(id) {
  const order = orders.find(item => item.id === id);
  if (!order || order.status !== "Aguardando conferência do pagamento") return;

  const product = products.find(item => item.id === order.productId);

  if (!product || product.stock <= 0) {
    toast("Não há estoque para aprovar este pedido.");
    return;
  }

  product.stock -= 1;
  order.stockDeducted = true;
  order.status = "Aprovado";
  order.code = "RESI-" + Math.random().toString(36).slice(2, 10).toUpperCase();

  save();
  renderProducts();
  renderAdmin();
  showDeliveryCode(order.code);
}

function rejectOrder(id) {
  const order = orders.find(item => item.id === id);
  if (!order || order.status !== "Aguardando conferência do pagamento") return;

  order.status = "Pagamento não confirmado";
  save();
  renderAdmin();
  toast("Pedido recusado.");
}

async function copyOrderCode(id) {
  const order = orders.find(item => item.id === id);
  if (!order || !order.code) return;

  await copyText(order.code);
  toast("Código copiado!");
}

$("saveSettings").addEventListener("click", () => {
  const url = $("discordUrl").value.trim();

  if (url && !/^https:\/\/(discord\.gg|discord\.com\/invite)\//i.test(url)) {
    toast("Informe um convite válido do Discord.");
    return;
  }

  settings.discordUrl = url;
  save();
  toast("Link salvo!");
});

/* Inicialização */
renderProducts();