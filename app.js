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
const GRUPOS_HIST = { todos: null, atividades: ['atividades'], marcos: ['periodos', 'comemorativas', 'orientacoes'], estrutura: ['unidades', 'niveis', 'tipos', 'divisoes'] };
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
  legenda: ['Cores e símbolos do calendário', 'Cada cor é um tipo de atividade. Toque em uma cor para esconder ou mostrar aquele tipo.\n\nNo calendário:\n• Toque em um dia para ver as atividades (e criar uma nova, se você tiver permissão).\n• Pontinhos (no celular) ou etiquetas = atividades do dia.\n• Barra colorida = período (ex.: recesso, semana da juventude) ou feriado.\n• Estrela = data comemorativa.\n• Atividades de vários dias aparecem em todos os dias.\n\nO administrador cria e muda os tipos em Admin → Tipos e divisões.'],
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
  a_unidades: ['Calendários (unidades)', 'Cada item é um calendário da organização.\n\n• "Adicionar dentro" cria uma unidade dentro daquela (ex.: um bloco dentro de um distrito).\n• O lápis edita o nome, o nível ou muda de lugar.\n• Quem está dentro enxerga também as atividades das unidades de cima.\n• Excluir apaga as atividades da unidade, e só é possível se não houver nada dentro dela.'],
  a_tipos: ['Tipos de atividade', 'Categoria da atividade com uma cor (ex.: Celebração, Reunião). Aparece na legenda do calendário.'],
  a_divisoes: ['Divisões', 'Etiquetas de público (ex.: DF, DS, JS). Uma atividade pode ter várias; sem nenhuma, vale para todos. Quem vê o calendário pode filtrar por divisão.'],
  a_importar: ['Importar planilha', 'Cadastra de uma vez um calendário inteiro a partir de um arquivo CSV (Excel ou Planilhas Google "Salvar como CSV").\n\n1) Escolha o calendário de destino.\n2) Escolha o arquivo (ou use o calendário 2027 do projeto).\n3) Confira a pré-visualização: nada é gravado até você clicar em Importar.\n\nO que já existe (mesma data e nome) é pulado, então dá para importar de novo sem duplicar.\n\nO arquivo-modelo mostra as colunas e como preencher.\n\nOs nomes das colunas são flexíveis: "Atividade", "Data", "Início", "Local", "Responsável", "Calendário"... são reconhecidos. Sem a coluna "registro", cada linha é uma atividade. Vale também o arquivo que o botão "Baixar planilha" da Lista gera.'],
  a_backup: ['Cópia de segurança', 'Baixa um arquivo (.json) com todo o conteúdo do calendário: unidades, níveis, tipos, divisões, atividades, períodos, datas anuais e orientações.\n\nNão inclui pessoas, e-mails nem senhas. Guarde o arquivo num lugar seguro.'],
  a_zerar: ['Zona de perigo (somente DEV)', 'Apaga dados do app e NÃO dá para desfazer, a não ser que você tenha a cópia de segurança.\n\n• "Só o conteúdo": apaga atividades, períodos, feriados, datas anuais e orientações. Mantém a estrutura, os tipos e as pessoas.\n• "Tudo": apaga também unidades, níveis, tipos e divisões.\n\nNunca apaga as pessoas cadastradas nem as contas de login. Só a conta DEV consegue, e o banco também confere isso.'],
  a_copiar: ['Copiar um ano para outro', 'Cria o calendário de um ano novo a partir de um ano que já existe.\n\n• Atividades: copia todas, mantendo horário, local, tipo e divisões.\n• Períodos: semanas, recesso etc. Feriados não são copiados (mudam de data); cadastre os do ano novo em Marcos.\n• Orientações: copia os textos para o ano novo.\n\n"Mesmo dia da semana" mantém, por exemplo, a reunião de quarta-feira em uma quarta-feira. O que já existir no ano novo é pulado, então dá para copiar de novo sem duplicar. Depois confira e ajuste o que mudou.'],
  instalar_ios: ['Instalar no iPhone / iPad', 'No Safari:\n\n1) Toque no botão Compartilhar (quadrado com a seta para cima).\n2) Role e toque em "Adicionar à Tela de Início".\n3) Toque em Adicionar.\n\nO Nittei passa a abrir como um aplicativo, com o ícone na tela inicial. Precisa de internet para mostrar o calendário.'],
  a_historico: ['Histórico de alterações', 'Mostra quem criou, alterou ou excluiu atividades, marcos e a estrutura, e quando.\n\nPara alterações, aparece o que mudou (antes → depois). Só administradores veem. Registros com mais de 1 ano são apagados sozinhos.\n\nO que foi feito pela manutenção do sistema aparece como "Manutenção do sistema".'],
  a_folha: ['Folha mensal em PDF', 'Monta sozinha a folha do mês, no mesmo desenho da planilha: uma linha por dia, faixas coloridas para os períodos, feriados em amarelo e, no rodapé, as orientações e as datas especiais.\n\nEscolha o calendário (e se inclui o que está dentro dele), a divisão, o mês ou o ano inteiro. Ela abre numa nova aba: toque em "Imprimir / Salvar como PDF" e escolha "Salvar como PDF" para guardar ou enviar pelo WhatsApp.\n\nSe nada abrir, permita pop-ups para este site.'],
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
const gerarSenha = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(10))].map(x => A[x % 32]).join(''); };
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
    async session() { const { data } = await sb.auth.getSession(); return data.session ? { email: data.session.user.email.toLowerCase(), trocar: !!data.session.user.user_metadata?.trocar_senha } : null; },
    onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s ? { email: s.user.email.toLowerCase() } : null)); },
    async signIn(email, senha) { ok(await sb.auth.signInWithPassword({ email, password: senha })); },
    async signUp(email, senha, convite) {
      const d = ok(await sb.auth.signUp({ email, password: senha, options: { data: { convite }, emailRedirectTo: location.href.split('#')[0] } }));
      return !!d.session;
    },
    async reset(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })); },
    async novaSenha(senha) { ok(await sb.auth.updateUser({ password: senha, data: { trocar_senha: false } })); },
    async redefinirSenha(email, senha) { ok(await sb.rpc('redefinir_senha', { alvo: email, nova: senha })); },
    async signOut() { await sb.auth.signOut(); },
    async eu(email) {
      const m = ok(await sb.from('membros').select('*').eq('email', email).maybeSingle());
      if (!m) return null;
      const p = ok(await sb.from('permissoes').select('unidade_id').eq('email', email));
      return { email, nome: m.nome, papel: m.papel, perms: p.map(x => x.unidade_id) };
    },
    async backup() {
      const out = { app: 'Nittei', versao: 1, gerado_em: new Date().toISOString() };
      for (const t of ['niveis', 'unidades', 'tipos', 'divisoes', 'atividades', 'periodos', 'comemorativas', 'orientacoes']) {
        const rows = [];
        for (let f = 0; ; f += 1000) { const r = ok(await sb.from(t).select('*').range(f, f + 999)); rows.push(...r); if (r.length < 1000) break; }
        out[t] = rows;
      }
      return out;
    },
    async historico({ de = 0, n = 50, grupo = 'todos' } = {}) {
      let q = sb.from('historico').select('*').order('criado_em', { ascending: false }).order('id', { ascending: false }).range(de, de + n - 1);
      const g = GRUPOS_HIST[grupo]; if (g) q = q.in('tabela', g);
      return ok(await q);
    },
    async zerar(escopo, confirmacao) { ok(await sb.rpc('zerar_dados', { escopo, confirmacao })); },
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
    inserirPeriodos: l => ins('periodos', l.map(p => ({ unidade_id: p.un, titulo: p.titulo, categoria: p.cat, data_ini: p.ini, data_fim: p.fim, cor: p.cor }))),
    inserirComs: l => ins('comemorativas', l.map(c => ({ unidade_id: c.un, mes: c.mes, dia: c.dia, titulo: c.titulo, categoria: c.cat }))),
    inserirOris: l => ins('orientacoes', l.map(o => ({ unidade_id: o.un, texto: o.texto, ano: o.ano, mes_ini: o.mi, mes_fim: o.mf }))),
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
  const K = 'agenda-demo-v4';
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
      { email: 'joao@demo', nome: 'João Pereira', papel: 'editor', perms: ['d1'] },
      { email: 'dev@demo', nome: 'Conta DEV (demonstração)', papel: 'dev', perms: [] }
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
  const COL = { un: 'unidade_id', tipo: 'tipo_id', ini: 'hora_inicio', fim: 'hora_fim', ate: 'data_fim', hs: 'hora_status', resp: 'responsavel', desc: 'descricao', modal: 'modalidade', real: 'realizacao', divs: 'divisoes' };
  const logD = (tabela, acao, titulo, extra = {}) => {
    const eu_ = em(D.sessao); D.hist = D.hist || [];
    D.hist.unshift({ id: uid(), criado_em: new Date().toISOString(), quem: eu_?.papel === 'dev' ? 'Manutenção do sistema' : (eu_?.nome || 'Sistema'), tabela, acao, titulo, unidade_nome: null, data_ref: null, mudancas: null, ...extra });
    D.hist = D.hist.slice(0, 300);
  };
  return {
    demo: true,
    async base() { return cp({ un: D.un, niveis: D.niveis, tipos: D.tipos, divs: D.divs }); },
    async eventos(de, ate) { return cp(D.ev.filter(e => e.data <= ate && fimDe(e) >= de)); },
    async marcos(de, ate) {
      return cp({ periodos: D.periodos.filter(p => p.ini <= ate && p.fim >= de), com: D.com, ori: D.ori.filter(o => o.ano >= +de.slice(0, 4) && o.ano <= +ate.slice(0, 4)) });
    },
    async session() { return D.sessao ? { email: D.sessao } : null; },
    async redefinirSenha() {},
    onAuth() {},
    contasDemo() { return cp(D.membros); },
    async entrarDemo(email) { D.sessao = email; save(); },
    async signOut() { D.sessao = null; save(); },
    async eu(email) { const m = em(email); return m ? cp(m) : null; },
    async backup() { return cp({ app: 'Nittei (demo)', versao: 1, gerado_em: new Date().toISOString(), niveis: D.niveis, unidades: D.un, tipos: D.tipos, divisoes: D.divs, atividades: D.ev, periodos: D.periodos, comemorativas: D.com, orientacoes: D.ori }); },
    async zerar(escopo, conf) {
      if (em(D.sessao)?.papel !== 'dev') throw new Error('Apenas a conta DEV pode zerar os dados.');
      if (conf !== 'ZERAR') throw new Error('Confirmação inválida.');
      D.ev = []; D.periodos = []; D.com = []; D.ori = [];
      logD('sistema', 'ZERAR', escopo === 'tudo' ? 'Todos os dados foram apagados' : 'O conteúdo do calendário foi apagado');
      if (escopo === 'tudo') { D.un = []; D.niveis = []; D.tipos = []; D.divs = []; D.membros.forEach(m => { m.perms = []; }); }
      save();
    },
    async inserir(l) { D.ev.push(...cp(l)); l.slice(0, 20).forEach(e => logD('atividades', 'INSERT', e.titulo, { unidade_nome: D.un.find(u => u.id === e.un)?.nome, data_ref: e.data })); save(); },
    async historico({ de = 0, n = 50, grupo = 'todos' } = {}) { const g = GRUPOS_HIST[grupo]; return cp((D.hist || []).filter(h => !g || g.includes(h.tabela)).slice(de, de + n)); },
    async atualizar(id, p) {
      const e = D.ev.find(x => x.id === id);
      if (e) {
        const mud = {}; for (const k in p) if (JSON.stringify(e[k]) !== JSON.stringify(p[k])) mud[COL[k] || k] = [e[k] ?? null, p[k] ?? null];
        Object.assign(e, cp(p));
        if (Object.keys(mud).length) logD('atividades', 'UPDATE', e.titulo, { unidade_nome: D.un.find(u => u.id === e.un)?.nome, data_ref: e.data, mudancas: mud });
      }
      save();
    },
    async atualizarSerie(s, desde, p) { D.ev.filter(e => e.serie === s && e.data >= desde).forEach(e => Object.assign(e, cp(p))); save(); },
    async apagar(id) { const e = D.ev.find(x => x.id === id); if (e) logD('atividades', 'DELETE', e.titulo, { unidade_nome: D.un.find(u => u.id === e.un)?.nome, data_ref: e.data }); D.ev = D.ev.filter(e => e.id !== id); save(); },
    async apagarSerie(s, desde) { D.ev = D.ev.filter(e => !(e.serie === s && e.data >= desde)); save(); },
    async membros() { const eu_ = em(D.sessao); return cp(D.membros.filter(m => m.papel !== 'dev' || eu_?.papel === 'dev')).map(m => ({ ...m, conta: !m.convite, expira: m.expira || null })); },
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
    async inserirPeriodos(l) { l.forEach(p => D.periodos.push({ id: uid(), ...cp(p) })); save(); },
    async inserirComs(l) { l.forEach(c => D.com.push({ id: uid(), ...cp(c) })); save(); },
    async inserirOris(l) { l.forEach(o => D.ori.push({ id: uid(), ...cp(o) })); save(); },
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
  admTab: 'pessoas', membros: [], membrosOk: false, carregando: true, erro: '', form: null,
  orientAberto: !matchMedia('(max-width:700px)').matches, filtrosAberto: !matchMedia('(max-width:700px)').matches, forcaAdm: false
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
const isDev = () => S.me?.papel === 'dev';
const isAdm = () => S.me?.papel === 'admin' || S.me?.papel === 'dev';
function pode(unId) {
  if (!S.me) return false;
  if (isAdm()) return true;
  return ancestrais(unId).some(a => S.me.perms.includes(a));
}
const podeMarco = un => un ? pode(un) : isAdm();
const editaveis = () => S.un.filter(u => pode(u.id));
const unNome = id => id ? (U(id)?.nome || '?') : 'Todos os calendários';
function conjuntoDe(un, abaixo) { // null = tudo
  if (un === 'all' || !U(un)) return null;
  const s = new Set(ancestrais(un));
  if (abaixo) descendentes(un).forEach(i => s.add(i));
  return s;
}
function conjuntoVisivel() { return conjuntoDe(S.filtro, S.abaixo); }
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
  $('conta').hidden = !logado;
  $('trocarSenha').hidden = DEMO;
  if (logado) contaInfo();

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
  $('filtrosResumo').textContent = unNome(S.filtro === 'all' ? null : S.filtro) + (S.divs.length ? ' · ' + (S.divisao && DV(S.divisao) ? DV(S.divisao).sigla : 'Todas as divisões') : '');
  $('filtrosBox').open = S.filtrosAberto;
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

const rotuloPapel = p => p === 'dev' ? 'DEV (manutenção do sistema)' : p === 'admin' ? 'Administrador' : 'Manutenção';
function contaInfo() {
  const m = S.me;
  let h = `<div class="conta-id">${ic('account_circle')}<div><b>${esc(m ? (m.papel === 'dev' ? 'Conta de manutenção' : m.nome) : 'Sem acesso de edição')}</b><small>${esc(S.sessao.email)}</small></div></div>`;
  if (!m) h += '<p class="conta-p">O seu e-mail ainda não foi liberado para editar. Peça ao administrador para cadastrá-lo em Admin → Pessoas.</p>';
  else {
    h += `<p class="conta-p"><b>Função:</b> ${rotuloPapel(m.papel)}</p>`;
    h += `<p class="conta-p"><b>Pode editar:</b> ${m.papel !== 'editor' ? 'todos os calendários' : m.perms.length ? m.perms.map(p => esc(U(p)?.nome || '?') + (filhos(p).length ? ' (e tudo abaixo)' : '')).join(', ') : 'nenhum calendário liberado ainda'}</p>`;
  }
  $('contaInfo').innerHTML = h;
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
/* separa a sigla do começo do título ("[CLP] Dia dos..." -> "[CLP] " + "Dia dos...") para o celular mostrar só o nome */
function partesTitulo(t) { const m = String(t).match(/^((?:\[[^\]]+\]\s*|\([^)]+\)\s*)+)(.+)$/); return m ? [m[1], m[2]] : ['', String(t)]; }
const chipTexto = e => { const [tg, resto] = partesTitulo(e.titulo); return `<i class="ch">${chipHora(e)}</i>${tg ? `<i class="tg">${esc(tg)}</i>` : ''}${esc(resto)}`; };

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
      ${l.slice(0, 3).map((e, n) => `<span class="chip${n === 2 ? ' c3' : ''}" style="background:${esc(T(e.tipo).cor)};color:${corTxt(T(e.tipo).cor)}">${chipTexto(e)}</span>`).join('')}
      ${l.length > 3 ? `<span class="more dd">+${l.length - 3} mais</span>` : ''}
      ${l.length > 2 ? `<span class="more mm">+${l.length - 2}</span>` : ''}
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
    <div class="evinfo"><b>${esc(e.titulo)}</b><span class="tp" style="background:${esc(t.cor)};color:${txt(t.cor)}">${esc(t.nome)}</span>${e.divs.map(i => DV(i) ? `<span class="tp dv" style="background:${esc(DV(i).cor)};color:${txt(DV(i).cor)}">${esc(DV(i).sigla)}</span>` : '').join('')}
    <div class="meta">${e.ate ? `<span class="mi">${ic('date_range')}${fmtCurto(e.data)} a ${fmtCurto(e.ate)}</span>` : ''}<span class="mi">${ic('temple_buddhist')}${esc(U(e.un)?.nome)}</span><span class="mi">${ic('location_on')}${esc(e.local) || 'Local a definir'}${e.modal ? ` · ${MODAL[e.modal]}` : ''}</span><span class="mi">${ic('person')}${esc(e.resp) || 'A definir'}</span>${e.real ? `<span class="mi">${ic('groups')}${esc(e.real)}</span>` : ''}</div>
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
  const tabs = [['pessoas', ic('group') + '<span class="tl">Pessoas e permissões</span><span class="ts">Pessoas</span>'], ['estrutura', ic('account_tree') + '<span class="tl">Estrutura</span><span class="ts">Estrutura</span>'], ['tipos', ic('palette') + '<span class="tl">Tipos e divisões</span><span class="ts">Tipos</span>'], ['importar', ic('database') + '<span class="tl">Importar e dados</span><span class="ts">Dados</span>'], ['historico', ic('history') + '<span class="tl">Histórico</span><span class="ts">Histórico</span>']];
  $('admTabs').innerHTML = tabs.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${S.admTab === k}">${n}</button>`).join('');
  const B = $('admBody');
  const ativo = document.activeElement;
  if (!S.forcaAdm && ativo && B.contains(ativo) && ativo.matches('input,select,textarea')) return; // não apaga o que está sendo digitado
  S.forcaAdm = false;
  if (S.admTab === 'pessoas') {
    if (!S.membrosOk) { B.innerHTML = '<p class="empty">Carregando…</p>'; try { S.membros = await api.membros(); S.membrosOk = true; } catch (e) { B.innerHTML = `<p class="erro">${esc(msgErro(e))}</p>`; return; } if (S.view !== 'perm' || S.admTab !== 'pessoas') return; }
    const arv = arvore();
    const statusConta = m => m.conta ? `<div class="conv ok">${ic('check_circle')} Conta ativa<button class="btn" data-reset="${esc(m.email)}">${ic('lock_reset')} Redefinir senha</button></div>`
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
    const arv = arvore();
    B.innerHTML = `<div class="intro">${ic('lightbulb')}<div><b>Monte a organização de cima para baixo.</b> Cada item abaixo é um calendário. Quem está <i>dentro</i> de um item enxerga também as atividades dele. Para começar, adicione a unidade do topo e depois use <b>Adicionar dentro</b> em cada uma. ${inf('a_unidades')}</div></div>
    <div class="treehead"><h3>Calendários</h3><button class="btn main" data-un-add="">${ic('add')} Adicionar no topo</button></div>
    <div class="tree2">${arv.map(({ u, prof }) => {
      const nf = filhos(u.id).length;
      return `<div class="node" style="--d:${Math.min(prof, 6)}"><span class="nodeico">${ic(prof ? 'subdirectory_arrow_right' : 'account_tree')}</span><div class="nodetxt"><b>${esc(u.nome)}</b>${nomeNivel(u) ? `<span class="badge">${esc(nomeNivel(u))}</span>` : ''}${nf ? `<small>${nf} dentro</small>` : ''}</div><span class="nodebtns"><button class="btn" data-un-add="${u.id}" title="Adicionar uma unidade dentro de ${esc(u.nome)}">${ic('add')} Adicionar dentro</button><button class="btn" data-un-ed="${u.id}" aria-label="Editar ${esc(u.nome)}" title="Editar">${ic('edit')}</button><button class="btn bad" data-del-un="${u.id}" aria-label="Excluir ${esc(u.nome)}" ${nf ? 'disabled title="Primeiro mova ou exclua o que está dentro dela"' : 'title="Excluir"'}>${ic('delete')}</button></span></div>`;
    }).join('') || '<p class="empty">Nenhuma unidade ainda. Comece adicionando a unidade do topo.</p>'}</div>
    <details class="nivdet"><summary>Nomes dos níveis (Sede, Distrito, Bloco...) ${inf('a_niveis')}</summary>
      <p class="hint" style="display:block">Só rótulos para identificar cada degrau. Mudar o nome aqui muda em todas as unidades daquele nível.</p>
      <div class="list">${S.niveis.map(n => `<div class="row"><input data-nome-nv="${n.id}" value="${esc(n.nome)}" maxlength="60" aria-label="Nome do nível"><button class="btn" data-sv-nv="${n.id}">Salvar</button><button class="btn bad" data-del-nv="${n.id}">Excluir</button></div>`).join('') || '<p class="empty">Nenhum nível.</p>'}</div>
      <form class="row" id="fNivN" style="margin-top:10px"><input id="novoNivel" required maxlength="60" placeholder="Novo nível (ex.: Regional)"><button class="btn">Criar nível</button></form>
    </details>`;
  } else if (S.admTab === 'historico') {
    if (!S.histOk) {
      B.innerHTML = '<p class="empty">Carregando…</p>';
      try { await carregarHist(true); } catch (e) { B.innerHTML = `<p class="erro">${esc(msgErro(e))}</p>`; return; }
      if (S.view !== 'perm' || S.admTab !== 'historico') return;
    }
    B.innerHTML = histHtml();
  } else if (S.admTab === 'importar') {
    const destino = S.impUn && U(S.impUn) ? S.impUn : (arvore()[0]?.u.id || '');
    S.impUn = destino;
    B.innerHTML = `<div class="intro">${ic('upload_file')}<div><b>Importe um calendário inteiro de uma planilha.</b> Você vê tudo antes de gravar, e o que já existe é pulado. ${inf('a_importar')}</div></div>
    <div class="impbox">
      <label class="fld grow"><span class="lt">1. Calendário de destino</span><select id="impUn">${opcoesUn(null, false)}</select></label>
      <div><span class="lt"><b>2. Arquivo</b></span><div class="rowbtns2" style="margin-top:6px">
        <button class="btn main" data-imp="exemplo">${ic('event')} Usar o calendário 2027 do projeto</button>
        <label class="btn filebtn">${ic('folder_open')} Escolher arquivo CSV<input type="file" id="impFile" accept=".csv,text/csv" hidden></label>
        <button class="btn" data-imp="modelo">${ic('download')} Baixar modelo</button>
      </div></div>
      <div id="impPrev">${impPrev()}</div>
    </div>
    <h3>Cópia de segurança ${inf('a_backup')}</h3>
    <p class="hint" style="display:block">Baixa um arquivo com todo o conteúdo do calendário. Não inclui pessoas nem senhas.</p>
    <button class="btn" data-dado="backup">${ic('download')} Baixar cópia de segurança</button>
    <h3>Copiar um ano para outro ${inf('a_copiar')}</h3>
    <div class="copybox">
      <div class="row">
        <label class="fld"><span>Copiar de</span><select id="cpDe">${anosOpts(new Date().getFullYear())}</select></label>
        <label class="fld"><span>Para</span><select id="cpPara">${anosOpts(new Date().getFullYear() + 1)}</select></label>
      </div>
      <label class="ck"><input type="checkbox" id="cpAtiv" checked><span>Atividades (de todos os calendários)</span></label>
      <label class="ck"><input type="checkbox" id="cpPer" checked><span>Períodos (semanas, recesso...). Feriados não são copiados, porque mudam de data</span></label>
      <label class="ck"><input type="checkbox" id="cpOri" checked><span>Orientações do mês</span></label>
      <label class="ck"><input type="radio" name="cpModo" value="semana" checked><span><b>Mesmo dia da semana</b> (recomendado): uma quarta-feira vira a quarta-feira mais próxima da mesma data</span></label>
      <label class="ck"><input type="radio" name="cpModo" value="data"><span><b>Mesma data</b> (dia e mês): o dia da semana muda</span></label>
      <div><button class="btn main" data-cp="go">${ic('content_copy')} Copiar</button></div>
      ${S.cpRes ? `<p class="ok-msg">${ic('check_circle')} ${esc(S.cpRes)}</p>` : ''}
    </div>
    ${isDev() ? `<section class="perigo"><h3>${ic('warning')} Zona de perigo · somente DEV ${inf('a_zerar')}</h3>
      <p style="margin:0">Apaga dados do app. <b>Não dá para desfazer</b> (só pela cópia de segurança).</p>
      <label class="ck"><input type="radio" name="zScope" value="conteudo" checked><span><b>Só o conteúdo do calendário</b>: atividades, períodos, feriados, datas anuais e orientações. Mantém unidades, tipos, divisões e pessoas.</span></label>
      <label class="ck"><input type="radio" name="zScope" value="tudo"><span><b>Tudo</b>: além do conteúdo, apaga unidades, níveis, tipos e divisões. Mantém só as pessoas e as contas.</span></label>
      <label class="ck"><input type="checkbox" id="zBackup" checked><span>Baixar uma cópia de segurança antes de apagar</span></label>
      <label class="fld grow"><span>Digite <b>ZERAR</b> para liberar o botão</span><input id="zConf" autocomplete="off" placeholder="ZERAR" style="max-width:260px"></label>
      <div><button class="btn bad" id="zGo" disabled>${ic('delete_forever')} Apagar dados</button></div></section>` : ''}`;
    $('impUn').value = destino;
  } else {
    const lin = (kind, id, esquerda, meio) => `<div class="drow">${esquerda}<span class="dtxt">${meio}</span><span class="nodebtns"><button class="btn" data-it-ed="${kind}:${id}" aria-label="Editar" title="Editar">${ic('edit')}</button><button class="btn bad" data-it-del="${kind}:${id}" aria-label="Excluir" title="Excluir">${ic('delete')}</button></span></div>`;
    B.innerHTML = `<div class="twocol">
      <section>
        <div class="treehead"><h3>Tipos de atividade ${inf('a_tipos')}</h3><button class="btn main" data-it-add="tipo">${ic('add')} Novo tipo</button></div>
        <div class="dense">${S.tipos.map(t => lin('tipo', t.id, `<span class="sw" style="background:${esc(t.cor)}"></span>`, `<b>${esc(t.nome)}</b>`)).join('') || '<p class="empty">Nenhum tipo ainda.</p>'}</div>
      </section>
      <section>
        <div class="treehead"><h3>Divisões ${inf('a_divisoes')}</h3><button class="btn main" data-it-add="div">${ic('add')} Nova divisão</button></div>
        <div class="dense">${S.divs.map(d => lin('div', d.id, `<span class="dvtag big" style="background:${esc(d.cor)};color:${corTxt(d.cor)}">${esc(d.sigla)}</span>`, d.nome ? esc(d.nome) : '<small>sem nome completo</small>')).join('') || '<p class="empty">Nenhuma divisão ainda.</p>'}</div>
      </section>
    </div>`;
  }
}

/* ---- janela de criar/editar unidade ---- */
function proxNivel(paiId) {
  const p = paiId ? U(paiId) : null;
  if (!p) return S.niveis[0]?.id || '';
  const i = S.niveis.findIndex(n => n.id === p.nivel);
  return (i >= 0 && S.niveis[i + 1] ? S.niveis[i + 1].id : p.nivel) || '';
}
function abrirUn({ id, pai } = {}) {
  S.unEdit = id || null;
  const u = id ? U(id) : null;
  $('unT').textContent = u ? `Editar "${u.nome}"` : pai ? `Nova unidade dentro de "${U(pai)?.nome}"` : 'Nova unidade no topo';
  $('unNome').value = u ? u.nome : '';
  $('unNivel').innerHTML = '<option value="">— sem nível —</option>' + S.niveis.map(n => `<option value="${n.id}">${esc(n.nome)}</option>`).join('');
  $('unNivel').value = u ? (u.nivel || '') : proxNivel(pai);
  const fora = u ? [u.id, ...descendentes(u.id)] : [];
  $('unPai').innerHTML = '<option value="">— Nenhuma (fica no topo) —</option>' + arvore().filter(x => !fora.includes(x.u.id)).map(({ u: x, prof }) => `<option value="${x.id}">${'\u00A0\u00A0\u00A0'.repeat(prof)}${prof ? '↳ ' : ''}${esc(x.nome)}</option>`).join('');
  $('unPai').value = u ? (u.pai || '') : (pai || '');
  $('unOk').textContent = u ? 'Salvar' : 'Criar unidade';
  $('unErro').hidden = true; $('unOk').disabled = false;
  $('unDlg').showModal(); $('unNome').focus();
}
async function enviarUn(e) {
  e.preventDefault();
  const nome = $('unNome').value.trim(); if (!nome) return;
  $('unOk').disabled = true; $('unErro').hidden = true;
  try {
    if (S.unEdit) await api.updUn(S.unEdit, { nome, nivel: $('unNivel').value, pai: $('unPai').value });
    else await api.addUn(nome, $('unNivel').value, $('unPai').value);
    $('unDlg').close(); toast(S.unEdit ? 'Unidade salva.' : 'Unidade criada.');
    S.forcaAdm = true; await carregar({ base: true });
  } catch (x) { $('unErro').textContent = msgErro(x); $('unErro').hidden = false; }
  $('unOk').disabled = false;
}

/* ---------------- importar planilha (CSV) ---------------- */
/* Nomes de coluna aceitos (sem acento, maiúsculas ou pontuação): cada um vira a coluna padrão do Nittei */
const ALIAS_CSV = {
  registro: ['registro', 'tipo de registro'],
  titulo: ['titulo', 'atividade', 'nome', 'nome da atividade', 'evento', 'descricao', 'assunto'],
  data: ['data', 'data inicio', 'data inicial', 'date'],
  data_fim: ['data fim', 'data final', 'data de fim', 'data termino', 'termina em', 'ate'],
  horario: ['horario', 'hora', 'hora inicio', 'horario inicio', 'inicio', 'hora de inicio'],
  fim: ['fim', 'hora fim', 'horario fim', 'termino', 'hora termino', 'hora de fim'],
  tipo: ['tipo', 'tipo de atividade', 'categoria'],
  divisoes: ['divisoes', 'divisao', 'publico'],
  modalidade: ['modalidade', 'formato'],
  cor: ['cor'],
  local: ['local', 'onde', 'endereco'],
  responsavel: ['responsavel', 'responsaveis', 'quem'],
  real: ['quem realiza', 'realiza', 'realizacao'],
  calendario: ['calendario', 'celula distrito', 'celula', 'distrito', 'unidade', 'regiao'],
  observacoes: ['observacoes', 'observacao', 'obs', 'notas', 'detalhes'],
  ano: ['ano'], mes_ini: ['mes ini', 'mes inicio', 'mes inicial'], mes_fim: ['mes fim', 'mes final'], marca: ['marca']
};
const semAcento = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
function chaveCSV(h) {
  const n = semAcento(h);
  for (const [k, lista] of Object.entries(ALIAS_CSV)) if (lista.includes(n) || n.replace(/ /g, '_') === k) return k;
  return '';
}
function lerHorario(txt) {
  const h = (txt || '').trim().toLowerCase();
  if (!h) return { hs: 'a_definir' };
  if (/dia\s*(todo|inteiro)/.test(h)) return { hs: 'dia_inteiro' };
  if (/definir/.test(h)) return { hs: 'a_definir' };
  const m = h.match(/^(\d{1,2}(?:[:h]\d{2})?h?)\s*(?:-|–|—|~|a|à|às|as|ate|até)\s*(\d{1,2}(?:[:h]\d{2})?h?)$/);
  if (m) { const i = isoHora(m[1]), f = isoHora(m[2]); return i ? { hs: 'definido', ini: i, fim: f && f > i ? f : '' } : { erro: true }; }
  const i = isoHora(h);
  return i ? { hs: 'definido', ini: i } : { erro: true };
}
function parseCSV(txt) {
  txt = txt.replace(/^\uFEFF/, '');
  const prim = txt.split(/\r?\n/)[0] || '';
  const d = (prim.match(/;/g) || []).length >= (prim.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let r = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === d) { r.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; r.push(c); c = ''; if (r.some(x => x.trim() !== '')) rows.push(r); r = []; }
    else c += ch;
  }
  r.push(c); if (r.some(x => x.trim() !== '')) rows.push(r);
  if (!rows.length) return [];
  const cab = rows[0].map(x => chaveCSV(x));
  const out = rows.slice(1).map((l, i) => { const o = { _linha: i + 2 }; cab.forEach((k, j) => { if (k && o[k] === undefined) o[k] = (l[j] ?? '').trim(); }); return o; });
  out.meta = { reconhecidas: [...new Set(cab.filter(Boolean))], ignoradas: rows[0].filter((_, j) => !cab[j]).map(x => x.trim()).filter(Boolean) };
  return out;
}
function isoData(s) {
  s = (s || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), y, mo, d;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else return null;
  const t = new Date(y, mo - 1, d);
  return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d ? `${y}-${pad(mo)}-${pad(d)}` : null;
}
function isoHora(s) {
  const m = (s || '').trim().toLowerCase().match(/^(\d{1,2})(?:[:h]\s*(\d{2}))?\s*h?(?:rs?)?$/);
  if (!m || +m[1] > 23 || (m[2] && +m[2] > 59)) return null;
  return pad(+m[1]) + ':' + (m[2] || '00');
}
function corDaPaleta(s) {
  s = (s || '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  return PALETA.find(([n]) => n.toLowerCase() === s)?.[1] || null;
}
function planejarImport(linhas) {
  const p = { ativ: [], per: [], com: [], ori: [], avisos: [], tiposNovos: new Set(), divsNovas: new Set(), total: linhas.length, meta: linhas.meta || { reconhecidas: [], ignoradas: [] } };
  const aviso = (l, m) => p.avisos.push(`Linha ${l._linha}: ${m}`);
  for (const l of linhas) {
    const reg = (l.registro || (l.titulo && l.data ? 'atividade' : '')).toLowerCase();
    if (reg === 'atividade') {
      const data = isoData(l.data), ate = l.data_fim ? isoData(l.data_fim) : null;
      if (!l.titulo) { aviso(l, 'atividade sem título (pulada).'); continue; }
      if (!data) { aviso(l, `data inválida em "${l.titulo}" (pulada).`); continue; }
      if (l.data_fim && (!ate || ate < data)) { aviso(l, `data de fim inválida em "${l.titulo}" (pulada).`); continue; }
      const hr = lerHorario(l.horario);
      let hs = hr.hs, ini = hr.ini || null, fim = hr.fim || '';
      if (hr.erro) { aviso(l, `horário "${l.horario}" inválido em "${l.titulo}" (ficou "a definir").`); hs = 'a_definir'; }
      if (hs === 'definido' && l.fim && !fim) { const f = isoHora(l.fim); if (f && f > ini && !ate) fim = f; else aviso(l, `horário de fim ignorado em "${l.titulo}".`); }
      if (l.calendario && !S.un.some(u => u.nome.toLowerCase() === l.calendario.toLowerCase())) aviso(l, `calendário "${l.calendario}" não existe (usou o destino escolhido).`);
      const divs = (l.divisoes || '').split(/[+,/;]/).map(x => x.trim().toUpperCase()).filter(Boolean);
      divs.forEach(sg => { if (!S.divs.some(d => d.sigla.toUpperCase() === sg)) p.divsNovas.add(sg); });
      if (l.tipo && !/^sem tipo$/i.test(l.tipo) && !S.tipos.some(t => t.nome.toLowerCase() === l.tipo.toLowerCase())) p.tiposNovos.add(l.tipo);
      const mod = (l.modalidade || '').toLowerCase();
      p.ativ.push({ titulo: l.titulo, data, ate: ate === data ? null : ate, hs, ini, fim, tipoNome: /^sem tipo$/i.test(l.tipo || '') ? '' : (l.tipo || ''), divsSig: divs, modal: /presencial e online|h[ií]brido/.test(mod) ? 'hibrido' : mod.startsWith('online') ? 'online' : mod.startsWith('presencial') ? 'presencial' : '', desc: l.observacoes || '', local: l.local || '', resp: l.responsavel || '', real: l.real || '', calNome: l.calendario || '', _l: l });
    } else if (reg === 'periodo') {
      const ini = isoData(l.data), fim = isoData(l.data_fim || l.data);
      if (!l.titulo || !ini || !fim || fim < ini) { aviso(l, 'período inválido (pulado).'); continue; }
      const cat = (l.tipo || '').toLowerCase() === 'feriado' ? 'feriado' : 'periodo';
      p.per.push({ titulo: l.titulo, cat, ini, fim, cor: corDaPaleta(l.cor) || (cat === 'feriado' ? '#ffe600' : '#f2b300') });
    } else if (reg === 'anual') {
      const d = isoData(l.data);
      if (!l.titulo || !d) { aviso(l, 'data anual inválida (pulada).'); continue; }
      p.com.push({ titulo: l.titulo, mes: +d.slice(5, 7), dia: +d.slice(8, 10), cat: (l.tipo || '').toLowerCase() === 'feriado' ? 'feriado' : 'comemorativa' });
    } else if (reg === 'orientacao') {
      const ano = +l.ano, mi = +l.mes_ini, mf = +l.mes_fim || mi;
      if (!l.titulo || !ano || !(mi >= 1 && mi <= 12) || !(mf >= mi && mf <= 12)) { aviso(l, 'orientação inválida (pulada).'); continue; }
      p.ori.push({ texto: l.titulo, ano, mi, mf });
    } else aviso(l, `tipo de registro "${l.registro}" não reconhecido (pulado).`);
  }
  return p;
}
function impPrev() {
  const I = S.imp;
  if (!I) return '<p class="hint" style="display:block">Escolha um arquivo para ver a pré-visualização.</p>';
  const p = I.plano;
  const lista = (t, s) => s.size ? `<li>${t}: <b>${[...s].map(esc).join(', ')}</b></li>` : '';
  const n = p.ativ.length + p.per.length + p.com.length + p.ori.length;
  return `<div class="impprev"><h3>3. Pré-visualização <small>${esc(I.nome)}</small></h3>
    <ul class="impcount"><li><b>${p.ativ.length}</b> atividades</li><li><b>${p.per.length}</b> períodos</li><li><b>${p.com.length}</b> datas anuais</li><li><b>${p.ori.length}</b> orientações</li></ul>
    ${p.meta.reconhecidas.length ? `<p class="hint" style="display:block;margin:0">Colunas reconhecidas: <b>${p.meta.reconhecidas.map(esc).join(', ')}</b>${p.meta.ignoradas.length ? ` · ignoradas: ${p.meta.ignoradas.map(esc).join(', ')}` : ''}</p>` : ''}
    <ul class="implist">${lista('Tipos de atividade novos (serão criados)', p.tiposNovos)}${lista('Divisões novas (serão criadas, só com a sigla)', p.divsNovas)}</ul>
    <label class="ck"><input type="checkbox" id="impGlobal" ${S.impGlobal === false ? '' : 'checked'}><span>Períodos, datas anuais e orientações valem para <b>todos os calendários</b> (desmarque para valerem só no destino)</span></label>
    ${p.avisos.length ? `<details class="impav" ${p.avisos.length < 8 ? 'open' : ''}><summary>${ic('warning')} ${p.avisos.length} aviso(s)</summary><ul>${p.avisos.slice(0, 40).map(x => `<li>${esc(x)}</li>`).join('')}${p.avisos.length > 40 ? `<li>… e mais ${p.avisos.length - 40}</li>` : ''}</ul></details>` : ''}
    ${S.impRes ? `<p class="ok-msg">${ic('check_circle')} ${esc(S.impRes)}</p>` : ''}
    <div class="rowbtns2"><button class="btn main" data-imp="go" ${n && !S.impBusy ? '' : 'disabled'}>${ic('upload')} ${S.impBusy ? 'Importando…' : 'Importar agora'}</button><button class="btn" data-imp="limpar">Cancelar</button></div></div>`;
}
function lerPlano(nome, texto) {
  const linhas = parseCSV(texto);
  S.imp = { nome, plano: planejarImport(linhas) }; S.impRes = '';
  S.forcaAdm = true; admin();
}
async function importarAgora() {
  const I = S.imp; if (!I || S.impBusy) return;
  const p = I.plano, destino = S.impUn, glob = $('impGlobal') ? $('impGlobal').checked : true;
  S.impGlobal = glob; S.impBusy = true; S.forcaAdm = true; admin();
  const un = glob ? null : destino;
  try {
    // 1) tipos e divisões que faltam
    const usadas = new Set(S.tipos.map(t => t.cor.toLowerCase()));
    const prox = () => (PALETA.find(([, c]) => !usadas.has(c) && corTxt(c) === '#fff') || PALETA.find(([, c]) => !usadas.has(c)) || PALETA[S.tipos.length % PALETA.length])[1];
    for (const nome of p.tiposNovos) { const cor = prox(); usadas.add(cor); await api.addTipo(nome, cor); }
    for (const sg of p.divsNovas) await api.addDiv(sg, '', '#6b7280');
    const b = await api.base(); Object.assign(S, { un: b.un, niveis: b.niveis, tipos: b.tipos, divs: b.divs });
    const idTipo = n => S.tipos.find(t => t.nome.toLowerCase() === (n || '').toLowerCase())?.id || null;
    const idDiv = sg => S.divs.find(d => d.sigla.toUpperCase() === sg)?.id;
    // 2) o que já existe (para não duplicar)
    const todas = [...p.ativ.flatMap(x => [x.data, x.ate].filter(Boolean)), ...p.per.flatMap(x => [x.ini, x.fim]), ...p.ori.flatMap(o => [o.ano + '-01-01', o.ano + '-12-31'])].sort();
    const de = todas[0] || hojeK(), ate = todas[todas.length - 1] || hojeK();
    const [exEv, exMc] = await Promise.all([api.eventos(de, ate), api.marcos(de, ate)]);
    const kEv = new Set(exEv.map(e => `${e.data}|${e.titulo.toLowerCase()}|${e.un}`));
    const unDe = x => (x.calNome && S.un.find(u => u.nome.toLowerCase() === x.calNome.toLowerCase())?.id) || destino;
    const novas = p.ativ.filter(x => !kEv.has(`${x.data}|${x.titulo.toLowerCase()}|${unDe(x)}`)).map(x => ({
      id: uid(), un: unDe(x), tipo: idTipo(x.tipoNome), titulo: x.titulo, data: x.data, ate: x.ate, hs: x.hs, ini: x.ini, fim: x.fim,
      local: x.local, resp: x.resp, desc: x.desc, serie: null, modal: x.modal, real: x.real, divs: x.divsSig.map(idDiv).filter(Boolean)
    }));
    for (let i = 0; i < novas.length; i += 100) await api.inserir(novas.slice(i, i + 100));
    const kPer = new Set(exMc.periodos.map(x => `${x.titulo.toLowerCase()}|${x.ini}|${x.un || ''}`));
    const per = p.per.filter(x => !kPer.has(`${x.titulo.toLowerCase()}|${x.ini}|${un || ''}`)).map(x => ({ ...x, un }));
    if (per.length) await api.inserirPeriodos(per);
    const kCom = new Set(exMc.com.map(x => `${x.titulo.toLowerCase()}|${x.mes}|${x.dia}|${x.un || ''}`));
    const com = p.com.filter(x => !kCom.has(`${x.titulo.toLowerCase()}|${x.mes}|${x.dia}|${un || ''}`)).map(x => ({ ...x, un }));
    if (com.length) await api.inserirComs(com);
    const kOri = new Set(exMc.ori.map(x => `${x.texto.toLowerCase()}|${x.ano}|${x.mi}|${x.un || ''}`));
    const ori = p.ori.filter(x => !kOri.has(`${x.texto.toLowerCase()}|${x.ano}|${x.mi}|${un || ''}`)).map(x => ({ ...x, un }));
    if (ori.length) await api.inserirOris(ori);
    S.impRes = `Pronto! Criados: ${novas.length} atividades, ${per.length} períodos, ${com.length} datas anuais, ${ori.length} orientações. Já existiam e foram pulados: ${(p.ativ.length - novas.length) + (p.per.length - per.length) + (p.com.length - com.length) + (p.ori.length - ori.length)}.`;
    toast('Importação concluída.');
    S.imp.plano.tiposNovos = new Set(); S.imp.plano.divsNovas = new Set();
  } catch (e) { toast(msgErro(e), true); S.impRes = ''; }
  S.impBusy = false; S.forcaAdm = true;
  await carregar({ base: true });
}
function modeloCSV() {
  const cab = 'registro;titulo;data;data_fim;horario;fim;tipo;divisoes;modalidade;cor;observacoes;ano;mes_ini;mes_fim;marca';
  const ex = [
    'atividade;Reunião da célula;2027-03-10;;19:30;21:00;Reunião;JS;presencial;;Levar o caderno;;;;',
    'atividade;Retiro;2027-03-19;2027-03-21;dia inteiro;;Encontro e evento;DF+JS;;;;;;;',
    'atividade;Gongyokai;2027-03-28;;a definir;;Daimoku e Gongyo;;online;;;;;;',
    'periodo;Semana da Juventude;2027-03-01;2027-03-07;;;periodo;;;Âmbar;;;;;',
    'anual;Fundação do grupo (05/03/1966);2027-03-05;;;;comemorativa;;;;;;;;',
    'orientacao;Realizar reunião para convidados;;;;;;;;;;2027;3;5;'
  ];
  baixar('modelo-importacao.csv', '\ufeff' + [cab, ...ex].join('\r\n'), 'text/csv;charset=utf-8');
}

async function baixarBackup() {
  const d = await api.backup();
  baixar(`nittei-backup-${hojeK()}.json`, JSON.stringify(d, null, 1), 'application/json');
}
async function zerarAgora() {
  if (!isDev() || $('zConf').value !== 'ZERAR') return;
  const escopo = document.querySelector('input[name=zScope]:checked').value;
  $('zGo').disabled = true;
  try {
    if ($('zBackup').checked) await baixarBackup();
    await api.zerar(escopo, 'ZERAR');
    toast(escopo === 'tudo' ? 'Tudo foi apagado.' : 'Conteúdo do calendário apagado.');
    S.imp = null; S.impRes = '';
  } catch (e) { toast(msgErro(e), true); }
  S.forcaAdm = true; await carregar({ base: true });
}

const anosOpts = sel => { const y = new Date().getFullYear(); let h = ''; for (let i = y - 3; i <= y + 3; i++) h += `<option value="${i}" ${i === sel ? 'selected' : ''}>${i}</option>`; return h; };
function moverAno(iso, para, modo) {
  const o = parse(iso);
  const t = new Date(para, o.getMonth(), o.getDate());
  if (t.getMonth() !== o.getMonth()) t.setDate(0);                       // 29/02 em ano sem bissexto
  if (modo === 'semana') {
    t.setDate(t.getDate() + ((o.getDay() - t.getDay() + 10) % 7) - 3);
    if (t.getFullYear() < para) t.setDate(t.getDate() + 7);              // nunca deixa cair no ano anterior...
    else if (t.getFullYear() > para) t.setDate(t.getDate() - 7);         // ...nem no ano seguinte (mesmo dia da semana)
  }
  return key(t);
}
async function copiarAno() {
  const de = +$('cpDe').value, para = +$('cpPara').value, modo = document.querySelector('input[name=cpModo]:checked').value;
  if (de === para) { toast('Escolha anos diferentes.', true); return; }
  const doEv = $('cpAtiv').checked, doPer = $('cpPer').checked, doOri = $('cpOri').checked;
  if (!doEv && !doPer && !doOri) { toast('Marque o que copiar.', true); return; }
  try {
    const [evO, mcO, evD, mcD] = await Promise.all([api.eventos(`${de}-01-01`, `${de}-12-31`), api.marcos(`${de}-01-01`, `${de}-12-31`), api.eventos(`${para - 1}-12-25`, `${para + 1}-01-07`), api.marcos(`${para}-01-01`, `${para}-12-31`)]);
    const kEv = new Set(evD.map(e => `${e.data}|${e.titulo.toLowerCase()}|${e.un}`));
    const novas = !doEv ? [] : evO.filter(e => e.data.startsWith(de + '-')).map(e => {
      const data = moverAno(e.data, para, modo), dur = e.ate ? difDias(e.data, e.ate) : 0;
      return { ...e, id: uid(), data, ate: dur ? addDias(data, dur) : null, serie: null };
    }).filter(e => !kEv.has(`${e.data}|${e.titulo.toLowerCase()}|${e.un}`));
    const kPer = new Set(mcD.periodos.map(x => `${x.titulo.toLowerCase()}|${x.ini}|${x.un || ''}`));
    const pers = !doPer ? [] : mcO.periodos.filter(x => x.cat === 'periodo' && x.ini.startsWith(de + '-')).map(x => {
      const ini = moverAno(x.ini, para, modo); return { un: x.un, titulo: x.titulo, cat: x.cat, ini, fim: addDias(ini, difDias(x.ini, x.fim)), cor: x.cor };
    }).filter(x => !kPer.has(`${x.titulo.toLowerCase()}|${x.ini}|${x.un || ''}`));
    const kOri = new Set(mcD.ori.map(x => `${x.texto.toLowerCase()}|${x.ano}|${x.mi}|${x.un || ''}`));
    const oris = !doOri ? [] : mcO.ori.filter(x => x.ano === de).map(x => ({ un: x.un, texto: x.texto, ano: para, mi: x.mi, mf: x.mf })).filter(x => !kOri.has(`${x.texto.toLowerCase()}|${x.ano}|${x.mi}|${x.un || ''}`));
    if (!novas.length && !pers.length && !oris.length) { S.cpRes = `Nada a copiar: ${de} não tem itens novos para ${para}.`; S.forcaAdm = true; admin(); return; }
    const r = await ask(`Copiar ${de} para ${para}?`, `Serão criados ${novas.length} atividades, ${pers.length} períodos e ${oris.length} orientações. O que já existe em ${para} é pulado.`, [{ t: 'Copiar', cls: 'main' }, { t: 'Cancelar' }]);
    if (r !== 0) return;
    for (let i = 0; i < novas.length; i += 100) await api.inserir(novas.slice(i, i + 100));
    if (pers.length) await api.inserirPeriodos(pers);
    if (oris.length) await api.inserirOris(oris);
    S.cpRes = `Pronto! Copiados de ${de} para ${para}: ${novas.length} atividades, ${pers.length} períodos, ${oris.length} orientações.`;
    toast('Cópia concluída.'); S.forcaAdm = true; await carregar({ base: true });
  } catch (e) { toast(msgErro(e), true); }
}

/* ---------------- folha mensal (PDF) ---------------- */
const MES_COR = ['#fff2cc', '#d9ead3', '#c9daf8', '#ead1dc', '#ffe599', '#f4b6ff', '#b6f5b6', '#a4c2f4', '#ffd966', '#a5f3fc', '#d5a6bd', '#f4cccc'];
const clarear = (hex, p) => { const n = parseInt(hex.slice(1), 16); const m = c => Math.round(255 - (255 - c) * p); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
function secaoFolha(ano, m0, D, o, set) {
  const nDias = new Date(ano, m0 + 1, 0).getDate(), mes1 = m0 + 1;
  const dias = [];
  for (let dia = 1; dia <= nDias; dia++) {
    const k = `${ano}-${pad(mes1)}-${pad(dia)}`;
    const pers = D.per.filter(p => p.ini <= k && p.fim >= k && unOk(p.un, set));
    const feri = [...pers.filter(p => p.cat === 'feriado').map(p => p.titulo), ...D.com.filter(c => c.mes === mes1 && c.dia === dia && c.cat === 'feriado' && unOk(c.un, set)).map(c => c.titulo)];
    const per = pers.find(p => p.cat === 'periodo') || null;
    const acts = D.evs.filter(e => cobre(e, k));
    const itens = [...feri.map(t => ({ feri: t })), ...acts.map(e => ({ e, k }))];
    dias.push({ k, dia, w: new Date(ano, m0, dia).getDay(), itens: itens.length ? itens : [{}], per, feri: feri.length > 0 });
  }
  // blocos de período: dias seguidos com o mesmo período viram uma faixa só
  dias.forEach((d, i) => { d.inicio = !!d.per && !(i > 0 && dias[i - 1].per?.id === d.per.id && dias[i - 1].per.id != null) ; });
  const rowsDe = d => d.itens.length;
  let h = '';
  dias.forEach((d, i) => {
    const bg = d.feri ? '#ffff66' : d.per ? clarear(d.per.cor, .38) : '';
    d.itens.forEach((it, j) => {
      const dom = d.w === 0 ? ' dom' : '';
      let tr = `<tr${bg ? ` style="background:${bg}"` : ''}>`;
      if (j === 0) tr += `<td class="dia${dom}" rowspan="${d.itens.length}">${DIAS[d.w].slice(0, 3).toLowerCase()}</td><td class="data${dom}" rowspan="${d.itens.length}">${d.dia}</td>`;
      const hora = it.e ? (it.e.hs === 'definido' ? (it.k === it.e.data ? it.e.ini + (it.e.fim ? ' - ' + it.e.fim : '') : '') : it.e.hs === 'a_definir' && it.k === it.e.data ? 'a definir' : '') : '';
      tr += `<td class="hora">${esc(hora)}</td>`;
      if (j === 0) {
        if (d.per && d.inicio) {
          let span = 0; for (let x = i; x < dias.length && dias[x].per && dias[x].per.id === d.per.id; x++) span += rowsDe(dias[x]);
          tr += `<td class="per" rowspan="${span}" style="background:${esc(d.per.cor)};color:${corTxt(d.per.cor)}"><div class="v">${esc(d.per.titulo)}</div></td>`;
        } else if (!d.per) tr += `<td class="per vazio" rowspan="${d.itens.length}"></td>`;
      }
      let txt = '';
      if (it.feri) txt = `<b>${esc(it.feri)}</b>`;
      else if (it.e) {
        const e = it.e;
        txt = esc(e.titulo);
        if (e.ate && it.k !== e.data) txt += ' <span class="cont">(continuação)</span>';
        if (o.det) { const x = [e.local, e.resp].filter(Boolean).map(esc).join(' · '); if (x) txt += ` <span class="cont">${x}</span>`; }
      }
      tr += `<td class="atv">${txt}</td></tr>`;
      h += tr;
    });
  });
  const ori = !o.ori ? [] : D.ori.filter(x => x.ano === ano && x.mi <= mes1 && mes1 <= x.mf && unOk(x.un, set));
  const com = !o.com ? [] : D.com.filter(c => c.mes === mes1 && c.cat === 'comemorativa' && unOk(c.un, set)).sort((x, y) => x.dia - y.dia);
  const legPer = []; const vistos = new Set();
  dias.forEach(d => { if (d.per && !vistos.has(d.per.id ?? d.per.titulo)) { vistos.add(d.per.id ?? d.per.titulo); legPer.push(d.per); } });
  D.per.filter(p => p.cat === 'periodo' && p.ini <= `${ano}-${pad(mes1)}-${pad(nDias)}` && p.fim >= `${ano}-${pad(mes1)}-01` && unOk(p.un, set) && !vistos.has(p.id ?? p.titulo)).forEach(p => legPer.push(p));
  const fmtP = p => { const i = p.ini < `${ano}-${pad(mes1)}-01` ? 1 : +p.ini.slice(8), f = p.fim > `${ano}-${pad(mes1)}-${pad(nDias)}` ? nDias : +p.fim.slice(8); return `${esc(p.titulo)} (${i === f ? i : i + ' a ' + f})`; };
  return `<section class="mes"><h1>Calendário de Atividades/${ano}</h1><div class="sub">${esc(o.nomeUn)}${o.nomeDiv ? ' · ' + esc(o.nomeDiv) : ''}</div>
    <h2 style="background:${MES_COR[m0]}">Mês ${MESES[m0][0].toUpperCase() + MESES[m0].slice(1)}</h2>
    <table><thead><tr><th class="w1">Dia</th><th class="w2">Data</th><th class="w3">Horário</th><th class="w4"></th><th>Atividade</th></tr></thead><tbody>${h}</tbody></table>
    ${legPer.length ? `<div class="legper"><b>Períodos:</b> ${legPer.sort((p, q) => p.ini.localeCompare(q.ini)).map(fmtP).join(' · ')}</div>` : ''}
    ${ori.length ? `<ul class="ori">${ori.map(x => `<li>${esc(x.texto)}</li>`).join('')}</ul>` : ''}
    ${com.length ? `<ul class="com">${com.map(c => `<li>${esc(c.titulo)}</li>`).join('')}</ul>` : ''}</section>`;
}
async function montarFolhaHtml(o) {
  const meses = o.mes === 'ano' ? [...Array(12).keys()] : [+o.mes];
  const de = `${o.ano}-${pad(meses[0] + 1)}-01`, ate = key(new Date(o.ano, meses[meses.length - 1] + 1, 0));
  const [evs, mc] = await Promise.all([api.eventos(de, ate), api.marcos(de, ate)]);
  const set = conjuntoDe(o.un, o.abaixo);
  const D = { evs: evs.filter(e => (!set || set.has(e.un)) && (!o.div || !e.divs.length || e.divs.includes(o.div))).sort(cmp), per: mc.periodos, com: mc.com, ori: mc.ori };
  const o2 = { ...o, nomeUn: o.un !== 'all' && U(o.un) ? U(o.un).nome : 'Todos os calendários', nomeDiv: o.div && DV(o.div) ? DV(o.div).sigla : '' };
  const css = `@page{size:A4 portrait;margin:9mm}*{box-sizing:border-box}body{margin:0;font:9pt/1.2 Arial,Helvetica,sans-serif;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .bar{position:sticky;top:0;z-index:5;background:#173a5e;color:#fff;padding:10px 16px;display:flex;gap:10px;align-items:center;justify-content:space-between;font-family:Arial,sans-serif}.bar b{font-size:15px}.bar button{font:700 15px Arial;padding:10px 16px;border-radius:8px;border:0;cursor:pointer;background:#f2b300;color:#1d1600}.bar button.o{background:transparent;color:#fff;border:2px solid #fff}
  .pag{max-width:210mm;margin:0 auto;padding:6mm 0}.mes{page-break-after:always;padding:0 2mm}.mes:last-child{page-break-after:auto}
  h1{margin:0;text-align:center;font:400 15pt Georgia,serif}.sub{text-align:center;color:#444;font-size:9pt;margin-bottom:3px}
  h2{margin:2px 0 5px;text-align:center;font:700 12.5pt Arial;border:1px solid #000;padding:3px}
  table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:.5pt solid #333;padding:1.1pt 3pt;vertical-align:middle}th{font-weight:700;background:#fff}
  .w1{width:11mm}.w2{width:11mm}.w3{width:23mm}.w4{width:9mm}td.dia,td.data{text-align:center}td.hora{text-align:center;font-size:8.5pt}.dom{color:#c00;font-weight:700}
  td.per{position:relative;padding:0}td.per .v{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;transform:rotate(180deg);text-align:center;overflow:hidden;font-size:7pt;font-weight:700;line-height:1.05}
  tr{page-break-inside:avoid}.cont{color:#555;font-size:8pt}.ori{margin:7px 0 0;padding-left:16px;font-size:9.5pt}.com{margin:5px 0 0;padding-left:16px;font-size:7.5pt;color:#444;list-style:none}
  .legper{margin-top:5px;font-size:7.5pt;color:#333}.rod{margin-top:6px;font-size:7pt;color:#777;text-align:right}@media print{.bar{display:none}.pag{padding:0;max-width:none}}`;
  const corpo = meses.map(m => secaoFolha(o.ano, m, D, o2, set)).join('');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Folha ${o.mes === 'ano' ? 'do ano ' + o.ano : MESES[+o.mes] + ' de ' + o.ano} · ${esc(o2.nomeUn)}</title><style>${css}</style></head><body>
  <div class="bar"><b>${esc(cfg.NOME || 'Nittei')} · folha para imprimir</b><span><button onclick="window.print()">Imprimir / Salvar como PDF</button> <button class="o" onclick="window.close()">Fechar</button></span></div>
  <div class="pag">${corpo}<div class="rod">Gerado em ${fmtBR(hojeK())} pelo ${esc(cfg.NOME || 'Nittei')}</div></div></body></html>`;
}
async function gerarFolha() {
  const o = { un: $('fhUn').value, abaixo: $('fhAbaixo').checked, div: $('fhDiv').value, ano: +$('fhAno').value, mes: $('fhMes').value, ori: $('fhOri').checked, com: $('fhCom').checked, det: $('fhDet').checked };
  $('fhGo').disabled = true;
  try {
    const html = await montarFolhaHtml(o);
    const w = window.open(URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' })), '_blank');
    if (!w) toast('O navegador bloqueou a nova aba. Permita pop-ups para este site e tente de novo.', true); else $('folhaDlg').close();
  } catch (e) { toast(msgErro(e), true); }
  $('fhGo').disabled = false;
}
function abrirFolha() {
  setOpts($('fhUn'), opcoesUn(null, true)); $('fhUn').value = S.filtro;
  setOpts($('fhDiv'), '<option value="">Todas as divisões</option>' + S.divs.map(d => `<option value="${d.id}">${esc(d.sigla)}</option>`).join('')); $('fhDiv').value = S.divisao; $('fhDivL').hidden = !S.divs.length;
  $('fhAbaixo').checked = S.abaixo;
  $('fhAno').innerHTML = anosOpts(S.ano);
  $('fhMes').innerHTML = MESES.map((m, i) => `<option value="${i}">${m[0].toUpperCase() + m.slice(1)}</option>`).join('') + '<option value="ano">O ano inteiro (12 folhas)</option>'; $('fhMes').value = String(S.mes);
  $('folhaDlg').showModal();
}
if (DEMO) window.__folha = montarFolhaHtml;

/* ---- resumo da semana (texto para o WhatsApp) ---- */
const horaZap = e => e.hs === 'dia_inteiro' ? 'dia todo' : e.hs === 'a_definir' ? 'horário a definir' : hh(e.ini) + (e.fim ? '–' + hh(e.fim) : '');
function gerarResumo() {
  const off = +$('resSem').value, inclMarcos = $('resMarcos').checked;
  const hoje = parse(hojeK()); const seg = new Date(hoje); seg.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7) + off * 7);
  const ini = key(seg), fim = addDias(ini, 6), evs = visiveis();
  const nomeUn = S.filtro !== 'all' && U(S.filtro) ? U(S.filtro).nome : '';
  const dv = S.divisao && DV(S.divisao) ? DV(S.divisao).sigla : '';
  let t = `📅 *Programação da semana* (${fmtCurto(ini)} a ${fmtCurto(fim)})${nomeUn ? `\n🪷 ${nomeUn}` : ''}${dv ? `\n🏷 ${dv}` : ''}\n`;
  let alguma = false;
  for (let i = 0; i < 7; i++) {
    const k = addDias(ini, i), d = parse(k);
    const doDia = evs.filter(e => e.data <= k && fimDe(e) >= k && (e.data === k || (i === 0 && e.data < k))).sort(cmp);
    const ms = inclMarcos ? marcosDia(k).filter(m => m.cat !== 'comemorativa') : [];
    if (!doDia.length && !ms.length) continue;
    alguma = true;
    t += `\n*${DIAS[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}*\n`;
    ms.forEach(m => { t += `${m.cat === 'feriado' ? '🟡' : '🔸'} ${m.t}\n`; });
    doDia.forEach(e => {
      t += `• ${horaZap(e)} — ${e.titulo}${e.ate ? ` (até ${fmtCurto(e.ate)})` : ''}`;
      const extra = [e.local && `📍 ${e.local}`, e.modal && MODAL[e.modal], e.resp && `👤 ${e.resp}`].filter(Boolean).join(' · ');
      t += extra ? `\n   ${extra}\n` : '\n';
    });
  }
  if (!alguma) t += '\nSem atividades cadastradas nesta semana.\n';
  t += `\n_${cfg.NOME || 'Nittei'}_`;
  $('resTxt').value = t;
}
function abrirResumo() { gerarResumo(); $('resumoDlg').showModal(); }

/* ---- histórico de alterações ---- */
const TAB_HIST = { atividades: 'a atividade', periodos: 'o período', comemorativas: 'a data anual', orientacoes: 'a orientação', unidades: 'o calendário', niveis: 'o nível', tipos: 'o tipo', divisoes: 'a divisão' };
const CAMPO = { titulo: 'Nome', data: 'Data', data_fim: 'Termina em', hora_inicio: 'Início', hora_fim: 'Fim', hora_status: 'Horário', unidade_id: 'Calendário', tipo_id: 'Tipo', local: 'Local', responsavel: 'Responsável', descricao: 'Observações', modalidade: 'Modalidade', realizacao: 'Quem realiza', divisoes: 'Divisões', data_ini: 'De', cor: 'Cor', categoria: 'Categoria', mes: 'Mês', dia: 'Dia', texto: 'Texto', ano: 'Ano', mes_ini: 'Mês inicial', mes_fim: 'Mês final', nome: 'Nome', sigla: 'Sigla', nivel_id: 'Nível', pai_id: 'Dentro de', serie_id: 'Repetição' };
function fmtVal(col, v) {
  if (v === null || v === undefined || v === '') return '—';
  if (col === 'unidade_id' || col === 'pai_id') return U(v)?.nome || '(removido)';
  if (col === 'tipo_id') return T(v).nome;
  if (col === 'nivel_id') return S.niveis.find(n => n.id === v)?.nome || '—';
  if (col === 'divisoes') return v.length ? v.map(i => DV(i)?.sigla || '?').join(' + ') : 'todos';
  if (col === 'hora_inicio' || col === 'hora_fim') return String(v).slice(0, 5);
  if (col === 'hora_status') return { definido: 'com horário', dia_inteiro: 'dia inteiro', a_definir: 'a definir' }[v] || v;
  if (col === 'modalidade') return MODAL[v] || v;
  if (col === 'data' || col === 'data_fim' || col === 'data_ini') return fmtBR(String(v));
  if (col === 'serie_id') return 'alterada';
  return String(v);
}
async function carregarHist(reset) {
  if (reset) { S.hist = { linhas: [], fim: false, grupo: S.hist?.grupo || 'todos' }; }
  const n = 50, r = await api.historico({ de: S.hist.linhas.length, n, grupo: S.hist.grupo });
  S.hist.linhas.push(...r); if (r.length < n) S.hist.fim = true; S.histOk = true;
}
function quandoHist(iso) {
  const d = new Date(iso), hoje = new Date(), h = pad(d.getHours()) + ':' + pad(d.getMinutes());
  if (key(d) === key(hoje)) return 'hoje ' + h;
  const ont = new Date(hoje); ont.setDate(hoje.getDate() - 1);
  return (key(d) === key(ont) ? 'ontem ' : pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ') + h;
}
function histHtml() {
  const H = S.hist, ico = { INSERT: 'add_circle', UPDATE: 'edit', DELETE: 'delete', ZERAR: 'warning' };
  const verbo = { INSERT: 'criou', UPDATE: 'alterou', DELETE: 'excluiu' };
  const item = h => {
    const o = TAB_HIST[h.tabela] || 'o item';
    const frase = h.acao === 'ZERAR' ? `<b>${esc(h.quem)}</b>: ${esc(h.titulo)}` : `<b>${esc(h.quem || 'Sistema')}</b> ${verbo[h.acao] || h.acao} ${o} <b>“${esc(h.titulo || '')}”</b>`;
    const meta = [h.unidade_nome, h.data_ref && (/^\d{4}-/.test(h.data_ref) ? fmtBR(h.data_ref) : h.data_ref)].filter(Boolean).map(esc).join(' · ');
    const mud = h.mudancas ? `<ul class="hmud">${Object.entries(h.mudancas).map(([c, [x, y]]) => `<li><span>${esc(CAMPO[c] || c)}:</span> ${esc(fmtVal(c, x))} <i>→</i> <b>${esc(fmtVal(c, y))}</b></li>`).join('')}</ul>` : '';
    return `<div class="hitem ${h.acao}"><span class="hic">${ic(ico[h.acao] || 'info')}</span><div class="htxt"><div>${frase}</div>${meta ? `<small>${meta}</small>` : ''}${mud}</div><time>${esc(quandoHist(h.criado_em))}</time></div>`;
  };
  return `<div class="treehead"><h3>Histórico de alterações ${inf('a_historico')}</h3><button class="btn" data-hist="atualizar">${ic('refresh')} Atualizar</button></div>
    <div class="tabs hfiltro" role="group" aria-label="Filtrar">${[['todos', 'Tudo'], ['atividades', 'Atividades'], ['marcos', 'Marcos'], ['estrutura', 'Estrutura']].map(([k, n]) => `<button type="button" data-hist="${k}" aria-selected="${H.grupo === k}">${n}</button>`).join('')}</div>
    <div class="hlista">${H.linhas.map(item).join('') || '<p class="empty">Nada registrado ainda. As próximas alterações aparecem aqui.</p>'}</div>
    ${H.fim ? '' : `<div style="margin-top:12px"><button class="btn" data-hist="mais">Ver mais</button></div>`}`;
}

function msgSenha(m, senha) { return `Olá, ${m.nome}! A sua senha do ${cfg.NOME || 'Nittei'} foi redefinida.\nEntre com o e-mail ${m.email} e esta senha temporária: ${senha}\nO app vai pedir para você criar uma senha nova.`; }
function mostrarSenha(m, senha) {
  S.senhaTmp = { m, senha };
  $('senhaT').textContent = `Senha temporária de ${m.nome}`;
  $('senhaV').textContent = senha;
  $('senhaDlg').showModal();
}

/* ---- janela de criar/editar tipo ou divisão ---- */
function abrirIt({ kind, id }) {
  S.it = { kind, id: id || null };
  const tipo = kind === 'tipo', x = id ? (tipo ? S.tipos.find(t => t.id === id) : DV(id)) : null;
  $('itT').textContent = (x ? 'Editar ' : 'Novo ') + (tipo ? 'tipo' : 'divisão');
  $('itSiglaL').hidden = tipo;
  $('itSigla').required = !tipo;
  $('itNomeT').textContent = tipo ? 'Nome' : 'Nome completo (opcional)';
  $('itNome').required = tipo;
  $('itNome').placeholder = tipo ? 'Ex.: Celebração' : 'Ex.: Juventude Soka';
  $('itSigla').value = x && !tipo ? x.sigla : '';
  $('itNome').value = x ? x.nome : '';
  setPaleta($('itCor'), x ? x.cor : (tipo ? '#1f5fbf' : '#6b7280'));
  $('itErro').hidden = true; $('itOk').disabled = false;
  $('itOk').textContent = x ? 'Salvar' : 'Criar';
  $('itDlg').showModal(); (tipo ? $('itNome') : $('itSigla')).focus();
}
async function enviarIt(e) {
  e.preventDefault();
  const { kind, id } = S.it, tipo = kind === 'tipo', cor = getPaleta($('itCor')), nome = $('itNome').value.trim(), sigla = $('itSigla').value.trim();
  if (tipo ? !nome : !sigla) return;
  $('itOk').disabled = true; $('itErro').hidden = true;
  try {
    if (tipo) await (id ? api.updTipo(id, nome, cor) : api.addTipo(nome, cor));
    else await (id ? api.updDiv(id, sigla, nome, cor) : api.addDiv(sigla, nome, cor));
    $('itDlg').close(); toast('Salvo.');
    S.forcaAdm = true; await carregar({ base: true });
  } catch (x) { $('itErro').textContent = msgErro(x); $('itErro').hidden = false; }
  $('itOk').disabled = false;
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
const setTipoSel = id => { const r = $('fTipo').querySelector(`input[value="${id}"]`) || $('fTipo').querySelector('input'); if (r) r.checked = true; };
const getTipoSel = () => $('fTipo').querySelector('input:checked')?.value || '';
function abrirForm({ ev, data } = {}) {
  const ed = editaveis(); if (!ed.length) return;
  S.form = ev ? { id: ev.id, serie: ev.serie, dataOrig: ev.data } : null;
  $('form').reset();
  $('formErro').hidden = true;
  $('formT').textContent = ev ? 'Editar atividade' : 'Nova atividade';
  $('fUn').innerHTML = opcoesUn(ed, false);
  $('fTipo').innerHTML = [...S.tipos, { id: '', nome: 'Sem tipo', cor: '#6b7280' }].map(t => `<label class="chk"><input type="radio" name="fTipoR" value="${t.id}"><span><i class="dot" style="background:${esc(t.cor)}"></i>${esc(t.nome)}</span></label>`).join('');
  $('fDivsBox').hidden = !S.divs.length;
  $('fDivs').innerHTML = S.divs.map(d => `<label class="chk"><input type="checkbox" value="${d.id}"><span style="border-color:${esc(d.cor)}">${esc(d.sigla)}</span></label>`).join('');
  const marca = ids => $('fDivs').querySelectorAll('input').forEach(i => { i.checked = ids.includes(i.value); });
  if (ev) {
    $('fTitulo').value = ev.titulo; $('fUn').value = ev.un; setTipoSel(ev.tipo || '');
    $('fData').value = ev.data; $('fAteData').value = ev.ate || ''; $('fHs').value = ev.hs;
    $('fHora').value = ev.ini || '19:00'; $('fFim').value = ev.fim;
    $('fLocal').value = ev.local; $('fResp').value = ev.resp; $('fDesc').value = ev.desc; $('fModal').value = ev.modal; $('fReal').value = ev.real;
    marca(ev.divs);
  } else {
    if (S.filtro !== 'all' && pode(S.filtro)) $('fUn').value = S.filtro;
    $('fData').value = data || S.sel; $('fHora').value = '19:00';
    setTipoSel(S.tipos.some(t => t.id === S.ultimoTipo) ? S.ultimoTipo : (S.tipos[0]?.id || ''));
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
    un: $('fUn').value, tipo: getTipoSel() || null, data: $('fData').value, ate: $('fAteData').value || null, hs,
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
  return `*${e.titulo}*\n📅 ${quando(e)}\n📍 ${e.local || 'Local a definir'}${e.modal ? ' (' + MODAL[e.modal] + ')' : ''}\n👤 ${e.resp || 'A definir'}\n🪷 ${U(e.un)?.nome || ''}${e.desc ? '\n' + e.desc : ''}`;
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
function abrirLogin(modo = 'entrar', convite = '', aviso = '') {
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
    $('loginT').textContent = aviso ? 'Crie a sua nova senha' : 'Nova senha';
    B.innerHTML = `<form id="fLogin" data-modo="nova">${aviso ? `<p class="hint" style="margin:0;display:block">${esc(aviso)}</p>` : ''}<label>Nova senha<input id="lSenha" type="password" required minlength="6" autocomplete="new-password"></label><p class="erro" id="lErro" hidden></p><div class="ok"><button class="btn main">Salvar senha</button></div></form>`;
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
      ${modo === 'entrar' && !cfg.RECUPERAR_POR_EMAIL ? '<p class="hint" style="margin:0;display:block">Esqueceu a senha? Peça ao administrador para redefinir.</p>' : ''}
      <div class="ok">${modo === 'entrar' && cfg.RECUPERAR_POR_EMAIL ? '<button type="button" class="linkbtn" data-lm="esqueci" style="margin-right:auto">Esqueci a senha</button>' : ''}<button class="btn main">${modo === 'criar' ? 'Criar minha conta' : 'Entrar'}</button></div></form>`;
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
    else if (modo === 'nova') { await api.novaSenha(senha); $('login').close(); toast('Senha alterada.'); await aposAuth(); }
  } catch (x) { erro.textContent = msgErro(x); erro.hidden = false; }
  btn.disabled = false;
}

async function aposAuth() {
  await carregarEu();
  S.membrosOk = false;
  render();
  if (S.sessao?.trocar && !DEMO && !$('login').open) abrirLogin('nova', '', 'O administrador redefiniu a sua senha. Crie agora uma senha só sua para continuar.');
}

/* ---------------- eventos ---------------- */
function bind() {
  $('views').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { S.view = b.dataset.v; salvarPref(); if (['list', 'cal', 'prox', 'marcos'].includes(S.view)) carregar(); else render(); window.scrollTo({ top: 0 }); } };
  $('unidade').onchange = e => { S.filtro = e.target.value; salvarPref(); render(); };
  $('divisao').onchange = e => { S.divisao = e.target.value; salvarPref(); render(); };
  $('abaixo').onchange = e => { S.abaixo = e.target.checked; salvarPref(); render(); };
  $('orient').addEventListener('toggle', e => { S.orientAberto = e.target.open; });
  $('filtrosBox').addEventListener('toggle', e => { S.filtrosAberto = e.target.open; });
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
  // instalar como aplicativo (PWA)
  let promptInstalar = null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; $('instalar').hidden = false; });
  addEventListener('appinstalled', () => { promptInstalar = null; $('instalar').hidden = true; toast('Nittei instalado.'); });
  if (ios && !standalone) $('instalar').hidden = false;
  $('instalar').onclick = async () => { if (promptInstalar) { promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; $('instalar').hidden = true; } else abrirAjuda('instalar_ios'); };
  $('resumo').onclick = abrirResumo;
  $('resumoX').onclick = () => $('resumoDlg').close();
  $('resumoDlg').addEventListener('click', e => { if (e.target === $('resumoDlg')) $('resumoDlg').close(); });
  $('resSem').onchange = gerarResumo; $('resMarcos').onchange = gerarResumo;
  $('resCp').onclick = async () => { try { await navigator.clipboard.writeText($('resTxt').value); toast('Resumo copiado.'); } catch { toast('Não foi possível copiar. Use o botão do WhatsApp.', true); } };
  $('resWa').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent($('resTxt').value), '_blank', 'noopener');
  $('senhaOk').onclick = () => { S.senhaTmp = null; $('senhaDlg').close(); };
  $('senhaCp').onclick = async () => { const t = S.senhaTmp; if (!t) return; try { await navigator.clipboard.writeText(msgSenha(t.m, t.senha)); toast('Mensagem copiada.'); } catch { toast('Não foi possível copiar. Use o WhatsApp.', true); } };
  $('senhaWa').onclick = () => { const t = S.senhaTmp; if (t) window.open('https://wa.me/?text=' + encodeURIComponent(msgSenha(t.m, t.senha)), '_blank', 'noopener'); };
  $('unForm').onsubmit = enviarUn;
  $('itForm').onsubmit = enviarIt;
  $('itCancel').onclick = () => $('itDlg').close();
  $('itDlg').addEventListener('click', e => { if (e.target === $('itDlg')) $('itDlg').close(); });
  $('unCancel').onclick = () => $('unDlg').close();
  $('unDlg').addEventListener('click', e => { if (e.target === $('unDlg')) $('unDlg').close(); });
  $('ajuda').addEventListener('click', e => { if (e.target === $('ajuda')) $('ajuda').close(); });
  $('novoDia').onclick = () => { $('dia').close(); abrirForm({ data: S.sel }); };
  $('novo').onclick = () => abrirForm();
  $('csv').onclick = csv;
  $('folha').onclick = abrirFolha;
  $('fhGo').onclick = gerarFolha;
  $('fhX').onclick = () => $('folhaDlg').close();
  $('folhaDlg').addEventListener('click', e => { if (e.target === $('folhaDlg')) $('folhaDlg').close(); });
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
  $('conta').onclick = () => { if (S.sessao) { contaInfo(); $('contaDlg').showModal(); } };
  $('contaX').onclick = () => $('contaDlg').close();
  $('contaDlg').addEventListener('click', e => { if (e.target === $('contaDlg')) $('contaDlg').close(); });
  $('trocarSenha').onclick = () => { $('contaDlg').close(); abrirLogin('nova'); };
  $('sair').onclick = async () => { $('contaDlg').close(); await api.signOut(); if (DEMO) await aposAuth(); };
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
    const t = e.target.closest('[data-tab]'); if (t) { S.admTab = t.dataset.tab; S.membrosOk = false; S.histOk = false; S.forcaAdm = true; return admin(); }
    const rm = e.target.closest('[data-rm]');
    if (rm) { const m = S.membros.find(x => x.email === rm.dataset.rm); if ((await ask('Remover pessoa', `Remover ${m?.nome || ''}? Ela perde o acesso de edição.`, [{ t: 'Remover', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delMembro(rm.dataset.rm), 'Pessoa removida.', { membros: true, base: false }); return; }
    const rs = e.target.closest('[data-reset]');
    if (rs) {
      const m = S.membros.find(x => x.email === rs.dataset.reset); if (!m) return;
      if ((await ask('Redefinir senha', `Criar uma senha temporária para ${m.nome}? A senha atual deixa de funcionar e ela será desconectada. No próximo acesso o app pede para criar uma nova senha.`, [{ t: 'Redefinir', cls: 'bad' }, { t: 'Cancelar' }])) !== 0) return;
      const senha = gerarSenha();
      try { await api.redefinirSenha(m.email, senha); mostrarSenha(m, senha); } catch (x) { toast(msgErro(x), true); }
      return;
    }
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
    const ua = e.target.closest('[data-un-add]');
    if (ua) { abrirUn({ pai: ua.dataset.unAdd || undefined }); return; }
    const ue = e.target.closest('[data-un-ed]');
    if (ue) { abrirUn({ id: ue.dataset.unEd }); return; }
    const du = e.target.closest('[data-del-un]');
    if (du) { const u = U(du.dataset.delUn); if ((await ask('Excluir calendário', `Excluir "${u?.nome}" e TODAS as atividades dele? Não dá para desfazer.`, [{ t: 'Excluir tudo', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delUn(du.dataset.delUn), 'Calendário excluído.', { membros: true }); return; }
    const hb = e.target.closest('[data-hist]');
    if (hb) {
      const k = hb.dataset.hist;
      try {
        if (k === 'mais') await carregarHist(false);
        else { if (k !== 'atualizar') S.hist = { ...S.hist, grupo: k }; await carregarHist(true); }
        S.forcaAdm = true; admin();
      } catch (x) { toast(msgErro(x), true); }
      return;
    }
    if (e.target.closest('[data-cp]')) { copiarAno(); return; }
    if (e.target.closest('#zGo')) { zerarAgora(); return; }
    const dd_ = e.target.closest('[data-dado]');
    if (dd_) { try { await baixarBackup(); toast('Cópia baixada.'); } catch (x) { toast(msgErro(x), true); } return; }
    const im = e.target.closest('[data-imp]');
    if (im) {
      const k = im.dataset.imp;
      if (k === 'modelo') modeloCSV();
      else if (k === 'limpar') { S.imp = null; S.impRes = ''; S.forcaAdm = true; admin(); }
      else if (k === 'go') importarAgora();
      else if (k === 'exemplo') {
        try { const r = await fetch('dados/calendario-2027.csv?v=' + Date.now()); if (!r.ok) throw new Error('HTTP ' + r.status); lerPlano('calendario-2027.csv', await r.text()); }
        catch (x) { toast('Não foi possível abrir o arquivo do projeto: ' + msgErro(x), true); }
      }
      return;
    }
    const ia = e.target.closest('[data-it-add]');
    if (ia) { abrirIt({ kind: ia.dataset.itAdd }); return; }
    const ie = e.target.closest('[data-it-ed]');
    if (ie) { const [kind, id] = ie.dataset.itEd.split(':'); abrirIt({ kind, id }); return; }
    const id_ = e.target.closest('[data-it-del]');
    if (id_) {
      const [kind, id] = id_.dataset.itDel.split(':');
      const tipo = kind === 'tipo';
      if ((await ask(tipo ? 'Excluir tipo' : 'Excluir divisão', tipo ? 'As atividades desse tipo ficam "Sem tipo". Continuar?' : 'Ela será removida das atividades. Continuar?', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => tipo ? api.delTipo(id) : api.delDiv(id), tipo ? 'Tipo excluído.' : 'Divisão excluída.');
      return;
    }
  });
  $('permView').addEventListener('input', e => { if (e.target.id === 'zConf') $('zGo').disabled = e.target.value !== 'ZERAR'; });
  $('permView').addEventListener('change', e => {
    const c = e.target;
    if (c.id === 'impUn') { S.impUn = c.value; return; }
    if (c.id === 'impGlobal') { S.impGlobal = c.checked; return; }
    if (c.id === 'impFile') { const f = c.files[0]; if (f) f.text().then(t => lerPlano(f.name, t)); return; }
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
  });

  addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea,dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (S.view === 'cal' || S.view === 'list') { if (e.key === 'ArrowLeft') $('prev').click(); else if (e.key === 'ArrowRight') $('next').click(); }
  });
  addEventListener('online', () => carregar({ base: true }));
}

/* ---------------- início ---------------- */
async function iniciar() {
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !DEMO) navigator.serviceWorker.register('sw.js').catch(() => {});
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
  if (S.sessao?.trocar && !DEMO) abrirLogin('nova', '', 'O administrador redefiniu a sua senha. Crie agora uma senha só sua para continuar.');
  const cv = new URLSearchParams(location.search).get('convite');
  if (cv && !DEMO) {
    history.replaceState(null, '', location.pathname);
    if (!S.sessao) abrirLogin('criar', cv);
  }
  await carregar({ base: true });
}
iniciar();
})();
