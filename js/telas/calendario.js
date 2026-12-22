/* Tela Calendário (grade do mês). */

import { T, marcosDia, visiveis } from '../consultas.js';
import { fimDe } from '../dominio.js';
import { S } from '../estado.js';
import { corTxt } from '../paleta.js';
import { abrirDia } from './dia.js';
import { $, DIAS, MESES, addDias, esc, hh, hojeK, ic, key } from '../util.js';

function chipHora(e) { return e.hs === 'definido' ? hh(e.ini) + ' ' : ''; }

/* separa a sigla do começo do título ("[CLP] Dia dos..." -> "[CLP] " + "Dia dos...") para o celular mostrar só o nome */
function partesTitulo(t) { const m = String(t).match(/^((?:\[[^\]]+\]\s*|\([^)]+\)\s*)+)(.+)$/); return m ? [m[1], m[2]] : ['', String(t)]; }

const chipTexto = e => { const [tg, resto] = partesTitulo(e.titulo); return `<i class="ch">${chipHora(e)}</i>${tg ? `<i class="tg">${esc(tg)}</i>` : ''}${esc(resto)}`; };

export function cal() {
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
      ${faixas.slice(0, 2).map(m => `<span class="faixa" style="background:${esc(m.cor)};color:${corTxt(m.cor)}">${(m.ini === k || d.getDay() === 0 || i === 0) ? esc(m.t) : '&nbsp;'}</span>`).join('')}
      ${l.slice(0, 3).map((e, n) => `<span class="chip${n === 2 ? ' c3' : ''}" style="background:${esc(T(e.tipo).cor)};color:${corTxt(T(e.tipo).cor)}">${chipTexto(e)}</span>`).join('')}
      ${l.length > 3 ? `<span class="more dd">+${l.length - 3} mais</span>` : ''}
      ${l.length > 2 ? `<span class="more mm">+${l.length - 2}</span>` : ''}
      <span class="dots">${l.map(e => `<i style="background:${esc(T(e.tipo).cor)}"></i>`).join('')}</span>
    </button>`;
  }
  $('grid').innerHTML = h;
}

export function bindCalendario() {
  $('grid').onclick = e => { const b = e.target.closest('[data-d]'); if (b) abrirDia(b.dataset.d); };
}
