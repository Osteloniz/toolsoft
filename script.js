document.addEventListener('DOMContentLoaded', () => {
    feather.replace();

    const API_BASE_URL = 'http://localhost:3000';

    // --- Elementos do DOM ---
    const authContainer = document.getElementById('auth-container');
    const appContainer = document.getElementById('app-container');
    
    // Vistas de Autenticação
    const loginView = document.getElementById('login-view');
    const registerView = document.getElementById('register-view');
    const verifyView = document.getElementById('verify-view');

    // Formulários
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const verifyForm = document.getElementById('verify-form');
    
    // Mensagens de Erro
    const loginError = document.getElementById('login-error');
    const registerError = document.getElementById('register-error');
    const verifyError = document.getElementById('verify-error');

    // Links de Navegação de Autenticação
    const goToRegisterLink = document.getElementById('go-to-register');
    const goToLoginLink = document.getElementById('go-to-login');

    let userEmailForVerification = ''; // Armazena o e-mail durante o processo de verificação

    // --- Lógica de Navegação de Autenticação ---
    function showAuthView(viewToShow) {
        [loginView, registerView, verifyView].forEach(view => view.classList.remove('active'));
        viewToShow.classList.add('active');
    }

    goToRegisterLink.addEventListener('click', (e) => { e.preventDefault(); showAuthView(registerView); });
    goToLoginLink.addEventListener('click', (e) => { e.preventDefault(); showAuthView(loginView); });

    // --- Lógica de Autenticação ---
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginError.textContent = '';
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch(`${API_BASE_URL}/auth/signin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            if (response.ok) {
                const data = await response.json();
                localStorage.setItem('accessToken', data.accessToken);
                authContainer.style.display = 'none';
                appContainer.style.display = 'flex';
                initializeAppData();
            } else {
                loginError.textContent = 'E-mail ou senha inválidos.';
            }
        } catch (error) {
            loginError.textContent = 'Erro ao conectar ao servidor.';
        }
    });

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        registerError.textContent = '';
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register-request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                userEmailForVerification = email;
                document.getElementById('verify-email-display').textContent = email;
                showAuthView(verifyView);
            } else {
                registerError.textContent = data.message || 'Erro ao iniciar o registo.';
            }
        } catch (error) {
            registerError.textContent = 'Erro ao conectar ao servidor.';
        }
    });

    verifyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        verifyError.textContent = '';
        const verificationCode = document.getElementById('verify-code').value;

        try {
            const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: userEmailForVerification, verificationCode }),
            });
            
            const data = await response.json();

            if (response.ok) {
                // Após verificação bem-sucedida, preenche os dados de login e submete o formulário
                document.getElementById('login-email').value = userEmailForVerification;
                document.getElementById('login-password').value = document.getElementById('register-password').value;
                loginForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            } else {
                verifyError.textContent = data.message || 'Erro ao verificar o código.';
            }
        } catch (error) {
            verifyError.textContent = 'Erro ao conectar ao servidor.';
        }
    });


    // --- O resto do seu script.js (CRUDs, etc.) permanece aqui ---
    const pages = document.querySelectorAll('.page');
    const navItems = document.querySelectorAll('.nav-item');
    const actionButtons = document.querySelectorAll('.action-button, .recent-header a, .back-arrow, .add-button.large');
    let editingId = null;

    function navigateTo(pageId) {
        pages.forEach(page => page.classList.remove('active'));
        const targetPage = document.getElementById(pageId);
        if (targetPage) targetPage.classList.add('active');
        navItems.forEach(item => item.classList.toggle('active', item.dataset.target === pageId));
        document.querySelector('.main-content').scrollTop = 0;
    }
    navItems.forEach(item => item.addEventListener('click', (e) => { e.preventDefault(); navigateTo(item.dataset.target); }));
    actionButtons.forEach(button => button.addEventListener('click', (e) => { e.preventDefault(); navigateTo(button.dataset.target); }));

    const openModal = (modal) => { modal.style.display = 'flex'; setTimeout(() => modal.style.opacity = 1, 10); };
    const closeModal = (modal) => { modal.style.opacity = 0; setTimeout(() => modal.style.display = 'none', 300); };

    async function fetchData(endpoint) {
        try {
            // Adicionar o token de autenticação a todas as chamadas
            const token = localStorage.getItem('accessToken');
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            };
            const response = await fetch(`${API_BASE_URL}/${endpoint}`, { headers });
            if (!response.ok) throw new Error(`Network response was not ok for ${endpoint}`);
            return await response.json();
        } catch (error) {
            console.error(`Falha ao buscar ${endpoint}:`, error);
            return [];
        }
    }

    // --- Lógica do Dashboard ---
    const renderDashboardData = async () => {
        const stats = await fetchData('dashboard/stats');
        if (stats) {
            document.getElementById('stats-total-count').textContent = stats.totalCount || 0;
            document.getElementById('stats-total-value').textContent = `R$ ${(stats.totalValue || 0).toFixed(2)}`;
            document.getElementById('stats-completed-count').textContent = stats.completedCount || 0;
            document.getElementById('stats-in-progress-count').textContent = stats.inProgressCount || 0;

            const recentList = document.getElementById('recent-budgets-list');
            recentList.innerHTML = '';
            if (stats.recentBudgets && stats.recentBudgets.length > 0) {
                stats.recentBudgets.forEach(budget => {
                    const item = document.createElement('div');
                    item.className = 'budget-item';
                    item.innerHTML = `
                        <div class="budget-info">
                            <h3>${budget.budgetNumber}</h3>
                            <p>${budget.customer ? budget.customer.name : 'Cliente não encontrado'}</p>
                        </div>
                        <div class="budget-details">
                            <span class="price">R$ ${Number(budget.totalValue).toFixed(2)}</span>
                            <span class="status ${budget.status === 'Concluído' ? 'completed' : 'in-progress'}">${budget.status}</span>
                        </div>
                    `;
                    recentList.appendChild(item);
                });
            } else {
                recentList.innerHTML = '<p class="empty-list">Nenhum orçamento recente.</p>';
            }
        }
    };


    // --- CRUD de Clientes ---
    const customerModal = document.getElementById('customer-modal');
    const customerForm = document.getElementById('customer-form');
    const customerListContainer = document.getElementById('customer-list');
    
    const renderCustomers = async (filter = '') => {
        const customers = await fetchData('customers');
        customerListContainer.innerHTML = '';
        const filtered = customers.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()) || c.phone.includes(filter));
        if (filtered.length === 0) { customerListContainer.innerHTML = '<p class="empty-list">Nenhum cliente encontrado.</p>'; }
        else { filtered.forEach(c => { const item = document.createElement('div'); item.className = 'customer-item'; item.innerHTML = `<div class="customer-avatar"><i data-feather="user"></i></div><div class="customer-info"><h3>${c.name}</h3><p><span><i data-feather="phone"></i>${c.phone}</span>${c.email ? `<span><i data-feather="mail"></i>${c.email}</span>` : ''}</p></div><div class="customer-actions"><button class="icon-button edit-btn" data-id="${c.id}"><i data-feather="edit-2"></i></button><button class="icon-button delete-btn" data-id="${c.id}"><i data-feather="trash-2"></i></button></div>`; customerListContainer.appendChild(item); }); }
        document.getElementById('customer-count').textContent = `${customers.length} cliente(s) cadastrado(s)`;
        feather.replace();
    };

    document.getElementById('add-customer-btn').addEventListener('click', () => { editingId = null; customerForm.reset(); document.getElementById('customer-modal-title').textContent = 'Novo Cliente'; openModal(customerModal); });
    document.getElementById('close-customer-modal-btn').addEventListener('click', () => closeModal(customerModal));
    document.getElementById('cancel-customer-btn').addEventListener('click', () => closeModal(customerModal));
    document.getElementById('search-customer-input').addEventListener('input', (e) => renderCustomers(e.target.value));
    customerListContainer.addEventListener('click', async (e) => { const btn = e.target.closest('.edit-btn, .delete-btn'); if (!btn) return; const id = Number(btn.dataset.id); if (btn.classList.contains('edit-btn')) { editingId = id; const c = await fetchData(`customers/${id}`); if(c) { customerForm.reset(); document.getElementById('customer-modal-title').textContent = 'Editar Cliente'; document.getElementById('customer-name').value = c.name; document.getElementById('customer-phone').value = c.phone; document.getElementById('customer-email').value = c.email; openModal(customerModal); } } else { await fetch(`${API_BASE_URL}/customers/${id}`, { method: 'DELETE' }); renderCustomers(); } });
    customerForm.addEventListener('submit', async (e) => { e.preventDefault(); const data = { name: document.getElementById('customer-name').value, phone: document.getElementById('customer-phone').value, email: document.getElementById('customer-email').value }; const method = editingId ? 'PATCH' : 'POST'; const url = editingId ? `${API_BASE_URL}/customers/${editingId}` : `${API_BASE_URL}/customers`; await fetch(url, { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); renderCustomers(); closeModal(customerModal); });

    // --- Autocomplete de Clientes no Orçamento ---
    const clientNameInput = document.getElementById('client-name');
    const customerSearchResults = document.getElementById('customer-search-results');
    
    clientNameInput.addEventListener('input', async () => {
        const searchTerm = clientNameInput.value.toLowerCase();
        if (searchTerm.length < 2) {
            customerSearchResults.innerHTML = '';
            customerSearchResults.style.display = 'none';
            return;
        }
        
        const customers = await fetchData('customers');
        const filtered = customers.filter(c => c.name.toLowerCase().includes(searchTerm));
        
        customerSearchResults.innerHTML = '';
        if (filtered.length > 0) {
            filtered.forEach(c => {
                const item = document.createElement('div');
                item.className = 'autocomplete-item';
                item.textContent = c.name;
                item.dataset.id = c.id;
                item.addEventListener('click', () => {
                    document.getElementById('client-name').value = c.name;
                    document.getElementById('client-email').value = c.email || '';
                    document.getElementById('client-phone').value = c.phone || '';
                    customerSearchResults.style.display = 'none';
                });
                customerSearchResults.appendChild(item);
            });
            customerSearchResults.style.display = 'block';
        } else {
            customerSearchResults.style.display = 'none';
        }
    });

    document.addEventListener('click', (e) => {
        if (!clientNameInput.contains(e.target)) {
            customerSearchResults.style.display = 'none';
        }
    });


    // --- CRUD de Produtos ---
    const productModal = document.getElementById('product-modal');
    const productForm = document.getElementById('product-form');
    const productListContainer = document.getElementById('product-list');
    const tagsInput = document.getElementById('product-tags');
    const tagsDisplayArea = document.getElementById('tags-display-area');
    let currentTags = [];

    const renderTags = () => { tagsDisplayArea.innerHTML = ''; currentTags.forEach(tag => { const tagEl = document.createElement('span'); tagEl.className = 'tag'; tagEl.textContent = tag; const removeEl = document.createElement('i'); removeEl.dataset.feather = 'x'; removeEl.onclick = () => { currentTags = currentTags.filter(t => t !== tag); renderTags(); }; tagEl.appendChild(removeEl); tagsDisplayArea.appendChild(tagEl); }); feather.replace(); };
    tagsInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const tag = e.target.value.trim(); if (tag && !currentTags.includes(tag)) { currentTags.push(tag); renderTags(); } e.target.value = ''; } });
    
    const renderProducts = async (filter = '') => {
        const products = await fetchData('products');
        productListContainer.innerHTML = '';
        const filtered = products.filter(p => p.name.toLowerCase().includes(filter.toLowerCase()) || (p.tags && p.tags.some(t => t.toLowerCase().includes(filter.toLowerCase()))));
        if (filtered.length === 0) { productListContainer.innerHTML = '<p class="empty-list">Nenhum produto encontrado.</p>'; }
        else { filtered.forEach(p => { const item = document.createElement('div'); item.className = 'list-item product'; item.innerHTML = `<div class="list-item-main"><h3>${p.name}</h3><p>Custo: R$ ${p.costPrice.toFixed(2)} | Venda: R$ ${p.salePrice.toFixed(2)}</p><div class="tags-display-area static">${(p.tags || []).map(t => `<span class="tag">${t}</span>`).join('')}</div></div><div class="list-item-actions"><button class="icon-button edit-btn" data-id="${p.id}"><i data-feather="edit-2"></i></button><button class="icon-button delete-btn" data-id="${p.id}"><i data-feather="trash-2"></i></button></div>`; productListContainer.appendChild(item); }); }
        document.getElementById('product-count').textContent = `${products.length} produto(s) cadastrado(s)`;
        feather.replace();
    };

    document.getElementById('add-product-btn').addEventListener('click', () => { editingId = null; productForm.reset(); currentTags = []; renderTags(); document.getElementById('product-modal-title').textContent = 'Novo Produto'; openModal(productModal); });
    document.getElementById('close-product-modal-btn').addEventListener('click', () => closeModal(productModal));
    document.getElementById('cancel-product-btn').addEventListener('click', () => closeModal(productModal));
    document.getElementById('search-product-input').addEventListener('input', (e) => renderProducts(e.target.value));
    productListContainer.addEventListener('click', async (e) => { const btn = e.target.closest('.edit-btn, .delete-btn'); if (!btn) return; const id = Number(btn.dataset.id); if (btn.classList.contains('edit-btn')) { editingId = id; const p = await fetchData(`products/${id}`); if(p) { productForm.reset(); document.getElementById('product-modal-title').textContent = 'Editar Produto'; document.getElementById('product-name').value = p.name; document.getElementById('product-category').value = p.category; document.getElementById('product-cost').value = p.costPrice; document.getElementById('product-sale').value = p.salePrice; document.getElementById('product-brand').value = p.brand; document.getElementById('product-supplier').value = p.supplier; currentTags = [...(p.tags || [])]; renderTags(); openModal(productModal); } } else { await fetch(`${API_BASE_URL}/products/${id}`, { method: 'DELETE' }); renderProducts(); } });
    productForm.addEventListener('submit', async (e) => { e.preventDefault(); const data = { name: document.getElementById('product-name').value, category: document.getElementById('product-category').value, costPrice: parseFloat(document.getElementById('product-cost').value || 0), salePrice: parseFloat(document.getElementById('product-sale').value), brand: document.getElementById('product-brand').value, supplier: document.getElementById('product-supplier').value, tags: currentTags }; const method = editingId ? 'PATCH' : 'POST'; const url = editingId ? `${API_BASE_URL}/products/${editingId}` : `${API_BASE_URL}/products`; await fetch(url, { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); renderProducts(); closeModal(productModal); });

    // --- CRUD de Serviços ---
    const serviceModal = document.getElementById('service-modal');
    const serviceForm = document.getElementById('service-form');
    const serviceListContainer = document.getElementById('service-list');

    const renderServices = async (filter = '') => {
        const services = await fetchData('services');
        serviceListContainer.innerHTML = '';
        const filtered = services.filter(s => s.name.toLowerCase().includes(filter.toLowerCase()));
        if (filtered.length === 0) { serviceListContainer.innerHTML = '<p class="empty-list">Nenhum serviço encontrado.</p>'; }
        else { filtered.forEach(s => { const item = document.createElement('div'); item.className = 'list-item service'; item.innerHTML = `<div class="list-item-main"><h3>${s.name}</h3></div><div class="list-item-side"><span class="price-tag">R$ ${s.price.toFixed(2)}</span><div class="list-item-actions"><button class="icon-button edit-btn" data-id="${s.id}"><i data-feather="edit-2"></i></button><button class="icon-button delete-btn" data-id="${s.id}"><i data-feather="trash-2"></i></button></div></div>`; serviceListContainer.appendChild(item); }); }
        document.getElementById('service-count').textContent = `${services.length} serviço(s) cadastrado(s)`;
        feather.replace();
    };

    document.getElementById('add-service-btn').addEventListener('click', () => { editingId = null; serviceForm.reset(); document.getElementById('service-modal-title').textContent = 'Novo Serviço'; openModal(serviceModal); });
    document.getElementById('close-service-modal-btn').addEventListener('click', () => closeModal(serviceModal));
    document.getElementById('cancel-service-btn').addEventListener('click', () => closeModal(serviceModal));
    document.getElementById('search-service-input').addEventListener('input', (e) => renderServices(e.target.value));
    serviceListContainer.addEventListener('click', async (e) => { const btn = e.target.closest('.edit-btn, .delete-btn'); if (!btn) return; const id = Number(btn.dataset.id); if (btn.classList.contains('edit-btn')) { editingId = id; const s = await fetchData(`services/${id}`); if(s) { serviceForm.reset(); document.getElementById('service-modal-title').textContent = 'Editar Serviço'; document.getElementById('service-name').value = s.name; document.getElementById('service-price').value = s.price; openModal(serviceModal); } } else { await fetch(`${API_BASE_URL}/services/${id}`, { method: 'DELETE' }); renderServices(); } });
    serviceForm.addEventListener('submit', async (e) => { e.preventDefault(); const data = { name: document.getElementById('service-name').value, price: parseFloat(document.getElementById('service-price').value) }; const method = editingId ? 'PATCH' : 'POST'; const url = editingId ? `${API_BASE_URL}/services/${editingId}` : `${API_BASE_URL}/services`; await fetch(url, { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); renderServices(); closeModal(serviceModal); });
    
    // --- Inicialização da Aplicação ---
    function initializeAppData() {
        renderDashboardData();
        renderCustomers();
        renderProducts();
        renderServices();
    }
});
