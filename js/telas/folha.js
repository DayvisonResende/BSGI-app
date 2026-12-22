/* Folha mensal em PDF (abre uma página pronta para imprimir ou salvar como PDF). */

import { DEMO, cfg } from '../ambiente.js';
import { api } from '../api/index.js';
import { DV, U, conjuntoDe, opcoesUn, unOk } from '../consultas.js';
import { cmp, cobre } from '../dominio.js';
import { S } from '../estado.js';
import { corTxt } from '../paleta.js';
import { anosOpts, msgErro, setOpts, toast } from '../ui.js';
import { $, DIAS, MESES, esc, fmtBR, hojeK, key, pad } from '../util.js';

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

/* Os testes automáticos usam esta função diretamente (só no modo demonstração). */
if (DEMO) window.__folha = montarFolhaHtml;

export function bindFolha() {
  $('folha').onclick = abrirFolha;
  $('fhGo').onclick = gerarFolha;
  $('fhX').onclick = () => $('folhaDlg').close();
}
