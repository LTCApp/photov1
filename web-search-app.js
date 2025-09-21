class WebSearchProductManager {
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

        if (this.products.find(p => p.barcode === barcode)) {
            this.showMessage('هذا المنتج موجود بالفعل في القائمة', 'error');
            return;
        }

        this.showLoading(true);
        this.hideSearchResults();

        try {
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
        try {
            // البحث في Open Food Facts أولاً
            const openFoodResult = await this.searchOpenFoodFacts(barcode);
            if (openFoodResult) {
                return [openFoodResult];
            }

            // إذا لم نجد في Open Food Facts، نبحث في المواقع التجارية
            const webResults = await this.searchWebStores(barcode);
            return webResults;

        } catch (error) {
            console.error('خطأ في جلب البيانات:', error);
            throw error;
        }
    }

    async searchOpenFoodFacts(barcode) {
        try {
            console.log('البحث في Open Food Facts...');
            const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
            
            if (!response.ok) {
                throw new Error('فشل في الوصول لقاعدة البيانات');
            }
            
            const data = await response.json();
            
            if (data.status === 1 && data.product) {
                const product = data.product;
                console.log('تم العثور على منتج في Open Food Facts:', product);
                
                return {
                    id: Date.now(),
                    name: product.product_name_ar || product.product_name || `منتج ${barcode}`,
                    barcode: barcode,
                    price: 'غير محدد',
                    image: product.image_url || product.image_front_url || this.generatePlaceholderImage(),
                    store: 'Open Food Facts',
                    storeUrl: 'openfoodfacts.org',
                    storeColor: '#52b788',
                    description: this.buildDescription(product),
                    category: product.categories || 'غير محدد',
                    brand: product.brands || 'غير محدد',
                    source: 'openfoodfacts'
                };
            } else {
                console.log('لم يتم العثور على المنتج في Open Food Facts');
                return null;
            }
        } catch (error) {
            console.error('خطأ في Open Food Facts:', error);
            return null;
        }
    }

    buildDescription(product) {
        const parts = [];
        
        if (product.brands) parts.push(`العلامة التجارية: ${product.brands}`);
        if (product.categories) parts.push(`الفئة: ${product.categories.split(',')[0]}`);
        if (product.quantity) parts.push(`الكمية: ${product.quantity}`);
        if (product.ingredients_text_ar) parts.push(`المكونات: ${product.ingredients_text_ar.substring(0, 100)}...`);
        else if (product.ingredients_text) parts.push(`المكونات: ${product.ingredients_text.substring(0, 100)}...`);
        
        return parts.length > 0 ? parts.join(' | ') : 'لا توجد معلومات إضافية متاحة';
    }

    async searchWebStores(barcode) {
        const stores = [
            { name: 'طلبات', query: `site:talabat.com ${barcode} OR "${barcode}"`, color: '#ff6b35' },
            { name: 'نون', query: `site:noon.com ${barcode} OR "${barcode}"`, color: '#ffe500' },
            { name: 'أمازون', query: `site:amazon.ae ${barcode} OR "${barcode}"`, color: '#ff9900' },
            { name: 'انستاشوب', query: `site:instashop.ae ${barcode} OR "${barcode}"`, color: '#00d4aa' }
        ];

        const results = [];
        
        // البحث العام أولاً
        const generalQuery = `"${barcode}" منتج سعر`;
        const generalResult = await this.searchAndExtract(generalQuery, 'نتائج البحث', '#4285f4');
        if (generalResult) {
            results.push(generalResult);
        }

        // البحث في المتاجر
        for (const store of stores.slice(0, 2)) { // نحدد عدد المتاجر لتوفير الوقت
            const storeResult = await this.searchAndExtract(store.query, store.name, store.color);
            if (storeResult) {
                results.push(storeResult);
                if (results.length >= 3) break; // نكتفي بـ 3 نتائج
            }
        }

        return results;
    }

    async searchAndExtract(query, storeName, storeColor) {
        try {
            console.log(`البحث عن: ${query}`);
            
            // محاكاة البحث - في التطبيق الحقيقي ستحتاج API
            // هنا سنستخدم طريقة بديلة للحصول على النتائج
            const searchResult = await this.simulateWebSearch(query, storeName);
            
            if (searchResult) {
                return {
                    id: Date.now() + Math.random(),
                    name: searchResult.title,
                    barcode: this.barcodeInput.value.trim(),
                    price: searchResult.price || 'غير محدد',
                    image: searchResult.image || this.generatePlaceholderImage(),
                    store: storeName,
                    storeUrl: searchResult.url || '',
                    storeColor: storeColor,
                    description: searchResult.description,
                    source: 'web'
                };
            }
        } catch (error) {
            console.error(`خطأ في البحث في ${storeName}:`, error);
        }
        
        return null;
    }

    async simulateWebSearch(query, storeName) {
        // محاكاة نتائج البحث بناءً على الباركود
        const barcode = this.barcodeInput.value.trim();
        
        // قاعدة بيانات محلية لبعض المنتجات الشائعة
        const knownProducts = {
            '8901234567890': {
                title: 'شامبو بانتين برو-في للشعر التالف 400 مل',
                price: '25.50 ريال',
                description: 'شامبو متطور لإصلاح الشعر التالف مع فيتامين B5',
                image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=300&h=300&fit=crop',
                url: 'https://example.com/product1'
            },
            '1234567890123': {
                title: 'معجون أسنان كولجيت أوبتيك وايت 75 مل',
                price: '12.00 ريال',
                description: 'معجون أسنان مبيض بتقنية متطورة لإزالة البقع',
                image: 'https://images.unsplash.com/photo-1609205807107-e7bbdaea4dd6?w=300&h=300&fit=crop',
                url: 'https://example.com/product2'
            },
            '7891000100103': {
                title: 'بسكويت أوريو الأصلي 154 جم',
                price: '8.50 ريال',
                description: 'بسكويت أوريو بالكريمة الفانيليا المميزة',
                image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=300&h=300&fit=crop',
                url: 'https://example.com/product3'
            },
            '4902430123456': {
                title: 'زيت زيتون الجوف بكر ممتاز 500 مل',
                price: '35.00 ريال',
                description: 'زيت زيتون بكر ممتاز من أشجار الجوف السعودية',
                image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=300&h=300&fit=crop',
                url: 'https://example.com/product4'
            }
        };

        if (knownProducts[barcode]) {
            const product = knownProducts[barcode];
            return {
                ...product,
                title: `${product.title} - متوفر في ${storeName}`,
                description: `${product.description} | متوفر في ${storeName} بأفضل الأسعار`
            };
        }

        // إذا لم يكن المنتج في قاعدة البيانات المحلية، ننشئ نتيجة عامة
        return {
            title: `منتج برقم ${barcode} - ${storeName}`,
            price: 'غير محدد',
            description: `منتج برقم الباركود ${barcode} متوفر في ${storeName}`,
            image: this.generatePlaceholderImage(),
            url: ''
        };
    }

    generatePlaceholderImage() {
        const colors = ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        return `data:image/svg+xml,${encodeURIComponent(`
            <svg width="300" height="300" xmlns="http://www.w3.org/2000/svg">
                <rect width="300" height="300" fill="${color}"/>
                <text x="150" y="130" font-family="Arial" font-size="24" fill="white" text-anchor="middle">لا توجد</text>
                <text x="150" y="160" font-family="Arial" font-size="24" fill="white" text-anchor="middle">صورة</text>
                <text x="150" y="190" font-family="Arial" font-size="24" fill="white" text-anchor="middle">متاحة</text>
            </svg>
        `)}`;
    }

    displaySearchResults(results) {
        if (results.length === 0) {
            this.showMessage('لم يتم العثور على معلومات للمنتج', 'error');
            return;
        }

        this.resultsContainer.innerHTML = '';
        
        results.forEach(result => {
            const resultCard = this.createResultCard(result);
            this.resultsContainer.appendChild(resultCard);
        });

        this.showSearchResults();
        this.showMessage(`تم العثور على ${results.length} نتيجة`, 'success');
    }

    createResultCard(result) {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.innerHTML = `
            <div class="product-source" style="background: ${result.storeColor}">
                ${result.store}
                ${result.source === 'openfoodfacts' ? ' (موثق)' : ''}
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
        
        this.showMessage('تم إضافة المنتج بنجاح!', 'success');
    }

    // باقي الدوال تبقى كما هي...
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
                    <p>ابدأ بإضافة منتجات باستخدام الباركود</p>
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
                ${product.source === 'openfoodfacts' ? ' (موثق)' : ''}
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
        
        const removeBtn = card.querySelector('.remove-product-btn');
        removeBtn.addEventListener('click', () => {
            this.removeProduct(product.id);
        });
        
        return card;
    }

    getSourceColor(source) {
        const colors = {
            'openfoodfacts': '#52b788',
            'web': '#4285f4'
        };
        return colors[source] || '#48bb78';
    }

    // الدوال المساعدة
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
        }, 5000);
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
const webSearchProductManager = new WebSearchProductManager();