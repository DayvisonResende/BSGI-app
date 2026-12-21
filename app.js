/* Nittei — calendário de atividades — HTML + CSS + JS + Supabase
   Se config.js não estiver preenchido (ou a URL tiver ?demo), roda em modo demonstração (localStorage). */
(() => {
'use strict';

const cfg = window.APP_CONFIG || {};
const DEMO = !cfg.SUPABASE_URL || /COLE_AQUI/.test(cfg.SUPABASE_URL) || !window.supabase || /[?&]demo\b/.test(location.search);

/* ---------------- utilidades ---------------- */
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const MES3 = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const DIAS_LONGO = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
const MODAL = { presencial: 'Presencial', online: 'Online', hibrido: 'Presencial e online' };
const pad = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const addDias = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return key(d); };
const difDias = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const fmtBR = s => s.split('-').reverse().join('/');
const fmtCurto = s => { const [, m, d] = s.split('-'); return d + '/' + m; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = i => document.getElementById(i);
const ic = n => `<span class="material-symbols-outlined" aria-hidden="true">${n}</span>`;
const inf = k => `<button type="button" class="info" data-ajuda="${k}" aria-label="O que é isto?" title="O que é isto?">${ic('info')}</button>`;
const AJUDA = {
  filtros: ['Como escolher o calendário', 'Escolha de quem é o calendário que você quer ver.\n\n• Cada calendário mostra as atividades dele e também as das unidades acima dele (ex.: o que a coordenação decidiu para todos).\n• "Incluir também as unidades abaixo" mostra ainda as atividades das unidades que estão dentro dele.\n• "Divisões" mostra só o que é de uma divisão (ex.: JS). Atividades sem divisão aparecem sempre.'],
  calendario: ['Como ler o calendário', 'Toque em um dia para ver as atividades dele (e criar uma nova, se você tiver permissão).\n\n• Barra colorida no dia = período (ex.: recesso, semana da juventude) ou feriado.\n• Estrela = data comemorativa daquele dia.\n• Atividades de vários dias aparecem em todos os dias.\n• Use as setas (ou ← →) para trocar de mês.'],
  legenda: ['Cores das atividades', 'Cada cor é um tipo de atividade. Toque em uma cor para esconder ou mostrar aquele tipo.\n\nO administrador cria e muda os tipos em Admin → Tipos e divisões.'],
  orientacoes: ['Orientações do mês', 'Avisos que valem para o mês inteiro (ex.: "Realizar reunião para convidados").\n\nQuem tem permissão cadastra em Marcos → Orientações do mês.'],
  f_unidade: ['Calendário da atividade', 'Escolha de qual calendário é a atividade.\n\nEla aparece nesse calendário e em todos os que estão abaixo dele (ex.: uma atividade da regional aparece também nos distritos dela).\n\nVocê só vê as unidades que a administração liberou para você.'],
  f_tipo: ['Tipo', 'Define a cor da atividade no calendário (ex.: Celebração, Reunião).'],
  f_divisoes: ['Divisões', 'Marque a quem se destina a atividade (ex.: DF, JS). Pode marcar mais de uma.\n\nSe não marcar nenhuma, vale para todos.'],
  f_data: ['Data', 'Dia em que a atividade começa.'],
  f_termina: ['Termina em', 'Preencha só se a atividade durar mais de um dia (ex.: retiro de sexta a domingo). Ela aparece em todos os dias do período.\n\nDeixe em branco se for de um dia só.'],
  f_horario: ['Horário', '• Com horário: informe o início (e o fim, se quiser).\n• Dia inteiro: sem horário, vale o dia todo (ex.: "Dia dos Grupos Horizontais").\n• Horário a definir: a atividade já existe, mas o horário ainda não foi decidido.'],
  f_modal: ['Modalidade', 'Se a atividade é presencial, online ou nos dois formatos. Aparece junto do local.'],
  f_realiza: ['Quem realiza', 'Use quando a atividade é definida por um nível e cada unidade faz a sua (ex.: "Cada RM, por polo").'],
  f_repetir: ['Repetir', 'Cria várias atividades de uma vez.\n\n• "Toda semana" e "a cada 2 semanas" seguem o intervalo de dias.\n• "Todo mês, no dia 17" segue o número do dia.\n• "Todo mês, na 3ª quarta-feira" segue o dia da semana.\n\nEscolha até quando repetir. Depois, ao editar uma delas, dá para aplicar a mudança nas próximas.'],
  f_serie: ['Aplicar às próximas', 'Aplica horário, local, responsável etc. às próximas atividades desta mesma repetição. A data de cada uma não muda.'],
  m_periodos: ['Períodos e feriados', 'Faixa colorida que cobre vários dias do calendário, como Recesso, Semana da Juventude ou Carnaval. Feriados aparecem em amarelo.\n\nOs que mudam de data a cada ano (Carnaval, Páscoa...) precisam ser cadastrados todo ano aqui.'],
  m_anuais: ['Datas anuais', 'Datas que se repetem todo ano (aniversários, fundações, feriados fixos). Cadastre uma vez só: aparecem em todos os anos, com uma estrela no dia.'],
  m_orient: ['Orientações do mês', 'Textos que aparecem numa caixa no topo do mês (ex.: "Movimento de visitas"). Podem valer de um mês até outro (ex.: de janeiro a março).'],
  m_vale: ['Vale para', 'Escolha para quais calendários o item vale. Ele aparece também nos calendários abaixo.\n\n"Todos os calendários" só o administrador pode escolher.'],
  a_funcoes: ['Funções das pessoas', '• DEV: conta de manutenção do sistema, invisível para os demais.\n• Administrador: faz tudo, cadastra pessoas e cuida da estrutura.\n• Manutenção: edita atividades e marcos só das unidades marcadas para a pessoa e de tudo que está dentro delas.\n\nMarcar uma unidade libera ela e tudo que está dentro dela.'],
  a_convite: ['Como cadastrar uma pessoa', '1) Preencha nome, e-mail e função.\n2) Envie o convite (botões Copiar ou WhatsApp).\n3) A pessoa abre o link, escolhe a própria senha e entra com o mesmo e-mail.\n\nO convite vale 7 dias e só funciona uma vez. Se vencer, gere um novo código.'],
  a_niveis: ['Níveis', 'São os nomes dos degraus da organização (ex.: Sede, Distrito, Bloco). Servem para identificar cada unidade; quem fica dentro de quem é definido em Calendários.'],
  a_unidades: ['Calendários (unidades)', 'Cada unidade é um calendário. Em "dentro de", escolha em qual unidade ela fica.\n\nQuem está embaixo enxerga também as atividades das unidades acima.\n\nExcluir uma unidade apaga as atividades dela, e só é possível se não houver unidades dentro dela.'],
  a_tipos: ['Tipos de atividade', 'Categoria da atividade com uma cor (ex.: Celebração, Reunião). Aparece na legenda do calendário.'],
  a_divisoes: ['Divisões', 'Etiquetas de público (ex.: DF, DS, JS). Uma atividade pode ter várias; sem nenhuma, vale para todos. Quem vê o calendário pode filtrar por divisão.'],
  paleta: ['Paleta de cores', 'Cores padronizadas para o calendário ficar uniforme. A cor escolhida aparece nas faixas de período, nos tipos de atividade e nas etiquetas das divisões.\n\nSe um item antigo tiver uma cor fora da paleta, ela aparece como "Cor atual" até você escolher uma da paleta.'],
  login_convite: ['Código do convite', 'O código veio na mensagem de convite que o administrador enviou. Use o mesmo e-mail que ele cadastrou.\n\nVale 7 dias e só pode ser usado uma vez.']
};
function abrirAjuda(k) {
  const [t, d] = AJUDA[k] || ['Ajuda', ''];
  $('ajudaT').textContent = t; $('ajudaD').textContent = d;
  if (!$('ajuda').open) $('ajuda').showModal();
  $('ajudaOk').focus();
}
/* Paleta padrão de cores (use sempre estas, para o calendário ficar uniforme) */
const PALETA = [['Azul', '#1f5fbf'], ['Azul-céu', '#0ea5e9'], ['Turquesa', '#0d9488'], ['Verde', '#2e7d32'], ['Lima', '#84cc16'], ['Amarelo', '#ffe600'], ['Dourado', '#f2b300'], ['Âmbar', '#fbbf24'],
  ['Laranja', '#d35400'], ['Vermelho', '#c0392b'], ['Rosa', '#db2777'], ['Roxo', '#7b3fb2'], ['Mostarda', '#8a6d00'], ['Cinza', '#6b7280'], ['Grafite', '#4b5563'], ['Cinza-claro', '#cbd5e1']];
const corTxt = c => { const n = parseInt(c.slice(1), 16); return ((0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255) > 0.62 ? '#1d1600' : '#fff'; };
function paletaHtml(name, valor) {
  valor = (valor || '').toLowerCase();
  const lista = !valor || PALETA.some(([, c]) => c === valor) ? PALETA : [...PALETA, ['Cor atual (fora da paleta)', valor]];
  const sel = valor || PALETA[0][1];
  return lista.map(([n, c]) => `<label class="pal"><input type="radio" name="${name}" value="${c}" aria-label="${n}" ${c === sel ? 'checked' : ''}><span style="background:${c};--ck:${corTxt(c)}" title="${n}"></span></label>`).join('');
}
const setPaleta = (el, valor) => { el.innerHTML = paletaHtml(el.id || 'pal', valor); };
const getPaleta = el => el?.querySelector('input:checked')?.value || PALETA[0][1];
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now() + Math.random().toString(16).slice(2));
const hojeK = () => key(new Date());
const gerarConvite = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(8))].map(x => A[x % 32]).join(''); };
const expiraEm = () => new Date(Date.now() + 7 * 864e5).toISOString();
const fmtConvite = c => (c || '').length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : (c || '');
const conviteAtivo = m => !!m.convite && (!m.expira || new Date(m.expira) > new Date());
const linkConvite = c => location.href.split('#')[0].split('?')[0] + '?convite=' + c;
const msgConvite = m => `Olá, ${m.nome}! Você foi cadastrado(a) no ${cfg.NOME || 'Nittei'}.\nPara criar a sua conta, abra: ${linkConvite(m.convite)}\nUse este e-mail: ${m.email}\nCódigo do convite: ${fmtConvite(m.convite)} (vale 7 dias).`;
const hh = h => (h || '').replace(':00', 'h').replace(':', 'h');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const sk = e => e.hs === 'definido' ? (e.ini || '00:00') : e.hs === 'dia_inteiro' ? '00:00' : '99:99';
const cmp = (a, b) => (a.data + sk(a)).localeCompare(b.data + sk(b)) || a.titulo.localeCompare(b.titulo);
const fimDe = e => e.ate || e.data;
const cobre = (e, k) => e.data <= k && fimDe(e) >= k;
const horario = e => e.hs === 'dia_inteiro' ? 'Dia inteiro' : e.hs === 'a_definir' ? 'Horário a definir' : e.ini + (e.fim ? '–' + e.fim : '');
const txt = cor => { const n = parseInt(cor.slice(1), 16); const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l > 0.62 ? '#1d1600' : '#fff'; };
const setOpts = (el, html) => {
  if (el.dataset.sig === html) return;
  const v = el.value; el.innerHTML = html; el.dataset.sig = html;
  if ([...el.options].some(o => o.value === v)) el.value = v;
};

function msgErro(e) {
  const m = (e && (e.message || e.error_description)) || String(e);
  if (/row-level security|permission denied|violates row/i.test(m)) return 'Você não tem permissão para fazer isso.';
  if (/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/already registered|duplicate key/i.test(m)) return 'Este item já existe.';
  if (/Password should be/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/Email not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link que enviamos e tente de novo.';
  if (/Signups not allowed|signup.*disabled/i.test(m)) return 'Cadastro desativado. Peça ao administrador para criar a sua conta.';
  if (/Database error (saving|creating) new user|Convite inv/i.test(m)) return 'Não foi possível criar a conta. Confira o e-mail e o código do convite (vale 7 dias e só pode ser usado uma vez) ou peça um novo ao administrador.';
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com a internet.';
  if (/foreign key|referenced/i.test(m)) return 'Não dá para apagar: ainda existem itens ligados a isto.';
  if (/ciclo/i.test(m)) return 'Uma unidade não pode ficar dentro dela mesma.';
  if (/does not exist|schema cache|Could not find/i.test(m)) return 'O banco ainda não foi atualizado. Rode o arquivo supabase/schema.sql no SQL Editor do Supabase.';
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
function infoNth(s) {
  const d = parse(s), ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return { w: d.getDay(), n: Math.ceil(d.getDate() / 7), ultima: d.getDate() + 7 > ult };
}
function dataNth(ano, mes, w, n, ultima) {
  if (ultima) { const u = new Date(ano, mes + 1, 0); u.setDate(u.getDate() - ((u.getDay() - w + 7) % 7)); return u; }
  const p = new Date(ano, mes, 1); p.setDate(1 + ((w - p.getDay() + 7) % 7) + (n - 1) * 7); return p;
}
function opcoesRep(data) {
  const d = parse(data || hojeK()), { w, n, ultima } = infoNth(key(d));
  let h = '<option value="">Não repetir</option><option value="7">Toda semana</option><option value="14">A cada 2 semanas</option>';
  h += `<option value="m">Todo mês, no dia ${d.getDate()}</option>`;
  if (n <= 4) h += `<option value="n">Todo mês, na ${n}ª ${DIAS_LONGO[w]}</option>`;
  if (ultima) h += `<option value="u">Todo mês, na última ${DIAS_LONGO[w]}</option>`;
  return h;
}
function gerarDatas(inicio, rep, ate) {
  const out = [inicio];
  if (!rep) return out;
  const base = parse(inicio), fim = parse(ate), { w, n } = infoNth(inicio);
  for (let i = 1; i < 104; i++) {
    let d;
    if (rep === 'm') {
      d = new Date(base.getFullYear(), base.getMonth() + i, 1);
      const ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(base.getDate(), ult));
    } else if (rep === 'n' || rep === 'u') {
      d = dataNth(base.getFullYear(), base.getMonth() + i, w, n, rep === 'u');
    } else { d = new Date(base); d.setDate(base.getDate() + i * Number(rep)); }
    if (d > fim) break;
    out.push(key(d));
  }
  return out;
}

/* ---------------- camada de dados ---------------- */
const dbToApp = r => ({
  id: r.id, un: r.unidade_id, tipo: r.tipo_id, titulo: r.titulo, data: r.data, ate: r.data_fim || null,
  hs: r.hora_status || 'definido', ini: (r.hora_inicio || '').slice(0, 5), fim: (r.hora_fim || '').slice(0, 5),
  local: r.local || '', resp: r.responsavel || '', desc: r.descricao || '', serie: r.serie_id || null,
  modal: r.modalidade || '', real: r.realizacao || '', divs: r.divisoes || []
});
const appToDb = e => ({
  unidade_id: e.un, tipo_id: e.tipo || null, titulo: e.titulo, data: e.data, data_fim: e.ate || null,
  hora_status: e.hs, hora_inicio: e.hs === 'definido' ? e.ini : null, hora_fim: e.hs === 'definido' ? (e.fim || null) : null,
  local: e.local || null, responsavel: e.resp || null, descricao: e.desc || null, serie_id: e.serie || null,
  modalidade: e.modal || null, realizacao: e.real || null, divisoes: e.divs || []
});
const patchDb = p => {
  const m = { un: 'unidade_id', tipo: 'tipo_id', titulo: 'titulo', data: 'data', ate: 'data_fim', hs: 'hora_status', ini: 'hora_inicio', fim: 'hora_fim',
    local: 'local', resp: 'responsavel', desc: 'descricao', modal: 'modalidade', real: 'realizacao', divs: 'divisoes' };
  const o = {};
  for (const k in p) o[m[k]] = (p[k] === '' ? null : p[k]);
  return o;
};

function sbApi() {
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const ok = r => { if (r.error) throw r.error; return r.data; };
  const ins = (t, o) => sb.from(t).insert(o).then(ok);
  const upd = (t, id, o) => sb.from(t).update(o).eq('id', id).then(ok);
  const del = (t, id) => sb.from(t).delete().eq('id', id).then(ok);
  return {
    demo: false,
    async base() {
      const [un, niv, tipos, divs] = await Promise.all([
        sb.from('unidades').select('*').order('ordem').order('nome').then(ok),
        sb.from('niveis').select('*').order('ordem').order('nome').then(ok),
        sb.from('tipos').select('*').order('ordem').order('nome').then(ok),
        sb.from('divisoes').select('*').order('ordem').order('sigla').then(ok)
      ]);
      return {
        un: un.map(u => ({ id: u.id, nome: u.nome, nivel: u.nivel_id, pai: u.pai_id })),
        niveis: niv.map(n => ({ id: n.id, nome: n.nome })),
        tipos: tipos.map(t => ({ id: t.id, nome: t.nome, cor: t.cor })),
        divs: divs.map(d => ({ id: d.id, sigla: d.sigla, nome: d.nome || '', cor: d.cor }))
      };
    },
    async eventos(de, ate) {
      const out = []; const P = 1000;
      for (let from = 0; ; from += P) {
        const r = ok(await sb.from('atividades').select('*').lte('data', ate).or(`data.gte.${de},data_fim.gte.${de}`).order('data').order('hora_inicio').range(from, from + P - 1));
        out.push(...r);
        if (r.length < P) break;
      }
      return out.map(dbToApp);
    },
    async marcos(de, ate) {
      const [p, c, o] = await Promise.all([
        sb.from('periodos').select('*').lte('data_ini', ate).gte('data_fim', de).order('data_ini').then(ok),
        sb.from('comemorativas').select('*').order('mes').order('dia').then(ok),
        sb.from('orientacoes').select('*').gte('ano', +de.slice(0, 4)).lte('ano', +ate.slice(0, 4)).order('ordem').order('created_at').then(ok)
      ]);
      return {
        periodos: p.map(x => ({ id: x.id, un: x.unidade_id, titulo: x.titulo, cat: x.categoria, ini: x.data_ini, fim: x.data_fim, cor: x.cor })),
        com: c.map(x => ({ id: x.id, un: x.unidade_id, mes: x.mes, dia: x.dia, titulo: x.titulo, cat: x.categoria })),
        ori: o.map(x => ({ id: x.id, un: x.unidade_id, texto: x.texto, ano: x.ano, mi: x.mes_ini, mf: x.mes_fim }))
      };
    },
    async session() { const { data } = await sb.auth.getSession(); return data.session ? { email: data.session.user.email.toLowerCase() } : null; },
    onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s ? { email: s.user.email.toLowerCase() } : null)); },
    async signIn(email, senha) { ok(await sb.auth.signInWithPassword({ email, password: senha })); },
    async signUp(email, senha, convite) {
      const d = ok(await sb.auth.signUp({ email, password: senha, options: { data: { convite }, emailRedirectTo: location.href.split('#')[0] } }));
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
      const [m, p, c] = await Promise.all([sb.from('membros').select('*').order('nome').then(ok), sb.from('permissoes').select('*').then(ok), sb.rpc('membros_com_conta').then(ok)]);
      const contas = new Set((c || []).map(x => typeof x === 'string' ? x : Object.values(x)[0]));
      return m.map(x => ({ email: x.email, nome: x.nome, papel: x.papel, perms: p.filter(y => y.email === x.email).map(y => y.unidade_id), conta: contas.has(x.email), convite: x.convite || null, expira: x.convite_expira || null }));
    },
    async addMembro(email, nome, papel, convite, expira) { ok(await sb.from('membros').insert({ email, nome, papel, convite, convite_expira: expira })); },
    async novoConvite(email, convite, expira) { ok(await sb.from('membros').update({ convite, convite_expira: expira }).eq('email', email)); },
    async setPapel(email, papel) { ok(await sb.from('membros').update({ papel }).eq('email', email)); },
    async delMembro(email) { ok(await sb.from('membros').delete().eq('email', email)); },
    async setPerm(email, unidade, on) {
      if (on) ok(await sb.from('permissoes').upsert({ email, unidade_id: unidade }));
      else ok(await sb.from('permissoes').delete().eq('email', email).eq('unidade_id', unidade));
    },
    addUn: (nome, nivel, pai) => ins('unidades', { nome, nivel_id: nivel || null, pai_id: pai || null }),
    updUn: (id, o) => upd('unidades', id, { nome: o.nome, nivel_id: o.nivel || null, pai_id: o.pai || null }),
    delUn: id => del('unidades', id),
    addNivel: (nome, ordem) => ins('niveis', { nome, ordem }),
    renNivel: (id, nome) => upd('niveis', id, { nome }),
    delNivel: id => del('niveis', id),
    addDiv: (sigla, nome, cor) => ins('divisoes', { sigla, nome: nome || null, cor }),
    updDiv: (id, sigla, nome, cor) => upd('divisoes', id, { sigla, nome: nome || null, cor }),
    delDiv: id => del('divisoes', id),
    addTipo: (nome, cor) => ins('tipos', { nome, cor }),
    updTipo: (id, nome, cor) => upd('tipos', id, { nome, cor }),
    delTipo: id => del('tipos', id),
    addPeriodo: p => ins('periodos', { unidade_id: p.un, titulo: p.titulo, categoria: p.cat, data_ini: p.ini, data_fim: p.fim, cor: p.cor }),
    updPeriodo: (id, p) => upd('periodos', id, { unidade_id: p.un, titulo: p.titulo, categoria: p.cat, data_ini: p.ini, data_fim: p.fim, cor: p.cor }),
    delPeriodo: id => del('periodos', id),
    addCom: c => ins('comemorativas', { unidade_id: c.un, mes: c.mes, dia: c.dia, titulo: c.titulo, categoria: c.cat }),
    updCom: (id, c) => upd('comemorativas', id, { unidade_id: c.un, mes: c.mes, dia: c.dia, titulo: c.titulo, categoria: c.cat }),
    delCom: id => del('comemorativas', id),
    addOri: o => ins('orientacoes', { unidade_id: o.un, texto: o.texto, ano: o.ano, mes_ini: o.mi, mes_fim: o.mf }),
    updOri: (id, o) => upd('orientacoes', id, { unidade_id: o.un, texto: o.texto, mes_ini: o.mi, mes_fim: o.mf }),
    delOri: id => del('orientacoes', id),
    assinar(cb) {
      let t;
      const f = () => { clearTimeout(t); t = setTimeout(cb, 400); };
      let ch = sb.channel('agenda');
      for (const tb of ['atividades', 'unidades', 'niveis', 'tipos', 'divisoes', 'periodos', 'comemorativas', 'orientacoes'])
        ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: tb }, f);
      ch.subscribe();
    }
  };
}

/* Modo demonstração: mesma interface, dados no navegador */
function demoApi() {
  const K = 'agenda-demo-v3';
  const exemplo = () => {
    const un = [
      { id: 'sede', nome: 'Sede', nivel: 'n0', pai: null },
      { id: 'd1', nome: 'Distrito Norte', nivel: 'n1', pai: 'sede' },
      { id: 'c1', nome: 'Célula Esperança', nivel: 'n2', pai: 'd1' },
      { id: 'c2', nome: 'Célula Vida Nova', nivel: 'n2', pai: 'd1' },
      { id: 'd2', nome: 'Distrito Sul', nivel: 'n1', pai: 'sede' },
      { id: 'c3', nome: 'Célula Fé', nivel: 'n2', pai: 'd2' },
      { id: 'c4', nome: 'Célula Graça', nivel: 'n2', pai: 'd2' }
    ];
    const niveis = [{ id: 'n0', nome: 'Sede' }, { id: 'n1', nome: 'Distrito' }, { id: 'n2', nome: 'Célula' }];
    const tipos = [
      { id: 'culto', nome: 'Celebração', cor: '#1f5fbf' }, { id: 'oracao', nome: 'Oração', cor: '#7b3fb2' },
      { id: 'estudo', nome: 'Estudo', cor: '#2e7d32' }, { id: 'jovens', nome: 'Jovens', cor: '#d35400' },
      { id: 'social', nome: 'Ação social', cor: '#c0392b' }, { id: 'festa', nome: 'Festa / Evento', cor: '#8a6d00' },
      { id: 'reuniao', nome: 'Reunião', cor: '#4b5563' }
    ];
    const divs = [{ id: 'dv1', sigla: 'DF', nome: 'Divisão Feminina', cor: '#c2185b' }, { id: 'dv2', sigla: 'DS', nome: 'Divisão dos Senhores', cor: '#1565c0' }, { id: 'dv3', sigla: 'JS', nome: 'Juventude', cor: '#ef6c00' }];
    const membros = [
      { email: 'pr.marcos@demo', nome: 'Pr. Marcos', papel: 'admin', perms: [] },
      { email: 'ana@demo', nome: 'Ana Souza', papel: 'editor', perms: ['c1'] },
      { email: 'joao@demo', nome: 'João Pereira', papel: 'editor', perms: ['d1'] }
    ];
    const ev = [];
    const add = (un, data, ini, titulo, tipo, local, resp, fim = '', extra = {}) => ev.push({ id: uid(), un, data, ate: null, hs: ini ? 'definido' : 'dia_inteiro', ini: ini || '', fim, titulo, tipo, local, resp, desc: '', serie: null, modal: '', real: '', divs: [], ...extra });
    const t = new Date(), a = new Date(t.getFullYear(), t.getMonth() - 1, 1), b = new Date(t.getFullYear(), t.getMonth() + 4, 0);
    const cel = { c1: [2, 'Casa da família Souza', 'Ana Souza'], c2: [3, 'Casa do irmão Tiago', 'Tiago Alves'], c3: [4, 'Casa da irmã Rute', 'Rute Melo'], c4: [5, 'Casa da família Lima', 'Carla Lima'] };
    for (const d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
      const k = key(d), w = d.getDay(), n = d.getDate();
      if (w === 0) { add('sede', k, '09:00', 'Celebração da manhã', 'culto', 'Templo principal', 'Pe. Antônio', '10:30'); add('sede', k, '19:00', 'Celebração da noite', 'culto', 'Templo principal', 'Pr. Marcos', '20:30'); }
      if (w === 0 && n >= 15 && n <= 21) add('sede', k, '', 'Dia dos Grupos Horizontais', 'reuniao', '', '');
      if (w === 3) add('sede', k, '19:30', 'Grupo de oração', 'oracao', 'Capela', 'Dona Cida', '', { divs: ['dv1'] });
      if (w === 6) add('sede', k, '17:00', 'Encontro de jovens', 'jovens', 'Salão de festas', 'Júlia e Rafael', '', { divs: ['dv3'] });
      for (const [c, [wd, loc, r]] of Object.entries(cel)) if (w === wd) add(c, k, '20:00', 'Reunião da célula', 'estudo', loc, r);
      if (w === 6 && n <= 7) add('d1', k, '08:30', 'Distribuição de cestas básicas', 'social', 'Pátio do Distrito Norte', 'João Pereira');
      if (w === 1 && n <= 7) add('d1', k, '19:30', 'Reunião de líderes do distrito', 'reuniao', 'Sala 1', 'João Pereira', '', { modal: 'online' });
    }
    const r = new Date(t.getFullYear(), t.getMonth() + 1, 19);
    add('d2', key(r), '', 'Retiro do Distrito Sul', 'jovens', 'Chácara Esperança', 'Carla Lima', '', { ate: addDias(key(r), 2), hs: 'dia_inteiro' });
    add('sede', key(new Date(t.getFullYear(), t.getMonth(), Math.min(t.getDate() + 3, 28))), '', 'Gongyokai (horário a definir)', 'oracao', 'Templo principal', 'Pr. Marcos', '', { hs: 'a_definir' });
    const y = t.getFullYear();
    const periodos = [
      { id: uid(), un: null, titulo: 'Semana da Juventude Soka', cat: 'periodo', ini: key(new Date(y, t.getMonth() + 1, 10)), fim: key(new Date(y, t.getMonth() + 1, 16)), cor: '#fbbf24' },
      { id: uid(), un: 'd1', titulo: 'Semana de organização de base', cat: 'periodo', ini: key(new Date(y, t.getMonth() + 1, 17)), fim: key(new Date(y, t.getMonth() + 1, 23)), cor: '#cbd5e1' },
      { id: uid(), un: null, titulo: 'Recesso de atividades', cat: 'periodo', ini: key(new Date(y, 11, 20)), fim: key(new Date(y, 11, 31)), cor: '#ffe600' }
    ];
    const com = [
      [1, 1, 'Confraternização Universal', 'feriado'], [4, 21, 'Dia do Tiradentes / Dia da Família', 'feriado'], [5, 1, 'Dia do Trabalho / Dia da Família', 'feriado'],
      [9, 7, 'Dia da Independência do Brasil / Dia da Família', 'feriado'], [10, 12, 'Dia da Nossa Sra. Aparecida / Dia da Família', 'feriado'],
      [11, 2, 'Dia de Finados / Dia da Família', 'feriado'], [11, 15, 'Dia da Proclamação da República / Dia da Família', 'feriado'], [12, 25, 'Natal', 'feriado'],
      [t.getMonth() + 1, Math.min(t.getDate() + 5, 28), 'Fundação da comunidade (exemplo)', 'comemorativa']
    ].map(([mes, dia, titulo, cat]) => ({ id: uid(), un: null, mes, dia, titulo, cat }));
    const ori = [
      { id: uid(), un: null, texto: 'Realizar reunião para convidados e agendar entrevista', ano: y, mi: 1, mf: 12 },
      { id: uid(), un: 'd1', texto: 'Movimento de visitas no distrito', ano: y, mi: Math.max(1, t.getMonth() + 1 - 1), mf: Math.min(12, t.getMonth() + 1 + 1) }
    ];
    return { un, niveis, tipos, divs, membros, ev, periodos, com, ori, sessao: null };
  };
  let D = store.get(K, null) || exemplo();
  const save = () => store.set(K, D);
  const cp = x => JSON.parse(JSON.stringify(x));
  const em = e => D.membros.find(m => m.email === e);
  return {
    demo: true,
    async base() { return cp({ un: D.un, niveis: D.niveis, tipos: D.tipos, divs: D.divs }); },
    async eventos(de, ate) { return cp(D.ev.filter(e => e.data <= ate && fimDe(e) >= de)); },
    async marcos(de, ate) {
      return cp({ periodos: D.periodos.filter(p => p.ini <= ate && p.fim >= de), com: D.com, ori: D.ori.filter(o => o.ano >= +de.slice(0, 4) && o.ano <= +ate.slice(0, 4)) });
    },
    async session() { return D.sessao ? { email: D.sessao } : null; },
    onAuth() {},
    contasDemo() { return cp(D.membros); },
    async entrarDemo(email) { D.sessao = email; save(); },
    async signOut() { D.sessao = null; save(); },
    async eu(email) { const m = em(email); return m ? cp(m) : null; },
    async inserir(l) { D.ev.push(...cp(l)); save(); },
    async atualizar(id, p) { const e = D.ev.find(x => x.id === id); if (e) Object.assign(e, cp(p)); save(); },
    async atualizarSerie(s, desde, p) { D.ev.filter(e => e.serie === s && e.data >= desde).forEach(e => Object.assign(e, cp(p))); save(); },
    async apagar(id) { D.ev = D.ev.filter(e => e.id !== id); save(); },
    async apagarSerie(s, desde) { D.ev = D.ev.filter(e => !(e.serie === s && e.data >= desde)); save(); },
    async membros() { return cp(D.membros).map(m => ({ ...m, conta: !m.convite, expira: m.expira || null })); },
    async addMembro(email, nome, papel, convite, expira) { if (em(email)) throw new Error('duplicate key'); D.membros.push({ email, nome, papel, perms: [], convite, expira }); save(); },
    async novoConvite(email, convite, expira) { Object.assign(em(email), { convite, expira }); save(); },
    async setPapel(email, papel) { em(email).papel = papel; save(); },
    async delMembro(email) { D.membros = D.membros.filter(m => m.email !== email); save(); },
    async setPerm(email, un, on) { const m = em(email); m.perms = m.perms.filter(p => p !== un); if (on) m.perms.push(un); save(); },
    async addUn(nome, nivel, pai) { D.un.push({ id: uid(), nome, nivel: nivel || null, pai: pai || null }); save(); },
    async updUn(id, o) {
      let p = o.pai || null;
      while (p) { if (p === id) throw new Error('ciclo'); p = D.un.find(u => u.id === p)?.pai; }
      Object.assign(D.un.find(u => u.id === id), { nome: o.nome, nivel: o.nivel || null, pai: o.pai || null }); save();
    },
    async delUn(id) {
      if (D.un.some(u => u.pai === id)) throw new Error('foreign key');
      D.un = D.un.filter(u => u.id !== id); D.ev = D.ev.filter(e => e.un !== id);
      D.periodos = D.periodos.filter(p => p.un !== id); D.com = D.com.filter(c => c.un !== id); D.ori = D.ori.filter(o => o.un !== id);
      D.membros.forEach(m => m.perms = m.perms.filter(p => p !== id)); save();
    },
    async addNivel(nome) { D.niveis.push({ id: uid(), nome }); save(); },
    async renNivel(id, nome) { D.niveis.find(n => n.id === id).nome = nome; save(); },
    async delNivel(id) { D.niveis = D.niveis.filter(n => n.id !== id); D.un.forEach(u => { if (u.nivel === id) u.nivel = null; }); save(); },
    async addDiv(sigla, nome, cor) { D.divs.push({ id: uid(), sigla, nome: nome || '', cor }); save(); },
    async updDiv(id, sigla, nome, cor) { Object.assign(D.divs.find(d => d.id === id), { sigla, nome: nome || '', cor }); save(); },
    async delDiv(id) { D.divs = D.divs.filter(d => d.id !== id); D.ev.forEach(e => e.divs = e.divs.filter(x => x !== id)); save(); },
    async addTipo(nome, cor) { D.tipos.push({ id: uid(), nome, cor }); save(); },
    async updTipo(id, nome, cor) { Object.assign(D.tipos.find(t => t.id === id), { nome, cor }); save(); },
    async delTipo(id) { D.tipos = D.tipos.filter(t => t.id !== id); D.ev.forEach(e => { if (e.tipo === id) e.tipo = null; }); save(); },
    async addPeriodo(p) { D.periodos.push({ id: uid(), ...cp(p) }); save(); },
    async updPeriodo(id, p) { Object.assign(D.periodos.find(x => x.id === id), cp(p)); save(); },
    async delPeriodo(id) { D.periodos = D.periodos.filter(x => x.id !== id); save(); },
    async addCom(c) { D.com.push({ id: uid(), ...cp(c) }); save(); },
    async updCom(id, c) { Object.assign(D.com.find(x => x.id === id), cp(c)); save(); },
    async delCom(id) { D.com = D.com.filter(x => x.id !== id); save(); },
    async addOri(o) { D.ori.push({ id: uid(), ...cp(o) }); save(); },
    async updOri(id, o) { Object.assign(D.ori.find(x => x.id === id), cp(o)); save(); },
    async delOri(id) { D.ori = D.ori.filter(x => x.id !== id); save(); },
    assinar() {}
  };
}

const api = DEMO ? demoApi() : sbApi();

/* ---------------- estado ---------------- */
const t0 = new Date();
const pref = store.get('agenda-pref', {});
const S = {
  un: [], niveis: [], tipos: [], divs: [], ev: [], periodos: [], com: [], ori: [], me: null, sessao: null,
  ano: t0.getFullYear(), mes: t0.getMonth(),
  view: pref.view || 'cal', sel: hojeK(),
  off: pref.off || [], busca: '', filtro: pref.filtro || 'all', abaixo: !!pref.abaixo, divisao: pref.divisao || '', ultimoTipo: pref.ultimoTipo || '',
  admTab: 'pessoas', membros: [], membrosOk: false, carregando: true, erro: '', form: null, orientAberto: !matchMedia('(max-width:700px)').matches, forcaAdm: false
};
const salvarPref = () => store.set('agenda-pref', { view: ['perm', 'marcos'].includes(S.view) ? 'cal' : S.view, off: S.off, filtro: S.filtro, abaixo: S.abaixo, divisao: S.divisao, ultimoTipo: S.ultimoTipo });

/* ---------- unidades (árvore de qualquer profundidade) ---------- */
const U = id => S.un.find(u => u.id === id);
const T = id => S.tipos.find(t => t.id === id) || { nome: 'Sem tipo', cor: '#6b7280' };
const DV = id => S.divs.find(d => d.id === id);
const nomeNivel = u => S.niveis.find(n => n.id === u.nivel)?.nome || '';
const filhos = id => S.un.filter(u => u.pai === id);
function ancestrais(id) { // a própria unidade e todas as de cima
  const out = [], seen = new Set(); let u = U(id);
  while (u && !seen.has(u.id)) { seen.add(u.id); out.push(u.id); u = U(u.pai); }
  return out;
}
function descendentes(id) {
  const out = [], seen = new Set();
  const walk = i => filhos(i).forEach(c => { if (!seen.has(c.id)) { seen.add(c.id); out.push(c.id); walk(c.id); } });
  walk(id); return out;
}
function arvore() { // lista plana na ordem da árvore, com profundidade
  const out = [], seen = new Set();
  const walk = (u, prof) => { if (seen.has(u.id)) return; seen.add(u.id); out.push({ u, prof }); filhos(u.id).forEach(c => walk(c, prof + 1)); };
  S.un.filter(u => !u.pai || !U(u.pai)).forEach(r => walk(r, 0));
  S.un.forEach(u => walk(u, 0));
  return out;
}
const isAdm = () => S.me?.papel === 'admin' || S.me?.papel === 'dev';
function pode(unId) {
  if (!S.me) return false;
  if (isAdm()) return true;
  return ancestrais(unId).some(a => S.me.perms.includes(a));
}
const podeMarco = un => un ? pode(un) : isAdm();
const editaveis = () => S.un.filter(u => pode(u.id));
const unNome = id => id ? (U(id)?.nome || '?') : 'Todos os calendários';
function conjuntoVisivel() { // null = tudo
  if (S.filtro === 'all' || !U(S.filtro)) return null;
  const s = new Set(ancestrais(S.filtro));
  if (S.abaixo) descendentes(S.filtro).forEach(i => s.add(i));
  return s;
}
const divOk = e => !S.divisao || !e.divs.length || e.divs.includes(S.divisao);
const visiveis = () => { const set = conjuntoVisivel(); return S.ev.filter(e => !S.off.includes(e.tipo || '_') && (!set || set.has(e.un)) && divOk(e)).sort(cmp); };
function acesso(m) {
  if (m.papel === 'dev') return 'DEV · acesso total';
  if (m.papel === 'admin') return 'Administrador · acesso a tudo';
  return 'Manutenção · ' + (m.perms.length ? 'pode editar: ' + m.perms.map(p => (U(p)?.nome || '?') + (filhos(p).length ? ' (e tudo abaixo)' : '')).join(', ') : 'sem acesso a nenhum calendário');
}
function opcoesUn(lista, todos) {
  const ok = id => !lista || lista.some(u => u.id === id);
  let h = todos ? '<option value="all">Todos os calendários</option>' : '';
  for (const { u, prof } of arvore()) if (ok(u.id)) h += `<option value="${u.id}">${'   '.repeat(prof)}${prof ? '↳ ' : ''}${esc(u.nome)}</option>`;
  return h;
}

/* ---------- marcos do dia (períodos, feriados, datas anuais) ---------- */
const unOk = (id, set) => id == null || !set || set.has(id);
function marcosDia(k) {
  const set = conjuntoVisivel(), out = [];
  for (const p of S.periodos) if (p.ini <= k && p.fim >= k && unOk(p.un, set)) out.push({ t: p.titulo, cat: p.cat, cor: p.cor, ini: p.ini });
  const [, m, d] = k.split('-').map(Number);
  for (const c of S.com) if (c.mes === m && c.dia === d && unOk(c.un, set)) out.push({ t: c.titulo, cat: c.cat === 'feriado' ? 'feriado' : 'comemorativa', cor: c.cat === 'feriado' ? '#ffe600' : '#7c4dff', ini: k });
  return out;
}
const CAT_NOME = { periodo: 'Período', feriado: 'Feriado', comemorativa: 'Data comemorativa' };

/* ---------------- carregamento ---------------- */
let tokenCarga = 0;
function janela() {
  const ini = new Date(S.ano, S.mes, 1); ini.setDate(1 - ini.getDay());
  const fim = new Date(S.ano, S.mes + 1, 0); fim.setDate(fim.getDate() + (6 - fim.getDay()));
  const hoje = hojeK(), p60 = addDias(hoje, 60);
  const de = key(ini) < hoje ? key(ini) : hoje;
  return { de, ate: key(fim) > p60 ? key(fim) : p60, mi: key(ini), mf: key(fim) };
}
async function carregar({ base = false } = {}) {
  const tk = ++tokenCarga;
  S.carregando = true; S.erro = '';
  render();
  try {
    if (base) { const b = await api.base(); Object.assign(S, { un: b.un, niveis: b.niveis, tipos: b.tipos, divs: b.divs }); }
    const j = janela();
    const dm = j.mi < S.ano + '-01-01' ? j.mi : S.ano + '-01-01', am = j.mf > S.ano + '-12-31' ? j.mf : S.ano + '-12-31';
    const [ev, mc] = await Promise.all([api.eventos(j.de, j.ate), api.marcos(dm, am)]);
    if (tk !== tokenCarga) return;
    S.ev = ev; S.periodos = mc.periodos; S.com = mc.com; S.ori = mc.ori;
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
function render() {
  const logado = !!S.sessao;
  if (S.view === 'perm' && !isAdm()) S.view = 'cal';
  if (S.view === 'marcos' && !editaveis().length) S.view = 'cal';
  document.title = cfg.NOME || 'Nittei';
  $('titulo').textContent = cfg.NOME || 'Nittei';
  $('sub').textContent = (cfg.SUBTITULO || '') + (cfg.SUBTITULO ? ' · ' : '') + (S.me ? 'Você está editando' : 'Aberto para todos, sem senha');
  $('demoBar').hidden = !DEMO;
  $('views').innerHTML = [['cal', ic('calendar_month') + '<span>Calendário</span>'], ['list', ic('list') + '<span>Lista</span>'], ['prox', ic('upcoming') + '<span>Próximas</span>'],
    ...(editaveis().length ? [['marcos', ic('flag') + '<span>Marcos</span>']] : []), ...(isAdm() ? [['perm', ic('settings') + '<span>Admin</span>']] : [])]
    .map(([k, n]) => `<button data-v="${k}" aria-pressed="${S.view === k}">${n}</button>`).join('');
  $('entrar').hidden = logado;
  $('trocarSenha').hidden = DEMO || !logado;
  $('admBar').hidden = !logado;
  if (logado) { const t = S.me ? (S.me.papel === 'dev' ? acesso(S.me) : `${S.me.nome} · ${acesso(S.me)}`) : `${S.sessao.email} · ainda sem acesso de edição (peça ao administrador para liberar este e-mail)`; $('admTxt').textContent = t; $('admTxt').title = t; }

  const agenda = ['cal', 'list', 'prox'].includes(S.view);
  $('agenda').hidden = !agenda;
  $('marcosView').hidden = S.view !== 'marcos';
  $('permView').hidden = S.view !== 'perm';
  $('calView').hidden = S.view !== 'cal';
  $('listView').hidden = S.view !== 'list';
  $('proxView').hidden = S.view !== 'prox';
  $('nav').hidden = S.view === 'prox';

  if (S.filtro !== 'all' && !U(S.filtro)) S.filtro = 'all';
  setOpts($('unidade'), opcoesUn(null, true)); $('unidade').value = S.filtro;
  setOpts($('divisao'), '<option value="">Todas as divisões</option>' + S.divs.map(d => `<option value="${d.id}">${esc(d.sigla)}${d.nome ? ' · ' + esc(d.nome) : ''}</option>`).join(''));
  if (S.divisao && !DV(S.divisao)) S.divisao = '';
  $('divisao').value = S.divisao; $('divisao').hidden = !S.divs.length;
  $('abaixoL').hidden = S.filtro === 'all' || !filhos(S.filtro).length;
  $('abaixo').checked = S.abaixo;
  const pt = $('podeTag');
  if (!S.me) pt.hidden = true;
  else { pt.hidden = false; const p = S.filtro === 'all' ? editaveis().length > 0 : pode(S.filtro); pt.className = 'tag' + (p ? ' ok' : ''); pt.innerHTML = p ? ic('check_circle') + ' Você pode editar' : ic('visibility') + ' Somente leitura'; }
  $('novo').hidden = !S.me || !editaveis().length || !agenda;
  $('mes').textContent = MESES[S.mes] + ' de ' + S.ano;
  const tiposLeg = [...S.tipos, { id: '_', nome: 'Sem tipo', cor: '#6b7280' }].filter(t => t.id !== '_' || S.ev.some(e => !e.tipo));
  $('legend').innerHTML = tiposLeg.map(t => `<button data-t="${t.id}" aria-pressed="${!S.off.includes(t.id)}"><span class="sw" style="background:${esc(t.cor)}"></span>${esc(t.nome)}</button>`).join('') + inf('legenda');

  const st = $('status');
  st.hidden = !(S.carregando || S.erro);
  st.className = 'status' + (S.erro ? ' err' : '');
  st.innerHTML = S.erro ? `${esc(S.erro)} <button class="btn" id="tentar" style="margin-left:8px">Tentar de novo</button>` : 'Carregando…';

  if (agenda) orientacoes();
  if (S.view === 'cal') cal(); else if (S.view === 'list') lista(); else if (S.view === 'prox') proximas(); else if (S.view === 'marcos') marcos(); else admin();
  if ($('dia').open) detalhe();
}

function orientacoes() {
  const m = S.mes + 1, set = conjuntoVisivel();
  const l = S.ori.filter(o => o.ano === S.ano && o.mi <= m && m <= o.mf && unOk(o.un, set));
  const box = $('orient');
  box.hidden = S.view === 'prox' || !l.length;
  $('orientT').textContent = `Orientações de ${MESES[S.mes]} (${l.length})`;
  $('orientL').innerHTML = l.map(o => `<li>${esc(o.texto)}${o.un ? ` <small>· ${esc(unNome(o.un))}</small>` : ''}</li>`).join('');
  box.open = S.orientAberto;
}

function chipHora(e) { return e.hs === 'definido' ? hh(e.ini) + ' ' : ''; }

function cal() {
  const evs = visiveis(), por = {};
  const p = new Date(S.ano, S.mes, 1), ini = new Date(p); ini.setDate(1 - p.getDay());
  const gIni = key(ini), gFim = addDias(gIni, 41);
  for (const e of evs) for (let k = e.data < gIni ? gIni : e.data; k <= fimDe(e) && k <= gFim; k = addDias(k, 1)) (por[k] ??= []).push(e);
  const hoje = hojeK();
  let h = DIAS.map(d => `<div class="wd">${d.slice(0, 3)}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(ini); d.setDate(ini.getDate() + i);
    if (i === 35 && d.getMonth() !== S.mes) break;
    const k = key(d), l = por[k] || [], ms = marcosDia(k), faixas = ms.filter(m => m.cat !== 'comemorativa'), estrela = ms.some(m => m.cat === 'comemorativa');
    const cls = ['day', d.getMonth() !== S.mes ? 'out' : '', k === hoje ? 'today' : '', faixas.length ? 'marc' : ''].join(' ');
    const nomes = ms.map(m => m.t).join('; ');
    h += `<button class="${cls}" data-d="${k}" ${faixas.length ? `style="--pc:${esc(faixas[0].cor)}"` : ''} aria-label="${d.getDate()} de ${MESES[d.getMonth()]}, ${l.length} atividades${nomes ? '. ' + esc(nomes) : ''}">
      <span class="numrow"><span class="num">${d.getDate()}</span>${estrela ? `<span class="star" title="${esc(ms.filter(m => m.cat === 'comemorativa').map(m => m.t).join('; '))}">${ic('star')}</span>` : ''}</span>
      ${faixas.slice(0, 2).map(m => `<span class="faixa" style="background:${esc(m.cor)};color:${txt(m.cor)}">${(m.ini === k || d.getDay() === 0 || i === 0) ? esc(m.t) : '&nbsp;'}</span>`).join('')}
      ${l.slice(0, 3).map(e => `<span class="chip" style="background:${esc(T(e.tipo).cor)}">${chipHora(e)}${esc(e.titulo)}</span>`).join('')}
      ${l.length > 3 ? `<span class="more">+${l.length - 3} mais</span>` : ''}
      <span class="dots">${l.map(e => `<i style="background:${esc(T(e.tipo).cor)}"></i>`).join('')}</span>
    </button>`;
  }
  $('grid').innerHTML = h;
}

function listaMes() {
  const q = S.busca.trim().toLowerCase();
  const mi = key(new Date(S.ano, S.mes, 1)), mf = key(new Date(S.ano, S.mes + 1, 0));
  return visiveis().filter(e => e.data <= mf && fimDe(e) >= mi)
    .filter(e => !q || [e.titulo, e.local, e.resp, e.desc, e.real, T(e.tipo).nome, U(e.un)?.nome, ...e.divs.map(i => DV(i)?.sigla)].join(' ').toLowerCase().includes(q));
}
const dataLista = e => { const mi = key(new Date(S.ano, S.mes, 1)); return e.data < mi ? mi : e.data; };

function lista() {
  const l = listaMes().map(e => ({ e, k: dataLista(e) })).sort((a, b) => a.k.localeCompare(b.k) || cmp(a.e, b.e));
  const mi = key(new Date(S.ano, S.mes, 1)), mf = key(new Date(S.ano, S.mes + 1, 0)), hoje = hojeK();
  const diasMarcos = [];
  for (let k = mi; k <= mf; k = addDias(k, 1)) if (marcosDia(k).some(m => m.cat === 'feriado')) diasMarcos.push(k);
  const dias = [...new Set([...l.map(x => x.k), ...diasMarcos])].sort();
  let h = '';
  for (const k of dias) {
    const d = parse(k), ms = marcosDia(k);
    h += `<tr class="sep" data-d="${k}"><td colspan="8">${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}${k === hoje ? ' (hoje)' : ''}${ms.map(m => ` <span class="mk" style="background:${esc(m.cor)};color:${txt(m.cor)}">${esc(m.t)}</span>`).join('')}</td></tr>`;
    for (const { e } of l.filter(x => x.k === k)) {
      const t = T(e.tipo);
      h += `<tr class="${fimDe(e) < hoje ? 'past' : ''}" data-d="${k}" style="--c:${esc(t.cor)}"><td data-l="Data">${e.ate ? fmtCurto(e.data) + ' a ' + fmtCurto(e.ate) : fmtCurto(e.data)}</td><td data-l="Dia">${DIAS[parse(e.data).getDay()]}</td><td data-l="Horário"><b>${horario(e)}</b></td><td data-l="Atividade">${esc(e.titulo)}${e.divs.map(i => DV(i) ? ` <span class="dvtag" style="background:${esc(DV(i).cor)};color:${txt(DV(i).cor)}">${esc(DV(i).sigla)}</span>` : '').join('')}</td><td class="tipo" data-l="Tipo"><span><span class="sw" style="background:${esc(t.cor)}"></span>${esc(t.nome)}</span></td><td data-l="Calendário">${esc(U(e.un)?.nome)}</td><td data-l="Local">${esc(e.local)}${e.modal ? ` <small>(${MODAL[e.modal]})</small>` : ''}</td><td data-l="Responsável">${esc(e.resp)}</td></tr>`;
    }
  }
  $('linhas').innerHTML = h || '<tr><td colspan="8">Nenhuma atividade encontrada neste mês.</td></tr>';
}

function cartao(e, tag) {
  const t = T(e.tipo);
  const tempo = e.hs === 'definido' ? `<time>${e.ini}${e.fim ? `<small>até ${e.fim}</small>` : ''}</time>` : `<time class="all">${e.hs === 'dia_inteiro' ? 'Dia<br>inteiro' : 'A<br>definir'}</time>`;
  return `<${tag} class="ev" ${tag === 'button' ? `data-d="${e.data < hojeK() ? hojeK() : e.data}"` : ''} style="border-color:${esc(t.cor)}">
    ${tempo}
    <div class="info"><b>${esc(e.titulo)}</b><span class="tp" style="background:${esc(t.cor)};color:${txt(t.cor)}">${esc(t.nome)}</span>${e.divs.map(i => DV(i) ? `<span class="tp dv" style="background:${esc(DV(i).cor)};color:${txt(DV(i).cor)}">${esc(DV(i).sigla)}</span>` : '').join('')}
    <div class="meta">${e.ate ? `<span class="mi">${ic('date_range')}${fmtCurto(e.data)} a ${fmtCurto(e.ate)}</span>` : ''}<span class="mi">${ic('church')}${esc(U(e.un)?.nome)}</span><span class="mi">${ic('location_on')}${esc(e.local) || 'Local a definir'}${e.modal ? ` · ${MODAL[e.modal]}` : ''}</span><span class="mi">${ic('person')}${esc(e.resp) || 'A definir'}</span>${e.real ? `<span class="mi">${ic('groups')}${esc(e.real)}</span>` : ''}</div>
    ${e.desc ? `<div class="desc">${esc(e.desc)}</div>` : ''}</div>`;
}

function proximas() {
  const hoje = hojeK(), fim = addDias(hoje, 60);
  const l = visiveis().filter(e => fimDe(e) >= hoje && e.data <= fim);
  const por = {}; l.forEach(e => (por[e.data < hoje ? hoje : e.data] ??= []).push(e));
  $('prox').innerHTML = Object.keys(por).sort().map(k => {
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
  const l = visiveis().filter(e => cobre(e, S.sel)), d = parse(S.sel);
  $('diaT').textContent = `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}${S.sel === hojeK() ? ' (hoje)' : ''}`;
  $('novoDia').hidden = !S.me || !editaveis().length;
  $('marcosDia').innerHTML = marcosDia(S.sel).map(m => `<div class="banner" style="border-color:${esc(m.cor)}">${ic(m.cat === 'comemorativa' ? 'star' : m.cat === 'feriado' ? 'celebration' : 'date_range')}<div><b>${esc(m.t)}</b><small>${CAT_NOME[m.cat]}</small></div></div>`).join('');
  $('detail').innerHTML = l.length ? l.map(e => cartao(e, 'div') + `<div class="tools">
      <button data-share="${e.id}">${ic('share')} Compartilhar</button>
      <button data-ics="${e.id}">${ic('event_available')} Adicionar ao meu calendário</button>
      ${pode(e.un) ? `<button data-edit="${e.id}">${ic('edit')} Editar</button><button data-del="${e.id}" style="color:var(--bad)">${ic('delete')} Excluir</button>` : ''}
    </div></div>`).join('') : '<p class="empty">Nenhuma atividade neste dia.</p>';
}

/* ---------------- marcos: períodos, datas anuais, orientações ---------------- */
function marcos() {
  $('mAno').textContent = S.ano;
  const opts = (isAdm() ? '<option value="">Todos os calendários</option>' : '') + opcoesUn(editaveis(), false);
  for (const id of ['pUn', 'cUn', 'oUn']) setOpts($(id), opts);
  setOpts($('cMes'), MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join(''));
  setOpts($('oMi'), MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join(''));
  setOpts($('oMf'), MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join(''));
  const a = S.ano + '-01-01', b = S.ano + '-12-31';
  const btns = (pode_, tag, id) => pode_ ? `<span class="rowbtns"><button class="btn" data-${tag}-ed="${id}" aria-label="Editar">${ic('edit')}</button><button class="btn bad" data-${tag}-del="${id}" aria-label="Excluir">${ic('delete')}</button></span>` : '';
  const per = S.periodos.filter(p => p.ini <= b && p.fim >= a).sort((x, y) => x.ini.localeCompare(y.ini));
  $('mPer').innerHTML = per.map(p => `<div class="mrow"><span class="sw" style="background:${esc(p.cor)}"></span><div class="mtxt"><b>${esc(p.titulo)}</b><small>${p.ini === p.fim ? fmtBR(p.ini) : fmtBR(p.ini) + ' a ' + fmtBR(p.fim)} · ${CAT_NOME[p.cat]} · ${esc(unNome(p.un))}</small></div>${btns(podeMarco(p.un), 'p', p.id)}</div>`).join('') || '<p class="empty">Nenhum período neste ano.</p>';
  const com = [...S.com].sort((x, y) => x.mes - y.mes || x.dia - y.dia);
  $('mCom').innerHTML = com.map(c => `<div class="mrow"><span class="sw" style="background:${c.cat === 'feriado' ? '#ffe600' : '#7c4dff'}"></span><div class="mtxt"><b>${esc(c.titulo)}</b><small>${pad(c.dia)}/${pad(c.mes)} · ${c.cat === 'feriado' ? 'Feriado fixo' : 'Data comemorativa'} · ${esc(unNome(c.un))}</small></div>${btns(podeMarco(c.un), 'c', c.id)}</div>`).join('') || '<p class="empty">Nenhuma data anual cadastrada.</p>';
  const ori = S.ori.filter(o => o.ano === S.ano).sort((x, y) => x.mi - y.mi);
  $('mOri').innerHTML = ori.map(o => `<div class="mrow"><span class="sw" style="background:var(--acc)"></span><div class="mtxt"><b>${esc(o.texto)}</b><small>${o.mi === o.mf ? MES3[o.mi - 1] : MES3[o.mi - 1] + ' a ' + MES3[o.mf - 1]} · ${esc(unNome(o.un))}</small></div>${btns(podeMarco(o.un), 'o', o.id)}</div>`).join('') || '<p class="empty">Nenhuma orientação neste ano.</p>';
}

function limparMarco(f, id, ok, rot) {
  $(f).reset(); if (f === 'fPer') setPaleta($('pCor'), '#f2b300'); $(id).value = ''; $(ok).textContent = rot; $(id === 'pId' ? 'pCancel' : id === 'cId' ? 'cCancel' : 'oCancel').hidden = true;
}
async function salvarMarco(tipo, e) {
  e.preventDefault();
  const sub = e.submitter; if (sub) sub.disabled = true;
  try {
    if (tipo === 'p') {
      const p = { un: $('pUn').value || null, titulo: $('pTitulo').value.trim(), cat: $('pCat').value, ini: $('pIni').value, fim: $('pFim').value, cor: getPaleta($('pCor')) };
      if (p.fim < p.ini) throw new Error('A data final precisa ser depois da inicial.');
      if (!isAdm() && !p.un) throw new Error('Escolha um calendário.');
      if ($('pId').value) await api.updPeriodo($('pId').value, p); else await api.addPeriodo(p);
      limparMarco('fPer', 'pId', 'pOk', 'Adicionar período');
    } else if (tipo === 'c') {
      const c = { un: $('cUn').value || null, mes: +$('cMes').value, dia: +$('cDia').value, titulo: $('cTitulo').value.trim(), cat: $('cCat').value };
      if (!isAdm() && !c.un) throw new Error('Escolha um calendário.');
      if ($('cId').value) await api.updCom($('cId').value, c); else await api.addCom(c);
      limparMarco('fCom', 'cId', 'cOk', 'Adicionar data');
    } else {
      const o = { un: $('oUn').value || null, texto: $('oTexto').value.trim(), ano: S.ano, mi: +$('oMi').value, mf: +$('oMf').value };
      if (o.mf < o.mi) throw new Error('O mês final precisa ser depois do inicial.');
      if (!isAdm() && !o.un) throw new Error('Escolha um calendário.');
      if ($('oId').value) await api.updOri($('oId').value, o); else await api.addOri(o);
      limparMarco('fOri', 'oId', 'oOk', 'Adicionar orientação');
    }
    toast('Salvo.'); await carregar();
  } catch (x) { toast(msgErro(x), true); }
  if (sub) sub.disabled = false;
}
function editarMarco(tipo, id) {
  if (tipo === 'p') {
    const p = S.periodos.find(x => x.id === id); if (!p) return;
    $('pId').value = id; $('pTitulo').value = p.titulo; $('pCat').value = p.cat; $('pIni').value = p.ini; $('pFim').value = p.fim; setPaleta($('pCor'), p.cor); $('pUn').value = p.un || '';
    $('pOk').textContent = 'Salvar alterações'; $('pCancel').hidden = false; $('fPer').scrollIntoView({ block: 'center' }); $('pTitulo').focus();
  } else if (tipo === 'c') {
    const c = S.com.find(x => x.id === id); if (!c) return;
    $('cId').value = id; $('cTitulo').value = c.titulo; $('cDia').value = c.dia; $('cMes').value = c.mes; $('cCat').value = c.cat; $('cUn').value = c.un || '';
    $('cOk').textContent = 'Salvar alterações'; $('cCancel').hidden = false; $('fCom').scrollIntoView({ block: 'center' }); $('cTitulo').focus();
  } else {
    const o = S.ori.find(x => x.id === id); if (!o) return;
    $('oId').value = id; $('oTexto').value = o.texto; $('oMi').value = o.mi; $('oMf').value = o.mf; $('oUn').value = o.un || '';
    $('oOk').textContent = 'Salvar alterações'; $('oCancel').hidden = false; $('fOri').scrollIntoView({ block: 'center' }); $('oTexto').focus();
  }
}
async function apagarMarco(tipo, id) {
  if ((await ask('Excluir', 'Excluir este item? Não dá para desfazer.', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) !== 0) return;
  try { await (tipo === 'p' ? api.delPeriodo(id) : tipo === 'c' ? api.delCom(id) : api.delOri(id)); toast('Excluído.'); await carregar(); }
  catch (e) { toast(msgErro(e), true); }
}

/* ---------------- administração ---------------- */
async function admin() {
  const tabs = [['pessoas', ic('group') + ' Pessoas e permissões'], ['estrutura', ic('account_tree') + ' Estrutura'], ['tipos', ic('palette') + ' Tipos e divisões']];
  $('admTabs').innerHTML = tabs.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${S.admTab === k}">${n}</button>`).join('');
  const B = $('admBody');
  const ativo = document.activeElement;
  if (!S.forcaAdm && ativo && B.contains(ativo) && ativo.matches('input,select,textarea')) return; // não apaga o que está sendo digitado
  S.forcaAdm = false;
  const nivOpts = sel => '<option value="">— sem nível —</option>' + S.niveis.map(n => `<option value="${n.id}" ${n.id === sel ? 'selected' : ''}>${esc(n.nome)}</option>`).join('');
  const paiOpts = (sel, excluir) => '<option value="">— topo (sem unidade acima) —</option>' + arvore().filter(({ u }) => !excluir.includes(u.id)).map(({ u, prof }) => `<option value="${u.id}" ${u.id === sel ? 'selected' : ''}>${'   '.repeat(prof)}${prof ? '↳ ' : ''}${esc(u.nome)}</option>`).join('');
  if (S.admTab === 'pessoas') {
    if (!S.membrosOk) { B.innerHTML = '<p class="empty">Carregando…</p>'; try { S.membros = await api.membros(); S.membrosOk = true; } catch (e) { B.innerHTML = `<p class="erro">${esc(msgErro(e))}</p>`; return; } if (S.view !== 'perm' || S.admTab !== 'pessoas') return; }
    const arv = arvore();
    const statusConta = m => m.conta ? `<div class="conv ok">${ic('check_circle')} Conta ativa</div>`
      : conviteAtivo(m) ? `<div class="conv"><b>${ic('hourglass_top')} Aguardando cadastro</b><div>Código: <code>${esc(fmtConvite(m.convite))}</code></div><div class="rowbtns2"><button class="btn" data-cp-conv="${esc(m.email)}">${ic('content_copy')} Copiar convite</button><button class="btn" data-wa-conv="${esc(m.email)}">${ic('share')} WhatsApp</button><button class="btn" data-novo-conv="${esc(m.email)}">Novo código</button></div></div>`
      : `<div class="conv">${ic('schedule')} Sem conta · convite vencido <button class="btn" data-novo-conv="${esc(m.email)}">Gerar novo convite</button></div>`;
    B.innerHTML = `<p class="hint" style="display:block">${inf('a_funcoes')} Marcar uma unidade dá acesso a ela e a tudo que está abaixo dela. ${DEMO ? '' : 'Depois de cadastrar, envie o <b>convite</b> à pessoa: ela cria a própria senha e entra com o mesmo e-mail.'}</p>
    <div class="cards">${S.membros.map(m => {
      const eleMesmo = m.email === S.sessao?.email;
      const ck = ({ u, prof }) => {
        const herdado = ancestrais(u.id).slice(1).some(a => m.perms.includes(a));
        return `<label class="ck" style="padding-left:${prof * 22}px"><input type="checkbox" data-pm="${esc(m.email)}" data-un="${u.id}" ${m.perms.includes(u.id) || herdado ? 'checked' : ''} ${herdado ? 'disabled' : ''}><span>${esc(u.nome)}${nomeNivel(u) ? ` <small>${esc(nomeNivel(u))}</small>` : ''}</span></label>`;
      };
      return `<div class="card"><div class="top"><div><b>${esc(m.nome)}</b><div class="hint" style="margin:0">${esc(m.email)}</div></div>
        ${eleMesmo ? '<span class="tag">Você</span>' : `<button class="rm" data-rm="${esc(m.email)}">Remover</button>`}</div>
        <div class="dist"><label class="ck dis">Função:&nbsp;<select data-papel="${esc(m.email)}" ${eleMesmo ? 'disabled' : ''}><option value="editor" ${m.papel === 'editor' ? 'selected' : ''}>Manutenção</option><option value="admin" ${m.papel === 'admin' ? 'selected' : ''}>Administrador</option>${m.papel === 'dev' ? '<option value="dev" selected>DEV</option>' : ''}</select></label></div>
        ${eleMesmo ? '' : statusConta(m)}
        ${m.papel !== 'editor' ? '<p class="hint" style="margin-top:10px;display:block">Edita todos os calendários.</p>' : `<div class="dist">${arv.map(ck).join('') || '<p class="empty">Crie unidades na aba Estrutura.</p>'}</div>`}
      </div>`;
    }).join('') || '<p class="empty">Nenhuma pessoa cadastrada.</p>'}</div>
    <h3>Adicionar pessoa ${inf('a_convite')}</h3>
    <form class="row" id="fMembro"><input id="mNome" required placeholder="Nome" maxlength="80"><input id="mEmail" type="email" required placeholder="E-mail" maxlength="120"><select id="mPapel" aria-label="Função"><option value="editor">Manutenção (edita o que for liberado)</option><option value="admin">Administrador (tudo, cria contas)</option></select><button class="btn main">Adicionar e gerar convite</button></form>`;
  } else if (S.admTab === 'estrutura') {
    B.innerHTML = `<h3 style="margin-top:0">Níveis ${inf('a_niveis')}</h3>
    <p class="hint" style="display:block">São só os nomes dos degraus da hierarquia (ex.: Sede, Distrito, Bloco). Cada unidade escolhe um nível.</p>
    <div class="list">${S.niveis.map(n => `<div class="row"><input data-nome-nv="${n.id}" value="${esc(n.nome)}" maxlength="60" aria-label="Nome do nível"><button class="btn" data-sv-nv="${n.id}">Salvar</button><button class="btn bad" data-del-nv="${n.id}">Excluir</button></div>`).join('') || '<p class="empty">Nenhum nível.</p>'}</div>
    <form class="row" id="fNivN" style="margin-top:10px"><input id="novoNivel" required maxlength="60" placeholder="Novo nível (ex.: Regional)"><button class="btn">Criar nível</button></form>
    <h3>Calendários (unidades) ${inf('a_unidades')}</h3>
    <p class="hint" style="display:block">Quem está embaixo enxerga também as atividades das unidades acima. Mude a coluna "dentro de" para reorganizar.</p>
    <div class="list">${arvore().map(({ u, prof }) => `<div class="unitrow" style="--ind:${prof * 20}px"><input data-nome-un="${u.id}" value="${esc(u.nome)}" maxlength="80" aria-label="Nome"><select data-niv-un="${u.id}" aria-label="Nível">${nivOpts(u.nivel)}</select><select data-pai-un="${u.id}" aria-label="Dentro de">${paiOpts(u.pai, [u.id, ...descendentes(u.id)])}</select><span class="rowbtns"><button class="btn" data-sv-un="${u.id}">Salvar</button><button class="btn bad" data-del-un="${u.id}">Excluir</button></span></div>`).join('') || '<p class="empty">Nenhuma unidade ainda.</p>'}</div>
    <h3>Nova unidade</h3>
    <form class="row" id="fUnN"><input id="novaUn" required maxlength="80" placeholder="Nome (ex.: Distrito Olinda)"><select id="nUnNivel" aria-label="Nível">${nivOpts('')}</select><select id="nUnPai" aria-label="Dentro de">${paiOpts('', [])}</select><button class="btn main">Criar unidade</button></form>`;
  } else {
    B.innerHTML = `<h3 style="margin-top:0">Tipos de atividade ${inf('a_tipos')}</h3>
    <p class="hint" style="display:block">Cada tipo tem uma cor. As atividades aparecem no calendário com essa cor.</p>
    <div class="list">${S.tipos.map(t => `<div class="row"><input data-nome-tp="${t.id}" value="${esc(t.nome)}" maxlength="40" aria-label="Nome"><button class="btn" data-sv-tp="${t.id}">Salvar</button><button class="btn bad" data-del-tp="${t.id}">Excluir</button><div class="paleta" data-cor="${t.id}" role="radiogroup" aria-label="Cor">${paletaHtml('cor-tp-' + t.id, t.cor)}</div></div>`).join('')}</div>
    <form class="row" id="fTipoN" style="margin-top:10px"><input id="tNome" required maxlength="40" placeholder="Novo tipo"><button class="btn main">Criar tipo</button><div class="paleta" id="tCor" role="radiogroup" aria-label="Cor">${paletaHtml('tCor', '#1f5fbf')}</div></form>
    <h3>Divisões ${inf('a_divisoes')}</h3>
    <p class="hint" style="display:block">Etiquetas de público (ex.: DF, JS). Uma atividade pode ter várias; sem nenhuma, vale para todos.</p>
    <div class="list">${S.divs.map(d => `<div class="row"><input data-sigla-dv="${d.id}" value="${esc(d.sigla)}" maxlength="12" style="flex:0 1 110px" aria-label="Sigla"><input data-nome-dv="${d.id}" value="${esc(d.nome)}" maxlength="60" placeholder="Nome completo (opcional)" aria-label="Nome"><button class="btn" data-sv-dv="${d.id}">Salvar</button><button class="btn bad" data-del-dv="${d.id}">Excluir</button><div class="paleta" data-cor-dv="${d.id}" role="radiogroup" aria-label="Cor">${paletaHtml('cor-dv-' + d.id, d.cor)}</div></div>`).join('') || '<p class="empty">Nenhuma divisão ainda.</p>'}</div>
    <form class="row" id="fDivN" style="margin-top:10px"><input id="dSigla" required maxlength="12" placeholder="Sigla (ex.: JS)" style="flex:0 1 130px"><input id="dNome" maxlength="60" placeholder="Nome completo (opcional)"><button class="btn main">Criar divisão</button><div class="paleta" id="dCor" role="radiogroup" aria-label="Cor">${paletaHtml('dCor', '#6b7280')}</div></form>`;
  }
}

/* Executa uma ação de administração e recarrega */
async function acao(fn, okMsg, { membros = false, base = true } = {}) {
  try { await fn(); if (okMsg) toast(okMsg); if (membros) S.membrosOk = false; S.forcaAdm = true; if (base) await carregar({ base: true }); else render(); }
  catch (e) { toast(msgErro(e), true); }
}

/* ---------------- formulário de atividade ---------------- */
function atualizaHs() { $('fHoras').hidden = $('fHs').value !== 'definido'; }
function atualizaRep() {
  const v = $('fRep').value;
  setOpts($('fRep'), opcoesRep($('fData').value));
  if ([...$('fRep').options].some(o => o.value === v)) $('fRep').value = v; else $('fRep').value = '';
  $('repAteL').hidden = !$('fRep').value;
}
function abrirForm({ ev, data } = {}) {
  const ed = editaveis(); if (!ed.length) return;
  S.form = ev ? { id: ev.id, serie: ev.serie, dataOrig: ev.data } : null;
  $('form').reset();
  $('formErro').hidden = true;
  $('formT').textContent = ev ? 'Editar atividade' : 'Nova atividade';
  $('fUn').innerHTML = opcoesUn(ed, false);
  $('fTipo').innerHTML = S.tipos.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join('') + '<option value="">Sem tipo</option>';
  $('fDivsBox').hidden = !S.divs.length;
  $('fDivs').innerHTML = S.divs.map(d => `<label class="chk"><input type="checkbox" value="${d.id}"><span style="border-color:${esc(d.cor)}">${esc(d.sigla)}</span></label>`).join('');
  const marca = ids => $('fDivs').querySelectorAll('input').forEach(i => { i.checked = ids.includes(i.value); });
  if (ev) {
    $('fTitulo').value = ev.titulo; $('fUn').value = ev.un; $('fTipo').value = ev.tipo || '';
    $('fData').value = ev.data; $('fAteData').value = ev.ate || ''; $('fHs').value = ev.hs;
    $('fHora').value = ev.ini || '19:00'; $('fFim').value = ev.fim;
    $('fLocal').value = ev.local; $('fResp').value = ev.resp; $('fDesc').value = ev.desc; $('fModal').value = ev.modal; $('fReal').value = ev.real;
    marca(ev.divs);
  } else {
    if (S.filtro !== 'all' && pode(S.filtro)) $('fUn').value = S.filtro;
    $('fData').value = data || S.sel; $('fHora').value = '19:00';
    $('fTipo').value = S.tipos.some(t => t.id === S.ultimoTipo) ? S.ultimoTipo : (S.tipos[0]?.id || '');
    if (S.divisao) marca([S.divisao]);
  }
  $('repBox').hidden = !!ev;
  $('fRep').dataset.sig = ''; atualizaRep(); $('fRep').value = '';
  $('repAteL').hidden = true;
  $('serieBox').hidden = !(ev && ev.serie);
  atualizaHs();
  $('salvar').disabled = false;
  $('dlg').showModal();
  $('fTitulo').focus();
}

async function enviarForm(e) {
  e.preventDefault();
  const erro = m => { $('formErro').textContent = m; $('formErro').hidden = false; };
  const hs = $('fHs').value;
  const n = {
    un: $('fUn').value, tipo: $('fTipo').value || null, data: $('fData').value, ate: $('fAteData').value || null, hs,
    ini: hs === 'definido' ? $('fHora').value : null, fim: hs === 'definido' ? $('fFim').value : '',
    titulo: $('fTitulo').value.trim(), local: $('fLocal').value.trim(), resp: $('fResp').value.trim(), desc: $('fDesc').value.trim(),
    modal: $('fModal').value, real: $('fReal').value.trim(), divs: [...$('fDivs').querySelectorAll('input:checked')].map(i => i.value)
  };
  if (!n.titulo) return erro('Escreva o nome da atividade.');
  if (!pode(n.un)) return erro('Você não tem permissão neste calendário.');
  if (n.ate && n.ate < n.data) return erro('A data em que termina precisa ser depois da data de início.');
  if (n.ate === n.data) n.ate = null;
  if (hs === 'definido' && !n.ini) return erro('Informe o horário de início (ou escolha "Dia inteiro").');
  if (n.fim && n.ini && !n.ate && n.fim <= n.ini) return erro('O horário de fim precisa ser depois do início.');
  $('salvar').disabled = true; $('formErro').hidden = true;
  try {
    if (S.form) {
      const { id, serie, dataOrig } = S.form;
      await api.atualizar(id, n);
      if (serie && $('fSerie').checked) {
        const { data, ate, ...resto } = n;
        await api.atualizarSerie(serie, dataOrig, resto);
      }
      toast('Atividade atualizada.');
    } else {
      const rep = $('fRep').value, dur = n.ate ? difDias(n.data, n.ate) : 0;
      let datas = [n.data], serie = null;
      if (rep) {
        const ate = $('fAte').value;
        if (!ate || ate < n.data) { $('salvar').disabled = false; return erro('Escolha até quando repetir.'); }
        datas = gerarDatas(n.data, rep, ate);
        if (datas.length > 1) serie = uid();
      }
      await api.inserir(datas.map(d => ({ ...n, id: uid(), data: d, ate: dur ? addDias(d, dur) : null, serie })));
      toast(datas.length > 1 ? `${datas.length} atividades criadas.` : 'Atividade criada.');
      S.ultimoTipo = n.tipo || ''; salvarPref();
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
function quando(e) {
  const d = parse(e.data), h = e.hs === 'definido' ? horario(e) : e.hs === 'dia_inteiro' ? 'dia inteiro' : 'horário a definir';
  return e.ate ? `${fmtBR(e.data)} a ${fmtBR(e.ate)} · ${h}` : `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} · ${h}`;
}
function textoEv(e) {
  return `*${e.titulo}*\n📅 ${quando(e)}\n📍 ${e.local || 'Local a definir'}${e.modal ? ' (' + MODAL[e.modal] + ')' : ''}\n👤 ${e.resp || 'A definir'}\n⛪ ${U(e.un)?.nome || ''}${e.desc ? '\n' + e.desc : ''}`;
}
function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function ics(e) {
  const dt = (d, h) => d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00';
  const dd = d => d.replace(/-/g, '');
  const t = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  let ini, fim;
  if (e.hs === 'definido') {
    const f = e.fim || (() => { const [h, m] = e.ini.split(':').map(Number); return pad(Math.min(h + 1, 23)) + ':' + pad(m); })();
    ini = 'DTSTART:' + dt(e.data, e.ini); fim = 'DTEND:' + dt(fimDe(e), f);
  } else { ini = 'DTSTART;VALUE=DATE:' + dd(e.data); fim = 'DTEND;VALUE=DATE:' + dd(addDias(fimDe(e), 1)); }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nittei//PT', 'BEGIN:VEVENT', 'UID:' + e.id + '@agenda',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), ini, fim,
    'SUMMARY:' + t(e.titulo), 'LOCATION:' + t(e.local), 'DESCRIPTION:' + t([e.resp && 'Responsável: ' + e.resp, e.desc].filter(Boolean).join('\n')), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function csv() {
  const l = listaMes();
  const c = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const linhas = [['Data', 'Data fim', 'Dia', 'Horário', 'Atividade', 'Tipo', 'Divisões', 'Modalidade', 'Calendário', 'Local', 'Responsável', 'Quem realiza', 'Observações'].map(c).join(';')]
    .concat(l.map(e => [fmtBR(e.data), e.ate ? fmtBR(e.ate) : '', DIAS[parse(e.data).getDay()], horario(e), e.titulo, T(e.tipo).nome, e.divs.map(i => DV(i)?.sigla).filter(Boolean).join(' + '), MODAL[e.modal] || '', U(e.un)?.nome, e.local, e.resp, e.real, e.desc].map(c).join(';')));
  baixar(`atividades-${S.ano}-${pad(S.mes + 1)}.csv`, '﻿' + linhas.join('\r\n'), 'text/csv;charset=utf-8');
}

/* ---------------- login ---------------- */
function abrirLogin(modo = 'entrar', convite = '') {
  const B = $('loginBody');
  if (DEMO) {
    $('loginT').textContent = 'Entrar (demonstração)';
    B.innerHTML = `<p class="hint" style="margin:0;display:block">No app real cada pessoa entra com e-mail e senha. Aqui, escolha uma conta de exemplo.</p><div class="conta">${api.contasDemo().map(u => `<button data-demo="${esc(u.email)}"><b>${esc(u.nome)}</b><span>${esc(acesso(u))}</span></button>`).join('')}</div>`;
    if (!$('login').open) $('login').showModal();
    return;
  }
  const cadastro = cfg.PERMITIR_CADASTRO !== false;
  if (!cadastro && modo === 'criar') modo = 'entrar';
  const tabs = cadastro ? `<div class="tabs"><button type="button" data-lm="entrar" aria-selected="${modo === 'entrar'}">Entrar</button><button type="button" data-lm="criar" aria-selected="${modo === 'criar'}">Primeiro acesso</button></div>` : '<p class="hint" style="margin:0;display:block">Use o e-mail e a senha que o administrador criou para você.</p>';
  if (modo === 'nova') {
    $('loginT').textContent = 'Nova senha';
    B.innerHTML = `<form id="fLogin" data-modo="nova"><label>Nova senha<input id="lSenha" type="password" required minlength="6" autocomplete="new-password"></label><p class="erro" id="lErro" hidden></p><div class="ok"><button class="btn main">Salvar senha</button></div></form>`;
  } else if (modo === 'esqueci') {
    $('loginT').textContent = 'Recuperar senha';
    B.innerHTML = `<form id="fLogin" data-modo="esqueci"><label>E-mail<input id="lEmail" type="email" required autocomplete="email"></label><p class="erro" id="lErro" hidden></p><p class="ok-msg" id="lOk" hidden></p><div class="ok"><button type="button" class="btn" data-lm="entrar">Voltar</button><button class="btn main">Enviar link</button></div></form>`;
  } else {
    $('loginT').textContent = modo === 'criar' ? 'Primeiro acesso' : 'Entrar';
    B.innerHTML = tabs + `<form id="fLogin" data-modo="${modo}">
      ${modo === 'criar' ? '<p class="hint" style="margin:0;display:block">Use o e-mail que o administrador cadastrou e o código do convite que ele enviou. Você escolhe a sua senha.</p>' : ''}
      <label>E-mail<input id="lEmail" type="email" required autocomplete="email"></label>
      ${modo === 'criar' ? `<label><span class="lt">Código do convite ${inf('login_convite')}</span><input id="lConvite" required autocomplete="off" maxlength="14" value="${esc(convite)}" style="text-transform:uppercase"></label>` : ''}
      <label>Senha<input id="lSenha" type="password" required minlength="6" autocomplete="${modo === 'criar' ? 'new-password' : 'current-password'}"></label>
      <p class="erro" id="lErro" hidden></p><p class="ok-msg" id="lOk" hidden></p>
      <div class="ok">${modo === 'entrar' ? '<button type="button" class="linkbtn" data-lm="esqueci" style="margin-right:auto">Esqueci a senha</button>' : ''}<button class="btn main">${modo === 'criar' ? 'Criar minha conta' : 'Entrar'}</button></div></form>`;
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
      const logou = await api.signUp(email, senha, $('lConvite').value.trim());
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
  $('views').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { S.view = b.dataset.v; salvarPref(); if (['list', 'cal', 'prox', 'marcos'].includes(S.view)) carregar(); else render(); window.scrollTo({ top: 0 }); } };
  $('unidade').onchange = e => { S.filtro = e.target.value; salvarPref(); render(); };
  $('divisao').onchange = e => { S.divisao = e.target.value; salvarPref(); render(); };
  $('abaixo').onchange = e => { S.abaixo = e.target.checked; salvarPref(); render(); };
  $('orient').addEventListener('toggle', e => { S.orientAberto = e.target.open; });
  const mudaMes = n => { const d = new Date(S.ano, S.mes + n, 1); S.ano = d.getFullYear(); S.mes = d.getMonth(); carregar(); };
  $('prev').onclick = () => mudaMes(-1);
  $('next').onclick = () => mudaMes(1);
  $('aPrev').onclick = () => { S.ano--; carregar(); };
  $('aNext').onclick = () => { S.ano++; carregar(); };
  $('hoje').onclick = () => { const t = new Date(); S.ano = t.getFullYear(); S.mes = t.getMonth(); carregar(); };
  $('legend').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const k = b.dataset.t; S.off = S.off.includes(k) ? S.off.filter(x => x !== k) : [...S.off, k]; salvarPref(); render(); };
  $('grid').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
  $('linhas').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
  $('prox').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
  $('status').onclick = e => { if (e.target.id === 'tentar') carregar({ base: true }); };
  $('fechar').onclick = () => $('dia').close();
  for (const d of ['dia', 'login', 'dlg']) $(d).addEventListener('click', e => { if (e.target === $(d)) $(d).close(); });
  $('loginX').onclick = () => $('login').close();
  document.addEventListener('click', e => { const b = e.target.closest('.info'); if (!b) return; e.preventDefault(); e.stopPropagation(); abrirAjuda(b.dataset.ajuda); }, true);
  $('ajudaOk').onclick = () => $('ajuda').close();
  $('ajuda').addEventListener('click', e => { if (e.target === $('ajuda')) $('ajuda').close(); });
  $('novoDia').onclick = () => { $('dia').close(); abrirForm({ data: S.sel }); };
  $('novo').onclick = () => abrirForm();
  $('imprimir').onclick = () => window.print();
  $('csv').onclick = csv;
  $('busca').oninput = e => { S.busca = e.target.value; lista(); };
  $('cancelar').onclick = () => $('dlg').close();
  $('form').onsubmit = enviarForm;
  $('fHs').onchange = atualizaHs;
  $('fData').onchange = () => { if (!S.form) atualizaRep(); };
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
  $('trocarSenha').onclick = () => abrirLogin('nova');
  $('sair').onclick = async () => { await api.signOut(); if (DEMO) await aposAuth(); };
  $('login').addEventListener('click', async e => {
    const lm = e.target.closest('[data-lm]'); if (lm) return abrirLogin(lm.dataset.lm);
    const dm = e.target.closest('[data-demo]');
    if (dm) { await api.entrarDemo(dm.dataset.demo); $('login').close(); await aposAuth(); }
  });
  $('loginBody').addEventListener('submit', enviarLogin);

  /* marcos */
  $('fPer').onsubmit = e => salvarMarco('p', e);
  $('fCom').onsubmit = e => salvarMarco('c', e);
  $('fOri').onsubmit = e => salvarMarco('o', e);
  $('pCancel').onclick = () => limparMarco('fPer', 'pId', 'pOk', 'Adicionar período');
  $('cCancel').onclick = () => limparMarco('fCom', 'cId', 'cOk', 'Adicionar data');
  $('oCancel').onclick = () => limparMarco('fOri', 'oId', 'oOk', 'Adicionar orientação');
  $('marcosView').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    for (const t of ['p', 'c', 'o']) {
      if (b.dataset[t + 'Ed']) return editarMarco(t, b.dataset[t + 'Ed']);
      if (b.dataset[t + 'Del']) return apagarMarco(t, b.dataset[t + 'Del']);
    }
  });

  /* administração */
  const val = s => document.querySelector(s)?.value.trim();
  $('permView').addEventListener('click', async e => {
    const t = e.target.closest('[data-tab]'); if (t) { S.admTab = t.dataset.tab; S.membrosOk = false; S.forcaAdm = true; return admin(); }
    const rm = e.target.closest('[data-rm]');
    if (rm) { const m = S.membros.find(x => x.email === rm.dataset.rm); if ((await ask('Remover pessoa', `Remover ${m?.nome || ''}? Ela perde o acesso de edição.`, [{ t: 'Remover', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delMembro(rm.dataset.rm), 'Pessoa removida.', { membros: true, base: false }); return; }
    const cp = e.target.closest('[data-cp-conv]');
    if (cp) { const m = S.membros.find(x => x.email === cp.dataset.cpConv); if (m) { try { await navigator.clipboard.writeText(msgConvite(m)); toast('Convite copiado. Cole no WhatsApp ou e-mail.'); } catch { toast('Não foi possível copiar. Use o botão WhatsApp.', true); } } return; }
    const wa = e.target.closest('[data-wa-conv]');
    if (wa) { const m = S.membros.find(x => x.email === wa.dataset.waConv); if (m) window.open('https://wa.me/?text=' + encodeURIComponent(msgConvite(m)), '_blank', 'noopener'); return; }
    const nc = e.target.closest('[data-novo-conv]');
    if (nc) { acao(() => api.novoConvite(nc.dataset.novoConv, gerarConvite(), expiraEm()), 'Novo convite gerado.', { membros: true, base: false }); return; }
    const sn = e.target.closest('[data-sv-nv]');
    if (sn) { const v = val(`[data-nome-nv="${sn.dataset.svNv}"]`); if (v) acao(() => api.renNivel(sn.dataset.svNv, v), 'Nível salvo.'); return; }
    const dn = e.target.closest('[data-del-nv]');
    if (dn) { if ((await ask('Excluir nível', 'As unidades desse nível ficam sem nível. Continuar?', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delNivel(dn.dataset.delNv), 'Nível excluído.'); return; }
    const su = e.target.closest('[data-sv-un]');
    if (su) { const id = su.dataset.svUn, nome = val(`[data-nome-un="${id}"]`); if (nome) acao(() => api.updUn(id, { nome, nivel: val(`[data-niv-un="${id}"]`), pai: val(`[data-pai-un="${id}"]`) }), 'Unidade salva.'); return; }
    const du = e.target.closest('[data-del-un]');
    if (du) { const u = U(du.dataset.delUn); if ((await ask('Excluir calendário', `Excluir "${u?.nome}" e TODAS as atividades dele? Não dá para desfazer.`, [{ t: 'Excluir tudo', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delUn(du.dataset.delUn), 'Calendário excluído.', { membros: true }); return; }
    const st = e.target.closest('[data-sv-tp]');
    if (st) { const id = st.dataset.svTp, nome = val(`[data-nome-tp="${id}"]`), cor = getPaleta(document.querySelector(`[data-cor="${id}"]`)); if (nome) acao(() => api.updTipo(id, nome, cor), 'Tipo salvo.'); return; }
    const dt = e.target.closest('[data-del-tp]');
    if (dt) { if ((await ask('Excluir tipo', 'As atividades desse tipo ficam "Sem tipo". Continuar?', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delTipo(dt.dataset.delTp), 'Tipo excluído.'); return; }
    const sd = e.target.closest('[data-sv-dv]');
    if (sd) { const id = sd.dataset.svDv, sigla = val(`[data-sigla-dv="${id}"]`); if (sigla) acao(() => api.updDiv(id, sigla, val(`[data-nome-dv="${id}"]`), getPaleta(document.querySelector(`[data-cor-dv="${id}"]`))), 'Divisão salva.'); return; }
    const dd = e.target.closest('[data-del-dv]');
    if (dd) { if ((await ask('Excluir divisão', 'Ela será removida das atividades. Continuar?', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delDiv(dd.dataset.delDv), 'Divisão excluída.'); }
  });
  $('permView').addEventListener('change', e => {
    const c = e.target;
    if (c.dataset.pm) {
      const m = S.membros.find(x => x.email === c.dataset.pm), un = U(c.dataset.un);
      acao(async () => {
        await api.setPerm(m.email, un.id, c.checked);
        if (c.checked) for (const f of descendentes(un.id)) if (m.perms.includes(f)) await api.setPerm(m.email, f, false);
      }, null, { membros: true, base: false });
    } else if (c.dataset.papel) acao(() => api.setPapel(c.dataset.papel, c.value), 'Função alterada.', { membros: true, base: false });
  });
  $('permView').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.id, v = id => $(id)?.value.trim();
    if (f === 'fMembro') acao(() => api.addMembro(v('mEmail').toLowerCase(), v('mNome'), $('mPapel').value, gerarConvite(), expiraEm()), 'Pessoa adicionada. Envie o convite a ela.', { membros: true, base: false });
    else if (f === 'fNivN') acao(() => api.addNivel(v('novoNivel'), S.niveis.length), 'Nível criado.');
    else if (f === 'fUnN') acao(() => api.addUn(v('novaUn'), $('nUnNivel').value, $('nUnPai').value), 'Unidade criada.');
    else if (f === 'fTipoN') acao(() => api.addTipo(v('tNome'), getPaleta($('tCor'))), 'Tipo criado.');
    else if (f === 'fDivN') acao(() => api.addDiv(v('dSigla'), v('dNome'), getPaleta($('dCor'))), 'Divisão criada.');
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
  $('fRep').innerHTML = opcoesRep(hojeK());
  setPaleta($('pCor'), '#f2b300');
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
  const cv = new URLSearchParams(location.search).get('convite');
  if (cv && !DEMO) {
    history.replaceState(null, '', location.pathname);
    if (!S.sessao) abrirLogin('criar', cv);
  }
  await carregar({ base: true });
}
iniciar();
})();
