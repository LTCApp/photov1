class RealProductManager {
    constructor() {
        this.products = this.loadProducts();
        this.initializeElements();
        this.attachEventListeners();
        this.updateStats();
        this.renderProducts();
    }

    initializeElements() {
        this.barcodeInput = document.getElementById('barcodeInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.cameraBtn = document.getElementById('cameraBtn');
        this.cameraSection = document.getElementById('cameraSection');
        this.video = document.getElementById('video');
        this.stopCameraBtn = document.getElementById('stopCamera');
        this.loadingSection = document.getElementById('loadingSection');
        this.searchResults = document.getElementById('searchResults');
        this.resultsContainer = document.getElementById('resultsContainer');
        this.productsContainer = document.getElementById('productsContainer');
        this.totalProducts = document.getElementById('totalProducts');
        this.todayAdded = document.getElementById('todayAdded');
    }

    attachEventListeners() {
        this.searchBtn.addEventListener('click', () => this.searchProduct());
        this.cameraBtn.addEventListener('click', () => this.toggleCamera());
        this.stopCameraBtn.addEventListener('click', () => this.stopCamera());
        this.barcodeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchProduct();
            }
        });
    }

    async searchProduct() {
        const barcode = this.barcodeInput.value.trim();
        if (!barcode) {
            this.showMessage('يرجى إدخال رقم الباركود', 'error');
            return;
        }

        // التحقق من وجود المنتج مسبقاً
        if (this.products.find(p => p.barcode === barcode)) {
            this.showMessage('هذا المنتج موجود بالفعل في القائمة', 'error');
            return;
        }

        this.showLoading(true);
        this.hideSearchResults();

        try {
            // البحث الحقيقي في قواعد البيانات والمواقع
            const searchResults = await this.searchRealProductData(barcode);
            this.displaySearchResults(searchResults);
        } catch (error) {
            console.error('خطأ في البحث:', error);
            this.showMessage('حدث خطأ أثناء البحث عن المنتج', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async searchRealProductData(barcode) {
        const results = [];
        
        try {
            // البحث في قاعدة بيانات الأغذية المفتوحة
            const openFoodFactsResult = await this.searchOpenFoodFacts(barcode);
            if (openFoodFactsResult) {
                results.push(openFoodFactsResult);
            }

            // البحث في مواقع التسوق العربية
            const ecommerceResults = await this.searchEcommerceStores(barcode);
            results.push(...ecommerceResults);

            // البحث العام على الويب
            const webResults = await this.searchWebForProduct(barcode);
            results.push(...webResults);

        } catch (error) {
            console.error('خطأ في جلب البيانات:', error);
        }

        return results.filter(result => result !== null);
    }

    async searchOpenFoodFacts(barcode) {
        try {
            const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
            const data = await response.json();
            
            if (data.status === 1 && data.product) {
                const product = data.product;
                return {
                    id: Date.now(),
                    name: product.product_name_ar || product.product_name || 'منتج غير محدد',
                    barcode: barcode,
                    price: 'غير محدد',
                    image: product.image_url || product.image_front_url || this.generatePlaceholderImage(),
                    store: 'Open Food Facts',
                    storeUrl: 'openfoodfacts.org',
                    storeColor: '#52b788',
                    description: product.ingredients_text_ar || product.ingredients_text || 'لا توجد معلومات متاحة',
                    category: product.categories || 'غير محدد',
                    brand: product.brands || 'غير محدد',
                    source: 'openfoodfacts'
                };
            }
        } catch (error) {
            console.error('خطأ في Open Food Facts:', error);
        }
        return null;
    }

    async searchEcommerceStores(barcode) {
        const results = [];
        const stores = [
            { name: 'طلبات', domain: 'talabat.com', color: '#ff6b35' },
            { name: 'انستاشوب', domain: 'instashop.ae', color: '#00d4aa' },
            { name: 'نون', domain: 'noon.com', color: '#ffe500' },
            { name: 'امازون', domain: 'amazon.ae', color: '#ff9900' }
        ];

        for (const store of stores) {
            try {
                const result = await this.searchStoreForBarcode(barcode, store);
                if (result) {
                    results.push(result);
                }
            } catch (error) {
                console.error(`خطأ في البحث في ${store.name}:`, error);
            }
        }

        return results;
    }

    async searchStoreForBarcode(barcode, store) {
        try {
            // البحث في Google عن المنتج في المتجر المحدد
            const searchQuery = `site:${store.domain} ${barcode}`;
            const searchResults = await this.performWebSearch(searchQuery);
            
            if (searchResults && searchResults.length > 0) {
                const firstResult = searchResults[0];
                
                // محاولة استخراج معلومات المنتج من النتيجة
                const productInfo = await this.extractProductInfo(firstResult.url);
                
                return {
                    id: Date.now() + Math.random(),
                    name: productInfo.name || firstResult.title,
                    barcode: barcode,
                    price: productInfo.price || 'غير محدد',
                    image: productInfo.image || this.generatePlaceholderImage(),
                    store: store.name,
                    storeUrl: store.domain,
                    storeColor: store.color,
                    description: productInfo.description || firstResult.snippet,
                    source: 'ecommerce'
                };
            }
        } catch (error) {
            console.error(`خطأ في البحث في ${store.name}:`, error);
        }
        return null;
    }

    async searchWebForProduct(barcode) {
        try {
            const searchQuery = `"${barcode}" منتج سعر`;
            const searchResults = await this.performWebSearch(searchQuery);
            
            if (searchResults && searchResults.length > 0) {
                const result = searchResults[0];
                
                return {
                    id: Date.now() + Math.random() * 1000,
                    name: this.extractProductNameFromTitle(result.title),
                    barcode: barcode,
                    price: this.extractPriceFromSnippet(result.snippet),
                    image: await this.findProductImage(barcode),
                    store: 'نتائج الويب',
                    storeUrl: 'google.com',
                    storeColor: '#4285f4',
                    description: result.snippet,
                    source: 'web'
                };
            }
        } catch (error) {
            console.error('خطأ في البحث على الويب:', error);
        }
        return null;
    }

    async performWebSearch(query) {
        // هذه دالة مساعدة للبحث على الويب
        // في التطبيق الحقيقي، ستحتاج إلى API key لـ Google Search
        try {
            const encodedQuery = encodeURIComponent(query);
            // استخدام محرك بحث بديل أو API محدد
            const response = await fetch(`/api/search?q=${encodedQuery}`);
            const data = await response.json();
            return data.results || [];
        } catch (error) {
            console.error('خطأ في البحث:', error);
            return [];
        }
    }

    async extractProductInfo(url) {
        try {
            // استخراج معلومات المنتج من صفحة المتجر
            const response = await fetch(`/api/extract-product?url=${encodeURIComponent(url)}`);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('خطأ في استخراج معلومات المنتج:', error);
            return {};
        }
    }

    async findProductImage(barcode) {
        try {
            // البحث عن صورة المنتج باستخدام Google Images
            const imageSearchQuery = `barcode ${barcode} product`;
            const response = await fetch(`/api/image-search?q=${encodeURIComponent(imageSearchQuery)}`);
            const data = await response.json();
            
            if (data.images && data.images.length > 0) {
                return data.images[0].url;
            }
        } catch (error) {
            console.error('خطأ في البحث عن الصورة:', error);
        }
        
        return this.generatePlaceholderImage();
    }

    extractProductNameFromTitle(title) {
        // استخراج اسم المنتج من العنوان
        const cleanTitle = title.replace(/[|\-–—]/g, ' ').trim();
        const words = cleanTitle.split(' ');
        return words.slice(0, 6).join(' '); // أول 6 كلمات
    }

    extractPriceFromSnippet(snippet) {
        // استخراج السعر من النص
        const pricePatterns = [
            /(\d+(?:\.\d{2})?)\s*ريال/g,
            /(\d+(?:\.\d{2})?)\s*ر\.س/g,
            /(\d+(?:\.\d{2})?)\s*درهم/g,
            /(\d+(?:\.\d{2})?)\s*د\.إ/g
        ];

        for (const pattern of pricePatterns) {
            const match = snippet.match(pattern);
            if (match) {
                return match[0];
            }
        }

        return 'غير محدد';
    }

    generatePlaceholderImage() {
        // توليد صورة افتراضية
        const colors = ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        return `data:image/svg+xml,${encodeURIComponent(`
            <svg width="300" height="300" xmlns="http://www.w3.org/2000/svg">
                <rect width="300" height="300" fill="${color}"/>
                <text x="150" y="150" font-family="Arial" font-size="24" fill="white" text-anchor="middle" dominant-baseline="middle">لا توجد صورة</text>
            </svg>
        `)}`;
    }

    displaySearchResults(results) {
        if (results.length === 0) {
            this.showMessage('لم يتم العثور على معلومات حقيقية للمنتج', 'error');
            return;
        }

        this.resultsContainer.innerHTML = '';
        
        results.forEach(result => {
            const resultCard = this.createResultCard(result);
            this.resultsContainer.appendChild(resultCard);
        });

        this.showSearchResults();
    }

    createResultCard(result) {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.innerHTML = `
            <div class="product-source" style="background: ${result.storeColor}">
                ${result.store}
            </div>
            <div class="product-image">
                <img src="${result.image}" alt="${result.name}" 
                     onerror="this.src='${this.generatePlaceholderImage()}'">
            </div>
            <div class="product-info">
                <h3>${result.name}</h3>
                <p><i class="fas fa-tag"></i> ${result.price}</p>
                <p><i class="fas fa-store"></i> ${result.store}</p>
                ${result.brand ? `<p><i class="fas fa-certificate"></i> ${result.brand}</p>` : ''}
                ${result.category ? `<p><i class="fas fa-list"></i> ${result.category}</p>` : ''}
                <p><i class="fas fa-info-circle"></i> ${result.description}</p>
                <span class="product-barcode">${result.barcode}</span>
            </div>
            <button class="add-product-btn" data-product-id="${result.id}">
                <i class="fas fa-plus"></i> إضافة إلى المنتجات
            </button>
        `;
        
        // إضافة event listener للزر
        const addBtn = card.querySelector('.add-product-btn');
        addBtn.addEventListener('click', () => {
            this.addProduct(result);
        });
        
        return card;
    }

    addProduct(productData) {
        const product = {
            id: Date.now(),
            name: productData.name,
            barcode: productData.barcode,
            price: productData.price,
            image: productData.image,
            store: productData.store,
            storeUrl: productData.storeUrl,
            description: productData.description,
            brand: productData.brand || '',
            category: productData.category || '',
            source: productData.source,
            dateAdded: new Date().toISOString()
        };

        this.products.push(product);
        this.saveProducts();
        this.renderProducts();
        this.updateStats();
        this.hideSearchResults();
        this.barcodeInput.value = '';
        
        this.showMessage('تم إضافة المنتج الحقيقي بنجاح!', 'success');
    }

    removeProduct(productId) {
        this.products = this.products.filter(p => p.id !== productId);
        this.saveProducts();
        this.renderProducts();
        this.updateStats();
        this.showMessage('تم حذف المنتج', 'success');
    }

    renderProducts() {
        this.productsContainer.innerHTML = '';
        
        if (this.products.length === 0) {
            this.productsContainer.innerHTML = `
                <div style="text-align: center; padding: 50px; color: #718096; grid-column: 1 / -1;">
                    <i class="fas fa-box-open" style="font-size: 4em; margin-bottom: 20px;"></i>
                    <h3>لا توجد منتجات بعد</h3>
                    <p>ابدأ بإضافة منتجات حقيقية باستخدام الباركود</p>
                </div>
            `;
            return;
        }

        this.products.forEach(product => {
            const productCard = this.createProductCard(product);
            this.productsContainer.appendChild(productCard);
        });
    }

    createProductCard(product) {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="product-source" style="background: ${this.getSourceColor(product.source)}">
                ${product.store}
            </div>
            <button class="remove-product-btn" data-product-id="${product.id}">
                <i class="fas fa-times"></i>
            </button>
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}" 
                     onerror="this.src='${this.generatePlaceholderImage()}'">
            </div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <p><i class="fas fa-tag"></i> ${product.price}</p>
                <p><i class="fas fa-store"></i> ${product.store}</p>
                ${product.brand ? `<p><i class="fas fa-certificate"></i> ${product.brand}</p>` : ''}
                ${product.category ? `<p><i class="fas fa-list"></i> ${product.category}</p>` : ''}
                <p><i class="fas fa-calendar"></i> ${this.formatDate(product.dateAdded)}</p>
                <span class="product-barcode">${product.barcode}</span>
            </div>
        `;
        
        // إضافة event listener لزر الحذف
        const removeBtn = card.querySelector('.remove-product-btn');
        removeBtn.addEventListener('click', () => {
            this.removeProduct(product.id);
        });
        
        return card;
    }

    getSourceColor(source) {
        const colors = {
            'openfoodfacts': '#52b788',
            'ecommerce': '#ff6b35',
            'web': '#4285f4'
        };
        return colors[source] || '#48bb78';
    }

    // باقي الدوال تبقى كما هي...
    async toggleCamera() {
        if (this.cameraSection.classList.contains('hidden')) {
            await this.startCamera();
        } else {
            this.stopCamera();
        }
    }

    async startCamera() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });
            this.video.srcObject = stream;
            this.cameraSection.classList.remove('hidden');
            this.cameraBtn.innerHTML = '<i class="fas fa-camera-slash"></i> إيقاف';
            
            this.initBarcodeScanner();
        } catch (error) {
            this.showMessage('لا يمكن الوصول إلى الكاميرا', 'error');
        }
    }

    stopCamera() {
        if (this.video.srcObject) {
            this.video.srcObject.getTracks().forEach(track => track.stop());
            this.video.srcObject = null;
        }
        this.cameraSection.classList.add('hidden');
        this.cameraBtn.innerHTML = '<i class="fas fa-camera"></i> كاميرا';
        
        if (window.Quagga) {
            Quagga.stop();
        }
    }

    initBarcodeScanner() {
        if (window.Quagga) {
            Quagga.init({
                inputStream: {
                    name: "Live",
                    type: "LiveStream",
                    target: this.video,
                    constraints: {
                        width: 640,
                        height: 480,
                        facingMode: "environment"
                    }
                },
                decoder: {
                    readers: ["code_128_reader", "ean_reader", "ean_8_reader", "code_39_reader"]
                },
                locate: true
            }, (err) => {
                if (err) {
                    console.log('خطأ في تشغيل قارئ الباركود:', err);
                    this.showMessage('حدث خطأ في تشغيل قارئ الباركود', 'error');
                    return;
                }
                Quagga.start();
            });

            Quagga.onDetected((data) => {
                const barcode = data.codeResult.code;
                if (barcode && barcode.length >= 8) {
                    this.barcodeInput.value = barcode;
                    this.stopCamera();
                    this.searchProduct();
                }
            });
        } else {
            this.showMessage('مكتبة قراءة الباركود غير متاحة', 'error');
        }
    }

    updateStats() {
        this.totalProducts.textContent = this.products.length;
        
        const today = new Date().toDateString();
        const todayCount = this.products.filter(p => 
            new Date(p.dateAdded).toDateString() === today
        ).length;
        this.todayAdded.textContent = todayCount;
    }

    showLoading(show) {
        if (show) {
            this.loadingSection.classList.remove('hidden');
        } else {
            this.loadingSection.classList.add('hidden');
        }
    }

    showSearchResults() {
        this.searchResults.classList.remove('hidden');
    }

    hideSearchResults() {
        this.searchResults.classList.add('hidden');
    }

    showMessage(message, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `${type}-message`;
        messageDiv.textContent = message;
        
        const container = document.querySelector('.container');
        container.insertBefore(messageDiv, container.firstChild);
        
        setTimeout(() => {
            messageDiv.remove();
        }, 3000);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('ar-SA', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    saveProducts() {
        localStorage.setItem('realProducts', JSON.stringify(this.products));
    }

    loadProducts() {
        const saved = localStorage.getItem('realProducts');
        return saved ? JSON.parse(saved) : [];
    }
}

// تشغيل النظام المحسن
const realProductManager = new RealProductManager();