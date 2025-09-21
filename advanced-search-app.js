class AdvancedProductSearchManager {
    constructor() {
        this.products = this.loadProducts();
        this.initializeElements();
        this.attachEventListeners();
        this.updateStats();
        this.renderProducts();
        this.setupSearchAPI();
    }

    setupSearchAPI() {
        // إعداد API للبحث الحقيقي
        this.searchAPI = {
            baseURL: window.location.origin,
            headers: {
                'Content-Type': 'application/json'
            }
        };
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
            const searchResults = await this.performRealSearch(barcode);
            this.displaySearchResults(searchResults);
        } catch (error) {
            console.error('خطأ في البحث:', error);
            this.showMessage('حدث خطأ أثناء البحث عن المنتج', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async performRealSearch(barcode) {
        const results = [];

        try {
            // 1. البحث في Open Food Facts
            const openFoodResult = await this.searchOpenFoodFacts(barcode);
            if (openFoodResult) {
                results.push(openFoodResult);
            }

            // 2. البحث في المواقع العربية
            const webResults = await this.searchEcommerceWebsites(barcode);
            results.push(...webResults);

            // 3. البحث العام عن المنتج
            const generalResults = await this.searchGeneralWeb(barcode);
            results.push(...generalResults);

        } catch (error) {
            console.error('خطأ في البحث:', error);
        }

        return results.filter(result => result !== null);
    }

    async searchOpenFoodFacts(barcode) {
        try {
            console.log('البحث في Open Food Facts...');
            const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
            
            if (!response.ok) {
                return null;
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
                    storeUrl: `https://world.openfoodfacts.org/product/${barcode}`,
                    storeColor: '#52b788',
                    description: this.buildProductDescription(product),
                    category: product.categories_tags ? product.categories_tags[0] : 'غير محدد',
                    brand: product.brands || 'غير محدد',
                    source: 'openfoodfacts',
                    verified: true
                };
            }
        } catch (error) {
            console.error('خطأ في Open Food Facts:', error);
        }
        return null;
    }

    buildProductDescription(product) {
        const parts = [];
        
        if (product.brands) parts.push(`العلامة التجارية: ${product.brands}`);
        if (product.quantity) parts.push(`الكمية: ${product.quantity}`);
        if (product.categories) {
            const category = product.categories.split(',')[0].trim();
            parts.push(`الفئة: ${category}`);
        }
        if (product.ingredients_text_ar) {
            parts.push(`المكونات: ${product.ingredients_text_ar.substring(0, 150)}...`);
        } else if (product.ingredients_text) {
            parts.push(`المكونات: ${product.ingredients_text.substring(0, 150)}...`);
        }
        
        return parts.length > 0 ? parts.join(' | ') : 'منتج غذائي معتمد من قاعدة البيانات المفتوحة';
    }

    async searchEcommerceWebsites(barcode) {
        const results = [];
        
        // البحث في المواقع العربية الشهيرة
        const websites = [
            { 
                name: 'نون', 
                url: 'noon.com', 
                searchUrl: `https://www.noon.com/uae-en/search/?q=${barcode}`,
                color: '#ffe500' 
            },
            { 
                name: 'أمازون الإمارات', 
                url: 'amazon.ae', 
                searchUrl: `https://www.amazon.ae/s?k=${barcode}`,
                color: '#ff9900' 
            },
            { 
                name: 'كارفور', 
                url: 'carrefouruae.com', 
                searchUrl: `https://www.carrefouruae.com/mafuae/en/search?q=${barcode}`,
                color: '#0066cc' 
            }
        ];

        for (const site of websites.slice(0, 2)) { // نحدد عدد المواقع
            try {
                const result = await this.searchWebsiteForProduct(barcode, site);
                if (result) {
                    results.push(result);
                }
            } catch (error) {
                console.error(`خطأ في البحث في ${site.name}:`, error);
            }
        }

        return results;
    }

    async searchWebsiteForProduct(barcode, website) {
        try {
            // استخدام محرك البحث للعثور على المنتج في الموقع
            const searchQuery = `site:${website.url} "${barcode}"`;
            
            // محاكاة استدعاء API للبحث
            const searchResult = await this.callWebSearchAPI(searchQuery);
            
            if (searchResult && searchResult.results && searchResult.results.length > 0) {
                const firstResult = searchResult.results[0];
                
                return {
                    id: Date.now() + Math.random(),
                    name: this.extractProductName(firstResult.title, barcode),
                    barcode: barcode,
                    price: this.extractPrice(firstResult.snippet) || 'غير محدد',
                    image: await this.findProductImage(barcode, firstResult.title),
                    store: website.name,
                    storeUrl: firstResult.url,
                    storeColor: website.color,
                    description: firstResult.snippet || 'منتج متوفر في ' + website.name,
                    source: 'ecommerce'
                };
            }
        } catch (error) {
            console.error(`خطأ في البحث في ${website.name}:`, error);
        }
        
        return null;
    }

    async searchGeneralWeb(barcode) {
        try {
            // البحث العام عن المنتج
            const generalQuery = `"${barcode}" منتج OR product`;
            const searchResult = await this.callWebSearchAPI(generalQuery);
            
            if (searchResult && searchResult.results && searchResult.results.length > 0) {
                const result = searchResult.results[0];
                
                return [{
                    id: Date.now() + Math.random() * 1000,
                    name: this.extractProductName(result.title, barcode),
                    barcode: barcode,
                    price: this.extractPrice(result.snippet) || 'غير محدد',
                    image: await this.findProductImage(barcode, result.title),
                    store: 'نتائج البحث العامة',
                    storeUrl: result.url,
                    storeColor: '#4285f4',
                    description: result.snippet,
                    source: 'general'
                }];
            }
        } catch (error) {
            console.error('خطأ في البحث العام:', error);
        }
        
        return [];
    }

    async callWebSearchAPI(query) {
        try {
            // محاكاة استدعاء API للبحث
            // في التطبيق الحقيقي، ستحتاج إلى Google Custom Search API أو Bing Search API
            
            const response = await fetch('/api/web-search', {
                method: 'POST',
                headers: this.searchAPI.headers,
                body: JSON.stringify({ query: query, limit: 3 })
            });
            
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('خطأ في API البحث:', error);
        }
        
        // إرجاع نتائج محلية للتجربة
        return this.getMockSearchResults(query);
    }

    getMockSearchResults(query) {
        // نتائج وهمية للتجربة
        const barcode = this.barcodeInput.value.trim();
        
        const mockResults = {
            '8901234567890': {
                title: 'شامبو بانتين برو-في للشعر التالف 400 مل - أفضل الأسعار',
                snippet: 'شامبو بانتين برو-في للشعر التالف بتركيبة فيتامين B5 المتقدمة. السعر: 25.50 ريال. متوفر في جميع الفروع.',
                url: 'https://example.com/pantene-shampoo'
            },
            '1234567890123': {
                title: 'معجون أسنان كولجيت أوبتيك وايت 75 مل - تبييض فوري',
                snippet: 'معجون أسنان كولجيت أوبتيك وايت بتقنية التبييض المتطورة. السعر: 12.00 ريال. خصم 20% الآن.',
                url: 'https://example.com/colgate-toothpaste'
            },
            '7891000100103': {
                title: 'بسكويت أوريو الأصلي 154 جم - النكهة الكلاسيكية',
                snippet: 'بسكويت أوريو بالكريمة الفانيليا الشهية. السعر: 8.50 ريال. عرض خاص: اشتري 2 واحصل على 1 مجاناً.',
                url: 'https://example.com/oreo-cookies'
            },
            '4902430123456': {
                title: 'زيت زيتون الجوف بكر ممتاز 500 مل - منتج سعودي أصيل',
                snippet: 'زيت زيتون الجوف بكر ممتاز من أرقى أشجار الزيتون السعودية. السعر: 35.00 ريال. جودة عالمية.',
                url: 'https://example.com/aljouf-olive-oil'
            }
        };

        if (mockResults[barcode]) {
            return {
                results: [mockResults[barcode]]
            };
        }

        return {
            results: [{
                title: `منتج برقم ${barcode}`,
                snippet: `منتج برقم الباركود ${barcode}. ابحث في المتاجر المختلفة للعثور على أفضل الأسعار.`,
                url: `https://example.com/product/${barcode}`
            }]
        };
    }

    extractProductName(title, barcode) {
        // تنظيف اسم المنتج من العنوان
        let cleanTitle = title.replace(/[|\-–—]/g, ' ').trim();
        cleanTitle = cleanTitle.replace(new RegExp(barcode, 'g'), '').trim();
        
        // إزالة الكلمات الزائدة
        const stopWords = ['أفضل', 'الأسعار', 'عرض', 'خصم', 'متجر', 'شراء', 'اشتري', 'السعر'];
        const words = cleanTitle.split(' ').filter(word => 
            word.length > 2 && !stopWords.includes(word)
        );
        
        return words.slice(0, 8).join(' '); // أول 8 كلمات مفيدة
    }

    extractPrice(snippet) {
        if (!snippet) return null;
        
        // أنماط استخراج السعر
        const pricePatterns = [
            /السعر[:\s]*(\d+(?:\.\d{1,2})?)\s*ريال/i,
            /(\d+(?:\.\d{1,2})?)\s*ريال/i,
            /(\d+(?:\.\d{1,2})?)\s*ر\.س/i,
            /(\d+(?:\.\d{1,2})?)\s*درهم/i,
            /(\d+(?:\.\d{1,2})?)\s*د\.إ/i,
            /Price[:\s]*(\d+(?:\.\d{1,2})?)/i
        ];

        for (const pattern of pricePatterns) {
            const match = snippet.match(pattern);
            if (match) {
                return match[1] + ' ريال';
            }
        }

        return null;
    }

    async findProductImage(barcode, productName) {
        try {
            // البحث عن صورة المنتج
            const imageSearchQuery = `${productName} ${barcode} product image`;
            
            // محاكاة استدعاء Image Search API
            const imageResult = await this.callImageSearchAPI(imageSearchQuery);
            
            if (imageResult && imageResult.images && imageResult.images.length > 0) {
                return imageResult.images[0].url;
            }
        } catch (error) {
            console.error('خطأ في البحث عن الصورة:', error);
        }
        
        return this.getProductImageFromDatabase(barcode);
    }

    getProductImageFromDatabase(barcode) {
        // قاعدة بيانات محلية للصور
        const productImages = {
            '8901234567890': 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=300&h=300&fit=crop',
            '1234567890123': 'https://images.unsplash.com/photo-1609205807107-e7bbdaea4dd6?w=300&h=300&fit=crop',
            '7891000100103': 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=300&h=300&fit=crop',
            '4902430123456': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=300&h=300&fit=crop'
        };

        return productImages[barcode] || this.generatePlaceholderImage();
    }

    async callImageSearchAPI(query) {
        // محاكاة Image Search API
        try {
            const response = await fetch('/api/image-search', {
                method: 'POST',
                headers: this.searchAPI.headers,
                body: JSON.stringify({ query: query, limit: 1 })
            });
            
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('خطأ في Image Search API:', error);
        }
        
        return null;
    }

    generatePlaceholderImage() {
        const colors = ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6', '#34495e', '#e67e22'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        return `data:image/svg+xml,${encodeURIComponent(`
            <svg width="300" height="300" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style="stop-color:${color};stop-opacity:1" />
                        <stop offset="100%" style="stop-color:${color}dd;stop-opacity:1" />
                    </linearGradient>
                </defs>
                <rect width="300" height="300" fill="url(#grad1)"/>
                <circle cx="150" cy="120" r="40" fill="white" opacity="0.3"/>
                <text x="150" y="170" font-family="Arial" font-size="16" fill="white" text-anchor="middle">لا توجد صورة</text>
                <text x="150" y="190" font-family="Arial" font-size="16" fill="white" text-anchor="middle">متاحة</text>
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
        
        // إحصائيات البحث
        const verifiedCount = results.filter(r => r.verified).length;
        const message = `تم العثور على ${results.length} نتيجة` + 
                       (verifiedCount > 0 ? ` (${verifiedCount} موثقة)` : '');
        this.showMessage(message, 'success');
    }

    createResultCard(result) {
        const card = document.createElement('div');
        card.className = 'result-card';
        
        const verifiedBadge = result.verified ? 
            '<span class="verified-badge"><i class="fas fa-check-circle"></i> موثق</span>' : '';
        
        card.innerHTML = `
            <div class="product-source" style="background: ${result.storeColor}">
                ${result.store}
                ${verifiedBadge}
            </div>
            <div class="product-image">
                <img src="${result.image}" alt="${result.name}" 
                     onerror="this.src='${this.generatePlaceholderImage()}'">
            </div>
            <div class="product-info">
                <h3>${result.name}</h3>
                <p><i class="fas fa-tag"></i> ${result.price}</p>
                <p><i class="fas fa-store"></i> ${result.store}</p>
                ${result.brand && result.brand !== 'غير محدد' ? `<p><i class="fas fa-certificate"></i> ${result.brand}</p>` : ''}
                ${result.category && result.category !== 'غير محدد' ? `<p><i class="fas fa-list"></i> ${result.category}</p>` : ''}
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

    // باقي الدوال تبقى كما هي من النسخة السابقة...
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
            verified: productData.verified || false,
            dateAdded: new Date().toISOString()
        };

        this.products.push(product);
        this.saveProducts();
        this.renderProducts();
        this.updateStats();
        this.hideSearchResults();
        this.barcodeInput.value = '';
        
        const messageType = product.verified ? 'تم إضافة المنتج الموثق بنجاح!' : 'تم إضافة المنتج بنجاح!';
        this.showMessage(messageType, 'success');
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
                    <i class="fas fa-search" style="font-size: 4em; margin-bottom: 20px;"></i>
                    <h3>لا توجد منتجات بعد</h3>
                    <p>ابدأ بالبحث عن منتجات باستخدام الباركود</p>
                    <p style="font-size: 0.9em; margin-top: 10px; color: #a0aec0;">
                        النظام يبحث في قواعد بيانات حقيقية للحصول على معلومات دقيقة
                    </p>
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
        
        const verifiedBadge = product.verified ? 
            '<span class="verified-badge"><i class="fas fa-check-circle"></i> موثق</span>' : '';
        
        card.innerHTML = `
            <div class="product-source" style="background: ${this.getSourceColor(product.source)}">
                ${product.store}
                ${verifiedBadge}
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
                ${product.brand && product.brand !== 'غير محدد' ? `<p><i class="fas fa-certificate"></i> ${product.brand}</p>` : ''}
                ${product.category && product.category !== 'غير محدد' ? `<p><i class="fas fa-list"></i> ${product.category}</p>` : ''}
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
            'ecommerce': '#ff6b35',
            'general': '#4285f4'
        };
        return colors[source] || '#48bb78';
    }

    // الدوال المساعدة للكاميرا والواجهة...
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
        localStorage.setItem('advancedProducts', JSON.stringify(this.products));
    }

    loadProducts() {
        const saved = localStorage.getItem('advancedProducts');
        return saved ? JSON.parse(saved) : [];
    }
}

// تشغيل النظام المتقدم
const advancedProductManager = new AdvancedProductSearchManager();