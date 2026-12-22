(function(){
  const LETTERS = ['A','B','C','D'];
  const STORAGE_KEY = 'kit_interpretar_v2_state';

  function loadState(){
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { level: 1, done: {}, stars: 0, skills: { Literal:[0,0], Inferencia:[0,0], Vocabulario:[0,0], 'Idea principal':[0,0] } };
    } catch(e){
      return { level: 1, done: {}, stars: 0, skills: { Literal:[0,0], Inferencia:[0,0], Vocabulario:[0,0], 'Idea principal':[0,0] } };
    }
  }
  function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); updateTopStars(); }

  let state = loadState();
  let activeCh = null;
  let qIdx = 0;
  let firstTryClean = true;
  let activeClue = '';
  let sessionCorrect = 0;
  let testAnswers = {};

  function updateTopStars(){
    document.getElementById('topStars').textContent = `⭐ ${state.stars} ${state.stars===1?'estrella':'estrellas'}`;
  }

  window.switchMode = function(mode){
    document.querySelectorAll('.mtab').forEach(b=>b.classList.toggle('active', b.dataset.mode===mode));
    document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active', p.id==='mode-'+mode));
    if(mode==='trainer'){ closeChallenge(); renderLevelGrid(); }
    if(mode==='test') renderTest();
    if(mode==='parent') renderParentSummary();
  };

  window.setLevel = function(lvl){
    state.level = lvl;
    saveState();
    document.querySelectorAll('.lpill').forEach(b=>b.classList.toggle('active', +b.dataset.lvl===lvl));
    renderLevelGrid();
  };

  function renderLevelGrid(){
    document.querySelectorAll('.lpill').forEach(b=>b.classList.toggle('active', +b.dataset.lvl===state.level));
    const list = window.KIT_CHALLENGES.filter(c=>c.level===state.level);
    const doneCount = list.filter(c=>state.done[c.num]).length;
    document.getElementById('progLabel').textContent = `Progreso Nivel ${state.level}: ${doneCount} / ${list.length} desafíos completados`;
    document.getElementById('progFill').style.width = `${Math.round(doneCount/list.length*100)}%`;

    document.getElementById('challengeGrid').innerHTML = list.map(c=>{
      const isDone = !!state.done[c.num];
      const art = window.KIT_ART[c.art] || '';
      return `<div class="ch-card ${isDone?'done':''}" onclick="openChallenge(${c.num})">
        <div class="ch-thumb">
          ${art}
          <span class="ch-num-tag">DESAFÍO ${c.num}</span>
          ${isDone?'<span class="ch-done-tag">✓ COMPLETADO</span>':''}
        </div>
        <div class="ch-info">
          <small>${c.theme} · ${c.age}</small>
          <b>${c.title}</b>
        </div>
      </div>`;
    }).join('');
  }

  window.openChallenge = function(num){
    activeCh = window.KIT_CHALLENGES.find(c=>c.num===num);
    if(!activeCh) return;
    qIdx = 0;
    firstTryClean = true;
    activeClue = '';
    sessionCorrect = 0;
    document.getElementById('trainerListWrap').style.display = 'none';
    document.getElementById('trainerReaderWrap').style.display = 'block';
    document.getElementById('rTheme').textContent = `${activeCh.theme.toUpperCase()} · NIVEL ${activeCh.level}`;
    document.getElementById('rDesBadge').textContent = `DESAFÍO ${activeCh.num}`;
    document.getElementById('rTitle').textContent = activeCh.title;
    document.getElementById('rArt').innerHTML = window.KIT_ART[activeCh.art] || '';
    document.getElementById('rVocab').innerHTML = activeCh.vocab.map(([w,d])=>`<div><b>${w}:</b> ${d}</div>`).join('');
    document.getElementById('rCurio').textContent = activeCh.curiosity;
    renderStoryText();
    renderQuestion();
    window.scrollTo({top: 120, behavior: 'smooth'});
  };

  window.closeChallenge = function(){
    activeCh = null;
    document.getElementById('trainerReaderWrap').style.display = 'none';
    document.getElementById('trainerListWrap').style.display = 'block';
    renderLevelGrid();
  };

  function renderStoryText(){
    const html = activeCh.paragraphs.map(p=>{
      if(activeClue && p.includes(activeClue)){
        return `<p>${p.replace(activeClue, `<mark class="clue-hl">${activeClue}</mark>`)}</p>`;
      }
      return `<p>${p}</p>`;
    }).join('');
    document.getElementById('rText').innerHTML = html;
  }

  function renderQuestion(){
    const box = document.getElementById('rQuizBox');
    if(qIdx >= activeCh.questions.length){
      const earned = Math.max(1, sessionCorrect);
      if(!state.done[activeCh.num]){
        state.done[activeCh.num] = { score: sessionCorrect, total: activeCh.questions.length, at: Date.now() };
        state.stars += earned;
        saveState();
      }
      box.innerHTML = `
        <div style="text-align:center;padding:14px 6px;">
          <div style="font-size:48px;margin-bottom:6px;">🏆</div>
          <h3 style="font-family:'Poppins',sans-serif;font-size:22px;color:var(--green);margin-bottom:6px;">¡Desafío ${activeCh.num} Completado!</h3>
          <p style="font-size:14.5px;color:var(--ink);margin-bottom:12px;">Acertaste <b>${sessionCorrect} de ${activeCh.questions.length}</b> al primer intento y ganaste <b>+${earned} estrellas</b> ⭐</p>
          <div class="mini-pill-box gold" style="text-align:left;margin-bottom:14px;">
            <b>🎨 RETO CREATIVO PARA CONVERSAR EN CASA</b>
            <div>${activeCh.open_prompt}</div>
          </div>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <button class="btn blue" onclick="openNextChallenge()">Siguiente Desafío →</button>
            <button class="btn outline" onclick="closeChallenge()">Ver todos</button>
          </div>
        </div>`;
      return;
    }

    const q = activeCh.questions[qIdx];
    box.innerHTML = `
      <div class="q-step-row">
        <span style="font-weight:800;font-size:13px;color:var(--plum-dark);">Pregunta ${qIdx+1} de ${activeCh.questions.length}</span>
        <span class="skill-badge">${q.skill.toUpperCase()}</span>
      </div>
      <div class="q-prompt">${q.q}</div>
      <div id="optsWrap">
        ${q.options.map((op, i)=>`
          <button class="opt-btn" id="opt_${i}" onclick="answerQ(${i})">
            <span class="opt-letter">${LETTERS[i]}</span>
            <span>${op}</span>
          </button>
        `).join('')}
      </div>
      <div class="feedback-box" id="qFeedback"></div>
      <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;">
        <button class="btn outline" style="padding:7px 12px;font-size:12px;" onclick="showClueManual()">💡 Ver pista en el texto</button>
        <button class="btn gold" id="nextQBtn" style="display:none;padding:9px 16px;" onclick="nextQuestion()">Siguiente pregunta →</button>
      </div>
    `;
  }

  window.showClueManual = function(){
    const q = activeCh.questions[qIdx];
    activeClue = q.clue;
    renderStoryText();
    const fb = document.getElementById('qFeedback');
    fb.className = 'feedback-box show hint';
    fb.innerHTML = '💡 <b>Pista activada:</b> mira la frase resaltada en amarillo dentro de la lectura arriba.';
  };

  window.answerQ = function(choice){
    const q = activeCh.questions[qIdx];
    const fb = document.getElementById('qFeedback');
    const btn = document.getElementById('opt_'+choice);

    if(choice === q.answer){
      btn.classList.add('ok');
      document.querySelectorAll('#optsWrap .opt-btn').forEach(b=>b.disabled=true);
      activeClue = q.clue;
      renderStoryText();
      if(firstTryClean){
        sessionCorrect++;
        const sk = state.skills[q.skill] || [0,0];
        sk[0]++; sk[1]++; state.skills[q.skill] = sk;
        saveState();
      }
      fb.className = 'feedback-box show ok';
      fb.innerHTML = `✅ <b>¡Excelente!</b> ${q.exp}`;
      document.getElementById('nextQBtn').style.display = 'inline-flex';
    } else {
      btn.classList.add('bad');
      btn.disabled = true;
      if(firstTryClean){
        firstTryClean = false;
        const sk = state.skills[q.skill] || [0,0];
        sk[1]++; state.skills[q.skill] = sk;
        saveState();
      }
      activeClue = q.clue;
      renderStoryText();
      fb.className = 'feedback-box show hint';
      fb.innerHTML = '💡 <b>¡Casi!</b> Resaltamos en amarillo la pista exacta dentro del texto de arriba. Léela con calma y vuelve a intentarlo.';
    }
  };

  window.nextQuestion = function(){
    qIdx++;
    firstTryClean = true;
    activeClue = '';
    renderStoryText();
    renderQuestion();
  };

  window.openNextChallenge = function(){
    const nextNum = activeCh ? (activeCh.num < 30 ? activeCh.num + 1 : 1) : 1;
    const nextCh = window.KIT_CHALLENGES.find(c=>c.num===nextNum);
    if(nextCh){ state.level = nextCh.level; saveState(); openChallenge(nextNum); }
  };

  // Interactive Placement Test
  function renderTest(){
    const wrap = document.getElementById('testWrap');
    let html = `
      <h2 class="sec-h">🧭 Test de Nivel Rápido (5 minutos · Orientativo)</h2>
      <p class="sec-p">Responde estas 3 microlecturas en casa sin presión para descubrir al instante si conviene empezar por el <b>Nivel 1, Nivel 2 o Nivel 3</b>.</p>
    `;
    let qGlobal = 0;
    window.KIT_TEST.forEach((blk, bi)=>{
      html += `<div style="background:var(--plum-soft);border:2px solid var(--border);border-radius:16px;padding:16px;margin-bottom:14px;">
        <span class="dl-tag ${bi===0?'blue':(bi===1?'':'gold')}">${blk.label}</span>
        <h3 style="font-family:'Poppins',sans-serif;font-size:17px;color:var(--plum-dark);margin:4px 0 8px;">${blk.title}</h3>
        <p style="background:#fff;padding:12px 14px;border-radius:12px;border:1.5px solid var(--border);font-size:14.5px;margin-bottom:12px;">${blk.text}</p>`;
      blk.questions.forEach((q, qi)=>{
        const key = `${bi}_${qi}`;
        qGlobal++;
        html += `<div style="margin-bottom:10px;">
          <div style="font-weight:800;font-size:14px;margin-bottom:6px;">${qGlobal}. ${q.q}</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px;">
            ${q.options.map((op, oi)=>`
              <button class="opt-btn ${testAnswers[key]===oi?'ok':''}" style="margin:0;padding:8px 10px;font-size:13px;" onclick="pickTest('${key}',${oi})">
                <span class="opt-letter">${LETTERS[oi]}</span><span>${op}</span>
              </button>`).join('')}
          </div>
        </div>`;
      });
      html += `</div>`;
    });
    html += `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
      <button class="btn blue" onclick="scoreTest()">Calcular Nivel Recomendado →</button>
      <div id="testResultBox" style="flex:1;min-width:240px;"></div>
    </div>`;
    wrap.innerHTML = html;
  }

  window.pickTest = function(key, val){ testAnswers[key] = val; renderTest(); };

  window.scoreTest = function(){
    let total = 0, answered = 0;
    window.KIT_TEST.forEach((blk, bi)=>{
      blk.questions.forEach((q, qi)=>{
        const k = `${bi}_${qi}`;
        if(testAnswers[k] !== undefined){ answered++; if(testAnswers[k]===q.answer) total++; }
      });
    });
    const rec = total <= 4 ? 1 : (total <= 7 ? 2 : 3);
    const names = {1:'Nivel 1 · Primeros Pasos (7–8 años)', 2:'Nivel 2 · Exploradores (9–10 años)', 3:'Nivel 3 · Lectores Autónomos (11–12 años)'};
    document.getElementById('testResultBox').innerHTML = `
      <div class="feedback-box show ok" style="margin:0;">
        🎯 <b>Resultado orientativo: ${total} / 9 aciertos</b> (${answered} respondidas). Recomendamos empezar en <b>${names[rec]}</b>.
        <div style="margin-top:8px;"><button class="btn gold" style="padding:7px 14px;font-size:12.5px;" onclick="setLevel(${rec});switchMode('trainer');">Ir ahora al Nivel ${rec} →</button></div>
      </div>`;
  };

  // Parent Summary
  function renderParentSummary(){
    const doneKeys = Object.keys(state.done);
    const totalDone = doneKeys.length;
    const skillRows = Object.entries(state.skills).map(([k, [ok, tot]])=>{
      const pct = tot ? Math.round(ok/tot*100) : 0;
      return `<div style="margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:800;margin-bottom:4px;">
          <span>${k}</span><span>${tot ? `${pct}% al primer intento (${ok}/${tot})` : 'Sin practicar aún'}</span>
        </div>
        <div class="prog-bar-bg"><div class="prog-bar-fill" style="width:${pct}%;"></div></div>
      </div>`;
    }).join('');
    document.getElementById('parentWrap').innerHTML = `
      <h2 class="sec-h">👩‍👧 Resumen de Avance para Mamá y Papá</h2>
      <p class="sec-p">Seguimiento simple guardado automáticamente en este dispositivo para acompañar los 10 minutos diarios sin presión.</p>
      <div class="parent-grid">
        <div class="pstat"><b>${totalDone} / 30</b><span>Desafíos completados</span></div>
        <div class="pstat"><b>⭐ ${state.stars}</b><span>Estrellas acumuladas</span></div>
        <div class="pstat"><b>Nivel ${state.level}</b><span>Nivel activo actual</span></div>
      </div>
      <div style="background:var(--plum-soft);border-radius:16px;padding:16px;margin-bottom:14px;">
        <h3 style="font-family:'Poppins',sans-serif;font-size:15.5px;color:var(--plum-dark);margin-bottom:10px;">Desempeño por habilidad de comprensión</h3>
        ${skillRows}
      </div>
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <button class="btn blue" onclick="switchMode('trainer')">Continuar entrenando →</button>
        <button class="btn outline" onclick="if(confirm('¿Reiniciar el progreso guardado en este dispositivo?')){localStorage.removeItem('${STORAGE_KEY}');state=loadState();renderParentSummary();updateTopStars();}">Reiniciar progreso local</button>
      </div>
    `;
  }

  // 3-step Micro-Onboarding
  const ONB = [
    {t:'Paso 1 · Elige cómo empezar hoy', b:'Puedes hacer el Test de Nivel de 5 minutos o elegir directamente Nivel 1 (7–8), Nivel 2 (9–10) o Nivel 3 (11–12).'},
    {t:'Paso 2 · Prueba la Pista Inteligente', b:'En el Entrenador Interactivo, cuando tu hijo duda o se equivoca, la app resalta en amarillo la pista exacta dentro de la lectura.'},
    {t:'Paso 3 · Imprime cuando quieras (A4 o Carta)', b:'En la Estación de Impresión tienes los 3 Cuadernos + 6 Bonos y Superbonos listos para bajar en 1 clic.'}
  ];
  let onbStep = 0;
  function showOnb(){
    document.getElementById('onbTitle').textContent = ONB[onbStep].t;
    document.getElementById('onbBody').textContent = ONB[onbStep].b;
    [1,2,3].forEach(k=>document.getElementById('sd'+k).classList.toggle('on', k<=onbStep+1));
    document.getElementById('onbNext').textContent = onbStep<2 ? `Siguiente (${onbStep+1}/3) →` : '¡Empezar ahora!';
    document.getElementById('onbModal').classList.add('open');
  }
  window.nextOnb = function(){ if(onbStep<2){ onbStep++; showOnb(); } else closeOnb(); };
  window.closeOnb = function(){ localStorage.setItem('kit_onb_done','1'); document.getElementById('onbModal').classList.remove('open'); };

  ['openSupportTop','openSupportFooter'].forEach(id=>{
    document.getElementById(id).addEventListener('click', ()=>document.getElementById('supportModal').classList.add('open'));
  });

  // Init
  updateTopStars();
  renderLevelGrid();
  const params = new URLSearchParams(location.search);
  if(params.get('demo') === 'challenge'){
    localStorage.setItem('kit_onb_done','1');
    state.stars = 14;
    updateTopStars();
    document.querySelector('.hero').style.display = 'none';
    document.querySelector('.mode-tabs').style.display = 'none';
    openChallenge(2);
    window.scrollTo(0, 0);
    setTimeout(()=>{ showClueManual(); window.scrollTo(0, 0); }, 100);
  } else if(!localStorage.getItem('kit_onb_done')){
    showOnb();
  }
  if(location.hash==='#soporte') document.getElementById('supportModal').classList.add('open');
})();
