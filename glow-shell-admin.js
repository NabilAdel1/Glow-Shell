/* ============================================================
   Glow Shell - Admin Dashboard Logic (glow-shell-admin.js)
   ============================================================ */

const PRODUCTS_KEY       = 'glowshell_products';
const ORDERS_KEY          = 'glowshell_orders';
const CATEGORIES_KEY      = 'glowshell_categories';
const SUBCATEGORIES_KEY   = 'glowshell_subcategories';
const STAFF_KEY            = 'glowshell_staff';
const SETTINGS_KEY         = 'glowshell_store_settings';

let products       = [];
let orders         = [];
let categories     = [];
let subCategories  = [];
let staff          = [];
let settings       = {};
let currentTab     = 'dashboard';
let editingProductId = null;
let editingCategoryId = null; // للتعديل على صورة التصنيف
let salesBarChart  = null;
let salesLineChart = null;
let uploadedProductImages = [];
let uploadedCategoryImage = '';

const broadcastChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('glowshell_channel') : null;

const STATUS_OPTIONS = ["قيد الانتظار", "جاري التحضير", "تم الشحن", "مكتمل"];

// التصنيفات الرئيسية المطابقة تماماً للصورة المرفقة مع صور افتراضية
const initialCategories = [
    { id: 'full-set', label: 'Full Set', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=300&q=80' },
    { id: 'necklaces', label: 'Necklaces', image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=300&q=80' },
    { id: 'earrings', label: 'Earrings', image: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=300&q=80' },
    { id: 'rings', label: 'Rings', image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=300&q=80' },
    { id: 'bracelets', label: 'Bracelets', image: 'https://images.unsplash.com/photo-1611591475155-4282faa7c2e7?auto=format&fit=crop&w=300&q=80' },
    { id: 'keychains', label: 'Keychains', image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=300&q=80' },
    { id: 'decor', label: 'Decor', image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=300&q=80' }
];

function saveCategoriesToStorage(categoriesList) {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categoriesList));
    if (typeof broadcastChannel !== 'undefined' && broadcastChannel) {
        broadcastChannel.postMessage({
            type: 'CATEGORIES_UPDATED',
            categories: categoriesList
        });
    }
}

const DEFAULT_SUBCATEGORIES = [
    { id: 'glow', label: 'Glow Collection ✨' },
    { id: 'classic', label: 'Classic Royalty 👑' },
    { id: 'modern', label: 'Modern Chic ⚡' },
    { id: 'minimal', label: 'Minimalist 🌿' }
];

const DEFAULT_PRODUCTS = [
    { id: 1, sku: "GS-NK-001", name: "Golden Crystal Star Necklace", category: "necklaces", style: "glow", price: 450, oldPrice: 550, rating: 4.9, badge: "Best Seller", stock: "in-stock", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80", gallery: ["https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80"], description: "18k gold-plated luxury necklace embellished with shimmering crystal accents in a luminous star design." },
    { id: 2, sku: "GS-ER-002", name: "Royal Pearl Earrings", category: "earrings", style: "classic", price: 320, oldPrice: 400, rating: 4.8, badge: "New Arrival", stock: "in-stock", image: "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80", gallery: ["https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80"], description: "Natural pearl earrings with a classic, captivating design for all occasions." }
];

const DEFAULT_STAFF = [ { name: "Admin", role: "Admin" } ];

document.addEventListener('DOMContentLoaded', () => {
    loadAll();
    seedIfEmpty();
    populateCategorySelects();
    switchTab('dashboard');
    initSync();
    initDragAndDrop();
});

/* ---------------- Load / Save ---------------- */

function loadAll() {
    products      = safeParse(localStorage.getItem(PRODUCTS_KEY), []);
    orders        = safeParse(localStorage.getItem(ORDERS_KEY), []);
    categories    = safeParse(localStorage.getItem(CATEGORIES_KEY), initialCategories);
    subCategories = safeParse(localStorage.getItem(SUBCATEGORIES_KEY), []);
    staff         = safeParse(localStorage.getItem(STAFF_KEY), []);
    settings      = safeParse(localStorage.getItem(SETTINGS_KEY), {});
}

function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
}

function seedIfEmpty() {
    if (!localStorage.getItem(CATEGORIES_KEY))     { categories = initialCategories.slice(); saveCategories(); }
    if (!localStorage.getItem(SUBCATEGORIES_KEY))  { subCategories = DEFAULT_SUBCATEGORIES.slice(); saveSubCategories(); }
    if (!localStorage.getItem(PRODUCTS_KEY))      { products = DEFAULT_PRODUCTS.map(p => ({...p})); saveProducts(false); }
    if (!localStorage.getItem(STAFF_KEY))         { staff = DEFAULT_STAFF.slice(); saveStaff(); }
    if (!localStorage.getItem(SETTINGS_KEY))      {
        settings = { heroTitle: "Shine with Luxury & Elegance", heroSubtitle: "Discover finest jewelry and accessories crafted for every occasion.", announcement: "Free shipping on orders over 500 EGP ✨", whatsapp: "201001486057" };
        saveSettings();
    }
}

function saveProducts(broadcast = true) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    if (broadcast && broadcastChannel) broadcastChannel.postMessage({ type: 'PRODUCTS_UPDATED', products });
}
function saveOrders(broadcast = true) {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    if (broadcast && broadcastChannel) broadcastChannel.postMessage({ type: 'ORDERS_UPDATED', orders });
}
function saveCategories() { saveCategoriesToStorage(categories); }
function saveSubCategories() { localStorage.setItem(SUBCATEGORIES_KEY, JSON.stringify(subCategories)); }
function saveStaff() { localStorage.setItem(STAFF_KEY, JSON.stringify(staff)); }
function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    if (broadcastChannel) broadcastChannel.postMessage({ type: 'SETTINGS_UPDATED', settings });
}

/* ---------------- Live Sync ---------------- */

function initSync() {
    if (broadcastChannel) {
        broadcastChannel.onmessage = (event) => {
            if (!event.data) return;
            if (event.data.type === 'ORDERS_UPDATED') {
                orders = event.data.orders || orders;
                afterOrdersChanged();
                showToast("📦 طلب جديد وصل من المتجر!");
            }
        };
    }
}

function afterOrdersChanged() {
    renderDashboard();
    if (currentTab === 'orders') renderOrders();
    if (currentTab === 'customers') renderCustomers();
}

/* ---------------- Tabs ---------------- */

function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.tab-panel').forEach(el => el.classList.add('hidden'));
    const panel = document.getElementById('tab-' + tab);
    if (panel) panel.classList.remove('hidden');

    document.querySelectorAll('.sidebar-link').forEach(el => el.classList.remove('active'));
    const link = document.getElementById('nav-' + tab);
    if (link) link.classList.add('active');

    const titles = {
        dashboard: 'الرئيسية', products: 'المنتجات', categories: 'التصنيفات',
        orders: 'الطلبات', customers: 'العملاء', storefront: 'الواجهة', settings: 'الإعدادات'
    };
    const headerTitle = document.getElementById('pageTitle');
    if (headerTitle) headerTitle.innerText = titles[tab] || '';

    closeMobileSidebar();

    if (tab === 'dashboard') renderDashboard();
    if (tab === 'products') renderProductsTable();
    if (tab === 'categories') renderCategories();
    if (tab === 'orders') renderOrders();
    if (tab === 'customers') renderCustomers();
    if (tab === 'storefront') renderStorefront();
    if (tab === 'settings') renderSettings();
}

function toggleMobileSidebar() { document.getElementById('adminSidebar').classList.toggle('hidden'); }
function closeMobileSidebar() { if (window.innerWidth < 768) document.getElementById('adminSidebar').classList.add('hidden'); }

/* ---------------- Dashboard ---------------- */

function renderDashboard() {
    const now = new Date();
    const thisMonth = now.getMonth(), thisYear = now.getFullYear();
    const prevDate = new Date(thisYear, thisMonth - 1, 1);

    let monthlySales = 0, prevMonthSales = 0;
    orders.forEach(o => {
        const d = new Date(o.date);
        if (isNaN(d)) return;
        if (d.getMonth() === thisMonth && d.getFullYear() === thisYear) monthlySales += Number(o.amount) || 0;
        if (d.getMonth() === prevDate.getMonth() && d.getFullYear() === prevDate.getFullYear()) prevMonthSales += Number(o.amount) || 0;
    });

    let changePct = prevMonthSales > 0 ? ((monthlySales - prevMonthSales) / prevMonthSales) * 100 : (monthlySales > 0 ? 100 : 0);
    const changeEl = document.getElementById('kpiSalesChange');
    if (changeEl) {
        changeEl.innerText = `${changePct >= 0 ? '+' : ''}${changePct.toFixed(1)}%`;
        changeEl.className = `text-xs font-bold ${changePct >= 0 ? 'text-emerald-600' : 'text-red-500'}`;
    }

    setText('kpiMonthlySales', monthlySales.toLocaleString() + ' EGP');
    setText('kpiTotalOrders', orders.length);
    setText('kpiTotalProducts', products.length);

    const lowStockCount = products.filter(p => p.stock === 'low-stock' || p.stock === 'out-of-stock').length;
    setText('kpiLowStock', lowStockCount);

    renderCategoryBarChart();
    renderMonthlyLineChart();
    renderTopProductsTable();
}

function setText(id, val) { const el = document.getElementById(id); if (el) el.innerText = val; }

function renderCategoryBarChart() {
    const ctx = document.getElementById('categoryBarChart');
    if (!ctx) return;
    const labels = categories.map(c => c.label);
    const revenue = categories.map(c => {
        let sum = 0;
        orders.forEach(o => (o.items || []).forEach(it => { if (it.category === c.id) sum += (it.price || 0) * (it.qty || 0); }));
        return sum;
    });
    const orderCounts = categories.map(c => {
        let count = 0;
        orders.forEach(o => (o.items || []).forEach(it => { if (it.category === c.id) count += (it.qty || 0); }));
        return count;
    });

    if (salesBarChart) salesBarChart.destroy();
    salesBarChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                { label: 'المبيعات (EGP)', data: revenue, backgroundColor: '#623D91', borderRadius: 6 },
                { label: 'عدد القطع المطلوبة', data: orderCounts, backgroundColor: '#19B9E3', borderRadius: 6 }
            ]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { family: 'Cairo' } } } }, scales: { y: { beginAtZero: true } } }
    });
}

function renderMonthlyLineChart() {
    const ctx = document.getElementById('monthlyLineChart');
    if (!ctx) return;
    const monthNames = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    const monthly = new Array(12).fill(0);
    orders.forEach(o => { const d = new Date(o.date); if (!isNaN(d)) monthly[d.getMonth()] += Number(o.amount) || 0; });

    if (salesLineChart) salesLineChart.destroy();
    salesLineChart = new Chart(ctx, {
        type: 'line',
        data: { labels: monthNames, datasets: [{ label: 'اتجاه المبيعات (EGP)', data: monthly, borderColor: '#19B9E3', backgroundColor: 'rgba(25,185,227,0.15)', tension: 0.35, fill: true, pointBackgroundColor: '#623D91' }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { family: 'Cairo' } } } }, scales: { y: { beginAtZero: true } } }
    });
}

function renderTopProductsTable() {
    const body = document.getElementById('topProductsBody');
    if (!body) return;
    const salesByProduct = {};
    orders.forEach(o => (o.items || []).forEach(it => { salesByProduct[it.id] = (salesByProduct[it.id] || 0) + (it.qty || 0); }));
    const top = Object.entries(salesByProduct)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([id, qty]) => ({ product: products.find(p => String(p.id) === String(id)), qty }))
        .filter(x => x.product);

    if (top.length === 0) {
        body.innerHTML = `<tr><td colspan="4" class="text-center py-8 text-brand-medium font-semibold text-sm">لا توجد بيانات مبيعات كافية بعد</td></tr>`;
        return;
    }
    body.innerHTML = top.map(({ product, qty }) => `
        <tr class="border-b border-brand-light/60 hover:bg-brand-light/10">
            <td class="py-2.5 px-3 flex items-center gap-2"><img src="${product.image}" class="w-9 h-9 rounded-lg object-cover"><span class="font-bold text-xs">${product.name}</span></td>
            <td class="py-2.5 px-3 text-xs text-brand-medium font-semibold">${categoryLabel(product.category)}</td>
            <td class="py-2.5 px-3 text-xs font-black text-brand-primary">${qty} قطعة</td>
            <td class="py-2.5 px-3 text-xs font-bold">${(product.price * qty).toLocaleString()} EGP</td>
        </tr>
    `).join('');
}

/* ---------------- Products ---------------- */

function categoryLabel(id) {
    const c = categories.find(c => c.id === id);
    return c ? c.label : (id || '—');
}

function styleLabel(product) {
    const stylesList = Array.isArray(product.styles) && product.styles.length > 0 
        ? product.styles 
        : (product.style ? [product.style] : []);

    if (stylesList.length === 0) return 'غير محدد';

    return stylesList.map(sKey => {
        const sc = subCategories.find(s => s.id === sKey);
        return sc ? sc.label : sKey;
    }).join(' ، ');
}

function stockClass(stock) {
    if (stock === 'out-of-stock') return 'stock-out';
    if (stock === 'low-stock') return 'stock-low';
    return 'stock-in';
}
function stockLabelAr(stock) {
    if (stock === 'out-of-stock') return 'نفد المخزون';
    if (stock === 'low-stock') return 'مخزون محدود';
    return 'متوفر';
}

function getFilteredProducts() {
    const q = (document.getElementById('productSearchInput')?.value || '').toLowerCase().trim();
    const cat = document.getElementById('productCategoryFilter')?.value || 'all';
    const stock = document.getElementById('productStockFilter')?.value || 'all';
    return products.filter(p => {
        const matchQ = !q || p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q);
        const matchCat = cat === 'all' || p.category === cat;
        const matchStock = stock === 'all' || p.stock === stock;
        return matchQ && matchCat && matchStock;
    });
}

function renderProductsTable() {
    const body = document.getElementById('productsTableBody');
    if (!body) return;
    const list = getFilteredProducts();
    setText('productsCountLabel', `${list.length} منتج`);

    if (list.length === 0) {
        body.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-brand-medium font-semibold text-sm">لا توجد منتجات مطابقة</td></tr>`;
        return;
    }

    body.innerHTML = list.map(p => `
        <tr class="border-b border-brand-light/60 hover:bg-brand-light/10 cursor-pointer" onclick="openProductModal(${p.id})">
            <td class="py-2.5 px-3"><img src="${p.image}" class="w-11 h-11 rounded-lg object-cover"></td>
            <td class="py-2.5 px-3">
                <div class="font-bold text-xs text-brand-dark">${p.name}</div>
                <div class="text-[10px] text-brand-medium font-semibold">${p.sku || '—'}</div>
            </td>
            <td class="py-2.5 px-3">
                <div class="text-xs font-semibold text-brand-primary">${categoryLabel(p.category)}</div>
                <div class="text-[10px] text-purple-600 font-bold mt-0.5">${styleLabel(p.style || p.subCategory)}</div>
            </td>
            <td class="py-2.5 px-3">
                <div class="text-xs font-black text-brand-dark">${p.price} EGP</div>
                ${p.oldPrice ? `<div class="text-[10px] text-gray-400 line-through">${p.oldPrice} EGP</div>` : ''}
            </td>
            <td class="py-2.5 px-3">
                <span class="status-pill ${stockClass(p.stock)}">${stockLabelAr(p.stock)}</span>
            </td>
            <td class="py-2.5 px-3 text-left" onclick="event.stopPropagation()">
                <button onclick="openProductModal(${p.id})" class="text-brand-primary hover:text-brand-dark text-xs font-bold mr-3"><i class="fa-solid fa-pen"></i></button>
                <button onclick="deleteProduct(${p.id})" class="text-red-500 hover:text-red-700 text-xs font-bold"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

/* ---------------- Modal & Upload ---------------- */

function openProductModal(id = null) {
    editingProductId = id;
    const modal = document.getElementById('productModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('productForm');

    populateCategorySelects();
    form.reset();
    uploadedProductImages = [];

    if (id) {
        const p = products.find(prod => prod.id === id);
        if (!p) return;

        if (modalTitle) modalTitle.innerHTML = `<i class="fa-solid fa-pen text-brand-primary"></i> تعديل المنتج`;
        document.getElementById('editProductId').value = p.id;
        document.getElementById('prodName').value = p.name || '';
        document.getElementById('prodPrice').value = p.price || 0;
        document.getElementById('prodCategory').value = p.category || '';
        // تحديد الستايلات السابقة (سواء كانت ستايل واحد أو مجموعة ستايلات في مصفوفة)
        const currentStyles = Array.isArray(p.styles) ? p.styles : (p.style ? [p.style] : []);
        document.querySelectorAll('input[name="prodStyles"]').forEach(cb => {
            cb.checked = currentStyles.includes(cb.value);
        });
        document.getElementById('prodStock').value = p.stock || 'in-stock';
        document.getElementById('prodDesc').value = p.description || '';

        if (p.gallery && p.gallery.length > 0) {
            uploadedProductImages = [...p.gallery];
        } else if (p.image) {
            uploadedProductImages = [p.image];
        }
    } else {
        if (modalTitle) modalTitle.innerHTML = `<i class="fa-solid fa-box-open text-brand-primary"></i> إضافة منتج جديد`;
        document.getElementById('editProductId').value = '';
    }

    renderImagePreviews();
    modal.classList.remove('hidden');
}

function closeProductModal() {
    document.getElementById('productModal').classList.add('hidden');
    editingProductId = null;
    uploadedProductImages = [];
}

function initDragAndDrop() {
    const dropZone = document.getElementById('dropZone');
    if (!dropZone) return;

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => { e.preventDefault(); e.stopPropagation(); }, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('border-brand-primary', 'bg-brand-light/50'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('border-brand-primary', 'bg-brand-light/50'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        const files = Array.from(e.dataTransfer.files);
        processFiles(files);
    });
}

function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    processFiles(files);
}

function processFiles(files) {
    files.forEach(file => {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                uploadedProductImages.push(e.target.result);
                renderImagePreviews();
            };
            reader.readAsDataURL(file);
        }
    });
}

function renderImagePreviews() {
    const container = document.getElementById('imagePreviewContainer');
    if (!container) return;

    const addButtonHTML = `
        <button type="button" onclick="document.getElementById('imageFileInput').click()" 
                class="w-20 h-20 rounded-2xl border-2 border-dashed border-brand-primary/40 text-brand-primary flex flex-col items-center justify-center gap-1 hover:bg-brand-primary hover:text-white transition">
            <i class="fa-solid fa-plus text-xl"></i>
            <span class="text-[10px] font-bold">إضافة</span>
        </button>
    `;

    const imagesHTML = uploadedProductImages.map((imgSrc, index) => `
        <div class="relative w-20 h-20 rounded-2xl overflow-hidden border border-gray-200 group shadow-sm">
            <img src="${imgSrc}" class="w-full h-full object-cover">
            <button type="button" onclick="removeProductImage(${index})" 
                    class="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
    `).join('');

    container.innerHTML = imagesHTML + addButtonHTML;
}

function removeProductImage(index) {
    uploadedProductImages.splice(index, 1);
    renderImagePreviews();
}

function handleProductSubmit(e) {
    e.preventDefault();

    if (uploadedProductImages.length === 0) {
        showToast("يرجى إضافة صورة واحدة على الأقل للمنتج!", "warning");
        return;
    }

    const editId = document.getElementById('editProductId').value;
    const name = document.getElementById('prodName').value.trim();
    const price = parseFloat(document.getElementById('prodPrice').value) || 0;
    const category = document.getElementById('prodCategory').value;
    const selectedStyles = Array.from(document.querySelectorAll('input[name="prodStyles"]:checked')).map(cb => cb.value);
    const stockVal = document.getElementById('prodStock').value;
    const description = document.getElementById('prodDesc').value.trim();

    const productData = {
    name,
    price,
    category,
    style: selectedStyles[0] || '', // للحفاظ على التوافق مع الكود القديم
    styles: selectedStyles,          // المصفوفة الجديدة بالستايلات المحددة
    subCategory: selectedStyles[0] || '',
    stock: stockVal,
    description,
    image: uploadedProductImages[0],
    gallery: uploadedProductImages
    };

    if (editId) {
        const idx = products.findIndex(p => String(p.id) === String(editId));
        if (idx > -1) {
            products[idx] = { ...products[idx], ...productData };
            showToast('تم تحديث بيانات المنتج بنجاح');
        }
    } else {
        const newId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
        products.push({ id: newId, sku: `GS-PR-${newId}`, ...productData });
        showToast('تمت إضافة المنتج بنجاح');
    }

    saveProducts();
    renderProductsTable();
    closeProductModal();
}

function deleteProduct(id) {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    products = products.filter(p => p.id !== id);
    saveProducts();
    renderProductsTable();
    showToast('تم حذف المنتج');
}

function applyBulkDiscount() {
    const cat = document.getElementById('bulkCategory').value;
    const pct = parseFloat(document.getElementById('bulkPercent').value);
    if (!cat || !pct || pct <= 0 || pct >= 100) {
        showToast('يرجى اختيار قسم ونسبة خصم صحيحة', 'warning');
        return;
    }
    let count = 0;
    products.forEach(p => {
        if (p.category === cat) {
            if (!p.oldPrice) p.oldPrice = p.price;
            p.price = Math.round(p.oldPrice * (1 - pct / 100));
            count++;
        }
    });
    saveProducts();
    renderProductsTable();
    showToast(`تم تطبيق خصم ${pct}% على ${count} منتج`);
}

/* ---------------- Categories & Independent SubCategories ---------------- */

function handleCategoryImageSelect(event) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            uploadedCategoryImage = e.target.result;
            const previewImg = document.getElementById('catImagePreview');
            const previewContainer = document.getElementById('catImagePreviewContainer');
            if (previewImg && previewContainer) {
                previewImg.src = uploadedCategoryImage;
                previewContainer.classList.remove('hidden');
            }
        };
        reader.readAsDataURL(file);
    }
}

// دالة تفتح اختيار ملف لصورة تصنيف رئيسي موجود بالفعل دون مسحه
function triggerChangeCatImage(catId) {
    editingCategoryId = catId;
    const fileInput = document.getElementById('changeCatImageInput');
    if (fileInput) fileInput.click();
}

function handleChangeCatImageSelected(event) {
    const file = event.target.files[0];
    if (!file || !editingCategoryId) return;

    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const newImg = e.target.result;
            const cat = categories.find(c => c.id === editingCategoryId);
            if (cat) {
                cat.image = newImg;
                saveCategories();
                renderCategories();
                showToast(`تم تغيير صورة التصنيف "${cat.label}" بنجاح ✨`);
            }
            editingCategoryId = null;
            event.target.value = '';
        };
        reader.readAsDataURL(file);
    }
}

function renderCategories() {
    const grid = document.getElementById('categoriesGrid');
    if (grid) {
        grid.innerHTML = categories.map(c => {
            const count = products.filter(p => p.category === c.id).length;
            const imgUrl = c.image || 'https://via.placeholder.com/150';
            return `
            <div class="bg-white rounded-2xl border border-brand-light p-5 shadow-sm flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="relative group cursor-pointer" onclick="triggerChangeCatImage('${c.id}')" title="اضغط لتغيير الصورة">
                        <img src="${imgUrl}" class="w-14 h-14 rounded-xl object-cover border border-brand-light shadow-sm transition group-hover:brightness-75" alt="${c.label}">
                        <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition text-white text-xs font-bold bg-black/40 rounded-xl">
                            <i class="fa-solid fa-camera"></i>
                        </div>
                    </div>
                    <div>
                        <h4 class="font-black text-sm text-brand-dark">${c.label}</h4>
                        <span class="text-[10px] text-brand-medium font-bold uppercase block">${c.id}</span>
                        <button onclick="triggerChangeCatImage('${c.id}')" class="text-[11px] text-brand-primary hover:underline font-bold mt-1 flex items-center gap-1">
                            <i class="fa-solid fa-pen-to-square text-[10px]"></i> تغيير الصورة
                        </button>
                    </div>
                </div>
                <div class="flex items-center gap-3">
                    <div class="text-center">
                        <div class="text-xl font-black text-brand-primary">${count}</div>
                        <div class="text-[10px] text-brand-medium font-bold">منتج</div>
                    </div>
                    <button onclick="deleteCategory('${c.id}')" class="text-red-400 hover:text-red-600 transition text-xs p-1" title="حذف التصنيف"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>`;
        }).join('');
    }

    renderSubCategories();
}

function renderSubCategories() {
    const subGrid = document.getElementById('subCategoriesGrid');
    if (!subGrid) return;

    if (subCategories.length === 0) {
        subGrid.innerHTML = `<span class="text-xs font-semibold text-brand-medium">لا توجد تصنيفات فرعية مستقلة بعد</span>`;
        return;
    }

    subGrid.innerHTML = subCategories.map(sc => {
        const count = products.filter(p => (p.style === sc.id || p.subCategory === sc.id)).length;
        return `
        <div class="bg-white border border-brand-cyan/40 rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm">
            <div>
                <span class="text-xs font-bold text-brand-dark block">${sc.label}</span>
                <span class="text-[10px] text-brand-medium font-semibold">${count} منتج</span>
            </div>
            <button onclick="deleteSubCategory('${sc.id}')" class="text-red-400 hover:text-red-600 transition text-xs mr-2"><i class="fa-solid fa-xmark"></i></button>
        </div>
        `;
    }).join('');
}

function addCategory() {
    const nameInput = document.getElementById('newCategoryName');
    const name = nameInput.value.trim();
    if (!name) { showToast('يرجى إدخال اسم التصنيف الرئيسي', 'warning'); return; }
    const id = name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;
    if (categories.some(c => c.id === id)) { showToast('هذا التصنيف الرئيسي موجود بالفعل', 'warning'); return; }
    
    const catImage = uploadedCategoryImage || 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=300&q=80';
    
    categories.push({ id, label: name, image: catImage });
    saveCategories();
    renderCategories();
    populateCategorySelects();
    nameInput.value = '';
    uploadedCategoryImage = '';
    const previewContainer = document.getElementById('catImagePreviewContainer');
    if (previewContainer) previewContainer.classList.add('hidden');
    showToast('تمت إضافة التصنيف الرئيسي مع الصورة بنجاح');
}

function addStandaloneSubCategory() {
    const nameInput = document.getElementById('newSubCategoryName');
    const name = nameInput.value.trim();
    if (!name) { showToast('يرجى إدخال اسم التصنيف الفرعي', 'warning'); return; }
    const id = name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/(^-|-$)/g, '') || `sub-${Date.now()}`;
    if (subCategories.some(s => s.id === id)) { showToast('هذا التصنيف الفرعي موجود بالفعل', 'warning'); return; }
    subCategories.push({ id, label: name });
    saveSubCategories();
    renderCategories();
    populateCategorySelects();
    nameInput.value = '';
    showToast('تمت إضافة التصنيف الفرعي بنجاح');
}

function deleteCategory(id) {
    if (!confirm('هل أنت متأكد من حذف هذا التصنيف الرئيسي؟')) return;
    categories = categories.filter(c => c.id !== id);
    saveCategories();
    renderCategories();
    populateCategorySelects();
    showToast('تم حذف التصنيف الرئيسي');
}

function deleteSubCategory(id) {
    if (!confirm('هل أنت متأكد من حذف هذا التصنيف الفرعي؟')) return;
    subCategories = subCategories.filter(s => s.id !== id);
    saveSubCategories();
    renderCategories();
    populateCategorySelects();
    showToast('تم حذف التصنيف الفرعي');
}

function populateCategorySelects() {
    // الأقسام الرئيسية
    ['prodCategory', 'bulkCategory', 'productCategoryFilter'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const keepAll = id === 'productCategoryFilter';
        const current = el.value;
        let defaultOpt = '<option value="">اختر التصنيف الرئيسي</option>';
        if (keepAll) defaultOpt = '<option value="all">كل الأقسام الرئيسية</option>';
        el.innerHTML = defaultOpt + categories.map(c => `<option value="${c.id}">${c.label}</option>`).join('');
        if (current) el.value = current;
    });

    // التصنيفات الفرعية (الستايلات)
    // التصنيفات الفرعية (الستايلات) - تحويلها إلى Checkboxes
    const styleContainer = document.getElementById('prodStyleCheckboxes');
    if (styleContainer) {
        if (subCategories.length === 0) {
            styleContainer.innerHTML = '<span class="text-xs text-gray-400">لا توجد تصنيفات فرعية متاحة</span>';
        } else {
            styleContainer.innerHTML = subCategories.map(s => `
                <label class="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold cursor-pointer hover:bg-brand-light/20 transition">
                    <input type="checkbox" name="prodStyles" value="${s.id}" class="rounded text-brand-primary focus:ring-brand-primary w-4 h-4">
                    <span>${s.label}</span>
                </label>
            `).join('');
        }
    }

}

/* ---------------- Orders ---------------- */

function statusPillClass(status) {
    if (status === 'جاري التحضير') return 'status-processing';
    if (status === 'تم الشحن') return 'status-shipped';
    if (status === 'مكتمل') return 'status-completed';
    return 'status-pending';
}

function renderOrders() {
    const body = document.getElementById('ordersTableBody');
    if (!body) return;
    setText('ordersCountLabel', `${orders.length} طلب`);

    if (orders.length === 0) {
        body.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-brand-medium font-semibold text-sm">لا توجد طلبات حتى الآن</td></tr>`;
        return;
    }

    body.innerHTML = orders.map(o => `
        <tr class="border-b border-brand-light/60 hover:bg-brand-light/10">
            <td class="py-2.5 px-3 font-black text-xs text-brand-primary">${o.id}</td>
            <td class="py-2.5 px-3 text-xs font-bold">${o.name || '—'}</td>
            <td class="py-2.5 px-3 text-xs font-semibold text-brand-medium">${o.phone || '—'}</td>
            <td class="py-2.5 px-3 text-xs font-black">${(o.amount || 0).toLocaleString()} EGP</td>
            <td class="py-2.5 px-3 text-xs font-semibold text-brand-medium">${o.date || '—'}</td>
            <td class="py-2.5 px-3">
                <select onchange="updateOrderStatus('${o.id}', this.value)" class="status-pill ${statusPillClass(o.status)} border-none focus:outline-none focus:ring-2 focus:ring-brand-cyan cursor-pointer">
                    ${STATUS_OPTIONS.map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
            </td>
        </tr>
    `).join('');
}

function updateOrderStatus(orderId, status) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    order.status = status;
    saveOrders();
    renderOrders();
    renderDashboard();
    showToast(`تم تحديث حالة الطلب ${orderId} إلى "${status}"`);
}

/* ---------------- Customers ---------------- */

function renderCustomers() {
    const body = document.getElementById('customersTableBody');
    if (!body) return;
    const map = {};
    orders.forEach(o => {
        const key = o.phone || o.email || o.name;
        if (!map[key]) map[key] = { name: o.name, phone: o.phone, email: o.email, orders: 0, total: 0 };
        map[key].orders++;
        map[key].total += Number(o.amount) || 0;
    });
    const list = Object.values(map).sort((a, b) => b.total - a.total);
    setText('customersCountLabel', `${list.length} عميل`);

    if (list.length === 0) {
        body.innerHTML = `<tr><td colspan="5" class="text-center py-10 text-brand-medium font-semibold text-sm">لا يوجد عملاء بعد</td></tr>`;
        return;
    }

    body.innerHTML = list.map(c => `
        <tr class="border-b border-brand-light/60 hover:bg-brand-light/10">
            <td class="py-2.5 px-3 text-xs font-bold">${c.name || '—'}</td>
            <td class="py-2.5 px-3 text-xs font-semibold text-brand-medium">${c.phone || '—'}</td>
            <td class="py-2.5 px-3 text-xs font-semibold text-brand-medium">${c.email || '—'}</td>
            <td class="py-2.5 px-3 text-xs font-black text-brand-primary">${c.orders}</td>
            <td class="py-2.5 px-3 text-xs font-black">${c.total.toLocaleString()} EGP</td>
        </tr>
    `).join('');
}

/* ---------------- Storefront ---------------- */

function renderStorefront() {
    document.getElementById('sfHeroTitle').value = settings.heroTitle || '';
    document.getElementById('sfHeroSubtitle').value = settings.heroSubtitle || '';
    document.getElementById('sfAnnouncement').value = settings.announcement || '';
    document.getElementById('sfWhatsapp').value = settings.whatsapp || '';
}

function saveStorefrontSettings(e) {
    e.preventDefault();
    settings.heroTitle = document.getElementById('sfHeroTitle').value.trim();
    settings.heroSubtitle = document.getElementById('sfHeroSubtitle').value.trim();
    settings.announcement = document.getElementById('sfAnnouncement').value.trim();
    settings.whatsapp = document.getElementById('sfWhatsapp').value.trim();
    saveSettings();
    showToast('تم حفظ إعدادات الواجهة بنجاح');
}

/* ---------------- Settings ---------------- */

function renderSettings() { renderStaffTable(); }

function renderStaffTable() {
    const body = document.getElementById('staffTableBody');
    if (!body) return;
    if (staff.length === 0) {
        body.innerHTML = `<tr><td colspan="3" class="text-center py-8 text-brand-medium font-semibold text-sm">لا يوجد أعضاء فريق</td></tr>`;
        return;
    }
    body.innerHTML = staff.map((s, idx) => `
        <tr class="border-b border-brand-light/60">
            <td class="py-2.5 px-3 text-xs font-bold">${s.name}</td>
            <td class="py-2.5 px-3"><span class="status-pill ${s.role === 'Admin' ? 'status-completed' : 'status-processing'}">${s.role === 'Admin' ? 'مدير' : 'محرر'}</span></td>
            <td class="py-2.5 px-3 text-left"><button onclick="removeStaffMember(${idx})" class="text-red-500 hover:text-red-700 text-xs font-bold"><i class="fa-solid fa-trash"></i></button></td>
        </tr>
    `).join('');
}

function addStaffMember() {
    const nameInput = document.getElementById('staffName');
    const name = nameInput.value.trim();
    const role = document.getElementById('staffRole').value;
    if (!name) { showToast('يرجى إدخال اسم العضو', 'warning'); return; }
    staff.push({ name, role });
    saveStaff();
    renderStaffTable();
    nameInput.value = '';
    showToast('تمت إضافة عضو الفريق');
}

function removeStaffMember(idx) {
    staff.splice(idx, 1);
    saveStaff();
    renderStaffTable();
}

function exportBackup() {
    const backup = { products, orders, categories, subCategories, staff, settings, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `glowshell-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('تم تصدير النسخة الاحتياطية');
}

function importBackup(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (data.products) products = data.products;
            if (data.orders) orders = data.orders;
            if (data.categories) categories = data.categories;
            if (data.subCategories) subCategories = data.subCategories;
            if (data.staff) staff = data.staff;
            if (data.settings) settings = data.settings;
            saveProducts(); saveOrders(); saveCategories(); saveSubCategories(); saveStaff(); saveSettings();
            populateCategorySelects();
            switchTab(currentTab);
            showToast('تم استيراد النسخة الاحتياطية بنجاح');
        } catch (err) {
            showToast('ملف غير صالح، تعذر الاستيراد', 'warning');
        }
        input.value = '';
    };
    reader.readAsText(file);
}

/* ---------------- Header Search & Toast ---------------- */

function headerSearch(value) {
    switchTab('products');
    setTimeout(() => {
        const el = document.getElementById('productSearchInput');
        if (el) { el.value = value; renderProductsTable(); }
    }, 30);
}

function showToast(message, type = "success") {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');
    if (!toast || !toastMsg) return;

    toastMsg.innerText = message;
    toastIcon.className = type === "warning" ? "fa-solid fa-triangle-exclamation text-amber-400 text-lg" : "fa-solid fa-circle-check text-brand-cyan text-lg";

    toast.classList.remove('translate-y-20', 'opacity-0');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => toast.classList.add('translate-y-20', 'opacity-0'), 3200);
}

function logoutAdmin() { window.location.href = "index.html"; }