document.addEventListener("DOMContentLoaded", () => {
  const menuList = document.querySelector("#menu-list");
  const menuStatus = document.querySelector("#menu-status");
  const categoryFilter = document.querySelector("#category-filter");
  const onlyAvailable = document.querySelector("#available-only");
  const menuSearch = document.querySelector("#menu-search");
  const productDialog = document.querySelector("#product-dialog");
  let categories = [];
  let products = [];

  const showFeedback = (selector, message, isError = false) => {
    const element = document.querySelector(selector);
    element.textContent = message;
    element.classList.toggle("feedback-error", isError);
  };

  async function loadMenu() {
    menuStatus.textContent = "Caricamento del menu...";
    menuList.innerHTML = "";
    try {
      const [categoryResponse, productResponse] = await Promise.all([
        apiRequest("/api/categorie?attivo=true&size=100&sortBy=nome"),
        apiRequest("/api/prodotti?attivo=true&size=100&sortBy=nome"),
      ]);
      categories = pageContent(categoryResponse);
      products = pageContent(productResponse);
      renderCategoryOptions();
      renderMenu();
      menuStatus.textContent = `${products.length} piatti nel menu`;
    } catch (error) {
      menuStatus.textContent = `Menu non disponibile: ${error.message}`;
      menuList.innerHTML = '<button type="button" id="retry-menu" class="btn-secondary">Riprova</button>';
      document.querySelector("#retry-menu").addEventListener("click", loadMenu);
    }
  }

  function renderCategoryOptions() {
    const selected = categoryFilter.value;
    categoryFilter.innerHTML = '<option value="">Tutte le categorie</option>' +
      categories.map((category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.nome)}</option>`).join("");
    if (categories.some((category) => String(category.id) === selected)) categoryFilter.value = selected;
  }

  function renderMenu() {
    const query = menuSearch.value.trim().toLocaleLowerCase("it");
    const categoryId = categoryFilter.value;
    const visibleProducts = products.filter((product) => {
      const matchesQuery = `${product.nome} ${product.descrizione || ""}`.toLocaleLowerCase("it").includes(query);
      const matchesCategory = !categoryId || String(product.categoriaId) === categoryId;
      const matchesAvailability = !onlyAvailable.checked || Number(product.giacenza) > 0;
      return matchesQuery && matchesCategory && matchesAvailability;
    });
    menuList.innerHTML = visibleProducts.length
      ? visibleProducts.map(renderProductCard).join("")
      : '<p class="empty-state">Nessun piatto corrisponde ai filtri scelti.</p>';
  }

  menuSearch.addEventListener("input", renderMenu);
  categoryFilter.addEventListener("change", renderMenu);
  onlyAvailable.addEventListener("change", renderMenu);

  menuList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-product]");
    if (!button) return;
    const product = products.find((item) => String(item.id) === button.dataset.openProduct);
    if (!product) return;
    document.querySelector("#dialog-content").innerHTML = renderProductDetail(product);
    productDialog.showModal();
  });
  document.querySelector("#dialog-close").addEventListener("click", () => productDialog.close());
  productDialog.addEventListener("click", (event) => {
    if (event.target === productDialog) productDialog.close();
  });

  const bookingDate = document.querySelector("#booking-datetime");
  const localNow = new Date();
  localNow.setMinutes(localNow.getMinutes() - localNow.getTimezoneOffset());
  localNow.setSeconds(0, 0);
  localNow.setMinutes(localNow.getMinutes() + 1);
  bookingDate.min = localNow.toISOString().slice(0, 16);

  document.querySelector("#reservation-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    showFeedback("#reservation-feedback", "Invio della richiesta...");
    try {
      const result = await apiRequest("/api/prenotazioni", {
        method: "POST",
        body: JSON.stringify({
          nome: data.get("nome"),
          email: data.get("email"),
          telefono: data.get("telefono"),
          dataOra: data.get("dataOra"),
          persone: Number(data.get("persone")),
          note: data.get("note"),
        }),
      });
      form.reset();
      showFeedback("#reservation-feedback", `Richiesta #${result.id} inviata. Ti contatteremo per confermare il tavolo.`);
    } catch (error) {
      showFeedback("#reservation-feedback", error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector("#contact-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    showFeedback("#contact-feedback", "Invio del messaggio...");
    try {
      await apiRequest("/api/contatti", {
        method: "POST",
        body: JSON.stringify({
          nome: data.get("nome"),
          email: data.get("email"),
          messaggio: data.get("messaggio"),
        }),
      });
      form.reset();
      showFeedback("#contact-feedback", "Messaggio inviato. Grazie per averci contattato.");
    } catch (error) {
      showFeedback("#contact-feedback", error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  const adminWorkspace = document.querySelector("#admin-workspace");
  let adminCategories = [];
  let adminProducts = [];

  function showAdminFeedback(message, isError = false) {
    showFeedback(adminWorkspace.hidden ? "#admin-feedback" : "#admin-workspace-feedback", message, isError);
  }

  async function loginAdmin(event) {
    event.preventDefault();
    const username = document.querySelector("#admin-username").value.trim();
    const password = document.querySelector("#admin-password").value;
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(`${username}:${password}`)));
    setAdminAuthorization(`Basic ${encoded}`);
    showAdminFeedback("Verifica delle credenziali...");
    try {
      await apiRequest("/api/admin/session", {}, true);
    } catch (error) {
      setAdminAuthorization("");
      showAdminFeedback(error.message.includes("401") ? "Credenziali non valide." : error.message, true);
      return;
    }
    document.querySelector("#admin-login").hidden = true;
    document.querySelector("#admin-password").value = "";
    adminWorkspace.hidden = false;
    try {
      await loadAdminData();
      showAdminFeedback("");
    } catch (error) {
      showAdminFeedback(error.message, true);
    }
  }

  async function loadAdminData() {
    const [categoryResponse, productResponse] = await Promise.all([
      apiRequest("/api/categorie?size=100&sortBy=nome", {}, true),
      apiRequest("/api/prodotti?size=100&sortBy=nome", {}, true),
    ]);
    adminCategories = pageContent(categoryResponse);
    adminProducts = pageContent(productResponse);
    document.querySelector("#admin-categories").innerHTML = adminCategories.length
      ? adminCategories.map(renderAdminCategory).join("") : '<p class="empty-state">Nessuna categoria.</p>';
    document.querySelector("#admin-products").innerHTML = adminProducts.length
      ? adminProducts.map(renderAdminProduct).join("") : '<p class="empty-state">Nessun prodotto.</p>';
    const options = adminCategories.map((category) =>
      `<option value="${escapeHtml(category.id)}">${escapeHtml(category.nome)}</option>`).join("");
    document.querySelector("#product-category").innerHTML = options || '<option value="">Crea prima una categoria</option>';
    await loadInbox();
  }

  async function loadInbox() {
    const [bookings, contacts] = await Promise.all([
      apiRequest("/api/admin/prenotazioni", {}, true),
      apiRequest("/api/admin/contatti", {}, true),
    ]);
    document.querySelector("#admin-bookings").innerHTML = bookings.length
      ? bookings.map(renderBooking).join("") : '<p class="empty-state">Nessuna prenotazione ricevuta.</p>';
    document.querySelector("#admin-contacts").innerHTML = contacts.length
      ? contacts.map(renderContactRequest).join("") : '<p class="empty-state">Nessun messaggio ricevuto.</p>';
  }

  document.querySelector("#admin-login").addEventListener("submit", loginAdmin);
  document.querySelector("#admin-logout").addEventListener("click", () => {
    setAdminAuthorization("");
    adminWorkspace.hidden = true;
    document.querySelector("#admin-login").hidden = false;
    showFeedback("#admin-feedback", "Sessione terminata.");
  });
  document.querySelector("#refresh-requests").addEventListener("click", async () => {
    try {
      await loadInbox();
    } catch (error) {
      showAdminFeedback(error.message, true);
    }
  });

  document.querySelector("#category-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const id = document.querySelector("#category-id").value;
    const payload = {
      nome: document.querySelector("#category-name").value.trim(),
      descrizione: document.querySelector("#category-description").value.trim(),
      attivo: true,
    };
    try {
      await apiRequest(id ? `/api/categorie/${id}` : "/api/categorie", {
        method: id ? "PUT" : "POST", body: JSON.stringify(payload),
      }, true);
      event.currentTarget.reset();
      document.querySelector("#category-id").value = "";
      document.querySelector("#category-cancel").hidden = true;
      await loadAdminData();
      await loadMenu();
    } catch (error) {
      showAdminFeedback(error.message, true);
    }
  });

  document.querySelector("#category-cancel").addEventListener("click", () => {
    document.querySelector("#category-form").reset();
    document.querySelector("#category-id").value = "";
    document.querySelector("#category-cancel").hidden = true;
  });

  document.querySelector("#admin-categories").addEventListener("click", async (event) => {
    const edit = event.target.closest("[data-edit-category]");
    const remove = event.target.closest("[data-delete-category]");
    if (edit) {
      const category = adminCategories.find((item) => String(item.id) === edit.dataset.editCategory);
      if (!category) return;
      document.querySelector("#category-id").value = category.id;
      document.querySelector("#category-name").value = category.nome;
      document.querySelector("#category-description").value = category.descrizione || "";
      document.querySelector("#category-cancel").hidden = false;
    } else if (remove && window.confirm("Eliminare la categoria? I prodotti associati potrebbero essere eliminati.")) {
      try {
        await apiRequest(`/api/categorie/${remove.dataset.deleteCategory}`, { method: "DELETE" }, true);
        await loadAdminData();
        await loadMenu();
      } catch (error) {
        showAdminFeedback(error.message, true);
      }
    }
  });

  document.querySelector("#product-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const id = document.querySelector("#product-id").value;
    const sku = document.querySelector("#product-sku").value.trim();
    const image = document.querySelector("#product-image").value.trim();
    const payload = {
      nome: document.querySelector("#product-name").value.trim(),
      descrizione: document.querySelector("#product-description").value.trim(),
      prezzo: Number(document.querySelector("#product-price").value),
      giacenza: Number(document.querySelector("#product-stock").value),
      sku: sku || null,
      immagineUrl: image || null,
      attivo: document.querySelector("#product-active").checked,
      categoriaId: Number(document.querySelector("#product-category").value),
    };
    try {
      await apiRequest(id ? `/api/prodotti/${id}` : "/api/prodotti", {
        method: id ? "PUT" : "POST", body: JSON.stringify(payload),
      }, true);
      event.currentTarget.reset();
      document.querySelector("#product-id").value = "";
      document.querySelector("#product-stock").value = "1";
      document.querySelector("#product-active").checked = true;
      document.querySelector("#product-cancel").hidden = true;
      await loadAdminData();
      await loadMenu();
    } catch (error) {
      showAdminFeedback(error.message, true);
    }
  });

  document.querySelector("#product-cancel").addEventListener("click", () => {
    document.querySelector("#product-form").reset();
    document.querySelector("#product-id").value = "";
    document.querySelector("#product-stock").value = "1";
    document.querySelector("#product-active").checked = true;
    document.querySelector("#product-cancel").hidden = true;
  });

  document.querySelector("#admin-products").addEventListener("click", async (event) => {
    const edit = event.target.closest("[data-edit-product]");
    const remove = event.target.closest("[data-delete-product]");
    if (edit) {
      const product = adminProducts.find((item) => String(item.id) === edit.dataset.editProduct);
      if (!product) return;
      document.querySelector("#product-id").value = product.id;
      document.querySelector("#product-name").value = product.nome;
      document.querySelector("#product-description").value = product.descrizione || "";
      document.querySelector("#product-price").value = product.prezzo;
      document.querySelector("#product-stock").value = product.giacenza;
      document.querySelector("#product-sku").value = product.sku || "";
      document.querySelector("#product-image").value = product.immagineUrl || "";
      document.querySelector("#product-active").checked = product.attivo;
      document.querySelector("#product-category").value = product.categoriaId;
      document.querySelector("#product-cancel").hidden = false;
    } else if (remove && window.confirm("Eliminare questo prodotto dal menu?")) {
      try {
        await apiRequest(`/api/prodotti/${remove.dataset.deleteProduct}`, { method: "DELETE" }, true);
        await loadAdminData();
        await loadMenu();
      } catch (error) {
        showAdminFeedback(error.message, true);
      }
    }
  });

  document.querySelector(".nav-toggle").addEventListener("click", (event) => {
    const expanded = event.currentTarget.getAttribute("aria-expanded") === "true";
    event.currentTarget.setAttribute("aria-expanded", String(!expanded));
    document.querySelector("#primary-nav").classList.toggle("nav-links--open", !expanded);
  });

  loadMenu();
});
