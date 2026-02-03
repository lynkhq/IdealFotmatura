/**
 * ============================================================================
 * ARQUITETURA FRONT-END (LYNK STANDARD)
 * Autor Visual: João Lucas
 * Revisão Arquitetura: Hort
 * Integração Backend: James
 * ============================================================================
 */

// [ARQUITETURA - HORT] Configuração centralizada para endpoints
const API_CONFIG = {
    baseURL: 'https://api.formaturaideal.com.br/v1', // Alterar para ambiente de produção
    timeout: 5000
};

/**
 * ============================================================================
 * SERVICE: AUTH (Autenticação)
 * [BACKEND - JAMES] Implementar lógica de JWT
 * ============================================================================
 */
const AuthService = {
    async login(email, password) {
        await Utils.delay(1000); // Simulando delay de rede
        
        // [BACKEND - JAMES] Aqui você deve fazer o POST para /auth/login
        console.log('[MOCK] Login simulado com sucesso. Token salvo.');
        
        return { 
            token: 'ey...jwt-fake...', 
            user: { name: 'João Lucas' } // Retorno esperado da API
        };
    },

    getToken() {
        return localStorage.getItem('auth_token');
    },

    logout() {
        localStorage.removeItem('auth_token');
        window.location.reload();
    }
};

/**
 * ============================================================================
 * SERVICE: DADOS (Data Fetching)
 * [BACKEND - JAMES] Endpoints necessários para popular o painel
 * ============================================================================
 */
const StudentService = {
    
    // 1. Resumo do Dashboard (Usuário, Contrato Total, Próximo Evento)
    async getDashboardSummary() {
        await Utils.delay(1500); // [BACKEND] Substituir por fetch real

        // [BACKEND - JAMES] Formato JSON esperado pelo Frontend:
        return {
            user: {
                name: "João Lucas", 
                initials: "JL", 
                course: "Medicina", 
                class_name: "Turma XLII",
                avatar_color: "#8a6e3d"
            },
            financial_summary: {
                total_contract: 12500.00,
                total_paid: 8250.00,
                next_due_date: "2026-02-10",
                next_due_value: 450.00,
                days_until_event: 320 
            },
            events: {
                next_event: "Jantar dos Pais",
                next_event_date: "15/10/2026"
            },
            alerts: {
                pending_action: { title: "Assinar Aditivo", link: "/contratos/123" } 
            }
        };
    },

    // 2. Histórico Financeiro (Tabela Completa)
    async getFinancialHistory() {
        await Utils.delay(800);
        
        // [BACKEND - JAMES] Formato da lista de pagamentos:
        return [
            { id: 101, ref: "Mensalidade 20/24", due_date: "10/03/2026", value: 450.00, method: null, status: "open" },
            { id: 100, ref: "Mensalidade 19/24", due_date: "10/02/2026", value: 450.00, method: "boleto", status: "pending" },
            { id: 99,  ref: "Mensalidade 18/24", due_date: "10/01/2026", value: 450.00, method: "pix", status: "paid" },
            { id: 98,  ref: "Rifa Extra",        due_date: "05/01/2026", value: 50.00,  method: "pix", status: "paid" }
        ];
    }
};

/**
 * ============================================================================
 * UTILITÁRIOS (Helpers)
 * ============================================================================
 */
const Utils = {
    delay: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
    
    formatCurrency: (value) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    },

    handleError: (error) => {
        console.error("API Error:", error);
        alert("Erro ao carregar dados. Tente novamente.");
    },

    formatDate: (dateString) => {
        if(!dateString) return '';
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
    }
};

/**
 * ============================================================================
 * RENDERIZAÇÃO (VIEW / UI - JOÃO)
 * [ATENÇÃO] Não alterar lógica de injeção DOM sem revisar IDs no HTML
 * ============================================================================
 */
const RenderService = {
    init() {
        this.bindEvents();
    },

    bindEvents() {
        // Navegação do Dashboard
        document.querySelectorAll('.dash-nav-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchView(btn.getAttribute('data-view'), btn));
        });

        // GATILHOS DE LOGIN
        // Ao clicar, abre o modal de Login primeiro
        document.getElementById('btn-login-trigger').onclick = () => this.toggleLoginModal(true);
        document.getElementById('footer-login-trigger').onclick = () => this.toggleLoginModal(true);
        
        // SUBMIT DO LOGIN
        const loginForm = document.getElementById('realLoginForm');
        if(loginForm) {
            loginForm.onsubmit = (e) => {
                e.preventDefault();
                this.handleLoginSubmit();
            };
        }

        // Galeria
        document.querySelectorAll('.theme-card').forEach(card => {
            card.onclick = () => this.openGallery(card.getAttribute('data-category'));
        });
        document.getElementById('close-gallery-btn').onclick = () => this.closeGallery();

        // Form Contato
        document.getElementById('contactForm').onsubmit = (e) => {
            e.preventDefault(); 
            this.simulateFormSubmit(e.target);
        };

        // Fechar modal de login ao clicar fora
        document.getElementById('login-modal').onclick = (e) => {
            if(e.target === document.getElementById('login-modal')) this.toggleLoginModal(false);
        }
    },

    // --- CONTROLE MODAL LOGIN ---
    toggleLoginModal(show) {
        const modal = document.getElementById('login-modal');
        if (show) {
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';
        } else {
            modal.classList.remove('open');
            document.body.style.overflow = 'auto';
        }
    },

    // --- LÓGICA DE LOGIN (MOCK) ---
    async handleLoginSubmit() {
        const btn = document.querySelector('.login-btn');
        const originalText = btn.innerText;
        const cpfInput = document.getElementById('login-cpf').value;
        const passInput = document.getElementById('login-pass').value;

        // Feedback visual
        btn.innerText = "AUTENTICANDO...";
        btn.style.opacity = "0.7";
        
        // [BACKEND - JAMES] Validar aqui antes de chamar a API
        await Utils.delay(1500);

        // Sucesso simulado
        btn.innerText = originalText;
        btn.style.opacity = "1";

        // Fecha login e abre painel
        this.toggleLoginModal(false);
        this.toggleStudentArea(true);
    },

    // --- CONTROLE PAINEL DO ALUNO ---
    async toggleStudentArea(show) {
        const modal = document.getElementById('student-modal');
        if (show) {
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';
            // Pattern: Lazy Load (Só carrega os dados quando abre o modal)
            await this.loadDashboard(); 
        } else {
            modal.classList.remove('open');
            document.body.style.overflow = 'auto';
        }
    },

    // Orquestrador de Dados do Dashboard
    async loadDashboard() {
        try {
            // Paralelismo: Chama dados gerais e financeiro ao mesmo tempo
            const [dashboardData, financeData] = await Promise.all([
                StudentService.getDashboardSummary(),
                StudentService.getFinancialHistory()
            ]);

            this.renderUserInfo(dashboardData.user);
            this.renderOverview(dashboardData);
            this.renderFinanceTable(financeData);

        } catch (error) {
            Utils.handleError(error);
        }
    },

    renderUserInfo(user) {
        const container = document.getElementById('sidebar-user-container');
        container.innerHTML = `
            <div class="user-avatar" style="width: 40px; height: 40px; border-radius: 50%; background: ${user.avatar_color}; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: bold;">${user.initials}</div>
            <div style="flex:1;">
                <p style="font-size:0.9rem; color:#fff; margin:0;">${user.name}</p>
                <p style="font-size:0.75rem; color:var(--text-muted); margin:0;">${user.class_name}</p>
            </div>
            <button onclick="RenderService.toggleStudentArea(false)" style="background:transparent; border:none; color:var(--text-muted); cursor:pointer; font-size:1.2rem;"><i class="ph ph-sign-out"></i></button>
        `;
    },

    renderOverview(data) {
        const dash = data.financial_summary;
        const percent = Math.round((dash.total_paid / dash.total_contract) * 100);

        // Cabeçalho da View Dashboard
        document.getElementById('dashboard-header-inject').innerHTML = `
            <h2>Visão Geral</h2>
            <p style="color:var(--text-muted);">Bem-vindo(a), ${data.user.name.split(' ')[0]}. Faltam ${dash.days_until_event} dias para o Baile.</p>
        `;

        // Cards Principais
        document.getElementById('dashboard-cards-inject').innerHTML = `
            <div class="dash-card">
                <i class="ph ph-wallet" style="position: absolute; top:20px; right:20px; font-size:2rem; opacity:0.2;"></i>
                <span style="color:var(--text-muted); font-size:0.8rem; text-transform:uppercase;">Investimento Total</span>
                <h3 style="font-size:2rem; color:#fff; margin:10px 0;">${Utils.formatCurrency(dash.total_contract)}</h3>
                <div style="height:4px; width:100%; background:#333; margin-top:10px; border-radius:4px; overflow:hidden;">
                        <div class="progress-bar-fill" style="width: ${percent}%;"></div>
                </div>
                <p style="font-size:0.8rem; margin-top:5px; color:var(--text-muted);">${percent}% Quitado</p>
            </div>
            <div class="dash-card">
                <span style="color:var(--text-muted); font-size:0.8rem; text-transform:uppercase;">Próximo Evento</span>
                <h3 style="font-size:1.5rem; color:#fff; margin:10px 0;">${data.events.next_event}</h3>
                <p style="color:var(--gold-primary);">${data.events.next_event_date}</p>
            </div>
            ${data.alerts.pending_action ? `
            <div class="dash-card">
                <span style="color:var(--text-muted); font-size:0.8rem; text-transform:uppercase;">Pendências</span>
                <h3 style="font-size:1.5rem; color:#f1c40f; margin:10px 0;">${data.alerts.pending_action.title}</h3>
                <a href="${data.alerts.pending_action.link}" style="color:#fff; text-decoration:underline; font-size:0.8rem;">Resolver</a>
            </div>` : ''}
        `;

        // Card Destaque Financeiro
        document.getElementById('finance-highlight-inject').innerHTML = `
            <div style="background: linear-gradient(135deg, var(--gold-dim), var(--gold-primary)); border-radius: 12px; padding:30px; color:#000; box-shadow: 0 10px 30px rgba(191, 155, 88, 0.2); position:relative; overflow:hidden;">
                <div style="position:relative; z-index:2;">
                    <h3 style="font-size:1.1rem;">Próxima Fatura</h3>
                    <h1 style="font-size:3.5rem; margin: 5px 0; font-weight:700;">${Utils.formatCurrency(dash.next_due_value)}</h1>
                    <p style="font-weight:500;">Vence em ${Utils.formatDate(dash.next_due_date)}</p>
                        <div style="margin-top:20px; display:flex; gap:10px;">
                        <button style="background:#000; color:var(--gold-primary); border:none; padding:12px 25px; border-radius:50px; cursor:pointer; font-weight:bold; display:flex; align-items:center; gap:8px;"><i class="ph ph-barcode"></i> Boleto</button>
                    </div>
                </div>
                <i class="ph ph-currency-dollar" style="position:absolute; right:-30px; bottom:-40px; font-size:18rem; opacity:0.15; transform: rotate(-15deg);"></i>
            </div>
        `;
    },

    renderFinanceTable(history) {
        // Mapeamento de Status para Classes CSS
        const statusMap = {
            'paid': { label: 'Pago', class: 'ok' },
            'pending': { label: 'Processando', class: 'wait' },
            'open': { label: 'Aberto', class: 'wait' },
            'overdue': { label: 'Atrasado', class: 'danger' } // Classe CSS para atrasado deve ser criada se necessário
        };

        const html = history.map(item => {
            const statusConfig = statusMap[item.status] || { label: item.status, class: '' };
            return `
            <tr>
                <td>${item.ref}</td>
                <td>${item.due_date}</td>
                <td>${Utils.formatCurrency(item.value)}</td>
                <td><span class="status ${statusConfig.class}">${statusConfig.label}</span></td>
            </tr>`;
        }).join('');
        
        // Injeção nas tabelas (Resumo e Completa)
        document.getElementById('finance-table-inject').innerHTML = html;
        // Pega apenas as 3 primeiras linhas para o resumo do dashboard
        document.getElementById('dashboard-table-inject').innerHTML = html.split('</tr>').slice(0,3).join('</tr>'); 
    },

    // --- MÉTODOS AUXILIARES DE UI ---
    switchView(viewId, btn) {
        const map = {
            'dashboard': 'dash-dashboard', 'minha-turma': 'dash-minha-turma', 
            'pagamentos': 'dash-pagamentos', 'cronograma': 'dash-cronograma', 'contrato': 'dash-contrato',
            'avisos': 'dash-avisos', 'perfil': 'dash-perfil'
        };
        document.querySelectorAll('.dash-nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.dashboard-main .view-section').forEach(s => { s.classList.remove('active'); s.style.display = 'none'; });
        const target = document.getElementById(map[viewId]);
        if(target) { target.style.display='block'; setTimeout(()=>target.classList.add('active'),50); }
    },

    openGallery(cat) {
            const gallerySources = {
                'momentos': ['https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=600&q=80', 'https://images.unsplash.com/photo-1627556704302-624286467c65?w=600&q=80', 'https://images.unsplash.com/photo-1535982330050-f1c2fb970583?w=600&q=80', 'https://images.unsplash.com/photo-1544531586-fde5298cdd40?w=600&q=80', 'https://images.unsplash.com/photo-1623945115667-152065ba22b0?w=600&q=80', 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&q=80'],
                'decor': ['https://images.unsplash.com/photo-1519225468359-69632d74a716?w=600&q=80', 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?w=600&q=80', 'https://images.unsplash.com/photo-1507915977619-6ccfe8003ae7?w=600&q=80', 'https://images.unsplash.com/photo-1516053358052-1981a44e580e?w=600&q=80', 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&q=80', 'https://images.unsplash.com/photo-1496337589254-7e19d01cec44?w=600&q=80'],
                'convite': ['https://images.unsplash.com/photo-1551818255-e6e10975bc17?w=600&q=80', 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=600&q=80', 'https://images.unsplash.com/photo-1594122230689-45899d9e6f69?w=600&q=80', 'https://images.unsplash.com/photo-1621621667797-e06afc217fb0?w=600&q=80', 'https://images.unsplash.com/photo-1549417229-aa67d3263c09?w=600&q=80', 'https://images.unsplash.com/photo-1607190074257-dd4b7af0309f?w=600&q=80'],
                'pre': ['https://images.unsplash.com/photo-1530103862676-de3c9da59af7?w=600&q=80', 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?w=600&q=80', 'https://images.unsplash.com/photo-1514525253440-b393452e3720?w=600&q=80', 'https://images.unsplash.com/photo-1561489396-888724a1543d?w=600&q=80', 'https://images.unsplash.com/photo-1533174072545-e8d4aa97edf9?w=600&q=80', 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=600&q=80']
        };
        
        const titles = { 'momentos': 'Momentos Especiais', 'decor': 'Decoração & Ambiente', 'convite': 'Convites & Papelaria', 'pre': 'Pré-Eventos' };
        document.getElementById('modal-title-text').innerText = titles[cat] || 'Galeria';
        const grid = document.getElementById('modal-images');
        grid.innerHTML = '';
        if (gallerySources[cat]) {
            gallerySources[cat].forEach((src, index) => {
                const img = document.createElement('img'); img.src = src; 
                img.style.animation = `fadeUp 0.5s ease forwards ${index * 0.1}s`; img.style.opacity = '0';
                grid.appendChild(img);
            });
        }
        document.getElementById('gallery-modal').classList.add('open');
        document.body.style.overflow = 'hidden';
    },

    closeGallery() {
        document.getElementById('gallery-modal').classList.remove('open');
        document.body.style.overflow = 'auto';
    },

    simulateFormSubmit(form) {
        const btn = form.querySelector('button'); const originalText = btn.innerText;
        btn.innerText = "Redirecionando para WhatsApp..."; btn.classList.add('sending');
        setTimeout(() => {
            btn.innerHTML = '<i class="ph ph-check-circle"></i> Enviado!';
            btn.classList.remove('sending'); btn.classList.add('success'); form.reset();
            setTimeout(() => { btn.innerText = originalText; btn.classList.remove('success'); }, 3000);
        }, 2000);
    }
};

// INIT
document.addEventListener('DOMContentLoaded', () => {
    
    // --- PRELOADER (Visual) ---
    const preloader = document.getElementById('preloader');
    window.addEventListener('load', () => {
        setTimeout(() => {
            preloader.classList.add('loaded');
            document.querySelectorAll('.hero .reveal').forEach(el => el.classList.add('active'));
        }, 2000);
    });

    // --- TYPEWRITER (Visual) ---
    const words = ["Tempo.", "Lógico.", "Eterno."]; let i=0; let timer;
    function typeWriter() {
        const element = document.getElementById("typewriter");
        const word = words[i];
        let currentText = element.innerText;
        if (!element.classList.contains("deleting")) {
            if (currentText.length < word.length) { element.innerText = word.substring(0, currentText.length + 1); timer = setTimeout(typeWriter, 150); } 
            else { setTimeout(() => { element.classList.add("deleting"); typeWriter(); }, 2000); }
        } else {
            if (currentText.length > 0) { element.innerText = word.substring(0, currentText.length - 1); timer = setTimeout(typeWriter, 80); } 
            else { element.classList.remove("deleting"); i = (i + 1) % words.length; setTimeout(typeWriter, 500); }
        }
    }
    typeWriter();
    
    // --- SCROLL (Visual) ---
    window.addEventListener('scroll', () => {
        const nav = document.getElementById('navbar');
        if (window.scrollY > 50) nav.classList.add('scrolled'); else nav.classList.remove('scrolled');
        document.querySelectorAll('.reveal').forEach(r => {
            if(r.getBoundingClientRect().top < window.innerHeight - 100) r.classList.add('active');
        });
    });

    // --- INICIAR APLICAÇÃO ---
    RenderService.init();
});