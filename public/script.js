document.addEventListener('DOMContentLoaded', () => {
    const TOKEN_KEY = 'jwt_token';

    const loginSection = document.getElementById('login-section');
    const shopSection = document.getElementById('shop-section');
    const loginForm = document.getElementById('login-form');
    const loginInput = document.getElementById('login-input');
    const passwordInput = document.getElementById('password-input');
    const loginError = document.getElementById('login-error');

    const userBar = document.getElementById('user-bar');
    const currentUserEl = document.getElementById('current-user');
    const logoutBtn = document.getElementById('logout-btn');
    
    const productsSection = document.getElementById('products');
    const statusEl = document.getElementById('status');
    const paginationNav = document.getElementById('pagination');

    const prevBtn = paginationNav.querySelector('button:first-child');
    const nextBtn = paginationNav.querySelector('button:last-child');
    const pageInfo = paginationNav.querySelector('.page-info');

    let currPage = 1;
    const limit = 8;

    function parseJwtPayload(token) {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) return null;
            const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
            return JSON.parse(atob(padded));
        } catch {
            return null;
        }
    }

    function getValidSession() {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) return null;

        const payload = parseJwtPayload(token);
        const nowInSeconds = Math.floor(Date.now() / 1000);

        if (!payload || typeof payload.exp !== 'number' || nowInSeconds >= payload.exp) {
            localStorage.removeItem(TOKEN_KEY);
            return null;
        }

        return { token, payload };
    }

    function showLoginView(message = '') {
        shopSection.hidden = true;
        userBar.hidden = true;
        loginSection.hidden = false;
        productsSection.replaceChildren();

        if (message) {
            loginError.textContent = message;
            loginError.hidden = false;
        } else {
            loginError.textContent = '';
            loginError.hidden = true;
        }
    }

    function showShopView(login) {
        loginSection.hidden = true;
        loginError.hidden = true;
        userBar.hidden = false;
        currentUserEl.textContent = login || 'user';
        shopSection.hidden = false;
    }

    function logout(message = '') {
        localStorage.removeItem(TOKEN_KEY);
        currPage = 1;
        showLoginView(message);
    }
    async function fetchProducts(page = 1) {
        const session = getValidSession();
        if (!session) {
            logout('Session expired');
            return;
        }
        
        if (statusEl) statusEl.textContent = '';
        
        try{
            const response = await fetch(`/api/products?page=${page}&limit=${limit}`, {
                headers: {
                    Authorization: `Bearer ${session.token}`,
                },
            });
            if (response.status === 401) {
                logout('Session expired or unauthorized');
                return;
            }
            
            if (!response.ok){
                throw new Error(`Network error: ${response.status}`);

            }
            const res = await response.json();

            if(res && Array.isArray(res.data)){
                renderProducts(res.data);
                if(res.pagination){
                    updatePagination(res.pagination);
                }
            } else {
                throw new Error('Invalid data format from server');
            } 

        } catch(error){
            console.error('Loading data error:', error);
            showError('Didnt instal products. Please wait')
        }
    }

    function showError(message){
        productsSection.replaceChildren();
        const errorP = document.createElement('p');
        errorP.className = 'error-message';
        errorP.textContent = message;
        productsSection.appendChild(errorP);
    }

    function renderProducts(products){
        productsSection.replaceChildren();
        products.forEach(product => {
            const article = document.createElement('article');
            article.className = 'product';
            //feature status
            if(product.is_featured){
                article.classList.add('featured');

            }
            //stack status 
            const isOutOfStock = product.stock_quantity === 0;
            if(isOutOfStock){
                article.classList.add('out-of-stock');
            }
            // product img
            const imageDiv = document.createElement('div');
            imageDiv.className = 'product-image';
            if(product.is_featured){
                const featureTag = document.createElement('span');
                featureTag.className = 'tag';
                featureTag.textContent = 'Featured';
                imageDiv.appendChild(featureTag);
            }

            //discount bage
            if(product.sale_price && product.sale_price < product.price){
                const discountPercent = Math.round(((product.price-product.sale_price)/product.price)*100);
                const saleTag = document.createElement('span');
                saleTag.className = 'tag tag-sale';
                saleTag.textContent = `-${discountPercent}%`;
                imageDiv.appendChild(saleTag);
            }

            if(isOutOfStock){
                const soldOutTag = document.createElement('span');
                soldOutTag.className = 'tag tag-muted';
                soldOutTag.textContent = 'Sold out';
                imageDiv.appendChild(soldOutTag);
            }

            article.appendChild(imageDiv);

            //product body
            const bodyDiv = document.createElement('div');
            bodyDiv.classList = 'product-body';
            const bodyTitle = document.createElement('h2');
            bodyTitle.className = 'product-title';
            bodyTitle.textContent = product.name || '';
            const desc = document.createElement('p');
            desc.className = 'product-desc';
            desc.textContent = product.description || '';
            const meta = document.createElement('p');
            meta.className = 'product-meta';

            const ratingAvg = product.rating_average ?? '0';
            const ratingCnt = product.rating_count ?? '0';

            if(isOutOfStock){
                meta.textContent = `★ ${ratingAvg} (${ratingCnt}) · Out of stock`;
            } else {
                meta.textContent = `★ ${ratingAvg} (${ratingCnt}) · In stock: ${product.stock_quantity}`;
            }

            bodyDiv.appendChild(bodyTitle);
            bodyDiv.appendChild(desc);
            bodyDiv.appendChild(meta);

            //footer
            const footerDiv = document.createElement('div');
            footerDiv.className = 'product-footer';
            const priceP = document.createElement('p');
            priceP.className = 'price';

        if(product.sale_price && product.sale_price < product.price){
            const oldPriceSpan = document.createElement('span');
            oldPriceSpan.className = 'old-price';
            oldPriceSpan.textContent = `$${Number(product.price).toFixed(2)}`;

            const salePriceSpan = document.createElement('span');
            salePriceSpan.className = 'sale';
            salePriceSpan.textContent = `$${Number(product.sale_price).toFixed(2)}`;

            priceP.appendChild(oldPriceSpan);
            priceP.appendChild(document.createTextNode(' '));
            priceP.appendChild(salePriceSpan);

        } else {
            priceP.textContent = `$${Number(product.price).toFixed(2)}`;
        }

        const buyBtn = document.createElement('button');
        buyBtn.type = 'button';
        buyBtn.className = 'btn btn-primary btn-sm';
        buyBtn.textContent = 'Add to cart';

        if(isOutOfStock){
            buyBtn.disabled = true;
        }
        footerDiv.appendChild(priceP);
        footerDiv.appendChild(buyBtn);
        bodyDiv.appendChild(footerDiv);
        article.appendChild(bodyDiv);

        productsSection.appendChild(article);


        });
    }

    //refresh pagination buttons 
    function updatePagination(pagination){
        currPage = pagination.page;
        const totalPages = pagination.totalPages;

        if(pageInfo){
            pageInfo.textContent = `Page ${currPage} of ${totalPages}`;

        }

        if(prevBtn){
            prevBtn.disabled = !pagination.hasPrev;
        }
        if(nextBtn){
            nextBtn.disabled = !pagination.hasNext;
        }
    }

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginError.hidden = true;

        const login = loginInput.value.trim();
        const password = passwordInput.value;

        try {
            const response = await fetch('/auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ login, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                loginError.textContent = data.error || 'Invalid login or password';
                loginError.hidden = false;
                return;
            }

            localStorage.setItem(TOKEN_KEY, data.token);
            passwordInput.value = '';

            const session = getValidSession();
            if (session) {
                showShopView(session.payload.login);
                fetchProducts(1);
            }
        } catch (err) {
            console.error('Login error:', err);
            loginError.textContent = 'Server error during sign in';
            loginError.hidden = false;
        }
    });
    
    logoutBtn.addEventListener('click', () => {
        logout();
    });
    
    if(prevBtn){
        prevBtn.addEventListener('click', () => {
            if(currPage > 1){
                fetchProducts(currPage-1);
            }
        });
    }
    if(nextBtn){
        nextBtn.addEventListener('click', () => {
            fetchProducts(currPage+1);
        });
    }

    const initialSession = getValidSession();
    if (initialSession) {
        showShopView(initialSession.payload.login);
        fetchProducts(currPage);
    } else {
        showLoginView();
    }
    
});