/* ===== CarView proto v3.4 — Buscar OK, Favoritos, Comparar con checkboxes, Versión Pro (planes), ayuda inteligente ===== */
(function initCarView(){
  if (window.__carviewInit) return;

  function init(){
    if (window.__carviewInit) return;
    window.__carviewInit = true;

    const $  = (s, r=document) => r.querySelector(s);
    const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
    const escapeHTML = (s) => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

    /* === Ajustes de UI solicitados ===
       - Ocultar el panel de encuesta (izquierda)
       - Inyectar y mostrar overlay de instrucciones DENTRO del teléfono al abrir
         y ocultarlo al tocar "Empezar"
    ======================================================================= */
    (function mountPhoneOnboarding(){
      // 1) Oculta la tarjeta de encuesta si existe
      const survey = document.querySelector('.survey-intro');
      if (survey) survey.style.display = 'none';

      // 2) Estilos mínimos del overlay (autocontenidos para no tocar tu CSS)
      const css = `
      .onboard-card{
        position:absolute; inset:56px 14px auto 14px; z-index:50;
        background:rgba(255,255,255,.98);
        border:1px solid #e7e9ef; border-radius:16px; box-shadow:var(--e3);
        padding:14px;
      }
      .onboard-card.is-hidden{ display:none !important; }
      .onboard-card .ob-head{ display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .onboard-card .ob-head h4{ margin:0; font-size:1rem; }
      .onboard-card .ob-dot{
        width:22px; height:22px; border-radius:999px; background:#22c55e;
        box-shadow:0 0 0 0 rgba(34,197,94,.5); animation:hot 1.4s ease-in-out infinite;
      }
      .onboard-card .ob-body{ margin-top:8px; }
      .onboard-card .ob-body p{ margin:6px 0; }
      .onboard-card .ob-muted{ color:var(--muted); }
      .onboard-card .ob-start{
        width:100%; margin-top:12px; border:0; border-radius:12px; padding:12px 14px;
        background:linear-gradient(180deg,var(--brand),var(--brand-2));
        color:#fff; font-weight:900; cursor:pointer; box-shadow:var(--e2); position:relative;
      }`;
      const styleTag = document.createElement('style');
      styleTag.id = 'cv-onboard-style';
      styleTag.textContent = css;
      document.head.appendChild(styleTag);

      // 3) Inserta overlay dentro de la pantalla del teléfono (home)
      const home = $('#homeScreen');
      if (!home || home.querySelector('#cvOnboard')) return; // evita duplicados

      const ob = document.createElement('div');
      ob.id = 'cvOnboard';
      ob.className = 'onboard-card';
      ob.setAttribute('role','dialog');
      ob.setAttribute('aria-modal','true');
      ob.setAttribute('aria-labelledby','obTitle');
      ob.innerHTML = `
        <header class="ob-head">
          <h4 id="obTitle">Instrucciones</h4>
          <div class="ob-dot" aria-hidden="true"></div>
        </header>
        <div class="ob-body">
          <p><b>Compra tu primer auto importado con confianza.</b> Reunimos historial real de autos, precios y señales de riesgo con IA.</p>
          <p><b>Toca / haz click</b> en opciones con <b>punto verde</b> pulsante.</p>
          <p class="ob-muted">Los demás abrirán una vista de demostración.</p>
        </div>
        <button id="obStart" class="ob-start proto-hot">
          <span class="hot-indicator" aria-hidden="true"></span>
          Empezar
        </button>
      `;
      home.appendChild(ob);

      // 4) Cerrar overlay al pulsar "Empezar"
      $('#obStart')?.addEventListener('click', ()=>{
        ob.classList.add('is-hidden');
        home.focus();
      });
    })();
    /* === FIN ajustes onboarding === */

    function showToast(msg, ms=2000){
      const t = document.createElement('div');
      t.className = 'toast';
      t.textContent = msg;
      document.body.appendChild(t);
      getComputedStyle(t).opacity;
      t.classList.add('show');
      setTimeout(()=>{ t.classList.remove('show'); setTimeout(()=>t.remove(), 220); }, ms);
    }

    /* ===== Empezar (se mantiene por compatibilidad; ya no visible) ===== */
    $('#startProto')?.addEventListener('click', () => {
      $('#protoWrap')?.scrollIntoView({ behavior:'smooth', block:'center', inline:'center' });
      setTimeout(()=>$('#homeScreen')?.focus(), 300);
    });

    /* ===== Dots en cards ===== */
    $$('.card .thumb').forEach(t=>{
      if (!t.querySelector('.hot-dot')) {
        const dot = document.createElement('span');
        dot.className = 'hot-dot';
        dot.setAttribute('aria-hidden','true');
        t.appendChild(dot);
      }
    });

    /* ===== Navegación detalle ===== */
    const detailPhone = $('#iphone-detail');
    const dImg   = $('#d-img');
    const dTitle = $('#d-title');
    const dPrice = $('#d-price');
    const dLoc   = $('#d-location');
    const dKm    = $('#d-km');

    function openDetailFromCard(card){
      if(selectionMode){
        const cb = card.querySelector('.car-select');
        if(cb){ cb.checked = !cb.checked; updateCompareUI(); }
        return;
      }
      const d = card.dataset;
      const img = card.querySelector('.thumb img');
      dImg.src = d.img || (img ? img.src : '');
      dImg.alt = d.title || (img ? img.alt : 'Foto vehículo');
      dTitle.textContent = d.title || '—';
      dPrice.textContent = d.price || '—';
      dLoc.textContent   = d.location || '—';
      dKm.textContent    = d.km || '—';

      detailPhone.classList.remove('hidden');
      setTimeout(()=>$('#detailScreen')?.focus(), 60);
      card.querySelector('.hot-dot')?.remove();
    }
    function closeDetail(){ detailPhone.classList.add('hidden'); $('#homeScreen')?.focus(); }
    $('#backBtn')?.addEventListener('click', closeDetail);
    $$('.js-open-detail').forEach(c => c.addEventListener('click', ()=>openDetailFromCard(c)));

    /* ===== Buscar (lupa) ===== */
    $('#btnSearch')?.addEventListener('click', () => {
      const ov = modal(`<span class="pill">Buscar</span>`, `
        <div style="display:flex; gap:8px;">
          <input id="searchInput" type="text" placeholder="Ej. Corolla, Elantra…" style="flex:1; padding:10px; border:1px solid #e1e4ea; border-radius:10px;">
          <button class="btn brand" id="doSearch">Buscar</button>
        </div>
        <div id="searchResults" style="margin-top:10px;"></div>
      `);
      const run = ()=>{
        const q = ov.querySelector('#searchInput').value.toLowerCase().trim();
        const cards = $$('.card');
        const res = ov.querySelector('#searchResults');
        const found = q ? cards.filter(c => (c.dataset.title||c.querySelector('h3')?.textContent||'').toLowerCase().includes(q)) : [];
        res.innerHTML = found.length
          ? `<p class="muted">Resultados:</p>` + found.map(c=>`<div class="fav-item"><img src="${c.querySelector('img').src}"><div style="flex:1"><p class="title">${escapeHTML(c.dataset.title)}</p><p class="meta"><b>${escapeHTML(c.dataset.price)}</b> · ${escapeHTML(c.dataset.km)}</p></div><button class="btn outline go" data-id="${c.dataset.id}">Ver</button></div>`).join('')
          : `<p class="muted">${q?`Sin resultados para “${escapeHTML(q)}”.`:'Escribe para buscar.'}</p>`;
      };
      ov.querySelector('#doSearch')?.addEventListener('click', run);
      ov.querySelector('#searchInput')?.addEventListener('keydown', (e)=>{ if(e.key==='Enter') run(); });
      ov.querySelector('#searchResults')?.addEventListener('click', (e)=>{
        const go = e.target.closest('.go[data-id]');
        if(go){ const card = document.querySelector(`.card[data-id="${go.dataset.id}"]`); if(card){ openDetailFromCard(card); closeOverlay(ov); } }
      });
    });

    /* ===== Menú del hero ===== */
    $('#btnHero')?.addEventListener('click', ()=>{
      modal(`<span class="pill">Acerca de</span>`, `<p><b>CarView</b> es un prototipo educativo: compara, guarda favoritos y revisa un historial resumido (demo).</p>`);
    });
    $('#heroMenu')?.addEventListener('click', ()=>{
      modal(`<span class="pill">Acciones rápidas</span>`,
        `<div class="ai-cta-row">
          <button class="btn brand" id="mFavs">Abrir Favoritos</button>
          <button class="btn outline" id="mCompare">Iniciar comparación</button>
        </div>`,
        (ov)=>{
          ov.querySelector('#mFavs')?.addEventListener('click', ()=>{ closeOverlay(ov); openFavsModal(); });
          ov.querySelector('#mCompare')?.addEventListener('click', ()=>{ closeOverlay(ov); enterSelectionMode(); });
        });
    });

    /* ===== Sort y Filtro ===== */
    const cardsGrid = $('#cards');
    const sortSelect = $('#sortBy');
    const parseMoney = s => Number(String(s).replace(/[^0-9.]/g,'') || 0);
    const parseKm = s => Number(String(s).replace(/[^0-9.]/g,'') || 0);
    function sortCards(by){
      const arr = $$('.card', cardsGrid).map(c=>({
        el:c,
        price: parseMoney(c.dataset.price || c.querySelector('.price')?.textContent || '0'),
        km: parseKm(c.dataset.km || '0')
      }));
      const frag = document.createDocumentFragment();
      switch(by){
        case 'price-asc':  arr.sort((a,b)=>a.price-b.price); break;
        case 'price-desc': arr.sort((a,b)=>b.price-a.price); break;
        case 'km-asc':     arr.sort((a,b)=>a.km-b.km); break;
        case 'km-desc':    arr.sort((a,b)=>b.km-a.km); break;
        default: return;
      }
      arr.forEach(o=>frag.appendChild(o.el));
      cardsGrid.appendChild(frag);
    }
    sortSelect?.addEventListener('change', e=>{ if(e.target.value!=='none') sortCards(e.target.value); });
    $('#filters')?.addEventListener('click', (e)=>{
      const pill = e.target.closest('.pill[data-year]'); if(!pill) return;
      $('#filters').querySelectorAll('.pill[data-year]').forEach(p=>p.classList.remove('is-active'));
      pill.classList.add('is-active');
      const year = pill.dataset.year;
      let visible = 0;
      $$('.card', cardsGrid).forEach(card=>{
        const show = (year==='all'|| card.dataset.year===year);
        card.style.display = show ? '' : 'none';
        if(show) visible++;
      });
      if(!visible) showToast('No hay autos para ese año (prototipo).');
    });

    /* ===== Favoritos ===== */
    const FAV_KEY = 'cv:favs';
    const favsBtn = $('#openFavs');
    const favsCount = $('#favsCount');
    const loadFavs = ()=>{ try{ return JSON.parse(localStorage.getItem(FAV_KEY)) || []; }catch{ return []; } };
    const saveFavs = arr => localStorage.setItem(FAV_KEY, JSON.stringify(arr));
    const isFav = id => loadFavs().includes(id);
    function setFavState(btn, on){ btn.classList.toggle('is-on', on); btn.textContent = on ? '♥' : '♡'; btn.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Agregar a favoritos'); }
    function updateFavCount(){ if(favsCount) favsCount.textContent = String(loadFavs().length); }
    $$('.card').forEach(card=>{
      const id = card.dataset.id;
      const heart = card.querySelector('.fav-toggle'); if(!heart) return;
      setFavState(heart, isFav(id));
      ['click','mousedown','touchstart'].forEach(evt=>heart.addEventListener(evt, ev=>ev.stopPropagation(), {passive:true}));
      heart.addEventListener('click', ()=>{
        const favs = loadFavs(); const i = favs.indexOf(id);
        if(i===-1){ favs.push(id); setFavState(heart,true); showToast('Agregado a favoritos'); }
        else { favs.splice(i,1); setFavState(heart,false); showToast('Quitado de favoritos'); }
        saveFavs(favs); updateFavCount();
      });
    });
    updateFavCount();
    favsBtn?.addEventListener('click', openFavsModal);
    function openFavsModal(){
      const ids = loadFavs();
      const items = ids.map(id=>{
        const c = document.querySelector(`.card[data-id="${id}"]`);
        if(!c) return null;
        return {
          id, img: c.querySelector('img')?.src || '',
          title: c.dataset.title || c.querySelector('h3')?.textContent || 'Auto',
          price: c.dataset.price || c.querySelector('.price')?.textContent || '',
          km: c.dataset.km || ''
        };
      }).filter(Boolean);
      const ov = modal(`<span class="pill">Favoritos</span>`, `
        <h3>Mis autos guardados</h3>
        ${ items.length ? '' : '<p class="muted">Aún no has agregado autos.</p>' }
        <div class="fav-list" style="display:grid; gap:10px; margin-top:8px;">
          ${ items.map(it => `
            <div class="fav-item" data-id="${it.id}">
              <img src="${it.img}" alt="">
              <div style="flex:1;">
                <p class="title">${escapeHTML(it.title)}</p>
                <p class="meta"><b>${escapeHTML(it.price)}</b> · ${escapeHTML(it.km)}</p>
              </div>
              <div style="display:flex; gap:8px;">
                <button class="btn outline go" data-id="${it.id}">Ver</button>
                <button class="btn" data-id="${it.id}" style="background:#e11d48; color:#fff;">Quitar</button>
              </div>
            </div>
          `).join('') }
        </div>
        <div class="ai-cta-row"><button class="btn outline" id="closeFavs">Cerrar</button></div>
      `);
      ov.querySelector('#closeFavs')?.addEventListener('click', ()=>closeOverlay(ov));
      ov.querySelector('.fav-list')?.addEventListener('click', (e)=>{
        const rm = e.target.closest('.btn:not(.outline):not(.go)[data-id]');
        const go = e.target.closest('.go[data-id]');
        if(rm){
          const id = rm.dataset.id;
          const favs = loadFavs().filter(x=>x!==id);
          saveFavs(favs); updateFavCount();
          const heart = document.querySelector(`.card[data-id="${id}"] .fav-toggle`);
          if(heart) setFavState(heart,false);
          rm.closest('.fav-item')?.remove();
          showToast('Quitado de favoritos');
        }
        if(go){
          const id = go.dataset.id; const card = document.querySelector(`.card[data-id="${id}"]`);
          if(card){ openDetailFromCard(card); closeOverlay(ov); }
        }
      });
    }

    /* ===== IA: Comparar (demo) ===== */
    const btnCompare   = $('#btnCompare');
    const compareLabel = $('#compareLabel');
    const compareHint  = $('#compareHint');
    let selectionMode = false;

    const getSelectedCars = () => $$('.card .car-select:checked').map(cb => cb.closest('.card'));
    function enterSelectionMode(){
      selectionMode = true;
      $('#cards')?.classList.add('selection-mode');      
      btnCompare?.classList.remove('attn');

      if(compareHint){ compareHint.hidden = false; compareHint.textContent = 'Selecciona 2 autos.'; }
      if(compareLabel) compareLabel.textContent = 'Comparar ahora (0/2)';
      btnCompare?.setAttribute('disabled', 'true');
      showToast('Selecciona 2 autos para comparar.');
      // activa checkboxes (CSS)
      $$('.card .car-select').forEach(cb=>cb.checked=false);
      if(compareHint){ compareHint.hidden = false; compareHint.textContent = 'Selecciona 2 autos.'; }
      if(compareLabel) compareLabel.textContent = 'Comparar ahora (0/2)';
      btnCompare?.setAttribute('disabled', 'true');
      showToast('Selecciona 2 autos para comparar.');
    }
    function exitSelectionMode(){
      selectionMode = false;
      $('#cards')?.classList.remove('selection-mode');
      if(compareHint) compareHint.hidden = true;
      if(compareLabel) compareLabel.textContent = 'IA: Comparar (demo)';
      btnCompare?.removeAttribute('disabled');
    }
    function updateCompareUI(){
      if(!selectionMode) return;
      const sel = getSelectedCars().length;
      if(compareLabel) compareLabel.textContent = `Comparar ahora (${sel}/2)`;
      if(sel >= 2){
        btnCompare?.removeAttribute('disabled');
        btnCompare?.classList.add('attn');
      }else{
        btnCompare?.setAttribute('disabled','true');
        btnCompare?.classList.remove('attn');
      }
    }
    btnCompare?.addEventListener('click', ()=>{
      if(!selectionMode){ enterSelectionMode(); return; }
      const selected = getSelectedCars();
      if(selected.length < 2){ return; }
      const [a,b] = selected.slice(0,2).map(card => ({
        id: card.dataset.id || '',
        title: card.dataset.title || card.querySelector('h3')?.textContent || 'Auto',
        price: card.dataset.price || card.querySelector('.price')?.textContent || '-',
        km: card.dataset.km || '-',
        img: (card.querySelector('.thumb img')||{}).src || ''
      }));
      exitSelectionMode();
      openAIModal(a,b);
    });
    $$('.select-box, .car-select').forEach(el=>['click','mousedown','touchstart'].forEach(evt=>el.addEventListener(evt, ev=>ev.stopPropagation(), {passive:true})));
    $$('.car-select').forEach(cb => cb.addEventListener('change', updateCompareUI));

    /* ===== Modal de IA (con botón para Planes) ===== */
    function openAIModal(a, b){
      function bulletsFor(car){
        const pros=[], cons=[];
        if(/Corolla/i.test(car.title)){ pros.push('Alta confiabilidad y reventa','Mantenimientos contenidos'); cons.push('Precio de entrada mayor'); }
        if(/Elantra/i.test(car.title)){ pros.push('Precio accesible y buen equipamiento'); cons.push('Depreciación más rápida'); if(/145,?000|145000|km/i.test(car.km)) cons.push('Kilometraje alto (~145,000 km)'); }
        return {pros, cons};
      }
      const A = bulletsFor(a), B = bulletsFor(b);
      const reco = /Corolla/i.test(a.title) ? a.title : b.title;

      const ov = modal(`<span class="pill">IA (demo)</span>`, `
        <h3>Comparación seleccionada</h3>
        <div class="ai-grid">
          <div class="ai-col">
            <h4>🚗 ${escapeHTML(a.title)} — <b>${escapeHTML(a.price)}</b></h4>
            <ul>${A.pros.map(p=>`<li><b>Pro:</b> ${escapeHTML(p)}</li>`).join('')}${A.cons.map(c=>`<li><b>Con:</b> ${escapeHTML(c)}</li>`).join('')}</ul>
          </div>
          <div class="ai-col">
            <h4>🚗 ${escapeHTML(b.title)} — <b>${escapeHTML(b.price)}</b></h4>
            <ul>${B.pros.map(p=>`<li><b>Pro:</b> ${escapeHTML(p)}</li>`).join('')}${B.cons.map(c=>`<li><b>Con:</b> ${escapeHTML(c)}</li>`).join('')}</ul>
          </div>
        </div>

        <div class="ai-reco">🔎 <b>Recomendación:</b> <b>${escapeHTML(reco)}</b> se perfila como la opción más segura.</div>

        <div class="ai-cta-row">
          <button class="btn brand" id="seePlans">Ver planes Pro</button>
          <button class="btn outline" id="closeCompare">Cerrar</button>
        </div>
      `, (node)=>{
          node.querySelector('#seePlans')?.classList.add('cta-pro');
        node.querySelector('#closeCompare')?.addEventListener('click', ()=>closeOverlay(node));
        node.querySelector('#seePlans')?.addEventListener('click', ()=>{
          closeOverlay(node);
          openPlansModal();     // Modal separado con los 3 planes
        });
      });
    }

    /* ===== Modal separado: Versión Pro con 3 planes ===== */
    function openPlansModal(){
      const PLANS = [
        { id:'free',  name:'Gratis', badge:'🆓 Gratis', price:'$0 / mes',
          bullets:['Favoritos y comparación básica','Historial resumido','2 créditos/día (≈60/mes) para comparar con IA'],
          cta:'Elegir', note:'Puedes cambiarlo cuando quieras.' },
        { id:'plus',  name:'Plus',  badge:'⭐ Recomendado', price:'$4.99 / mes',
          bullets:['Alertas de precio + historial ampliado','10 créditos/día (≈300/mes) para IA',
            'Reporte PDF y soporte prioritario','Acceso a cupones de descuento','Servicio de grúa con descuento','Descuento en carwash'],
          cta:'Elegir (recomendado)', note:'Mejor balance precio/beneficio.', recommended:true },
        { id:'pro',   name:'Pro',   badge:'🚀 Pro', price:'$9.99 / mes',
          bullets:['Consultas AI ilimitadas','Asesor humano + red de talleres con descuentos','Grúas 24/7 y verificación avanzada'],
          cta:'Probar Pro', note:'Incluye todo lo de Plus y más.' },
      ];

      const ordered = [
        PLANS.find(p=>p.id==='free'),
        PLANS.find(p=>p.id==='plus'),
        PLANS.find(p=>p.id==='pro'),
      ].filter(Boolean);

      const cardsHtml = ordered.map(p => `
        <article class="plan-card ${p.recommended?'recommended':''}" data-id="${p.id}">
          <span class="plan-badge">${p.badge}</span>
          <div class="plan-head"><h4 class="plan-title">${p.name}</h4></div>
          <p class="plan-price">${p.price}</p>
          <ul class="plan-bullets">${p.bullets.map(b=>`<li>${b}</li>`).join('')}</ul>
          <button class="plan-cta" data-plan="${p.id}" aria-label="Elegir plan ${p.name}">${p.cta}</button>
          ${
            p.id === 'pro'
            ? `<div class="plan-note--all"><span class="note-ico">✨</span> Incluye todo lo de <b>Plus</b> y más.</div>`
            : `<div class="plan-note">${p.note}</div>`
          }
        </article>
      `).join('');

      const body = `
        <div class="plans-wrap">
          <h3 style="margin:0">Ver planes</h3>
          <p class="muted" style="margin:4px 0 6px">Elige el nivel que prefieras. Puedes cambiarlo luego (demo).</p>
          <div class="plans-row">${cardsHtml}</div>
          <div class="ai-cta-row" style="margin-top:8px">
            <button class="btn outline" id="closePlans">Cerrar</button>
          </div>
        </div>
      `;

      const ov = modal(`<span class="pill">Versión Pro</span>`, body, (node)=>{
        node.querySelector('#closePlans')?.addEventListener('click', ()=>closeOverlay(node));

        node.querySelectorAll('.plan-cta').forEach(btn=>{
          btn.addEventListener('click', ()=>{
            const plan = (btn.dataset.plan || 'free').toUpperCase();
            closeOverlay(node);
            showToast(`Plan seleccionado: ${plan}`);
          });
        });

        // 📱 En móvil, centra la card recomendada (PLUS)
        const isMobile = window.matchMedia('(max-width: 480px)').matches;
        if (isMobile){
          const container = node.querySelector('.plans-row');
          const rec = container.querySelector('.plan-card.recommended');
          if(rec){
            const target = rec.offsetLeft - (container.clientWidth - rec.clientWidth)/2;
            container.scrollTo({ left: Math.max(0, target), behavior:'smooth' });
          }
        }
      });

      return ov;
    }

    /* ===== Detalle botones ===== */
    $('#btnAdvanced')?.addEventListener('click', ()=>{
      const ov = modal(`<span class="pill">Filtros avanzados</span>`, `<p>Estado, transmisión, combustible, color, extras (demo).</p><div class="ai-cta-row"><button class="btn outline" id="x">Cerrar</button></div>`);
      ov.querySelector('#x')?.addEventListener('click', ()=>closeOverlay(ov));
    });
    $('#btnSeal')?.addEventListener('click', ()=>{
      modal(`<span class="pill">Sello de verificación</span>`, `<p>Validación simulada: identidad del vendedor, peritaje mecánico, revisión de papeles.</p>`);
    });
    $('#btnBuy')?.addEventListener('click', ()=>showToast('Proceso de compra (demo)…'));
    $('#btnPhotos')?.addEventListener('click', ()=>{
      const src = $('#d-img')?.src || '';
      const ov = modal(`<span class="pill">Galería</span>`, `<img src="${src}" alt="" style="width:100%; height:auto; border-radius:12px;"><div class="ai-cta-row"><button class="btn outline" id="c">Cerrar</button></div>`);
      ov.querySelector('#c')?.addEventListener('click', ()=>closeOverlay(ov));
    });
    $('#btnHistory')?.addEventListener('click', ()=>{
      const title = $('#d-title')?.textContent || 'Vehículo';
      const km    = $('#d-km')?.textContent || '—';
      const ov = modal(`<span class="pill">Historial</span>`, `
        <h3>${escapeHTML(title)} — Historial resumido</h3>
        <p class="muted">Kilometraje reportado: <b>${escapeHTML(km)}</b></p>
        <div class="ai-grid">
          <div class="ai-col"><h4>🧾 Resumen</h4><ul><li>Dueños registrados: <b>2</b></li><li>Estado legal: <b>sin reporte</b></li><li>Uso anterior: <b>particular</b></li><li>ITV: <b>al día</b></li></ul></div>
          <div class="ai-col"><h4>🛠️ Mantenimientos</h4><ul><li>2023-09: Frenos</li><li>2022-12: Batería</li><li>2022-06: Servicio mayor</li></ul></div>
        </div>
        <div class="ai-cta-row"><button class="btn brand" id="closeH">Cerrar</button></div>
      `);
      ov.querySelector('#closeH')?.addEventListener('click', ()=>closeOverlay(ov));
    });

    /* ===== Ayuda (burbuja con posición inteligente) ===== */
    function openHelp(){
      modal(`<span class="pill">Ayuda</span>`, `
        <ul style="line-height:1.6">
          <li>💡 Marca <b>2 autos</b> y pulsa <b>IA: Comparar</b>.</li>
          <li>❤️ Usa el corazón para <b>guardar favoritos</b>.</li>
          <li>🔍 Toca <b>Buscar</b> para filtrar por nombre.</li>
          <li>🛈 En detalle ve <b>historial</b> y <b>sello</b>.</li>
        </ul>
        <div class="ai-cta-row">
          <button class="btn brand" id="goFavs">Ver Favoritos</button>
          <button class="btn outline" id="closeHelp">Cerrar</button>
        </div>
      `, (ov)=>{
        ov.querySelector('#goFavs')?.addEventListener('click', ()=>{ closeOverlay(ov); openFavsModal(); });
        ov.querySelector('#closeHelp')?.addEventListener('click', ()=>closeOverlay(ov));
      });
    }
    $('#helpBubbleHome')?.addEventListener('click', openHelp);
    $('#helpBubbleDetail')?.addEventListener('click', openHelp);

    // Reubicar burbuja si tapa contenido
    attachSmartHelpBubble('homeScreen','helpBubbleHome');
    attachSmartHelpBubble('detailScreen','helpBubbleDetail');

    function attachSmartHelpBubble(screenId, bubbleId){
      const wrap  = document.getElementById(screenId);
      const bub   = document.getElementById(bubbleId);
      if(!wrap || !bub) return;

      const candidates = [
        document.querySelector('#btnCompare')?.closest('.ai-cta') || null,
        document.querySelector('#qaVerified')?.closest('.quick-actions') || null,
        wrap.querySelector('.tabbar') || null
      ].filter(Boolean);

      function reposition(){
        bub.classList.remove('help-left');
        const bRect = bub.getBoundingClientRect();
        const overlap = candidates.some(el=>{
          const r = el.getBoundingClientRect();
          return !(bRect.right < r.left || bRect.left > r.right || bRect.bottom < r.top || bRect.top > r.bottom);
        });
        if(overlap) bub.classList.add('help-left');
      }
      wrap.addEventListener('scroll', ()=>requestAnimationFrame(reposition), {passive:true});
      window.addEventListener('resize', ()=>requestAnimationFrame(reposition), {passive:true});
      setTimeout(reposition, 120);
    }

    /* ===== Tabbar (demo) ===== */
    function openTab(name){
      if(name==='home'){ showToast('Ya estás en Inicio'); return; }
      const content = {
        buscar: `<p>Usa el icono 🔍 para buscar.</p>`,
        publicar: `<p>Flujo de publicación (demo).</p>`,
        perfil: `<p>Perfil y favoritos (demo).</p>`
      }[name] || `<p>${name}</p>`;
      modal(`<span class="pill">${name[0].toUpperCase()+name.slice(1)}</span>`, content);
    }
    $$('.tabbar button').forEach(b=>{
      b.addEventListener('click', ()=>{
        $$('.tabbar button').forEach(x=>x.classList.remove('active'));
        b.classList.add('active');
        openTab(b.dataset.tab || 'home');
      });
    });

    /* ===== Scroll helpers ===== */
    bindScrollButtons('homeScreen','scrollUp','scrollDown');
    bindScrollButtons('detailScreen','scrollUpDetail','scrollDownDetail');
    function bindScrollButtons(wrapperId, upId, downId){
      const wrap = document.getElementById(wrapperId);
      const up   = document.getElementById(upId);
      const down = document.getElementById(downId);
      if(!wrap || !up || !down) return;
      const step = 240;
      up.addEventListener('click', ()=>wrap.scrollBy({top:-step, behavior:'smooth'}));
      down.addEventListener('click', ()=>wrap.scrollBy({top: step, behavior:'smooth'}));
      const update = ()=>{
        up.style.opacity = wrap.scrollTop > 12 ? 1 : .4;
        const max = wrap.scrollHeight - wrap.clientHeight - 12;
        down.style.opacity = wrap.scrollTop < max ? 1 : .4;
      };
      wrap.addEventListener('scroll', update, {passive:true});
      update();
    }

    /* ===== Modal genérico ===== */
    function modal(pillHtml, bodyHtml, onMount){
      let root = document.getElementById('modalRoot');
      if(!root){ root = document.createElement('div'); root.id='modalRoot'; document.body.appendChild(root); }
      const ov = document.createElement('div');
      ov.className = 'ov';
      ov.innerHTML = `
        <div class="card-lg">
          <header>${pillHtml}<button class="x btn outline" aria-label="Cerrar">✕</button></header>
          ${bodyHtml}
        </div>`;
      root.appendChild(ov);
      requestAnimationFrame(()=>ov.classList.add('open'));
      const close = ()=>closeOverlay(ov);
      ov.addEventListener('click', (e)=>{ if(e.target === ov) close(); });
      ov.querySelector('.x')?.addEventListener('click', close);
      onMount?.(ov);
      return ov;
    }
    function closeOverlay(ov){ ov.classList.remove('open'); setTimeout(()=>ov.remove(), 180); }
  }

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* === Mini help bubble: no invasiva, auto-oculta y con reposición inteligente === */
(function smartHelp(){
  // Aplica a ambas pantallas si existen
  setupBubble('homeScreen',  'helpBubbleHome');
  setupBubble('detailScreen','helpBubbleDetail');

  function setupBubble(screenId, bubbleId){
    const wrap = document.getElementById(screenId);
    const bub  = document.getElementById(bubbleId);
    if(!wrap || !bub) return;

    // Accesibilidad + tooltip
    bub.setAttribute('role','button');
    bub.setAttribute('tabindex','0');
    if(!bub.getAttribute('aria-label')) bub.setAttribute('aria-label','Ayuda');
    if(!bub.getAttribute('title'))      bub.setAttribute('title','Ayuda');

    // Referencias que no queremos tapar
    const candidates = [
      document.querySelector('#btnCompare')?.closest('.ai-cta') || null,
      document.querySelector('#qaVerified')?.closest('.quick-actions') || null,
      wrap.querySelector('.tabbar') || null
    ].filter(Boolean);

    // Reposición si hay solape
    function reposition(){
      bub.classList.remove('help-left');
      const b = bub.getBoundingClientRect();
      const overlap = candidates.some(el=>{
        const r = el.getBoundingClientRect();
        return !(b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom);
      });
      if(overlap) bub.classList.add('help-left');
    }
    // Auto-ocultar mientras se scrollea y mostrar al parar
    let t;
    function hide(){ bub.classList.add('hidden'); }
    function show(){ bub.classList.remove('hidden'); reposition(); }
    wrap.addEventListener('scroll', ()=>{
      hide(); clearTimeout(t); t = setTimeout(show, 700);
    }, {passive:true});
    window.addEventListener('resize', ()=>{ requestAnimationFrame(reposition); }, {passive:true});
    // Primer posicionamiento
    setTimeout(reposition, 120);

    // Tecla Enter/Space también abre la ayuda
    bub.addEventListener('keydown', (e)=>{
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); bub.click(); }
    });
  }
})();

/* === HELP BUBBLE v2 === */
// Aplica a Home y Detalle si existen
setupHelpBubble('homeScreen','helpBubbleHome');
setupHelpBubble('detailScreen','helpBubbleDetail');

function setupHelpBubble(screenId, bubbleId){
  const wrap = document.getElementById(screenId);
  const bub  = document.getElementById(bubbleId);
  if(!wrap || !bub) return;

  // Reemplaza el contenido por icono + etiqueta si no existe aún
  if(!bub.querySelector('.hb-ico')){
    bub.innerHTML = '<span class="hb-ico">?</span><span class="hb-tag">Ayuda</span>';
  }

  // Accesibilidad
  bub.setAttribute('role','button');
  bub.setAttribute('tabindex','0');
  bub.setAttribute('aria-label','Ayuda');
  bub.setAttribute('title','Ayuda');

  // Mostrar etiqueta breve al cargar
  bub.classList.add('show-tag');
  setTimeout(()=>bub.classList.remove('show-tag'), 1800);

  // Etiqueta al tocar (mobile) sin abrir el modal
  let tagTimer=null;
  bub.addEventListener('touchstart', ()=>{
    bub.classList.add('show-tag');
    clearTimeout(tagTimer);
    tagTimer = setTimeout(()=>bub.classList.remove('show-tag'), 1200);
  }, {passive:true});

  // Tecla Enter/Space abre ayuda
  bub.addEventListener('keydown', (e)=>{
    if(e.key==='Enter' || e.key===' '){ e.preventDefault(); bub.click(); }
  });

  // Reubicación si tapa IA/Verificados/tabbar
  const candidates = [
    document.querySelector('#btnCompare')?.closest('.ai-cta') || null,
    document.querySelector('#qaVerified')?.closest('.quick-actions') || null,
    wrap.querySelector('.tabbar') || null
  ].filter(Boolean);

  function reposition(){
    bub.classList.remove('help-left');
    const b = bub.getBoundingClientRect();
    const overlap = candidates.some(el=>{
      const r = el.getBoundingClientRect();
      return !(b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom);
    });
    if(overlap) bub.classList.add('help-left');
  }

  // Auto-ocultar al scrollear, mostrar al parar
  let t;
  function hide(){ bub.classList.add('hidden'); }
  function show(){ bub.classList.remove('hidden'); reposition(); }
  wrap.addEventListener('scroll', ()=>{ hide(); clearTimeout(t); t=setTimeout(show, 700); }, {passive:true});
  window.addEventListener('resize', ()=>requestAnimationFrame(reposition), {passive:true});
  setTimeout(reposition, 120);
}