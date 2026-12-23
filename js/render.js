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
  box.hidden = S.view !== 'cal' || !l.length; // fica logo abaixo do calendário do mês
  $('orientT').textContent = `Orientações de ${MESES[S.mes]} (${l.length})`;
  $('orientL').innerHTML = l.map(o => `<li>${esc(o.texto)}${o.un ? ` <small>· ${esc(unNome(o.un))}</small>` : ''}</li>`).join('');
  box.open = S.orientAberto;
}
