/* ============================================================
   Glow Shell - Shop Logic (shop.js)
   ============================================================ */

let products = [];
let categories = [];
let cart = [];
let wishlist = [];
let currentCategory = 'all';
let currentStyle = 'all';

// Broadcast Channel & Storage Sync Setup
const broadcastChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('glowshell_channel') : null;

document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadProducts();
    initBroadcastListener();
});

// تحميل وتحديث الأقسام ديناميكياً
function loadCategories() {
    const saved = localStorage.getItem('glowshell_categories');
    if (saved) {
        try {
            categories = JSON.parse(saved);
        } catch(e) {
            categories = [];
        }
    } else {
        categories = [
            { id: 'full-set', name: 'Full Set', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=300&q=80' },
            { id: 'necklaces', name: 'Necklaces', image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=300&q=80' },
            { id: 'earrings', name: 'Earrings', image: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=300&q=80' },
            { id: 'rings', name: 'Rings', image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=300&q=80' },
            { id: 'bracelets', name: 'Bracelets', image: 'https://images.unsplash.com/photo-1611591475155-4282faa7c2e7?auto=format&fit=crop&w=300&q=80' },
            { id: 'keychains', name: 'Keychains', image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=300&q=80' },
            { id: 'decor', name: 'Decor', image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=300&q=80' }
        ];
    }
    renderCategories();
}

function renderCategories() {
    const container = document.getElementById('categoriesContainer');
    if (!container) return;

    const isActiveAll = currentCategory === 'all';
    
    // عند التحديد (isActive): الصورة نقية 100% وبدون أي بلور حتى بعد ما تشيل الهوفر + Drop Shadow قوي ومضيء
    const activeStyle = "drop-shadow-[0_10px_20px_rgba(25,185,227,0.8)] scale-105 border-none shadow-2xl backdrop-blur-none blur-0 filter-none opacity-100";
    // في الحالة العادية: drop-shadow خفيف مع شفافية بسيطة للدوائر غير المحددة
    const inactiveStyle = "drop-shadow-[0_4px_10px_rgba(60,37,89,0.3)] opacity-80 hover:opacity-100 hover:scale-105 transition-all duration-300";

    let html = `
        <!-- All Category -->
        <div data-category="all" onclick="filterCategory('all', this)" class="category-item cursor-pointer flex flex-col items-center flex-shrink-0 group transition duration-300 ${isActiveAll ? 'active' : ''}">
            <div class="category-circle w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden transition-all duration-300 ${isActiveAll ? activeStyle + ' active' : inactiveStyle}">
                <div class="icon-box w-full h-full rounded-full bg-brand-dark flex items-center justify-center text-brand-aqua text-2xl sm:text-3xl">
                    <i class="fa-solid fa-border-all"></i>
                </div>
            </div>
            <span class="mt-2.5 text-xs sm:text-sm font-bold text-center capitalize ${isActiveAll ? 'text-brand-cyan font-black' : 'text-brand-dark'}">All</span>
        </div>
    `;

    html += categories.map(cat => {
        const catName = cat.name || cat.title || cat.id || 'Category';
        const isActive = currentCategory === cat.id;
        return `
            <div data-category="${cat.id}" onclick="filterCategory('${cat.id}', this)" class="category-item cursor-pointer flex flex-col items-center flex-shrink-0 group transition duration-300 ${isActive ? 'active' : ''}">
                <div class="category-circle w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden transition-all duration-300 ${isActive ? activeStyle + ' active' : inactiveStyle}">
                    <img src="${cat.image || 'https://via.placeholder.com/300'}" alt="${catName}" class="w-full h-full object-cover rounded-full">
                </div>
                <span class="mt-2.5 text-xs sm:text-sm font-bold text-center capitalize ${isActive ? 'text-brand-cyan font-black' : 'text-brand-dark'}">${catName}</span>
            </div>
        `;
    }).join('');

    container.innerHTML = html;
}

function loadProducts() {
    // 1. تحميل المنتجات
    const saved = localStorage.getItem('glowshell_products');
    if (saved) {
        try { products = JSON.parse(saved); } catch(e) { products = []; }
    }

    // 2. تحميل المفضلات من localStorage
    const savedWishlist = localStorage.getItem('glowshell_wishlist');
    if (savedWishlist) {
        try { wishlist = JSON.parse(savedWishlist); } catch(e) { wishlist = []; }
    }

    // 3. تحديث شارة (Badge) المفضلات في الـ Nav
    updateWishlistBadge();

    updateStylesDropdown();
    renderProducts();
}

function updateStylesDropdown() {
    const styleSelect = document.getElementById('themeSelect');
    if (!styleSelect) return;

    const rawStyles = products.map(p => p.style || p.subCategory || p.subcategory).filter(Boolean);
    const uniqueStyles = ['all', ...new Set(rawStyles)];

    styleSelect.innerHTML = uniqueStyles.map(st => {
        if (st === 'all') return `<option value="all">All Styles</option>`;
        return `<option value="${st}" ${currentStyle === st ? 'selected' : ''}>✨ ${st.toUpperCase()}</option>`;
    }).join('');
}

function initBroadcastListener() {
    if (broadcastChannel) {
        broadcastChannel.onmessage = (event) => {
            if (event.data) {
                if (event.data.type === 'PRODUCTS_UPDATED') {
                    products = event.data.products;
                    updateStylesDropdown();
                    renderProducts();
                    showToast("✨ تم تحديث المنتجات بنجاح!");
                }
                if (event.data.type === 'CATEGORIES_UPDATED') {
                    categories = event.data.categories;
                    renderCategories();
                    showToast("✨ تم تحديث الأقسام بنجاح!");
                }
            }
        };
    }
    window.addEventListener('storage', (e) => {
        if (e.key === 'glowshell_products') loadProducts();
        if (e.key === 'glowshell_categories') loadCategories();
    });
}

function renderProducts() {
    const container = document.getElementById('productsContainer');
    if (!container) return;

    let filtered = products.filter(p => {
        const matchCategory = currentCategory === 'all' || p.category === currentCategory;
        const pStyle = p.style || p.subCategory || p.subcategory || 'all';
        const matchStyle = currentStyle === 'all' || pStyle === currentStyle;
        return matchCategory && matchStyle;
    });

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fa-solid fa-gem text-4xl text-brand-medium/50 mb-3 block"></i>
                <p class="text-brand-dark/70 font-bold text-base">No products available in this selection currently.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(p => `
        <div class="bg-white rounded-2xl overflow-hidden border border-brand-light shadow-md hover:shadow-xl transition duration-300 flex flex-col justify-between group">
            <a href="/product_details.html?id=${p.id}" class="relative overflow-hidden aspect-square block cursor-pointer">
                <img src="${p.image}" alt="${p.name}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                ${p.badge ? `<span class="absolute top-3 left-3 bg-brand-primary text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow">${p.badge}</span>` : ''}
                <button onclick="event.preventDefault(); toggleWishlist(${p.id})" class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 hover:bg-white text-brand-dark flex items-center justify-center transition shadow">
                    <i class="${wishlist.includes(p.id) ? 'fa-solid text-red-500' : 'fa-regular'} fa-heart"></i>
                </button>
            </a>

            <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                    <div class="flex items-center justify-between">
                        <span class="text-[10px] text-brand-medium font-bold uppercase tracking-wider">${p.category}</span>
                        ${p.style ? `<span class="text-[9px] bg-brand-light/40 text-brand-primary font-black px-2 py-0.5 rounded-md uppercase">${p.style}</span>` : ''}
                    </div>
                    <a href="product_details.html?id=${p.id}" class="hover:text-brand-primary transition">
                        <h3 class="text-sm font-bold text-brand-dark line-clamp-1 mt-0.5">${p.name}</h3>
                    </a>
                </div>

                <div class="flex items-center justify-between pt-2 border-t border-brand-light/50">
                    <div>
                        <span class="text-base font-black text-brand-primary">${p.price} EGP</span>
                        ${p.oldPrice ? `<span class="text-xs text-gray-400 line-through block">${p.oldPrice} EGP</span>` : ''}
                    </div>
                    <button onclick="addToCart(${p.id})" class="bg-brand-dark hover:bg-brand-primary text-white px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5">
                        <i class="fa-solid fa-bag-shopping text-brand-cyan"></i> Add
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function checkout() {
    if (cart.length === 0) {
        showToast("Your cart is empty!", "warning");
        return;
    }

    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const orderId = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder = {
        id: orderId,
        name: "عميل المتجر (شراء سريعة)",
        phone: "01000000000",
        email: "customer@glowshell.com",
        amount: totalAmount,
        date: new Date().toISOString().split('T')[0],
        status: "قيد الانتظار",
        items: cart
    };

    let existingOrders = [];
    try {
        existingOrders = JSON.parse(localStorage.getItem('glowshell_orders')) || [];
    } catch(e) {
        existingOrders = [];
    }
    existingOrders.unshift(newOrder);
    localStorage.setItem('glowshell_orders', JSON.stringify(existingOrders));

    if (broadcastChannel) {
        broadcastChannel.postMessage({ type: 'ORDERS_UPDATED', orders: existingOrders });
    }

    showToast(`تم إرسال الطلب ${orderId} بنجاح!`);
    cart = [];
    updateCartUI();
    toggleCartDrawer();
}

function filterCategory(cat, element = null) {
    currentCategory = cat;
    renderCategories();
    
    const catText = document.getElementById('activeCategoryText');
    if (catText) catText.innerText = cat.toUpperCase();

    renderProducts();
}

function filterThemeStyle() {
    const styleSelect = document.getElementById('themeSelect');
    if (styleSelect) {
        currentStyle = styleSelect.value;
        renderProducts();
    }
}

function sortProducts() {
    const sortValue = document.getElementById('sortSelect').value;
    if (sortValue === 'low-high') {
        products.sort((a, b) => a.price - b.price);
    } else if (sortValue === 'high-low') {
        products.sort((a, b) => b.price - a.price);
    } else if (sortValue === 'rating') {
        products.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    renderProducts();
}

function searchProducts() {
    const q = document.getElementById('searchInput').value.toLowerCase().trim();
    const container = document.getElementById('productsContainer');
    const productGridSection = document.getElementById('product-grid'); // القسم الخاص بالمنتجات
    
    // التمرير التلقائي لسلسلة المنتجات ليرى المستخدم نتائج البحث فوراً
    if (q.length > 0 && productGridSection) {
        productGridSection.scrollIntoView({ behavior: 'smooth' });
    }

    let matched = products.filter(p => p.name.toLowerCase().includes(q));
    
    if (matched.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center py-8 font-bold text-gray-500">No search results matching "${q}"</div>`;
        return;
    }

    products = matched;
    renderProducts();
}

function searchProductsMobile() {
    const q = document.getElementById('mobileSearchInput').value.toLowerCase().trim();
    document.getElementById('searchInput').value = q;
    searchProducts();
}

function searchProductsMobile() {
    const q = document.getElementById('mobileSearchInput').value.toLowerCase().trim();
    document.getElementById('searchInput').value = q;
    searchProducts();
}

function addToCart(productId) {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.qty++;
    } else {
        cart.push({ ...prod, qty: 1 });
    }

    updateCartUI();
    showToast(`Added "${prod.name}" to your cart!`);
}

function updateCartUI() {
    const cartBadge = document.getElementById('cartBadge');
    const container = document.getElementById('cartItemsContainer');
    const subtotalElem = document.getElementById('cartSubtotal');
    const totalElem = document.getElementById('cartTotal');

    let totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    let totalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    if (cartBadge) cartBadge.innerText = totalQty;
    if (subtotalElem) subtotalElem.innerText = `${totalPrice} EGP`;
    if (totalElem) totalElem.innerText = `${totalPrice} EGP`;

    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `<p class="text-center text-gray-400 font-bold py-10">Your cart is currently empty</p>`;
        return;
    }

    container.innerHTML = cart.map(item => `
        <div class="flex items-center justify-between gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <img src="${item.image}" class="w-12 h-12 rounded-lg object-cover">
            <div class="flex-1">
                <h4 class="text-xs font-bold text-brand-dark line-clamp-1">${item.name}</h4>
                <span class="text-xs font-black text-brand-primary">${item.price} EGP × ${item.qty}</span>
            </div>
            <button onclick="removeFromCart(${item.id})" class="text-red-500 text-xs font-bold hover:text-red-700">
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>
    `).join('');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartUI();
}

function toggleCartDrawer() {
    const drawer = document.getElementById('cartDrawer');
    if (drawer) drawer.classList.toggle('hidden');
}

function toggleWishlist(productId) {
    const idx = wishlist.indexOf(productId);
    if (idx > -1) {
        wishlist.splice(idx, 1);
        showToast("Removed from Wishlist");
    } else {
        wishlist.push(productId);
        showToast("Added to Wishlist ❤️");
    }

    // حفظ القائمة في LocalStorage لكي تقرأها صفحة favorites.html
    localStorage.setItem('glowshell_wishlist', JSON.stringify(wishlist));

    // تحديث الشارة والمنتجات
    updateWishlistBadge();
    renderProducts();
}

function updateWishlistBadge() {
    const badge = document.getElementById('wishlistBadge');
    if (badge) {
        badge.innerText = wishlist.length;
        badge.classList.toggle('hidden', wishlist.length === 0);
    }
}

function toggleLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) modal.classList.toggle('hidden');
}

function switchLoginRole(role) {
    const btnUser = document.getElementById('roleBtnUser');
    const btnAdmin = document.getElementById('roleBtnAdmin');
    const adminKeyContainer = document.getElementById('adminKeyContainer');
    const submitBtnText = document.getElementById('loginSubmitBtnText');
    const loginForm = document.getElementById('loginForm');

    if (role === 'admin') {
        btnAdmin.className = 'flex-1 py-2 text-xs font-bold rounded-xl transition bg-brand-primary text-white shadow';
        btnUser.className = 'flex-1 py-2 text-xs font-bold rounded-xl transition text-brand-dark hover:text-brand-primary';
        adminKeyContainer.classList.remove('opacity-50', 'pointer-events-none');
        adminKeyContainer.classList.add('ring-2', 'ring-brand-cyan');
        submitBtnText.innerText = "Log In as Admin";
        if (loginForm) loginForm.setAttribute('data-role', 'admin');
    } else {
        btnUser.className = 'flex-1 py-2 text-xs font-bold rounded-xl transition bg-brand-primary text-white shadow';
        btnAdmin.className = 'flex-1 py-2 text-xs font-bold rounded-xl transition text-brand-dark hover:text-brand-primary';
        adminKeyContainer.classList.add('opacity-50', 'pointer-events-none');
        adminKeyContainer.classList.remove('ring-2', 'ring-brand-cyan');
        submitBtnText.innerText = "Log In as User";
        if (loginForm) loginForm.setAttribute('data-role', 'user');
    }
}

function handleLoginSubmit(e) {
    e.preventDefault();
    const formRole = document.getElementById('loginForm').getAttribute('data-role');
    const adminKey = document.getElementById('loginAdminKey').value.trim();

    if (formRole === 'admin' || adminKey === "ADMIN2026") {
        showToast("🚀 جاري التوجيه إلى لوحة التحكم...");
        setTimeout(() => {
            window.location.href = "glow-shell-admin.html";
        }, 300);
    } else {
        const username = document.getElementById('loginUsername').value;
        showToast(`Welcome back, ${username}!`);
        toggleLoginModal();
    }
}

function showToast(message, type = "success") {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');

    if (!toast || !toastMsg) return;

    toastMsg.innerText = message;
    if (type === "warning") {
        toastIcon.className = "fa-solid fa-triangle-exclamation text-amber-400 text-lg";
    } else {
        toastIcon.className = "fa-solid fa-circle-check text-brand-cyan text-lg";
    }

    toast.classList.remove('translate-y-20', 'opacity-0');
    setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 3200);
}

