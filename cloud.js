/* Verbo Crianças: ligação com o Firebase (login, Firestore e notificações).
   Só liga quando firebase-config.js tem apiKey. Sem isso, o app roda como protótipo local.
   Como funciona: o app guarda tudo em listas na memória (ROOMS, KIDS, FAMS...). Aqui, cada lista
   vira uma coleção do Firestore. A cada tela desenhada, o que mudou localmente é enviado (sync),
   e o que chega do servidor substitui as listas (apply). Quem pode ler e gravar o quê é decidido
   pelas regras em firestore.rules, não por este arquivo. */
(function () {
  const cfg = window.VERBO_FIREBASE || {};
  const MODE = (document.body && document.body.dataset.app) || 'familia';
  const C = window.Cloud = { enabled: !!(cfg.apiKey && cfg.projectId), ready: false, profile: null, anon: false, needsSetup: false, app: null, booting: false };
  if (!C.enabled) return;
  C.booting = true; // até saber se há alguém logado, o app mostra o esqueleto de carregamento
  setTimeout(() => { if (C.booting) { C.booting = false; if (window.render) try { render(); } catch (e) { /* sem tela ainda */ } } }, 10000);

  const SDK = 'https://www.gstatic.com/firebasejs/10.12.5/';
  let auth, db, unsubs = [], loaded = {}, last = {}, loggingIn = false, pending = false, visitAlertsFam = null, anonKidsSeen = false, readyResolve;
  const readyPromise = new Promise(r => { readyResolve = r; });

  const digits = s => String(s || '').replace(/\D/g, '');
  const normPhone = ph => { const d = digits(ph); return (d.length > 11 && d.startsWith('55')) ? d.slice(2) : d; };
  // o "login" que a pessoa digita pode ser telefone, e-mail ou um nome de usuário; todos viram uma chave única
  const normLogin = x => { x = String(x || '').trim(); if (x.includes('@')) return x.toLowerCase(); if (/^[\d\s()+.-]+$/.test(x) && digits(x).length >= 8) return normPhone(x); return x.toLowerCase().replace(/\s+/g, ''); };
  const loginDoc = async x => db.collection('logins').doc(await sha('login:' + normLogin(x)));
  const synthEmail = () => 'u' + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('') + '@acesso.verbo.app';
  const authEmailOf = u => u.ae || (u.role === 'pais' && !u.login ? phoneEmail(u.phone, u.ver || 0) : String(u.login || '').toLowerCase());
  const phoneEmail = (ph, v) => 'p' + normPhone(ph) + (v ? 'v' + v : '') + '@pais.verbo.app';
  const stable = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.keys(v).sort().reduce((a, x) => { if (v[x] !== undefined) a[x] = v[x]; return a; }, {}) : v);
  const COLS = () => ({ rooms: ROOMS, tias: TIAS, families: FAMS, kids: KIDS, alerts: state.alerts, audit: state.audit, users: USERS, events: EVENTS, invites: state.invites });
  const STRIP = { users: ['pass', 'tokens'] };
  const ser = (col, o) => { const c = Object.assign({}, o); (STRIP[col] || []).forEach(k => delete c[k]); return c; };
  const appOf = role => role === 'pais' ? 'pais' : role === 'tia' ? 'tias' : 'gestao';
  /* O que chega do servidor nunca é confiado: textos viram texto, listas viram listas e valores
     fora do esperado são trocados por um padrão, para um registro malformado não quebrar as telas. */
  const S = (v, n) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, n);
  function clean(col, o) {
    const txt = (keys, n) => keys.forEach(k => { if (k in o) o[k] = S(o[k], n); });
    if (col === 'kids') { txt(['name', 'note', 'obs'], 300); txt(['age', 'room', 'fam', 'by', 'code', 'day', 'pick', 'birth', 'ciTok'], 100); txt(['needs', 'moved'], 300); if ('photo' in o && !(typeof o.photo === 'string' && o.photo.length <= 30000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(o.photo))) o.photo = ''; if ('visits' in o) o.visits = Array.isArray(o.visits) ? o.visits.slice(-60).map(v => ({ d: S(v && v.d, 10), i: S(v && v.i, 5), o: S(v && v.o, 5) })) : []; txt(['time', 'out'], 5); if ('status' in o && !['in', 'out', 'left'].includes(o.status)) o.status = 'out'; }
    else if (col === 'families') { txt(['name', 'phone'], 100); o.guardians = Array.isArray(o.guardians) ? o.guardians.slice(0, 20).map(g => S(g, 100)) : []; }
    else if (col === 'alerts') { txt(['text'], 500); txt(['time', 'kid', 'fam', 'by'], 100); if ('reply' in o) o.reply = o.reply === true; if ('seen' in o) o.seen = o.seen === true; if ('at' in o) o.at = +o.at || 0; }
    else if (col === 'events') { txt(['day', 'mon', 'w', 't', 'n'], 80); txt(['note'], 300); if ('ts' in o) o.ts = +o.ts || 0; }
    else if (col === 'tias') txt(['name', 'room'], 80);
    else if (col === 'rooms') { txt(['name', 'ages'], 80); if ('cap' in o) o.cap = Math.max(0, Math.min(99, +o.cap || 0)); }
    return o;
  }
  const isText = el => !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);

  function msg(e) {
    const c = (e && e.code) || '';
    if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c)) return null;
    if (c === 'auth/too-many-requests') return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
    if (c === 'auth/popup-blocked') return 'O navegador bloqueou a janela do Google. Libere pop-ups para este site e tente de novo.';
    if (c === 'auth/unauthorized-domain') return 'Este endereço ainda não está autorizado no Firebase (Authentication > Configurações > Domínios autorizados).';
    if (c === 'auth/operation-not-allowed') return 'O login com Google ainda não foi ativado no Firebase.';
    if (c === 'auth/network-request-failed') return 'Sem conexão com a internet.';
    if (c === 'auth/user-disabled') return 'Esta conta está desativada. Fale com a coordenação.';
    if (c === 'auth/email-already-in-use') return 'Este e-mail já tem uma conta.';
    if (c === 'auth/weak-password') return 'A senha precisa ter pelo menos 8 caracteres.';
    if (c === 'auth/requires-recent-login') return 'Por segurança, saia da conta, entre de novo e tente outra vez.';
    if (c === 'permission-denied') return 'Sem permissão para esta ação. Confira se as regras do Firestore foram publicadas.';
    return (e && e.message) || 'Algo deu errado. Tente de novo.';
  }

  function loadScripts(list) {
    // baixa os arquivos ao mesmo tempo (async = false mantém a ordem de execução)
    return Promise.all(list.map(src => new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = SDK + src; s.async = false; s.onload = ok; s.onerror = () => no(new Error('Não foi possível carregar o Firebase. Confira a internet.')); document.head.appendChild(s);
    })));
  }

  /* ---------- tela: só redesenha quando a pessoa não está digitando ---------- */
  function rerender() {
    if (isText(document.activeElement)) { pending = true; return; }
    render();
  }
  document.addEventListener('focusout', () => {
    if (!pending) return;
    setTimeout(() => { if (!isText(document.activeElement)) { pending = false; render(); } }, 200);
  });

  /* ---------- Firestore -> listas ---------- */
  function apply(col, docs) {
    const arr = COLS()[col], old = last[col] || {};
    const items = docs.map(d => clean(col, Object.assign({}, d.data(), { id: d.id })));
    if (col === 'rooms' && !items.length) { loaded[col] = true; rerender(); return; }
    if (['audit', 'alerts', 'events'].includes(col)) items.sort((a, b) => (a.at || 0) - (b.at || 0));
    // itens criados aqui e ainda não gravados continuam na lista
    const keep = arr.filter(o => o.id && !(o.id in old) && !items.some(i => i.id === o.id));
    arr.splice(0, arr.length, ...items, ...keep);
    const seen = last[col] = {};
    if (col === 'alerts' && loaded.alerts && (C.anon || (C.profile && C.profile.fam))) {
      items.filter(o => !(o.id in old) && !o.seen && (C.anon || o.fam === C.profile.fam)).forEach(o => C.notify(o.text));
    }
    items.forEach(o => { seen[o.id] = stable(ser(col, o)); });
    loaded[col] = true;
    if (col === 'kids' && C.anon && !anonKidsSeen) {
      anonKidsSeen = true;
      if (items.length) { state.visit = items[items.length - 1].id; watchVisitorAlerts(items[items.length - 1].fam); }
    }
    rerender();
  }

  function denied(col, e) {
    console.warn('Firestore', col, e && e.code);
    if (!loaded[col]) { loaded[col] = true; rerender(); } // erro também encerra a espera daquela lista
    if (col === 'invites' || col === 'audit') return; // opcionais: regras antigas não devem derrubar o login
    // só o perfil da própria pessoa decide se o acesso acabou; outra coleção negada não pode desconectar ninguém
    if (col !== 'users') { if (e && e.code === 'permission-denied' && !C.warnedRules) { C.warnedRules = true; toast('Algumas informações não puderam ser carregadas. Peça ao administrador para republicar as regras do Firebase.'); } return; }
    if (e && e.code === 'permission-denied' && !C.anon && C.profile) C.kick('Seu acesso foi encerrado. Fale com a coordenação.');
  }

  function sub(col, ref) {
    unsubs.push(ref.onSnapshot(s => apply(col, s.docs ? s.docs : (s.exists ? [s] : [])), e => denied(col, e)));
  }

  function stop() { unsubs.forEach(u => { try { u(); } catch (e) { /* já encerrado */ } }); unsubs = []; }

  // a tela principal só aparece depois que as listas essenciais chegaram (evita "Família ?" e listas vazias por engano)
  C.dataReady = () => !C.profile || C.anon || C.dataTimeout || ['families', 'kids', 'alerts', 'rooms'].every(k => loaded[k]);
  function watchPublic() {
    unsubs.push(db.doc('config/main').onSnapshot(s => {
      if (s.exists) { const d = s.data(); state.open = d.open !== false; state.counts = d.counts || {}; state.hist = Array.isArray(d.hist) ? d.hist.slice(-60) : []; state.svc = S(d.svcName, 60) || 'Culto infantil'; state.opens = S(d.opens, 10); }
      C.needsSetup = !s.exists; loaded.config = true; rerender();
    }, e => console.warn('config', e && e.code)));
  }

  function watchVisitorAlerts(fam) {
    if (visitAlertsFam === fam) return; visitAlertsFam = fam;
    sub('alerts', db.collection('alerts').where('fam', '==', fam));
  }

  function listen(p) {
    stop(); loaded = { audit: p.role !== 'admin' }; last = { audit: {} };
    C.dataTimeout = false; clearTimeout(C.dataTimer); C.dataTimer = setTimeout(() => { C.dataTimeout = true; try { render(); } catch (x) { /* sem tela */ } }, 7000);
    watchPublic();
    state.ci = '';
    if (p.role === 'tia' || STAFF_ROLES.includes(p.role)) unsubs.push(db.doc('ci/main').onSnapshot(s => { state.ci = s.exists ? S(s.data().tok, 16) : ''; loaded.ci = true; rerender(); }, e => { loaded.ci = true; console.warn('ci', e && e.code); }));
    const c = n => db.collection(n);
    sub('rooms', c('rooms')); sub('events', c('events'));
    if (p.role === 'pais') {
      sub('families', c('families').doc(p.fam)); sub('kids', c('kids').where('fam', '==', p.fam));
      sub('alerts', c('alerts').where('fam', '==', p.fam)); sub('tias', c('tias')); sub('users', c('users').doc(p.id));
    } else if (p.role === 'tia') {
      sub('families', c('families')); sub('kids', c('kids')); sub('alerts', c('alerts').orderBy('at', 'desc').limit(150)); sub('tias', c('tias')); sub('users', c('users').doc(p.id));
    } else {
      sub('families', c('families')); sub('kids', c('kids')); sub('alerts', c('alerts').orderBy('at', 'desc').limit(150)); sub('tias', c('tias')); sub('users', c('users'));
      sub('invites', c('invites'));
      if (p.role === 'admin') sub('audit', c('audit').orderBy('at', 'desc').limit(300));
    }
  }

  function listenAnon(u) {
    stop(); loaded = { audit: true, users: true, tias: true, rooms: true, events: true, alerts: true }; last = { audit: {} }; visitAlertsFam = null; anonKidsSeen = false;
    watchPublic();
    sub('families', db.collection('families').where('owner', '==', u.uid));
    sub('kids', db.collection('kids').where('owner', '==', u.uid));
    sub('rooms', db.collection('rooms'));
  }

  /* ---------- listas -> Firestore ---------- */
  function writable() {
    const p = C.profile;
    if (!p) return C.anon ? ['families', 'kids'] : [];
    if (p.role === 'pais') return ['kids', 'alerts', 'audit'];
    if (p.role === 'tia') return ['kids', 'alerts', 'audit', 'config'];
    if (p.role === 'recepcao') return ['families', 'kids', 'alerts', 'audit', 'config'];
    if (p.role === 'coord') return ['rooms', 'tias', 'families', 'kids', 'alerts', 'audit', 'events', 'config'];
    return ['rooms', 'tias', 'families', 'kids', 'alerts', 'audit', 'events', 'config'];
  }

  function fail(col, e) {
    console.warn('Gravação recusada em', col, e && e.code);
    if (e && e.code === 'permission-denied') toast('O servidor não aceitou esta alteração. Confira as permissões.');
  }

  // código do QR de check-in: só a equipe grava; as regras do banco conferem o código em cada check-in dos pais
  function syncCi() {
    if (!loaded.ci || !C.profile || !STAFF_ROLES.includes(C.profile.role)) return;
    if (state.open && !state.ci) state.ci = (typeof gen12 === 'function') ? gen12() : '';
    if (!state.ci || last.ci === state.ci) return;
    last.ci = state.ci;
    db.doc('ci/main').set({ tok: state.ci, at: Date.now() }).catch(e => { last.ci = null; fail('ci', e); });
  }
  // check-in dos pais: cada criança é gravada com o código lido; se o código não for o do culto de hoje, o servidor recusa
  C.checkinKids = async function (ids, tok, by) {
    const res = { ok: [], err: '' };
    for (const id of ids) {
      const k = KIDS.find(x => x.id === id); if (!k || k.status !== 'out') continue;
      const patch = { status: 'in', time: now(), out: '', by: S(by, 100), day: todayKey(), ciTok: S(tok, 16) };
      try { await db.collection('kids').doc(id).update(patch); Object.assign(k, patch); (last.kids || (last.kids = {}))[id] = stable(ser('kids', k)); res.ok.push(id); }
      catch (e) { res.err = e && e.code === 'permission-denied' ? 'denied' : 'net'; break; }
    }
    return res;
  };
  C.sync = function () {
    if (!C.ready) return;
    syncCi();
    const cols = COLS();
    writable().forEach(col => {
      if (col === 'config') return syncConfig();
      if (!loaded[col]) return;
      const seen = last[col] || (last[col] = {});
      cols[col].forEach(o => {
        if (!o.id) return;
        const s = stable(ser(col, o));
        if (seen[o.id] === s) return;
        seen[o.id] = s;
        db.collection(col).doc(o.id).set(JSON.parse(s), { merge: col === 'users' }).catch(e => fail(col, e));
      });
      // o que foi excluído aqui some também do servidor
      if (['events', 'kids', 'families', 'tias'].includes(col)) Object.keys(seen).forEach(id => {
        if (!cols[col].some(o => o.id === id)) { delete seen[id]; db.collection(col).doc(id).delete().catch(e => fail(col, e)); }
      });
    });
  };

  function syncConfig() {
    if (!loaded.config || C.needsSetup) return;
    const counts = {};
    ROOMS.forEach(r => { counts[r.id] = KIDS.filter(k => k.room === r.id && k.status === 'in').length; });
    const doc = { open: state.open, counts, bootstrapped: true, hist: (state.hist || []).slice(-60), svcName: state.svc || 'Culto infantil', opens: state.opens || '' }, s = stable(doc);
    if (last.config === s) return;
    last.config = s;
    db.doc('config/main').set(doc).catch(e => fail('config', e));
  }

  /* ---------- sessão ---------- */
  function resetLocal() {
    stop(); loaded = {}; last = {}; C.profile = null;
    [USERS, FAMS, KIDS, TIAS, EVENTS, state.alerts, state.audit, state.invites].forEach(a => a.splice(0, a.length));
    state.sess = { pais: null, tias: null, gestao: null }; state.visit = null;
    state.p = newP(); state.t = newT(); state.notice = null; state.hist = []; state.prefs = { fotos: false };
  }

  function adopt(p) {
    // um só app: quem é da gestão e também atua em sala abre a sala; quem é só da gestão vai direto ao painel
    if (MODE !== 'gestao' && !['pais', 'tia'].includes(p.role)) {
      if (!p.tia) { location.replace('gestao.html'); return; }
    }
    C.profile = p; C.anon = false; C.app = (MODE !== 'gestao' && p.tia && !['pais', 'tia'].includes(p.role)) ? 'tias' : appOf(p.role); state.prefs = { fotos: !!(p.prefs && p.prefs.fotos) };
    USERS.splice(0, USERS.length, p);
    state.sess = { pais: null, tias: null, gestao: null }; state.sess[C.app] = p.id;
    if (C.app === 'pais') { state.fam = p.fam; state.p = newP(); }
    if (C.app === 'tias') { state.tia = p.tia; state.t = newT(); }
    if (C.app === 'gestao') { state.g = 'painel'; state.gform = false; state.eform = false; state.aform = false; state.gq = ''; state.notice = null; }
    listen(p);
    state.mode = 'equipe';
    if (window.Notification && Notification.permission === 'granted') subscribePush().catch(() => {});
    render();
  }

  function init() {
    firebase.initializeApp(cfg);
    auth = firebase.auth(); db = firebase.firestore();
    auth.onAuthStateChanged(async u => { try { await (async () => {
      if (loggingIn) return;
      if (!u) { resetLocal(); C.anon = false; watchPublic(); render(); return; }
      if (u.isAnonymous || MODE === 'visitante') { C.anon = true; C.profile = null; listenAnon(u); render(); return; }
      // falha de rede ao abrir NÃO pode derrubar a sessão: tenta de novo e só desconecta se o perfil realmente não existe ou foi desativado
      let snap = null, netErr = null;
      for (let i = 0; i < 4 && !snap; i++) {
        try { snap = await db.collection('users').doc(u.uid).get(); netErr = null; }
        catch (e) { netErr = e; if (e && e.code === 'permission-denied') break; await new Promise(r => setTimeout(r, 700 * (i + 1))); }
      }
      if (!snap && netErr && netErr.code !== 'permission-denied') { try { snap = await db.collection('users').doc(u.uid).get({ source: 'cache' }); } catch (e) { snap = null; } }
      if (!snap && netErr && netErr.code !== 'permission-denied') {
        resetLocal(); C.anon = false; watchPublic(); state.lerr[MODE === 'gestao' ? 'gestao' : 'familia'] = 'Sem conexão com o servidor. Confira a internet e abra o app de novo.'; render(); return;
      }
      if (!snap || !snap.exists || snap.data().active === false) { await auth.signOut(); return; }
      const prof = Object.assign({}, snap.data(), { id: u.uid });
      // a sessão de outro app neste aparelho não abre este app
      if (!appRoles(MODE === 'gestao' ? 'gestao' : 'familia').includes(prof.role)) { resetLocal(); C.anon = false; watchPublic(); render(); return; }
      adopt(prof);
    })(); } finally { if (C.booting) { C.booting = false; try { render(); } catch (e) { /* sem tela ainda */ } } } });
    C.ready = true; readyResolve();
  }

  C.boot = function () {
    [USERS, FAMS, KIDS, TIAS, EVENTS, state.alerts, state.audit, state.invites].forEach(a => a.splice(0, a.length));
    loadScripts(['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js'])
      .then(init)
      .catch(e => { state.lerr.familia = state.lerr.gestao = e.message; render(); });
  };

  /* ---------- ações chamadas pelo app ---------- */
  C.uid = () => (auth && auth.currentUser) ? auth.currentUser.uid : null;
  C.useCounts = () => !!(C.anon || (C.profile && C.profile.role === 'pais'));

  C.login = async function (app, id, pass) {
    await readyPromise;
    const copy = LOGIN_COPY[app];
    const emails = [];
    // o mapa do login diz o e-mail exato: uma única tentativa (antes eram até 6 em fila, lentas e sujeitas a bloqueio por excesso de tentativas)
    try { const m = await (await loginDoc(id)).get(); if (m.exists && m.data().email) emails.push(String(m.data().email)); } catch (e) { /* sem mapa: tenta os formatos antigos */ }
    if (!emails.length) { if (id.includes('@')) emails.push(id.toLowerCase()); else if (digits(id).length >= 8) [0, 1, 2, 3, 4].forEach(v => emails.push(phoneEmail(id, v))); }
    if (!emails.length) return { err: copy.wrong };
    loggingIn = true;
    try {
      let cred = null, lastErr = null;
      for (const email of [...new Set(emails)]) {
        try { cred = await auth.signInWithEmailAndPassword(email, pass); break; }
        catch (e) { lastErr = e; if (!/invalid-credential|wrong-password|user-not-found/.test(e.code || '')) break; }
      }
      if (!cred) throw lastErr;
      return await afterAuth(cred.user, app);
    } catch (e) {
      return { err: msg(e) || copy.wrong };
    } finally { loggingIn = false; }
  };

  // depois de autenticar (senha ou Google): confere o perfil e abre o app certo
  async function afterAuth(user, app) {
    const copy = LOGIN_COPY[app];
    const snap = await db.collection('users').doc(user.uid).get();
    const p = snap.exists ? Object.assign({}, snap.data(), { id: user.uid }) : null;
    if (!p) { await auth.signOut(); return { err: 'A senha está certa, mas este acesso ainda não foi liberado no sistema. Peça ao administrador para criar o seu acesso em Gestão > Acessos.' }; }
    if (!appRoles(app).includes(p.role)) { await auth.signOut(); return { err: 'Este acesso não pode entrar por aqui. Fale com a coordenação.' }; }
    if (p.active === false) { await auth.signOut(); return { err: p.pending ? 'Seu cadastro ainda aguarda a autorização do administrador.' : 'Esta conta está desativada. Fale com a coordenação.' }; }
    adopt(p);
    return { user: p };
  }

  // entrar com a conta Google
  C.loginGoogle = async function (app) {
    await readyPromise;
    loggingIn = true;
    try {
      const prov = new firebase.auth.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
      const cred = await auth.signInWithPopup(prov), u = cred.user, email = String(u.email || '').toLowerCase();
      const snap = await db.collection('users').doc(u.uid).get();
      if (!snap.exists) {
        let inv = null;
        if (email && u.emailVerified) { try { const g = await db.collection('invites').doc(email).get(); if (g.exists) inv = g.data(); } catch (e) { /* sem convite */ } }
        if (inv) {
          const prof = { id: u.uid, role: inv.role, name: String(inv.name || u.displayName || email).slice(0, 80), login: email, phone: String(inv.phone || ''), active: true, fam: String(inv.fam || ''), ae: email };
          if (inv.role === 'tia') prof.tia = String(inv.tia || '');
          await db.collection('users').doc(u.uid).set(prof);
          db.collection('invites').doc(email).delete().catch(() => {});
        } else if (app === 'gestao') {
          await auth.signOut(); return { err: 'Este e-mail (' + email + ') não tem acesso à Gestão. Peça ao administrador para criar o seu acesso com este e-mail.' };
        } else {
          await db.collection('users').doc(u.uid).set({ id: u.uid, role: 'tia', name: String(u.displayName || email).slice(0, 80), login: email, active: false, pending: true, tia: '', fam: '' });
          await auth.signOut(); return { info: 'Pedido enviado! Quando a coordenação autorizar, é só entrar com o Google de novo.' };
        }
      }
      return await afterAuth(u, app);
    } catch (e) {
      if (e && /popup-closed-by-user|cancelled-popup-request/.test(e.code || '')) return { cancelled: true };
      return { err: msg(e) || 'Não foi possível entrar com o Google.' };
    } finally { loggingIn = false; }
  };

  // ao sair, este aparelho deixa de receber os avisos da família (outra pessoa pode entrar nele depois)
  async function dropPushDoc() {
    try {
      if (!db || !C.profile || !('serviceWorker' in navigator)) return;
      const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription();
      if (sub) await db.collection('pushsubs').doc(await sha(sub.endpoint)).delete();
    } catch (e) { /* sem inscrição ou sem permissão */ }
  }
  // tia ou tio se cadastra sozinho: a conta nasce pendente e só entra depois que o administrador autoriza
  C.register = async function (name, email, pass) {
    await readyPromise;
    name = String(name || '').trim().slice(0, 80); email = String(email || '').trim().toLowerCase();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { err: 'Informe o nome e um e-mail válido.' };
    if (pass.length < 8) return { err: 'A senha precisa ter pelo menos 8 caracteres.' };
    loggingIn = true;
    try {
      const cred = await auth.createUserWithEmailAndPassword(email, pass);
      await db.collection('users').doc(cred.user.uid).set({ id: cred.user.uid, role: 'tia', name, login: email, active: false, pending: true, tia: '', fam: '' });
      await auth.signOut();
      return { ok: true };
    } catch (e) {
      if (e && e.code === 'auth/email-already-in-use') {
        // login antigo no Firebase, sem perfil no sistema (por exemplo, depois de limpar o banco): reaproveita se a senha confere
        try {
          const cred = await auth.signInWithEmailAndPassword(email, pass);
          const had = await db.collection('users').doc(cred.user.uid).get();
          if (!had.exists) { await db.collection('users').doc(cred.user.uid).set({ id: cred.user.uid, role: 'tia', name, login: email, active: false, pending: true, tia: '', fam: '' }); await auth.signOut(); return { ok: true }; }
          await auth.signOut();
          return { err: 'Já existe um cadastro com este e-mail. Se já foi autorizado, volte e entre com a sua senha.' };
        } catch (e2) { return { err: 'Já existe um login com este e-mail e a senha digitada não confere. Peça ao administrador para criar o seu acesso em Gestão > Acessos.' }; }
      }
      return { err: msg(e) || 'Não foi possível enviar o cadastro.' };
    } finally { loggingIn = false; }
  };
  C.logout = async function () { await dropPushDoc(); return auth ? auth.signOut() : undefined; };
  C.savePrefs = async function (prefs) {
    try { await db.collection('users').doc(C.profile.id).update({ prefs: { fotos: !!prefs.fotos } }); return { ok: true }; }
    catch (e) { return { err: msg(e) }; }
  };
  C.kick = function (text) { Object.keys(state.lerr).forEach(a => { state.lerr[a] = text; }); return C.logout(); };

  C.bootstrap = async function (name, email, pass) {
    await readyPromise;
    if (pass.length < 8) return { err: 'A senha precisa ter pelo menos 8 caracteres.' };
    loggingIn = true;
    try {
      let cred;
      try { cred = await auth.createUserWithEmailAndPassword(email, pass); }
      catch (e) { if (e.code === 'auth/email-already-in-use') cred = await auth.signInWithEmailAndPassword(email, pass); else throw e; }
      const profile = { id: cred.user.uid, role: 'admin', name, login: email.toLowerCase(), active: true };
      const b = db.batch();
      b.set(db.collection('users').doc(profile.id), profile);
      b.set(db.doc('config/main'), { open: true, counts: {}, bootstrapped: true });
      ROOMS.forEach(r => b.set(db.collection('rooms').doc(r.id), r));
      await b.commit();
      C.needsSetup = false;
      adopt(profile);
      return { user: profile };
    } catch (e) { return { err: msg(e) || 'Não foi possível criar o administrador.' }; }
    finally { loggingIn = false; }
  };

  /* ---------- acessos (sem servidor: funciona no plano gratuito) ---------- */
  function genPass() {
    const a = 'abcdefghjkmnpqrstuvwxyz23456789', r = new Uint8Array(10); crypto.getRandomValues(r);
    return Array.from(r, x => a[x % a.length]).join('');
  }

  // cria a conta de login numa instância secundária, para não desconectar quem está criando
  async function authCreate(email, pass) {
    const sec = firebase.initializeApp(cfg, 'sec' + Date.now());
    try {
      const cred = await sec.auth().createUserWithEmailAndPassword(email, pass);
      await sec.auth().signOut();
      return cred.user.uid;
    } finally { sec.delete().catch(() => {}); }
  }

  // se o perfil não for gravado, remove o login recém-criado para o cadastro poder ser refeito
  async function authDelete(email, pass) {
    const sec = firebase.initializeApp(cfg, 'secd' + Date.now());
    try { const c = await sec.auth().signInWithEmailAndPassword(email, pass); await c.user.delete(); } catch (e) { /* nada a limpar */ }
    finally { sec.delete().catch(() => {}); }
  }

  const STAFF_R = ['tia', 'recepcao', 'coord', 'admin'];
  async function loginTaken(nl, selfUid) {
    if (USERS.some(u => u.id !== selfUid && !u.replaced && normLogin(u.login || u.phone) === nl)) return true;
    try { const m = await (await loginDoc(nl)).get(); if (m.exists && m.data().uid !== selfUid) return true; } catch (e) { /* sem mapa */ }
    return false;
  }
  const checkLogin = nl => { if (!nl || nl.length < 3 || nl.length > 100) return 'Informe um login com pelo menos 3 caracteres.'; if (nl.includes('@') && !/^\S+@\S+\.\S+$/.test(nl)) return 'O e-mail informado não é válido.'; return ''; };

  async function createAccount(d) {
    const me = C.profile, role = d.role, name = String(d.name || '').trim().slice(0, 80);
    if (!me || (role === 'pais' ? !['recepcao', 'coord', 'admin'].includes(me.role) : me.role !== 'admin')) throw new Error('Você não tem permissão para criar este acesso.');
    if (!name) throw new Error('Informe o nome.');
    if (role === 'pais' && digits(d.phone).length < 8) throw new Error('Informe um telefone válido, com DDD.');
    if (d.google) {
      const gm = normLogin(d.login);
      if (!/^\S+@\S+\.\S+$/.test(gm)) throw new Error('Para entrar com Google, informe o e-mail da conta Google da pessoa.');
      if (await loginTaken(gm)) throw new Error('Já existe um acesso com este e-mail.');
      const inv = { email: gm, role, name, phone: role === 'pais' ? String(d.phone).slice(0, 30) : '', fam: role === 'pais' ? String(d.fam) : (d.fam ? String(d.fam) : ''), tia: role === 'tia' ? String(d.tia) : '', at: Date.now() };
      await db.collection('invites').doc(gm).set(inv);
      return { google: true, login: gm };
    }
    const nl = normLogin(role === 'pais' ? (d.login || d.phone) : d.login), bad = checkLogin(nl);
    if (bad) throw new Error(bad);
    const pass = d.pass ? String(d.pass) : genPass();
    if (pass.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
    if (await loginTaken(nl)) throw new Error('Já existe um acesso com este login.');
    let ae = nl.includes('@') ? nl : synthEmail();
    let uid;
    try { uid = await authCreate(ae, pass); }
    catch (e) {
      if (e.code !== 'auth/email-already-in-use') throw new Error(msg(e));
      // sobrou um login antigo no Firebase (sem perfil no app): usa um login interno novo; o login digitado continua o mesmo
      ae = synthEmail();
      try { uid = await authCreate(ae, pass); } catch (e2) { throw new Error(msg(e2)); }
    }
    const profile = { id: uid, role, name, login: nl, phone: role === 'pais' ? String(d.phone).slice(0, 30) : '', active: true, ae, must: d.must !== false };
    if (role === 'pais') profile.fam = String(d.fam);
    if (role === 'tia') { profile.tia = String(d.tia); profile.fam = d.fam ? String(d.fam) : ''; }
    const map = await loginDoc(nl);
    try { await map.set({ email: ae, uid }); } catch (e) { await authDelete(ae, pass); throw new Error(msg(e)); }
    try { await db.collection('users').doc(uid).set(profile); }
    catch (e) { map.delete().catch(() => {}); await authDelete(ae, pass); throw new Error(msg(e)); }
    return { uid, pass, profile, login: nl };
  }

  // o administrador muda nome, login, perfil e/ou senha de qualquer acesso
  async function updateAccount(d) {
    const me = C.profile;
    if (!me || me.role !== 'admin') throw new Error('Só o administrador altera acessos.');
    const u = USERS.find(x => x.id === d.uid);
    if (!u) throw new Error('Acesso não encontrado.');
    if (u.id === me.id) throw new Error('Use "Alterar minha senha" para a sua própria conta.');
    const name = String(d.name || u.name).trim().slice(0, 80); if (!name) throw new Error('Informe o nome.');
    const oldNl = normLogin(u.login || u.phone), nl = normLogin(d.login || oldNl), bad = checkLogin(nl);
    if (bad) throw new Error(bad);
    if (nl !== oldNl && await loginTaken(nl, u.id)) throw new Error('Já existe um acesso com este login.');
    const role = (u.role !== 'pais' && STAFF_R.includes(d.role)) ? d.role : u.role;
    if (d.pass && String(d.pass).length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
    const oldMap = await loginDoc(oldNl), newMap = await loginDoc(nl);
    if (d.pass) {
      // o Firebase não deixa trocar a senha de outra pessoa pelo app: cria o login novo e passa o perfil para ele
      const ae = synthEmail(), nuid = await authCreate(ae, String(d.pass));
      const prof = Object.assign({}, u, { id: nuid, name, login: nl, role, ae, must: d.must !== false, active: true });
      ['pass', 'tokens', 'replaced'].forEach(k => delete prof[k]);
      try { await db.collection('users').doc(nuid).set(prof); }
      catch (e) { await authDelete(ae, String(d.pass)); throw new Error(msg(e)); }
      await newMap.set({ email: ae, uid: nuid });
      if (nl !== oldNl) await oldMap.delete().catch(() => {});
      if (u.active === false) await db.collection('users').doc(nuid).update({ active: false }).catch(() => {});
      await db.collection('users').doc(u.id).delete();
      return { uid: nuid, login: nl, pass: String(d.pass) };
    }
    await db.collection('users').doc(u.id).update({ name, login: nl, role, must: d.must === true ? true : (u.must === true) });
    await newMap.set({ email: authEmailOf(u), uid: u.id });
    if (nl !== oldNl) await oldMap.delete().catch(() => {});
    return { uid: u.id, login: nl };
  }

  async function deleteAccount(d) {
    const me = C.profile;
    if (!me || me.role !== 'admin') throw new Error('Só o administrador exclui acessos.');
    const u = USERS.find(x => x.id === d.uid);
    if (!u) throw new Error('Acesso não encontrado.');
    if (u.id === me.id) throw new Error('Você não pode excluir a própria conta.');
    try { const m = await loginDoc(u.login || u.phone); const g = await m.get(); if (g.exists && g.data().uid === u.id) await m.delete(); } catch (e) { /* sem mapa */ }
    await db.collection('users').doc(u.id).delete();
    return { ok: true };
  }

  async function resetPassword(d) {
    const t = USERS.find(u => u.id === d.uid);
    if (!t) throw new Error('Acesso não encontrado.');
    const pass = genPass(), r = await updateAccount({ uid: d.uid, pass, must: true });
    return { pass: r.pass };
  }

  C.genPass = genPass;
  // liga (ou desliga) a pessoa da gestão a uma sala, para ela usar só um aplicativo
  async function setTia(d) {
    if (!C.profile || C.profile.role !== 'admin') throw new Error('Só o administrador define isso.');
    const ref = db.collection('users').doc(String(d.uid)), s = await ref.get();
    if (!s.exists) throw new Error('Acesso não encontrado.');
    const u = s.data(), room = String(d.room || '');
    if (!room) {
      if (u.tia) { await db.collection('tias').doc(u.tia).delete().catch(() => {}); await ref.update({ tia: '' }); }
      return { ok: true, tia: '' };
    }
    if (!ROOMS.some(r => r.id === room)) throw new Error('Sala não encontrada.');
    const id = u.tia || ('t' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3));
    await db.collection('tias').doc(id).set({ id, name: String(u.name || '').slice(0, 80), room });
    if (u.tia !== id) await ref.update({ tia: id });
    return { ok: true, tia: id };
  }
  async function wipeCol(name) {
    for (let n = 0; n < 50; n++) {
      const snap = await db.collection(name).limit(400).get();
      if (snap.empty) return;
      const b = db.batch(); snap.docs.forEach(d => b.delete(d.ref)); await b.commit();
    }
  }
  C.errMsg = msg;
  C.call = async function (name, data) {
    if (name === 'wipe') {
      if (!C.profile || C.profile.role !== 'admin') throw new Error('Só o administrador apaga dados.');
      try { if (data.what === 'audit') { await wipeCol('audit'); last.audit = {}; } else { await wipeCol('alerts'); last.alerts = {}; } }
      catch (e) { console.warn('wipe', e && e.code); throw new Error(e && e.code === 'permission-denied' ? 'O servidor recusou apagar: as regras do banco ainda não foram atualizadas. Publique o arquivo firestore.rules (Firebase > Firestore > Regras) e tente de novo.' : msg(e)); }
      return { ok: true };
    }
    if (name === 'setTia') return setTia(data);
    if (name === 'createAccount') return createAccount(data);
    if (name === 'resetPassword') return resetPassword(data);
    if (name === 'updateAccount') return updateAccount(data);
    if (name === 'deleteAccount') return deleteAccount(data);
    if (name === 'deleteInvite') { await db.collection('invites').doc(String(data.email)).delete(); return { ok: true }; }
    if (name === 'authorize') {
      if (!C.profile || C.profile.role !== 'admin') throw new Error('Só o administrador autoriza cadastros.');
      await db.collection('users').doc(data.uid).update({ active: true, pending: false, tia: String(data.tia), fam: data.fam ? String(data.fam) : '' }); return { ok: true };
    }
    if (name === 'reject') {
      if (!C.profile || C.profile.role !== 'admin') throw new Error('Só o administrador recusa cadastros.');
      await db.collection('users').doc(data.uid).delete(); return { ok: true };
    }
    if (name === 'setActive') {
      if (!C.profile || C.profile.role !== 'admin') throw new Error('Só o administrador muda o estado de um acesso.');
      await db.collection('users').doc(data.uid).update({ active: data.active === true }); return { ok: true };
    }
    throw new Error('Ação desconhecida.');
  };

  C.forgot = async function (email) {
    await readyPromise;
    try { await auth.sendPasswordResetEmail(email); } catch (e) { /* resposta igual, para não revelar quem tem conta */ }
  };

  // a própria pessoa troca a senha: confirma a senha atual e libera o primeiro acesso
  C.changePassword = async function (pass, oldPass) {
    if (String(pass).length < 8) return { err: 'A senha precisa ter pelo menos 8 caracteres.' };
    const u = auth && auth.currentUser; if (!u) return { err: 'Entre de novo para trocar a senha.' };
    try {
      if (oldPass) await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, oldPass));
      await u.updatePassword(pass);
      if (C.profile && C.profile.must) await db.collection('users').doc(C.profile.id).update({ must: false });
      if (C.profile) C.profile.must = false;
      return { ok: true };
    } catch (e) {
      if (e && /invalid-credential|wrong-password/.test(e.code || '')) return { err: 'A senha atual não confere.' };
      if (e && e.code === 'auth/requires-recent-login') return { err: 'Por segurança, digite também a senha atual.' };
      return { err: msg(e) };
    }
  };
  C.setConsent = async function () {
    try { await db.collection('users').doc(C.profile.id).update({ consent: Date.now() }); return { ok: true }; }
    catch (e) { return { err: msg(e) }; }
  };

  C.ensureAnon = async function () {
    await readyPromise;
    if (!auth.currentUser) await auth.signInAnonymously();
    for (let i = 0; i < 50 && !(loaded.families && loaded.kids); i++) await new Promise(r => setTimeout(r, 100));
    return auth.currentUser;
  };

  /* ---------- avisos no aparelho ----------
     Sem servidor (plano gratuito), o aviso aparece como notificação do aparelho enquanto o app
     estiver aberto, mesmo em segundo plano. Com o celular bloqueado ou o app fechado, só com o
     plano Blaze e uma função de envio (push real). */
  let swReg = null;
  async function showNative(body) {
    try {
      if (!window.Notification || Notification.permission !== 'granted') return;
      if (!swReg && 'serviceWorker' in navigator) swReg = await navigator.serviceWorker.register('sw.js');
      if (swReg) await swReg.showNotification('Verbo Crianças', { body, icon: 'favicon.svg', tag: 'verbo-aviso', data: { url: './' } });
      else new Notification('Verbo Crianças', { body });
    } catch (e) { /* sem permissão ou sem suporte */ }
  }
  const b64uToBytes = x => { x = x.replace(/-/g, '+').replace(/_/g, '/'); while (x.length % 4) x += '='; return Uint8Array.from(atob(x), c => c.charCodeAt(0)); };
  const sha = async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
  const pushReady = () => !!(cfg.vapidPublicKey && cfg.pushUrl && 'serviceWorker' in navigator && 'PushManager' in window);

  // inscreve este aparelho para receber avisos mesmo com o app fechado
  async function subscribePush() {
    if (!pushReady() || !C.profile) return false;
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; swReg = reg;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(cfg.vapidPublicKey) });
    await db.collection('pushsubs').doc(await sha(sub.endpoint)).set({ fam: C.profile.fam || '', owner: C.profile.id, sub: JSON.stringify(sub.toJSON()), at: Date.now(), staff: C.profile.role !== 'pais' });
    return true;
  }

  C.enablePush = async function () {
    if (!window.Notification) return { err: 'Este navegador não mostra notificações. No iPhone, adicione o site à tela inicial e abra por lá.' };
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') return { err: 'As notificações foram bloqueadas neste aparelho. Libere nas configurações do navegador.' };
    let closed = false;
    try { closed = await subscribePush(); } catch (e) { console.warn('push', e); }
    await showNative(closed ? 'Pronto! Os avisos da equipe vão chegar assim, até com o app fechado.' : 'Pronto! Os avisos da equipe vão aparecer assim enquanto o app estiver aberto.');
    return { ok: true, closed };
  };

  // pede ao servidor de avisos para enviar a notificação aos aparelhos encontrados
  async function sendPush(snap, text, title) {
    if (!snap || snap.empty) return;
    const items = snap.docs.map(d => { try { return { id: d.id, sub: JSON.parse(d.data().sub) }; } catch (e) { return null; } }).filter(Boolean);
    if (!items.length) return;
    const r = await fetch(cfg.pushUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await auth.currentUser.getIdToken() }, body: JSON.stringify({ subs: items.map(x => x.sub), title: title, body: text, url: './' }) });
    const out = await r.json();
    (out.dead || []).forEach(ep => { const it = items.find(x => x.sub.endpoint === ep); if (it) db.collection('pushsubs').doc(it.id).delete().catch(() => {}); });
  }
  // a equipe (ou a gestão) avisa a família
  C.pushAlert = async function (alert) {
    if (!cfg.pushUrl || !auth.currentUser || !alert || !alert.fam) return;
    try { await sendPush(await db.collection('pushsubs').where('fam', '==', alert.fam).get(), alert.text, 'Aviso da sala'); }
    catch (e) { console.warn('Aviso por push não enviado', e); }
  };
  // a família responde "estou indo": a equipe recebe a notificação
  C.pushStaff = async function (text) {
    if (!cfg.pushUrl || !auth.currentUser) return;
    try { await sendPush(await db.collection('pushsubs').where('staff', '==', true).get(), text, 'Família a caminho'); }
    catch (e) { console.warn('Aviso à equipe não enviado', e); }
  };
  C.pushState = () => (window.Notification ? Notification.permission : 'unsupported');
  C.pushClosed = () => pushReady();
  C.notify = showNative;
})();
