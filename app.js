/* Calendário de atividades — HTML + CSS + JS + Supabase
   Se config.js não estiver preenchido, roda em modo demonstração (localStorage). */
(() => {
'use strict';

const cfg = window.APP_CONFIG || {};
const DEMO = !cfg.SUPABASE_URL || /COLE_AQUI/.test(cfg.SUPABASE_URL) || !window.supabase;

/* ---------------- utilidades ---------------- */
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const pad = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const addDias = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return key(d); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = i => document.getElementById(i);
const ic = n => `<span class="material-symbols-outlined" aria-hidden="true">${n}</span>`;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now() + Math.random().toString(16).slice(2));
const hojeK = () => key(new Date());
const hh = h => h.replace(':00', 'h').replace(':', 'h');
const horario = e => e.ini + (e.fim ? '–' + e.fim : '');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const cmp = (a, b) => (a.data + a.ini).localeCompare(b.data + b.ini) || a.titulo.localeCompare(b.titulo);

function msgErro(e) {
  const m = (e && (e.message || e.error_description)) || String(e);
  if (/row-level security|permission denied|violates/i.test(m)) return 'Você não tem permissão para fazer isso.';
  if (/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/already registered/i.test(m)) return 'Este e-mail já tem conta. Use "Entrar".';
  if (/Password should be/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/Email not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link que enviamos e tente de novo.';
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com a internet.';
  if (/foreign key|referenced/i.test(m)) return 'Não dá para apagar: ainda existem itens ligados a isto.';
  return m;
}

function toast(msg, err) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.textContent = msg;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), err ? 6000 : 3200);
}

/* Confirmação com botões personalizados. Retorna o índice do botão (ou -1). */
function ask(titulo, msg, botoes) {
  return new Promise(res => {
    $('askT').textContent = titulo;
    $('askM').textContent = msg;
    $('askB').innerHTML = botoes.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${esc(b.t)}</button>`).join('');
    const d = $('ask');
    const fim = v => { d.onclose = null; $('askB').onclick = null; if (d.open) d.close(); res(v); };
    $('askB').onclick = e => { const b = e.target.closest('[data-i]'); if (b) fim(+b.dataset.i); };
    d.onclose = () => fim(-1);
    d.showModal();
  });
}

/* ---------------- repetição ---------------- */
function gerarDatas(inicio, rep, ate) {
  const out = [inicio];
  if (!rep) return out;
  const base = parse(inicio), fim = parse(ate);
  for (let i = 1; i < 104; i++) {
    let d;
    if (rep === 'm') {
      d = new Date(base.getFullYear(), base.getMonth() + i, 1);
      const ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(base.getDate(), ult));
    } else {
      d = new Date(base); d.setDate(base.getDate() + i * Number(rep));
    }
    if (d > fim) break;
    out.push(key(d));
  }
  return out;
}

/* ---------------- camada de dados ---------------- */
const dbToApp = r => ({
  id: r.id, un: r.unidade_id, tipo: r.tipo_id, titulo: r.titulo, data: r.data,
  ini: (r.hora_inicio || '').slice(0, 5), fim: (r.hora_fim || '').slice(0, 5),
  local: r.local || '', resp: r.responsavel || '', desc: r.descricao || '', serie: r.serie_id || null
});
const appToDb = e => ({
  unidade_id: e.un, tipo_id: e.tipo || null, titulo: e.titulo, data: e.data,
  hora_inicio: e.ini, hora_fim: e.fim || null, local: e.local || null,
  responsavel: e.resp || null, descricao: e.desc || null, serie_id: e.serie || null
});
const patchDb = p => {
  const m = { un: 'unidade_id', tipo: 'tipo_id', titulo: 'titulo', ini: 'hora_inicio', fim: 'hora_fim', local: 'local', resp: 'responsavel', desc: 'descricao' };
  const o = {};
  for (const k in p) o[m[k]] = (p[k] === '' ? null : p[k]);
  return o;
};

function sbApi() {
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const ok = r => { if (r.error) throw r.error; return r.data; };
  return {
    demo: false,
    async base() {
      const [un, tipos] = await Promise.all([
        sb.from('unidades').select('*').order('ordem').order('nome').then(ok),
        sb.from('tipos').select('*').order('ordem').order('nome').then(ok)
      ]);
      return { un: un.map(u => ({ id: u.id, nome: u.nome, tipo: u.tipo, pai: u.pai_id })), tipos: tipos.map(t => ({ id: t.id, nome: t.nome, cor: t.cor })) };
    },
    async eventos(de, ate) {
      const out = []; const P = 1000;
      for (let from = 0; ; from += P) {
        const r = ok(await sb.from('atividades').select('*').gte('data', de).lte('data', ate).order('data').order('hora_inicio').range(from, from + P - 1));
        out.push(...r);
        if (r.length < P) break;
      }
      return out.map(dbToApp);
    },
    async session() { const { data } = await sb.auth.getSession(); return data.session ? { email: data.session.user.email.toLowerCase() } : null; },
    onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s ? { email: s.user.email.toLowerCase() } : null)); },
    async signIn(email, senha) { ok(await sb.auth.signInWithPassword({ email, password: senha })); },
    async signUp(email, senha) {
      const d = ok(await sb.auth.signUp({ email, password: senha, options: { emailRedirectTo: location.href.split('#')[0] } }));
      return !!d.session;
    },
    async reset(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })); },
    async novaSenha(senha) { ok(await sb.auth.updateUser({ password: senha })); },
    async signOut() { await sb.auth.signOut(); },
    async eu(email) {
      const m = ok(await sb.from('membros').select('*').eq('email', email).maybeSingle());
      if (!m) return null;
      const p = ok(await sb.from('permissoes').select('unidade_id').eq('email', email));
      return { email, nome: m.nome, papel: m.papel, perms: p.map(x => x.unidade_id) };
    },
    async inserir(lista) { ok(await sb.from('atividades').insert(lista.map(appToDb))); },
    async atualizar(id, p) { ok(await sb.from('atividades').update(patchDb(p)).eq('id', id)); },
    async atualizarSerie(serie, desde, p) { ok(await sb.from('atividades').update(patchDb(p)).eq('serie_id', serie).gte('data', desde)); },
    async apagar(id) { ok(await sb.from('atividades').delete().eq('id', id)); },
    async apagarSerie(serie, desde) { ok(await sb.from('atividades').delete().eq('serie_id', serie).gte('data', desde)); },
    async membros() {
      const [m, p] = await Promise.all([sb.from('membros').select('*').order('nome').then(ok), sb.from('permissoes').select('*').then(ok)]);
      return m.map(x => ({ email: x.email, nome: x.nome, papel: x.papel, perms: p.filter(y => y.email === x.email).map(y => y.unidade_id) }));
    },
    async addMembro(email, nome, papel) { ok(await sb.from('membros').insert({ email, nome, papel })); },
    async setPapel(email, papel) { ok(await sb.from('membros').update({ papel }).eq('email', email)); },
    async delMembro(email) { ok(await sb.from('membros').delete().eq('email', email)); },
    async setPerm(email, unidade, on) {
      if (on) ok(await sb.from('permissoes').upsert({ email, unidade_id: unidade }));
      else ok(await sb.from('permissoes').delete().eq('email', email).eq('unidade_id', unidade));
    },
    async addUn(nome, tipo, pai) { ok(await sb.from('unidades').insert({ nome, tipo, pai_id: pai || null })); },
    async renUn(id, nome) { ok(await sb.from('unidades').update({ nome }).eq('id', id)); },
    async delUn(id) { ok(await sb.from('unidades').delete().eq('id', id)); },
    async addTipo(nome, cor) { ok(await sb.from('tipos').insert({ nome, cor })); },
    async updTipo(id, nome, cor) { ok(await sb.from('tipos').update({ nome, cor }).eq('id', id)); },
    async delTipo(id) { ok(await sb.from('tipos').delete().eq('id', id)); },
    assinar(cb) {
      let t;
      const f = () => { clearTimeout(t); t = setTimeout(cb, 400); };
      sb.channel('agenda')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'atividades' }, f)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'unidades' }, f)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tipos' }, f)
        .subscribe();
    }
  };
}

/* Modo demonstração: mesma interface, dados no navegador */
function demoApi() {
  const K = 'agenda-demo-v2';
  const exemplo = () => {
    const un = [
      { id: 'sede', nome: 'Igreja sede', tipo: 'geral' },
      { id: 'd1', nome: 'Distrito Norte', tipo: 'distrito' },
      { id: 'c1', nome: 'Célula Esperança', tipo: 'celula', pai: 'd1' },
      { id: 'c2', nome: 'Célula Vida Nova', tipo: 'celula', pai: 'd1' },
      { id: 'd2', nome: 'Distrito Sul', tipo: 'distrito' },
      { id: 'c3', nome: 'Célula Fé', tipo: 'celula', pai: 'd2' },
      { id: 'c4', nome: 'Célula Graça', tipo: 'celula', pai: 'd2' }
    ];
    const tipos = [
      { id: 'culto', nome: 'Celebração', cor: '#1f5fbf' }, { id: 'oracao', nome: 'Oração', cor: '#7b3fb2' },
      { id: 'estudo', nome: 'Estudo', cor: '#2e7d32' }, { id: 'jovens', nome: 'Jovens', cor: '#d35400' },
      { id: 'social', nome: 'Ação social', cor: '#c0392b' }, { id: 'festa', nome: 'Festa / Evento', cor: '#8a6d00' },
      { id: 'reuniao', nome: 'Reunião', cor: '#4b5563' }
    ];
    const membros = [
      { email: 'pr.marcos@demo', nome: 'Pr. Marcos', papel: 'admin', perms: [] },
      { email: 'ana@demo', nome: 'Ana Souza', papel: 'editor', perms: ['c1'] },
      { email: 'joao@demo', nome: 'João Pereira', papel: 'editor', perms: ['d1'] }
    ];
    const ev = [];
    const add = (un, data, ini, titulo, tipo, local, resp, fim = '') => ev.push({ id: uid(), un, data, ini, fim, titulo, tipo, local, resp, desc: '', serie: null });
    const t = new Date(), a = new Date(t.getFullYear(), t.getMonth() - 1, 1), b = new Date(t.getFullYear(), t.getMonth() + 4, 0);
    const cel = { c1: [2, 'Casa da família Souza', 'Ana Souza'], c2: [3, 'Casa do irmão Tiago', 'Tiago Alves'], c3: [4, 'Casa da irmã Rute', 'Rute Melo'], c4: [5, 'Casa da família Lima', 'Carla Lima'] };
    for (const d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
      const k = key(d), w = d.getDay(), n = d.getDate();
      if (w === 0) { add('sede', k, '09:00', 'Celebração da manhã', 'culto', 'Templo principal', 'Pe. Antônio', '10:30'); add('sede', k, '19:00', 'Celebração da noite', 'culto', 'Templo principal', 'Pr. Marcos', '20:30'); }
      if (w === 3) add('sede', k, '19:30', 'Grupo de oração', 'oracao', 'Capela', 'Dona Cida');
      if (w === 6) add('sede', k, '17:00', 'Encontro de jovens', 'jovens', 'Salão de festas', 'Júlia e Rafael');
      for (const [c, [wd, loc, r]] of Object.entries(cel)) if (w === wd) add(c, k, '20:00', 'Reunião da célula', 'estudo', loc, r);
      if (w === 6 && n <= 7) add('d1', k, '08:30', 'Distribuição de cestas básicas', 'social', 'Pátio do Distrito Norte', 'João Pereira');
      if (w === 1 && n <= 7) add('d1', k, '19:30', 'Reunião de líderes do distrito', 'reuniao', 'Sala 1', 'João Pereira');
    }
    return { un, tipos, membros, ev, sessao: null };
  };
  let D = store.get(K, null) || exemplo();
  const save = () => store.set(K, D);
  const arr = (x) => JSON.parse(JSON.stringify(x));
  const eu = email => { const m = D.membros.find(x => x.email === email); return m ? arr(m) : null; };
  return {
    demo: true,
    async base() { return arr({ un: D.un, tipos: D.tipos }); },
    async eventos(de, ate) { return arr(D.ev.filter(e => e.data >= de && e.data <= ate)); },
    async session() { return D.sessao ? { email: D.sessao } : null; },
    onAuth() {},
    contasDemo() { return arr(D.membros); },
    async entrarDemo(email) { D.sessao = email; save(); },
    async signOut() { D.sessao = null; save(); },
    async eu(email) { return eu(email); },
    async inserir(l) { D.ev.push(...arr(l)); save(); },
    async atualizar(id, p) { const e = D.ev.find(x => x.id === id); if (e) Object.assign(e, p); save(); },
    async atualizarSerie(s, desde, p) { D.ev.filter(e => e.serie === s && e.data >= desde).forEach(e => Object.assign(e, p)); save(); },
    async apagar(id) { D.ev = D.ev.filter(e => e.id !== id); save(); },
    async apagarSerie(s, desde) { D.ev = D.ev.filter(e => !(e.serie === s && e.data >= desde)); save(); },
    async membros() { return arr(D.membros); },
    async addMembro(email, nome, papel) { if (D.membros.some(m => m.email === email)) throw new Error('already registered'); D.membros.push({ email, nome, papel, perms: [] }); save(); },
    async setPapel(email, papel) { D.membros.find(m => m.email === email).papel = papel; save(); },
    async delMembro(email) { D.membros = D.membros.filter(m => m.email !== email); save(); },
    async setPerm(email, un, on) { const m = D.membros.find(x => x.email === email); m.perms = m.perms.filter(p => p !== un); if (on) m.perms.push(un); save(); },
    async addUn(nome, tipo, pai) { D.un.push({ id: uid(), nome, tipo, pai: pai || undefined }); save(); },
    async renUn(id, nome) { D.un.find(u => u.id === id).nome = nome; save(); },
    async delUn(id) {
      if (D.un.some(u => u.pai === id)) throw new Error('foreign key');
      D.un = D.un.filter(u => u.id !== id); D.ev = D.ev.filter(e => e.un !== id);
      D.membros.forEach(m => m.perms = m.perms.filter(p => p !== id)); save();
    },
    async addTipo(nome, cor) { D.tipos.push({ id: uid(), nome, cor }); save(); },
    async updTipo(id, nome, cor) { const t = D.tipos.find(x => x.id === id); t.nome = nome; t.cor = cor; save(); },
    async delTipo(id) { D.tipos = D.tipos.filter(t => t.id !== id); D.ev.forEach(e => { if (e.tipo === id) e.tipo = null; }); save(); },
    assinar() {}
  };
}

const api = DEMO ? demoApi() : sbApi();

/* ---------------- estado ---------------- */
const t0 = new Date();
const pref = store.get('agenda-pref', {});
const S = {
  un: [], tipos: [], ev: [], me: null, sessao: null,
  ano: t0.getFullYear(), mes: t0.getMonth(),
  view: pref.view || 'cal', sel: hojeK(),
  off: pref.off || [], busca: '', filtro: pref.filtro || 'all',
  admTab: 'pessoas', membros: [], carregando: true, erro: '', form: null
};
const salvarPref = () => store.set('agenda-pref', { view: S.view === 'perm' ? 'cal' : S.view, off: S.off, filtro: S.filtro });

const U = id => S.un.find(u => u.id === id);
const T = id => S.tipos.find(t => t.id === id) || { nome: 'Sem tipo', cor: '#6b7280' };
const isAdm = () => S.me?.papel === 'admin';
function pode(unId) {
  if (!S.me) return false;
  if (S.me.papel === 'admin') return true;
  const p = U(unId)?.pai;
  return S.me.perms.includes(unId) || !!(p && S.me.perms.includes(p));
}
const editaveis = () => S.un.filter(u => pode(u.id));
function noFiltro(e) {
  const f = S.filtro;
  if (f === 'all' || e.un === f) return true;
  return U(f)?.tipo === 'distrito' && U(e.un)?.pai === f;
}
const visiveis = () => S.ev.filter(e => !S.off.includes(e.tipo || '_') && noFiltro(e)).sort(cmp);
function acesso(m) {
  if (m.papel === 'admin') return 'Administrador · acesso a tudo';
  return m.perms.length ? 'Pode editar: ' + m.perms.map(p => (U(p)?.nome || '?') + (U(p)?.tipo === 'distrito' ? ' (inteiro)' : '')).join(', ') : 'Sem acesso a nenhum calendário';
}

/* ---------------- carregamento ---------------- */
let tokenCarga = 0;
function janela() {
  const ini = new Date(S.ano, S.mes, 1); ini.setDate(1 - ini.getDay());
  const fim = new Date(S.ano, S.mes + 1, 0); fim.setDate(fim.getDate() + (6 - fim.getDay()));
  const hoje = hojeK();
  const de = key(ini) < hoje ? key(ini) : hoje;
  const p60 = addDias(hoje, 60);
  return [de, key(fim) > p60 ? key(fim) : p60];
}
async function carregar({ base = false } = {}) {
  const tk = ++tokenCarga;
  S.carregando = true; S.erro = '';
  render();
  try {
    if (base) { const b = await api.base(); S.un = b.un; S.tipos = b.tipos; }
    const [de, ate] = janela();
    const ev = await api.eventos(de, ate);
    if (tk !== tokenCarga) return;
    S.ev = ev;
  } catch (e) {
    if (tk !== tokenCarga) return;
    S.erro = 'Não foi possível carregar os dados: ' + msgErro(e);
  }
  S.carregando = false;
  render();
}
async function carregarEu() {
  S.sessao = await api.session();
  S.me = S.sessao ? await api.eu(S.sessao.email).catch(() => null) : null;
}

/* ---------------- renderização ---------------- */
function opcoesUn(lista, todos) {
  const ok = id => !lista || lista.some(u => u.id === id);
  let h = todos ? '<option value="all">Todos os calendários</option>' : '';
  const g = S.un.find(u => u.tipo === 'geral');
  if (g && ok(g.id)) h += `<option value="${g.id}">${esc(g.nome)}</option>`;
  for (const d of S.un.filter(u => u.tipo === 'distrito')) {
    const cs = S.un.filter(c => c.pai === d.id && ok(c.id));
    if (!ok(d.id) && !cs.length) continue;
    h += `<optgroup label="${esc(d.nome)}">` + (ok(d.id) ? `<option value="${d.id}">${esc(d.nome)}${todos ? ' (com células)' : ''}</option>` : '') + cs.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('') + '</optgroup>';
  }
  return h;
}

function render() {
  const logado = !!S.sessao;
  if (S.view === 'perm' && !isAdm()) S.view = 'cal';
  document.title = cfg.NOME || 'Calendário de atividades';
  $('titulo').textContent = cfg.NOME || 'Calendário de atividades';
  $('sub').textContent = (cfg.SUBTITULO || '') + (cfg.SUBTITULO ? ' · ' : '') + (S.me ? 'Você está editando' : 'Aberto para todos, sem senha');
  $('demoBar').hidden = !DEMO;
  $('views').innerHTML = [['cal', ic('calendar_month') + '<span>Calendário</span>'], ['list', ic('list') + '<span>Lista</span>'], ['prox', ic('upcoming') + '<span>Próximas</span>'], ...(isAdm() ? [['perm', ic('settings') + '<span>Admin</span>']] : [])]
    .map(([k, n]) => `<button data-v="${k}" aria-pressed="${S.view === k}">${n}</button>`).join('');
  $('entrar').hidden = logado;
  $('admBar').hidden = !logado;
  if (logado) $('admTxt').textContent = S.me ? `${S.me.nome} · ${acesso(S.me)}` : `${S.sessao.email} · ainda sem acesso de edição (peça ao administrador para liberar este e-mail)`;

  $('agenda').hidden = S.view === 'perm';
  $('permView').hidden = S.view !== 'perm';
  $('calView').hidden = S.view !== 'cal';
  $('listView').hidden = S.view !== 'list';
  $('proxView').hidden = S.view !== 'prox';
  $('nav').hidden = S.view === 'prox';

  const sel = $('unidade'); sel.innerHTML = opcoesUn(null, true);
  if (S.filtro !== 'all' && !U(S.filtro)) S.filtro = 'all';
  sel.value = S.filtro;
  const pt = $('podeTag');
  if (!S.me) pt.hidden = true;
  else { pt.hidden = false; const p = S.filtro === 'all' ? editaveis().length > 0 : pode(S.filtro); pt.className = 'tag' + (p ? ' ok' : ''); pt.innerHTML = p ? ic('check_circle') + ' Você pode editar' : ic('visibility') + ' Somente leitura'; }
  $('novo').hidden = !S.me || !editaveis().length;
  $('mes').textContent = MESES[S.mes] + ' de ' + S.ano;
  const tiposLeg = [...S.tipos, { id: '_', nome: 'Sem tipo', cor: '#6b7280' }].filter(t => t.id !== '_' || S.ev.some(e => !e.tipo));
  $('legend').innerHTML = tiposLeg.map(t => `<button data-t="${t.id}" aria-pressed="${!S.off.includes(t.id)}"><span class="sw" style="background:${esc(t.cor)}"></span>${esc(t.nome)}</button>`).join('');

  const st = $('status');
  st.hidden = !(S.carregando || S.erro);
  st.className = 'status' + (S.erro ? ' err' : '');
  st.innerHTML = S.erro ? `${esc(S.erro)} <button class="btn" id="tentar" style="margin-left:8px">Tentar de novo</button>` : 'Carregando…';

  if (S.view === 'cal') cal(); else if (S.view === 'list') lista(); else if (S.view === 'prox') proximas(); else admin();
  if ($('dia').open) detalhe();
}

function cal() {
  const por = {}; visiveis().forEach(e => (por[e.data] ??= []).push(e));
  const p = new Date(S.ano, S.mes, 1), ini = new Date(p); ini.setDate(1 - p.getDay());
  const hoje = hojeK();
  let h = DIAS.map(d => `<div class="wd">${d.slice(0, 3)}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(ini); d.setDate(ini.getDate() + i);
    if (i === 35 && d.getMonth() !== S.mes) break;
    const k = key(d), l = por[k] || [];
    const cls = ['day', d.getMonth() !== S.mes ? 'out' : '', k === hoje ? 'today' : ''].join(' ');
    h += `<button class="${cls}" data-d="${k}" aria-label="${d.getDate()} de ${MESES[d.getMonth()]}, ${l.length} atividades">
      <span class="num">${d.getDate()}</span>
      ${l.slice(0, 3).map(e => `<span class="chip" style="background:${esc(T(e.tipo).cor)}">${hh(e.ini)} ${esc(e.titulo)}</span>`).join('')}
      ${l.length > 3 ? `<span class="more">+${l.length - 3} mais</span>` : ''}
      <span class="dots">${l.map(e => `<i style="background:${esc(T(e.tipo).cor)}"></i>`).join('')}</span>
    </button>`;
  }
  $('grid').innerHTML = h;
}

function listaMes() {
  const q = S.busca.trim().toLowerCase();
  return visiveis().filter(e => { const d = parse(e.data); return d.getFullYear() === S.ano && d.getMonth() === S.mes; })
    .filter(e => !q || [e.titulo, e.local, e.resp, e.desc, T(e.tipo).nome, U(e.un)?.nome].join(' ').toLowerCase().includes(q));
}

function lista() {
  const l = listaMes(), hoje = hojeK();
  let ult = '', h = '';
  l.forEach(e => {
    const d = parse(e.data), t = T(e.tipo);
    if (e.data !== ult) { ult = e.data; h += `<tr class="sep" data-d="${e.data}"><td colspan="8">${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}${e.data === hoje ? ' (hoje)' : ''}</td></tr>`; }
    h += `<tr class="${e.data < hoje ? 'past' : ''}" data-d="${e.data}" style="--c:${esc(t.cor)}"><td data-l="Data">${pad(d.getDate())}/${pad(d.getMonth() + 1)}</td><td data-l="Dia">${DIAS[d.getDay()]}</td><td data-l="Horário"><b>${horario(e)}</b></td><td data-l="Atividade">${esc(e.titulo)}</td><td class="tipo" data-l="Tipo"><span><span class="sw" style="background:${esc(t.cor)}"></span>${esc(t.nome)}</span></td><td data-l="Célula">${esc(U(e.un)?.nome)}</td><td data-l="Local">${esc(e.local)}</td><td data-l="Responsável">${esc(e.resp)}</td></tr>`;
  });
  $('linhas').innerHTML = h || '<tr><td colspan="8">Nenhuma atividade encontrada neste mês.</td></tr>';
}

function cartao(e, tag) {
  const t = T(e.tipo);
  return `<${tag} class="ev" ${tag === 'button' ? `data-d="${e.data}"` : ''} style="border-color:${esc(t.cor)}">
    <time>${e.ini}${e.fim ? `<small>até ${e.fim}</small>` : ''}</time>
    <div class="info"><b>${esc(e.titulo)}</b><span class="tp" style="background:${esc(t.cor)}">${esc(t.nome)}</span>
    <div class="meta"><span class="mi">${ic('church')}${esc(U(e.un)?.nome)}</span><span class="mi">${ic('location_on')}${esc(e.local) || 'Local a definir'}</span><span class="mi">${ic('person')}${esc(e.resp) || 'A definir'}</span></div>
    ${e.desc ? `<div class="desc">${esc(e.desc)}</div>` : ''}</div>`;
}

function proximas() {
  const hoje = hojeK(), fim = addDias(hoje, 60);
  const l = visiveis().filter(e => e.data >= hoje && e.data <= fim);
  const por = {}; l.forEach(e => (por[e.data] ??= []).push(e));
  $('prox').innerHTML = Object.keys(por).map(k => {
    const d = parse(k);
    return `<div class="pday"><h3>${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}${k === hoje ? ' (hoje)' : ''}</h3>${por[k].map(e => cartao(e, 'button') + '</button>').join('')}</div>`;
  }).join('') || '<p class="empty">Nenhuma atividade nos próximos 60 dias.</p>';
}

function abrirDia(k) {
  S.sel = k;
  const d = parse(k);
  const mudou = d.getMonth() !== S.mes || d.getFullYear() !== S.ano;
  if (mudou && S.view !== 'prox') { S.ano = d.getFullYear(); S.mes = d.getMonth(); carregar(); }
  detalhe();
  if (!$('dia').open) $('dia').showModal();
  $('fechar').focus();
}

function detalhe() {
  const l = visiveis().filter(e => e.data === S.sel), d = parse(S.sel);
  $('diaT').textContent = `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}${S.sel === hojeK() ? ' (hoje)' : ''}`;
  $('novoDia').hidden = !S.me || !editaveis().length;
  $('detail').innerHTML = l.length ? l.map(e => cartao(e, 'div') + `<div class="tools">
      <button data-share="${e.id}">${ic('share')} Compartilhar</button>
      <button data-ics="${e.id}">${ic('event_available')} Adicionar ao meu calendário</button>
      ${pode(e.un) ? `<button data-edit="${e.id}">${ic('edit')} Editar</button><button data-del="${e.id}" style="color:var(--bad)">${ic('delete')} Excluir</button>` : ''}
    </div></div>`).join('') : '<p class="empty">Nenhuma atividade neste dia.</p>';
}

/* ---------------- administração ---------------- */
async function admin() {
  const tabs = [['pessoas', ic('group') + ' Pessoas e permissões'], ['cals', ic('church') + ' Calendários'], ['tipos', ic('palette') + ' Tipos de atividade']];
  $('admTabs').innerHTML = tabs.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${S.admTab === k}">${n}</button>`).join('');
  const B = $('admBody');
  if (S.admTab === 'pessoas') {
    if (!S.membrosOk) { B.innerHTML = '<p class="empty">Carregando…</p>'; try { S.membros = await api.membros(); S.membrosOk = true; } catch (e) { B.innerHTML = `<p class="erro">${esc(msgErro(e))}</p>`; return; } if (S.view !== 'perm' || S.admTab !== 'pessoas') return; }
    const g = S.un.find(u => u.tipo === 'geral'), ds = S.un.filter(u => u.tipo === 'distrito');
    B.innerHTML = `<p class="hint">Marcar um distrito inteiro dá acesso a ele e a todas as células dele. ${DEMO ? '' : 'A pessoa precisa criar a conta no app usando o <b>mesmo e-mail</b> cadastrado aqui.'}</p>
    <div class="cards">${S.membros.map(m => {
      const eleMesmo = m.email === S.sessao?.email;
      const ck = (un, cls, dis) => `<label class="ck ${cls}"><input type="checkbox" data-pm="${esc(m.email)}" data-un="${un.id}" ${m.perms.includes(un.id) || dis ? 'checked' : ''} ${dis ? 'disabled' : ''}><span>${esc(un.nome)}${un.tipo === 'distrito' ? ' (distrito inteiro)' : ''}</span></label>`;
      return `<div class="card"><div class="top"><div><b>${esc(m.nome)}</b><div class="hint" style="margin:0">${esc(m.email)}</div></div>
        ${eleMesmo ? '<span class="tag">Você</span>' : `<button class="rm" data-rm="${esc(m.email)}">Remover</button>`}</div>
        <div class="dist"><label class="ck dis">Função:&nbsp;<select data-papel="${esc(m.email)}" ${eleMesmo ? 'disabled' : ''}><option value="editor" ${m.papel === 'editor' ? 'selected' : ''}>Editor</option><option value="admin" ${m.papel === 'admin' ? 'selected' : ''}>Administrador</option></select></label></div>
        ${m.papel === 'admin' ? '<p class="hint" style="margin-top:10px">Administrador edita todos os calendários.</p>' :
          (g ? `<div class="dist">${ck(g, 'dis', false)}</div>` : '') + ds.map(d => `<div class="dist">${ck(d, 'dis', false)}${S.un.filter(c => c.pai === d.id).map(c => ck(c, 'cel', m.perms.includes(d.id))).join('')}</div>`).join('')}
      </div>`;
    }).join('') || '<p class="empty">Nenhuma pessoa cadastrada.</p>'}</div>
    <h3>Adicionar pessoa</h3>
    <form class="row" id="fMembro"><input id="mNome" required placeholder="Nome" maxlength="80"><input id="mEmail" type="email" required placeholder="E-mail" maxlength="120"><button class="btn main">Adicionar</button></form>`;
  } else if (S.admTab === 'cals') {
    const g = S.un.find(u => u.tipo === 'geral'), ds = S.un.filter(u => u.tipo === 'distrito');
    const linha = (u, ind) => `<div class="row" style="--ind:${ind}px"><input data-nome-un="${u.id}" value="${esc(u.nome)}" maxlength="80" aria-label="Nome"><button class="btn" data-ren-un="${u.id}">Salvar nome</button>${u.tipo === 'geral' ? '' : `<button class="btn bad" data-del-un="${u.id}">Excluir</button>`}</div>`;
    B.innerHTML = `<div class="list">${g ? linha(g, 0) : ''}${ds.map(d => linha(d, 0) + S.un.filter(c => c.pai === d.id).map(c => linha(c, 32)).join('')).join('')}</div>
    <h3>Novo distrito</h3>
    <form class="row" id="fDist"><input id="novoDist" required maxlength="80" placeholder="Nome do novo distrito"><button class="btn">Criar distrito</button></form>
    <h3>Nova célula</h3>
    <form class="row" id="fCel"><input id="novaCel" required maxlength="80" placeholder="Nome da nova célula"><select id="celPai" aria-label="Distrito da célula">${ds.map(d => `<option value="${d.id}">${esc(d.nome)}</option>`).join('')}</select><button class="btn" ${ds.length ? '' : 'disabled'}>Criar célula</button></form>`;
  } else {
    B.innerHTML = `<p class="hint">Cada tipo tem uma cor. As atividades aparecem no calendário com essa cor.</p>
    <div class="list">${S.tipos.map(t => `<div class="row"><input type="color" data-cor="${t.id}" value="${esc(t.cor)}" aria-label="Cor"><input data-nome-tp="${t.id}" value="${esc(t.nome)}" maxlength="40" aria-label="Nome"><button class="btn" data-sv-tp="${t.id}">Salvar</button><button class="btn bad" data-del-tp="${t.id}">Excluir</button></div>`).join('')}</div>
    <h3>Novo tipo</h3>
    <form class="row" id="fTipoN"><input type="color" id="tCor" value="#1f5fbf" aria-label="Cor"><input id="tNome" required maxlength="40" placeholder="Nome do tipo"><button class="btn main">Criar tipo</button></form>`;
  }
}

/* Executa uma ação de administração e recarrega */
async function acao(fn, okMsg, { membros = false, base = true } = {}) {
  try { await fn(); if (okMsg) toast(okMsg); if (membros) S.membrosOk = false; if (base) await carregar({ base: true }); else render(); }
  catch (e) { toast(msgErro(e), true); }
}

/* ---------------- formulário de atividade ---------------- */
function abrirForm({ ev, data } = {}) {
  const ed = editaveis(); if (!ed.length) return;
  S.form = ev ? { id: ev.id, serie: ev.serie, dataOrig: ev.data } : null;
  $('form').reset();
  $('formErro').hidden = true;
  $('formT').textContent = ev ? 'Editar atividade' : 'Nova atividade';
  $('fUn').innerHTML = opcoesUn(ed, false);
  $('fTipo').innerHTML = S.tipos.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join('') + '<option value="">Sem tipo</option>';
  if (ev) {
    $('fTitulo').value = ev.titulo; $('fUn').value = ev.un; $('fTipo').value = ev.tipo || '';
    $('fData').value = ev.data; $('fHora').value = ev.ini; $('fFim').value = ev.fim;
    $('fLocal').value = ev.local; $('fResp').value = ev.resp; $('fDesc').value = ev.desc;
  } else {
    if (S.filtro !== 'all' && pode(S.filtro)) $('fUn').value = S.filtro;
    $('fData').value = data || S.sel; $('fHora').value = '19:00';
    $('fTipo').value = pref.ultimoTipo && S.tipos.some(t => t.id === pref.ultimoTipo) ? pref.ultimoTipo : (S.tipos[0]?.id || '');
  }
  $('repBox').hidden = !!ev;
  $('repAteL').hidden = true;
  $('serieBox').hidden = !(ev && ev.serie);
  $('salvar').disabled = false;
  $('dlg').showModal();
  $('fTitulo').focus();
}

async function enviarForm(e) {
  e.preventDefault();
  const erro = m => { $('formErro').textContent = m; $('formErro').hidden = false; };
  const n = {
    un: $('fUn').value, tipo: $('fTipo').value || null, data: $('fData').value, ini: $('fHora').value, fim: $('fFim').value,
    titulo: $('fTitulo').value.trim(), local: $('fLocal').value.trim(), resp: $('fResp').value.trim(), desc: $('fDesc').value.trim()
  };
  if (!n.titulo) return erro('Escreva o nome da atividade.');
  if (!pode(n.un)) return erro('Você não tem permissão neste calendário.');
  if (n.fim && n.fim <= n.ini) return erro('O horário de fim precisa ser depois do início.');
  $('salvar').disabled = true; $('formErro').hidden = true;
  try {
    if (S.form) {
      const { id, serie, dataOrig } = S.form;
      await api.atualizar(id, n);
      if (serie && $('fSerie').checked) {
        const { data, ...resto } = n;
        await api.atualizarSerie(serie, dataOrig, resto);
      }
      toast('Atividade atualizada.');
    } else {
      const rep = $('fRep').value;
      let datas = [n.data], serie = null;
      if (rep) {
        const ate = $('fAte').value;
        if (!ate || ate < n.data) { $('salvar').disabled = false; return erro('Escolha até quando repetir.'); }
        datas = gerarDatas(n.data, rep, ate);
        if (datas.length > 1) serie = uid();
      }
      await api.inserir(datas.map(d => ({ ...n, id: uid(), data: d, serie })));
      toast(datas.length > 1 ? `${datas.length} atividades criadas.` : 'Atividade criada.');
      pref.ultimoTipo = n.tipo; store.set('agenda-pref', { ...pref, view: S.view, off: S.off, filtro: S.filtro });
    }
    $('dlg').close();
    const d = parse(n.data); S.sel = n.data; S.ano = d.getFullYear(); S.mes = d.getMonth();
    await carregar();
  } catch (x) { erro(msgErro(x)); $('salvar').disabled = false; }
}

async function excluir(id) {
  const ev = S.ev.find(x => x.id === id); if (!ev) return;
  let r;
  if (ev.serie) {
    r = await ask('Excluir atividade repetida', `"${ev.titulo}" faz parte de uma repetição. O que deseja excluir?`, [{ t: 'Só esta', cls: 'bad' }, { t: 'Esta e as próximas', cls: 'bad' }, { t: 'Cancelar' }]);
    if (r === 2 || r < 0) return;
  } else {
    r = await ask('Excluir atividade', `Excluir "${ev.titulo}"? Não dá para desfazer.`, [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }]);
    if (r !== 0) return;
  }
  try {
    if (ev.serie && r === 1) await api.apagarSerie(ev.serie, ev.data); else await api.apagar(id);
    toast('Atividade excluída.'); await carregar();
  } catch (e) { toast(msgErro(e), true); }
}

/* ---------------- compartilhar / exportar ---------------- */
function textoEv(e) {
  const d = parse(e.data);
  return `*${e.titulo}*\n📅 ${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} · ${horario(e)}\n📍 ${e.local || 'Local a definir'}\n👤 ${e.resp || 'A definir'}\n⛪ ${U(e.un)?.nome || ''}${e.desc ? '\n' + e.desc : ''}`;
}
function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function ics(e) {
  const dt = (d, h) => d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00';
  const fim = e.fim || (() => { const [h, m] = e.ini.split(':').map(Number); return pad(Math.min(h + 1, 23)) + ':' + pad(m); })();
  const t = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Calendario de atividades//PT', 'BEGIN:VEVENT', 'UID:' + e.id + '@agenda',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART:' + dt(e.data, e.ini), 'DTEND:' + dt(e.data, fim),
    'SUMMARY:' + t(e.titulo), 'LOCATION:' + t(e.local), 'DESCRIPTION:' + t([e.resp && 'Responsável: ' + e.resp, e.desc].filter(Boolean).join('\n')), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function csv() {
  const l = listaMes();
  const c = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const linhas = [['Data', 'Dia', 'Início', 'Fim', 'Atividade', 'Tipo', 'Célula / distrito', 'Local', 'Responsável', 'Observações'].map(c).join(';')]
    .concat(l.map(e => [e.data.split('-').reverse().join('/'), DIAS[parse(e.data).getDay()], e.ini, e.fim, e.titulo, T(e.tipo).nome, U(e.un)?.nome, e.local, e.resp, e.desc].map(c).join(';')));
  baixar(`atividades-${S.ano}-${pad(S.mes + 1)}.csv`, '﻿' + linhas.join('\r\n'), 'text/csv;charset=utf-8');
}

/* ---------------- login ---------------- */
function abrirLogin(modo = 'entrar') {
  const B = $('loginBody');
  if (DEMO) {
    $('loginT').textContent = 'Entrar (demonstração)';
    B.innerHTML = `<p class="hint" style="margin:0">No app real cada pessoa entra com e-mail e senha. Aqui, escolha uma conta de exemplo.</p><div class="conta">${api.contasDemo().map(u => `<button data-demo="${esc(u.email)}"><b>${esc(u.nome)}</b><span>${esc(acesso(u))}</span></button>`).join('')}</div>`;
    if (!$('login').open) $('login').showModal();
    return;
  }
  const tabs = `<div class="tabs"><button type="button" data-lm="entrar" aria-selected="${modo === 'entrar'}">Entrar</button><button type="button" data-lm="criar" aria-selected="${modo === 'criar'}">Criar conta</button></div>`;
  if (modo === 'nova') {
    $('loginT').textContent = 'Nova senha';
    B.innerHTML = `<form id="fLogin" data-modo="nova"><label>Nova senha<input id="lSenha" type="password" required minlength="6" autocomplete="new-password"></label><p class="erro" id="lErro" hidden></p><div class="ok"><button class="btn main">Salvar senha</button></div></form>`;
  } else if (modo === 'esqueci') {
    $('loginT').textContent = 'Recuperar senha';
    B.innerHTML = `<form id="fLogin" data-modo="esqueci"><label>E-mail<input id="lEmail" type="email" required autocomplete="email"></label><p class="erro" id="lErro" hidden></p><p class="ok-msg" id="lOk" hidden></p><div class="ok"><button type="button" class="btn" data-lm="entrar">Voltar</button><button class="btn main">Enviar link</button></div></form>`;
  } else {
    $('loginT').textContent = modo === 'criar' ? 'Criar conta' : 'Entrar';
    B.innerHTML = tabs + `<form id="fLogin" data-modo="${modo}">
      ${modo === 'criar' ? '<p class="hint" style="margin:0">Use o mesmo e-mail que o administrador cadastrou para você.</p>' : ''}
      <label>E-mail<input id="lEmail" type="email" required autocomplete="email"></label>
      <label>Senha<input id="lSenha" type="password" required minlength="6" autocomplete="${modo === 'criar' ? 'new-password' : 'current-password'}"></label>
      <p class="erro" id="lErro" hidden></p><p class="ok-msg" id="lOk" hidden></p>
      <div class="ok">${modo === 'entrar' ? '<button type="button" class="linkbtn" data-lm="esqueci" style="margin-right:auto">Esqueci a senha</button>' : ''}<button class="btn main">${modo === 'criar' ? 'Criar conta' : 'Entrar'}</button></div></form>`;
  }
  if (!$('login').open) $('login').showModal();
}

async function enviarLogin(e) {
  e.preventDefault();
  const modo = e.target.dataset.modo, erro = $('lErro'), okm = $('lOk');
  erro.hidden = true; if (okm) okm.hidden = true;
  const btn = e.target.querySelector('button.main'); btn.disabled = true;
  try {
    const email = $('lEmail')?.value.trim().toLowerCase(), senha = $('lSenha')?.value;
    if (modo === 'entrar') { await api.signIn(email, senha); $('login').close(); toast('Bem-vindo!'); }
    else if (modo === 'criar') {
      const logou = await api.signUp(email, senha);
      if (logou) { $('login').close(); toast('Conta criada.'); }
      else { okm.textContent = 'Conta criada! Confirme seu e-mail pelo link que enviamos e depois entre.'; okm.hidden = false; }
    } else if (modo === 'esqueci') { await api.reset(email); okm.textContent = 'Se este e-mail tiver conta, enviamos um link para criar nova senha.'; okm.hidden = false; }
    else if (modo === 'nova') { await api.novaSenha(senha); $('login').close(); toast('Senha alterada.'); }
  } catch (x) { erro.textContent = msgErro(x); erro.hidden = false; }
  btn.disabled = false;
}

async function aposAuth() {
  await carregarEu();
  S.membrosOk = false;
  render();
}

/* ---------------- eventos ---------------- */
function bind() {
  $('views').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { S.view = b.dataset.v; salvarPref(); render(); window.scrollTo({ top: 0 }); } };
  $('unidade').onchange = e => { S.filtro = e.target.value; salvarPref(); render(); };
  const mudaMes = n => { const d = new Date(S.ano, S.mes + n, 1); S.ano = d.getFullYear(); S.mes = d.getMonth(); carregar(); };
  $('prev').onclick = () => mudaMes(-1);
  $('next').onclick = () => mudaMes(1);
  $('hoje').onclick = () => { const t = new Date(); S.ano = t.getFullYear(); S.mes = t.getMonth(); carregar(); };
  $('legend').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const k = b.dataset.t; S.off = S.off.includes(k) ? S.off.filter(x => x !== k) : [...S.off, k]; salvarPref(); render(); };
  $('grid').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
  $('linhas').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
  $('prox').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
  $('status').onclick = e => { if (e.target.id === 'tentar') carregar({ base: true }); };
  $('fechar').onclick = () => $('dia').close();
  for (const d of ['dia', 'login', 'dlg']) $(d).addEventListener('click', e => { if (e.target === $(d)) $(d).close(); });
  $('loginX').onclick = () => $('login').close();
  $('novoDia').onclick = () => { $('dia').close(); abrirForm({ data: S.sel }); };
  $('novo').onclick = () => abrirForm();
  $('imprimir').onclick = () => window.print();
  $('csv').onclick = csv;
  $('busca').oninput = e => { S.busca = e.target.value; lista(); };
  $('cancelar').onclick = () => $('dlg').close();
  $('form').onsubmit = enviarForm;
  $('fRep').onchange = e => {
    $('repAteL').hidden = !e.target.value;
    if (e.target.value && !$('fAte').value) { const d = parse($('fData').value || S.sel); d.setMonth(d.getMonth() + 3); $('fAte').value = key(d); }
  };
  $('detail').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.dataset.edit || b.dataset.del || b.dataset.share || b.dataset.ics;
    const ev = S.ev.find(x => x.id === id); if (!ev) return;
    if (b.dataset.edit) { $('dia').close(); abrirForm({ ev }); }
    else if (b.dataset.del) excluir(id);
    else if (b.dataset.share) window.open('https://wa.me/?text=' + encodeURIComponent(textoEv(ev)), '_blank', 'noopener');
    else if (b.dataset.ics) baixar(ev.titulo.replace(/[^\w\-]+/g, '_').slice(0, 40) + '.ics', ics(ev), 'text/calendar;charset=utf-8');
  };
  $('tema').onclick = () => {
    const atual = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
    const novo = atual === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = novo; store.set('agenda-tema', novo);
  };

  $('entrar').onclick = () => abrirLogin('entrar');
  $('sair').onclick = async () => { await api.signOut(); if (DEMO) await aposAuth(); };
  $('login').addEventListener('click', async e => {
    const lm = e.target.closest('[data-lm]'); if (lm) return abrirLogin(lm.dataset.lm);
    const dm = e.target.closest('[data-demo]');
    if (dm) { await api.entrarDemo(dm.dataset.demo); $('login').close(); await aposAuth(); }
  });
  $('loginBody').addEventListener('submit', enviarLogin);

  /* administração */
  $('permView').addEventListener('click', async e => {
    const t = e.target.closest('[data-tab]'); if (t) { S.admTab = t.dataset.tab; S.membrosOk = false; return admin(); }
    const rm = e.target.closest('[data-rm]');
    if (rm) { const m = S.membros.find(x => x.email === rm.dataset.rm); if ((await ask('Remover pessoa', `Remover ${m?.nome || ''}? Ela perde o acesso de edição.`, [{ t: 'Remover', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delMembro(rm.dataset.rm), 'Pessoa removida.', { membros: true, base: false }); return; }
    const rn = e.target.closest('[data-ren-un]');
    if (rn) { const v = document.querySelector(`[data-nome-un="${rn.dataset.renUn}"]`).value.trim(); if (v) acao(() => api.renUn(rn.dataset.renUn, v), 'Nome salvo.'); return; }
    const du = e.target.closest('[data-del-un]');
    if (du) { const u = U(du.dataset.delUn); if ((await ask('Excluir calendário', `Excluir "${u?.nome}" e TODAS as atividades dele? Não dá para desfazer.`, [{ t: 'Excluir tudo', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delUn(du.dataset.delUn), 'Calendário excluído.', { membros: true }); return; }
    const st = e.target.closest('[data-sv-tp]');
    if (st) { const id = st.dataset.svTp, nome = document.querySelector(`[data-nome-tp="${id}"]`).value.trim(), cor = document.querySelector(`[data-cor="${id}"]`).value; if (nome) acao(() => api.updTipo(id, nome, cor), 'Tipo salvo.'); return; }
    const dt = e.target.closest('[data-del-tp]');
    if (dt) { if ((await ask('Excluir tipo', 'As atividades desse tipo ficam "Sem tipo". Continuar?', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delTipo(dt.dataset.delTp), 'Tipo excluído.'); }
  });
  $('permView').addEventListener('change', e => {
    const c = e.target;
    if (c.dataset.pm) {
      const m = S.membros.find(x => x.email === c.dataset.pm), un = U(c.dataset.un);
      acao(async () => {
        await api.setPerm(m.email, un.id, c.checked);
        if (c.checked && un.tipo === 'distrito') for (const f of S.un.filter(x => x.pai === un.id)) if (m.perms.includes(f.id)) await api.setPerm(m.email, f.id, false);
      }, null, { membros: true, base: false }).then(() => { if (S.view === 'perm') admin(); });
    } else if (c.dataset.papel) acao(() => api.setPapel(c.dataset.papel, c.value), 'Função alterada.', { membros: true, base: false }).then(() => admin());
  });
  $('permView').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.id, v = id => $(id)?.value.trim();
    if (f === 'fMembro') acao(() => api.addMembro(v('mEmail').toLowerCase(), v('mNome'), 'editor'), 'Pessoa adicionada.', { membros: true, base: false }).then(() => admin());
    else if (f === 'fDist') acao(() => api.addUn(v('novoDist'), 'distrito', null), 'Distrito criado.');
    else if (f === 'fCel') acao(() => api.addUn(v('novaCel'), 'celula', $('celPai').value), 'Célula criada.');
    else if (f === 'fTipoN') acao(() => api.addTipo(v('tNome'), $('tCor').value), 'Tipo criado.');
  });

  addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea,dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (S.view === 'cal' || S.view === 'list') { if (e.key === 'ArrowLeft') $('prev').click(); else if (e.key === 'ArrowRight') $('next').click(); }
  });
  addEventListener('online', () => carregar({ base: true }));
}

/* ---------------- início ---------------- */
async function iniciar() {
  const tema = store.get('agenda-tema', null);
  if (tema) document.documentElement.dataset.theme = tema;
  bind();
  render();
  if (!DEMO) {
    api.onAuth(async (ev, s) => {
      if (ev === 'PASSWORD_RECOVERY') { await aposAuth(); abrirLogin('nova'); return; }
      if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') {
        const mudou = (s?.email || null) !== (S.sessao?.email || null);
        if (mudou) setTimeout(aposAuth, 0);
      }
    });
    api.assinar(() => carregar({ base: true }));
  }
  await carregarEu();
  await carregar({ base: true });
}
iniciar();
})();
