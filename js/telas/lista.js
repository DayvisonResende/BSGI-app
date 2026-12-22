/* Tela Lista (tabela do mês, busca e exportação para planilha). */

import { DV, T, U, marcosDia, visiveis } from '../consultas.js';
import { cmp, fimDe, horario } from '../dominio.js';
import { S } from '../estado.js';
import { corTxt } from '../paleta.js';
import { abrirDia } from './dia.js';
import { baixar } from '../ui.js';
import { $, DIAS, MESES, MODAL, addDias, esc, fmtBR, fmtCurto, hojeK, key, pad, parse } from '../util.js';

function listaMes() {
  const q = S.busca.trim().toLowerCase();
  const mi = key(new Date(S.ano, S.mes, 1)), mf = key(new Date(S.ano, S.mes + 1, 0));
  return visiveis().filter(e => e.data <= mf && fimDe(e) >= mi)
    .filter(e => !q || [e.titulo, e.local, e.resp, e.desc, e.real, T(e.tipo).nome, U(e.un)?.nome, ...e.divs.map(i => DV(i)?.sigla)].join(' ').toLowerCase().includes(q));
}

const dataLista = e => { const mi = key(new Date(S.ano, S.mes, 1)); return e.data < mi ? mi : e.data; };

export function lista() {
  const l = listaMes().map(e => ({ e, k: dataLista(e) })).sort((a, b) => a.k.localeCompare(b.k) || cmp(a.e, b.e));
  const mi = key(new Date(S.ano, S.mes, 1)), mf = key(new Date(S.ano, S.mes + 1, 0)), hoje = hojeK();
  const diasMarcos = [];
  for (let k = mi; k <= mf; k = addDias(k, 1)) if (marcosDia(k).some(m => m.cat === 'feriado')) diasMarcos.push(k);
  const dias = [...new Set([...l.map(x => x.k), ...diasMarcos])].sort();
  let h = '';
  for (const k of dias) {
    const d = parse(k), ms = marcosDia(k);
    h += `<tr class="sep" data-d="${k}"><td colspan="8">${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}${k === hoje ? ' (hoje)' : ''}${ms.map(m => ` <span class="mk" style="background:${esc(m.cor)};color:${corTxt(m.cor)}">${esc(m.t)}</span>`).join('')}</td></tr>`;
    for (const { e } of l.filter(x => x.k === k)) {
      const t = T(e.tipo);
      h += `<tr class="${fimDe(e) < hoje ? 'past' : ''}" data-d="${k}" style="--c:${esc(t.cor)}"><td data-l="Data">${e.ate ? fmtCurto(e.data) + ' a ' + fmtCurto(e.ate) : fmtCurto(e.data)}</td><td data-l="Dia">${DIAS[parse(e.data).getDay()]}</td><td data-l="Horário"><b>${horario(e)}</b></td><td data-l="Atividade">${esc(e.titulo)}${e.divs.map(i => DV(i) ? ` <span class="dvtag" style="background:${esc(DV(i).cor)};color:${corTxt(DV(i).cor)}">${esc(DV(i).sigla)}</span>` : '').join('')}</td><td class="tipo" data-l="Tipo"><span><span class="sw" style="background:${esc(t.cor)}"></span>${esc(t.nome)}</span></td><td data-l="Calendário">${esc(U(e.un)?.nome)}</td><td data-l="Local">${esc(e.local)}${e.modal ? ` <small>(${MODAL[e.modal]})</small>` : ''}</td><td data-l="Responsável">${esc(e.resp)}</td></tr>`;
    }
  }
  $('linhas').innerHTML = h || '<tr><td colspan="8">Nenhuma atividade encontrada neste mês.</td></tr>';
}

function csv() {
  const l = listaMes();
  const c = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const linhas = [['Data', 'Data fim', 'Dia', 'Horário', 'Atividade', 'Tipo', 'Divisões', 'Modalidade', 'Calendário', 'Local', 'Responsável', 'Quem realiza', 'Observações'].map(c).join(';')]
    .concat(l.map(e => [fmtBR(e.data), e.ate ? fmtBR(e.ate) : '', DIAS[parse(e.data).getDay()], horario(e), e.titulo, T(e.tipo).nome, e.divs.map(i => DV(i)?.sigla).filter(Boolean).join(' + '), MODAL[e.modal] || '', U(e.un)?.nome, e.local, e.resp, e.real, e.desc].map(c).join(';')));
  baixar(`atividades-${S.ano}-${pad(S.mes + 1)}.csv`, '﻿' + linhas.join('\r\n'), 'text/csv;charset=utf-8');
}

export function bindLista() {
  $('linhas').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
  $('csv').onclick = csv;
  $('busca').oninput = e => { S.busca = e.target.value; lista(); };
}
