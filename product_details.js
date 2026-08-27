/* =============================================
   Glow Shell - Product Details Page Script
   ============================================= */

// ---- Tailwind Configuration ----
    tailwind.config = {
        theme: {
            extend: {
                colors: {
                    brand: {
                        dark: '#1E102F',
                        primary: '#623D91',
                        medium: '#A78ABF',
                        light: '#DDD1E6',
                        cyan: '#19B9E3',
                        aqua: '#7FEAFF',
                        accent: '#D946EF'
                    }
                },
                fontFamily: {
                    cairo: ['Cairo', 'sans-serif'],
                    lobster: ['Lobster', 'cursive'],
                }
            }
        }
    }

// ---- Application Logic ----
    // Category Mapping Table
    const categoryMap = {
        'necklaces': 'Necklaces & Chains',
        'earrings': 'Earrings',
        'rings': 'Elegant Rings',
        'bracelets': 'Bracelets & Bangles',
        'watches': 'Luxury Watches',
        'sunglasses': 'Sunglasses',
        'full-set': 'Full Set'
    };

    // Default products in English
    const fallbackProducts = [
        {
            id: 1,
            sku: "GS-NK-001",
            name: "Golden Crystal Star Necklace",
            category: "necklaces",
            price: 450,
            oldPrice: 550,
            rating: 4.9,
            badge: "Best Seller",
            style: "glow",
            stock: "in-stock",
            image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80"
            ],
            description: "18k gold-plated luxury necklace carefully embellished with shimmering crystal accents in a luminous star design."
        },
        {
            id: 2,
            sku: "GS-ER-002",
            name: "Royal Pearl Earrings",
            category: "earrings",
            price: 320,
            oldPrice: 400,
            rating: 4.8,
            badge: "New Arrival",
            style: "classic",
            stock: "in-stock",
            image: "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80"
            ],
            description: "Natural pearl earrings with a classic, captivating design that brings a glamorous feminine touch for all occasions."
        },
        {
            id: 3,
            sku: "GS-RG-003",
            name: "Double Solitaire Diamond Ring",
            category: "rings",
            price: 290,
            oldPrice: 350,
            rating: 5.0,
            badge: "20% OFF",
            style: "classic",
            stock: "in-stock",
            image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80"
            ],
            description: "925 sterling silver ring featuring high-purity cubic zirconia in a double solitaire setting."
        },
        {
            id: 4,
            sku: "GS-BR-004",
            name: "Embellished Gold Flower Bracelet",
            category: "bracelets",
            price: 380,
            oldPrice: 480,
            rating: 4.7,
            badge: "Featured",
            style: "flower",
            stock: "in-stock",
            image: "https://images.unsplash.com/photo-1611591475155-4282faa7c2e7?auto=format&fit=crop&w=800&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1611591475155-4282faa7c2e7?auto=format&fit=crop&w=800&q=80"
            ],
            description: "Modern bracelet featuring delicate floral elements encrusted with brilliant zircon stones."
        }
    ];

    let currentProduct = null;
    let selectedQuantity = 1;
    let cart = [];
    let allProducts = [];

    // Setup BroadcastChannel listener for immediate sync with Admin Dashboard changes
    const broadcastChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('glowshell_channel') : null;

    document.addEventListener('DOMContentLoaded', () => {
        loadAllProducts();
        loadProductDetails();
        loadCartState();
        renderRelatedProducts();

        // Listen for cross-tab local storage changes or admin broadcasts
        window.addEventListener('storage', (e) => {
            if (e.key === 'glowshell_products') {
                loadAllProducts();
                loadProductDetails();
                renderRelatedProducts();
            }
        });

        if (broadcastChannel) {
            broadcastChannel.onmessage = (event) => {
                if (event.data && event.data.type === 'PRODUCTS_UPDATED') {
                    loadAllProducts();
                    loadProductDetails();
                    renderRelatedProducts();
                    showToast("⚡ Product details updated live from admin dashboard");
                }
            };
        }
    });

    // 1. Load All Products from LocalStorage (shared key: glowshell_products)
    function loadAllProducts() {
        const savedProducts = localStorage.getItem('glowshell_products');
        if (savedProducts) {
            try {
                const parsed = JSON.parse(savedProducts);
                if (parsed && Array.isArray(parsed) && parsed.length > 0) {
                    allProducts = parsed;
                    return;
                }
            } catch(e) {}
        }
        allProducts = fallbackProducts;
    }

    // 2. Load Current Product Details from URL query ?id= or default first product
    function loadProductDetails() {
        const params = new URLSearchParams(window.location.search);
        const productId = parseInt(params.get('id'));

        currentProduct = allProducts.find(p => p.id === productId) || allProducts[0];
        if (!currentProduct) return;

        // Display Category Name
        const catEnglish = categoryMap[currentProduct.category] || currentProduct.category || 'General';
        document.getElementById('breadcrumbCategory').innerText = catEnglish;
        document.getElementById('breadcrumbTitle').innerText = currentProduct.name;
        document.getElementById('productCategory').innerText = catEnglish;
        document.getElementById('productTitle').innerText = currentProduct.name;
        document.getElementById('productPrice').innerText = `${currentProduct.price} EGP`;
        document.getElementById('mainProductImage').src = currentProduct.image;
        document.getElementById('productSKU').innerText = currentProduct.sku || `GS-SKU-${currentProduct.id}`;

        // Rating rendering
        const ratingVal = currentProduct.rating || 4.9;
        document.getElementById('ratingVal').innerText = ratingVal;
        renderRatingStars(ratingVal);

        // Description
        if (currentProduct.description) {
            document.getElementById('productDescription').innerText = currentProduct.description;
        }

        // Stock Badge & Button handling
        const stockBadge = document.getElementById('stockBadge');
        const addToCartBtn = document.getElementById('addToCartBtn');
        const buyNowBtn = document.getElementById('buyNowBtn');

        if (currentProduct.stock === 'out-of-stock') {
            stockBadge.className = "absolute top-4 right-4 bg-rose-600 text-white font-extrabold text-xs px-3 py-1 rounded-full shadow-md flex items-center gap-1.5";
            stockBadge.innerHTML = `<i class="fa-solid fa-circle text-[8px] text-white"></i><span>Out of Stock</span>`;
            
            if (addToCartBtn) {
                addToCartBtn.disabled = true;
                addToCartBtn.classList.add('opacity-50', 'cursor-not-allowed');
                addToCartBtn.innerHTML = `<i class="fa-solid fa-ban"></i> Out of Stock`;
            }
            if (buyNowBtn) {
                buyNowBtn.disabled = true;
                buyNowBtn.classList.add('opacity-50', 'cursor-not-allowed');
            }
        } else if (currentProduct.stock === 'low-stock') {
            stockBadge.className = "absolute top-4 right-4 bg-amber-500 text-slate-950 font-extrabold text-xs px-3 py-1 rounded-full shadow-md flex items-center gap-1.5";
            stockBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-[10px]"></i><span>Limited Stock</span>`;
            enableActionButtons();
        } else {
            stockBadge.className = "absolute top-4 right-4 bg-slate-900/80 backdrop-blur-sm text-white font-extrabold text-xs px-3 py-1 rounded-full shadow-md flex items-center gap-1.5";
            stockBadge.innerHTML = `<i class="fa-solid fa-circle text-[8px] text-emerald-400"></i><span>In Stock</span>`;
            enableActionButtons();
        }

        // Handle Discounts & Pricing & Admin Badge
        const oldPriceElem = document.getElementById('productOldPrice');
        const savingsElem = document.getElementById('productSavings');
        const productBadge = document.getElementById('productBadge');

        if (currentProduct.badge) {
            productBadge.innerText = currentProduct.badge;
            productBadge.classList.remove('hidden');
        } else if (currentProduct.oldPrice && currentProduct.oldPrice > currentProduct.price) {
            const diff = currentProduct.oldPrice - currentProduct.price;
            const percentage = Math.round((diff / currentProduct.oldPrice) * 100);
            productBadge.innerText = `${percentage}% OFF`;
            productBadge.classList.remove('hidden');
        } else {
            productBadge.classList.add('hidden');
        }

        if (currentProduct.oldPrice && currentProduct.oldPrice > currentProduct.price) {
            const diff = currentProduct.oldPrice - currentProduct.price;
            oldPriceElem.innerText = `${currentProduct.oldPrice} EGP`;
            oldPriceElem.classList.remove('hidden');
            savingsElem.innerText = `Save ${diff} EGP`;
            savingsElem.classList.remove('hidden');
        } else {
            oldPriceElem.classList.add('hidden');
            savingsElem.classList.add('hidden');
        }

        // Render Full Image Gallery Thumbnails
        const thumbContainer = document.getElementById('thumbnailContainer');
        let galleryImages = [currentProduct.image];

        if (currentProduct.gallery && Array.isArray(currentProduct.gallery) && currentProduct.gallery.length > 0) {
            galleryImages = currentProduct.gallery;
        }

        thumbContainer.innerHTML = galleryImages.map((imgUrl, idx) => `
            <button onclick="switchImage('${imgUrl}', this)" class="thumb-btn w-20 h-20 rounded-xl overflow-hidden border-2 border-slate-200 transition-all flex-shrink-0 ${idx === 0 ? 'active' : ''}">
                <img src="${imgUrl}" class="w-full h-full object-cover">
            </button>
        `).join('');

        // Display Multiple Styles / Sub-Categories if available
        const styleWrapper = document.getElementById('productStyleWrapper');
        const stylesContainer = document.getElementById('productStylesContainer');
        
        if (styleWrapper && stylesContainer) {
            // جلب قائمة الستايلات سوا كانت مصفوفة أو نص مفرد
            const stylesList = Array.isArray(currentProduct.styles) && currentProduct.styles.length > 0
                ? currentProduct.styles
                : (currentProduct.style ? [currentProduct.style] : []);

            if (stylesList.length > 0) {
                stylesContainer.innerHTML = stylesList.map(st => `
                    <span class="text-xs font-extrabold text-brand-primary bg-brand-light/40 px-3 py-1 rounded-lg border border-brand-medium/30 uppercase shadow-sm">
                        ${st}
                    </span>
                `).join('');
                styleWrapper.classList.remove('hidden');
                styleWrapper.classList.add('flex');
            } else {
                styleWrapper.classList.add('hidden');
                styleWrapper.classList.remove('flex');
            }
        }

        // Check initial wishlist state for current product
        let wishlist = [];
        try {
            wishlist = JSON.parse(localStorage.getItem('glowshell_wishlist')) || [];
        } catch (e) {
            wishlist = [];
        }
        
        const btn = document.getElementById('detailWishlistBtn');
        const icon = btn ? btn.querySelector('i') : null;

        if (wishlist.includes(currentProduct.id)) {
            if (icon) icon.className = 'fa-solid fa-heart text-rose-500';
            if (btn) btn.classList.add('text-rose-500');
        } else {
            if (icon) icon.className = 'fa-regular fa-heart';
            if (btn) btn.classList.remove('text-rose-500');
        }

        // Update navbar badge if available
        const badge = document.getElementById('wishlistBadge');
        if (badge) badge.innerText = wishlist.length;
    }

    function enableActionButtons() {
        const addToCartBtn = document.getElementById('addToCartBtn');
        const buyNowBtn = document.getElementById('buyNowBtn');
        if (addToCartBtn) {
            addToCartBtn.disabled = false;
            addToCartBtn.classList.remove('opacity-50', 'cursor-not-allowed');
            addToCartBtn.innerHTML = `<i class="fa-solid fa-bag-shopping text-brand-cyan text-lg"></i> Add to Cart`;
        }
        if (buyNowBtn) {
            buyNowBtn.disabled = false;
            buyNowBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        }
    }

    function renderRatingStars(rating) {
        const starsContainer = document.getElementById('ratingStars');
        if (!starsContainer) return;
        let starsHTML = '';
        for (let i = 1; i <= 5; i++) {
            if (rating >= i) {
                starsHTML += '<i class="fa-solid fa-star text-amber-400"></i>';
            } else if (rating >= i - 0.5) {
                starsHTML += '<i class="fa-solid fa-star-half-stroke text-amber-400"></i>';
            } else {
                starsHTML += '<i class="fa-regular fa-star text-amber-300"></i>';
            }
        }
        starsContainer.innerHTML = starsHTML;
    }

    // Gallery switch main image
    function switchImage(src, btnElem) {
        document.getElementById('mainProductImage').src = src;
        document.querySelectorAll('.thumb-btn').forEach(b => b.classList.remove('active'));
        if (btnElem) btnElem.classList.add('active');
    }

    // Quantity counter
    function updateQuantity(change) {
        selectedQuantity += change;
        if (selectedQuantity < 1) selectedQuantity = 1;
        document.getElementById('quantityVal').innerText = selectedQuantity;
    }

    // Shopping Cart Logic
    function loadCartState() {
        const savedCart = localStorage.getItem('glowshell_cart');
        if (savedCart) {
            try { cart = JSON.parse(savedCart); } catch(e) { cart = []; }
        }
        updateCartUI();
    }

    function saveCartState() {
        localStorage.setItem('glowshell_cart', JSON.stringify(cart));
        updateCartUI();
    }

    function addCurrentToCart() {
        if (!currentProduct || currentProduct.stock === 'out-of-stock') {
            showToast("Sorry, this item is currently out of stock", "warning");
            return;
        }

        const existing = cart.find(item => item.id === currentProduct.id);
        if (existing) {
            existing.qty += selectedQuantity;
        } else {
            cart.push({
                id: currentProduct.id,
                name: currentProduct.name,
                price: currentProduct.price,
                image: currentProduct.image,
                qty: selectedQuantity
            });
        }

        saveCartState();
        showToast(`Added ${selectedQuantity} × "${currentProduct.name}" to cart`);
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
            container.innerHTML = `<div class="text-center text-slate-400 font-bold py-12">Your shopping bag is currently empty</div>`;
            return;
        }

        container.innerHTML = cart.map(item => `
            <div class="flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <img src="${item.image}" class="w-12 h-12 rounded-lg object-cover">
                <div class="flex-1">
                    <h4 class="text-xs font-bold text-brand-dark line-clamp-1">${item.name}</h4>
                    <span class="text-xs font-black text-brand-primary">${item.price} EGP × ${item.qty}</span>
                </div>
                <button onclick="removeFromCart(${item.id})" class="text-rose-500 hover:text-rose-700 text-xs font-bold p-1">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `).join('');
    }

    function removeFromCart(productId) {
        cart = cart.filter(item => item.id !== productId);
        saveCartState();
    }

    function toggleCartDrawer() {
        const drawer = document.getElementById('cartDrawer');
        if (drawer) drawer.classList.toggle('hidden');
    }

    function buyNowDirect() {
        if (!currentProduct || currentProduct.stock === 'out-of-stock') {
            showToast("Sorry, this item is currently unavailable for purchase", "warning");
            return;
        }
        addCurrentToCart();
        toggleCartDrawer();
    }

    function checkout() {
        if (cart.length === 0) {
            showToast("Your shopping bag is empty!", "warning");
            return;
        }

        const storeSettings = JSON.parse(localStorage.getItem('glowshell_store_settings') || '{}');
        const targetPhone = storeSettings.whatsapp || "201001486057";

        let msg = `*New Order from Glow Shell Store*\n\n`;
        cart.forEach((item, index) => {
            msg += `${index + 1}. ${item.name} (${item.qty} pcs) - ${item.price * item.qty} EGP\n`;
        });
        const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        msg += `\n*Total Amount:* ${total} EGP`;

        const waUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`;
        
        showToast("Redirecting to complete your order via WhatsApp...");
        setTimeout(() => {
            window.open(waUrl, '_blank');
            cart = [];
            saveCartState();
            toggleCartDrawer();
        }, 800);
    }

    // Wishlist toggling
    // Wishlist toggling linked with LocalStorage
function toggleCurrentWishlist() {
    if (!currentProduct) return;
    
    // 1. جلب قائمة المفضلة الحالية من LocalStorage
    let wishlist = [];
    try {
        wishlist = JSON.parse(localStorage.getItem('glowshell_wishlist')) || [];
    } catch (e) {
        wishlist = [];
    }

    const btn = document.getElementById('detailWishlistBtn');
    const icon = btn ? btn.querySelector('i') : null;
    const prodId = currentProduct.id;

    // 2. التحقق مما إذا كان المنتج موجوداً بالفعل في المفضلة
    const index = wishlist.indexOf(prodId);

    if (index > -1) {
        // إزالة المنتج من المفضلة
        wishlist.splice(index, 1);
        if (icon) {
            icon.className = 'fa-regular fa-heart';
        }
        if (btn) btn.classList.remove('text-rose-500');
        showToast("Removed from wishlist");
    } else {
        // إضافة المنتج للمفضلة
        wishlist.push(prodId);
        if (icon) {
            icon.className = 'fa-solid fa-heart text-rose-500';
        }
        if (btn) btn.classList.add('text-rose-500');
        showToast("Added to wishlist ❤️");
    }

    // 3. حفظ القائمة المحدثة في LocalStorage
    localStorage.setItem('glowshell_wishlist', JSON.stringify(wishlist));
    
    // تحديث عداد المفضلة في النافبار إن وجد
    const badge = document.getElementById('wishlistBadge');
    if (badge) badge.innerText = wishlist.length;
}

    function toggleWishlistModal() {
        showToast("Wishlist feature active ❤️");
    }

    // Render Dynamic Related Products from All Products
    function renderRelatedProducts() {
    const container = document.getElementById('relatedProductsContainer');
    if (!container) return;

    // ترشيح المنتجات بحيث لا يعرض المنتج الحالي
    const related = allProducts.filter(p => !currentProduct || String(p.id) !== String(currentProduct.id)).slice(0, 4);

    if (related.length === 0) {
        container.innerHTML = `<p class="col-span-full text-center text-slate-400 font-bold py-6">No additional recommendations found</p>`;
        return;
    }

    container.innerHTML = related.map(p => {
        const catEnglish = categoryMap[p.category] || p.category;
        return `
            <div class="bg-white rounded-2xl overflow-hidden border border-brand-light shadow-md hover:shadow-xl transition duration-300 flex flex-col justify-between group">
                <div class="relative overflow-hidden aspect-square cursor-pointer bg-slate-50" onclick="navigateToProduct(${p.id})">
                    <img src="${p.image}" alt="${p.name}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                    ${p.badge ? `<span class="absolute top-3 left-3 bg-brand-primary text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow">${p.badge}</span>` : ''}
                </div>

                <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                        <span class="text-[10px] text-brand-medium font-bold uppercase tracking-wider">${catEnglish}</span>
                        <h3 onclick="navigateToProduct(${p.id})" class="text-xs font-bold text-brand-dark line-clamp-1 mt-0.5 cursor-pointer hover:text-brand-primary transition">${p.name}</h3>
                    </div>

                    <div class="flex items-center justify-between pt-2 border-t border-brand-light/50">
                        <div>
                            <span class="text-sm font-black text-brand-primary">${p.price} EGP</span>
                            ${p.oldPrice ? `<span class="text-[10px] text-slate-400 line-through block">${p.oldPrice} EGP</span>` : ''}
                        </div>
                        <button onclick="navigateToProduct(${p.id})" class="bg-brand-dark hover:bg-brand-primary text-white px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5">
                            Details <i class="fa-solid fa-arrow-right text-brand-cyan text-[10px]"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// دالة التنقل بين المنتجات وإعادة تحميل التفاصيل فوراً
function navigateToProduct(id) {
    window.history.pushState({}, '', `product-details.html?id=${id}`);
    loadProductDetails();
    renderRelatedProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

    // Toast Feedback System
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



// دالة إرسال الطلب للـ Admin Dashboard وعمل التنبيه اللحظي
function sendOrderToAdmin(cartItems, totalAmount, customerInfo = {}) {
    // 1. جلب الطلبات الحالية من LocalStorage
    const existingOrders = JSON.parse(localStorage.getItem('glowshell_orders') || '[]');

    // 2. إنشاء هيكل الطلب الجديد
    const newOrder = {
        orderId: 'ORD-' + Date.now(),
        date: new Date().toLocaleString('ar-EG'),
        items: cartItems,
        total: totalAmount,
        status: 'pending', // pending, completed, cancelled
        customer: customerInfo // اسم العميل/الهاتف لو متوفر
    };

    // 3. إضافة الطلب الجديد في الأول
    existingOrders.unshift(newOrder);

    // 4. حفظ الطلبات المحدثة
    localStorage.getItem('glowshell_orders');
    localStorage.setItem('glowshell_orders', JSON.stringify(existingOrders));

    // 5. إرسال إشعار لحظي عبر BroadcastChannel للـ Admin Dashboard المفتوحة في تبويب آخر
    if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('glowshell_channel');
        channel.postMessage({
            type: 'NEW_ORDER_CREATED',
            order: newOrder
        });
    }

    return newOrder;
}

// تعديل دالة الـ checkout لإرسال الطلب للـ Admin ثم فتح الواتساب
function checkout() {
    if (cart.length === 0) {
        showToast("حقيبة التسوق فارغة!", "warning");
        return;
    }

    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    // تسجيل الطلب في الـ Admin Dashboard تلقائياً
    const createdOrder = sendOrderToAdmin(cart, total, {
        source: 'Product Details Page Web Checkout'
    });

    const storeSettings = JSON.parse(localStorage.getItem('glowshell_store_settings') || '{}');
    const targetPhone = storeSettings.whatsapp || "201001486057";

    let msg = `*طلب جديد رقم: ${createdOrder.orderId}*\n\n`;
    cart.forEach((item, index) => {
        msg += `${index + 1}. ${item.name} (${item.qty} قطعة) - ${item.price * item.qty} EGP\n`;
    });
    msg += `\n*الإجمالي:* ${total} EGP`;

    const waUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`;

    showToast("تم إرسال الطلب للوحة التحكم! جاري التحويل للواتساب...");
    setTimeout(() => {
        window.open(waUrl, '_blank');
        cart = [];
        saveCartState();
        toggleCartDrawer();
    }, 1000);
}