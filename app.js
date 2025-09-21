class ProductManager {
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
            // محاكاة البحث في مواقع التسوق المختلفة
            const searchResults = await this.searchInMultipleStores(barcode);
            this.displaySearchResults(searchResults);
        } catch (error) {
            this.showMessage('حدث خطأ أثناء البحث عن المنتج', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async searchInMultipleStores(barcode) {
        // محاكاة البحث في مواقع مختلفة
        const stores = [
            { name: 'طلبات', url: 'talabat.com', color: '#ff6b35' },
            { name: 'انستاشوب', url: 'instashop.ae', color: '#00d4aa' },
            { name: 'أمازون', url: 'amazon.ae', color: '#ff9900' },
            { name: 'نون', url: 'noon.com', color: '#ffe500' }
        ];

        // محاكاة نتائج البحث
        const mockResults = this.generateMockResults(barcode, stores);
        
        // تأخير لمحاكاة وقت البحث الفعلي
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        return mockResults;
    }

    generateMockResults(barcode, stores) {
        const productNames = [
            'شامبو بانتين برو-في للشعر التالف',
            'معجون أسنان كولجيت أوبتيك وايت',
            'صابون دوف الأبيض للبشرة الحساسة',
            'مشروب كوكاكولا 330 مل',
            'شوكولاتة كيت كات 4 أصابع',
            'بسكويت أوريو الأصلي 154 جم',
            'زيت زيتون الجوف بكر ممتاز',
            'أرز بسمتي الكبير 5 كيلو'
        ];

        const results = [];
        const numResults = Math.floor(Math.random() * 3) + 1; // 1-3 نتائج

        for (let i = 0; i < numResults; i++) {
            const store = stores[Math.floor(Math.random() * stores.length)];
            const productName = productNames[Math.floor(Math.random() * productNames.length)];
            const price = (Math.random() * 50 + 10).toFixed(2);
            
            results.push({
                id: Date.now() + i,
                name: productName,
                barcode: barcode,
                price: price + ' ريال',
                image: this.generateProductImage(),
                store: store.name,
                storeUrl: store.url,
                storeColor: store.color,
                description: `منتج عالي الجودة متوفر في ${store.name} بأفضل الأسعار`
            });
        }

        return results;
    }

    generateProductImage() {
        // مولد صور وهمية ملونة
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        return `data:image/svg+xml,${encodeURIComponent(`
            <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
                <rect width="200" height="200" fill="${color}"/>
                <text x="100" y="100" font-family="Arial" font-size="40" fill="white" text-anchor="middle" dominant-baseline="middle">منتج</text>
            </svg>
        `)}`;
    }

    displaySearchResults(results) {
        if (results.length === 0) {
            this.showMessage('لم يتم العثور على المنتج في أي من المتاجر', 'error');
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
                <img src="${result.image}" alt="${result.name}" onerror="this.parentElement.innerHTML='<i class=\\"fas fa-box\\"></i>'">
            </div>
            <div class="product-info">
                <h3>${result.name}</h3>
                <p><i class="fas fa-tag"></i> ${result.price}</p>
                <p><i class="fas fa-store"></i> ${result.store}</p>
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
            <div class="product-source" style="background: #48bb78">
                ${product.store}
            </div>
            <button class="remove-product-btn" data-product-id="${product.id}">
                <i class="fas fa-times"></i>
            </button>
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}" onerror="this.parentElement.innerHTML='<i class=\\"fas fa-box\\"></i>'">
            </div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <p><i class="fas fa-tag"></i> ${product.price}</p>
                <p><i class="fas fa-store"></i> ${product.store}</p>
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
            
            // بدء قراءة الباركود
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
        
        // إيقاف قارئ الباركود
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
        
        // إدراج الرسالة في أعلى الصفحة
        const container = document.querySelector('.container');
        container.insertBefore(messageDiv, container.firstChild);
        
        // إزالة الرسالة بعد 3 ثوان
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
        localStorage.setItem('products', JSON.stringify(this.products));
    }

    loadProducts() {
        const saved = localStorage.getItem('products');
        return saved ? JSON.parse(saved) : [];
    }
}

// تشغيل التطبيق
const productManager = new ProductManager();

// إضافة بعض المنتجات التجريبية إذا كانت القائمة فارغة
if (productManager.products.length === 0) {
    const sampleProducts = [
        {
            id: 1,
            name: 'شامبو بانتين برو-في للشعر التالف',
            barcode: '8901234567890',
            price: '25.50 ريال',
            image: productManager.generateProductImage(),
            store: 'طلبات',
            storeUrl: 'talabat.com',
            description: 'شامبو متقدم لإصلاح الشعر التالف',
            dateAdded: new Date().toISOString()
        },
        {
            id: 2,
            name: 'معجون أسنان كولجيت أوبتيك وايت',
            barcode: '1234567890123',
            price: '12.00 ريال',
            image: productManager.generateProductImage(),
            store: 'انستاشوب',
            storeUrl: 'instashop.ae',
            description: 'معجون أسنان مبيض بتقنية متطورة',
            dateAdded: new Date().toISOString()
        }
    ];
    
    productManager.products = sampleProducts;
    productManager.saveProducts();
    productManager.renderProducts();
    productManager.updateStats();
}