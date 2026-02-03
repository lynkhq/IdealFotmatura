/**
 * ============================================================================
 * PAINEL ADM - FORMATURE IDEAL
 * - Não depende do script.js do site (é independente)
 * - Usa a identidade visual do style.css (classes e variáveis CSS)
 * - Dados persistidos em LocalStorage (mock)
 * ============================================================================
 */

const ADM_CONFIG = {
  storageKey: 'fi_admin_panel_v1'
};

const ADM_Utils = {
  formatCurrency(value) {
    const safe = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(safe);
  },

  formatDateISOToBR(iso) {
    if (!iso) return '';
    // iso: yyyy-mm-dd
    const [y, m, d] = iso.split('-');
    if (!y || !m || !d) return iso;
    return `${d}/${m}/${y}`;
  },

  todayISO() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  },

  uid(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  },

  clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }
};

const ADM_Store = {
  load() {
    try {
      const raw = localStorage.getItem(ADM_CONFIG.storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;

      // Hardening simples: evita crash se faltar campos
      parsed.classes = Array.isArray(parsed.classes) ? parsed.classes : [];
      parsed.students = Array.isArray(parsed.students) ? parsed.students : [];
      parsed.payments = Array.isArray(parsed.payments) ? parsed.payments : [];

      return parsed;
    } catch (e) {
      console.error('ADM_Store.load error', e);
      return null;
    }
  },

  save(data) {
    localStorage.setItem(ADM_CONFIG.storageKey, JSON.stringify(data));
  },

  resetToSeed() {
    localStorage.removeItem(ADM_CONFIG.storageKey);
    const seeded = this.seed();
    this.save(seeded);
    return seeded;
  },

  seed() {
    // Dados de exemplo (para demonstrar a UI)
    const c1 = { id: ADM_Utils.uid('class'), name: 'Turma XLII', level: 'medio', createdAt: ADM_Utils.todayISO() };
    const c2 = { id: ADM_Utils.uid('class'), name: 'Turma 9ºA', level: 'fundamental', createdAt: ADM_Utils.todayISO() };

    const s1 = { id: ADM_Utils.uid('stu'), classId: c1.id, name: 'João Lucas', contractTotal: 12500 };
    const s2 = { id: ADM_Utils.uid('stu'), classId: c1.id, name: 'Maria Eduarda', contractTotal: 12500 };
    const s3 = { id: ADM_Utils.uid('stu'), classId: c2.id, name: 'Pedro Henrique', contractTotal: 6200 };

    const payments = [
      { id: ADM_Utils.uid('pay'), studentId: s1.id, date: '2026-01-10', value: 450, description: 'Mensalidade 18/24' },
      { id: ADM_Utils.uid('pay'), studentId: s1.id, date: '2026-02-10', value: 450, description: 'Mensalidade 19/24' },
      { id: ADM_Utils.uid('pay'), studentId: s1.id, date: '2026-03-10', value: 450, description: 'Mensalidade 20/24' },
      { id: ADM_Utils.uid('pay'), studentId: s1.id, date: '2025-11-05', value: 6900, description: 'Entrada / Ajuste' },

      { id: ADM_Utils.uid('pay'), studentId: s2.id, date: '2025-12-10', value: 2000, description: 'Entrada' },
      { id: ADM_Utils.uid('pay'), studentId: s2.id, date: '2026-01-10', value: 450, description: 'Mensalidade 18/24' },
      { id: ADM_Utils.uid('pay'), studentId: s2.id, date: '2026-02-10', value: 450, description: 'Mensalidade 19/24' },
      { id: ADM_Utils.uid('pay'), studentId: s2.id, date: '2026-03-10', value: 1600, description: 'Pagamento parcial' },

      { id: ADM_Utils.uid('pay'), studentId: s3.id, date: '2026-01-15', value: 500, description: 'Entrada' },
      { id: ADM_Utils.uid('pay'), studentId: s3.id, date: '2026-02-15', value: 500, description: 'Mensalidade' }
    ];

    return {
      classes: [c1, c2],
      students: [s1, s2, s3],
      payments
    };
  }
};

const ADM_Calc = {
  paymentsByStudent(data, studentId) {
    return data.payments.filter(p => p.studentId === studentId);
  },

  paidTotalForStudent(data, studentId) {
    return this.paymentsByStudent(data, studentId).reduce((sum, p) => sum + (Number(p.value) || 0), 0);
  },

  openTotalForStudent(data, student) {
    const paid = this.paidTotalForStudent(data, student.id);
    return Math.max((Number(student.contractTotal) || 0) - paid, 0);
  },

  percentPaidForStudent(data, student) {
    const contract = Number(student.contractTotal) || 0;
    if (contract <= 0) return 0;
    const paid = this.paidTotalForStudent(data, student.id);
    return ADM_Utils.clamp(Math.round((paid / contract) * 100), 0, 100);
  },

  classTotals(data, classId) {
    const students = data.students.filter(s => s.classId === classId);
    const contractTotal = students.reduce((sum, s) => sum + (Number(s.contractTotal) || 0), 0);
    const paidTotal = students.reduce((sum, s) => sum + this.paidTotalForStudent(data, s.id), 0);
    const openTotal = Math.max(contractTotal - paidTotal, 0);
    const percent = contractTotal > 0 ? ADM_Utils.clamp(Math.round((paidTotal / contractTotal) * 100), 0, 100) : 0;

    return { studentsCount: students.length, contractTotal, paidTotal, openTotal, percent };
  },

  globalTotals(data) {
    const contractTotal = data.students.reduce((sum, s) => sum + (Number(s.contractTotal) || 0), 0);
    const paidTotal = data.students.reduce((sum, s) => sum + this.paidTotalForStudent(data, s.id), 0);
    const openTotal = Math.max(contractTotal - paidTotal, 0);
    const percent = contractTotal > 0 ? ADM_Utils.clamp(Math.round((paidTotal / contractTotal) * 100), 0, 100) : 0;

    const studentsWithOpen = data.students.filter(s => this.openTotalForStudent(data, s) > 0).length;

    return { contractTotal, paidTotal, openTotal, percent, studentsWithOpen };
  }
};

const ADM_App = {
  data: null,

  els: {},

  init() {
    this.data = ADM_Store.load();
    if (!this.data) {
      this.data = ADM_Store.seed();
      ADM_Store.save(this.data);
    }

    this.cacheEls();
    this.bindEvents();
    this.renderAll();
  },

  cacheEls() {
    // Nav
    this.els.navButtons = Array.from(document.querySelectorAll('.dash-nav-btn'));
    this.els.viewSections = Array.from(document.querySelectorAll('.view-section'));

    // Dashboard
    this.els.dashHeader = document.getElementById('adm-dashboard-header');
    this.els.dashCards = document.getElementById('adm-dashboard-cards');
    this.els.dashMovements = document.getElementById('adm-dashboard-movements');
    this.els.quickInsights = document.getElementById('adm-quick-insights');

    // Turmas
    this.els.formAddClass = document.getElementById('form-add-class');
    this.els.className = document.getElementById('class-name');
    this.els.classLevel = document.getElementById('class-level');
    this.els.classesTable = document.getElementById('adm-classes-table');
    this.els.classSummary = document.getElementById('adm-class-summary');

    // Alunos
    this.els.formAddStudent = document.getElementById('form-add-student');
    this.els.studentName = document.getElementById('student-name');
    this.els.studentClass = document.getElementById('student-class');
    this.els.studentContract = document.getElementById('student-contract');
    this.els.studentsTable = document.getElementById('adm-students-table');
    this.els.filterClass = document.getElementById('filter-class');
    this.els.filterSearch = document.getElementById('filter-search');
    this.els.btnClearFilters = document.getElementById('btn-clear-filters');

    // Financeiro
    this.els.financeHighlight = document.getElementById('adm-finance-highlight');
    this.els.financeByClass = document.getElementById('adm-finance-by-class');
    this.els.financeByStudent = document.getElementById('adm-finance-by-student');
    this.els.paymentsTable = document.getElementById('adm-payments-table');
    this.els.tabButtons = Array.from(document.querySelectorAll('.adm-tab-btn'));
    this.els.tabPanels = Array.from(document.querySelectorAll('.adm-tab-panel'));
    this.els.btnOpenPaymentModal = document.getElementById('btn-open-payment-modal');

    // Modal Pagamento
    this.els.paymentModal = document.getElementById('payment-modal');
    this.els.btnClosePaymentModal = document.getElementById('btn-close-payment-modal');
    this.els.btnCancelPayment = document.getElementById('btn-cancel-payment');
    this.els.formAddPayment = document.getElementById('form-add-payment');
    this.els.paymentStudent = document.getElementById('payment-student');
    this.els.paymentDate = document.getElementById('payment-date');
    this.els.paymentValue = document.getElementById('payment-value');
    this.els.paymentDesc = document.getElementById('payment-desc');

    // Config
    this.els.btnExportJson = document.getElementById('btn-export-json');
    this.els.inputImportJson = document.getElementById('input-import-json');
    this.els.btnResetData = document.getElementById('btn-reset-data');
  },

  bindEvents() {
    // Navegação
    this.els.navButtons.forEach(btn => {
      btn.addEventListener('click', () => this.switchView(btn.getAttribute('data-view'), btn));
    });

    // Criar turma
    if (this.els.formAddClass) {
      this.els.formAddClass.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (this.els.className.value || '').trim();
        const level = this.els.classLevel.value;

        if (!name) return;

        this.data.classes.push({
          id: ADM_Utils.uid('class'),
          name,
          level,
          createdAt: ADM_Utils.todayISO()
        });

        ADM_Store.save(this.data);
        this.els.formAddClass.reset();
        // mantém o select com valor padrão
        this.els.classLevel.value = 'medio';
        this.renderAll();
      });
    }

    // Criar aluno
    if (this.els.formAddStudent) {
      this.els.formAddStudent.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (this.els.studentName.value || '').trim();
        const classId = this.els.studentClass.value;
        const contractTotal = Number(this.els.studentContract.value);

        if (!name || !classId || !Number.isFinite(contractTotal) || contractTotal < 0) return;

        this.data.students.push({
          id: ADM_Utils.uid('stu'),
          classId,
          name,
          contractTotal
        });

        ADM_Store.save(this.data);
        this.els.formAddStudent.reset();
        this.els.studentContract.value = 12500;
        this.renderAll();
      });
    }

    // Filtros alunos
    if (this.els.filterClass) {
      this.els.filterClass.addEventListener('change', () => this.renderStudents());
    }
    if (this.els.filterSearch) {
      this.els.filterSearch.addEventListener('input', () => this.renderStudents());
    }
    if (this.els.btnClearFilters) {
      this.els.btnClearFilters.addEventListener('click', () => {
        this.els.filterClass.value = 'all';
        this.els.filterSearch.value = '';
        this.renderStudents();
      });
    }

    // Tabs Financeiro
    this.els.tabButtons.forEach(btn => {
      btn.addEventListener('click', () => this.switchTab(btn.getAttribute('data-tab'), btn));
    });

    // Modal Pagamento
    if (this.els.btnOpenPaymentModal) {
      this.els.btnOpenPaymentModal.addEventListener('click', () => this.openPaymentModal());
    }
    if (this.els.btnClosePaymentModal) {
      this.els.btnClosePaymentModal.addEventListener('click', () => this.closePaymentModal());
    }
    if (this.els.btnCancelPayment) {
      this.els.btnCancelPayment.addEventListener('click', () => this.closePaymentModal());
    }
    if (this.els.paymentModal) {
      this.els.paymentModal.addEventListener('click', (e) => {
        if (e.target === this.els.paymentModal) this.closePaymentModal();
      });
    }
    if (this.els.formAddPayment) {
      this.els.formAddPayment.addEventListener('submit', (e) => {
        e.preventDefault();
        const studentId = this.els.paymentStudent.value;
        const date = this.els.paymentDate.value;
        const value = Number(this.els.paymentValue.value);
        const description = (this.els.paymentDesc.value || '').trim();

        if (!studentId || !date || !Number.isFinite(value) || value <= 0) return;

        this.data.payments.push({
          id: ADM_Utils.uid('pay'),
          studentId,
          date,
          value,
          description: description || 'Pagamento'
        });

        ADM_Store.save(this.data);
        this.closePaymentModal();
        this.renderAll();
        // navega para tab de movimentações para feedback
        this.switchView('adm-financeiro', document.querySelector('.dash-nav-btn[data-view="adm-financeiro"]'));
        this.switchTab('tab-mov', document.querySelector('.adm-tab-btn[data-tab="tab-mov"]'));
      });
    }

    // Config: export/import/reset
    if (this.els.btnExportJson) {
      this.els.btnExportJson.addEventListener('click', () => this.exportJSON());
    }
    if (this.els.inputImportJson) {
      this.els.inputImportJson.addEventListener('change', (e) => this.importJSON(e));
    }
    if (this.els.btnResetData) {
      this.els.btnResetData.addEventListener('click', () => {
        this.data = ADM_Store.resetToSeed();
        this.renderAll();
      });
    }
  },

  /* =========================
     NAV / TABS
  ========================== */

  switchView(viewId, btn) {
    // UI active state
    this.els.navButtons.forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');

    this.els.viewSections.forEach(section => {
      section.classList.remove('active');
      section.style.display = 'none';
    });

    const target = document.getElementById(viewId);
    if (target) {
      target.style.display = 'block';
      setTimeout(() => target.classList.add('active'), 20);
    }
  },

  switchTab(tabId, btn) {
    this.els.tabButtons.forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');

    this.els.tabPanels.forEach(p => p.classList.remove('active'));
    const panel = document.getElementById(tabId);
    if (panel) panel.classList.add('active');
  },

  /* =========================
     RENDER
  ========================== */

  renderAll() {
    this.renderClassOptions();
    this.renderDashboard();
    this.renderClasses();
    this.renderStudents();
    this.renderFinance();
  },

  renderClassOptions() {
    const classes = [...this.data.classes].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

    const optionHTML = classes.map(c => `<option value="${c.id}">${c.name} • ${c.level === 'medio' ? 'Ensino Médio' : 'Ensino Fundamental'}</option>`).join('');

    // select do form aluno
    if (this.els.studentClass) {
      this.els.studentClass.innerHTML = optionHTML || `<option value="">Crie uma turma primeiro</option>`;
    }

    // filtro
    if (this.els.filterClass) {
      this.els.filterClass.innerHTML = `
        <option value="all">Todas as turmas</option>
        ${optionHTML}
      `;
    }

    // select do modal pagamento (por aluno)
    if (this.els.paymentStudent) {
      const students = [...this.data.students].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      this.els.paymentStudent.innerHTML = students.map(s => {
        const c = this.data.classes.find(x => x.id === s.classId);
        const cName = c ? c.name : 'Sem turma';
        return `<option value="${s.id}">${s.name} • ${cName}</option>`;
      }).join('');
    }
  },

  renderDashboard() {
    const totals = ADM_Calc.globalTotals(this.data);

    // Header
    const classCount = this.data.classes.length;
    const studentCount = this.data.students.length;

    if (this.els.dashHeader) {
      this.els.dashHeader.innerHTML = `
        <h2>Visão Geral</h2>
        <p style="color:var(--text-muted);">
          ${classCount} turma(s) • ${studentCount} aluno(s) • ${totals.percent}% quitado no geral.
        </p>
      `;
    }

    // Cards
    if (this.els.dashCards) {
      this.els.dashCards.innerHTML = `
        <div class="dash-card">
          <span style="color:var(--text-muted); font-size:0.8rem; text-transform:uppercase;">Contratado (Geral)</span>
          <h3 style="font-size:2rem; color:#fff; margin:10px 0;">${ADM_Utils.formatCurrency(totals.contractTotal)}</h3>
          <div class="inline-progress" style="width: 100%; height: 8px;">
            <div class="progress-bar-fill" style="width:${totals.percent}%;"></div>
          </div>
          <p style="font-size:0.8rem; margin-top:8px; color:var(--text-muted);">${totals.percent}% quitado</p>
        </div>

        <div class="dash-card">
          <span style="color:var(--text-muted); font-size:0.8rem; text-transform:uppercase;">Recebido</span>
          <h3 style="font-size:2rem; color:#fff; margin:10px 0;">${ADM_Utils.formatCurrency(totals.paidTotal)}</h3>
          <p style="color:var(--text-muted); line-height:1.6;">
            Em aberto: <span style="color:#fff; font-weight:600;">${ADM_Utils.formatCurrency(totals.openTotal)}</span>
          </p>
        </div>

        <div class="dash-card">
          <span style="color:var(--text-muted); font-size:0.8rem; text-transform:uppercase;">Pendências</span>
          <h3 style="font-size:1.8rem; color:#f1c40f; margin:10px 0;">${totals.studentsWithOpen}</h3>
          <p style="color:var(--text-muted);">aluno(s) com saldo em aberto.</p>
        </div>
      `;
    }

    // Movimentações (últimos pagamentos)
    if (this.els.dashMovements) {
      const sorted = [...this.data.payments].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const last = sorted.slice(0, 6);

      if (last.length === 0) {
        this.els.dashMovements.innerHTML = `
          <tr><td colspan="4" style="color:var(--text-muted);">Nenhum pagamento registrado ainda.</td></tr>
        `;
      } else {
        this.els.dashMovements.innerHTML = last.map(p => {
          const stu = this.data.students.find(s => s.id === p.studentId);
          const cls = stu ? this.data.classes.find(c => c.id === stu.classId) : null;

          return `
            <tr>
              <td>${ADM_Utils.formatDateISOToBR(p.date)}</td>
              <td>${stu ? stu.name : '—'}</td>
              <td>${cls ? cls.name : '—'}</td>
              <td>${ADM_Utils.formatCurrency(Number(p.value) || 0)}</td>
            </tr>
          `;
        }).join('');
      }
    }

    // Insights rápidos
    if (this.els.quickInsights) {
      const topOpen = this.getTopOpenStudents(5);
      const insights = topOpen.length
        ? topOpen.map(item => `
            <div class="adm-insight-row">
              <div>
                <p class="adm-insight-title">${item.student.name}</p>
                <p class="adm-insight-sub">${item.className}</p>
              </div>
              <div style="text-align:right;">
                <p class="adm-insight-amount">${ADM_Utils.formatCurrency(item.openTotal)}</p>
                <p class="adm-insight-sub">${item.percent}% quitado</p>
              </div>
            </div>
          `).join('')
        : `<p style="color:var(--text-muted);">Nenhuma pendência no momento.</p>`;

      this.els.quickInsights.innerHTML = `
        <p style="color:var(--text-muted); margin:0 0 12px 0;">
          Maiores saldos em aberto
        </p>
        ${insights}
      `;
    }
  },

  renderClasses() {
    // Summary card
    if (this.els.classSummary) {
      const totals = ADM_Calc.globalTotals(this.data);
      this.els.classSummary.innerHTML = `
        <h3 style="margin-top:0;">Resumo geral</h3>
        <p style="color:var(--text-muted); line-height: 1.7;">
          Contratado: <b style="color:#fff;">${ADM_Utils.formatCurrency(totals.contractTotal)}</b><br/>
          Pago: <b style="color:#fff;">${ADM_Utils.formatCurrency(totals.paidTotal)}</b><br/>
          Em aberto: <b style="color:#fff;">${ADM_Utils.formatCurrency(totals.openTotal)}</b><br/>
        </p>
        <div class="inline-progress" style="width: 100%; height: 10px;">
          <div class="progress-bar-fill" style="width:${totals.percent}%;"></div>
        </div>
        <p style="font-size:0.8rem; margin-top:10px; color:var(--text-muted);">${totals.percent}% quitado</p>
      `;
    }

    // Table
    if (!this.els.classesTable) return;

    const classes = [...this.data.classes].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

    if (classes.length === 0) {
      this.els.classesTable.innerHTML = `
        <tr><td colspan="8" style="color:var(--text-muted);">Nenhuma turma cadastrada.</td></tr>
      `;
      return;
    }

    this.els.classesTable.innerHTML = classes.map(c => {
      const t = ADM_Calc.classTotals(this.data, c.id);

      return `
        <tr>
          <td><b style="color:#fff;">${c.name}</b></td>
          <td>${this.renderLevelBadge(c.level)}</td>
          <td>${t.studentsCount}</td>
          <td>${ADM_Utils.formatCurrency(t.contractTotal)}</td>
          <td>${ADM_Utils.formatCurrency(t.paidTotal)}</td>
          <td>${ADM_Utils.formatCurrency(t.openTotal)}</td>
          <td>
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="inline-progress">
                <div class="progress-bar-fill" style="width:${t.percent}%;"></div>
              </div>
              <span style="color:var(--text-muted); font-size:0.8rem;">${t.percent}%</span>
            </div>
          </td>
          <td style="text-align:right;">
            <button class="btn btn-outline btn-sm" type="button"
              data-action="view-class-students" data-class-id="${c.id}">
              <i class="ph ph-eye"></i>
            </button>
            <button class="btn btn-outline btn-sm" type="button"
              data-action="delete-class" data-class-id="${c.id}">
              <i class="ph ph-trash"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Bind row actions
    this.els.classesTable.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        const classId = btn.getAttribute('data-class-id');
        if (action === 'view-class-students') {
          // Vai para Alunos e filtra pela turma
          this.switchView('adm-alunos', document.querySelector('.dash-nav-btn[data-view="adm-alunos"]'));
          if (this.els.filterClass) this.els.filterClass.value = classId;
          this.renderStudents();
        }
        if (action === 'delete-class') {
          this.deleteClass(classId);
        }
      });
    });
  },

  renderStudents() {
    if (!this.els.studentsTable) return;

    const selectedClass = this.els.filterClass ? this.els.filterClass.value : 'all';
    const query = (this.els.filterSearch ? this.els.filterSearch.value : '').trim().toLowerCase();

    let students = [...this.data.students];

    if (selectedClass && selectedClass !== 'all') {
      students = students.filter(s => s.classId === selectedClass);
    }
    if (query) {
      students = students.filter(s => (s.name || '').toLowerCase().includes(query));
    }

    students.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

    if (students.length === 0) {
      this.els.studentsTable.innerHTML = `
        <tr><td colspan="9" style="color:var(--text-muted);">Nenhum aluno encontrado para os filtros atuais.</td></tr>
      `;
      return;
    }

    this.els.studentsTable.innerHTML = students.map(s => {
      const cls = this.data.classes.find(c => c.id === s.classId);
      const paid = ADM_Calc.paidTotalForStudent(this.data, s.id);
      const open = Math.max((Number(s.contractTotal) || 0) - paid, 0);
      const percent = ADM_Calc.percentPaidForStudent(this.data, s);
      const status = this.getStudentStatus(s);

      return `
        <tr>
          <td><b style="color:#fff;">${s.name}</b></td>
          <td>${cls ? cls.name : '—'}</td>
          <td>${cls ? this.renderLevelBadge(cls.level) : '—'}</td>
          <td>${ADM_Utils.formatCurrency(Number(s.contractTotal) || 0)}</td>
          <td>${ADM_Utils.formatCurrency(paid)}</td>
          <td>${ADM_Utils.formatCurrency(open)}</td>
          <td>
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="inline-progress">
                <div class="progress-bar-fill" style="width:${percent}%;"></div>
              </div>
              <span style="color:var(--text-muted); font-size:0.8rem;">${percent}%</span>
            </div>
          </td>
          <td>${this.renderStatusBadge(status)}</td>
          <td style="text-align:right;">
            <button class="btn btn-outline btn-sm" type="button"
              data-action="add-payment" data-student-id="${s.id}">
              <i class="ph ph-plus-circle"></i>
            </button>
            <button class="btn btn-outline btn-sm" type="button"
              data-action="delete-student" data-student-id="${s.id}">
              <i class="ph ph-trash"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Bind row actions
    this.els.studentsTable.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        const studentId = btn.getAttribute('data-student-id');

        if (action === 'add-payment') this.openPaymentModal(studentId);
        if (action === 'delete-student') this.deleteStudent(studentId);
      });
    });
  },

  renderFinance() {
    const totals = ADM_Calc.globalTotals(this.data);

    // Highlight card (estilo semelhante ao destaque do painel do aluno)
    if (this.els.financeHighlight) {
      this.els.financeHighlight.innerHTML = `
        <div class="adm-finance-highlight">
          <div class="adm-finance-highlight-inner">
            <div>
              <h3 style="font-size:1.1rem; margin:0;">Resumo financeiro</h3>
              <h1 style="font-size:3rem; margin: 8px 0; font-weight:700;">${ADM_Utils.formatCurrency(totals.contractTotal)}</h1>
              <p style="font-weight:500; margin:0;">
                Pago: <b>${ADM_Utils.formatCurrency(totals.paidTotal)}</b> •
                Em aberto: <b>${ADM_Utils.formatCurrency(totals.openTotal)}</b>
              </p>

              <div style="margin-top:14px;">
                <div class="inline-progress" style="width: 100%; height: 10px;">
                  <div class="progress-bar-fill" style="width:${totals.percent}%;"></div>
                </div>
                <p style="margin-top:10px; color: rgba(0,0,0,0.7); font-weight: 700;">
                  ${totals.percent}% quitado
                </p>
              </div>
            </div>
          </div>
          <i class="ph ph-currency-dollar" aria-hidden="true"></i>
        </div>
      `;
    }

    // Financeiro por turma
    if (this.els.financeByClass) {
      const classes = [...this.data.classes].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      if (classes.length === 0) {
        this.els.financeByClass.innerHTML = `<tr><td colspan="6" style="color:var(--text-muted);">Nenhuma turma cadastrada.</td></tr>`;
      } else {
        this.els.financeByClass.innerHTML = classes.map(c => {
          const t = ADM_Calc.classTotals(this.data, c.id);
          return `
            <tr>
              <td><b style="color:#fff;">${c.name}</b></td>
              <td>${this.renderLevelBadge(c.level)}</td>
              <td>${ADM_Utils.formatCurrency(t.contractTotal)}</td>
              <td>${ADM_Utils.formatCurrency(t.paidTotal)}</td>
              <td>${ADM_Utils.formatCurrency(t.openTotal)}</td>
              <td>
                <div style="display:flex; align-items:center; gap:10px;">
                  <div class="inline-progress">
                    <div class="progress-bar-fill" style="width:${t.percent}%;"></div>
                  </div>
                  <span style="color:var(--text-muted); font-size:0.8rem;">${t.percent}%</span>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    // Financeiro por aluno
    if (this.els.financeByStudent) {
      const students = [...this.data.students].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      if (students.length === 0) {
        this.els.financeByStudent.innerHTML = `<tr><td colspan="7" style="color:var(--text-muted);">Nenhum aluno cadastrado.</td></tr>`;
      } else {
        this.els.financeByStudent.innerHTML = students.map(s => {
          const cls = this.data.classes.find(c => c.id === s.classId);
          const paid = ADM_Calc.paidTotalForStudent(this.data, s.id);
          const open = Math.max((Number(s.contractTotal) || 0) - paid, 0);
          const percent = ADM_Calc.percentPaidForStudent(this.data, s);

          return `
            <tr>
              <td><b style="color:#fff;">${s.name}</b></td>
              <td>${cls ? cls.name : '—'}</td>
              <td>${ADM_Utils.formatCurrency(Number(s.contractTotal) || 0)}</td>
              <td>${ADM_Utils.formatCurrency(paid)}</td>
              <td>${ADM_Utils.formatCurrency(open)}</td>
              <td>
                <div style="display:flex; align-items:center; gap:10px;">
                  <div class="inline-progress">
                    <div class="progress-bar-fill" style="width:${percent}%;"></div>
                  </div>
                  <span style="color:var(--text-muted); font-size:0.8rem;">${percent}%</span>
                </div>
              </td>
              <td style="text-align:right;">
                <button class="btn btn-outline btn-sm" type="button" data-action="add-payment" data-student-id="${s.id}">
                  <i class="ph ph-plus-circle"></i>
                </button>
              </td>
            </tr>
          `;
        }).join('');

        // Bind buttons in this table too
        this.els.financeByStudent.querySelectorAll('[data-action="add-payment"]').forEach(btn => {
          btn.addEventListener('click', () => {
            const studentId = btn.getAttribute('data-student-id');
            this.openPaymentModal(studentId);
          });
        });
      }
    }

    // Movimentações (histórico)
    if (this.els.paymentsTable) {
      const sorted = [...this.data.payments].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      if (sorted.length === 0) {
        this.els.paymentsTable.innerHTML = `<tr><td colspan="5" style="color:var(--text-muted);">Nenhum pagamento registrado.</td></tr>`;
      } else {
        this.els.paymentsTable.innerHTML = sorted.map(p => {
          const stu = this.data.students.find(s => s.id === p.studentId);
          const cls = stu ? this.data.classes.find(c => c.id === stu.classId) : null;

          return `
            <tr>
              <td>${ADM_Utils.formatDateISOToBR(p.date)}</td>
              <td>${stu ? stu.name : '—'}</td>
              <td>${cls ? cls.name : '—'}</td>
              <td>${p.description || 'Pagamento'}</td>
              <td>${ADM_Utils.formatCurrency(Number(p.value) || 0)}</td>
            </tr>
          `;
        }).join('');
      }
    }

    // Preenche data padrão do modal (se ainda não definida)
    if (this.els.paymentDate && !this.els.paymentDate.value) {
      this.els.paymentDate.value = ADM_Utils.todayISO();
    }
  },

  /* =========================
     AÇÕES DE DADOS
  ========================== */

  deleteStudent(studentId) {
    // Remove pagamentos do aluno
    this.data.payments = this.data.payments.filter(p => p.studentId !== studentId);
    this.data.students = this.data.students.filter(s => s.id !== studentId);

    ADM_Store.save(this.data);
    this.renderAll();
  },

  deleteClass(classId) {
    // Remove alunos e pagamentos vinculados
    const studentIds = this.data.students.filter(s => s.classId === classId).map(s => s.id);
    this.data.payments = this.data.payments.filter(p => !studentIds.includes(p.studentId));
    this.data.students = this.data.students.filter(s => s.classId !== classId);
    this.data.classes = this.data.classes.filter(c => c.id !== classId);

    ADM_Store.save(this.data);
    this.renderAll();
  },

  openPaymentModal(studentId = null) {
    if (!this.els.paymentModal) return;

    // garante opções atualizadas
    this.renderClassOptions();

    if (studentId) {
      this.els.paymentStudent.value = studentId;
    }

    if (this.els.paymentDate) this.els.paymentDate.value = ADM_Utils.todayISO();
    if (this.els.paymentValue) this.els.paymentValue.value = '';
    if (this.els.paymentDesc) this.els.paymentDesc.value = '';

    this.els.paymentModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  },

  closePaymentModal() {
    if (!this.els.paymentModal) return;
    this.els.paymentModal.classList.remove('open');
    document.body.style.overflow = 'hidden'; // mantém o scroll travado no main
  },

  exportJSON() {
    const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `formaturaideal_admin_backup_${ADM_Utils.todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
  },

  importJSON(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object') throw new Error('JSON inválido');

        // valida mínimos
        parsed.classes = Array.isArray(parsed.classes) ? parsed.classes : [];
        parsed.students = Array.isArray(parsed.students) ? parsed.students : [];
        parsed.payments = Array.isArray(parsed.payments) ? parsed.payments : [];

        this.data = parsed;
        ADM_Store.save(this.data);
        this.renderAll();
      } catch (err) {
        alert('Falha ao importar JSON. Verifique o arquivo.');
        console.error(err);
      } finally {
        // permite reimportar o mesmo arquivo
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  },

  /* =========================
     HELPERS UI
  ========================== */

  renderLevelBadge(level) {
    const isMedio = level === 'medio';
    const label = isMedio ? 'Ens. Médio' : 'Ens. Fund.';
    const icon = isMedio ? 'ph ph-graduation-cap' : 'ph ph-book-open';
    const cls = isMedio ? 'badge medio' : 'badge fundamental';
    return `<span class="${cls}"><i class="${icon}"></i> ${label}</span>`;
  },

  getStudentStatus(student) {
    const percent = ADM_Calc.percentPaidForStudent(this.data, student);
    if (percent >= 100) return 'quitado';
    if (percent > 0) return 'parcial';
    return 'aberto';
  },

  renderStatusBadge(status) {
    if (status === 'quitado') return `<span class="status ok">Quitado</span>`;
    if (status === 'parcial') return `<span class="status partial">Parcial</span>`;
    return `<span class="status wait">Em aberto</span>`;
  },

  getTopOpenStudents(limit = 5) {
    const items = this.data.students.map(s => {
      const openTotal = ADM_Calc.openTotalForStudent(this.data, s);
      const percent = ADM_Calc.percentPaidForStudent(this.data, s);
      const cls = this.data.classes.find(c => c.id === s.classId);
      return {
        student: s,
        className: cls ? cls.name : '—',
        openTotal,
        percent
      };
    }).filter(x => x.openTotal > 0);

    items.sort((a, b) => b.openTotal - a.openTotal);
    return items.slice(0, limit);
  }
};

// INIT
document.addEventListener('DOMContentLoaded', () => ADM_App.init());
