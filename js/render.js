/* Desenha a tela inteira conforme o estado: cabeçalho, abas, filtros, legenda e a tela escolhida. */

import { admin } from './admin/index.js';
import { DEMO, cfg } from './ambiente.js';
import { DV, U, conjuntoVisivel, editaveis, filhos, isAdm, opcoesUn, pode, unNome, unOk } from './consultas.js';
import { S } from './estado.js';
import { cal } from './telas/calendario.js';
import { detalhe } from './telas/dia.js';
import { lista } from './telas/lista.js';
import { contaInfo } from './telas/login.js';
import { marcos } from './telas/marcos.js';
import { proximas } from './telas/proximas.js';
import { setOpts } from './ui.js';
import { $, MESES, esc, ic, inf } from './util.js';

export function render() {
  const logado = !!S.sessao;
  if (S.view === 'perm' && !isAdm()) S.view = 'cal';
  if (S.view === 'marcos' && !editaveis().length) S.view = 'cal';
  document.title = cfg.NOME || 'Nittei';
  $('titulo').textContent = cfg.NOME || 'Nittei';
  $('sub').textContent = (cfg.SUBTITULO || '') + (cfg.SUBTITULO ? ' · ' : '') + (S.me ? 'Você está editando' : 'Aberto para todos, sem senha');
  $('demoBar').hidden = !DEMO;
  $('views').innerHTML = [['cal', ic('calendar_month') + '<span>Calendário</span>'], ['list', ic('list') + '<span>Lista</span>'], ['prox', ic('schedule') + '<span>Próximas</span>'],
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
  const soTudo = S.filtro === 'all' && !(S.divisao && DV(S.divisao));
  $('filtrosResumo').innerHTML = '<b>Filtros:</b> ' + (soTudo ? 'mostrando tudo' : esc(unNome(S.filtro === 'all' ? null : S.filtro) + (S.divs.length ? ' · ' + (S.divisao && DV(S.divisao) ? DV(S.divisao).sigla : 'Todas as divisões') : '')));
  $('filtrosBox').open = S.filtrosAberto;
  const pt = $('podeTag');
  if (!S.me) pt.hidden = true;
  else { pt.hidden = false; const p = S.filtro === 'all' ? editaveis().length > 0 : pode(S.filtro); pt.className = 'tag' + (p ? ' ok' : ''); pt.innerHTML = p ? ic('check_circle') + ' Você pode editar' : ic('visibility') + ' Somente leitura'; }
  $('novo').hidden = !S.me || !editaveis().length || !agenda;
  $('mes').textContent = MESES[S.mes] + ' de ' + S.ano;
  const tiposLeg = [...S.tipos, { id: '_', nome: 'Sem tipo', cor: '#6b7280' }].filter(t => t.id !== '_' || S.ev.some(e => !e.tipo));
  if (S.tipos.length) S.soTipos = S.soTipos.filter(id => tiposLeg.some(t => t.id === id)); // tipo apagado não fica selecionado
  const sel = S.soTipos;
  const botao = (id, cor, nome, on) => `<button ${id === null ? 'data-tudo' : `data-t="${id}"`} aria-pressed="${on}" style="--c:${esc(cor)}">${on ? ic('check') : '<span class="sw"></span>'}${esc(nome)}</button>`;
  $('legend').innerHTML = botao(null, 'var(--prim)', 'Tudo', !sel.length) + tiposLeg.map(t => botao(t.id, t.cor, t.nome, sel.includes(t.id))).join('') + inf('legenda');
  const resumo = !sel.length ? 'Tudo' : sel.length === 1 ? (tiposLeg.find(t => t.id === sel[0])?.nome || '') : `${tiposLeg.find(t => t.id === sel[0])?.nome || ''} +${sel.length - 1}`;
  $('tipoBtn').innerHTML = `<span>Tipo: <b>${esc(resumo)}</b></span>${ic('expand_more')}`;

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
  box.hidden = S.view !== 'cal' || !l.length; // fica logo abaixo do calendário do mês
  $('orientT').textContent = `Orientações de ${MESES[S.mes]} (${l.length})`;
  $('orientL').innerHTML = l.map(o => `<li>${esc(o.texto)}${o.un ? ` <small>· ${esc(unNome(o.un))}</small>` : ''}</li>`).join('');
  box.open = S.orientAberto;
}
