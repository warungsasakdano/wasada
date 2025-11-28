// --- DATA WILAYAH DAN ONGKIR SUMEDANG KOTA (TERBARU) ---
const ZONA_ONGKIR = {
    // Tarif Ongkir Tetap
    TARIF_JARAK_DEKAT: 5000,     // Jika Wilayah Pembeli == Wilayah Gerai (Anggrek, Pajaji, Dano)
    TARIF_SUMEDANG_KOTA: 8000,   // Wilayah Lain Sumedang Kota (Jarak Menengah)
    TARIF_LUAR_SUMEDANG: 12000,  // Wilayah Diluar Sumedang Kota (Jarak Jauh)
    
    // Daftar Wilayah
    WILAYAH: [
        // Wilayah Gerai Terdekat (Tier 1 - Berpotensi 5000 atau 8000)
        { id: 'angkrek', nama: 'Anggrek', tier: 1 },
        { id: 'pajaji', nama: 'Pajaji', tier: 1 },
        { id: 'dano', nama: 'Dano', tier: 1 },
        { id: 'tegalkalong', nama: 'Tegalkalong', tier: 1 },
		{ id: 'alunalun', nama: 'Alun-alun', tier: 1 },
		
        // Wilayah Jarak Jauh (Tier 2 - Tarif 12000) - DISATUKAN MENJADI SATU OPSI
        { 
            id: 'luar_sumedang', 
            nama: 'Diluar Sumedang Kota (Bendungan, Jatihurip, dll)', 
            tier: 2 
        },
    ]
};


// --- Pemetaan Gerai ke Wilayah --- (PASTIKAN SEMUA ID GERAI ANDA ADA DI SINI!)
const LOKASI_GERAI = {
    'BUBUR-UPI': 'anggrek', 
    // Tambahkan semua gerai Anda di sini. Contoh:
    // 'GERAI-A': 'pajaji',
    // 'GERAI-B': 'dano',
};


let appData = {}; // Variabel untuk menyimpan data dari data.json
// Variabel Global untuk Keranjang Belanja
// Format: { 'ID_PRODUK': JUMLAH_ITEM, ... }
let cart = {}; 
//let activeGeraiId = null; // Menyimpan ID Gerai yang produknya sedang ada di keranjang


// ... (setelah let cart = {};)

let filterState = {
    searchQuery: '',
    lokasi: 'Semua',
    jenis: 'Semua'
};
// ...


// --- FUNGSI BARU: LOGIKA KERANJANG ---



// Konstanta Biaya Tambahan
const BIAYA_ADMIN = 5000;

// Konstanta Ongkos Kirim (Ongkir)
const ONGKIR_OPTIONS = {
    'jarak-dekat': { label: 'Jarak Dekat (Maks 5km)', biaya: 10000 },
    'jarak-jauh': { label: 'Jarak Jauh (5km - 15km)', biaya: 25000 },
    'luar-wilayah': { label: 'Luar Wilayah (Hubungi CS)', biaya: 0 }
};

// Variabel untuk menyimpan pilihan saat ini
let selectedOngkir = 'jarak-dekat'; // Default
let selectedPayment = 'transfer'; // Default

// ... (lanjutkan dengan fungsi addToCart, renderCartButton, dll.) ...


// Fungsi untuk menambahkan produk ke keranjang
function addToCart(productId) {
    // TIDAK ADA LOGIKA activeGeraiId di sini
    cart[productId] = (cart[productId] || 0) + 1;
    
    renderCartButton();
    
    // Optional: Refresh tampilan detail produk saat ini
    const path = window.location.hash.slice(1).split('/');
    if (path[0] === 'produk' && path[1]) {
        renderProdukDetail(path[1]); 
    }
}

// Fungsi untuk menghitung total dan merender tombol keranjang
function renderCartButton() {
    const cartContainer = document.getElementById('cart-container');
    const hash = window.location.hash; // Ambil rute saat ini

    // 🛑 KONDISI PENTING: Sembunyikan tombol jika rute adalah #keranjang
    if (hash.startsWith('#keranjang')) {
        cartContainer.innerHTML = '';
        return; // Hentikan fungsi dan jangan tampilkan tombol
    }
    
    // --- Logika di bawah ini hanya berjalan jika BUKAN di halaman #keranjang ---
    
    let totalItems = 0;
    let totalPrice = 0;
    
    // Cek apakah keranjang kosong
    const productIdsInCart = Object.keys(cart);
    if (productIdsInCart.length === 0) {
        cartContainer.innerHTML = '';
        return; // Hentikan fungsi jika keranjang kosong
    }
    
    // Hitung total item dan total harga
    productIdsInCart.forEach(productId => {
        const quantity = cart[productId];
        // Cari detail produk berdasarkan ID
        const product = appData.produk.find(p => p.id === productId);
        
        if (product) {
            totalItems += quantity;
            totalPrice += quantity * product.harga;
        }
    });
    
    // Format harga ke format mata uang Indonesia
    const formattedPrice = totalPrice.toLocaleString('id-ID');
    
    // Sisipkan tombol keranjang ke wadah HTML
    cartContainer.innerHTML = `
        <a href="#keranjang" class="cart-button-link">
            <button class="cart-button">
                🛒 ${totalItems} Item | Rp ${formattedPrice}
            </button>
        </a>
    `;
}
// --- FUNGSI LAMA DENGAN PEMBARUAN ---

// Fungsi Pengambilan Data (Tidak Berubah)
async function fetchData() {
    try {
        const response = await fetch('data.json');
        appData = await response.json();
    } catch (error) {
        console.error("Gagal memuat data:", error);
        document.getElementById('app').innerHTML = '<h2>🚨 Gagal Memuat Data. Silakan periksa file data.json Anda.</h2>';
    }
}

// Halaman 1: Daftar Gerai (Tidak Berubah)
function renderGeraiList() {
    document.title = 'WASADA | Daftar Gerai';
    const appContainer = document.getElementById('app');

    // --- 1. KUMPULKAN DAFTAR FILTER UNIK ---
    const allLocations = [...new Set(appData.gerai.map(g => g.lokasi))];
    const allCategories = [...new Set(appData.gerai.flatMap(g => g.kategori))].filter(c => c !== 'Semua');
    
    // Pastikan 'Semua' ada di awal
    const lokasiFilters = ['Semua', ...allLocations];
    const jenisFilters = ['Semua', ...new Set(allCategories)];


    // --- 2. LOGIKA FILTER APLIKASI ---
    let filteredGerai = appData.gerai.filter(gerai => {
        const matchesLokasi = filterState.lokasi === 'Semua' || gerai.lokasi === filterState.lokasi;
        const matchesJenis = filterState.jenis === 'Semua' || gerai.kategori.includes(filterState.jenis);
        const matchesSearch = gerai.nama.toLowerCase().includes(filterState.searchQuery);
        
        return matchesLokasi && matchesJenis && matchesSearch;
    });


    // --- 3. RENDERING ELEMEN TOP ---

    // HTML Filter Lokasi
    const lokasiHTML = lokasiFilters.map(lokasi => `
        <button class="filter-btn ${filterState.lokasi === lokasi ? 'active' : ''}" 
                onclick="setLokasiFilter('${lokasi}')">
            ${lokasi === 'Semua' ? 'Semua' : lokasi}
        </button>
    `).join('');

    // HTML Filter Jenis Makanan
    const jenisHTML = jenisFilters.map(jenis => `
        <button class="filter-btn orange ${filterState.jenis === jenis ? 'active' : ''}" 
                onclick="setJenisFilter('${jenis}')">
            ${jenis}
        </button>
    `).join('');
    
    
    // --- 4. RENDERING DAFTAR GERAI (CARD) ---
    const geraiCardsHTML = filteredGerai.map(gerai => `
        <li class="gerai-card" onclick="window.location.hash='#produk/${gerai.id}'">
            <div class="card-left">
                <img src="${gerai.image || 'placeholder.jpg'}" alt="${gerai.nama}">
            </div>
            <div class="card-right">
                <h3 class="gerai-name">${gerai.nama}</h3>
                <div class="meta-row">
                    <span class="meta-lokasi">📍 ${gerai.lokasi}</span>
                    <span class="meta-rating ${gerai.rating === 0 ? 'no-rating' : ''}">
                        ${gerai.rating === 0 ? '0' : gerai.rating} ⭐
                    </span>
                </div>
                <div class="info-row">
                    <span class="meta-price">💵 Mulai dari ${gerai.harga_mulai}</span>
                    <span class="meta-hours">🕙 Buka ${gerai.buka_pkl}</span>
                </div>
            </div>
        </li>
    `).join('');




    // --- 5. GABUNGKAN SEMUA KE KONTEN UTAMA ---
    const headerHTML = `
        <div class="app-header">
            <div class="logo-title">
                <span class="logo-icon">🥣</span>
                <span class="title-text">WASADA</span>
            </div>
            <p class="subtitle">Harga Asli dari Penjualnya</p>
            <p class="links">Customer Services | Cara Beli Makanan</p>
        </div>
        
        <div class="search-bar">
            <input type="text" id="search-input" placeholder="🔍 Cari Brand..." 
                   value="${filterState.searchQuery}"
                   oninput="setSearchQuery(this.value)">
        </div>
        
        <div class="filter-container horizontal-scroll green-filters">
            ${lokasiHTML}
        </div>

        <div class="filter-container horizontal-scroll orange-filters">
            ${jenisHTML}
        </div>
    `;


    appContainer.innerHTML = `
        ${headerHTML}
        <ul class="list-gerai-wasada">
            ${geraiCardsHTML || '<p>Tidak ada gerai ditemukan dengan filter ini.</p>'}
        </ul>
    `;
    
    // Pastikan tombol keranjang tetap diupdate
    renderCartButton();
}

// Halaman 2: Detail Produk
function renderProdukDetail(geraiId) {
    const gerai = appData.gerai.find(g => g.id === geraiId);

    if (!gerai) {
        renderDefault('Gerai tidak ditemukan.');
        return;
    }

    const produkList = appData.produk.filter(p => p.gerai_id === geraiId);
    
    let content = `
        <h1>Produk di ${gerai.nama}</h1>
        <p>Lokasi: ${gerai.lokasi}</p>
        
        <!-- ✅ DIPINDAHKAN KE ATAS UNTUK MENGHINDARI TUTUP TOMBOL CART -->
        <div style="margin-bottom: 20px;">
            <a href="#gerai" class="back-link">← Kembali ke Daftar Gerai</a>
        </div>
    `;

    if (produkList.length > 0) {
        content += '<ul class="list-produk">';
        produkList.forEach(produk => {
            const currentQty = cart[produk.id] || 0;
            
            // Tombol selalu aktif (karena Multi-Vendor sudah diizinkan)
            // Menggunakan kode HTML untuk simbol '+' untuk mengatasi masalah encoding
            const buttonHtml = `<button class="add-to-cart-btn" onclick="addToCart('${produk.id}')">&#43;</button>`;
                
            content += `
                <li class="product-item">
                    <div>
                        <h4>${produk.nama}</h4>
                        <p>Harga: Rp ${produk.harga.toLocaleString('id-ID')}</p>
                    </div>
                    <div class="cart-controls">
                        ${currentQty > 0 ? `<span class="cart-qty">${currentQty}</span>` : ''}
                        ${buttonHtml}
                    </div>
                </li>
            `;
        });
        content += '</ul>';
    } else {
        content += '<p>Belum ada produk untuk gerai ini.</p>';
    }
    
    // ❌ LOKASI TOMBOL KEMBALI YANG LAMA DIHAPUS
    
    document.title = `${gerai.nama} | Produk`;
    document.getElementById('app').innerHTML = content;
    
    // Pastikan tombol keranjang mengambang diperbarui setiap saat
    renderCartButton(); 
}


// ... (setelah fungsi renderProdukDetail) ...

// Halaman 4: Detail Keranjang Belanja (Multi-Vendor dengan Ongkir Otomatis)
function renderKeranjang() {
    // Sembunyikan tombol keranjang mengambang
    document.getElementById('cart-container').innerHTML = ''; 
    document.title = 'Keranjang Belanja | SPA';
    
    const appContainer = document.getElementById('app');
    const productIdsInCart = Object.keys(cart).filter(id => id && cart[id] > 0);

    if (productIdsInCart.length === 0) {
        appContainer.innerHTML = `
            <h2>🛒 Keranjang Kosong</h2>
            <p>Ayo, tambahkan makanan dari gerai favoritmu!</p>
            <a href="#gerai" class="back-link">Kembali ke Daftar Gerai</a>
        `;
        return;
    }

    // --- 1. MEMUAT DATA DARI LOCALSTORAGE ---
    const savedNama = localStorage.getItem('penerimaNama') || '';
    const savedNoWa = localStorage.getItem('penerimaNoWa') || '';
    const savedAlamat = localStorage.getItem('penerimaAlamat') || '';
    const savedPembeliWilayah = localStorage.getItem('penerimaWilayah') || ''; 
    

    // --- 2. KONSTANTA ONGKIR DAN ADMIN ---
    const ONGKIR_KHUSUS_NEGO = 15000;
    
    // Tarif Wilayah
    const TARIF_JARAK_DEKAT = ZONA_ONGKIR.TARIF_JARAK_DEKAT;      // 5000
    const TARIF_SUMEDANG_KOTA = ZONA_ONGKIR.TARIF_SUMEDANG_KOTA;  // 8000
    const TARIF_LUAR_SUMEDANG = ZONA_ONGKIR.TARIF_LUAR_SUMEDANG;  // 12000
    
    const ADMIN_FEE = 1000; 


    // --- 3. PENGELOMPOKAN DAN PERHITUNGAN DASAR ---
    const groupedCart = {};
    let subTotalProduk = 0;
    
    productIdsInCart.forEach(productId => {
        const product = appData.produk.find(p => p.id === productId);
        if (!product) return;
        
        const geraiId = product.gerai_id; 
        
        if (!groupedCart[geraiId]) {
            // Asumsi: groupedCart[geraiId].gerai adalah objek gerai lengkap dari appData.gerai
            groupedCart[geraiId] = {
                gerai: appData.gerai.find(g => g.id === geraiId),
                items: [],
                subTotal: 0,
            };
        }
        
        const quantity = cart[productId];
        const itemPrice = quantity * product.harga;
        
        groupedCart[geraiId].items.push({
            ...product,
            quantity: quantity,
            itemPrice: itemPrice
        });
        
        groupedCart[geraiId].subTotal += itemPrice;
        subTotalProduk += itemPrice;
    });
    
    const uniqueGeraiCount = Object.keys(groupedCart).length;
    
    // --- 4. LOGIKA PENENTUAN ONGKIR OTOMATIS BERDASARKAN WILAYAH ---
    
    const isMultiVendor = uniqueGeraiCount > 1;
    let selectedOngkir = 0; 
    let ongkirDisplayHtml = '';

    if (isMultiVendor) {
        // KONDISI A: MULTI-VENDOR
        selectedOngkir = ONGKIR_KHUSUS_NEGO; 
        
        ongkirDisplayHtml = `
            <p class="alert-info">
                <strong>📦 Multi-Vendor:</strong> Biaya kirim dikunci pada tarif khusus (Rp ${ONGKIR_KHUSUS_NEGO.toLocaleString('id-ID')}).
            </p>
        `;
        
    } else {
        // KONDISI B: SINGLE-VENDOR (DITENTUKAN OTOMATIS BERDASARKAN WILAYAH)
        
        const singleGeraiId = Object.keys(groupedCart)[0];
        // ✅ PERBAIKAN DI SINI: Mengambil lokasi dari properti 'lokasi' objek gerai
        const geraiWilayahId = groupedCart[singleGeraiId].gerai.lokasi; 
        
        const geraiWilayah = ZONA_ONGKIR.WILAYAH.find(w => w.id === geraiWilayahId);
        const pembeliWilayahObj = ZONA_ONGKIR.WILAYAH.find(w => w.id === savedPembeliWilayah);

        const wilayahGeraiNama = geraiWilayah ? geraiWilayah.nama : 'Wilayah Gerai';
        let keteranganOngkir = 'Wilayah Belum Dipilih';
        
        // Default tarif adalah Sumedang Kota (8000)
        selectedOngkir = TARIF_SUMEDANG_KOTA; 
        keteranganOngkir = `Pilih Wilayah Anda untuk menghitung ongkir.`;

        // Logika Penentuan Ongkir
        if (savedPembeliWilayah === '') {
             // Ongkir tetap 8000 (default) dan meminta user memilih
        } else if (savedPembeliWilayah === 'luar_sumedang') { 
            // Pembeli memilih Opsi Wilayah Diluar Sumedang Kota (Tier 2)
            selectedOngkir = TARIF_LUAR_SUMEDANG;
            keteranganOngkir = `Luar Sumedang Kota`;
            
        } else if (pembeliWilayahObj && pembeliWilayahObj.tier === 1) { 
             // Pembeli memilih Anggrek, Pajaji, atau Dano
             if (savedPembeliWilayah === geraiWilayahId) {
                // Wilayah Pembeli SAMA dengan Gerai -> Jarak Dekat (5000)
                selectedOngkir = TARIF_JARAK_DEKAT;
                keteranganOngkir = `Jarak Dekat (< 1km dari ${wilayahGeraiNama})`;
            } else {
                // Wilayah Pembeli BEDA dengan Gerai, tapi masih Tier 1 -> Sumedang Kota (8000)
                selectedOngkir = TARIF_SUMEDANG_KOTA;
                keteranganOngkir = `Wilayah Lain Sumedang Kota`;
            }
        }
        
        ongkirDisplayHtml = `
            <p class="alert-info">
                <strong>Pengiriman:</strong> ${keteranganOngkir}
            </p>
        `;
    }
    
    const grandTotal = subTotalProduk + selectedOngkir + ADMIN_FEE; 

    // --- 5. RENDERING TAMPILAN CHECKOUT ---
    
    let htmlContent = '<h2>Keranjang Belanja</h2>';
    
    // Tampilkan daftar produk (DENGAN TOMBOL +/-)
    htmlContent += `
        <div class="cart-section">
            <h3>Daftar Pesanan (${uniqueGeraiCount} Gerai)</h3>
            <div class="item-list">
                ${productIdsInCart.map(productId => {
                    const product = appData.produk.find(p => p.id === productId);
                    const quantity = cart[productId];
                    const itemPrice = quantity * product.harga;
                    
                    return `
                        <div class="cart-item-with-controls">
                            <div class="item-info">
                                <span>${product.nama} <small>(${product.gerai_id})</small></span>
                                <span>Rp ${itemPrice.toLocaleString('id-ID')}</span>
                            </div>
                            
                            <div class="quantity-controls">
                                <button onclick="decrementQuantity('${productId}')">-</button>
                                <span class="item-qty">${quantity}</span>
                                <button onclick="incrementQuantity('${productId}')">+</button>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
        
        <div class="customer-form">
            <h3>Detail Penerima</h3>
            <div class="form-group">
                <input type="text" id="nama-penerima" placeholder="Nama Lengkap Anda (Wajib)" value="${savedNama}" required>
            </div>
        <div class="form-group">
			<input type="tel" 
           id="no-wa" 
           placeholder="Nomor WhatsApp Aktif (Wajib)" 
           value="${savedNoWa}" required
           oninput="formatWhatsAppInput(this)">
		</div>
            

<div class="form-group wilayah-card-group">
        <label>Pilih Wilayah Inti Sumedang *</label>
        
        <div class="wilayah-options-container tier-1-grid">
            ${wilayahTier1.map(w => `
                <input type="radio" 
                    id="wilayah-${w.id}" 
                    name="wilayah-pembeli-radio"
                    value="${w.id}" 
                    ${savedPembeliWilayah === w.id ? 'checked' : ''}
                    onchange="updateWilayahFromRadio('${w.id}')">

                <label for="wilayah-${w.id}" class="wilayah-option-card">
                    <span>${w.nama}</span>
                </label>
            `).join('')}
        </div>
    </div>

    <div class="form-group wilayah-card-group">
        <label>Pilihan Wilayah Lain *</label>
        
        <div class="wilayah-options-container tier-2-single">
            ${wilayahLain.map(w => `
                <input type="radio" 
                    id="wilayah-${w.id}" 
                    name="wilayah-pembeli-radio"
                    value="${w.id}" 
                    ${savedPembeliWilayah === w.id ? 'checked' : ''}
                    onchange="updateWilayahFromRadio('${w.id}')">

                <label for="wilayah-${w.id}" class="wilayah-option-card single-button-layout">
                    <span>${w.nama}</span>
                    <span class="wilayah-tier"></span>
                </label>
            `).join('')}
        </div>

        <input type="hidden" id="wilayah-pembeli" value="${savedPembeliWilayah}">
    </div>
            
            <div class="form-group">
                <textarea id="alamat" rows="3" placeholder="Alamat Lengkap Pengiriman (Wajib)" required>${savedAlamat}</textarea>
            </div>
            <div class="form-group">
                <textarea id="catatan" rows="2" placeholder="Catatan Tambahan (Opsional): Cth. Jangan pedas, minta diantar jam 1 siang"></textarea>
            </div>
            
            <h3>Detail Pengiriman</h3>
            ${ongkirDisplayHtml}
        </div>
        
        <div class="cart-section final-summary">
            <h3>Ringkasan Pembayaran</h3>
            <div class="summary-line">
                <span>Total Harga Produk</span>
                <span>Rp ${subTotalProduk.toLocaleString('id-ID')}</span>
            </div>
            <div class="summary-line">
                <span>Biaya Kirim</span>
                <span id="ongkir-display">Rp ${selectedOngkir.toLocaleString('id-ID')}</span>
            </div>
            
            <div class="summary-line">
                <span>Biaya Admin</span>
                <span>Rp ${ADMIN_FEE.toLocaleString('id-ID')}</span>
            </div>
            
            <div class="summary-line total-row">
                <span>Grand Total</span>
                <span id="grand-total-display" style="font-size: 1.2em; color: #dc3545;">Rp ${grandTotal.toLocaleString('id-ID')}</span>
            </div>
        </div>

        <button class="checkout-btn" onclick="kirimPesanan()">Kirim Pesanan</button>
        <a href="#gerai" class="back-link">Kembali Belanja</a>
    `;

    appContainer.innerHTML = htmlContent;
}


// Catatan: Anda perlu memperbarui addOngkirChangeListener untuk menggunakan ADMIN_FEE.
// Berikut adalah contoh pembaruan addOngkirChangeListener (asumsi Anda sudah memilikinya):
function addOngkirChangeListener(subTotalProduk, ADMIN_FEE) {
    document.querySelectorAll('input[name="ongkir"]').forEach(input => {
        input.addEventListener('change', (event) => {
            const newOngkir = parseInt(event.target.value);
            
            // Hitung total baru
            const newGrandTotal = subTotalProduk + newOngkir + ADMIN_FEE;

            // Update tampilan
            document.getElementById('ongkir-display').textContent = `Rp ${newOngkir.toLocaleString('id-ID')}`;
            document.getElementById('grand-total-display').textContent = `Rp ${newGrandTotal.toLocaleString('id-ID')}`;
        });
    });
}


/**
 * Fungsi Helper untuk mengupdate total saat pilihan ongkir berubah
 */
function addOngkirChangeListener(subTotal) {
    const ADMIN_FEE = 1000; // Definisikan ulang atau ambil dari scope global jika memungkinkan
    
    // Perbarui logika perhitungan total di dalam fungsi ini:
    const newGrandTotal = subTotalProduk + newOngkir + ADMIN_FEE;const radios = document.querySelectorAll('input[name="ongkir"]');
    const ongkirDisplay = document.getElementById('ongkir-display');
    const grandTotalDisplay = document.getElementById('grand-total-display');

    radios.forEach(radio => {
        radio.addEventListener('change', (event) => {
            // Pastikan event.target.value diubah ke integer
            const newOngkir = parseInt(event.target.value); 
            const newGrandTotal = subTotal + newOngkir;

            // Update teks dengan format mata uang
            ongkirDisplay.textContent = `Rp ${newOngkir.toLocaleString('id-ID')}`;
            grandTotalDisplay.textContent = `Rp ${newGrandTotal.toLocaleString('id-ID')}`;
        });
    });
}


/** * Fungsi Helper untuk mengupdate total saat pilihan ongkir berubah (Hanya untuk Single-Vendor)
 */
function addOngkirChangeListener(subTotal) {
    const radios = document.querySelectorAll('input[name="ongkir"]');
    const ongkirDisplay = document.getElementById('ongkir-display');
    const grandTotalDisplay = document.getElementById('grand-total-display');

    radios.forEach(radio => {
        radio.addEventListener('change', (event) => {
            const newOngkir = parseInt(event.target.value);
            const newGrandTotal = subTotal + newOngkir;

            ongkirDisplay.textContent = `Rp ${newOngkir.toLocaleString('id-ID')}`;
            grandTotalDisplay.textContent = `Rp ${newGrandTotal.toLocaleString('id-ID')}`;
        });
    });
}

// FUNGSI BARU: Untuk menghasilkan HTML Rangkuman Biaya
function generateSummaryHTML(subTotal, ongkirCost, adminCost, totalSemua) {
    return `
        <div class="cart-summary">
            <h2>Rangkuman Biaya</h2>
            <table>
                <tr>
                    <td>Sub Total Produk</td>
                    <td class="price-value">Rp ${subTotal.toLocaleString('id-ID')}</td>
                </tr>
                <tr>
                    <td>Ongkos Kirim (${ONGKIR_OPTIONS[selectedOngkir].label})</td>
                    <td class="price-value">Rp ${ongkirCost.toLocaleString('id-ID')}</td>
                </tr>
                <tr>
                    <td>Biaya Admin</td>
                    <td class="price-value">Rp ${adminCost.toLocaleString('id-ID')}</td>
                </tr>
                <tr class="total-row">
                    <td>**TOTAL PEMBAYARAN**</td>
                    <td class="price-value">**Rp ${totalSemua.toLocaleString('id-ID')}**</td>
                </tr>
            </table>
        </div>
    `;
}

// FUNGSI BARU: Mengupdate pilihan ongkir dan merender ulang summary
function updateOngkir(value) {
    selectedOngkir = value;
    // Panggil ulang renderKeranjang untuk menghitung ulang biaya dan merender summary baru
    renderKeranjang(); 
}

// FUNGSI BARU: Mengupdate pilihan pembayaran (untuk simulasi, ini tidak mengubah total)
function updatePayment(value) {
    selectedPayment = value;
    console.log(`Metode pembayaran diubah menjadi: ${value}`);
}

// FUNGSI BARU: Menangani proses checkout (simulasi)
function handleCheckout() {
    const nama = document.getElementById('nama').value;
    const wa = document.getElementById('wa').value;
    const alamat = document.getElementById('alamat').value;
    const catatan = document.getElementById('catatan').value;

    if (!nama || !wa || !alamat) {
        alert("Mohon isi semua kolom Informasi Pengiriman (Nama, No WA, Alamat)!");
        return;
    }

    const ongkirLabel = ONGKIR_OPTIONS[selectedOngkir].label;
    const totalHarga = document.querySelector('.total-row .price-value').textContent;
    
    const konfirmasi = `
        Konfirmasi Pesanan:
        -------------------------
        Nama: ${nama}
        No WA: ${wa}
        Alamat: ${alamat}
        Catatan: ${catatan || '-'}
        -------------------------
        Pilihan Ongkir: ${ongkirLabel}
        Pembayaran: ${selectedPayment.toUpperCase()}
        -------------------------
        TOTAL: ${totalHarga}
    `;

    alert(konfirmasi);
    // Di sini Anda akan menambahkan logika untuk mengirim data ke server
}

// Halaman 3: Rute Lain & 404 (Tidak Berubah)
function renderDefault(message = 'Halaman tidak ditemukan.') {
    document.title = '404 | SPA';
    document.getElementById('app').innerHTML = `
        <div class="not-found">
            <h1>404</h1>
            <h2>${message}</h2>
            <p>Silakan kembali ke <a href="#gerai">Daftar Gerai</a>.</p>
        </div>
    `;
}

// FUNGSI ROUTER UTAMA (DIPERBARUI)
// ... (Bagian router sebelumnya) ...

function router() {
    const path = window.location.hash.slice(1).split('/');
    const route = path[0] || 'gerai';

    switch (route) {
        case 'gerai':
            renderGeraiList();
            break;
        case 'produk':
            const geraiId = path[1]; 
            if (geraiId) {
                renderProdukDetail(geraiId);
            } else {
                renderDefault('ID Gerai tidak valid.');
            }
            break;
        case 'keranjang': // <--- RUTE BARU DITAMBAHKAN
            renderKeranjang(); 
            break;
        case 'about':
             document.title = 'Tentang Aplikasi | SPA';
             document.getElementById('app').innerHTML = '<h2>Tentang Aplikasi</h2><p>Aplikasi ini dibuat murni dengan HTML, CSS, dan JavaScript untuk simulasi routing SPA.</p>';
            break;
        default:
            renderDefault();
            break;
    }
    
    // Pastikan tombol keranjang selalu diperbarui setelah setiap navigasi
    renderCartButton();
}

// ... (Bagian di bawah router) ...

// EKSEKUSI
fetchData().then(() => {
    window.addEventListener('hashchange', router);
    router();
});


// Fungsi untuk mengatur pencarian
function setSearchQuery(query) {
    // 1. Simpan query yang baru
    filterState.searchQuery = query.toLowerCase();

    // 2. Render ulang daftar gerai
    renderGeraiList();
    
    // 3. KEMBALIKAN FOKUS SECARA MANUAL
    
    // Cek apakah kita berada di rute '#gerai' dan pencarian tidak kosong
    // (Penting: Pastikan ID elemen input Anda adalah 'search-input')
    const searchInput = document.getElementById('search-input');
    
    if (searchInput) {
        // Pindahkan kursor ke elemen input
        searchInput.focus(); 
        
        // Pindahkan kursor ke akhir teks (agar tidak selalu di awal)
        const currentQuery = filterState.searchQuery;
        searchInput.setSelectionRange(currentQuery.length, currentQuery.length);
    }
}
// ...

// Fungsi baru untuk membersihkan query pencarian
function clearSearch() {
    filterState.searchQuery = '';
    renderGeraiList();
}

// Fungsi untuk mengatur lokasi (Filter Lokasi)
function setLokasiFilter(lokasi) {
    filterState.lokasi = lokasi;
    renderGeraiList();
}

// Fungsi untuk mengatur jenis makanan (Filter Kategori)
function setJenisFilter(jenis) {
    filterState.jenis = jenis;
    renderGeraiList();
}

function cancelTransaction() {
    if (confirm("Apakah Anda yakin ingin membatalkan transaksi ini? Keranjang akan dikosongkan.")) {
        cart = {}; // Kosongkan keranjang
        activeGeraiId = null; // KUNCI: Reset gerai aktif
        renderCartButton();
        window.location.hash = '#gerai';
    }
}

function removeFromCart(productId) {
    // ... (Logika pengurangan kuantitas) ...

    const totalItemsInCart = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

    if (totalItemsInCart === 0) {
        activeGeraiId = null; // Reset saat keranjang benar-benar kosong
    }

    renderCartButton();
}

// --- Fungsi Helper untuk Mengelola Kuantitas Keranjang ---

function decrementQuantity(productId) {
    if (cart[productId] > 1) {
        cart[productId]--;
    } else {
        // Jika kuantitas 1, hapus item dari keranjang
        delete cart[productId]; 
    }
    
    // Panggil router untuk update tampilan
    router(); 
}

function incrementQuantity(productId) {
    // Menambah kuantitas
    cart[productId] = (cart[productId] || 0) + 1;
    
    // Panggil router untuk update tampilan
    router(); 
}



// --- Modal Helper Functions ---
function openModal() {
    document.getElementById('confirmation-modal').style.display = 'block';
}

function closeModal() {
    document.getElementById('confirmation-modal').style.display = 'none';

    // PENTING: Reset keranjang dan redirect di sini
    cart = {};
    renderCartButton();
    window.location.hash = '#gerai';
}

// Fungsi ini menyimpan wilayah tanpa validasi dan memuat ulang keranjang
function kirimPesananTanpaValidasi() {
    const namaPenerima = document.getElementById('nama-penerima').value;
    const noWa = document.getElementById('no-wa').value; 
    const alamat = document.getElementById('alamat').value;
    const wilayahPembeli = document.getElementById('wilayah-pembeli').value; 

    // Simpan semua data terakhir
    localStorage.setItem('penerimaNama', namaPenerima || '');
    localStorage.setItem('penerimaNoWa', noWa || '');
    localStorage.setItem('penerimaAlamat', alamat || '');
    localStorage.setItem('penerimaWilayah', wilayahPembeli || ''); 
    
    // Muat ulang halaman untuk memperbarui ongkir otomatis
    router();
}


// Fungsi ini melakukan validasi penuh sebelum mengirim pesanan
function kirimPesanan() {
    const namaPenerima = document.getElementById('nama-penerima').value;
    const noWa = document.getElementById('no-wa').value; 
    const alamat = document.getElementById('alamat').value;
    const wilayahPembeli = document.getElementById('wilayah-pembeli').value; 
    
    // Validasi Kolom Wajib (termasuk Wilayah Pembeli)
    if (!namaPenerima || !noWa || !alamat || !wilayahPembeli) {
        alert("Kolom Nama Lengkap, Nomor WhatsApp, Alamat Lengkap, dan Wilayah wajib diisi sebelum mengirim pesanan.");
        return;
    }

    // Simpan data terakhir yang valid
    localStorage.setItem('penerimaNama', namaPenerima);
    localStorage.setItem('penerimaNoWa', noWa);
    localStorage.setItem('penerimaAlamat', alamat);
    localStorage.setItem('penerimaWilayah', wilayahPembeli); 
    
    openModal();
}


// --- Fungsi Kunci: Mengirim Pesanan dan Menyimpan Data Penerima (Dengan Validasi Penuh) ---
function kirimPesanan() {
    // 1. Ambil data pelanggan untuk validasi
    const namaPenerima = document.getElementById('nama-penerima').value;
    const noWa = document.getElementById('no-wa').value; 
    const alamat = document.getElementById('alamat').value;
    const wilayahPembeli = document.getElementById('wilayah-pembeli').value; // Ambil nilai baru
    
    // Validasi Kolom Wajib (Sekarang termasuk Wilayah Pembeli)
    if (!namaPenerima || !noWa || !alamat || !wilayahPembeli) {
        alert("Kolom Nama Lengkap, Nomor WhatsApp, Alamat Lengkap, dan Wilayah wajib diisi sebelum mengirim pesanan.");
        return;
    }

    // 2. SIMPAN DATA WAJIB KE LOCALSTORAGE
    // Simpan semua data terakhir yang valid
    localStorage.setItem('penerimaNama', namaPenerima);
    localStorage.setItem('penerimaNoWa', noWa);
    localStorage.setItem('penerimaAlamat', alamat);
    localStorage.setItem('penerimaWilayah', wilayahPembeli); // Simpan Wilayah Pembeli
    
    // 3. Tampilkan popup (modal)
    openModal();
}

// Menangani klik pada kartu wilayah baru
function selectPembeliWilayah(wilayahId) {
    localStorage.setItem('penerimaWilayah', wilayahId);
    renderKeranjang(); // Muat ulang keranjang untuk update ongkir
}

// Tambahkan fungsi helper ini di app.js
function updateWilayahFromRadio(wilayahId) {
    // Update nilai elemen hidden input (yang dicari oleh fungsi kirimPesanan)
    document.getElementById('wilayah-pembeli').value = wilayahId;

    // Panggil fungsi yang sudah ada untuk menyimpan data dan update ongkir
    kirimPesananTanpaValidasi();
}

// --- TAMBAHKAN FUNGSI INI DI BAGIAN BAWAH FILE app.js ANDA ---
function updateWilayahFromRadio(wilayahId) {
    // 1. Set nilai ke hidden input (untuk validasi & logika ongkir yang sudah ada)
    document.getElementById('wilayah-pembeli').value = wilayahId;
    
    // 2. Muat ulang halaman untuk memperbarui ongkir otomatis
    // (Asumsi kirimPesananTanpaValidasi() hanya memanggil router() setelah menyimpan)
    kirimPesananTanpaValidasi(); 
}

// --- MODIFIKASI FUNGSI renderKeranjang() ---
// Ganti bagian rendering elemen <select> lama di renderKeranjang() Anda dengan kode di bawah ini:

// Pisahkan Wilayah (Asumsi ZONA_ONGKIR.WILAYAH sudah ada di kode Anda)
const wilayahTier1 = ZONA_ONGKIR.WILAYAH.filter(w => w.tier === 1); 
const wilayahLain = ZONA_ONGKIR.WILAYAH.filter(w => w.tier !== 1); 



// --- FUNGSI BARU UNTUK FORMAT OTOMATIS WHATSAPP ---

function formatWhatsAppInput(inputElement) {
    let value = inputElement.value;

    // 1. Logic: Jika input dimulai dengan '0'
    if (value.length > 0 && value.startsWith('0')) {
        // Ganti '0' pertama dengan '62'
        // Contoh: '0812...' akan menjadi '62812...'
        inputElement.value = '62' + value.substring(1);
        return;
    }
    
    // 2. Opsional: Jika pengguna mengetik '+62', hapus '+' untuk konsistensi
    if (value.startsWith('+62')) {
        // Ganti '+62' dengan '62'
        inputElement.value = value.substring(1); 
    }
}