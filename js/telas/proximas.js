/* Tela Próximas (60 dias) e o resumo da semana para o WhatsApp. */

import { cfg } from '../ambiente.js';
import { DV, U, marcosDia, visiveis } from '../consultas.js';
import { cmp, fimDe } from '../dominio.js';
import { S } from '../estado.js';
import { abrirDia, cartao } from './dia.js';
import { abrirWhatsApp, copiarTexto } from '../ui.js';
import { $, DIAS, MESES, MODAL, addDias, fmtCurto, hh, hojeK, key, pad, parse } from '../util.js';

export function proximas() {
  const hoje = hojeK(), fim = addDias(hoje, 60);
  const l = visiveis().filter(e => fimDe(e) >= hoje && e.data <= fim);
  const por = {}; l.forEach(e => (por[e.data < hoje ? hoje : e.data] ??= []).push(e));
  $('prox').innerHTML = Object.keys(por).sort().map(k => {
    const d = parse(k);
    return `<div class="pday"><h3>${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}${k === hoje ? ' (hoje)' : ''}</h3>${por[k].map(e => cartao(e, 'button') + '</button>').join('')}</div>`;
  }).join('') || '<p class="empty">Nenhuma atividade nos próximos 60 dias.</p>';
}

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

export function bindProximas() {
  $('prox').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
  $('resumo').onclick = abrirResumo;
  $('resumoX').onclick = () => $('resumoDlg').close();
  $('resSem').onchange = gerarResumo; $('resMarcos').onchange = gerarResumo;
  $('resCp').onclick = () => copiarTexto($('resTxt').value, 'Resumo copiado.', 'Não foi possível copiar. Use o botão do WhatsApp.');
  $('resWa').onclick = () => abrirWhatsApp($('resTxt').value);
}
