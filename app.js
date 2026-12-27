"use strict";

const FALLBACK_CATALOG = `code,category,subcategory,name,price,status,sizes,note,image,emoji,color,images,product_colors`;

const CATEGORIES = {
  brecho: { label: "Brechó", logo: "", countLabel: "roupas disponíveis", kicker: "Ateliê & brechó autoral", title: "Peças únicas", accent: "Seu estilo inteiro.", description: "Garimpos únicos, roupas com história e achados que merecem uma segunda vida. Escolha a peça que combina com você.", icons: ["👚","🧥","👜"], intro: "Roupas e acessórios garimpados: cada peça tem sua história.",
    subs: [["vestidos","Vestidos"],["saias","Saias"],["camisas","Camisas e blusas"],["calcas","Calças e shorts"],["casacos","Casacos"],["bolsas","Bolsas"],["calcados","Calçados"],["acess","Acessórios"]] },
  argila: { label: "Argila fria", logo: "", countLabel: "modelos de argila disponíveis", kicker: "Feito à mão", title: "Pequenas formas", accent: "Grandes histórias.", description: "Argila fria modelada em personagens, símbolos e ideias. Cada peça é feita sob medida para combinar com o seu mundo.", icons: ["🏺","🫖","✨"], intro: "Feito à mão. Dá para encomendar com outras cores e personagens.",
    subs: [["incensarios","Incensários"],["cinzeiros","Cinzeiros"],["isqueiros","Capas de isqueiro"]] },
  canecas: { label: "Canecas", logo: "", countLabel: "modelos de caneca disponíveis", kicker: "Rituais personalizados", title: "Sua xícara", accent: "Seu universo.", description: "Canecas feitas para cafés, chás e momentos favoritos, com personagens, frases ou temas escolhidos por você.", icons: ["☕","✦","🎨"], intro: "Canecas personalizadas. Conte a ideia nas observações da peça.", subs: [] },
  artes: { label: "Artes", logo: "", countLabel: "opções de arte disponíveis", kicker: "Ilustração sob encomenda", title: "Sua ideia", accent: "Ganha contorno.", description: "Arte digital ou física criada a partir da sua referência. Ideal para presentes, posters, capas e lembranças autorais.", icons: ["🎨","🖋️","✦"], intro: "Artes digitais ou físicas, feitas sob pedido.", subs: [] }
};

const WHATSAPP = "556284666450";
const INSTAGRAM = "dramoon._";
const MAX_PRODUCT_PHOTOS = 6;
const PRODUCT_PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
let catalog = [];
let currentCategory = "brecho";
let filters = { type: "", size: "", color: "", price: "", sort: "", query: "" };
let cart = {};
let checkoutStep = 1;
let customer = {
  name: "",
  contact: "",
  payment: "Pix",
  delivery: "Retirada",
  shipping: "retirada",
  address: { street: "", number: "", neighborhood: "", reference: "" },
  observations: ""
};
let promotions = [];
let appliedCoupon = null;
let couponInput = "";
let lastSubtotal = 0;
let activeProductCode = "";
let activeProductPhotoIndex = 0;
let photoZoomLevel = 2;

const SHIPPING_OPTIONS = [
  { id: "retirada", label: "Retirada", detail: "Combinamos o local", price: 0 },
  { id: "goiania", label: "Entrega em Goiânia", detail: "Frete regional", price: 18 },
  { id: "senador", label: "Entrega em Senador Canedo", detail: "Frete regional", price: 15 },
  { id: "combinar", label: "Entrega a combinar", detail: "Falamos o valor na conversa", price: null }
];

const el = id => document.getElementById(id);
const qs = (root, selector) => Array.from(root.querySelectorAll(selector));
const escapeHtml = value => String(value ?? "").replace(/[&<>"]/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[char]));
const isImageSource = value => /^https?:\/\/\S+$/i.test(value) || /\.(?:jpe?g|png|webp|gif|avif|svg|bmp)(?:[?#].*)?$/i.test(value);

function parseCSV(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(field); field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field); if (row.some(value => value !== "")) rows.push(row);
      row = []; field = "";
    } else field += char;
  }
  row.push(field); if (row.some(value => value !== "")) rows.push(row);
  if (!rows.length) return [];
  const headers = rows.shift().map(value => value.trim());
  return rows.map(values => Object.fromEntries(headers.map((header, index) => [header, (values[index] ?? "").trim()])));
}

function normalizeCatalog(rows) {
  return rows.map(row => {
    const images = [...new Set([row.image, ...(row.images || "").split("|")]
      .map(value => String(value ?? "").trim())
      .filter(path => {
        if (!path || isImageSource(path)) return Boolean(path);
        console.warn(`Imagem inválida no CSV da peça ${row.code}, ignorada.`);
        return false;
      }))];
    return {
      code: row.code,
      category: row.category,
      subcategory: row.subcategory,
      name: row.name,
      price: row.price === "" ? null : Number(row.price),
      status: ["available","reserved","sold"].includes(row.status) ? row.status : "available",
      sizes: row.sizes ? row.sizes.split("|").map(size => size.trim()).filter(Boolean) : ["Único"],
      note: row.note,
      image: images[0] || "",
      images,
      emoji: row.emoji || "✦",
      color: row.color || "#ded8ea",
      productColors: String(row.product_colors || "").split("|").map(color => color.trim().toLowerCase()).filter(Boolean)
    };
  }).filter(item => item.code && item.name);
}

async function findNumberedPhoto(code, number) {
  const fileNumbers = [...new Set([String(number), String(number).padStart(2, "0")])];
  for (const fileNumber of fileNumbers) {
    for (const extension of PRODUCT_PHOTO_EXTENSIONS) {
      const path = `catalog_images/${encodeURIComponent(code)}-${fileNumber}.${extension}`;
      let response;
      try {
        response = await fetch(`./${path}`, { method: "HEAD", cache: "no-store" });
      } catch (error) {
        console.warn(`Não foi possível verificar a foto ${path}.`, error);
        return "";
      }
      if (response.ok) return path;
      if (response.status !== 404) {
        console.warn(`A verificação da foto ${path} respondeu com HTTP ${response.status}.`);
        return "";
      }
    }
  }
  return "";
}

async function discoverProductPhotos(item) {
  const discovered = [];
  for (let number = 1; number <= MAX_PRODUCT_PHOTOS; number++) {
    const path = await findNumberedPhoto(item.code, number);
    if (!path) break;
    discovered.push(path);
  }
  return [...new Set([...discovered, ...item.images])].slice(0, MAX_PRODUCT_PHOTOS);
}

async function loadCatalog() {
  let csv = FALLBACK_CATALOG;
  let catalogMessage = "Usando catálogo de demonstração";
  try {
    const response = await fetch("./catalog.csv", { cache: "no-store" });
    if (!response.ok) throw new Error(`catalog.csv respondeu com HTTP ${response.status}`);
    csv = await response.text();
    catalogMessage = "Catálogo atualizado";
  } catch (error) {
    console.warn("Não foi possível carregar catalog.csv; usando catálogo de demonstração.", error);
  }
  const items = normalizeCatalog(parseCSV(csv));
  catalog = await Promise.all(items.map(async item => {
    const images = await discoverProductPhotos(item);
    return { ...item, image: images[0] || "", images };
  }));
  el("catalogUpdated").textContent = catalogMessage;
}

async function loadPromotions() {
  try {
    const response = await fetch("./promotions.csv", { cache: "no-store" });
    if (response.ok) promotions = parseCSV(await response.text()).filter(row => row.active !== "0");
  } catch (_) {
    promotions = [];
  }
}

function formatPrice(price) {
  return price == null ? "A combinar" : `R$ ${price.toFixed(2).replace(".", ",")}`;
}

function statusLabel(status) {
  return { available: "Disponível", reserved: "Reservado", sold: "Vendido" }[status];
}

function categoryMark(category) {
  return category.logo ? `<span class="category-mark"><img src="${escapeHtml(category.logo)}" alt=""></span>` : "";
}

function applyTheme(theme) {
  const saved = theme || localStorage.getItem("dramoon-theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
  const icon = el("themeIcon");
  if (icon) icon.textContent = saved === "dark" ? "☀" : "☾";
  el("themeToggle")?.setAttribute("aria-label", saved === "dark" ? "Ativar tema claro" : "Ativar tema escuro");
}

function buildNavigation() {
  const main = qs(document, ".main-nav");
  const footer = el("footerNav");
  main.forEach(nav => {
    nav.innerHTML = Object.entries(CATEGORIES).map(([key, category]) => `<button type="button" data-category="${key}">${category.label}</button>`).join("");
  });
  footer.innerHTML = Object.entries(CATEGORIES).map(([key, category]) => `<button type="button" data-category="${key}">${category.label}</button>`).join("");
  qs(document, "[data-category]").forEach(button => button.addEventListener("click", () => {
    switchCategory(button.dataset.category);
  }));
}

function resetFilters() {
  filters = { type: "", size: "", color: "", price: "", sort: "", query: "" };
  el("typeFilter").value = "";
  el("sizeFilter").value = "";
  el("colorFilter").value = "";
  el("priceFilter").value = "";
  el("sortFilter").value = "";
  el("searchFilter").value = "";
}

function renderCategoryTabs() {
  el("categoryTabs").innerHTML = Object.entries(CATEGORIES).map(([key, category]) =>
    `<button class="category-tab" type="button" data-category="${key}" aria-selected="${key === currentCategory}">${categoryMark(category)}<span>${category.label}</span></button>`
  ).join("");
  qs(el("categoryTabs"), "button").forEach(button => button.addEventListener("click", () => {
    switchCategory(button.dataset.category);
  }));
}

function renderSizes() {
  const values = [...new Set(catalog.filter(item => item.category === currentCategory).flatMap(item => item.sizes))];
  el("sizeFilter").innerHTML = `<option value="">Todos</option>${values.map(size => `<option value="${escapeHtml(size)}">${escapeHtml(size)}</option>`).join("")}`;
  el("sizeFilter").value = filters.size;
}

function renderColors() {
  const colors = [...new Set(catalog
    .filter(item => item.category === currentCategory)
    .flatMap(item => item.productColors))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  el("colorFilterGroup").hidden = currentCategory !== "brecho";
  el("colorFilter").innerHTML = `<option value="">Todas</option>${colors.map(color =>
    `<option value="${escapeHtml(color)}">${escapeHtml(color.charAt(0).toLocaleUpperCase("pt-BR") + color.slice(1))}</option>`
  ).join("")}`;
  el("colorFilter").value = filters.color;
}

function renderTypes() {
  const category = CATEGORIES[currentCategory];
  const types = category.subs.map(([key, label]) => ({ key, label }))
    .filter(type => catalog.some(item => item.category === currentCategory && item.subcategory === type.key));
  el("typeFilter").innerHTML = `<option value="">Todos</option>${types.map(type =>
    `<option value="${escapeHtml(type.key)}">${escapeHtml(type.label)}</option>`
  ).join("")}`;
  el("typeFilter").value = filters.type;
}

function matchesFilters(item) {
  if (item.category !== currentCategory) return false;
  if (filters.type && item.subcategory !== filters.type) return false;
  if (filters.size && !item.sizes.includes(filters.size)) return false;
  if (filters.color && !item.productColors.includes(filters.color)) return false;
  if (filters.price === "a" && !(item.price != null && item.price <= 15)) return false;
  if (filters.price === "b" && !(item.price != null && item.price > 15 && item.price <= 30)) return false;
  if (filters.price === "c" && !(item.price != null && item.price > 30)) return false;
  if (filters.price === "d" && item.price != null) return false;
  const haystack = `${item.name} ${item.note} ${item.code}`.toLowerCase();
  if (filters.query && !haystack.includes(filters.query.toLowerCase())) return false;
  return true;
}

function renderProducts() {
  let items = catalog.filter(matchesFilters);
  if (filters.sort === "lo") items.sort((a,b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  if (filters.sort === "hi") items.sort((a,b) => (b.price ?? -1) - (a.price ?? -1));
  if (filters.sort === "new") items.reverse();

  el("catalogIntro").textContent = CATEGORIES[currentCategory].intro;
  el("foundCount").textContent = `${items.length} ${items.length === 1 ? "peça encontrada" : "peças encontradas"}`;
  const grid = el("productGrid");
  if (!items.length) {
    grid.innerHTML = `<div class="empty-state">Nenhuma peça encontrada com estes filtros.</div>`;
    return;
  }
  grid.innerHTML = items.map(item => {
    const subLabel = CATEGORIES[currentCategory].subs.find(sub => sub[0] === item.subcategory)?.[1] || CATEGORIES[currentCategory].label;
    const inCart = !!cart[item.code];
    const unavailable = item.status !== "available";
    const actionText = item.status === "sold" ? "Vendido" : item.status === "reserved" ? "Reservado" : inCart ? "Na sacola · remover" : "Adicionar à sacola";
    return `<article class="product-card">
      <div class="product-media" style="background:${escapeHtml(item.color)}">
        ${item.image ? `<img class="product-photo" data-photo-index="0" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)} — foto 1 de ${item.images.length}" loading="lazy" decoding="async">` : `<span class="product-placeholder" aria-hidden="true">${escapeHtml(item.emoji)}</span>`}
        ${item.images.length > 1 ? `<button class="product-photo-control product-photo-previous" type="button" data-code="${escapeHtml(item.code)}" data-photo-step="-1" aria-label="Foto anterior de ${escapeHtml(item.name)}">&#8249;</button><span class="product-photo-counter" aria-live="polite">01 / ${String(item.images.length).padStart(2, "0")}</span><button class="product-photo-control product-photo-next" type="button" data-code="${escapeHtml(item.code)}" data-photo-step="1" aria-label="Próxima foto de ${escapeHtml(item.name)}">&#8250;</button>` : ""}
        <span class="product-status ${item.status}">${statusLabel(item.status)}</span>
      </div>
      <div class="product-category"><span>${escapeHtml(subLabel)}</span><span class="product-code">${escapeHtml(item.code)}</span></div>
      <h3>${escapeHtml(item.name)}</h3>
      <p class="product-note">${escapeHtml(item.note)}</p>
      <div class="product-bottom"><b class="product-price">${formatPrice(item.price)}</b><span class="product-size">Tam. ${escapeHtml(item.sizes.join(" / "))}</span></div>
      <button type="button" class="product-action" data-code="${escapeHtml(item.code)}" aria-pressed="${inCart}" ${unavailable ? "disabled" : ""}>${actionText}</button>
    </article>`;
  }).join("");

  qs(grid, ".product-photo-control").forEach(button => button.addEventListener("click", () => {
    const item = catalog.find(product => product.code === button.dataset.code);
    const media = button.closest(".product-media");
    const image = media?.querySelector(".product-photo");
    const counter = media?.querySelector(".product-photo-counter");
    if (!item || !image || !counter || item.images.length < 2) return;
    const currentIndex = Number(image.dataset.photoIndex);
    const nextIndex = (currentIndex + Number(button.dataset.photoStep) + item.images.length) % item.images.length;
    image.dataset.photoIndex = String(nextIndex);
    image.src = item.images[nextIndex];
    image.alt = `${item.name} — foto ${nextIndex + 1} de ${item.images.length}`;
    counter.textContent = `${String(nextIndex + 1).padStart(2, "0")} / ${String(item.images.length).padStart(2, "0")}`;
  }));

  qs(grid, ".product-action").forEach(button => button.addEventListener("click", () => {
    const code = button.dataset.code;
    if (cart[code]) delete cart[code]; else cart[code] = { observations: "" };
    updateCart();
    renderProducts();
  }));

  qs(grid, ".product-card").forEach(card => card.addEventListener("click", event => {
    if (event.target.closest(".product-action") || event.target.closest(".product-photo-control")) return;
    const code = card.querySelector(".product-action")?.dataset.code;
    if (code) openProductModal(code);
  }));
}

function openProductModal(code) {
  const item = catalog.find(product => product.code === code);
  if (!item) return;
  activeProductCode = code;
  activeProductPhotoIndex = 0;
  renderProductModal(item);
  el("productModalBackdrop").classList.add("open");
  document.body.classList.add("modal-open");
  el("productModalClose")?.focus();
}

function renderProductModal(item) {
  const subLabel = CATEGORIES[currentCategory].subs.find(sub => sub[0] === item.subcategory)?.[1] || CATEGORIES[currentCategory].label;
  const inCart = !!cart[item.code];
  const unavailable = item.status !== "available";
  const actionText = item.status === "sold" ? "Vendido" : item.status === "reserved" ? "Reservado" : inCart ? "Remover da sacola" : "Adicionar à sacola";
  const image = item.images[activeProductPhotoIndex] || "";

  el("productModal").innerHTML = `
    <div class="product-modal-gallery" style="background:${escapeHtml(item.color)}">
      ${image ? `<img id="productModalImage" src="${escapeHtml(image)}" alt="${escapeHtml(item.name)} — foto ${activeProductPhotoIndex + 1} de ${item.images.length}">` : `<span class="product-modal-placeholder" aria-hidden="true">${escapeHtml(item.emoji)}</span>`}
      ${item.images.length > 1 ? `<button class="modal-photo-control modal-photo-previous" type="button" aria-label="Foto anterior">&#8249;</button><button class="modal-photo-control modal-photo-next" type="button" aria-label="Próxima foto">&#8250;</button><span class="modal-photo-counter">${String(activeProductPhotoIndex + 1).padStart(2, "0")} / ${String(item.images.length).padStart(2, "0")}</span>` : ""}
    </div>
    <div class="product-modal-info">
      <div class="product-modal-top"><span class="product-modal-code">${escapeHtml(item.code)}</span><button class="product-modal-close" id="productModalClose" type="button" aria-label="Fechar">×</button></div>
      <h2 id="productModalTitle">${escapeHtml(item.name)}</h2>
      <div class="product-modal-meta"><span>${statusLabel(item.status)}</span><span>${escapeHtml(subLabel)}</span><span>Tam. ${escapeHtml(item.sizes.join(" / "))}</span></div>
      <p class="product-modal-price">${formatPrice(item.price)}</p>
      <p class="product-modal-note">${escapeHtml(item.note)}</p>
      <button type="button" class="product-action" id="productModalAction" aria-pressed="${inCart}" ${unavailable ? "disabled" : ""}>${actionText}</button>
    </div>
  `;

  el("productModalClose").addEventListener("click", closeProductModal);
  el("productModalAction").addEventListener("click", () => {
    if (cart[item.code]) delete cart[item.code]; else cart[item.code] = { observations: "" };
    updateCart();
    renderProducts();
    renderProductModal(item);
  });

  qs(el("productModal"), ".modal-photo-control").forEach(button => button.addEventListener("click", () => {
    const step = button.classList.contains("modal-photo-next") ? 1 : -1;
    activeProductPhotoIndex = (activeProductPhotoIndex + step + item.images.length) % item.images.length;
    renderProductModal(item);
  }));

  el("productModalImage")?.addEventListener("click", () => openPhotoZoom(item.images[activeProductPhotoIndex], item.name));
}

function closeProductModal() {
  el("productModalBackdrop").classList.remove("open");
  if (!el("photoZoomBackdrop").classList.contains("open") && !el("checkoutBackdrop").classList.contains("open")) {
    document.body.classList.remove("modal-open");
  }
  activeProductCode = "";
  activeProductPhotoIndex = 0;
}

function openPhotoZoom(src, name) {
  if (!src) return;
  el("photoZoomImage").src = src;
  el("photoZoomImage").alt = name;
  photoZoomLevel = 2;
  el("photoZoomImage").style.transformOrigin = "center center";
  el("photoZoomImage").style.transform = `scale(${photoZoomLevel})`;
  el("photoZoomImage").classList.add("zoomed");
  el("photoZoomBackdrop").classList.add("open");
}

function closePhotoZoom() {
  el("photoZoomBackdrop").classList.remove("open");
  el("photoZoomImage").removeAttribute("src");
  el("photoZoomImage").style.transform = "";
  el("photoZoomImage").style.transformOrigin = "";
  el("photoZoomImage").classList.remove("zoomed");
  photoZoomLevel = 2;
}

function renderHero() {
  const category = CATEGORIES[currentCategory];
  if (el("heroKicker")) el("heroKicker").textContent = category.kicker;
  if (el("heroTitle")) el("heroTitle").innerHTML = `${escapeHtml(category.title)} <span id="heroAccent">${escapeHtml(category.accent)}</span>`;
  if (el("heroDescription")) el("heroDescription").textContent = category.description;
  if (el("heroMedia")) el("heroMedia").classList.toggle("thrift-hero", currentCategory === "brecho");
  qs(document, ".hero-icon").forEach((icon, index) => {
    icon.textContent = category.icons[index] || "✦";
  });
}

function render() {
  qs(document, ".main-nav button").forEach(button => button.classList.toggle("active", button.dataset.category === currentCategory));
  renderHero();
  renderCategoryTabs();
  renderTypes();
  renderSizes();
  renderColors();
  renderProducts();
  const availableInCategory = catalog.filter(item => item.category === currentCategory && item.status === "available").length;
  el("availableCount").textContent = availableInCategory;
  if (el("availableCountLabel")) el("availableCountLabel").textContent = CATEGORIES[currentCategory].countLabel;
}

function cartTotal() {
  let subtotal = 0, fixed = true;
  Object.keys(cart).forEach(code => {
    const item = catalog.find(entry => entry.code === code);
    if (!item || item.price == null) fixed = false; else subtotal += item.price;
  });

  let automaticDiscount = 0;
  if (subtotal >= 100) automaticDiscount = subtotal * 0.10;

  let couponDiscount = 0;
  if (appliedCoupon) {
    const minimum = Number(appliedCoupon.minimum || 0);
    if (subtotal >= minimum) {
      couponDiscount = subtotal * (Number(appliedCoupon.discount_percent || 0) / 100);
    }
  }

  const discount = automaticDiscount + couponDiscount;
  const shippingOption = SHIPPING_OPTIONS.find(option => option.id === customer.shipping);
  const shipping = shippingOption?.price ?? null;
  const total = subtotal - discount + (shipping ?? 0);
  return { subtotal, discount, shipping, total, fixed };
}

function updateCart() {
  const count = Object.keys(cart).length;
  el("cartCount").textContent = count;
  el("cartToast").classList.toggle("open", count > 0);
  const amounts = cartTotal();
  const suffix = count && amounts.fixed && amounts.subtotal ? ` · ${formatPrice(amounts.total)}` : "";
  el("cartToastCount").textContent = count
    ? `${count} ${count === 1 ? "peça" : "peças"}${suffix}${amounts.discount ? " · desconto aplicado" : ""}`
    : "Sacola vazia";
  if (amounts.subtotal >= 100 && lastSubtotal < 100) {
    showCouponToast("Promoção aplicada", "Você ganhou 10% de desconto na compra.");
  }
  lastSubtotal = amounts.subtotal;
}

let couponToastTimer = null;
function showCouponToast(title, text, tone = "success") {
  const toast = el("couponToast");
  if (!toast) return;
  el("couponToastTitle").textContent = title;
  el("couponToastText").textContent = text;
  toast.dataset.tone = tone;
  toast.classList.add("open");
  clearTimeout(couponToastTimer);
  couponToastTimer = setTimeout(() => toast.classList.remove("open"), 3200);
}

function buildMessage() {
  const lines = ["Oi, Dramoon! Quero fazer este pedido:", ""];
  Object.keys(cart).forEach(code => {
    const item = catalog.find(entry => entry.code === code);
    if (!item) return;
    lines.push(`• [${item.code}] ${item.name} — ${formatPrice(item.price)}`);
    if (cart[code].observations) lines.push(`  Observação: ${cart[code].observations}`);
  });
  const { subtotal, discount, shipping, total, fixed } = cartTotal();
  lines.push("", `Subtotal: ${formatPrice(subtotal)}${fixed ? "" : " + itens a combinar"}`);
  if (discount) lines.push(`Desconto aplicado: - ${formatPrice(discount)}${appliedCoupon ? ` (cupom ${appliedCoupon.code})` : ""}`);
  if (shipping != null) lines.push(`Frete: ${formatPrice(shipping)}`); else lines.push("Frete: a combinar na conversa");
  lines.push(`Total estimado: ${formatPrice(total)}${fixed ? "" : " + itens a combinar"}`);
  lines.push(`Pagamento: ${customer.payment}`);
  if (customer.payment === "Crédito" && fixed && total) {
    const merchandise = subtotal - discount;
    lines.push(`Parcelamento: 3x de ${formatPrice(merchandise / 3)} sem juros`);
  }
  const shippingOption = SHIPPING_OPTIONS.find(option => option.id === customer.shipping);
  lines.push(`Recebimento: ${customer.delivery}${shippingOption ? ` — ${shippingOption.label}` : ""}`, `Nome: ${customer.name}`);
  if (customer.shipping !== "retirada") {
    lines.push(`Endereço para estimar a entrega: ${formatDeliveryAddress()}`);
  }
  if (customer.contact) lines.push(`Contato: ${customer.contact}`);
  if (customer.observations) lines.push(`Observações: ${customer.observations}`);
  return lines.join("\n");
}

function formatDeliveryAddress() {
  const { street, number, neighborhood, reference } = customer.address;
  return [
    [street, number && `nº ${number}`].filter(Boolean).join(", "),
    neighborhood && `Bairro ${neighborhood}`,
    reference && `Referência: ${reference}`
  ].filter(Boolean).join(" · ");
}

function renderCheckout() {
  const codes = Object.keys(cart);
  const backdrop = el("checkoutBackdrop");
  const steps = ["Sacola", "Seus dados", "Revisar"];
  el("checkoutSteps").innerHTML = steps.map((label,index) => {
    const number = index + 1;
    const state = number === checkoutStep ? " active" : number < checkoutStep ? " done" : "";
    return `<span class="checkout-step${state}">${number} ${label}</span>`;
  }).join("");

  if (!codes.length) checkoutStep = 1;
  let html = "";
  if (checkoutStep === 1) {
    if (!codes.length) html = `<div class="empty-state">Sua sacola está vazia.</div>`;
    codes.forEach(code => {
      const item = catalog.find(entry => entry.code === code);
      if (!item) return;
      html += `<div class="cart-line">
        <div class="cart-thumb" data-fallback="${escapeHtml(item.emoji || "🛍️")}" style="background:${escapeHtml(item.color)}">
          ${item.image ? `<img src="${escapeHtml(item.image)}" alt="">` : `<span aria-hidden="true">${escapeHtml(item.emoji)}</span>`}
        </div>
        <div class="cart-line-info">
          <strong>${escapeHtml(item.name)}</strong>
          <small>${escapeHtml(item.code)} · ${formatPrice(item.price)}</small>
          <label class="cart-observation-label" for="obs-${escapeHtml(item.code)}">Observação desta peça</label>
          <input id="obs-${escapeHtml(item.code)}" class="cart-observation" data-code="${item.code}" value="${escapeHtml(cart[code].observations)}" placeholder="Tamanho, cor ou recado">
        </div>
        <button type="button" class="remove-item" data-code="${item.code}" aria-label="Remover ${escapeHtml(item.name)}">Remover</button>
      </div>`;
    });
    if (codes.length) {
      const { subtotal, discount, total, fixed } = cartTotal();
      html += `<div class="promo-banner"><strong>Promoção Dramoon:</strong> compras a partir de R$ 100 ganham 10% de desconto.</div>
      <div class="coupon-box"><input id="couponCode" value="${escapeHtml(couponInput)}" placeholder="Código do cupom" autocomplete="off"><button type="button" class="button" id="applyCoupon">Aplicar</button></div>
      <p class="coupon-status" id="couponStatus"></p>
      <div class="order-summary">
        <div class="summary-row"><span>Subtotal</span><b>${formatPrice(subtotal)}${fixed ? "" : " + a combinar"}</b></div>
        ${discount ? `<div class="summary-row"><span>Descontos</span><b>- ${formatPrice(discount)}</b></div>` : ""}
        <div class="summary-row"><strong>Total</strong><strong>${formatPrice(total)}${fixed ? "" : " + a combinar"}</strong></div>
      </div>`;
    }
  } else if (checkoutStep === 2) {
    html = `<label class="field">Seu nome<input id="customerName" autocomplete="name" value="${escapeHtml(customer.name)}"></label>
      <label class="field">WhatsApp ou @ do Instagram<input id="customerContact" value="${escapeHtml(customer.contact)}" placeholder="Para a Dramoon responder"></label>
      <div class="checkout-section-heading"><span class="field">Como pretende pagar?</span><small>Escolha uma opção</small></div>
      <div class="option-grid payment-grid">
        ${[["Pix","Pix","Na hora"],["Crédito","Cartão de crédito","Até 3x sem juros"],["Débito","Cartão de débito","À vista"]].map(option => `<label class="option-card payment-card"><input type="radio" name="payment" value="${option[0]}" ${customer.payment === option[0] ? "checked" : ""}><span><b>${option[1]}</b><small>${option[2]}</small></span></label>`).join("")}
      </div>
      <div class="checkout-section-heading"><span class="field">Como quer receber?</span><small>Confira o valor estimado do frete</small></div>
      <div class="option-grid shipping-grid">
        ${SHIPPING_OPTIONS.map(option => `<label class="option-card shipping-card"><input type="radio" name="shipping" value="${option.id}" ${customer.shipping === option.id ? "checked" : ""}><span><b>${option.label}</b><small>${option.detail}</small></span><span class="shipping-price">${option.price == null ? "A combinar" : formatPrice(option.price)}</span></label>`).join("")}
      </div>
      ${customer.shipping !== "retirada" ? `<section class="delivery-address" aria-labelledby="deliveryAddressTitle">
        <div class="delivery-address-heading"><strong id="deliveryAddressTitle">Onde será a entrega?</strong><small>Rua, número e bairro ajudam a estimar a rota. Confirmamos o frete final na conversa.</small></div>
        <div class="address-fields">
          <label class="field address-street">Rua ou avenida<input id="deliveryStreet" data-address="street" autocomplete="address-line1" value="${escapeHtml(customer.address.street)}" placeholder="Ex.: Rua das Flores"></label>
          <label class="field address-number">Número<input id="deliveryNumber" data-address="number" autocomplete="address-line2" value="${escapeHtml(customer.address.number)}" placeholder="Nº"></label>
          <label class="field address-neighborhood">Bairro<input id="deliveryNeighborhood" data-address="neighborhood" autocomplete="address-level3" value="${escapeHtml(customer.address.neighborhood)}" placeholder="Seu bairro"></label>
          <label class="field address-reference">Complemento ou referência <small>(opcional)</small><input id="deliveryReference" data-address="reference" value="${escapeHtml(customer.address.reference)}" placeholder="Apartamento, ponto próximo..."></label>
        </div>
      </section>` : ""}
      <label class="field">Observações gerais<textarea id="customerObservations" rows="3">${escapeHtml(customer.observations)}</textarea></label>`;
  } else {
    const amounts = cartTotal();
    const shippingLabel = SHIPPING_OPTIONS.find(option => option.id === customer.shipping)?.label || "Retirada";
    html = `<div class="review-heading"><p class="review-kicker">Confirmação do pedido</p><h3>Revise antes de enviar</h3></div>
      <div class="order-summary review-summary">${codes.map(code => {
        const item = catalog.find(entry => entry.code === code);
        return item ? `<div class="summary-row review-item"><span>${escapeHtml(item.name)} <small>${item.code}</small></span><b>${formatPrice(item.price)}</b></div>` : "";
      }).join("")}<hr>
        <div class="summary-row"><span>Subtotal</span><b>${formatPrice(amounts.subtotal)}${amounts.fixed ? "" : " + a combinar"}</b></div>
        ${amounts.discount ? `<div class="summary-row"><span>Descontos</span><b>- ${formatPrice(amounts.discount)}</b></div>` : ""}
        <div class="summary-row"><span>Frete</span><b>${amounts.shipping == null ? "A combinar" : formatPrice(amounts.shipping)}</b></div>
        <div class="summary-row review-total"><strong>Total estimado</strong><strong>${formatPrice(amounts.total)}${amounts.fixed ? "" : " + a combinar"}</strong></div>
        ${customer.payment === "Crédito" && amounts.fixed && amounts.total ? `<div class="summary-row"><span>Crédito</span><b>3x de ${formatPrice((amounts.subtotal - amounts.discount) / 3)}</b></div>` : ""}
        <div class="summary-row"><span>Pagamento</span><b>${escapeHtml(customer.payment)}</b></div>
        <div class="summary-row"><span>Recebimento</span><b>${escapeHtml(shippingLabel)}</b></div>
        ${customer.shipping !== "retirada" ? `<div class="summary-row"><span>Endereço</span><b>${escapeHtml(formatDeliveryAddress())}</b></div>` : ""}
        ${customer.name ? `<div class="summary-row"><span>Nome</span><b>${escapeHtml(customer.name)}</b></div>` : ""}
        ${customer.contact ? `<div class="summary-row"><span>Contato</span><b>${escapeHtml(customer.contact)}</b></div>` : ""}
      </div>`;
  }
  el("checkoutBody").innerHTML = html;
  qs(el("checkoutBody"), ".cart-thumb img").forEach(image => image.addEventListener("error", () => {
    const fallback = document.createElement("span");
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = image.parentElement.dataset.fallback || "🛍️";
    image.replaceWith(fallback);
  }, { once: true }));
  if (el("checkoutFooter")) {
    if (checkoutStep === 1) {
      el("checkoutFooter").innerHTML = codes.length
        ? `<div class="checkout-actions"><button type="button" class="button button-primary" id="checkoutNext">Continuar</button></div>`
        : "";
    } else if (checkoutStep === 2) {
      el("checkoutFooter").innerHTML = `<div class="checkout-actions"><button type="button" class="button" id="checkoutBack">Voltar</button><button type="button" class="button button-primary" id="checkoutNext">Revisar pedido</button></div>`;
    } else {
      el("checkoutFooter").innerHTML = `<div class="checkout-actions checkout-send-actions"><button type="button" class="button" id="checkoutBack">Voltar</button><button type="button" class="button button-primary" id="sendWhatsApp">WhatsApp</button><button type="button" class="button" id="sendInstagram">Instagram</button></div>`;
    }
  }
  if (el("reviewMessage")) el("reviewMessage").value = buildMessage();

  qs(el("checkoutBody"), ".cart-observation").forEach(input => input.addEventListener("input", () => cart[input.dataset.code].observations = input.value));
  qs(el("checkoutBody"), ".remove-item").forEach(button => button.addEventListener("click", () => {
    delete cart[button.dataset.code]; updateCart(); renderProducts(); renderCheckout();
  }));
  if (el("customerName")) el("customerName").addEventListener("input", event => customer.name = event.target.value);
  if (el("customerContact")) el("customerContact").addEventListener("input", event => customer.contact = event.target.value);
  if (el("customerObservations")) el("customerObservations").addEventListener("input", event => customer.observations = event.target.value);
  qs(el("checkoutBody"), "[data-address]").forEach(input => input.addEventListener("input", () => {
    customer.address[input.dataset.address] = input.value;
  }));
  qs(el("checkoutBody"), 'input[name="payment"]').forEach(input => input.addEventListener("change", () => customer.payment = input.value));
  qs(el("checkoutBody"), 'input[name="delivery"]').forEach(input => input.addEventListener("change", () => customer.delivery = input.value));
  qs(el("checkoutBody"), 'input[name="shipping"]').forEach(input => input.addEventListener("change", () => {
    customer.shipping = input.value;
    customer.delivery = input.value === "retirada" ? "Retirada" : "Entrega";
    renderCheckout();
  }));
  if (el("checkoutBack")) el("checkoutBack").addEventListener("click", () => { checkoutStep--; renderCheckout(); });
  if (el("checkoutNext")) el("checkoutNext").addEventListener("click", () => {
    if (checkoutStep === 2 && !customer.name.trim()) {
      el("checkoutMessage").textContent = "Escreva seu nome para continuar.";
      el("customerName")?.focus();
      return;
    }
    if (checkoutStep === 2 && customer.shipping !== "retirada") {
      const missingAddressField = ["street", "number", "neighborhood"].find(field => !customer.address[field].trim());
      if (missingAddressField) {
        el("checkoutMessage").textContent = "Para estimarmos o frete, informe rua, número e bairro.";
        el(`delivery${missingAddressField[0].toUpperCase()}${missingAddressField.slice(1)}`)?.focus();
        return;
      }
    }
    el("checkoutMessage").textContent = "";
    checkoutStep++;
    renderCheckout();
  });
  if (el("sendWhatsApp")) el("sendWhatsApp").addEventListener("click", () => {
    const message = buildMessage();
    if (WHATSAPP) window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`, "_blank");
    else { navigator.clipboard?.writeText(message); el("checkoutMessage").textContent = "WhatsApp ainda não configurado. A mensagem foi copiada para a área de transferência."; }
  });
  if (el("sendInstagram")) el("sendInstagram").addEventListener("click", () => {
    navigator.clipboard?.writeText(buildMessage());
    window.open(`https://ig.me/m/${INSTAGRAM}`, "_blank");
    el("checkoutMessage").textContent = "O pedido foi copiado. Cole na conversa do Instagram.";
  });
  if (el("couponCode")) el("couponCode").addEventListener("input", event => couponInput = event.target.value);
  if (el("applyCoupon")) el("applyCoupon").addEventListener("click", () => {
    const code = (el("couponCode")?.value || "").trim().toUpperCase();
    const promotion = promotions.find(item => String(item.code).trim().toUpperCase() === code);
    if (!promotion) {
      appliedCoupon = null;
      couponInput = code;
      renderCheckout();
      showCouponToast("Cupom inválido", "Código não encontrado ou promoção encerrada.", "error");
      return;
    }
    const { subtotal } = cartTotal();
    if (subtotal < Number(promotion.minimum || 0)) {
      appliedCoupon = null;
      showCouponToast("Mínimo não atingido", `Este cupom exige ${formatPrice(Number(promotion.minimum || 0))} em produtos.`, "error");
      return;
    }
    appliedCoupon = { code, discount_percent: promotion.discount_percent, minimum: promotion.minimum };
    couponInput = code;
    renderCheckout();
    showCouponToast("Cupom aplicado", `Cupom ${code} ativado: ${promotion.discount_percent}% de desconto.`);
  });
}

function switchCategory(categoryKey) {
  if (!CATEGORIES[categoryKey]) return;
  const x = window.scrollX;
  const y = window.scrollY;
  currentCategory = categoryKey;
  resetFilters();
  render();
  requestAnimationFrame(() => {
    window.scrollTo({ left: x, top: y, behavior: "instant" });
    requestAnimationFrame(() => window.scrollTo({ left: x, top: y, behavior: "instant" }));
  });
}

function closeCheckout() {
  el("checkoutBackdrop")?.classList.remove("open");
  document.body.classList.remove("modal-open");
}

function openCheckout() {
  checkoutStep = 1;
  renderCheckout();
  el("checkoutBackdrop").classList.add("open");
  document.body.classList.add("modal-open");
}

el("typeFilter").addEventListener("change", event => { filters.type = event.target.value; renderProducts(); });
el("sizeFilter").addEventListener("change", event => { filters.size = event.target.value; renderProducts(); });
el("colorFilter").addEventListener("change", event => { filters.color = event.target.value; renderProducts(); });
el("priceFilter").addEventListener("change", event => { filters.price = event.target.value; renderProducts(); });
el("sortFilter").addEventListener("change", event => { filters.sort = event.target.value; renderProducts(); });
el("searchFilter").addEventListener("input", event => { filters.query = event.target.value.trim(); renderProducts(); });
el("clearFilters").addEventListener("click", () => { resetFilters(); renderTypes(); renderSizes(); renderColors(); renderProducts(); });
el("openCart").addEventListener("click", openCheckout);
el("openCartToast").addEventListener("click", openCheckout);
el("checkoutClose").addEventListener("click", closeCheckout);
el("checkoutBackdrop").addEventListener("click", event => { if (event.target === el("checkoutBackdrop")) closeCheckout(); });
el("productModalBackdrop").addEventListener("click", event => { if (event.target === el("productModalBackdrop")) closeProductModal(); });
el("photoZoomBackdrop").addEventListener("click", event => { if (event.target === el("photoZoomBackdrop")) closePhotoZoom(); });
el("photoZoomClose").addEventListener("click", closePhotoZoom);
el("photoZoomImage").addEventListener("click", event => {
  event.stopPropagation();
  const image = el("photoZoomImage");
  if (photoZoomLevel >= 3) {
    photoZoomLevel = 1;
  } else {
    photoZoomLevel = photoZoomLevel === 1 ? 2 : 3;
  }
  if (photoZoomLevel === 1) {
    image.style.transformOrigin = "center center";
  } else {
    const rect = image.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    image.style.transformOrigin = `${Math.max(0, Math.min(100, x))}% ${Math.max(0, Math.min(100, y))}%`;
  }
  image.style.transform = `scale(${photoZoomLevel})`;
  image.classList.toggle("zoomed", photoZoomLevel > 1);
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (el("photoZoomBackdrop").classList.contains("open")) closePhotoZoom();
  else if (el("productModalBackdrop").classList.contains("open")) closeProductModal();
  else closeCheckout();
});

if (el("themeToggle") && !el("themeToggle").dataset.bound) {
  el("themeToggle").dataset.bound = "true";
  el("themeToggle").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    localStorage.setItem("dramoon-theme", next);
    applyTheme(next);
  });
}

(async () => {
  applyTheme();
  buildNavigation();
  await Promise.all([loadCatalog(), loadPromotions()]);
  render();
  updateCart();
})();
