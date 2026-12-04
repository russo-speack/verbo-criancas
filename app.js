const ROOMS = [
  { id: 'bercario', name: 'Berçário', ages: '0 a 2 anos', cap: 6 },
  { id: 'maternal', name: 'Maternal', ages: '3 e 4 anos', cap: 8 },
  { id: 'juniores', name: 'Juniores', ages: '5 a 7 anos', cap: 10 },
  { id: 'kids', name: 'Kids', ages: '8 a 11 anos', cap: 12 }
];
const TIAS = [];
/* Acessos. Cada app tem o seu login, e a gestão tem perfis com permissões diferentes. */
const ROLES = { pais: 'Responsável', tia: 'Equipe de sala', recepcao: 'Recepção', coord: 'Coordenação', admin: 'Administrador' };
const STAFF_ROLES = ['recepcao', 'coord', 'admin'];
const SECTIONS = [['painel', 'Painel'], ['familias', 'Famílias'], ['equipe', 'Equipe'], ['agenda', 'Agenda'], ['aniversarios', 'Aniversários'], ['relatorios', 'Relatórios'], ['acessos', 'Acessos'], ['registro', 'Registro']];
const PERMS = {
  recepcao: ['painel', 'familias', 'aniversarios'],
  coord: ['painel', 'familias', 'equipe', 'agenda', 'aniversarios', 'relatorios'],
  admin: ['painel', 'familias', 'equipe', 'agenda', 'aniversarios', 'relatorios', 'acessos', 'registro']
};
const USERS = [];
const MODE = (document.body && document.body.dataset.app) || 'familia';
const LOGIN_COPY = {
  familia: { label: 'Telefone ou e-mail', sub: 'Entre com o acesso que a igreja cadastrou. O app abre sozinho na área certa, seja você da família ou da equipe.', hint: 'Famílias entram com o telefone cadastrado. A equipe, com o e-mail.', empty: 'Informe o telefone ou e-mail e a senha.', wrong: 'Telefone, e-mail ou senha incorretos.' },
  gestao: { label: 'E-mail', sub: 'Cadastros, salas, equipe, agenda e relatórios. Cada perfil vê só o que pode usar.', hint: 'Entre com o e-mail do seu acesso.', empty: 'Informe o e-mail e a senha.', wrong: 'E-mail ou senha incorretos.' }
};

const FAMS = [];
const KIDS = [];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEK = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const nextDow = (dow, add) => { const d = startOfToday(); d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7) + (add || 0) * 7); return d; };
const EVENTS = [];
// data do evento: usa o carimbo gravado; eventos antigos sem carimbo são lidos pelo dia e mês
const evTs = e => {
  if (e.ts) return e.ts;
  const t = startOfToday(), m = MONTHS.indexOf(e.mon);
  const d = new Date(t.getFullYear(), m < 0 ? 0 : m, +e.day || 1);
  if (d < t - 30 * 86400000) d.setFullYear(d.getFullYear() + 1);
  return d.getTime();
};
const upcoming = () => EVENTS.filter(e => evTs(e) >= startOfToday().getTime()).sort((a, b) => evTs(a) - evTs(b));
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const todayShort = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
const todayLong = () => new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
const PAST = [];
const QUICK = [
  { key: 'choro', label: 'Chorando', text: n => n + ' está chorando e não se acalma. Pode vir até a sala?' },
  { key: 'fralda', label: 'Trocar fralda', text: n => 'Precisamos trocar a fralda de ' + n + '. Pode vir até a sala?' },
  { key: 'mal', label: 'Mal-estar', text: n => n + ' está com sinais de mal-estar. Venha até a sala, por favor.' },
  { key: 'colo', label: 'Quer o colo', text: n => n + ' quer ficar com você. Pode vir até a sala?' },
  { key: 'livre', label: 'Mensagem livre', text: n => '' }
];
const newP = () => ({ tab: 'home', screen: null, sel: [], ckid: null, card: null, done: [] });
const newT = () => ({ tab: 'sala', screen: null, room: null, kid: null, q: '' });
const state = {
  mode: 'equipe', hist: [], invites: [], fedit: null, ff: 'todas', aq: '', svc: 'Culto infantil', opens: '', eedit: null, kedit: null, lreg: false, lok: '',
  fam: 'souza', sheet: null, visit: null, vn: 0, open: true, p: newP(), t: newT(), tia: 't2',
  g: 'painel', bf: 'hoje', gq: '', gform: false, eform: false, alerts: [], audit: [],
  sess: { pais: null, tias: null, gestao: null }, lerr: { familia: null, gestao: null, reg: null }, lval: { familia: '', gestao: '' },
  notice: null, aform: false, af: 'todos',
  prefs: { fotos: false }
};
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
// quando um registro não existe (ou chegou incompleto), a tela mostra um valor neutro em vez de quebrar
const kid = id => KIDS.find(k => k.id === id) || { id, name: 'Criança não encontrada', age: '', room: '', fam: '', note: '', obs: '', status: 'out', time: '', out: '', by: '', code: '' };
const fam = id => FAMS.find(f => f.id === id) || { id, name: '?', phone: '', guardians: [] };
const room = id => ROOMS.find(r => r.id === id) || { id, name: 'Sala não definida', ages: '', cap: 0 };
const LIVE_MS = 14 * 3600 * 1000;
// só os avisos do culto de hoje contam; os antigos ficam guardados, mas fora das telas
const liveAlerts = () => state.alerts.filter(a => !a.at || Date.now() - a.at < LIVE_MS);
const rnd4 = () => { try { return 1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000; } catch (e) { return 1000 + Math.floor(Math.random() * 9000); } };
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const codeOk = (typed, code) => { const t = normCode(typed), c = normCode(code); return !!t && (t === c || (/^\d{4,}$/.test(t) && c.endsWith(t))); };
const hm = n => { const h = Math.floor(n / 60); return (h ? h + 'h ' : '') + (n % 60) + 'min'; };
const tiaOf = id => TIAS.find(x => x.id === id);
const tia = () => TIAS.find(x => x.id === state.tia);
const inRoom = id => (cloudOn() && Cloud.useCounts()) ? ((state.counts || {})[id] || 0) : KIDS.filter(k => k.room === id && k.status === 'in').length;
const kidAlerts = id => liveAlerts().filter(a => a.kid === id);
const first = s => String(s || '').split(' (')[0].split(' ')[0];
const AVC = ['#123b70', '#1d78b8', '#7b3fb0', '#d63a4c', '#3f8a1f', '#b07a00'];
const photoOk = p => typeof p === 'string' && p.length <= 30000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(p);
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
const avatar = (k, sz) => {
  const h = Array.from(String(k.name || '')).reduce((a, c) => a + c.charCodeAt(0), 0);
  return '<span class="av ' + (sz || '') + '" style="--c:' + AVC[h % AVC.length] + '">' + (photoOk(k.photo) ? '<img src="' + esc(k.photo) + '" alt="">' : esc(initials(k.name))) + '</span>';
};
const visitsOf = k => Array.isArray(k.visits) ? k.visits : [];
const guards = f => Array.isArray(f.guardians) ? f.guardians : [];
const roomForAge = a => a <= 2 ? 'bercario' : a <= 4 ? 'maternal' : a <= 7 ? 'juniores' : 'kids';
/* nascimento, idade e aniversários */
const validBirth = b => { if (!/^\d{4}-\d{2}-\d{2}$/.test(b || '')) return false; const d = new Date(b + 'T12:00:00'); if (isNaN(d)) return false; const t = new Date(); return d <= t && t.getFullYear() - d.getFullYear() <= 17; };
const todayMid = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
function yearsOfBirth(b) { const [y, m, d] = b.split('-').map(Number), t = todayMid(); let n = t.getFullYear() - y; if (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) n--; return Math.max(0, n); }
function monthsOfBirth(b) { const [y, m, d] = b.split('-').map(Number), t = todayMid(); let n = (t.getFullYear() - y) * 12 + (t.getMonth() + 1 - m); if (t.getDate() < d) n--; return Math.max(0, n); }
const ageOf = k => { if (k && k.birth && validBirth(k.birth)) { const y = yearsOfBirth(k.birth); if (y < 1) { const m = monthsOfBirth(k.birth); return m < 1 ? 'recém-nascido' : m === 1 ? '1 mês' : m + ' meses'; } return y === 1 ? '1 ano' : y + ' anos'; } return (k && k.age) || ''; };
const ageNum = k => k.birth && validBirth(k.birth) ? Math.min(11, yearsOfBirth(k.birth)) : (/menos/i.test(String(k.age || '')) ? 0 : Math.min(11, +((String(k.age || '').match(/\d+/) || [0])[0])));
function bdInfo(k) {
  if (!k || !k.birth || !validBirth(k.birth)) return null;
  const [y, m, d] = k.birth.split('-').map(Number), t = todayMid(); let n = new Date(t.getFullYear(), m - 1, d); if (n < t) n = new Date(t.getFullYear() + 1, m - 1, d);
  return { days: Math.round((n - t) / 864e5), turning: n.getFullYear() - y, date: n, label: String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0'), week: n.toLocaleDateString('pt-BR', { weekday: 'long' }) };
}
const turnLabel = n => n <= 0 ? 'chegou ao mundo' : n === 1 ? 'faz 1 aninho' : 'faz ' + n + ' aninhos';
const birthToday = k => { const b = bdInfo(k); return !!b && b.days === 0; };
const firstName = k => String(k.name || '').split(' ')[0];
const waNum = ph => { const p = digits(ph || ''); return p.length >= 10 && p.length <= 11 ? '55' + p : p; };
const waLink = (ph, text) => 'https://wa.me/' + waNum(ph) + '?text=' + encodeURIComponent(text);
const birthMsg = (k, f) => 'Olá, família ' + (f ? f.name : '') + '! 🎉 O Ministério Infantil quer parabenizar o(a) ' + firstName(k) + ' pelo aniversário' + (bdInfo(k) ? ' (' + bdInfo(k).label + ')' : '') + '. Que Deus abençoe muito essa nova fase! Um abraço, Verbo Crianças.';
const missMsg = (k, f) => 'Olá, família ' + (f ? f.name : '') + '! Sentimos a falta do(a) ' + firstName(k) + ' aqui no Ministério Infantil. Está tudo bem? Será uma alegria ver vocês no próximo culto. Um abraço, Verbo Crianças.';
function lastVisit(k) {
  const v = visitsOf(k); if (!v.length) return null; const m = String(v[v.length - 1].d || '').match(/^(\d{2})\/(\d{2})/); if (!m) return null;
  const t = todayMid(); let d = new Date(t.getFullYear(), +m[2] - 1, +m[1]); if (d > t) d = new Date(t.getFullYear() - 1, +m[2] - 1, +m[1]);
  return { date: d, days: Math.round((t - d) / 864e5), label: m[1] + '/' + m[2] };
}
const absentKids = () => KIDS.filter(k => !k.visitor && k.status === 'out').map(k => ({ k, lv: lastVisit(k) })).filter(x => x.lv && x.lv.days >= 21).sort((a, b) => b.lv.days - a.lv.days);
const BVERSES = ['“Eu te louvo porque me fiz de modo assombrosamente maravilhoso.” (Salmo 139:14)', '“Deixem vir a mim as crianças.” (Marcos 10:14)', '“O Senhor te abençoe e te guarde.” (Números 6:24)', '“Os filhos são herança do Senhor.” (Salmo 127:3)'];
const ageLabel = a => a < 1 ? 'menos de 1 ano' : a === 1 ? '1 ano' : a + ' anos';
const mins = t => { const x = t.split(':').map(Number); return x[0] * 60 + x[1]; };
const dur = (a, b) => { const d = Math.max(0, mins(b) - mins(a)); const h = Math.floor(d / 60); return (h ? h + 'h ' : '') + (d % 60) + 'min'; };
const uid8 = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
const cloudOn = () => !!(window.Cloud && Cloud.enabled);
const log = (who, text) => state.audit.push({ id: 'l' + uid8(), at: Date.now(), t: now(), who, text });
const actor = () => { const u = USERS.find(x => x.id === state.sess.gestao); return u ? u.name : 'Gestão'; };
const digits = s => String(s).replace(/\D/g, '');
const newPass = () => 'v' + (1000 + Math.floor(Math.random() * 9000));
const canManage = () => { const u = USERS.find(x => x.id === state.sess.gestao); return !!u && u.role !== 'recepcao'; };
const appRoles = app => app === 'gestao' ? STAFF_ROLES : ['pais', 'tia'].concat(STAFF_ROLES);

// Devolve a pessoa conectada no app. Se a conta foi desativada enquanto a pessoa estava dentro, a sessão cai.
const sessUserAny = () => sessUser('pais') || sessUser('tias') || sessUser('gestao');
function sessUser(app) {
  const id = state.sess[app]; if (!id) return null;
  const u = USERS.find(x => x.id === id);
  if (!u || !u.active) { state.sess[app] = null; state.lerr[app === 'gestao' ? 'gestao' : 'familia'] = 'Sua conta foi desativada. Fale com a coordenação.'; if (cloudOn()) Cloud.logout(); return null; }
  return u;
}

function tryLogin(app, id, pass) {
  const c = LOGIN_COPY[app];
  if (!id || !pass) return { err: c.empty };
  const key = id.toLowerCase(), dg = digits(id);
  const u = USERS.find(x => appRoles(app).includes(x.role) && ((x.login && x.login.toLowerCase() === key) || (x.phone && dg && digits(x.phone) === dg)));
  if (!u || u.pass !== pass) return { err: c.wrong };
  if (!u.active) return { err: 'Esta conta está desativada. Fale com a coordenação.' };
  return { user: u };
}

function logout() {
  const app = MODE === 'gestao' ? 'gestao' : 'familia';
  const u = USERS.find(x => x.id === (app === 'gestao' ? state.sess.gestao : (state.sess.pais || state.sess.tias)));
  state.sess = { pais: null, tias: null, gestao: null }; state.lerr[app] = null;
  if (u && !cloudOn()) log(u.name, 'Saiu do app.');
  state.p = newP(); state.t = newT(); state.mode = 'equipe';
  if (app === 'gestao') { state.g = 'painel'; state.gform = false; state.eform = false; state.aform = false; state.gq = ''; state.notice = null; }
  if (cloudOn()) Cloud.logout();
  render(); toast('Você saiu da conta.');
}
function ageOpts(sel) {
  const labels = ['Menos de 1 ano', '1 ano'];
  for (let i = 2; i <= 11; i++) labels.push(i + ' anos');
  return labels.map((l, i) => '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + l + '</option>').join('');
}

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2800);
}

const CROWN = '<svg class="cr" viewBox="0 0 44 22" aria-hidden="true" focusable="false"><path d="M0 22L6 4l8 12L22 2l8 14 8-12 6 18z" fill="#ffc928"/></svg>';
const logo = stacked => '<span class="logo' + (stacked ? ' st' : '') + '" role="img" aria-label="Verbo Crianças">' + CROWN + '<span class="line"><span class="lv">Verbo</span><span class="lc">Crianças</span></span></span>';
const logoH = () => logo(false);
const logoS = () => logo(false);

function qr(text) {
  const m = makeQR(String(text)), n = m.length, q = 4;
  let d = '';
  m.forEach((row, y) => { let x = 0; while (x < n) { if (!row[x]) { x++; continue; } let w = 0; while (x + w < n && row[x + w]) w++; d += 'M' + (x + q) + ' ' + (y + q) + 'h' + w + 'v1h-' + w + 'z'; x += w; } });
  return '<svg class="qr" viewBox="0 0 ' + (n + 2 * q) + ' ' + (n + 2 * q) + '" role="img" aria-label="QR Code" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#0b2a52"/></svg>';
}
const visitorUrl = () => { try { return new URL('visitante.html', location.href).href; } catch (e) { return 'visitante.html'; } };

const ico = d => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const IC = {
  back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  cake: ico('<path d="M4 20h16v-7a3 3 0 00-3-3H7a3 3 0 00-3 3z"/><path d="M4 15c2 1.5 4 1.5 6 0s4-1.5 6 0 2.5 1 4 0"/><path d="M12 10V7"/><path d="M12 4c-1 1 0 2 0 2s1-1 0-2z"/>'),
  mail: ico('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
  lock: ico('<rect x="5" y="11" width="14" height="9" rx="3"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
  eye: ico('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  enter: ico('<path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4"/><path d="M4 12h11"/><path d="M11 8l4 4-4 4"/>'),
  home: ico('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>'),
  kid: ico('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'),
  cal: ico('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  bell: ico('<path d="M6 17V11a6 6 0 0112 0v6l2 2H4z"/><path d="M10 21h4"/>'),
  door: ico('<path d="M5 21V4h10v17"/><path d="M3 21h14"/><circle cx="12" cy="13" r=".8"/>'),
  menu: ico('<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h10"/>'),
  moon: ico('<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>'),
  sun: ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  out: ico('<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'),
  grid: ico('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  user: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
  check: '<svg viewBox="0 0 80 80" width="88" height="88" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" stroke="#78c943" stroke-width="6"/><path d="M25 41l11 11 20-23" stroke="#78c943" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  qr: ico('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM19 19h2M14 20h1M20 14h1"/>'),
  warn: ico('<path d="M12 3l10 17H2z"/><path d="M12 10v5M12 18v.5"/>'),
  users: ico('<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/><path d="M16 5a3.5 3.5 0 010 7M18 14c2.4.6 4 2.4 4 5"/>'),
  chart: ico('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'),
  key: ico('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>'),
  list: ico('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  cam: ico('<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/>'),
  clock: '<svg viewBox="0 0 80 80" width="88" height="88" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="32" stroke="#ffc928" stroke-width="6"/><path d="M40 22v19l12 7" stroke="#ffc928" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

function doCheckIn(k, by) {
  k.status = 'in'; k.time = now(); k.out = ''; k.by = by; k.day = todayKey(); if (k.pick) k.pick = '';
}

function statusChip(k) {
  if (k.status === 'left') return '<span class="chip left">Saiu</span>';
  const a = kidAlerts(k.id).slice(-1)[0];
  if (a && a.reply) return '<span class="chip ok">Responsável a caminho</span>';
  if (a) return '<span class="chip sun">Aviso enviado ' + esc(a.time) + '</span>';
  return '<span class="chip">Em sala</span>';
}

const themeBtn = cls => '<button type="button" class="thbtn ' + (cls || '') + '" data-themetoggle aria-label="Trocar entre modo claro e escuro" title="Modo claro / escuro"><span class="moon">' + IC.moon + '</span><span class="sun">' + IC.sun + '</span></button>';
const bandLogo = () => '<div class="appbar">' + logoS() + '<div class="rolewrap">' + themeBtn() + '<button type="button" class="pbtn" data-perfil>' + IC.user + 'Perfil</button></div></div>';
const bandBack = (title, sub) => '<div class="appbar"><div class="back"><button type="button" class="iconbtn" data-back aria-label="Voltar">' + IC.back + '</button><div class="bt"><strong>' + title + '</strong>' + (sub ? '<small>' + sub + '</small>' : '') + '</div></div></div>';
const bandTia = t => '<div class="appbar">' + logoS() + '<div class="rolewrap"><div class="role"><strong>' + esc(t.name) + '</strong><small>Equipe · ' + room(t.room).name + '</small></div>' + themeBtn() + '<button type="button" class="iconbtn" data-logout aria-label="Sair da conta">' + IC.out + '</button></div></div>';

/* ================= LOGIN ================= */
function setupHint() {
  if (cloudOn() || USERS.length) return '';
  return '<section class="card"><p class="sec">Falta conectar o sistema</p><p class="meta">Este endereço ainda não está ligado ao Firebase. Preencha o arquivo firebase-config.js, como explica o README, e publique de novo.</p></section>';
}

function regForm() {
  const err = state.lerr.reg;
  return '<form class="form" id="rg" novalidate><p class="sec">Cadastro da equipe</p><label>Nome<input type="text" id="rg-n" maxlength="80" autocomplete="name"></label><label>E-mail<input type="text" id="rg-e" inputmode="email" autocapitalize="none" autocomplete="username"></label><label>Crie uma senha (mínimo 8 caracteres)<input type="password" id="rg-p" autocomplete="new-password"></label>' +
    (err ? '<div class="block" role="alert">' + esc(err) + '</div>' : '') + '<button type="submit" class="btn primary wide">Enviar cadastro</button><button type="button" class="link" data-regback>Voltar para o login</button></form>' +
    '<p class="hint">Depois de enviar, o administrador precisa autorizar o seu acesso. Você será avisado ao tentar entrar.</p>';
}

const GICON = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
function loginForm(app) {
  const c = LOGIN_COPY[app], err = state.lerr[app];
  return (app === 'familia' && state.lok ? '<div class="okmsg" role="status">' + esc(state.lok) + '</div>' : '') + '<form class="form" id="lf-' + app + '" data-app="' + app + '" method="post" action="#" autocomplete="on" novalidate>' +
    '<label><span class="lbl">' + IC.mail + c.label + '</span><input type="text" id="l-user" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" value="' + esc(state.lval[app]) + '"></label>' +
    '<label><span class="lbl">' + IC.lock + 'Senha</span><span class="passrow"><span class="pw"><input type="password" id="l-pass" name="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" enterkeyhint="go"><button type="button" class="eyeb" data-showpass aria-label="Mostrar ou ocultar a senha">' + IC.eye + '</button></span><button type="button" class="link" data-showpass>Mostrar</button></span></label>' +
    (err ? '<div class="block" role="alert">' + esc(err) + '</div>' : '') +
    '<button type="submit" class="btn hl wide">' + IC.enter + 'Entrar</button>' +
    (cloudOn() ? '<div class="or"><span>ou</span></div><button type="button" class="btn wide gbtn" data-google="' + app + '">' + GICON + 'Entrar com Google</button>' : '') +
    '<button type="button" class="link" data-forgot>Esqueci minha senha</button>' +
    (app === 'familia' && cloudOn() ? '<button type="button" class="link" data-regtia>Sou da equipe e quero me cadastrar</button>' : '') + '</form>';
}

function setupBox() {
  const err = state.lerr.setup;
  return '<section class="card"><p class="sec">Primeiro acesso</p><p class="meta">Ainda não existe nenhum administrador neste sistema. Crie o primeiro agora, antes de divulgar o endereço. Depois disso, este formulário some.</p>' +
    '<form class="form" id="bs" novalidate><label>Nome<input type="text" id="bs-n" autocomplete="name"></label><label>E-mail<input type="text" id="bs-e" inputmode="email" autocapitalize="none" autocomplete="username"></label><label>Senha (mínimo 8 caracteres)<input type="password" id="bs-p" autocomplete="new-password"></label>' +
    (err ? '<div class="block" role="alert">' + esc(err) + '</div>' : '') + '<button type="submit" class="btn primary wide">Criar administrador</button></form></section>';
}

const lgHero = () => '<div class="lghero">' + themeBtn('thfloat') + '<div class="lgbrand">' + logo(true) + '<p>Aprender. Adorar. Crescer com Jesus.</p><i class="swoosh"></i></div><img class="lgart" src="hero-criancas.jpg" width="738" height="555" alt="" decoding="async"></div>';
function appLogin(app) {
  const c = LOGIN_COPY[app];
  if (app === 'gestao') return '<div class="lgpage">' + lgHero() + '<div class="lgcard"><div><h1>Entrar na Gestão</h1><p class="sub">' + c.sub + '</p></div>' + (cloudOn() && Cloud.needsSetup ? setupBox() : loginForm(app)) + setupHint() + '</div></div>';
  return '<div class="app loginapp lgpage">' + lgHero() + '<div class="lgcard"><div><h1>Entrar</h1><p class="sub">' + c.sub + '</p></div>' + (state.lreg ? regForm() : loginForm(app)) + setupHint() + '</div></div>';
}

/* ================= APP DOS PAIS ================= */
const statusKid = k => k.status === 'in' ? '<span class="chip ok">Em sala desde ' + esc(k.time) + '</span>' : k.status === 'left' ? '<span class="chip left">Saiu às ' + esc(k.out) + '</span>' : '<span class="chip sun">Aguardando check-in</span>';
const algBox = k => k.note ? '<div class="alg">' + IC.warn + '<span><b>Alergia ou cuidado:</b> ' + esc(k.note) + '</span></div>' : '';
function kidCard(k) {
  return '<article class="kc ' + esc(k.status) + '"><div class="kh">' + avatar(k, 'lg') + '<div class="kb"><strong>' + esc(k.name) + '</strong><span class="meta">' + esc(ageOf(k)) + ' · ' + esc(room(k.room).name) + '</span><span>' + statusKid(k) + '</span></div></div>' + algBox(k) +
    '<button type="button" class="btn sm" data-detail="' + esc(k.id) + '">Detalhes e QR Code de retirada</button></article>';
}
const gen12 = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
function parentFinish(ok) {
  const p = state.p, f = fam(state.fam);
  ok.forEach(id => log('Família ' + f.name, 'Check-in de ' + kid(id).name + ' (' + room(kid(id).room).name + ') confirmado pelo QR Code.'));
  p.done = ok; p.sel = []; p.screen = 'done'; render();
}
function parentCheckin() {
  const p = state.p, f = fam(state.fam), ok = [], full = [];
  p.sel.forEach(id => {
    const k = kid(id);
    if (k.status !== 'out') return;
    if (inRoom(k.room) >= room(k.room).cap) { full.push(k.name.split(' ')[0]); return; }
    doCheckIn(k, ((sessUser('pais') || sessUser('tias') || {}).name) || first(guards(f)[0]));
    log('Família ' + f.name, 'Check-in de ' + k.name + ' (' + room(k.room).name + ') confirmado pelo QR Code.');
    ok.push(k.id);
  });
  if (full.length) toast('Sala lotada para ' + full.join(', ') + '. Fale com a equipe na entrada.');
  if (ok.length) { p.done = ok; p.sel = []; p.screen = 'done'; }
  render();
}
function checkinCard(mine) {
  const pend = mine.filter(k => k.status === 'out'), p = state.p;
  if (!state.open) return '<section class="cico closed"><div class="hero wait" style="padding:0">' + IC.clock + '<h3>Sente a paz desse lugar</h3><p>' + (state.opens ? 'O check-in terá início às ' + esc(state.opens) + '.' : 'A equipe ainda não abriu o check-in.') + ' Por favor, aguarde.</p></div></section>';
  if (!mine.length) return '';
  if (!pend.length) return '<section class="cico ok"><h3>Tudo certo por aqui!</h3><p class="meta">' + (mine.some(k => k.status === 'in') ? 'Seus filhos já estão na sala. Bom culto!' : 'Nenhum check-in pendente.') + '</p></section>';
  return '<section class="cico"><div><h3>Check-in</h3><p class="meta">Marque quem vai para a sala e leia o QR Code de check-in exposto na entrada.</p></div>' +
    pend.map(k => '<label class="pick"><input type="checkbox" data-pick="' + esc(k.id) + '"' + (p.sel.includes(k.id) ? ' checked' : '') + '>' + avatar(k) + '<span><strong>' + esc(k.name) + '</strong><span class="meta">' + esc(room(k.room).name) + '</span></span></label>').join('') +
    '<button type="button" class="btn primary wide" id="doci" data-docheckin' + (p.sel.length ? '' : ' disabled') + '>' + IC.qr + (p.sel.length ? 'Check-in com QR Code (' + p.sel.length + ')' : 'Fazer check-in com QR Code') + '</button></section>';
}
function historyBlock(mine) {
  return '<p class="sec">Histórico de participação</p>' + mine.map(k => {
    const v = visitsOf(k).slice().reverse();
    return '<article class="card"><div class="kh">' + avatar(k, 'sm') + '<div class="kb"><strong>' + esc(k.name) + '</strong><span class="meta">' + v.length + (v.length === 1 ? ' presença registrada' : ' presenças registradas') + '</span></div></div>' +
      (v.length ? '<ul class="hist">' + v.slice(0, 6).map(x => '<li><b>' + esc(x.d) + '</b><span>' + esc(x.i) + ' às ' + esc(x.o) + '</span><span class="meta">' + (x.i && x.o ? dur(x.i, x.o) : '') + '</span></li>').join('') + '</ul>' : '<span class="hint">As presenças aparecem aqui depois de cada culto.</span>') + '</article>';
  }).join('');
}

const noKids = '<section class="card"><p class="sec">Seus filhos</p><p class="hint">Ainda não há crianças cadastradas nesta família. Fale com a coordenação infantil.</p></section>';
function birthCards(mine) {
  return mine.map(k => {
    const b = bdInfo(k); if (!b) return '';
    if (b.days === 0) return '<button type="button" class="bdhero" data-bday="' + esc(k.id) + '"><span class="confetti" aria-hidden="true">🎈 🎉 🎂 🎊 🎈</span><strong>Hoje é aniversário de ' + esc(firstName(k)) + '!</strong><span>' + turnLabel(b.turning).replace('faz', 'Completa') + '. Toque para abrir o cartão.</span></button>';
    if (b.days <= 7) return '<section class="bdsoon">🎈 <span>O aniversário de <b>' + esc(firstName(k)) + '</b> é ' + (b.days === 1 ? 'amanhã' : 'em ' + b.days + ' dias') + ' (' + esc(b.label) + '). Já estamos animados!</span></section>';
    return '';
  }).join('');
}
function screenBirthday(k) {
  const b = bdInfo(k) || { turning: '' };
  return '<section class="bdcard"><div class="balloons" aria-hidden="true"><i>🎈</i><i>🎈</i><i>🎈</i><i>🎈</i><i>🎈</i></div>' + avatar(k, 'xl') + '<h2>Parabéns, ' + esc(firstName(k)) + '!</h2><p class="big">' + (b.turning ? 'Hoje você completa <b>' + b.turning + (b.turning === 1 ? ' aninho' : ' anos') + '</b>! 🎉' : '') + '</p><p>Jesus te ama muito, e todos aqui do Ministério Infantil também. Que seu dia seja cheio de alegria!</p><blockquote>' + BVERSES[(k.name.length + (b.turning || 0)) % BVERSES.length] + '</blockquote><button type="button" class="btn primary" data-bback>Voltar</button></section>';
}
function tabHome(f, mine) {
  const ids = mine.map(k => k.id), ev = upcoming()[0], me = sessUser('pais') || sessUser('tias');
  const last = liveAlerts().filter(a => ids.includes(a.kid)).slice(-1)[0];
  const total = mine.reduce((n, k) => n + visitsOf(k).length, 0);
  return '<section class="hello"><small>' + esc(todayLong()) + '</small><h2>Olá, ' + esc(first(me ? me.name : f.name)) + '!</h2><p>Família ' + esc(f.name) + ' · que bom ter vocês aqui.</p></section>' +
    birthCards(mine) + checkinCard(mine) +
    (mine.length ? '<p class="sec">Seus filhos</p>' + mine.map(kidCard).join('') : noKids) +
    '<section class="card"><p class="sec">Próximo culto</p>' + (ev ? '<div class="ev"><div class="date"><b>' + esc(ev.day) + '</b><small>' + esc(ev.mon) + '</small></div><div><strong>' + esc(ev.n) + '</strong><span class="meta">' + esc(ev.w) + ' · ' + esc(ev.t) + '</span><span class="meta">' + esc(ev.note) + '</span></div></div>' : '<strong>Em breve</strong><span class="meta">A coordenação ainda não publicou o próximo encontro.</span>') + '</section>' +
    '<section class="card"><p class="sec">Avisos e notificações</p>' + (last ? '<span class="time">' + esc(last.time) + ' · ' + esc(kid(last.kid).name) + '</span><span>' + esc(last.text) + '</span><button type="button" class="btn sm" data-tab="avisos">Ver avisos</button>' : '<span class="hint">Nenhum aviso por enquanto. Se a equipe precisar de você, chega aqui e no celular.</span>') + '</section>' +
    '<section class="card"><p class="sec">Participação</p><strong>' + total + (total === 1 ? ' presença registrada' : ' presenças registradas') + '</strong><button type="button" class="btn sm" data-tab="crianca">Ver histórico</button></section>';
}

function tabCrianca(f, mine) {
  return '<h2>Minha criança</h2>' + (mine.length ? checkinCard(mine) + mine.map(kidCard).join('') + historyBlock(mine) : noKids);
}

function tabAgenda() {
  return '<div><h2>Agenda</h2><p class="sub">Cultos, encontros e orientações.</p></div>' +
    (upcoming().length ? upcoming() : []).map(e => '<article class="card ev"><div class="date"><b>' + esc(e.day) + '</b><small>' + esc(e.mon) + '</small></div><div><strong>' + esc(e.n) + '</strong><span class="meta">' + esc(e.w) + ' · ' + esc(e.t) + '</span><span class="meta">' + esc(e.note) + '</span></div></article>').join('') + (upcoming().length ? '' : '<p class="hint">A coordenação ainda não publicou os próximos encontros.</p>');
}

function alertCard(a, withBtn) {
  return '<article class="notif' + (a.reply ? ' done' : '') + '"><div class="time">' + esc(a.time) + ' · ' + esc(kid(a.kid).name) + ' · ' + esc(room(kid(a.kid).room).name) + (a.by ? ' · ' + esc(a.by) : '') + '</div><p>' + esc(a.text) + '</p>' +
    (a.reply ? '<span><span class="chip ok">Você respondeu: estou indo</span></span>' : withBtn ? '<button type="button" class="btn primary" data-reply="' + esc(a.id) + '">Estou indo</button>' : '') + '</article>';
}

function tabAvisos(mine) {
  const ids = mine.map(k => k.id);
  const notes = liveAlerts().filter(a => ids.includes(a.kid)).slice().reverse();
  return '<h2>Avisos</h2>' + (notes.length ? notes.map(a => alertCard(a, true)).join('') : '<p class="hint">Ainda não há avisos para esta turma.</p>');
}

function screenDone() {
  const p = state.p, names = p.done.map(id => esc(kid(id).name.split(' ')[0]));
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' e ' + names[names.length - 1] : names[0];
  return '<div class="hero">' + IC.check + '<h2>CHECK-IN REALIZADO!</h2><p><strong>Fique atento, se precisar vamos te chamar!</strong></p><p>' + list + (names.length > 1 ? ' já estão' : ' já está') + ' na sala. O aviso chega por notificação aqui no app.</p></div>' +
    '<button type="button" class="btn wide" data-back>Voltar ao início</button>';
}

function screenDetail(k, staff) {
  const f = fam(k.fam), phone = f.phone || '';
  const pn = digits(phone), wa = pn.length && pn.length <= 11 ? '55' + pn : pn;
  const qrTile = !staff && k.status === 'in' ? '<button type="button" class="qrtile" data-qr="' + esc(k.id) + '" aria-label="Abrir o QR Code de retirada em tela cheia">' + qr(k.code) + '<span>Toque para ampliar</span></button>' : '';
  const head = '<div class="dhead' + (qrTile ? ' withqr' : '') + '"><div class="kh" style="justify-content:center;flex-direction:column;text-align:center">' + avatar(k, 'xl') + (!staff ? '<label class="btn sm photo">' + IC.cam + 'Trocar foto<input type="file" accept="image/*" data-photo="' + esc(k.id) + '" class="vh"></label>' : '') + '<span>' + statusKid(k) + '</span></div>' + qrTile + '</div>' + algBox(k) + (k.moved ? '<p class="meta" style="text-align:center">Criança transferida de sala por: ' + esc(k.moved) + '</p>' : '');
  return head + (k.by ? '<p class="sec">Responsável pelo check-in</p><div class="kv"><div class="full"><strong>' + esc(k.by) + '</strong><small>Telefone ' + esc(phone) + '</small></div></div>' + (staff && pn.length >= 8 ? '<div class="actions"><a class="btn sm" href="tel:+' + esc(wa) + '">Ligar</a><a class="btn sm" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a></div>' : '') : '<p class="hint">Ainda não houve check-in hoje.</p>') +
    (bdInfo(k) ? '<p class="hint">🎂 Aniversário: ' + esc(bdInfo(k).label) + ' · ' + turnLabel(bdInfo(k).turning).replace('faz', 'completa') + (bdInfo(k).days ? ' (em ' + bdInfo(k).days + ' dias)' : ' (hoje!)') + '</p>' : '') + '<div class="care"><strong>Cuidados da criança</strong><span><b>Restrições alimentares:</b> ' + esc(k.note || 'Nenhuma informada') + '</span><span><b>Observações:</b> ' + esc(k.obs || 'Nenhuma') + '</span><span><b>Necessidades específicas:</b> ' + esc(k.needs || 'Não informado') + '</span></div>' +
    (k.status !== 'out' ? '<div class="kv"><div><small>Check-in</small><strong>' + esc(k.time) + '</strong></div><div><small>Check-out</small><strong>' + esc(k.out || 'Ainda na sala') + '</strong></div>' +
      '<div class="full"><small>Tempo de permanência</small><strong>' + dur(k.time, k.out || now()) + (k.out ? '' : ' até agora') + '</strong></div>' +
      '<div class="full"><small>Identificação da criança</small><strong>#' + esc(k.code) + '</strong></div></div>' : '') +
    (staff && k.status === 'in' ? '<div class="actions"><button type="button" class="btn hl" data-alert="' + esc(k.id) + '">Avisar pais</button><button type="button" class="btn" data-out="' + esc(k.id) + '">Check-out</button><button type="button" class="btn" data-move="' + esc(k.id) + '">Transferir de sala</button></div>' : '');
}

function cloudPerfil() {
  if (!cloudOn()) return '';
  const st = Cloud.pushState();
  const push = st === 'granted' ? '<p class="meta"><span class="chip ok">Ativadas neste aparelho</span></p>' : st === 'denied' ? '<p class="meta">As notificações estão bloqueadas neste aparelho. Libere nas configurações do navegador.</p>' : st === 'unsupported' ? '<p class="meta">Este navegador não mostra notificações. No iPhone, adicione o site à tela inicial e abra por lá.</p>' : '<button type="button" class="btn primary" data-pushon>Ativar avisos neste aparelho</button>';
  return '<p class="sec">Avisos neste aparelho</p><div class="card"><p class="meta">' + (Cloud.pushClosed() ? 'Ative para receber os avisos da equipe como notificação do aparelho, mesmo com o app fechado ou o celular bloqueado.' : 'Ative para os avisos da equipe aparecerem como notificação do aparelho. Eles chegam enquanto o app estiver aberto, mesmo em segundo plano.') + '</p>' + push + '</div>' +
    '<p class="sec">Trocar senha</p><form class="card form" id="pw" novalidate>' + '<input type="text" class="sr" name="username" autocomplete="username" value="' + esc((sessUserAny() || {}).login || '') + '" tabindex="-1" aria-hidden="true">' + '<label>Senha atual<input type="password" id="pw-o" autocomplete="current-password"></label><label>Nova senha (mínimo 8 caracteres)<input type="password" id="pw-n" autocomplete="new-password"></label><button type="submit" class="btn">Trocar senha</button></form>';
}

function screenPerfil(f) {
  const pr = state.prefs, gl = guards(f), g0 = String(gl[0] || f.name || '');
  const chk = (key, label, hint) => '<label class="prow"><input type="checkbox" data-pref="' + key + '"' + (pr[key] ? ' checked' : '') + '><span><strong>' + label + '</strong><small>' + hint + '</small></span></label>';
  return '<div class="kv"><div class="full"><strong>' + esc(g0.split(' (')[0]) + '</strong><small>Telefone ' + esc(f.phone) + '</small></div></div>' +
    '<p class="sec">Pessoas autorizadas a retirar</p><div class="card">' + (gl.length ? gl.map(g => '<div>' + esc(g) + '</div>').join('') : '<span class="meta">Nenhuma pessoa cadastrada.</span>') + '<p class="hint">Para incluir ou tirar alguém desta lista, fale com a coordenação infantil.</p></div>' +
    '<p class="sec">Avisos da equipe</p><div class="card"><p class="meta">Sempre ativos: é por eles que a equipe chama você durante o culto.</p></div>' +
    cloudPerfil() +
    '<p class="sec">Consentimento</p><div class="card">' + chk('fotos', 'Fotos e vídeos', 'Autorizo o uso de imagens da criança em materiais da igreja. Você pode mudar quando quiser. A escolha é salva na hora.') + '</div>' +
    '<p class="hint">Usamos os dados apenas para cuidar da criança, conforme a LGPD. Você pode pedir correção ou exclusão à coordenação infantil.</p>' +
    '<button type="button" class="btn wide" data-logout>Sair da conta</button>';
}

function renderParent(me) {
  state.fam = me.fam;
  const f = fam(state.fam), p = state.p;
  if (!f) return skelHtml();
  const mine = KIDS.filter(k => k.fam === f.id);
  const ids = mine.map(k => k.id);
  const unread = liveAlerts().filter(a => ids.includes(a.kid) && !a.reply).length;
  const unseen = liveAlerts().filter(a => ids.includes(a.kid) && !a.seen);
  let head, body, tabbar = false;
  if (p.screen === 'done') { head = bandLogo(); body = screenDone(); }
  else if (p.screen === 'birthday') { const k = kid(p.card); head = bandBack('Parabéns!', esc(k.name)); body = screenBirthday(k); }
  else if (p.screen === 'detail') { const k = kid(p.card); head = bandBack(esc(k.name), esc(ageOf(k)) + ' · ' + esc(room(k.room).name)); body = screenDetail(k, false); }
  else if (p.screen === 'perfil') { head = bandBack('Perfil', 'Família ' + esc(f.name)); body = screenPerfil(f); }
  else {
    tabbar = true; head = bandLogo();
    body = p.tab === 'crianca' ? tabCrianca(f, mine) : p.tab === 'agenda' ? tabAgenda() : p.tab === 'avisos' ? tabAvisos(mine) : tabHome(f, mine);
  }
  const tb = tabbar ? '<nav class="tabbar" style="--n:4" aria-label="Menu do app">' +
    [['home', 'Início', IC.home], ['crianca', 'Minha criança', IC.kid], ['agenda', 'Agenda', IC.cal], ['avisos', 'Avisos', IC.bell]].map(t =>
      '<button type="button" data-tab="' + t[0] + '"' + (p.tab === t[0] ? ' aria-current="page"' : '') + '>' + t[2] + t[1] + (t[0] === 'avisos' && unread ? '<span class="badge" aria-label="' + unread + ' não respondidos">' + unread + '</span>' : '') + '</button>').join('') + '</nav>' : '';
  const push = unseen.length ? '<div class="push" role="alert"><small><span>Verbo Crianças</span><span>agora</span></small><p>' + esc(unseen[unseen.length - 1].text) + '</p><div class="actions"><button type="button" class="btn primary" data-pushopen>Abrir</button><button type="button" class="btn" data-pushclose>Fechar</button></div></div>' : '';
  return '<div class="app">' + head + '<div class="scr">' + push + body + '</div>' + tb + '</div>';
}

/* ================= APP DAS TIAS ================= */
function kidRow(k) {
  return '<article class="kc in' + (birthToday(k) ? ' bd' : '') + '"><div class="kh">' + avatar(k, 'lg') + '<div class="kb"><button type="button" class="link name" data-tkid="' + esc(k.id) + '">' + esc(k.name) + '</button><span class="meta">' + esc(ageOf(k)) + ' · desde ' + esc(k.time) + '</span><span>' + statusChip(k) + (birthToday(k) ? ' <span class="chip sun">🎂 Aniversário hoje!</span>' : '') + '</span></div></div>' + algBox(k) +
    '<div class="actions">' + (birthToday(k) ? '<button type="button" class="btn" data-parabens="' + esc(k.id) + '">🎉 Parabenizar</button>' : '') + '<button type="button" class="btn hl" data-alert="' + esc(k.id) + '">Avisar pais</button><button type="button" class="btn" data-out="' + esc(k.id) + '">Check-out</button></div></article>';
}

function tsearch() { return '<label class="tsearch"><span class="vh">Buscar criança</span><input type="text" id="tq" placeholder="Nome da criança" value="' + esc(state.t.q || '') + '" autocomplete="off"></label>'; }
function tresults() {
  const q = (state.t.q || '').trim().toLowerCase(), l = KIDS.filter(k => String(k.name).toLowerCase().includes(q));
  return l.length ? l.map(k => '<article class="kc ' + esc(k.status) + '"><div class="kh">' + avatar(k) + '<div class="kb"><button type="button" class="link name" data-tkid="' + esc(k.id) + '">' + esc(k.name) + '</button><span class="meta">' + esc(ageOf(k)) + ' · ' + esc(room(k.room).name) + '</span><span>' + statusKid(k) + '</span></div></div>' + algBox(k) + '</article>').join('') : '<p class="hint">Nenhuma criança com esse nome.</p>';
}
function roomView(rid) {
  const r = room(rid), all = KIDS.filter(k => k.room === rid), t = tia(), mineRoom = !!t && t.room === rid;
  const inn = all.filter(k => k.status === 'in'), exp = all.filter(k => k.status === 'out'), lf = all.filter(k => k.status === 'left');
  const c = inn.length, pct = r.cap ? Math.min(100, Math.round(c / r.cap * 100)) : 0, alg = inn.filter(k => k.note).length;
  return '<section class="roomhead"><div><small>' + (mineRoom ? 'Minha sala' : 'Sala') + '</small><h2>' + esc(r.name) + '</h2><p>' + esc(r.ages) + (mineRoom ? ' · ' + esc(t.name) : '') + '</p></div>' +
    '<div class="big"><b>' + c + '</b><span>de ' + r.cap + ' vagas' + (c >= r.cap ? ' · lotada' : '') + '</span></div><div class="occ" aria-hidden="true"><i class="' + (c >= r.cap ? 'full' : '') + '" style="width:' + pct + '%"></i></div>' +
    '<div class="pills2"><span class="chip ' + (state.open ? 'ok' : 'sun') + '">' + (state.open ? 'Check-in aberto' : 'Check-in fechado') + '</span>' + (alg ? '<span class="chip hot">' + alg + ' com alergia</span>' : '') + (lf.length ? '<span class="chip left">' + lf.length + (lf.length > 1 ? ' já saíram' : ' já saiu') + '</span>' : '') + '</div></section>' +
    '<p class="sec">Em sala (' + c + ')</p>' + (inn.length ? inn.map(k => kidRow(k)).join('') : '<p class="hint">Ainda não há crianças nesta sala.</p>') +
    (exp.length ? '<p class="sec">Esperadas (' + exp.length + ')</p>' + exp.map(k => '<article class="kc out"><div class="kh">' + avatar(k) + '<div class="kb"><strong>' + esc(k.name) + '</strong><span class="meta">' + esc(ageOf(k)) + '</span></div><button type="button" class="btn primary sm" data-tin="' + esc(k.id) + '"' + (state.open && c < r.cap ? '' : ' disabled') + '>Check-in</button></div>' + algBox(k) + '</article>').join('') : '') +
    (lf.length ? '<p class="sec">Já saíram (' + lf.length + ')</p>' + lf.map(k => '<article class="kc left"><div class="kh">' + avatar(k, 'sm') + '<div class="kb"><strong>' + esc(k.name) + '</strong><span class="meta">✓ Saiu às ' + esc(k.out) + (k.pick ? ' com ' + esc(k.pick) : '') + '</span></div><span class="chip left">Saiu</span></div></article>').join('') : '');
}

function renderTia(me) {
  state.tia = me.tia;
  const t = tia(), s = state.t;
  if (!t) return skelHtml();
  let head, body, tabbar = false;
  if (s.screen === 'kid') { const k = kid(s.kid); head = bandBack(esc(k.name), esc(ageOf(k)) + ' · ' + esc(room(k.room).name)); body = screenDetail(k, true); }
  else if (s.screen === 'room') { head = bandBack(room(s.room).name, 'Visão da sala'); body = roomView(s.room); }
  else {
    tabbar = true; head = bandTia(t);
    if (s.tab === 'salas') {
      const ent = KIDS.filter(k => k.status !== 'out').length, ins = KIDS.filter(k => k.status === 'in').length, lft = KIDS.filter(k => k.status === 'left').length;
      body = '<div><h2>' + esc(state.svc) + '</h2><p class="sub">' + esc(todayLong()) + '</p></div>' + (state.open ? '<button type="button" class="btn sm" data-ciqr>' + IC.qr + 'QR Code de check-in dos pais</button>' : '') + (KIDS.some(birthToday) ? '<section class="bdbanner"><strong>🎂 Aniversariantes de hoje</strong><span>' + KIDS.filter(birthToday).map(k => esc(firstName(k)) + ' (' + esc(room(k.room).name) + ')').join(', ') + '</span></section>' : '') + '<div class="sum3"><div><b>' + ent + '</b><span>check-ins</span></div><div class="in"><b>' + ins + '</b><span>em sala</span></div><div class="out"><b>' + lft + '</b><span>check-out</span></div></div>' + tsearch() + ((s.q || '').trim() ? tresults() : '<p class="sec">Salas</p>' + ROOMS.map(r => { const c = inRoom(r.id); return '<button type="button" class="roomcard" data-troom="' + esc(r.id) + '"><div class="row"><strong>' + esc(r.name) + '</strong><span class="chip' + (c >= r.cap ? ' sun' : '') + '">' + c + '/' + r.cap + (c >= r.cap ? ' · lotada' : '') + '</span></div><span class="meta">' + esc(r.ages) + '</span></button>'; }).join(''));
    } else if (s.tab === 'avisos') {
      const all = liveAlerts().slice().reverse();
      body = '<div><h2>Avisos enviados</h2><p class="sub">Acompanhe quem já respondeu.</p></div>' + (all.length ? all.map(a => '<article class="trow"><div class="time">' + esc(a.time) + ' · ' + esc(a.by || 'Equipe') + '</div><div><strong>' + esc(kid(a.kid).name) + '</strong><div>' + esc(a.text) + '</div></div><span>' + (a.reply ? '<span class="chip ok">Responsável a caminho</span>' : '<span class="chip sun">Sem resposta ainda</span>') + '</span></article>').join('') : '<p class="hint">Ainda não há avisos neste culto.</p>');
    } else if (s.tab === 'visitantes') {
      body = visitorsTab();
    } else body = tsearch() + ((s.q || '').trim() ? tresults() : roomView(t.room));
  }
  const tb = tabbar ? '<nav class="tabbar" style="--n:4" aria-label="Menu da equipe">' +
    [['sala', 'Minha sala', IC.door], ['salas', 'Todas as salas', IC.grid], ['avisos', 'Avisos', IC.bell], ['visitantes', 'Visitantes', IC.qr]].map(x => '<button type="button" data-ttab="' + x[0] + '"' + (s.tab === x[0] ? ' aria-current="page"' : '') + '>' + x[2] + x[1] + '</button>').join('') + '</nav>' : '';
  const fab = tabbar && !state.sheet ? '<button type="button" class="fab" data-scan aria-label="Ler o QR Code de retirada">' + IC.qr + '<span>Ler QR Code</span></button>' : '';
  return '<div class="app">' + head + '<div class="scr">' + body + '</div>' + fab + tb + '</div>';
}

function visitorsTab() {
  return '<div><h2>Visitantes</h2><p class="sub">O visitante aponta a câmera do celular para o QR Code e faz o check-in sozinho, sem baixar nada.</p></div>' +
    '<section class="card qrcard">' + qr(visitorUrl()) + '<p class="meta">Mostre esta tela na entrada ou imprima e fixe o QR Code.</p>' +
    '<div class="actions"><a class="btn primary" href="' + esc(visitorUrl()) + '" target="_blank" rel="noopener">Abrir página do visitante</a><button type="button" class="btn" data-print>Imprimir</button></div></section>' +
    '<p class="sec">Como funciona</p><ol class="steps"><li>O visitante escaneia o QR Code com a câmera do celular.</li><li>Preenche o nome, a criança e a idade em um minuto.</li><li>A criança aparece na lista da sala certa, e a família recebe um QR Code de retirada.</li></ol>';
}

// quem é da equipe e também responsável por uma família troca de área sem sair da conta
function withSwitch(html, u) {
  if (u && STAFF_ROLES.includes(u.role) && html.indexOf('class="tabbar"') >= 0) {
    return html.replace('<div class="scr">', '<div class="modebar" role="group" aria-label="Trocar de área"><button type="button" aria-pressed="true">Minha sala</button><button type="button" data-goto="gestao.html" aria-pressed="false">Painel de administração</button></div><div class="scr">');
  }
  if (!u || !u.fam || html.indexOf('class="tabbar"') < 0) return html;
  const b = (m, l) => '<button type="button" data-mode="' + m + '" aria-pressed="' + (state.mode === m) + '">' + l + '</button>';
  return html.replace('<div class="scr">', '<div class="modebar" role="group" aria-label="Trocar de área">' + b('equipe', 'Equipe') + b('familia', 'Minha família') + '</div><div class="scr">');
}

/* Primeira tela depois do login: trocar a senha provisória, aceitar o uso dos dados, ativar avisos e instalar o app */
let deferredInstall = null;
const isStandalone = () => !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone);
const obKey = u => 'vc-ob-' + u.id;
const obSeen = u => { try { return localStorage.getItem(obKey(u)) === '1'; } catch (e) { return false; } };
function onboard(u, app) {
  if (!cloudOn() || !u) return '';
  const shell = (title, sub, body) => app === 'gestao'
    ? '<div class="lgpage">' + lgHero() + '<div class="lgcard"><div><h1>' + title + '</h1><p class="sub">' + sub + '</p></div>' + body + '</div></div>'
    : '<div class="app loginapp lgpage">' + lgHero() + '<div class="lgcard"><div><h1>' + title + '</h1><p class="sub">' + sub + '</p></div>' + body + '</div></div>';
  const err = state.lerr.ob ? '<div class="block" role="alert">' + esc(state.lerr.ob) + '</div>' : '';
  if (u.must) return shell('Crie a sua senha', 'Esta é a sua primeira entrada. Troque a senha provisória por uma só sua. Anote em um lugar seguro.',
    '<form class="form" id="obp" method="post" action="#">' + '<input type="text" class="sr" name="username" autocomplete="username" value="' + esc((sessUserAny() || {}).login || '') + '" tabindex="-1" aria-hidden="true">' + '<label>Nova senha (mínimo 8 caracteres)<input type="password" id="ob-n" autocomplete="new-password"></label><label>Repita a nova senha<input type="password" id="ob-r" autocomplete="new-password"></label>' + err + '<button type="submit" class="btn primary wide">Salvar e continuar</button></form>');
  if (!u.consent) {
    const photos = (u.fam || u.role === 'pais') ? '<label class="check"><input type="checkbox" id="ob-f"' + (state.prefs.fotos ? ' checked' : '') + '><span>Autorizo o uso de fotos e vídeos das crianças da minha família em materiais da igreja. (Opcional)</span></label>' : '';
    return shell('Seus dados, com cuidado', 'Antes de começar, leia e confirme.',
      '<form class="form" id="obc"><div class="card"><p class="meta">O Verbo Crianças guarda nomes, telefones, alergias e a presença das crianças apenas para cuidar delas durante os cultos, conforme a LGPD. Só a equipe autorizada vê esses dados. Você pode pedir correção ou exclusão à coordenação infantil a qualquer momento.</p></div>' +
      '<label class="check"><input type="checkbox" id="ob-c"><span>Li e concordo com o uso dos dados para o cuidado das crianças.</span></label>' + photos + err + '<button type="submit" class="btn primary wide">Aceitar e continuar</button></form>');
  }
  if (app !== 'gestao' && !obSeen(u)) {
    const st = Cloud.pushState(), ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const push = st === 'granted' ? '<span class="chip ok">Notificações ativadas</span>' : st === 'denied' ? '<p class="meta">As notificações estão bloqueadas neste aparelho. Libere nas configurações do navegador.</p>' : st === 'unsupported' ? '<p class="meta">Este navegador não mostra notificações. No iPhone, instale o app na tela inicial primeiro.</p>' : '<button type="button" class="btn primary" data-pushon>Ativar notificações</button>';
    const inst = isStandalone() ? '<span class="chip ok">App instalado</span>' : deferredInstall ? '<button type="button" class="btn primary" data-install>Instalar o aplicativo</button>' : ios ? '<p class="meta">No iPhone: toque em Compartilhar (quadrado com seta) e depois em <strong>Adicionar à Tela de Início</strong>.</p>' : '<p class="meta">No navegador, abra o menu (três pontinhos) e toque em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</p>';
    return shell('Quase lá, ' + esc(first(u.name)) + '!', 'Dois passos rápidos para não perder nenhum aviso.',
      '<div class="card"><strong>1. Receber avisos</strong><p class="meta">A equipe chama você por notificação quando precisar, mesmo com o app fechado.</p>' + push + '</div>' +
      '<div class="card"><strong>2. Instalar o aplicativo</strong><p class="meta">Fica na tela inicial do celular, como um app de verdade.</p>' + inst + '</div>' +
      '<button type="button" class="btn wide" data-obdone>Continuar</button>');
  }
  return '';
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; try { render(); } catch (x) { /* ainda carregando */ } });
window.addEventListener('appinstalled', () => { deferredInstall = null; try { render(); } catch (x) { /* ainda carregando */ } });

let goingTo = false;
const goTo = url => { if (goingTo) return; goingTo = true; try { location.replace(url); } catch (x) { location.href = url; } };
function renderFamilia() {
  const pu = sessUser('pais'), tu = pu ? null : sessUser('tias');
  // uma só tela de login: quem é da gestão (sem sala própria) segue direto para o painel
  if (cloudOn() && !pu && !tu && sessUser('gestao')) { goTo('gestao.html'); return skelHtml(); }
  const ob = onboard(pu || tu, 'familia'); if (ob) return ob;
  if (pu) return withSwitch(renderParent(pu), null);
  if (tu) return withSwitch(tu.fam && state.mode === 'familia' ? renderParent(tu) : renderTia(tu), tu);
  return appLogin('familia');
}

/* ================= GESTÃO ================= */
function staleN() { return KIDS.filter(k => k.status !== 'out' && k.day && k.day !== todayKey()).length; }
function staleHtml() {
  const n = staleN(); if (!n) return '';
  return '<section class="panel notice" role="alert"><div><strong>Culto anterior ainda aberto</strong><p class="meta">' + n + (n > 1 ? ' crianças continuam marcadas' : ' criança continua marcada') + ' como presente(s) de outro dia. Encerre o culto para zerar as salas antes de abrir o check-in de hoje.</p></div></section>';
}
// zera as salas, guarda o total do culto e fecha o check-in
function endService() {
  const act = KIDS.filter(k => k.status !== 'out');
  if (!act.length) return false;
  const ds = act.filter(k => k.time).map(k => Math.max(0, mins(k.out || now()) - mins(k.time)));
  const dk = (act.find(k => k.day) || {}).day, label = dk ? dk.slice(8) + '/' + dk.slice(5, 7) : todayShort();
  const row = { d: label, c: act.length, v: act.filter(k => k.visitor).length, avg: ds.length ? hm(Math.round(ds.reduce((x, y) => x + y, 0) / ds.length)) : '—', ts: Date.now() };
  const prev = state.hist.find(h => h.d === label);
  if (prev) { prev.c += row.c; prev.v += row.v; prev.avg = row.avg; prev.ts = row.ts; } else state.hist.push(row);
  act.forEach(k => {
    if (k.time && !visitsOf(k).some(v => v.d === label)) k.visits = visitsOf(k).concat({ d: label, i: k.time, o: k.out || now() }).slice(-60);
    k.status = 'out'; k.time = ''; k.out = ''; k.by = ''; k.day = ''; if (k.pick) k.pick = ''; if (k.moved) k.moved = '';
  });
  state.open = false;
  log(actor(), 'Culto encerrado: ' + row.c + ' crianças, ' + row.v + ' visitantes.');
  return true;
}
function freqRows() {
  const entered = KIDS.filter(k => k.status !== 'out').length, vis = KIDS.filter(k => k.visitor && k.status !== 'out').length;
  const past = (cloudOn() ? [] : PAST.slice().reverse()).concat(state.hist.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)));
  return past.slice(-7).concat([{ d: 'Hoje', c: entered, v: vis, today: true }]);
}
function freqChart() {
  const rows = freqRows(), max = Math.max(10, ...rows.map(r => +r.c || 0));
  return '<div class="chart" role="img" aria-label="Crianças presentes nos últimos cultos">' + rows.map(r => {
    const c = +r.c || 0, v = +r.v || 0;
    return '<div class="col' + (r.today ? ' today' : '') + '"><span class="val">' + c + '</span><div class="bars"><i class="b" style="height:' + Math.max(c ? 4 : 1, Math.round(c / max * 100)) + '%">' + (c && v ? '<u style="height:' + Math.round(Math.min(1, v / c) * 100) + '%"></u>' : '') + '</i></div><small>' + esc(r.d) + '</small></div>';
  }).join('') + '</div><div class="legend"><span><i style="background:var(--navy)"></i>Crianças</span><span><i style="background:var(--yellow)"></i>Visitantes</span><span><i style="background:var(--sky)"></i>Culto de hoje</span></div>';
}

function pendNotice() {
  const me = sessUser('gestao'), n = USERS.filter(u => u.pending && !u.active).length;
  if (!me || me.role !== 'admin' || !n) return '';
  return '<section class="panel notice" role="alert"><div><strong>' + n + (n > 1 ? ' pessoas aguardam' : ' pessoa aguarda') + ' autorização</strong><p class="meta">Tias e tios que se cadastraram pelo app. Abra Acessos para autorizar.</p></div><button type="button" class="btn sm primary" data-gs="acessos">Ver cadastros</button></section>';
}
function gPainel() {
  const inside = KIDS.filter(k => k.status === 'in').length, entered = KIDS.filter(k => k.status !== 'out').length;
  const left = KIDS.filter(k => k.status === 'left').length, vis = KIDS.filter(k => k.visitor && k.status !== 'out').length;
  const alg = KIDS.filter(k => k.status === 'in' && k.note).length;
  const rooms = ROOMS.map(r => {
    const c = inRoom(r.id), tt = TIAS.find(x => x.room === r.id), pct = r.cap ? Math.min(100, Math.round(c / r.cap * 100)) : 0;
    return '<article class="rc"><div class="row2"><h3>' + esc(r.name) + '</h3><span class="chip' + (c >= r.cap ? ' sun' : '') + '">' + c + '/' + r.cap + (c >= r.cap ? ' · lotada' : '') + '</span></div>' +
      '<span class="meta">' + esc(r.ages) + ' · ' + (tt ? esc(tt.name) : 'Sem tia definida') + '</span><div class="occ" aria-hidden="true"><i class="' + (c >= r.cap ? 'full' : '') + '" style="width:' + pct + '%"></i></div>' +
      (canManage() ? '<label>Capacidade da sala<input type="number" min="1" max="40" value="' + r.cap + '" data-cap="' + esc(r.id) + '"></label>' : '<span class="meta">Capacidade: ' + r.cap + ' crianças</span>') + '</article>';
  }).join('');
  const bt = KIDS.filter(birthToday), bm = KIDS.filter(k => { const b = bdInfo(k); return b && b.days <= 30; }).length, ab = absentKids().length;
  const care = '<section class="care2"><button type="button" class="tile" data-gs="aniversarios"><span class="ic">' + IC.cake + '</span><span><b>' + bm + '</b><small>aniversários em 30 dias</small></span></button><button type="button" class="tile" data-gs="aniversarios" data-bfset="ausentes"><span class="ic">' + IC.kid + '</span><span><b>' + ab + '</b><small>sem vir há 3 semanas</small></span></button></section>' +
    (bt.length ? '<section class="bdbanner"><strong>🎂 Aniversariantes de hoje</strong><span>' + bt.map(k => esc(firstName(k)) + ' (' + bdInfo(k).turning + ')').join(', ') + '</span></section>' : '');
  return '<div><h1>Painel</h1><p class="sub">' + esc(state.svc) + ' · ' + esc(todayLong()) + '</p></div>' + pendNotice() + staleHtml() + care +
    '<section class="stats" aria-label="Indicadores"><div class="stat main"><b>' + inside + '</b><span>em sala agora</span></div><div class="stat"><b>' + entered + '</b><span>entraram hoje</span></div><div class="stat"><b>' + left + '</b><span>já saíram</span></div><div class="stat"><b>' + vis + '</b><span>visitantes</span></div><div class="stat' + (alg ? ' warn' : '') + '"><b>' + alg + '</b><span>com alergia em sala</span></div></section>' +
    '<div class="two"><section class="panel"><h2>Check-in do culto</h2><div class="form inline svcf"><label>Nome do culto<input type="text" maxlength="60" data-svcname value="' + esc(state.svc) + '"></label><label>Check-in começa às<input type="text" maxlength="10" placeholder="08:30" data-opens value="' + esc(state.opens) + '"></label></div><p class="meta">' + (state.open ? 'Aberto: as famílias já podem fazer check-in lendo o QR Code abaixo.' : 'Fechado: as famílias ainda não conseguem entrar.') + '</p>' + (state.open ? '<button type="button" class="btn sm" data-ciqr>' + IC.qr + 'Ver QR Code de check-in</button>' : '') + '<div class="actions"><button type="button" class="btn ' + (state.open ? '' : 'hl') + '" data-toggle>' + (state.open ? 'Check-in aberto · fechar' : 'Check-in fechado · abrir') + '</button><button type="button" class="btn" data-endservice>Encerrar culto</button></div><p class="meta">Ao encerrar, as salas zeram, o check-in fecha e o total do dia vai para os relatórios.</p></section>' +
    '<section class="panel"><div class="vqrow">' + qr(visitorUrl()) + '<div><h2>QR Code para visitantes</h2><p class="meta">Imprima e fixe na entrada. A equipe também tem este QR Code no app, na aba Visitantes.</p><a class="btn sm" href="' + esc(visitorUrl()) + '" target="_blank" rel="noopener">Abrir página do visitante</a></div></div></section></div>' +
    '<h2>Salas</h2><div class="rcards rooms">' + rooms + '</div>' +
    '<section class="panel"><h2>Frequência dos últimos cultos</h2>' + freqChart() + '</section>';
}

const RELS = ['mãe', 'pai', 'avó', 'avô', 'tio', 'tia', 'madrinha', 'padrinho', 'outro responsável'];
function kidEditForm(k) {
  return '<form class="form inline" id="ke" data-kid="' + esc(k.id) + '" autocomplete="off"><label>Nome<input type="text" id="ke-n" maxlength="80" value="' + esc(k.name) + '"></label><label>Data de nascimento<input type="date" id="ke-d" value="' + esc(k.birth || '') + '" max="' + todayKey() + '"></label><label>Sala<select id="ke-r">' + ROOMS.map(r => '<option value="' + esc(r.id) + '"' + (r.id === k.room ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select></label><label>Alergias ou restrições<input type="text" id="ke-o" maxlength="300" value="' + esc(k.note) + '"></label><label>Observações<input type="text" id="ke-b" maxlength="300" value="' + esc(k.obs) + '"></label><label>Necessidades específicas<input type="text" id="ke-s" maxlength="300" value="' + esc(k.needs) + '"></label><button type="submit" class="btn primary">Salvar criança</button></form>';
}
function famTable() {
  const q = state.gq.trim().toLowerCase(), ff = state.ff;
  const list = FAMS.filter(f => {
    const ks = KIDS.filter(k => k.fam === f.id);
    if (ff === 'visitantes' && !f.visitor) return false;
    if (ff === 'cadastradas' && f.visitor) return false;
    if (ff === 'alergia' && !ks.some(k => k.note)) return false;
    return !q || (f.name + ' ' + guards(f).join(' ') + ' ' + (f.phone || '') + ' ' + ks.map(k => k.name).join(' ')).toLowerCase().includes(q);
  });
  if (!list.length) return '<div class="empty">' + (FAMS.length ? 'Nenhuma família encontrada.' : 'Nenhuma família cadastrada ainda. Toque em Nova família para começar.') + '</div>';
  return '<div class="frows">' + list.map(f => {
    const ks = KIDS.filter(k => k.fam === f.id), fid = esc(f.id), alg = ks.some(k => k.note);
    return '<button type="button" class="frow" data-fedit="' + fid + '"><span class="fmain"><strong>Família ' + esc(f.name) + '</strong>' +
      '<span class="meta">' + (ks.length ? ks.map(k => esc(k.name)).join(', ') : 'Sem crianças cadastradas') + '</span></span>' +
      '<span class="fchips">' + (f.visitor ? '<span class="chip sun">Visitante</span>' : '') + (alg ? '<span class="chip hot">Alergia</span>' : '') + '<span class="chip">' + ks.length + (ks.length === 1 ? ' criança' : ' crianças') + '</span></span><span class="chev" aria-hidden="true">›</span></button>';
  }).join('') + '</div>';
}

/* tela de uma família: tudo se corrige aqui dentro */
function famDetail(f) {
  const ks = KIDS.filter(k => k.fam === f.id), gl = guards(f), fid = esc(f.id);
  const acc = USERS.find(u => u.fam === f.id && u.role === 'pais');
  const ph = acc && acc.prefs ? (acc.prefs.fotos ? '<span class="chip ok">Fotos autorizadas</span>' : '<span class="chip left">Fotos não autorizadas</span>') : '<span class="meta">Fotos: sem resposta</span>';
  return noticeHtml() + '<div class="head"><div><button type="button" class="btn sm" data-fedit="' + fid + '">‹ Voltar às famílias</button><h1 style="margin-top:12px">Família ' + esc(f.name) + '</h1><p class="sub">' + esc(f.phone || 'Sem telefone') + (f.visitor ? ' · visitante' : '') + ' · ' + ks.length + (ks.length === 1 ? ' criança' : ' crianças') + '</p></div></div>' +
    '<section class="panel"><h2>Dados da família</h2><form class="form inline" id="fe" data-fid="' + fid + '" autocomplete="off"><label>Sobrenome / nome<input type="text" id="fe-n" maxlength="80" value="' + esc(f.name) + '"></label><label>Telefone de contato<input type="tel" id="fe-p" maxlength="30" value="' + esc(f.phone) + '"></label><button type="submit" class="btn primary">Salvar dados</button></form>' +
    '<p class="hint">O login do responsável não muda aqui. Para trocá-lo, use Acessos.</p><div>' + ph + '</div></section>' +
    '<section class="panel"><h2>Crianças</h2>' + (ks.map(k => '<div class="grow"><span class="kmini">' + avatar(k, 'sm') + '<span><strong>' + esc(k.name) + '</strong> <span class="meta">· ' + esc(ageOf(k)) + ' · ' + esc(room(k.room).name) + '</span>' + (k.note ? ' <span class="chip hot">' + esc(k.note) + '</span>' : '') + '</span></span><span class="gacts"><button type="button" class="btn sm" data-kedit="' + esc(k.id) + '">' + (state.kedit === k.id ? 'Fechar' : 'Editar') + '</button><button type="button" class="btn sm danger" data-kdel="' + esc(k.id) + '">Excluir</button></span></div>' + (state.kedit === k.id ? kidEditForm(k) : '')).join('') || '<p class="hint">Nenhuma criança ainda.</p>') +
    '<h3>Incluir criança</h3><form class="form inline" id="ka" data-fid="' + fid + '" autocomplete="off"><label>Nome<input type="text" id="ka-n" maxlength="80"></label><label>Data de nascimento<input type="date" id="ka-d" max="' + todayKey() + '"></label><label>Alergias ou cuidados<input type="text" id="ka-o" maxlength="300" placeholder="Opcional"></label><button type="submit" class="btn primary">Incluir criança</button></form></section>' +
    '<section class="panel"><h2>Autorizados a retirar</h2>' + gl.map((g, i) => '<div class="grow"><span>' + esc(g) + '</span>' + (gl.length > 1 ? '<span class="gacts"><button type="button" class="btn sm danger" data-grm="' + fid + ':' + i + '">Remover</button></span>' : '') + '</div>').join('') +
    '<h3>Incluir pessoa</h3><form class="form inline" id="ga" data-fid="' + fid + '" autocomplete="off"><label>Nome completo<input type="text" id="ga-n" maxlength="80"></label><label>Quem é<select id="ga-r">' + RELS.map(r => '<option>' + r + '</option>').join('') + '</select></label><button type="submit" class="btn primary">Incluir pessoa</button></form></section>' +
    '<section class="panel"><button type="button" class="btn danger" data-fdel="' + fid + '">Excluir esta família</button></section>';
}

function gFamilias() {
  if (state.fedit) { const fo = FAMS.find(x => x.id === state.fedit); if (fo) return famDetail(fo); state.fedit = null; }
  const form = state.gform ? '<form class="form inline" id="nf" autocomplete="off"><label>Sobrenome da família<input type="text" id="nf-s"></label><label>Responsável<input type="text" id="nf-g" placeholder="Nome completo"></label><label>Telefone<input type="tel" id="nf-p" placeholder="(00) 90000-0000"></label><label>Login da família (opcional)<input type="text" id="nf-l" autocapitalize="none" placeholder="Em branco = o telefone"></label><label>Senha (opcional)<input type="text" id="nf-w" autocomplete="off" placeholder="Em branco = gerar automática"></label><label class="check"><input type="checkbox" id="nf-g2"><span>Entra com a conta Google (sem senha). Coloque o e-mail Google no campo Login.</span></label><label>Nome da criança<input type="text" id="nf-n"></label><label>Data de nascimento da criança<input type="date" id="nf-d" max="' + todayKey() + '"></label><label>Alergias ou cuidados<input type="text" id="nf-o" placeholder="Opcional"></label><button type="submit" class="btn primary">Salvar cadastro</button></form>' : '';
  const pills = [['todas', 'Todas'], ['cadastradas', 'Cadastradas'], ['visitantes', 'Visitantes'], ['alergia', 'Com alergia']].map(x => '<button type="button" data-ff="' + x[0] + '" aria-pressed="' + (state.ff === x[0]) + '">' + x[1] + '</button>').join('');
  return noticeHtml() + '<div class="head"><div><h1>Famílias</h1><p class="sub">' + FAMS.length + ' famílias cadastradas</p></div><button type="button" class="btn primary" data-gform>' + (state.gform ? 'Fechar formulário' : 'Nova família') + '</button></div>' + form +
    '<div class="tools"><input type="text" id="g-q" value="' + esc(state.gq) + '" placeholder="Buscar por família, responsável, telefone ou criança" aria-label="Buscar famílias"><div class="pills" role="group" aria-label="Filtrar famílias">' + pills + '</div></div>' +
    '<div id="flist">' + famTable() + '</div>';
}

function gEquipe() {
  const rows = TIAS.map(x => { const acc = USERS.find(u => u.tia === x.id), on = !acc || acc.active, n = KIDS.filter(k => k.room === x.room && k.status === 'in').length;
    return '<tr><td><strong>' + esc(x.name) + '</strong></td><td><select data-tiaroom="' + esc(x.id) + '" aria-label="Sala de ' + esc(x.name) + '">' + ROOMS.map(r => '<option value="' + esc(r.id) + '"' + (r.id === x.room ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select></td><td>' + n + ' em sala</td><td><span class="chip ' + (on ? 'ok' : 'left') + '">' + (on ? 'Ativa hoje' : 'Acesso desativado') + '</span></td></tr>'; }).join('');
  const roles = [['App dos pais', 'Responsável', 'Ver os próprios filhos, fazer check-in, receber avisos, responder “estou indo” e ver a agenda.'], ['App das tias', 'Equipe de sala', 'Ver as salas, fazer check-in e check-out, ler cuidados da criança e enviar avisos aos pais.'], ['Gestão · Recepção', 'Recepção', 'Ver o painel, cadastrar famílias e abrir o check-in.'], ['Gestão · Coordenação', 'Coordenação', 'Tudo da recepção, mais equipe, capacidade das salas, agenda e relatórios.'], ['Gestão · Administrador', 'Administrador', 'Tudo da coordenação, mais acessos e registro de ações.']];
  return '<div><h1>Equipe</h1><p class="sub">Defina em que sala cada tia está hoje. O app dela já abre na sala certa.</p></div>' +
    '<div class="tbl"><table><thead><tr><th>Nome</th><th>Sala de hoje</th><th>Crianças</th><th>Estado</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<h2>Funções e acessos</h2><div class="rcards">' + roles.map(r => '<article class="rc"><h3>' + r[0] + '</h3><span class="chip" style="justify-self:start">' + r[1] + '</span><span>' + r[2] + '</span></article>').join('') + '</div>';
}

function sendParabens(k, by) {
  const al = { id: 'a' + uid8(), at: Date.now(), fam: k.fam, kid: k.id, text: 'Parabéns, ' + firstName(k) + '! 🎉 Hoje é um dia muito especial. Todo o Ministério Infantil está comemorando com você. Deus te abençoe!', time: now(), reply: false, seen: false, by: by };
  state.alerts.push(al); if (cloudOn()) Cloud.pushAlert(al);
  log(by, 'Parabéns enviados no app para ' + k.name + '.'); render(); toast('Parabéns enviados para a família de ' + firstName(k) + '.');
}
function bdCard(k, opts) {
  const f = fam(k.fam), b = bdInfo(k), ph = f ? f.phone : '';
  const when = b.days === 0 ? 'Hoje!' : b.days === 1 ? 'Amanhã' : 'em ' + b.days + ' dias';
  return '<article class="bdc' + (b.days === 0 ? ' today' : '') + '"><div class="kh">' + avatar(k, 'lg') + '<div class="kb"><strong>' + esc(k.name) + '</strong><span class="meta">' + turnLabel(b.turning) + ' · ' + esc(b.label) + ' (' + esc(b.week) + ')</span><span class="chips"><span class="chip ' + (b.days === 0 ? 'sun' : '') + '">' + (b.days === 0 ? '🎂 ' : '') + when + '</span><span class="chip left">' + esc(room(k.room).name) + '</span></span></div></div>' +
    '<div class="actions">' + (ph ? '<a class="btn sm hl" href="' + esc(waLink(ph, birthMsg(k, f))) + '" target="_blank" rel="noopener">WhatsApp</a><a class="btn sm" href="tel:+' + esc(waNum(ph)) + '">Ligar</a>' : '') + (b.days === 0 ? '<button type="button" class="btn sm primary" data-parabens="' + esc(k.id) + '">Enviar parabéns no app</button>' : '') + '</div></article>';
}
function gAniversarios() {
  const withB = KIDS.filter(k => bdInfo(k)).map(k => ({ k, b: bdInfo(k) })).sort((x, y) => x.b.days - y.b.days);
  const noB = KIDS.filter(k => !bdInfo(k) && !k.visitor).length;
  const tabs = { hoje: withB.filter(x => x.b.days === 0), semana: withB.filter(x => x.b.days <= 7), mes: withB.filter(x => x.b.days <= 30) };
  const abs = absentKids(), f = state.bf;
  const pills = [['hoje', 'Hoje (' + tabs.hoje.length + ')'], ['semana', '7 dias (' + tabs.semana.length + ')'], ['mes', '30 dias (' + tabs.mes.length + ')'], ['ausentes', 'Sem vir (' + abs.length + ')']].map(x => '<button type="button" data-bf="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>').join('');
  let body;
  if (f === 'ausentes') {
    body = abs.length ? '<p class="hint">Crianças que já vieram, mas não aparecem há 3 semanas ou mais. Um contato carinhoso faz diferença.</p><div class="frows">' + abs.map(x => {
      const fa = fam(x.k.fam), ph = fa ? fa.phone : '';
      return '<article class="bdc"><div class="kh">' + avatar(x.k, 'lg') + '<div class="kb"><strong>' + esc(x.k.name) + '</strong><span class="meta">Família ' + esc(fa ? fa.name : '') + ' · último culto ' + esc(x.lv.label) + '</span><span class="chips"><span class="chip sun">Sem vir há ' + Math.floor(x.lv.days / 7) + ' semanas</span></span></div></div><div class="actions">' + (ph ? '<a class="btn sm hl" href="' + esc(waLink(ph, missMsg(x.k, fa))) + '" target="_blank" rel="noopener">WhatsApp</a><a class="btn sm" href="tel:+' + esc(waNum(ph)) + '">Ligar</a>' : '') + '</div></article>';
    }).join('') + '</div>' : '<div class="empty">Ninguém está sumido. Que bom! Quando uma criança ficar 3 semanas ou mais sem vir, ela aparece aqui.</div>';
  } else {
    const list = tabs[f] || tabs.hoje;
    body = list.length ? '<div class="frows">' + list.map(x => bdCard(x.k)).join('') + '</div>' : '<div class="empty">' + (f === 'hoje' ? 'Nenhum aniversariante hoje.' : 'Nenhum aniversariante neste período.') + '</div>';
  }
  return noticeHtml() + '<div><h1>Aniversários</h1><p class="sub">Parabenize e cuide das famílias de perto.</p></div>' + (noB ? '<p class="note">' + noB + (noB === 1 ? ' criança está' : ' crianças estão') + ' sem data de nascimento. Preencha em Famílias, dentro da família.</p>' : '') + '<div class="pills">' + pills + '</div>' + body;
}
function gAgenda() {
  const ed = state.eedit ? EVENTS.find(e => e.id === state.eedit) : null, show = state.eform || !!ed;
  const dv = ed ? ed.day + '/' + String(MONTHS.indexOf(ed.mon) + 1).padStart(2, '0') : '';
  const form = show ? '<form class="form inline" id="ne" data-eid="' + esc(ed ? ed.id : '') + '" autocomplete="off"><label>Data (dia/mês)<input type="text" id="ne-d" placeholder="29/11" inputmode="numeric" maxlength="5" value="' + esc(dv) + '"></label><label>Horário<input type="text" id="ne-t" placeholder="9h" maxlength="12" value="' + esc(ed ? ed.t : '') + '"></label><label>Título<input type="text" id="ne-n" placeholder="Culto infantil" maxlength="80" value="' + esc(ed ? ed.n : '') + '"></label><label>Observação<input type="text" id="ne-o" placeholder="Opcional" maxlength="200" value="' + esc(ed ? ed.note : '') + '"></label><button type="submit" class="btn primary">' + (ed ? 'Salvar alterações' : 'Salvar evento') + '</button></form>' : '';
  const t0 = startOfToday().getTime(), all = EVENTS.slice().sort((a, b) => evTs(a) - evTs(b));
  const list = all.filter(e => evTs(e) >= t0).concat(all.filter(e => evTs(e) < t0).slice(-5).reverse());
  return '<div class="head"><div><h1>Agenda</h1><p class="sub">O que você publicar aparece no app dos pais. Eventos que já passaram saem da agenda deles.</p></div><button type="button" class="btn primary" data-eform>' + (show ? 'Fechar formulário' : 'Novo evento') + '</button></div>' + form +
    (list.length ? '' : '<div class="empty">Nenhum evento cadastrado ainda. Toque em Novo evento para publicar o primeiro.</div>') +
    '<div class="rcards">' + list.map(e => '<article class="rc"><div class="ev"><div class="date"><b>' + esc(e.day) + '</b><small>' + esc(e.mon) + '</small></div><div><strong>' + esc(e.n) + '</strong>' + (evTs(e) < t0 ? ' <span class="chip left">Já passou</span>' : '') + '<span class="meta">' + esc(e.w) + ' · ' + esc(e.t) + '</span><span class="meta">' + esc(e.note) + '</span></div></div><div class="acts"><button type="button" class="btn sm" data-eedit="' + esc(e.id) + '">Editar</button><button type="button" class="btn sm" data-edel="' + esc(e.id) + '">Excluir</button></div></article>').join('') + '</div>';
}

function gRelatorios() {
  const entered = KIDS.filter(k => k.status !== 'out').length, vis = KIDS.filter(k => k.visitor && k.status !== 'out').length;
  const rows = [{ d: todayShort() + ' (hoje)', c: entered, v: vis, avg: 'em andamento' }].concat(state.hist.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 12), cloudOn() ? [] : PAST);
  const max = Math.max(50, ...rows.map(r => r.c));
  return '<div><h1>Relatórios</h1><p class="sub">Presença por culto. ' + (cloudOn() ? 'O total de cada culto é guardado quando você usa Encerrar culto, no painel.' : 'Os cultos anteriores são dados de exemplo.') + '</p></div>' +
    '<section class="panel"><h2>Frequência</h2>' + freqChart() + '</section>' +
    '<div class="tbl"><table><thead><tr><th>Culto</th><th>Check-ins</th><th></th><th>Visitantes</th><th>Permanência média</th></tr></thead><tbody>' +
    rows.map(r => '<tr><td>' + esc(r.d) + '</td><td>' + (+r.c || 0) + '</td><td><div class="bar2" aria-hidden="true"><i style="width:' + Math.round(r.c / max * 100) + '%"></i></div></td><td>' + (+r.v || 0) + '</td><td>' + esc(r.avg) + '</td></tr>').join('') + '</tbody></table></div>';
}

function gRegistro() {
  const rows = state.audit.slice().reverse();
  return '<div><h1>Registro de ações</h1><p class="sub">Quem fez o quê, para dar transparência e segurança ao cuidado das crianças.</p></div>' +
    '<section class="panel wipe"><h2>Limpar dados de teste</h2><p class="hint">Use enquanto está testando, para não misturar com o registro oficial. Famílias, crianças, acessos e agenda <strong>não</strong> são apagados.</p><div class="actions"><button type="button" class="btn danger" data-wipe="dados">Apagar check-ins, avisos e relatórios</button><button type="button" class="btn danger" data-wipe="audit">Apagar o registro de ações</button></div></section>' +
    '<section class="panel">' + (rows.length ? '<ul class="log">' + rows.map(a => '<li><span class="time">' + esc(a.t) + '</span><b>' + esc(a.who) + '</b><span>' + esc(a.text) + '</span></li>').join('') + '</ul>' : '<p class="hint">Ainda não há ações registradas.</p>') + '</section>';
}

function noticeHtml() {
  const n = state.notice; if (!n) return '';
  return '<section class="panel notice" role="status"><div><strong>' + esc(n.title) + '</strong><p class="meta">' + esc(n.text) + '</p></div><button type="button" class="btn sm" data-ndismiss>Entendi</button></section>';
}

const famOpts = sel => FAMS.filter(f => !f.visitor).map(f => '<option value="' + esc(f.id) + '"' + (f.id === sel ? ' selected' : '') + '>Família ' + esc(f.name) + '</option>').join('');

function pendHtml() {
  const list = USERS.filter(u => u.pending && !u.active);
  if (!list.length) return '';
  return '<section class="panel pend"><h2>Aguardando autorização (' + list.length + ')</h2><p class="meta">Estas pessoas se cadastraram pelo app. Escolha a sala e autorize, ou recuse.</p>' + list.map(u =>
    '<div class="prow2"><div><strong>' + esc(u.name) + '</strong><div class="meta">' + esc(u.login) + '</div></div>' +
    '<label>Sala<select data-psala="' + esc(u.id) + '">' + ROOMS.map(r => '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>').join('') + '</select></label>' +
    '<label>Também é responsável por uma família<select data-pfam="' + esc(u.id) + '"><option value="">Nenhuma</option>' + famOpts('') + '</select></label>' +
    '<div class="acts"><button type="button" class="btn primary sm" data-pauth="' + esc(u.id) + '">Autorizar</button><button type="button" class="btn sm" data-pdeny="' + esc(u.id) + '">Recusar</button></div></div>').join('') + '</section>';
}

function acessosTable() {
  const me = sessUser('gestao'), f = state.af, q = state.aq.trim().toLowerCase();
  const list = USERS.filter(u => !u.replaced).filter(u => f === 'todos' || (f === 'pais' && u.role === 'pais') || (f === 'tias' && u.role === 'tia') || (f === 'gestao' && STAFF_ROLES.includes(u.role))).filter(u => !q || (u.name + ' ' + (u.login || '') + ' ' + (u.phone || '')).toLowerCase().includes(q));
  if (!list.length) return '<div class="empty">Nenhum acesso encontrado.</div>';
  const rows = list.map(u => '<tr><td><strong>' + esc(u.name) + '</strong></td><td>' + ROLES[u.role] + (u.role === 'tia' ? '<select class="mini" data-ulink="' + esc(u.id) + '" aria-label="Família de ' + esc(u.name) + '"><option value="">Sem família</option>' + famOpts(u.fam) + '</select>' : '') + '</td><td>' + esc(u.login || u.phone) + '</td><td><span class="chip ' + (u.active ? 'ok' : u.pending ? 'sun' : 'left') + '">' + (u.active ? 'Ativo' : u.pending ? 'Pendente' : 'Desativado') + '</span>' + (u.must ? '<div class="meta">Vai trocar a senha</div>' : '') + '</td><td><div class="acts">' +
    (u.id === me.id ? '<span class="meta">Você</span><button type="button" class="btn sm" data-mypw>Alterar minha senha</button>' + (me.role === 'admin' ? '<button type="button" class="btn sm" data-myroom>' + (u.tia ? 'Minha sala de hoje' : 'Também atuo em sala') + '</button>' : '') + '' : u.pending ? '<button type="button" class="btn primary sm" data-pauth="' + esc(u.id) + '">Autorizar</button><button type="button" class="btn sm" data-pdeny="' + esc(u.id) + '">Recusar</button>' : '<button type="button" class="btn sm" data-uedit="' + esc(u.id) + '">Editar login e senha</button><button type="button" class="btn sm" data-utoggle="' + esc(u.id) + '">' + (u.active ? 'Desativar' : 'Reativar') + '</button>') +
    '</div></td></tr>').join('');
  return '<div class="tbl"><table><thead><tr><th>Nome</th><th>Perfil</th><th>Login</th><th>Estado</th><th>Ações</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

function gAcessos() {
  const f = state.af;
  const pills = [['todos', 'Todos'], ['pais', 'Pais'], ['tias', 'Tias'], ['gestao', 'Gestão']].map(x => '<button type="button" data-af="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>').join('');
  const form = state.aform ? '<form class="form inline" id="na" autocomplete="off"><label>Nome<input type="text" id="na-n" placeholder="Nome completo"></label><label>Login (e-mail ou usuário)<input type="text" id="na-e" autocapitalize="none" placeholder="nome@exemplo.com"></label><label>Senha (opcional)<input type="text" id="na-w" autocomplete="off" placeholder="Em branco = gerar automática"></label><label class="check"><input type="checkbox" id="na-g2"><span>Entra com a conta Google (sem senha). O login acima é o e-mail Google.</span></label><label>Perfil<select id="na-r">' + [['tia', 'Equipe de sala (tia)'], ['recepcao', 'Recepção'], ['coord', 'Coordenação'], ['admin', 'Administrador']].map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('') + '</select></label><label>Sala (só para tias)<select id="na-s">' + ROOMS.map(r => '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>').join('') + '</select></label><label>Também é responsável por uma família (só para tias)<select id="na-f"><option value="">Nenhuma</option>' + famOpts('') + '</select></label><button type="submit" class="btn primary">Criar acesso</button></form>' : '';
  const inv = state.invites.length ? '<section class="panel pend"><h2>Convites para entrar com Google (' + state.invites.length + ')</h2><p class="meta">A pessoa ainda não entrou. Assim que tocar em Entrar com Google com este e-mail, o acesso é liberado.</p>' + state.invites.map(i => '<div class="prow2"><div><strong>' + esc(i.name) + '</strong><div class="meta">' + esc(i.email) + ' · ' + esc(ROLES[i.role] || '') + '</div></div><div class="acts"><button type="button" class="btn sm" data-invdel="' + esc(i.email) + '">Cancelar convite</button></div></div>').join('') + '</section>' : '';
  return noticeHtml() + pendHtml() + inv + '<div class="head"><div><h1>Acessos</h1><p class="sub">Quem pode entrar em cada app. Desativar uma conta tira a pessoa do app na hora.</p></div><button type="button" class="btn primary" data-aform>' + (state.aform ? 'Fechar formulário' : 'Novo acesso') + '</button></div>' + form +
    '<div class="tools"><input type="text" id="a-q" value="' + esc(state.aq) + '" placeholder="Buscar por nome, e-mail ou telefone" aria-label="Buscar acessos"><div class="pills" role="group" aria-label="Filtrar acessos">' + pills + '</div></div>' +
    '<div id="alist">' + acessosTable() + '</div>';
}

function renderGestao() {
  const u = sessUser('gestao');
  if (!u && cloudOn() && !Cloud.needsSetup) { if (Cloud.booting) return skelHtml(); goTo('index.html'); return skelHtml(); }
  if (!u) return appLogin('gestao');
  const ob = onboard(u, 'gestao'); if (ob) return ob;
  const allowed = PERMS[u.role];
  if (!allowed.includes(state.g)) state.g = 'painel';
  const ICS = { painel: IC.grid, familias: IC.users, equipe: IC.kid, agenda: IC.cal, aniversarios: IC.cake, relatorios: IC.chart, acessos: IC.key, registro: IC.list };
  const nav = '<nav aria-label="Seções da gestão">' + SECTIONS.filter(x => allowed.includes(x[0])).map(x => '<button type="button" data-gs="' + x[0] + '"' + (state.g === x[0] ? ' aria-current="page"' : '') + '>' + ICS[x[0]] + '<span>' + x[1] + '</span></button>').join('') + '</nav>';
  const body = ({ painel: gPainel, familias: gFamilias, equipe: gEquipe, agenda: gAgenda, aniversarios: gAniversarios, relatorios: gRelatorios, acessos: gAcessos, registro: gRegistro })[state.g]();
  const cur = SECTIONS.find(x => x[0] === state.g), ini = esc((u.name || '?').trim().charAt(0).toUpperCase());
  const drawer = '<div class="drawer" aria-label="Menu"><div class="duser"><span class="dav">' + ini + '</span><div><strong>' + esc(u.name) + '</strong><small>' + ROLES[u.role] + '</small></div></div>' + nav.replace('aria-label="Seções da gestão"', 'aria-label="Seções"') +
    '<div class="dfoot">' + (u.tia ? '<button type="button" data-goto="index.html">' + IC.door + 'Minha sala (app da equipe)</button>' : '') + '<button type="button" data-themetoggle><span class="moon">' + IC.moon + '</span><span class="sun">' + IC.sun + '</span>Modo claro / escuro</button><button type="button" data-logout>' + IC.out + 'Sair</button></div></div>';
  const mbar = '<header class="mbar"><button type="button" class="mburger" data-menu aria-label="Abrir menu">' + IC.menu + '</button><span class="mtitle">' + esc(cur ? cur[1] : '') + '</span>' + themeBtn() + '</header>';
  return '<div class="shell' + (state.menu ? ' open' : '') + '"><aside class="side"><div class="sbrand">' + logoS() + '</div>' + nav + '<div class="suser"><div><strong>' + esc(u.name) + '</strong><small>' + ROLES[u.role] + '</small></div>' + themeBtn() + (u.tia ? '<button type="button" class="btn sm" data-goto="index.html">Minha sala</button>' : '') + '<button type="button" class="btn sm" data-logout>Sair</button></div></aside>' + drawer +
    '<div class="page">' + mbar + '<main class="smain">' + body + '</main><button type="button" class="scrim" data-menuclose aria-label="Fechar menu"></button></div></div>';
}

/* ================= VISITANTE ================= */
function renderVisitor() {
  if (state.visit) {
    const k = kid(state.visit), f = fam(k.fam), g = first(guards(f)[0]);
    const als = kidAlerts(k.id).slice().reverse();
    return '<div class="phone"><div class="vok">' + IC.check + '<h1>Tudo certo, ' + esc(g) + '!</h1><p class="sub">O check-in de ' + esc(k.name.split(' ')[0]) + ' foi confirmado. Sejam bem-vindos!</p></div>' +
      '<section class="ticket"><div class="th">' + avatar(k, 'lg') + '<div><strong>' + esc(k.name) + '</strong><small>' + esc(ageOf(k)) + ' · Sala ' + esc(room(k.room).name) + '</small></div></div>' +
      '<div class="tb"><p class="sec">QR Code de retirada</p>' + qr(k.code) + '<div class="code">' + esc(k.code) + '</div><p class="meta">Mostre este código à equipe na saída. Só quem fez o cadastro pode retirar a criança. Dica: tire um print desta tela.</p></div></section>' +
      '<p class="meta">Deixe esta página aberta durante o culto. Se a equipe precisar de você, o aviso aparece aqui e, se você permitir notificações no navegador, também chega como notificação. Você não precisou baixar nenhum aplicativo.</p>' +
      '<p class="sec">Avisos da equipe</p>' + (als.length ? als.map(a => alertCard(a, true)).join('') : '<p class="hint">Ainda não há avisos.</p>') +
      '<div class="actions"><button type="button" class="btn primary wide" data-newvisit>Cadastrar outra criança</button></div></div>';
  }
  return '<div class="phone"><section class="vwelcome"><h1>Que bom ter vocês aqui!</h1><p>Primeira vez no Verbo Crianças? Faça o check-in em um minuto, sem baixar aplicativo.</p><div class="vsteps"><span>1 · Seus dados</span><span>2 · Seu filho</span><span>3 · QR Code</span></div></section>' +
    '<form class="form" id="vf" autocomplete="off">' +
    '<p class="sec">Seus dados</p>' +
    '<label>Seu nome<input type="text" id="v-g" placeholder="Nome do responsável" maxlength="80" autocomplete="off"></label>' +
    '<label>Telefone com DDD<input type="tel" id="v-p" placeholder="(00) 90000-0000" maxlength="30" inputmode="tel"></label>' +
    '<p class="sec">Seu filho ou filha</p>' +
    '<label>Nome da criança<input type="text" id="v-n" maxlength="80"></label>' +
    '<label>Idade<select id="v-a">' + ageOpts(3) + '</select></label>' +
    '<label>Alergias ou cuidados<textarea id="v-note" rows="2" maxlength="300" placeholder="Opcional. Ex.: alergia a amendoim"></textarea></label>' +
    '<label class="check"><input type="checkbox" id="v-ok"><span>Autorizo o uso destes dados apenas para o cuidado da criança durante o culto, conforme a LGPD.</span></label>' +
    '<button type="submit" class="btn primary wide big">Fazer check-in</button></form></div>';
}

let submitting = false;
function submitVisitor() {
  if (submitting) return;
  const g = $('#v-g').value.trim(), p = $('#v-p').value.trim(), n = $('#v-n').value.trim(), a = +$('#v-a').value, note = $('#v-note').value.trim();
  if (!state.open) { toast('O check-in ainda não abriu. Aguarde a equipe.'); return; }
  if (!g || !p || !n) { toast('Preencha seu nome, o telefone e o nome da criança.'); return; }
  if (digits(p).length < 8) { toast('Informe um telefone válido, com DDD.'); return; }
  if (g.length > 80 || n.length > 80 || p.length > 30 || note.length > 300) { toast('Algum campo está grande demais. Resuma o texto.'); return; }
  if (!$('#v-ok').checked) { toast('Marque a autorização para continuar.'); return; }
  const rid = roomForAge(a);
  if (inRoom(rid) >= room(rid).cap) { toast(room(rid).name + ' está lotada. Fale com a equipe na entrada.'); return; }
  const go = () => {
    const owner = cloudOn() ? Cloud.uid() : undefined, fid = 'v' + uid8();
    FAMS.push({ id: fid, name: g, visitor: true, owner, phone: p, guardians: [g + ' (responsável)'] });
    const k = { id: 'kv' + uid8(), name: n, age: ageLabel(a), room: rid, fam: fid, owner, note, obs: '', status: 'in', time: now(), out: '', by: g, code: 'VIS-' + rnd4(), visitor: true, day: todayKey() };
    KIDS.push(k); state.visit = k.id; log('Visitante', 'Check-in de ' + n + ' (' + room(rid).name + ').'); submitting = false; render();
    toast('Check-in feito. A equipe já viu ' + n.split(' ')[0] + ' na lista.');
  };
  submitting = true;
  const btn = document.querySelector('#vf [type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
  if (cloudOn()) Cloud.ensureAnon().then(go).catch(() => { submitting = false; if (btn) { btn.disabled = false; btn.textContent = 'Fazer check-in'; } toast('Sem conexão. Tente de novo em instantes.'); }); else go();
}

function renderSheet() {
  const s = state.sheet; if (!s) return '';
  if (s.type === 'ciqr') {
    const can = !!sessUser('gestao') || STAFF_ROLES.includes((sessUserAny() || {}).role);
    const body = !state.open ? '<p class="meta">O check-in está fechado. Abra o check-in do culto para gerar o QR Code.</p>' : state.ci ? qr('VCCI:' + state.ci) + '<p class="meta">Fixe na entrada da sala ou mostre na tela. Os pais leem com a câmera do app e o servidor confirma o check-in na hora. O QR Code muda a cada culto.</p>' : '<p class="meta">Ainda não há QR Code para este culto.' + (can ? ' Toque em "Gerar novo código".' : ' Peça à coordenação para gerar.') + '</p>';
    return '<div class="overlay" data-close><div class="sheet qrsheet" role="dialog" aria-modal="true" aria-label="QR Code de check-in" data-sheet><h2>QR Code de check-in</h2>' + body + (can && state.open ? '<button type="button" class="btn sm" data-cinew>Gerar novo código</button>' : '') + '<button type="button" class="btn primary wide" data-cancel>Fechar</button></div></div>';
  }
  if (s.type === 'uedit') {
    const u = USERS.find(x => x.id === s.uid); if (!u) return '';
    const roles = u.role === 'pais' ? '' : '<label class="form">Perfil<select id="ue-r">' + [['tia', 'Equipe de sala (tia)'], ['recepcao', 'Recepção'], ['coord', 'Coordenação'], ['admin', 'Administrador']].map(x => '<option value="' + x[0] + '"' + (u.role === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>';
    return '<div class="overlay" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="Editar acesso" data-sheet><h2>Editar acesso</h2><p class="meta">' + ROLES[u.role] + '. Mude o que precisar e salve.</p>' +
      '<form class="form" id="ue" data-uid="' + esc(u.id) + '" autocomplete="off"><label>Nome<input type="text" id="ue-n" maxlength="80" value="' + esc(u.name) + '"></label>' +
      '<label>Login (telefone, e-mail ou usuário)<input type="text" id="ue-l" autocapitalize="none" value="' + esc(u.login || u.phone || '') + '"></label>' + roles + (STAFF_ROLES.includes(u.role) ? '<label class="form">Também atua em sala?<select id="ue-room"><option value="">Não</option>' + ROOMS.map(r => '<option value="' + esc(r.id) + '"' + (u.tia && (tiaOf(u.tia) || {}).room === r.id ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select></label>' : '') +
      '<label>Nova senha<span class="passrow"><input type="text" id="ue-p" autocomplete="off" autocapitalize="none" placeholder="Em branco = manter a senha atual"><button type="button" class="link" data-ugen>Gerar</button></span></label>' +
      '<label class="check"><input type="checkbox" id="ue-m" checked><span>Pedir que a pessoa troque a senha no primeiro acesso.</span></label>' +
      '<div class="actions"><button type="submit" class="btn primary">Salvar</button><button type="button" class="btn" data-cancel>Cancelar</button></div>' +
      '<button type="button" class="link" data-udel="' + esc(u.id) + '">Excluir este acesso</button></form></div></div>';
  }
  if (s.type === 'wipe') {
    const dados = s.what === 'dados';
    return '<div class="overlay" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="Apagar dados" data-sheet><h2>' + (dados ? 'Apagar dados de check-in' : 'Apagar registro de ações') + '</h2>' +
      '<p class="meta">' + (dados ? 'Zera as presenças de hoje, o histórico de check-in e check-out de cada criança, os avisos enviados, os cultos dos relatórios e os visitantes. Famílias, crianças, acessos e agenda continuam.' : 'Apaga a lista de “quem fez o quê”. Não dá para desfazer.') + '</p>' +
      '<form class="form" id="wp" data-what="' + esc(s.what) + '" autocomplete="off"><label>Para confirmar, digite APAGAR<input type="text" id="wp-t" autocapitalize="characters" autocomplete="off"></label>' +
      '<div class="actions"><button type="submit" class="btn danger">Apagar agora</button><button type="button" class="btn" data-cancel>Cancelar</button></div></form></div></div>';
  }
  if (s.type === 'myroom') {
    const me = sessUser('gestao'), cur = me && me.tia ? (tiaOf(me.tia) || {}).room : '';
    return '<div class="overlay" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="Minha sala" data-sheet><h2>Minha sala</h2><p class="meta">Se você também é tio ou tia, escolha a sala. Assim você usa só um aplicativo: entra na sua sala e, quando precisar, abre o painel de administração por ele.</p>' +
      '<form class="form" id="mr" autocomplete="off"><label>Sala de hoje<select id="mr-r"><option value="">Não atuo em sala</option>' + ROOMS.map(r => '<option value="' + esc(r.id) + '"' + (r.id === cur ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select></label>' +
      '<div class="actions"><button type="submit" class="btn primary">Salvar</button><button type="button" class="btn" data-cancel>Cancelar</button></div></form></div></div>';
  }
  if (s.type === 'mypw') {
    return '<div class="overlay" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="Alterar minha senha" data-sheet><h2>Alterar minha senha</h2>' +
      '<form class="form" id="mp" method="post" action="#">' + '<input type="text" class="sr" name="username" autocomplete="username" value="' + esc((sessUserAny() || {}).login || '') + '" tabindex="-1" aria-hidden="true">' + '<label>Senha atual<input type="password" id="mp-o" autocomplete="current-password"></label><label>Nova senha (mínimo 8 caracteres)<input type="password" id="mp-n" autocomplete="new-password"></label>' +
      (s.err ? '<div class="block" role="alert">' + esc(s.err) + '</div>' : '') + '<div class="actions"><button type="submit" class="btn primary">Salvar senha</button><button type="button" class="btn" data-cancel>Cancelar</button></div></form></div></div>';
  }
  const k = kid(s.kid), f = fam(k.fam);
  if (s.type === 'qr') {
    return '<div class="overlay" data-close><div class="sheet qrsheet" role="dialog" aria-modal="true" aria-label="QR Code de retirada" data-sheet><h2>Retirada de ' + esc(k.name) + '</h2>' + qr(k.code) + '<p class="qrcode">#' + esc(k.code) + '</p><p class="meta">Mostre este código à equipe na saída. Aumente o brilho da tela se precisar.</p><button type="button" class="btn primary wide" data-cancel>Fechar</button></div></div>';
  }
  if (s.type === 'alert') {
    const q = QUICK.map(x => '<button type="button" data-quick="' + x.key + '" aria-pressed="' + (s.key === x.key) + '">' + x.label + '</button>').join('');
    return '<div class="overlay" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="Avisar pais" data-sheet>' +
      '<h2>Avisar pais de ' + esc(k.name) + '</h2><p class="meta">Vai por notificação para ' + (f.visitor ? esc(first(guards(f)[0])) + ' (página do visitante)' : 'a família ' + esc(f.name) + ' (quem tem o app instalado e logado)') + '</p>' +
      '<div class="quick">' + q + '</div><textarea id="msg" rows="3" aria-label="Mensagem" placeholder="Escreva a mensagem">' + esc(s.text) + '</textarea>' +
      '<div class="actions"><button type="button" class="btn primary" data-send>Enviar aviso</button><button type="button" class="btn" data-cancel>Cancelar</button></div></div></div>';
  }
  if (s.type === 'move') {
    const to = ROOMS.filter(r => r.id !== k.room).map(r => '<label><input type="radio" name="to" value="' + esc(r.id) + '">' + esc(r.name) + ' <span class="meta">(' + inRoom(r.id) + '/' + r.cap + ')</span></label>').join('');
    return '<div class="overlay" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="Transferir de sala" data-sheet><h2>Transferir ' + esc(k.name) + '</h2><p class="meta">Hoje ela está em ' + esc(room(k.room).name) + '. Para qual sala vai?</p><div class="opts">' + to + '</div><div class="actions"><button type="button" class="btn primary" data-domove>Transferir</button><button type="button" class="btn" data-cancel>Cancelar</button></div></div></div>';
  }
  const opts = guards(f).map((g, i) => '<label><input type="radio" name="who" value="' + i + '"' + (s.who === String(i) ? ' checked' : '') + '>' + esc(g) + '</label>').join('') +
    '<label><input type="radio" name="who" value="x"' + (s.who === 'x' ? ' checked' : '') + '>Outra pessoa, não cadastrada</label>';
  return '<div class="overlay" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="Check-out" data-sheet>' +
    '<h2>Check-out de ' + esc(k.name) + '</h2><p class="meta">Quem está retirando a criança? Só pessoas autorizadas na ficha da família podem levar. Leia o QR Code de retirada do app ou digite o código.</p>' + (s.scanned ? '<div class="scanok">✓ QR Code lido. Código conferido.</div>' : '<button type="button" class="btn sm" data-scan>' + IC.qr + 'Ler QR Code</button>') +
    '<div class="opts">' + opts + '</div>' + (s.blocked ? '<div class="block">Atenção: pessoa não autorizada. Chame o responsável pelo aviso e não libere a criança.</div>' : '') +
    '<label class="form">Código de retirada<input type="text" id="outcode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ex.: 4821" value="' + esc(s.code || '') + '"></label>' +
    (s.codeErr ? '<div class="block" role="alert">O código não confere com o desta criança. Peça para o responsável abrir o QR Code no app. Se ele estiver sem o código, confira o documento e marque a opção abaixo.</div>' : '') +
    '<label class="check"><input type="checkbox" id="nocode"' + (s.nocode ? ' checked' : '') + '><span>O responsável está sem o código, mas conferi o documento dele.</span></label>' +
    '<div class="actions"><button type="button" class="btn primary" data-confirm>Confirmar saída</button><button type="button" class="btn" data-cancel>Cancelar</button></div></div></div>';
}

// no celular a tabela vira lista de cartões: cada célula ganha o nome da coluna
function labelTables() {
  document.querySelectorAll('.tbl table').forEach(t => {
    const h = Array.from(t.querySelectorAll('thead th')).map(x => x.textContent.trim());
    t.querySelectorAll('tbody tr').forEach(tr => Array.from(tr.children).forEach((td, i) => { if (td.tagName === 'TD' && td.colSpan === 1 && h[i]) td.dataset.l = h[i]; }));
  });
}
const skelHtml = () => '<div class="app skel" role="status" aria-busy="true" aria-label="Carregando"><div class="skbar"><span class="sk sk-logo"></span></div><div class="skbody"><span class="sk sk-line w50"></span><span class="sk sk-card"></span><span class="sk sk-card"></span><span class="sk sk-card short"></span></div></div>';
let loginErrFresh = false;
function render() {
  if (cloudOn() && (Cloud.booting || !Cloud.dataReady())) { $('#app').innerHTML = skelHtml(); return; }
  const lu = $('#l-user'), lp = $('#l-pass'), keep = lu && lp ? { u: lu.value, p: lp.value, f: document.activeElement && document.activeElement.id, t: lp.type } : null;
  $('#app').innerHTML = MODE === 'gestao' ? renderGestao() : MODE === 'visitante' ? renderVisitor() : renderFamilia();
  if (keep) { const nu = $('#l-user'), np = $('#l-pass'); if (nu && np && !loginErrFresh) { if (keep.u) nu.value = keep.u; if (keep.p) np.value = keep.p; if (keep.t === 'text') { np.type = 'text'; const lk = $('.passrow .link'); if (lk) lk.textContent = 'Ocultar'; } if (keep.f === 'l-user' || keep.f === 'l-pass') { const fe = $('#' + keep.f); if (fe) fe.focus({ preventScroll: true }); } } }
  loginErrFresh = false;
  labelTables();
  $('#layer').innerHTML = renderSheet();
  if (cloudOn()) Cloud.sync();
}

function markSeen() {
  const ids = KIDS.filter(k => k.fam === state.fam).map(k => k.id);
  state.alerts.forEach(a => { if (ids.includes(a.kid)) a.seen = true; });
}

document.addEventListener('click', e => {
  const t = e.target.closest('button, [data-close]'); if (!t) return;
  const d = t.dataset, p = state.p, ts = state.t;
  if ('print' in d) { window.print(); return; }
  if ('newvisit' in d) { state.visit = null; return render(); }
  if ('pushon' in d) { Cloud.enablePush().then(r => { toast(r.ok ? 'Notificações ativadas neste aparelho.' : r.err); render(); }); return; }
  if ('regtia' in d) { state.lreg = true; state.lok = ''; state.lerr.reg = null; return render(); }
  if ('regback' in d) { state.lreg = false; return render(); }
  if ('showpass' in d) { const b = $('#l-pass'); b.type = b.type === 'password' ? 'text' : 'password'; const lk = $('.passrow .link'); if (lk) lk.textContent = b.type === 'password' ? 'Mostrar' : 'Ocultar'; return; }
  if ('forgot' in d) {
    if (cloudOn()) {
      const v = ($('#l-user') || {}).value || '';
      if (/^\S+@\S+\.\S+$/.test(v.trim())) { Cloud.forgot(v.trim()); toast('Se este e-mail estiver cadastrado, enviamos um link para criar uma nova senha.'); }
      else toast('Digite seu e-mail acima. Quem entra com telefone deve pedir uma nova senha à coordenação.');
      return;
    }
    toast('Peça uma nova senha à coordenação infantil.'); return;
  }
  if ('logout' in d) return logout();
  if ('ndismiss' in d) { state.notice = null; return render(); }
  if ('aform' in d) { state.aform = !state.aform; return render(); }
  if (d.af) { state.af = d.af; return render(); }
  if (d.pauth) {
    const u = USERS.find(x => x.id === d.pauth); if (!u || !cloudOn()) return;
    const sel = n => document.querySelector('[data-' + n + '="' + CSS.escape(d.pauth) + '"]'), rm = (sel('psala') || {}).value || ROOMS[0].id, fm = (sel('pfam') || {}).value || '', tid = 't' + uid8();
    Cloud.call('authorize', { uid: u.id, tia: tid, fam: fm }).then(() => {
      TIAS.push({ id: tid, name: u.name, room: rm }); log(actor(), 'Autorizou ' + u.name + ' na equipe (' + room(rm).name + ').'); render(); toast(first(u.name) + ' foi autorizado(a).');
    }).catch(err => toast(err.message));
    return;
  }
  if (d.pdeny) {
    const u = USERS.find(x => x.id === d.pdeny); if (!u || !cloudOn()) return;
    if (!window.confirm('Recusar o cadastro de ' + u.name + '?')) return;
    Cloud.call('reject', { uid: u.id }).then(() => { log(actor(), 'Recusou o cadastro de ' + u.name + '.'); render(); toast('Cadastro recusado.'); }).catch(err => toast(err.message));
    return;
  }
  if (d.utoggle) {
    const u = USERS.find(x => x.id === d.utoggle); if (!u || u.id === state.sess.gestao) return;
    if (cloudOn()) {
      const to = !u.active;
      Cloud.call('setActive', { uid: u.id, active: to }).then(() => { log(actor(), 'Acesso de ' + u.name + (to ? ' reativado.' : ' desativado.')); render(); toast(to ? 'Acesso reativado.' : 'Acesso desativado. A pessoa já não consegue entrar.'); }).catch(err => toast(err.message));
      return;
    }
    u.active = !u.active; log(actor(), 'Acesso de ' + u.name + (u.active ? ' reativado.' : ' desativado.')); render();
    toast(u.active ? 'Acesso reativado.' : 'Acesso desativado. A pessoa já não consegue entrar.'); return;
  }
  if (d.google) {
    const app = d.google; if (!cloudOn()) return;
    const old = t.innerHTML; t.disabled = true; t.classList.add('busy'); t.textContent = 'Abrindo o Google…';
    Cloud.loginGoogle(app).then(r => {
      if (r.cancelled) { t.disabled = false; t.classList.remove('busy'); t.innerHTML = old; return; }
      if (r.info) { state.lerr[app] = null; state.lok = r.info; render(); return; }
      if (r.err) { state.lerr[app] = r.err; state.lok = ''; render(); return; }
      state.lerr[app] = null; state.lok = '';
      log(r.user.name, 'Entrou no app (' + ROLES[r.user.role] + ').'); render(); toast('Bem-vindo, ' + first(r.user.name) + '!');
    });
    return;
  }
  if (d.invdel) {
    if (!window.confirm('Cancelar este convite?')) return;
    Cloud.call('deleteInvite', { email: d.invdel }).then(() => toast('Convite cancelado.')).catch(err => toast(err.message));
    return;
  }
  if (d.uedit) { state.sheet = { type: 'uedit', uid: d.uedit }; return render(); }
  if (d.bf) { state.bf = d.bf; return render(); }
  if (d.parabens) { const k = kid(d.parabens), nm = (sessUser('gestao') || {}).name || 'Equipe'; sendParabens(k, nm); return; }
  if (d.wipe) { state.sheet = { type: 'wipe', what: d.wipe }; return render(); }
  if ('myroom' in d) { state.sheet = { type: 'myroom' }; return render(); }
  if ('mypw' in d) { state.sheet = { type: 'mypw', err: '' }; return render(); }
  if ('ugen' in d) { const el = $('#ue-p'); if (el) { el.value = Cloud.genPass(); el.focus(); } return; }
  if (d.udel) {
    const u = USERS.find(x => x.id === d.udel); if (!u || !cloudOn()) return;
    if (!window.confirm('Excluir o acesso de ' + u.name + '? A pessoa não consegue mais entrar. Isso não apaga famílias nem crianças.')) return;
    Cloud.call('deleteAccount', { uid: u.id }).then(() => {
      if (u.tia) { const i = TIAS.findIndex(x => x.id === u.tia); if (i >= 0) TIAS.splice(i, 1); }
      state.sheet = null; log(actor(), 'Acesso excluído: ' + u.name + '.'); render(); toast('Acesso excluído.');
    }).catch(err => toast(err.message));
    return;
  }
  if ('obdone' in d) { const u = sessUser('pais') || sessUser('tias'); if (u) { try { localStorage.setItem(obKey(u), '1'); } catch (x) { /* sem armazenamento */ } } return render(); }
  if ('install' in d) { if (!deferredInstall) return; deferredInstall.prompt(); deferredInstall.userChoice.finally(() => { deferredInstall = null; render(); }); return; }
  if ('endservice' in d) {
    const still = KIDS.filter(k => k.status === 'in').length;
    if (!KIDS.some(k => k.status !== 'out')) { toast('Ainda não há check-ins para encerrar.'); return; }
    if (!window.confirm('Encerrar o culto?' + (still ? ' ' + still + (still > 1 ? ' crianças ainda estão em sala.' : ' criança ainda está em sala.') : '') + ' As salas zeram, o check-in fecha e o total do dia vai para os relatórios.')) return;
    endService(); render(); toast('Culto encerrado. O total foi para os relatórios.'); return;
  }
  if ('toggle' in d) { if (!state.open && staleN()) endService(); state.open = !state.open; if (state.open) state.ci = gen12(); log(actor(), state.open ? 'Check-in aberto para o culto.' : 'Check-in fechado.'); render(); toast(state.open ? 'Check-in aberto. As famílias já podem entrar.' : 'Check-in fechado.'); return; }
  if (d.goto) { location.href = d.goto; return; }
  if ('themetoggle' in d) { if (window.vcTheme) vcTheme(); return; }
  if ('menu' in d) { state.menu = true; const sh = $('.shell'); if (sh) sh.classList.add('open'); return; }
  if ('menuclose' in d) { state.menu = false; const sh = $('.shell'); if (sh) sh.classList.remove('open'); return; }
  if (d.gs) {
    const go = () => { if (d.bfset) state.bf = d.bfset; state.g = d.gs; state.notice = null; state.menu = false; render(); window.scrollTo(0, 0); };
    const sh = $('.shell.open'); if (sh) { sh.classList.remove('open'); setTimeout(go, 230); return; }
    return go();
  }
  if (d.ff) { state.ff = d.ff; return render(); }
  if (d.fedit) { state.fedit = state.fedit === d.fedit ? null : d.fedit; state.kedit = null; return render(); }
  if (d.kedit) { state.kedit = state.kedit === d.kedit ? null : d.kedit; return render(); }
  if (d.kdel) {
    const k = KIDS.find(x => x.id === d.kdel); if (!k) return;
    if (!window.confirm('Excluir ' + k.name + ' do cadastro?')) return;
    KIDS.splice(KIDS.indexOf(k), 1); state.kedit = null; log(actor(), 'Criança excluída: ' + k.name + '.'); render(); toast('Criança excluída.'); return;
  }
  if (d.fdel) {
    const f = FAMS.find(x => x.id === d.fdel); if (!f) return;
    const ks = KIDS.filter(k => k.fam === f.id);
    if (!window.confirm('Excluir a família ' + f.name + ' e ' + ks.length + (ks.length === 1 ? ' criança' : ' crianças') + '? Os acessos de login não são apagados.')) return;
    ks.forEach(k => KIDS.splice(KIDS.indexOf(k), 1)); FAMS.splice(FAMS.indexOf(f), 1); state.fedit = null; state.kedit = null;
    log(actor(), 'Família excluída: ' + f.name + '.'); render(); toast('Família excluída.'); return;
  }
  if (d.grm) {
    const [fid, ix] = d.grm.split(':'), f = FAMS.find(x => x.id === fid), i = +ix;
    if (!f || !guards(f)[i] || guards(f).length < 2) return;
    if (!window.confirm('Tirar ' + guards(f)[i].split(' (')[0] + ' da lista de quem pode retirar a criança?')) return;
    const gone = f.guardians.splice(i, 1)[0]; log(actor(), 'Removeu ' + gone.split(' (')[0] + ' dos autorizados da família ' + f.name + '.'); render(); toast('Pessoa removida da lista.'); return;
  }
  if ('gform' in d) { state.gform = !state.gform; return render(); }
  if ('eform' in d) { state.eform = !state.eform; state.eedit = null; return render(); }
  if (d.eedit) { state.eedit = d.eedit; state.eform = false; return render(); }
  if (d.edel) {
    const ev = EVENTS.find(x => x.id === d.edel); if (!ev) return;
    if (!window.confirm('Excluir "' + ev.n + '" da agenda?')) return;
    EVENTS.splice(EVENTS.indexOf(ev), 1); if (state.eedit === d.edel) state.eedit = null;
    log(actor(), 'Evento excluído: ' + ev.n + '.'); render(); toast('Evento excluído.'); return;
  }
  if (d.bday) { state.p.screen = 'birthday'; state.p.card = d.bday; return render(); }
  if ('bback' in d) { state.p.screen = null; return render(); }
  if (d.tab) { p.tab = d.tab; p.screen = null; if (d.tab === 'avisos') markSeen(); return render(); }
  if ('pushopen' in d) { markSeen(); p.tab = 'avisos'; p.screen = null; return render(); }
  if ('pushclose' in d) { markSeen(); return render(); }
  if ('back' in d) { const tu = sessUser('tias'), inFam = !!(tu && tu.fam && state.mode === 'familia'); ((tu && !inFam) ? ts : p).screen = null; return render(); }
  if (d.mode) { state.mode = d.mode; state.p = newP(); state.t = newT(); return render(); }
  if ('perfil' in d) { p.screen = 'perfil'; return render(); }
  if (d.detail) { p.screen = 'detail'; p.card = d.detail; return render(); }
  if (d.ckid) { p.ckid = d.ckid; return render(); }
  if ('docheckin' in d) { Scanner.start('in'); return; }
  if (d.ttab) { ts.tab = d.ttab; ts.screen = null; return render(); }
  if (d.troom) { ts.screen = 'room'; ts.room = d.troom; return render(); }
  if (d.tkid) { ts.screen = 'kid'; ts.kid = d.tkid; return render(); }
  if (d.tin) {
    const k = kid(d.tin), f = fam(k.fam);
    if (inRoom(k.room) >= room(k.room).cap) { toast(room(k.room).name + ' está lotada. Chame um apoio antes de continuar.'); return; }
    doCheckIn(k, first(guards(f)[0])); log(tia().name, 'Check-in de ' + k.name + ' (' + room(k.room).name + ').'); render();
    toast('Check-in de ' + k.name.split(' ')[0] + ' feito.'); return;
  }
  if (d.parabens) { sendParabens(kid(d.parabens), tia().name); return; }
  if ('scan' in d) { Scanner.start(); return; }
  if ('ciqr' in d) { state.sheet = { type: 'ciqr' }; return render(); }
  if ('cinew' in d) { state.ci = gen12(); log(actor(), 'Novo código de check-in gerado.'); render(); toast('Novo QR Code de check-in gerado.'); return; }
  if (d.qr) { state.sheet = { type: 'qr', kid: d.qr }; return render(); }
  if (d.alert) { state.sheet = { type: 'alert', kid: d.alert, key: null, text: '' }; return render(); }
  if (d.move) { state.sheet = { type: 'move', kid: d.move }; return render(); }
  if ('domove' in d) {
    const s = state.sheet, pick = document.querySelector('input[name="to"]:checked'), k = kid(s.kid);
    if (!pick) { toast('Escolha a sala.'); return; }
    const to = pick.value;
    if (inRoom(to) >= room(to).cap) { toast(room(to).name + ' está lotada.'); return; }
    const from = room(k.room).name; k.room = to; k.moved = ((tia() || {}).name || 'Equipe') + ' às ' + now(); state.sheet = null;
    log((tia() || {}).name || 'Equipe', k.name + ' transferida de ' + from + ' para ' + room(to).name + '.'); render(); toast(k.name.split(' ')[0] + ' foi para ' + room(to).name + '.'); return;
  }
  if (d.out) { state.sheet = { type: 'out', kid: d.out, who: null, blocked: false }; return render(); }
  if (d.quick) {
    const q = QUICK.find(x => x.key === d.quick), s = state.sheet;
    s.key = q.key; s.text = q.text(kid(s.kid).name.split(' ')[0]); render();
    const m = $('#msg'); if (m) { m.focus(); m.setSelectionRange(m.value.length, m.value.length); } return;
  }
  if ('cancel' in d) { state.sheet = null; return render(); }
  if ('close' in d) { if (e.target === t) { state.sheet = null; render(); } return; }
  if ('send' in d) {
    const s = state.sheet, text = $('#msg').value.trim();
    if (!text) { toast('Escreva ou escolha uma mensagem antes de enviar.'); return; }
    const k = kid(s.kid);
    const al = { id: 'a' + uid8(), at: Date.now(), fam: k.fam, kid: k.id, text, time: now(), reply: false, seen: false, by: tia().name };
    state.alerts.push(al); if (cloudOn()) Cloud.pushAlert(al);
    log(tia().name, 'Aviso enviado aos pais de ' + k.name + '.');
    state.sheet = null; render();
    toast('Notificação enviada aos responsáveis de ' + k.name.split(' ')[0]); return;
  }
  if ('confirm' in d) {
    const s = state.sheet, pick = document.querySelector('input[name="who"]:checked'), ci = $('#outcode'), nc = $('#nocode');
    s.code = ci ? ci.value.trim() : ''; s.nocode = !!(nc && nc.checked);
    if (!pick) { toast('Escolha quem está retirando a criança.'); return; }
    s.who = pick.value;
    if (pick.value === 'x') { s.blocked = true; s.codeErr = false; render(); return; }
    s.blocked = false;
    const k = kid(s.kid), g = guards(fam(k.fam))[+pick.value];
    if (!g) { toast('Escolha quem está retirando a criança.'); return; }
    const byCode = codeOk(s.code, k.code);
    if (!byCode && !s.nocode) { s.codeErr = true; render(); return; }
    if (k.status !== 'in') { state.sheet = null; render(); toast('Esta criança já não está em sala.'); return; }
    const gn = g.split(' (')[0];
    k.status = 'left'; k.out = now(); k.pick = gn; state.sheet = null;
    log(tia().name, 'Check-out de ' + k.name + ' com ' + gn + (byCode ? ' (código conferido).' : ' (sem código, documento conferido).')); render();
    toast(k.name.split(' ')[0] + ' saiu com ' + gn); return;
  }
  if (d.reply) { const a = state.alerts.find(x => x.id === d.reply); if (!a) return; a.reply = true; a.seen = true; if (cloudOn()) { const rk = kid(a.kid); Cloud.pushStaff('A família de ' + rk.name.split(' ')[0] + ' está indo buscar.'); } render(); toast('A equipe foi avisada de que você está indo.'); return; }
});
let loginBusy = false;
document.addEventListener('submit', e => {
  const id = e.target.id;
  if (id === 'vf') { e.preventDefault(); return submitVisitor(); }
  if (id.startsWith('lf-')) {
    e.preventDefault();
    const app = e.target.dataset.app, user = $('#l-user').value.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ').trim(), pass = $('#l-pass').value;
    state.lval[app] = user;
    if (cloudOn()) {
      if (loginBusy) return;
      if (!user || !pass) { state.lerr[app] = LOGIN_COPY[app].empty; render(); return; }
      const btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.classList.add('busy'); btn.textContent = 'Entrando…'; }
      loginBusy = true;
      Cloud.login(app, user, pass).then(r => { loginBusy = false; return r; }, e => { loginBusy = false; return { err: 'Não foi possível entrar agora. Tente de novo.' }; }).then(r => {
        if (r.err) { state.lerr[app] = r.err; loginErrFresh = true; render(); const pf = $('#l-pass'); if (pf) pf.focus(); return; }
        state.lerr[app] = null; state.lval[app] = '';
        log(r.user.name, 'Entrou no app (' + ROLES[r.user.role] + ').'); render(); toast('Bem-vindo, ' + first(r.user.name) + '!');
      });
      return;
    }
    const res = tryLogin(app, user, pass);
    if (res.err) { state.lerr[app] = res.err; render(); const pf = $('#l-pass'); if (pf) pf.focus(); return; }
    const u = res.user;
    state.sess = { pais: null, tias: null, gestao: null };
    state.sess[u.role === 'pais' ? 'pais' : u.role === 'tia' ? 'tias' : 'gestao'] = u.id;
    state.lerr[app] = null; state.lval[app] = '';
    if (u.role === 'pais') { state.fam = u.fam; state.p = newP(); }
    if (u.role === 'tia') { state.tia = u.tia; state.t = newT(); state.mode = 'equipe'; }
    if (app === 'gestao') { state.g = 'painel'; state.gform = false; state.eform = false; state.aform = false; state.gq = ''; state.notice = null; }
    log(u.name, 'Entrou no app (' + ROLES[u.role] + ').');
    render(); toast('Bem-vindo, ' + first(u.name) + '!'); return;
  }
  if (id === 'obp') {
    e.preventDefault();
    const n = $('#ob-n').value, r = $('#ob-r').value;
    if (n.length < 8) { state.lerr.ob = 'A senha precisa ter pelo menos 8 caracteres.'; render(); return; }
    if (n !== r) { state.lerr.ob = 'As duas senhas não são iguais.'; render(); return; }
    const btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Salvando…'; }
    Cloud.changePassword(n).then(x => { state.lerr.ob = x.err || null; if (!x.err) { toast('Senha criada.'); const u = sessUser('pais') || sessUser('tias') || sessUser('gestao'); if (u) u.must = false; } render(); });
    return;
  }
  if (id === 'obc') {
    e.preventDefault();
    if (!$('#ob-c').checked) { state.lerr.ob = 'Marque a confirmação para continuar.'; render(); return; }
    const ph = $('#ob-f'); if (ph) { state.prefs.fotos = ph.checked; Cloud.savePrefs(state.prefs); }
    Cloud.setConsent().then(x => { state.lerr.ob = x.err || null; if (!x.err) { const u = sessUser('pais') || sessUser('tias') || sessUser('gestao'); if (u) u.consent = Date.now(); } render(); });
    return;
  }
  if (id === 'pw') {
    e.preventDefault();
    const o = $('#pw-o').value, n = $('#pw-n').value;
    if (!o) { toast('Digite a senha atual.'); return; }
    Cloud.changePassword(n, o).then(x => { if (x.err) toast(x.err); else { $('#pw-o').value = ''; $('#pw-n').value = ''; toast('Senha trocada.'); } });
    return;
  }
  if (id === 'mp') {
    e.preventDefault();
    Cloud.changePassword($('#mp-n').value, $('#mp-o').value).then(x => { if (x.err) { state.sheet.err = x.err; render(); } else { state.sheet = null; log(actor(), 'Alterou a própria senha.'); render(); toast('Senha alterada.'); } });
    return;
  }
  if (id === 'ue') {
    e.preventDefault();
    const btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Salvando…'; }
    const rr = $('#ue-r'), data = { uid: e.target.dataset.uid, name: $('#ue-n').value.trim(), login: $('#ue-l').value.trim(), pass: $('#ue-p').value.trim(), must: $('#ue-m').checked };
    if (rr) data.role = rr.value;
    const rm = $('#ue-room'); data.room = rm ? rm.value : null;
    Cloud.call('updateAccount', data).then(async r => {
      if (data.room !== null) await Cloud.call('setTia', { uid: r.uid, room: data.room });
      state.sheet = null; log(actor(), 'Acesso de ' + data.name + ' alterado' + (data.pass ? ' (senha nova).' : '.'));
      state.notice = { title: 'Acesso salvo: ' + data.name, text: 'Login: ' + r.login + (data.pass ? '. Senha: ' + data.pass + '. ' + (data.must ? 'A pessoa troca a senha no primeiro acesso.' : '') : '. A senha continua a mesma.') };
      render();
    }).catch(err => { toast(err.message); if (btn) { btn.disabled = false; btn.textContent = 'Salvar'; } });
    return;
  }
  if (id === 'wp') {
    e.preventDefault();
    if ($('#wp-t').value.trim().toUpperCase() !== 'APAGAR') { toast('Digite APAGAR para confirmar.'); return; }
    const what = e.target.dataset.what, btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Apagando…'; }
    const done = () => { state.sheet = null; state.notice = { title: 'Pronto', text: what === 'dados' ? 'Os dados de teste de check-in, avisos e relatórios foram apagados.' : 'O registro de ações foi apagado.' }; render(); };
    const fail = err => { toast(err && err.message ? err.message : 'Não foi possível apagar.'); if (btn) { btn.disabled = false; btn.textContent = 'Apagar agora'; } };
    if (what === 'dados') {
      KIDS.filter(k => k.visitor).forEach(k => KIDS.splice(KIDS.indexOf(k), 1));
      FAMS.filter(f => f.visitor).forEach(f => FAMS.splice(FAMS.indexOf(f), 1));
      KIDS.forEach(k => { k.status = 'out'; k.time = ''; k.out = ''; k.by = ''; k.day = ''; k.pick = ''; k.moved = ''; k.visits = []; });
      state.hist.splice(0, state.hist.length);
    }
    (cloudOn() ? Cloud.call('wipe', { what }) : Promise.resolve()).then(() => { if (what === 'dados') state.alerts.splice(0, state.alerts.length); else state.audit.splice(0, state.audit.length); done(); }).catch(fail);
    return;
  }
  if (id === 'mr') {
    e.preventDefault(); const me = sessUser('gestao'); if (!me) return;
    const btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Salvando…'; }
    Cloud.call('setTia', { uid: me.id, room: $('#mr-r').value }).then(r => {
      me.tia = r.tia || ''; state.sheet = null; render(); toast(r.tia ? 'Pronto! Você agora também usa o app da equipe.' : 'Salvo.');
    }).catch(err => { toast(err.message); if (btn) { btn.disabled = false; btn.textContent = 'Salvar'; } });
    return;
  }
  if (id === 'rg') {
    e.preventDefault();
    const nm = $('#rg-n').value.trim(), em = $('#rg-e').value.trim().toLowerCase(), pw = $('#rg-p').value;
    if (!nm || !/^\S+@\S+\.\S+$/.test(em)) { state.lerr.reg = 'Informe o nome e um e-mail válido.'; render(); return; }
    if (pw.length < 8) { state.lerr.reg = 'A senha precisa ter pelo menos 8 caracteres.'; render(); return; }
    const btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
    Cloud.register(nm, em, pw).then(r => {
      if (r.err) { state.lerr.reg = r.err; render(); return; }
      state.lerr.reg = null; state.lreg = false; state.lval.familia = em;
      state.lok = 'Cadastro enviado! Assim que o administrador autorizar, você entra com este e-mail e a senha que criou.'; render();
    });
    return;
  }
  if (id === 'bs') {
    e.preventDefault();
    const nm = $('#bs-n').value.trim(), em = $('#bs-e').value.trim(), pw = $('#bs-p').value;
    if (!nm || !/^\S+@\S+\.\S+$/.test(em)) { state.lerr.setup = 'Informe o nome e um e-mail válido.'; render(); return; }
    const btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Criando…'; }
    Cloud.bootstrap(nm, em, pw).then(r => {
      if (r.err) { state.lerr.setup = r.err; render(); return; }
      state.lerr.setup = null; log(r.user.name, 'Sistema iniciado. Primeiro administrador criado.'); render(); toast('Tudo pronto, ' + first(r.user.name) + '!');
    });
    return;
  }
  if (id === 'na') {
    e.preventDefault();
    const nm = $('#na-n').value.trim(), em = $('#na-e').value.trim().toLowerCase().replace(/\s+/g, ''), pwd = $('#na-w').value.trim(), role = $('#na-r').value, rm = $('#na-s').value, fm = role === 'tia' ? ($('#na-f').value || '') : '';
    if (!nm || em.length < 3) { toast('Informe o nome e o login (e-mail ou usuário).'); return; }
    if (pwd && pwd.length < 8) { toast('A senha precisa ter pelo menos 8 caracteres.'); return; }
    if (USERS.some(u => u.login && u.login.toLowerCase() === em)) { toast('Já existe um acesso com este e-mail.'); return; }
    const tid = role === 'tia' ? 't' + uid8() : '';
    if (cloudOn()) {
      const btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Criando…'; }
      const gg = $('#na-g2').checked;
      Cloud.call('createAccount', { name: nm, role, login: em, tia: tid, fam: fm, pass: pwd, google: gg }).then(r => {
        if (tid) TIAS.push({ id: tid, name: nm, room: rm });
        log(actor(), 'Acesso criado para ' + nm + ' (' + ROLES[role] + ').');
        if (r.google) { state.notice = { title: 'Convite criado para ' + nm, text: 'A pessoa abre o app, toca em Entrar com Google e escolhe a conta ' + r.login + '. O acesso é liberado na hora.' }; state.aform = false; render(); return; }
        state.notice = { title: 'Acesso criado para ' + nm, text: 'Entra com ' + r.login + ' e a senha provisória ' + r.pass + '. Anote agora. No primeiro acesso a pessoa cria a própria senha. Você pode ver ou mudar o login e a senha depois em Editar.' };
        state.aform = false; render();
      }).catch(err => { toast(err.message); render(); });
      return;
    }
    const pw = newPass(), nu = { id: 'u' + uid8(), role, name: nm, login: em, pass: pw, active: true };
    if (tid) { TIAS.push({ id: tid, name: nm, room: rm }); nu.tia = tid; nu.fam = fm; }
    USERS.push(nu); log(actor(), 'Acesso criado para ' + nm + ' (' + ROLES[role] + ').');
    state.notice = { title: 'Acesso criado para ' + nm, text: 'Entra com ' + em + ' e a senha provisória ' + pw + '. No sistema real, a pessoa recebe um convite por e-mail e cria a própria senha.' };
    state.aform = false; render(); return;
  }
  if (id === 'nf') {
    e.preventDefault();
    const s = $('#nf-s').value.trim(), g = $('#nf-g').value.trim(), ph = $('#nf-p').value.trim(), lg = $('#nf-l').value.trim(), pwd = $('#nf-w').value.trim(), n = $('#nf-n').value.trim(), bd = $('#nf-d').value, o = $('#nf-o').value.trim();
    if (!s || !g || !ph || !n) { toast('Preencha família, responsável, telefone e nome da criança.'); return; }
    if (!validBirth(bd)) { toast('Informe a data de nascimento da criança.'); return; }
    const a = Math.min(11, yearsOfBirth(bd));
    if (digits(ph).length < 8) { toast('Informe um telefone válido, com DDD.'); return; }
    if (pwd && pwd.length < 8) { toast('A senha precisa ter pelo menos 8 caracteres.'); return; }
    if (!lg && USERS.some(u => u.phone && digits(u.phone) === digits(ph))) { toast('Já existe um acesso com este telefone. Informe outro login para esta família.'); return; }
    const fid = 'f' + uid8(), rid = roomForAge(a);
    const finish = (pw, local, lgn) => {
      FAMS.push({ id: fid, name: s, phone: ph, guardians: [g + ' (responsável)'] });
      if (local) USERS.push({ id: 'u' + uid8(), role: 'pais', name: g, login: '', phone: ph, pass: pw, active: true, fam: fid });
      state.notice = { title: 'Acesso criado para a família ' + s, text: 'O responsável entra com o login ' + (lgn || ph) + ' e a senha provisória ' + pw + '. ' + (local ? 'No sistema real, ele recebe um convite e cria a própria senha.' : 'Anote agora. No primeiro acesso ele cria a própria senha. Você pode ver ou mudar o login e a senha depois em Acessos.') };
      KIDS.push({ id: 'kf' + uid8(), name: n + ' ' + s, age: ageLabel(a), birth: bd, room: rid, fam: fid, note: o, obs: '', status: 'out', time: '', out: '', by: '', code: 'CAD-' + rnd4() });
      log(actor(), 'Cadastro da família ' + s + ' (' + n + ', ' + room(rid).name + ').');
      state.gform = false; render();
    };
    const finishG = lgn => { finish('', false, lgn); state.notice = { title: 'Família ' + s + ' cadastrada', text: 'O responsável abre o app, toca em Entrar com Google e escolhe a conta ' + lgn + '. O acesso é liberado na hora.' }; render(); };
    if (cloudOn()) {
      const btn = e.target.querySelector('[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Cadastrando…'; }
      const gg = $('#nf-g2').checked;
      Cloud.call('createAccount', { name: g, role: 'pais', phone: ph, fam: fid, login: lg, pass: pwd, google: gg }).then(r => r.google ? finishG(r.login) : finish(r.pass, false, r.login)).catch(err => { toast(err.message); render(); });
      return;
    }
    finish(newPass(), true); return;
  }
  if (id === 'fe') {
    e.preventDefault();
    const f = FAMS.find(x => x.id === e.target.dataset.fid), n = $('#fe-n').value.trim();
    if (!f || !n) { toast('Informe o nome da família.'); return; }
    f.name = n.slice(0, 80); f.phone = $('#fe-p').value.trim().slice(0, 30);
    log(actor(), 'Dados da família ' + f.name + ' alterados.'); render(); toast('Dados salvos.'); return;
  }
  if (id === 'ke') {
    e.preventDefault();
    const k = KIDS.find(x => x.id === e.target.dataset.kid), n = $('#ke-n').value.trim();
    if (!k || !n) { toast('Informe o nome da criança.'); return; }
    k.name = n.slice(0, 80); const bd = $('#ke-d').value; if (bd) { if (!validBirth(bd)) { toast('Data de nascimento inválida.'); return; } k.birth = bd; k.age = ageLabel(Math.min(11, yearsOfBirth(bd))); } k.room = $('#ke-r').value;
    k.note = $('#ke-o').value.trim().slice(0, 300); k.obs = $('#ke-b').value.trim().slice(0, 300); k.needs = $('#ke-s').value.trim().slice(0, 300);
    state.kedit = null; log(actor(), 'Cadastro de ' + k.name + ' alterado.'); render(); toast('Criança atualizada.'); return;
  }
  if (id === 'ga' || id === 'ka') {
    e.preventDefault();
    const f = FAMS.find(x => x.id === e.target.dataset.fid); if (!f) return;
    if (id === 'ga') {
      const n = $('#ga-n').value.trim();
      if (!n || n.length > 80) { toast('Informe o nome completo da pessoa.'); return; }
      if (!Array.isArray(f.guardians)) f.guardians = [];
      f.guardians.push(n + ' (' + $('#ga-r').value + ')'); log(actor(), 'Incluiu ' + n + ' entre os autorizados da família ' + f.name + '.'); render(); toast('Pessoa autorizada incluída.'); return;
    }
    let n = $('#ka-n').value.trim(); const bd = $('#ka-d').value, o = $('#ka-o').value.trim().slice(0, 300);
    if (!n || n.length > 80) { toast('Informe o nome da criança.'); return; }
    if (!validBirth(bd)) { toast('Informe a data de nascimento da criança.'); return; }
    const a = Math.min(11, yearsOfBirth(bd));
    if (!/\s/.test(n) && !f.visitor) n += ' ' + f.name;
    KIDS.push({ id: 'kf' + uid8(), name: n, age: ageLabel(a), birth: bd, room: roomForAge(a), fam: f.id, note: o, obs: '', status: 'out', time: '', out: '', by: '', code: 'CAD-' + rnd4() });
    log(actor(), 'Incluiu a criança ' + n + ' na família ' + f.name + '.'); render(); toast('Criança incluída.'); return;
  }
  if (id === 'ne') {
    e.preventDefault();
    const m = $('#ne-d').value.trim().match(/^(\d{1,2})\/(\d{1,2})$/), n = $('#ne-n').value.trim().slice(0, 80), tm = $('#ne-t').value.trim().slice(0, 12);
    if (!m || !n || !tm) { toast('Informe a data como dia/mês (ex.: 29/11), o título e o horário.'); return; }
    const dd = +m[1], mm = +m[2], t0 = startOfToday();
    let d = new Date(t0.getFullYear(), mm - 1, dd);
    if (d < t0) d = new Date(t0.getFullYear() + 1, mm - 1, dd);
    if (mm < 1 || mm > 12 || d.getDate() !== dd || d.getMonth() !== mm - 1) { toast('Essa data não existe. Confira o dia e o mês.'); return; }
    const data = { ts: d.getTime(), day: String(dd).padStart(2, '0'), mon: MONTHS[mm - 1], w: WEEK[d.getDay()], t: tm, n, note: $('#ne-o').value.trim().slice(0, 200) };
    const eid = e.target.dataset.eid, cur = eid ? EVENTS.find(x => x.id === eid) : null;
    if (cur) Object.assign(cur, data); else EVENTS.push(Object.assign({ id: 'e' + uid8(), at: Date.now() }, data));

    log(actor(), (cur ? 'Evento alterado: ' : 'Evento criado: ') + n + ' em ' + String(dd).padStart(2, '0') + '/' + String(mm).padStart(2, '0') + '.');
    state.eform = false; state.eedit = null; render(); toast(cur ? 'Evento atualizado.' : 'Evento publicado na agenda dos pais.'); return;
  }
});
function resizePhoto(file) {
  return new Promise((ok, no) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const sz = 160, c = document.createElement('canvas'); c.width = c.height = sz;
      const m = Math.min(img.width, img.height); c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, sz, sz);
      URL.revokeObjectURL(u); const d = c.toDataURL('image/jpeg', 0.7); d.length <= 30000 ? ok(d) : no(new Error('grande'));
    };
    img.onerror = () => { URL.revokeObjectURL(u); no(new Error('imagem')); };
    img.src = u;
  });
}
document.addEventListener('change', e => {
  const ds = e.target.dataset || {};
  if (ds.photo) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    resizePhoto(f).then(url => { const k = KIDS.find(x => x.id === ds.photo); if (k) { k.photo = url; render(); toast('Foto atualizada.'); } }).catch(() => toast('Não foi possível usar esta foto. Tente outra.'));
    return;
  }
  if (ds.ulink) {
    const u = USERS.find(x => x.id === ds.ulink); if (!u) return;
    u.fam = e.target.value; log(actor(), u.fam ? 'Vinculou ' + u.name + ' à família ' + fam(u.fam).name + '.' : 'Desvinculou ' + u.name + ' de uma família.');
    render(); toast(u.fam ? 'Pronto. ' + first(u.name) + ' agora troca entre Equipe e Minha família.' : 'Vínculo removido.'); return;
  }
  if (ds.pick) {
    const s = state.p.sel, i = s.indexOf(ds.pick);
    if (e.target.checked && i < 0) { s.push(ds.pick); }
    if (!e.target.checked && i >= 0) { s.splice(i, 1); }
    const b = $('#doci');
    if (b) { b.disabled = !s.length; b.innerHTML = IC.qr + (s.length ? 'Check-in com QR Code (' + s.length + ')' : 'Fazer check-in com QR Code'); }
  }
  if ('svcname' in ds) { state.svc = e.target.value.trim().slice(0, 60) || 'Culto infantil'; log(actor(), 'Nome do culto: ' + state.svc + '.'); render(); toast('Nome do culto salvo.'); return; }
  if ('opens' in ds) { state.opens = e.target.value.trim().slice(0, 10); render(); toast('Horário salvo.'); return; }
  if (ds.pref) {
    state.prefs[ds.pref] = e.target.checked;
    if (cloudOn()) Cloud.savePrefs(state.prefs).then(r => toast(r.ok ? 'Preferência salva.' : r.err)); else toast('Preferência salva.');
  }
  if (ds.cap) {
    const r = room(ds.cap), v = Math.max(1, Math.min(40, parseInt(e.target.value, 10) || r.cap));
    r.cap = v; log(actor(), 'Capacidade do ' + r.name + ' ajustada para ' + v + '.'); render(); toast('Capacidade atualizada.');
  }
  if (ds.tiaroom) {
    const x = TIAS.find(y => y.id === ds.tiaroom); x.room = e.target.value;
    log(actor(), x.name + ' definida para a sala ' + room(x.room).name + '.'); render(); toast('Equipe atualizada.');
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'tq') { state.t.q = e.target.value; render(); const el = $('#tq'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } return; }
  if (e.target.id === 'g-q') { state.gq = e.target.value; $('#flist').innerHTML = famTable(); labelTables(); }
  if (e.target.id === 'a-q') { state.aq = e.target.value; $('#alist').innerHTML = acessosTable(); labelTables(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && state.sheet) { state.sheet = null; render(); } });

if ($('#logo-h')) $('#logo-h').innerHTML = logoH();
if (cloudOn()) Cloud.boot();
render();


/* puxar para atualizar: uma coroa pequena aparece e a tela recarrega os dados */
(function () {
  const el = document.createElement('div'); el.id = 'ptr'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = CROWN; document.body.appendChild(el);
  let y0 = null, dy = 0, busy = false;
  const TH = 80;
  const blocked = () => busy || document.querySelector('.sheet, .shell.open, .modal') || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
  const show = d => { el.style.transition = 'none'; el.style.opacity = Math.min(1, d / TH); el.style.transform = 'translateY(' + (Math.min(d, 110) - 56) + 'px) rotate(' + (d * 2) + 'deg)'; };
  const hide = () => { el.style.transition = 'transform .25s, opacity .25s'; el.style.opacity = 0; el.style.transform = 'translateY(-60px)'; el.classList.remove('go'); };
  document.addEventListener('touchstart', e => { y0 = (window.scrollY <= 0 && e.touches.length === 1 && !blocked()) ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  document.addEventListener('touchmove', e => { if (y0 === null) return; dy = e.touches[0].clientY - y0; if (dy > 0 && window.scrollY <= 0) show(dy); else if (dy <= 0) { hide(); y0 = null; } }, { passive: true });
  document.addEventListener('touchend', () => {
    if (y0 === null) return; y0 = null;
    if (dy < TH) { hide(); return; }
    busy = true; el.style.transition = 'transform .2s'; el.style.opacity = 1; el.style.transform = 'translateY(24px)'; el.classList.add('go');
    setTimeout(() => location.reload(), 650);
  }, { passive: true });
})();


/* botão "voltar" do Android (e o gesto de voltar do iPhone): fecha janela, menu ou tela aberta em vez de sair do app */
(function () {
  const open = () => document.querySelector('.overlay[data-close], .shell.open, [data-back]');
  window.addEventListener('popstate', () => {
    const o = document.querySelector('.overlay[data-close]'); if (o) { o.click(); return; }
    const m = document.querySelector('.shell.open .scrim'); if (m) { m.click(); return; }
    const b = document.querySelector('[data-back]'); if (b) b.click();
  });
  const sync = () => {
    try {
      if (open() && !(history.state && history.state.vc)) history.pushState({ vc: 1 }, '');
      else if (!open() && history.state && history.state.vc) history.back();
    } catch (e) { /* sem histórico */ }
  };
  new MutationObserver(() => { clearTimeout(sync.t); sync.t = setTimeout(sync, 60); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
})();

/* teclado: o campo selecionado fica visível e o botão Entrar continua acessível */
(function () {
  const vv = window.visualViewport;
  const setKb = () => { const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; document.documentElement.style.setProperty('--kb', kb + 'px'); document.documentElement.classList.toggle('kbopen', kb > 80); };
  if (vv) { vv.addEventListener('resize', setKb); vv.addEventListener('scroll', setKb); }
  document.addEventListener('focusin', e => { const t = e.target; if (!/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || !t.closest('.lgcard')) return; setTimeout(() => { try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { /* navegador antigo */ } }, 320); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) { setKb(); window.scrollTo({ top: 0 }); } }, 120));
})();


/* leitor do QR Code de retirada (equipe): abre a câmera, lê o código e já abre o check-out da criança */
const Scanner = (function () {
  let inCi = false, mode = 'out', box = null, video = null, stream = null, timer = null, det = null, cv = null, last = '', lastAt = 0;
  try { if ('BarcodeDetector' in window) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; }
  const say = (t, warn) => { const m = box && box.querySelector('#scanmsg'); if (m) { m.textContent = t; m.className = warn ? 'warn' : ''; } };
  function stop() { clearTimeout(timer); timer = null; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (box) box.remove(); box = null; video = null; document.documentElement.classList.remove('scanning'); }
  async function frame() {
    if (det) { try { const r = await det.detect(video); if (r && r[0] && r[0].rawValue) return r[0].rawValue; } catch (e) { /* usa o leitor próprio */ } }
    if (!window.decodeQR) return null;
    const sc = Math.min(1, 640 / video.videoWidth), w = Math.round(video.videoWidth * sc), h = Math.round(video.videoHeight * sc);
    if (!cv) cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(video, 0, 0, w, h);
    return window.decodeQR(x.getImageData(0, 0, w, h));
  }
  function handleIn(text) {
    const m = /^VCCI:([A-Z2-9]{12})$/.exec(String(text).trim());
    if (!m) { if (text === last && Date.now() - lastAt < 1500) return false; last = text; lastAt = Date.now(); say('Este não é o QR Code de check-in. Procure o QR exposto na entrada.', true); return false; }
    if (!state.open) { stop(); toast('O check-in está fechado.'); return true; }
    if (!cloudOn()) {
      if (m[1] !== state.ci) { say('Este QR Code não é de hoje. Peça à equipe o QR Code atualizado.', true); return false; }
      stop(); parentCheckin(); return true;
    }
    if (inCi) return true; inCi = true; say('Confirmando o check-in…');
    const f = fam(state.fam), ids = state.p.sel.filter(id => kid(id).status === 'out' && inRoom(kid(id).room) < room(kid(id).room).cap), by = ((sessUser('pais') || sessUser('tias') || {}).name) || first(guards(f)[0]);
    if (!ids.length) { inCi = false; stop(); toast('Sala lotada ou criança já em sala. Fale com a equipe na entrada.'); return true; }
    Cloud.checkinKids(ids, m[1], by).then(r => {
      inCi = false; if (!box) return;
      if (r.ok.length) { stop(); try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* sem vibração */ } parentFinish(r.ok); return; }
      say(r.err === 'denied' ? 'QR Code inválido ou de outro culto. Procure o QR Code atual na entrada.' : 'Sem conexão. Tente de novo.', true); timer = setTimeout(tick, 1200);
    });
    return true;
  }
  function handle(text) {
    if (mode === 'in') return handleIn(text);
    const code = normCode(text), k = KIDS.find(x => normCode(x.code) === code);
    if (!k) { if (text === last && Date.now() - lastAt < 1500) return false; last = text; lastAt = Date.now(); say('QR Code não reconhecido. Peça o QR de retirada do app.', true); return false; }
    if (k.status !== 'in') { stop(); toast(k.name.split(' ')[0] + ' já não está em sala.'); return true; }
    stop(); try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* sem vibração */ }
    state.sheet = { type: 'out', kid: k.id, who: null, blocked: false, code: k.code, scanned: true }; render(); return true;
  }
  const tick = async () => {
    if (!box) return;
    if (video && video.readyState >= 2 && video.videoWidth) { try { const t = await frame(); if (t && handle(t)) return; } catch (e) { /* próximo quadro */ } }
    timer = setTimeout(tick, 150);
  };
  async function start(m) {
    if (box) return; mode = m === 'in' ? 'in' : 'out';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Este aparelho não deixa abrir a câmera aqui. Digite o código no check-out.'); return; }
    box = document.createElement('div'); box.id = 'scan';
    box.innerHTML = '<video playsinline muted autoplay></video><div class="scanfx"><div class="scanframe"><i></i><i></i><i></i><i></i></div></div>' +
      '<button type="button" class="scanback" data-scanclose aria-label="Voltar">' + IC.back + '<span>Voltar</span></button>' +
      '<div class="scantop"><strong>' + (mode === 'in' ? 'Ler QR Code de check-in' : 'Ler QR Code de retirada') + '</strong><span id="scanmsg">' + (mode === 'in' ? 'Aponte a câmera para o QR Code exposto na entrada.' : 'Aponte a câmera para o QR Code do responsável.') + '</span></div>' +
      (mode === 'in' ? '<div class="scanbot"><p class="scanhint">Sem câmera? Fale com a equipe na entrada: ela faz o check-in para você.</p></div>' : '<div class="scanbot"><button type="button" class="btn wide" data-scanclose>Digitar o código</button></div>');
    document.body.appendChild(box); document.documentElement.classList.add('scanning');
    box.addEventListener('click', e => { if (e.target.closest('[data-scanclose]')) stop(); });
    video = box.querySelector('video');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (!box) { stream.getTracks().forEach(t => t.stop()); return; }
      video.srcObject = stream; video.muted = true; await video.play();
      tick();
    } catch (e) {
      const denied = e && /NotAllowed|Permission/i.test(e.name + ' ' + e.message);
      say(denied ? 'A câmera está bloqueada. Libere o acesso à câmera nas configurações do navegador e tente de novo.' : 'Não foi possível abrir a câmera. Digite o código no check-out.', true);
    }
  }
  return { start, stop, _test: t => handle(t) };
})();
