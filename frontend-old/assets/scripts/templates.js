function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function safeImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? escapeHtml(url.href) : "";
  } catch {
    return "";
  }
}

function formatPrice(value) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
}

function renderProductCard(product) {
  const image = safeImageUrl(product.immagineUrl);
  const availability = Number(product.giacenza) > 0;
  return `
    <article class="product-card">
      <button class="product-card__open" type="button" data-open-product="${product.id}" aria-label="Dettagli ${escapeHtml(product.nome)}">
        ${image
          ? `<img class="product-card__image" src="${image}" alt="${escapeHtml(product.nome)}" loading="lazy" />`
          : `<span class="product-card__placeholder" aria-hidden="true">BS</span>`}
        <span class="product-card__body">
          <span class="product-card__category">${escapeHtml(product.categoriaNome || "Menu")}</span>
          <span class="product-card__title">${escapeHtml(product.nome)}</span>
          <span class="product-card__description">${escapeHtml(product.descrizione || "Preparato con ingredienti selezionati.")}</span>
          <span class="product-card__bottom">
            <strong>${formatPrice(product.prezzo)}</strong>
            <span class="${availability ? "stock-available" : "stock-unavailable"}">${availability ? "Disponibile" : "Esaurito"}</span>
          </span>
        </span>
      </button>
    </article>`;
}

function renderProductDetail(product) {
  const image = safeImageUrl(product.immagineUrl);
  const availability = Number(product.giacenza) > 0;
  return `
    ${image ? `<img class="product-detail__image" src="${image}" alt="${escapeHtml(product.nome)}" />` : ""}
    <p class="eyebrow">${escapeHtml(product.categoriaNome || "Menu")}</p>
    <h2 id="dialog-title">${escapeHtml(product.nome)}</h2>
    <p>${escapeHtml(product.descrizione || "Preparato con ingredienti selezionati.")}</p>
    <div class="product-detail__meta">
      <strong>${formatPrice(product.prezzo)}</strong>
      <span class="${availability ? "stock-available" : "stock-unavailable"}">${availability ? "Disponibile" : "Al momento esaurito"}</span>
    </div>`;
}

function renderAdminCategory(category) {
  return `<div class="admin-list-item">
    <span><strong>${escapeHtml(category.nome)}</strong><small>${escapeHtml(category.descrizione || "")}</small></span>
    <span class="admin-actions">
      <button type="button" data-edit-category="${category.id}">Modifica</button>
      <button type="button" class="danger-action" data-delete-category="${category.id}">Elimina</button>
    </span>
  </div>`;
}

function renderAdminProduct(product) {
  return `<div class="admin-list-item">
    <span><strong>${escapeHtml(product.nome)}</strong><small>${formatPrice(product.prezzo)} · ${escapeHtml(product.categoriaNome || "")} · ${Number(product.giacenza) > 0 ? "disponibile" : "esaurito"}</small></span>
    <span class="admin-actions">
      <button type="button" data-edit-product="${product.id}">Modifica</button>
      <button type="button" class="danger-action" data-delete-product="${product.id}">Elimina</button>
    </span>
  </div>`;
}

function renderBooking(booking) {
  const date = new Date(booking.dataOra).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" });
  return `<article class="inbox-item">
    <strong>${escapeHtml(booking.nome)} · ${escapeHtml(booking.persone)} persone</strong>
    <p>${escapeHtml(date)} · ${escapeHtml(booking.stato)}</p>
    <p><a href="mailto:${escapeHtml(booking.email)}">${escapeHtml(booking.email)}</a> · <a href="tel:${escapeHtml(booking.telefono)}">${escapeHtml(booking.telefono)}</a></p>
    ${booking.note ? `<p>${escapeHtml(booking.note)}</p>` : ""}
  </article>`;
}

function renderContactRequest(request) {
  const date = new Date(request.ricevutaIl).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" });
  return `<article class="inbox-item">
    <strong>${escapeHtml(request.nome)}</strong><small>${escapeHtml(date)}</small>
    <p><a href="mailto:${escapeHtml(request.email)}">${escapeHtml(request.email)}</a></p>
    <p>${escapeHtml(request.messaggio)}</p>
  </article>`;
}
