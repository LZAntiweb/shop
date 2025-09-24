// ================= Cart Class =================
class Cart {
  constructor(storageKey = "cart") {
    this.storageKey = storageKey;
    this.items = JSON.parse(localStorage.getItem(this.storageKey)) || [];
  }
  save() { localStorage.setItem(this.storageKey, JSON.stringify(this.items)); }
  add(product) {
    const existing = this.items.find(i => i.id === product.id);
    if (existing) existing.quantity++;
    else this.items.push({...product, quantity:1});
    this.save();
  }
  remove(id) { this.items = this.items.filter(i=>i.id!==id); this.save(); }
  increase(id) { const i=this.items.find(i=>i.id===id); if(i){i.quantity++; this.save();} }
  decrease(id){ const i=this.items.find(i=>i.id===id); if(i){i.quantity--; if(i.quantity<=0)this.remove(id); this.save();} }
  clear(){ this.items=[]; this.save(); }
  getTotal(){ return this.items.reduce((sum,i)=>sum+i.price*i.quantity,0); }
  getCount(){ return this.items.reduce((sum,i)=>sum+i.quantity,0); }
}

// ================= Cart App =================
const CartApp = {
  products: [],
  cart: new Cart(),
  currentPage: 1,
  productsPerPage: 6,

  els: {
    productList: document.getElementById("product-list"),
    cart: document.getElementById("cart"),
    cartOverlay: document.getElementById("cart-overlay"),
    openCartBtn: document.getElementById("open-cart"),
    closeCartBtn: document.getElementById("close-cart"),
    clearCartBtn: document.getElementById("clear-cart"),
    cartItemsContainer: document.getElementById("cart-items"),
    cartTotal: document.getElementById("cart-total"),
    cartCount: document.getElementById("cart-count"),
    toast: document.getElementById("toast"),
    searchInput: document.getElementById("search-input"),
    sortSelect: document.getElementById("sort-select"),
    prevPageBtn: document.getElementById("prev-page"),
    nextPageBtn: document.getElementById("next-page"),
    pageInfo: document.getElementById("page-info")
  },

  async init() {
    await this.loadProducts();
    this.addEventListeners();
    this.renderCart();
    this.renderProducts();
  },

  async loadProducts() {
    try {
      const res = await fetch("products.json");
      this.products = await res.json();
    } catch (err) {
      console.error("Error loading products.json:", err);
    }
  },

  renderProducts() {
    const start = (this.currentPage - 1) * this.productsPerPage;
    const end = start + this.productsPerPage;
    const paginated = this.products.slice(start, end);

    this.els.productList.innerHTML = paginated.map(p => {
      const inCart = this.cart.items.find(i => i.id === p.id);
      const badge = inCart ? `<span class="badge">${inCart.quantity}</span>` : "";
      return `<div class="product-card" data-id="${p.id}">
        <img src="${p.image}" alt="${p.name}">
        ${badge}
        <h3>${p.name}</h3>
        <p class="description">${p.description}</p>
        <p class="price">${p.price.toLocaleString("en-US",{style:"currency",currency:"USD"})}</p>
        <button class="add-to-cart">Add to Cart</button>
      </div>`;
    }).join("");

    // Pagination info
    const totalPages = Math.ceil(this.products.length / this.productsPerPage);
    this.els.pageInfo.textContent = `Page ${this.currentPage} of ${totalPages}`;
    this.els.prevPageBtn.disabled = this.currentPage === 1;
    this.els.nextPageBtn.disabled = this.currentPage === totalPages;
  },

  renderCart() {
    const { cart, els } = this;
    els.cartItemsContainer.innerHTML = "";
    cart.items.forEach(item => {
      const li = document.createElement("li");
      li.innerHTML = `${item.name} - ${(item.price * item.quantity).toFixed(2)}
        <span class="cart-item-buttons">
          <button class="decrease" data-id="${item.id}">-</button>
          ${item.quantity}
          <button class="increase" data-id="${item.id}">+</button>
          <button class="remove" data-id="${item.id}">Remove</button>
        </span>`;
      els.cartItemsContainer.appendChild(li);
    });
    els.cartTotal.textContent = cart.getTotal().toLocaleString("en-US",{style:"currency",currency:"USD"});
    els.cartCount.textContent = cart.getCount();
    this.renderProducts();
  },

  showToast(msg) {
    const { toast } = this.els;
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1500);
  },

  animateBadge(id) {
    const card = this.els.productList.querySelector(`.product-card[data-id="${id}"]`);
    const badge = card?.querySelector(".badge");
    if(badge){ badge.classList.remove("bounce"); void badge.offsetWidth; badge.classList.add("bounce"); }
  },

  addEventListeners() {
    const { els } = this;

    // Pagination
    els.prevPageBtn.addEventListener("click", ()=>{ if(this.currentPage>1){ this.currentPage--; this.renderProducts(); } });
    els.nextPageBtn.addEventListener("click", ()=>{ const total = Math.ceil(this.products.length / this.productsPerPage); if(this.currentPage<total){ this.currentPage++; this.renderProducts(); } });

    // Product actions
    els.productList.addEventListener("click", e => {
      if(e.target.classList.contains("add-to-cart")){
        const id = +e.target.closest(".product-card").dataset.id;
        const product = this.products.find(p => p.id === id);
        this.cart.add(product);
        this.renderCart();
        this.showToast(`Added "${product.name}" to cart!`);
        this.animateBadge(id);
      }
    });

    // Cart actions
    els.cartItemsContainer.addEventListener("click", e => {
      const id = +e.target.dataset.id;
      if(e.target.classList.contains("increase")) this.cart.increase(id);
      if(e.target.classList.contains("decrease")) this.cart.decrease(id);
      if(e.target.classList.contains("remove")) this.cart.remove(id);
      this.renderCart();
    });

    // Cart toggle
    els.openCartBtn.addEventListener("click", ()=>{ els.cart.classList.add("show"); els.cartOverlay.classList.add("show"); });
    els.closeCartBtn.addEventListener("click", ()=>{ els.cart.classList.remove("show"); els.cartOverlay.classList.remove("show"); });
    els.cartOverlay.addEventListener("click", ()=>{ els.cart.classList.remove("show"); els.cartOverlay.classList.remove("show"); });

    // Clear cart
    els.clearCartBtn.addEventListener("click", ()=>{ this.cart.clear(); this.renderCart(); });

    // Search
    els.searchInput.addEventListener("input", e => {
      const q = e.target.value.toLowerCase();
      this.els.productList.querySelectorAll(".product-card").forEach(card => {
        const name = card.querySelector("h3").textContent.toLowerCase();
        card.style.display = name.includes(q) ? "flex" : "none";
      });
    });

    // Sorting
    els.sortSelect.addEventListener("change", e => {
      const val = e.target.value;
      if(val==="price-asc") this.products.sort((a,b)=>a.price-b.price);
      else if(val==="price-desc") this.products.sort((a,b)=>b.price-a.price);
      else if(val==="name") this.products.sort((a,b)=>a.name.localeCompare(b.name));
      this.renderProducts();
    });
  }
};

// Initialize
CartApp.init();
