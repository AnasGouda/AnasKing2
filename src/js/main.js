// Main JS for interactions: search, image modal, add-to-cart counter, smooth scroll
(function () {
  // Simple DOM helper
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // Elements
  const searchForm = document.querySelector('form[aria-label="Search"], form');
  const searchInput = document.querySelector('input[aria-label="Search"]');
  const productImgs = $$(".product-img");
  const modal = $("#image-modal");
  const modalImg = $("#modal-img");
  const modalTitle = $("#modal-title");
  const modalClose = $("#modal-close");
  const addToCartBtn = $("#add-to-cart");
  const headerCartCount = document.getElementById("header-cart-count");
  const shopNowBtn = Array.from(document.querySelectorAll("button")).find((b) =>
    /shop now/i.test(b.textContent || "")
  );
  const headerCart = document.getElementById("header-cart");
  const cartModal = document.getElementById("cart-modal");
  const cartClose = document.getElementById("cart-close");
  const cartContents = document.getElementById("cart-contents");
  const cartTotalEl = document.getElementById("cart-total");
  const checkoutBtn = document.getElementById("checkout-btn");

  // State
  let cartCount = 0;
  let currentProduct = null;
  let lastFocusedElement = null;
  // cartItems: { [id]: { name, qty } }
  let cartItems = {};

  function showToast(message) {
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.className =
      "fixed left-1/2 -translate-x-1/2 bottom-24 bg-black text-white px-4 py-2 rounded-md z-50";
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 400);
    }, 1600);
  }

  // Search: prevent submit and show toast, or focus when typing
  if (searchForm) {
    searchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const q =
        searchInput && searchInput.value ? searchInput.value.trim() : "";
      showToast(q ? `Search for: ${q}` : "Please enter a search term");
    });
  }

  if (searchInput) {
    searchInput.addEventListener("focus", () =>
      searchInput.classList.add("ring-2")
    );
    searchInput.addEventListener("blur", () =>
      searchInput.classList.remove("ring-2")
    );
  }

  // Product image click -> open modal
  productImgs.forEach((img) => {
    img.addEventListener("click", () => {
      const src = img.getAttribute("src");
      const title = img.getAttribute("alt") || "Product";
      currentProduct = { src, title, id: img.dataset.productId };
      modalImg.src = src;
      modalTitle.textContent = title;
      modal.classList.remove("hidden");
      document.body.style.overflow = "hidden";
      // save last focused element and move focus into modal
      lastFocusedElement = document.activeElement;
      modal.setAttribute("tabindex", "-1");
      modal.focus();
    });
    // keyboard: open on Enter or Space
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        img.click();
      }
    });
  });

  // Close modal
  function closeModal() {
    modal.classList.add("hidden");
    modalImg.src = "";
    modalTitle.textContent = "";
    document.body.style.overflow = "";
    currentProduct = null;
    // restore focus
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function")
      lastFocusedElement.focus();
  }
  modalClose && modalClose.addEventListener("click", closeModal);
  modal &&
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

  // close on Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.classList.contains("hidden")) {
      closeModal();
    }
  });

  // Add to cart
  addToCartBtn &&
    addToCartBtn.addEventListener("click", () => {
      // if currentProduct exists, add that product
      if (currentProduct && currentProduct.id) {
        const id = String(currentProduct.id);
        const name = currentProduct.title || "Product";
        cartItems[id] = cartItems[id] || { name, qty: 0 };
        cartItems[id].qty += 1;
        persistCart();
        updateCartCountDisplay();
        showToast("Added to cart");
      }
      // Optionally close modal
      setTimeout(() => closeModal(), 300);
    });

  // attach add-to-cart buttons
  const addButtons = $$(".add-to-cart-btn");
  addButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = String(btn.dataset.id);
      const name = btn.dataset.name || "Product";
      cartItems[id] = cartItems[id] || { name, qty: 0 };
      cartItems[id].qty += 1;
      persistCart();
      updateCartCountDisplay();
      showToast(`${name} added to cart`);
    });
  });

  // load persisted cart count
  try {
    const raw = localStorage.getItem("cartItems");
    if (raw) {
      cartItems = JSON.parse(raw) || {};
      // update display from items
      updateCartCountDisplay();
    }
  } catch (err) {}

  // header cart click -> simple toast summary
  headerCart &&
    headerCart.addEventListener("click", (e) => {
      e.preventDefault();
      // open cart modal
      renderCartContents();
      if (cartModal) {
        cartModal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
      }
    });

  cartClose &&
    cartClose.addEventListener("click", () => {
      if (cartModal) {
        cartModal.classList.add("hidden");
        document.body.style.overflow = "";
      }
    });
  cartModal &&
    cartModal.addEventListener("click", (e) => {
      if (e.target === cartModal) {
        cartModal.classList.add("hidden");
        document.body.style.overflow = "";
      }
    });

  checkoutBtn &&
    checkoutBtn.addEventListener("click", () => {
      showToast("Checkout is not implemented");
    });

  // render cart
  function renderCartContents() {
    if (!cartContents) return;
    cartContents.innerHTML = "";
    const ids = Object.keys(cartItems);
    if (ids.length === 0) {
      cartContents.innerHTML = "<p>Your cart is empty.</p>";
      cartTotalEl.textContent = "Total items: 0";
      return;
    }
    ids.forEach((id) => {
      const it = cartItems[id];
      const row = document.createElement("div");
      row.className = "flex items-center justify-between";
      row.innerHTML = `
        <div class="flex items-center gap-4">
          <div class="font-medium">${escapeHtml(it.name)}</div>
        </div>
        <div class="flex items-center gap-2">
          <button data-id="${id}" class="cart-decr bg-gray-200 px-2 py-1 rounded">-</button>
          <div>${it.qty}</div>
          <button data-id="${id}" class="cart-incr bg-gray-200 px-2 py-1 rounded">+</button>
          <button data-id="${id}" class="cart-remove text-red-600 ml-4">Remove</button>
        </div>
      `;
      cartContents.appendChild(row);
    });
    cartTotalEl.textContent = `Total items: ${Object.values(cartItems).reduce(
      (s, it) => s + it.qty,
      0
    )}`;

    // attach handlers
    $$(".cart-incr").forEach((b) =>
      b.addEventListener("click", () => {
        modifyQty(b.dataset.id, 1);
      })
    );
    $$(".cart-decr").forEach((b) =>
      b.addEventListener("click", () => {
        modifyQty(b.dataset.id, -1);
      })
    );
    $$(".cart-remove").forEach((b) =>
      b.addEventListener("click", () => {
        removeItem(b.dataset.id);
      })
    );
  }

  function modifyQty(id, delta) {
    if (!cartItems[id]) return;
    cartItems[id].qty = Math.max(0, (cartItems[id].qty || 0) + delta);
    if (cartItems[id].qty === 0) delete cartItems[id];
    persistCart();
    updateCartCountDisplay();
    renderCartContents();
  }

  function removeItem(id) {
    if (!cartItems[id]) return;
    delete cartItems[id];
    persistCart();
    updateCartCountDisplay();
    renderCartContents();
  }

  function escapeHtml(str) {
    return String(str).replace(
      /[&<>"']/g,
      (m) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[m])
    );
  }

  // Shop Now smooth scroll to new arrivals
  if (shopNowBtn) {
    const target = document.getElementById("new-arrivals");
    if (target) {
      shopNowBtn.addEventListener("click", (e) => {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  // Expose for debugging
  function persistCart() {
    try {
      localStorage.setItem("cartItems", JSON.stringify(cartItems));
    } catch (e) {}
  }

  function updateCartCountDisplay() {
    cartCount = Object.values(cartItems).reduce(
      (s, it) => s + (it.qty || 0),
      0
    );
    if (headerCartCount) headerCartCount.textContent = cartCount;
  }

  window.__site = { cart: () => cartCount, items: () => cartItems };
})();
