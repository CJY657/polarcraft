(function () {
  if (window.self !== window.top) {
    document.body.classList.add('in-iframe');
  }

  const ICONS = {
    arrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    chevron: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    fork: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9"/><path d="M12 12v3"/></svg>',
    book: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    microscope: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/></svg>',
    wave: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/><line x1="2" y1="12" x2="22" y2="12" stroke-opacity="0.35"/></svg>',
    compass: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    gallery: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
    users: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
  };

  const MODULES = [
    {
      id: 'basic-course',
      en: 'Basic Course',
      zh: '基础课',
      desc: '研究型学习知识图谱工作台，联动光路沙盘、定量计算与课题孵化',
      palette: 'mod-teal',
      icon: 'fork',
      featured: true
    },
    {
      id: 'courses',
      en: 'Classic Experiments',
      zh: '经典实验',
      desc: '围绕偏振光学经典实验开展观察与记录，建立物理直觉',
      palette: 'mod-pine',
      icon: 'book'
    },
    {
      id: 'applications',
      en: 'Frontier Applications',
      zh: '前沿应用',
      desc: '探索穆勒矩阵显微、偏振散射与原位检测等前沿方向',
      palette: 'mod-jungle',
      icon: 'microscope'
    },
    {
      id: 'demos',
      en: 'Computational Simulation',
      zh: '计算模拟',
      desc: '交互式操控偏振态、波片与冰洲石双折射光路',
      palette: 'mod-saffron',
      icon: 'wave'
    },
    {
      id: 'devices',
      en: 'Polarization Challenge',
      zh: '偏振挑战',
      desc: '在真实光学案件与器件设计任务中验证定量理解',
      palette: 'mod-sand',
      icon: 'compass'
    },
    {
      id: 'gallery',
      en: 'Achievement Showcase',
      zh: '成果展示',
      desc: '汇集学习者实验作品、学术海报与创意光学装置',
      palette: 'mod-terracotta',
      icon: 'gallery'
    },
    {
      id: 'lab',
      en: 'Virtual Research Group',
      zh: '虚拟课题组',
      desc: '加入开放议题开展协作研究、证据提交与同行评议',
      palette: 'mod-pine',
      icon: 'users'
    }
  ];

  function renderHeader() {
    const slot = document.getElementById('ps-header-slot');
    if (!slot) return;
    slot.innerHTML = `
      <header class="ps-header">
        <div class="ps-header-inner">
          <a class="ps-brand" href="./index.html" title="返回候选方案总览">
            <img src="./assets/logo.png" alt="PolariScope" />
            <span>PolariScope</span>
          </a>
          <nav class="ps-nav" aria-label="主导航">
            <a class="ps-nav-item active" href="#hero">首页</a>
            <a class="ps-nav-item" href="#modules">学习 ${ICONS.chevron}</a>
            <a class="ps-nav-item" href="#modules">探索 ${ICONS.chevron}</a>
            <a class="ps-nav-item" href="#modules">社区 ${ICONS.chevron}</a>
            <a class="ps-nav-item" href="#modules">测验</a>
          </nav>
          <div class="ps-header-actions">
            <button type="button" class="ps-icon-btn" id="theme-toggle-btn" aria-label="切换浅色/深色主题">
              <span id="theme-toggle-icon">${ICONS.moon}</span>
              <span id="theme-toggle-label">暗室</span>
            </button>
            <button type="button" class="ps-header-cta">登录</button>
          </div>
        </div>
      </header>
    `;

    const btn = document.getElementById('theme-toggle-btn');
    const icon = document.getElementById('theme-toggle-icon');
    const label = document.getElementById('theme-toggle-label');

    function applyTheme(t) {
      document.documentElement.setAttribute('data-theme', t);
      if (icon && label) {
        icon.innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
        label.textContent = t === 'dark' ? '暖纸' : '暗室';
      }
      window.dispatchEvent(new CustomEvent('polariscope-theme-change', { detail: { theme: t } }));
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('theme') === 'dark') {
      applyTheme('dark');
    }

    btn && btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });

    window.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'set-theme') {
        applyTheme(ev.data.theme);
      }
    });
  }

  function renderModules() {
    const slot = document.getElementById('ps-modules-slot');
    if (!slot) return;
    slot.innerHTML = `
      <section id="modules" class="modules-section" aria-label="平台模块导航">
        <div class="modules-head">
          <h2>平台模块导航</h2>
          <span class="tabular">共 7 个学习与协作空间</span>
        </div>
        <div class="modules-grid">
          ${MODULES.map((m) => `
            <button type="button" class="module-card ${m.palette}${m.featured ? ' featured' : ''}">
              <div class="module-card-top">
                <span class="module-icon">${ICONS[m.icon]}</span>
                <span>${ICONS.arrow}</span>
              </div>
              <p class="module-en">${m.en}</p>
              <h3 class="module-zh">${m.zh}</h3>
              <p class="module-desc">${m.desc}</p>
            </button>
          `).join('')}
        </div>
      </section>
    `;
  }

  // Physically-inspired Michel-Levy birefringence interference RGB helper (retardation in nm: 0..1600)
  window.PolariScopeOptics = {
    michelLevyRGB: function (retardationNm, crossPolarized) {
      const wavelengths = [650, 532, 460]; // R, G, B nm
      const channels = wavelengths.map((wl) => {
        const phase = (Math.PI * retardationNm) / wl;
        const t = crossPolarized ? Math.pow(Math.sin(phase), 2) : Math.pow(Math.cos(phase), 2);
        return Math.round(Math.max(0, Math.min(1, t)) * 255);
      });
      return channels;
    }
  };

  renderHeader();
  renderModules();
})();
