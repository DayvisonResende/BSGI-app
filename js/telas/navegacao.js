/* Navegação: trocar de tela, filtros, meses e atalhos do teclado. */

import { carregar } from '../carga.js';
import { S, salvarPref } from '../estado.js';
import { render } from '../render.js';
import { $ } from '../util.js';

/* Troca de tela, filtros, navegação por mês, legenda e atalhos do teclado. */
export function bindNavegacao() {
  $('views').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { S.view = b.dataset.v; salvarPref(); if (['list', 'cal', 'prox', 'marcos'].includes(S.view)) carregar(); else render(); window.scrollTo({ top: 0 }); } };
  $('unidade').onchange = e => { S.filtro = e.target.value; salvarPref(); render(); };
  $('divisao').onchange = e => { S.divisao = e.target.value; salvarPref(); render(); };
  $('abaixo').onchange = e => { S.abaixo = e.target.checked; salvarPref(); render(); };
  $('orient').addEventListener('toggle', e => { S.orientAberto = e.target.open; });
  $('filtrosBox').addEventListener('toggle', e => { S.filtrosAberto = e.target.open; });
  const mudaMes = n => { const d = new Date(S.ano, S.mes + n, 1); S.ano = d.getFullYear(); S.mes = d.getMonth(); carregar(); };
  $('prev').onclick = () => mudaMes(-1);
  $('next').onclick = () => mudaMes(1);
  $('hoje').onclick = () => { const t = new Date(); S.ano = t.getFullYear(); S.mes = t.getMonth(); carregar(); };
  $('legend').onclick = e => {
    const b = e.target.closest('[data-t],[data-tudo]'); if (!b) return;
    if (b.hasAttribute('data-tudo')) S.soTipos = [];
    else { const k = b.dataset.t; S.soTipos = S.soTipos.includes(k) ? S.soTipos.filter(x => x !== k) : [...S.soTipos, k]; } // vazio = Tudo
    salvarPref(); render();
  };
  $('tipoBtn').onclick = () => { const a = $('tipos').classList.toggle('aberto'); $('tipoBtn').setAttribute('aria-expanded', a); }; // celular: abre/fecha a lista
  $('status').onclick = e => { if (e.target.id === 'tentar') carregar({ base: true }); };
  addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea,dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (S.view === 'cal' || S.view === 'list') { if (e.key === 'ArrowLeft') $('prev').click(); else if (e.key === 'ArrowRight') $('next').click(); }
  });
  addEventListener('online', () => carregar({ base: true }));
}
