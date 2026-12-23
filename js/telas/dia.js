/* Detalhe do dia: cartão da atividade, compartilhar no WhatsApp e adicionar ao calendário do celular (.ics). */

import { carregar } from '../carga.js';
import { CAT_NOME, DV, T, U, editaveis, marcosDia, pode, visiveis } from '../consultas.js';
import { cobre, fimDe, horario } from '../dominio.js';
import { S } from '../estado.js';
import { abrirForm, excluir } from './form.js';
import { abrirWhatsApp, baixar } from '../ui.js';
import { $, DIAS, MESES, MODAL, addDias, esc, fmtBR, fmtCurto, hojeK, ic, pad, parse } from '../util.js';

export function cartao(e, tag) {
  const t = T(e.tipo);
  const tempo = e.hs === 'definido' ? `<time>${e.ini}${e.fim ? `<small>até ${e.fim}</small>` : ''}</time>` : `<time class="all">${e.hs === 'dia_inteiro' ? 'Dia<br>inteiro' : 'A<br>definir'}</time>`;
  const divs = e.divs.map(DV).filter(Boolean);
  // o título importado costuma começar com a sigla da divisão ("[JS] Daimoku…"): ela já aparece na etiqueta, então não repete
  const titulo = e.titulo.replace(/^\[([^\]]+)\]\s*/, (m, s) => divs.some(v => v.sigla === s) ? '' : m);
  const onde = e.local || e.modal ? `<span class="mi">${ic('location_on')}${[esc(e.local), e.modal && MODAL[e.modal]].filter(Boolean).join(' · ')}</span>` : '';
  const meta = [e.ate && `<span class="mi">${ic('date_range')}${fmtCurto(e.data)} a ${fmtCurto(e.ate)}</span>`, onde, e.resp && `<span class="mi">${ic('person')}${esc(e.resp)}</span>`, e.real && `<span class="mi">${ic('groups')}${esc(e.real)}</span>`].filter(Boolean).join('');
  return `<${tag} class="ev" ${tag === 'button' ? `data-d="${e.data < hojeK() ? hojeK() : e.data}"` : ''} style="border-left-color:${esc(t.cor)}">
    ${tempo}
    <div class="evinfo"><b>${esc(titulo)}</b>
    <div class="evtipo"><span style="color:${esc(t.cor)}">${ic('label')}</span>${esc(t.nome)}</div>
    <div class="evlinha">${divs.map(v => `<span class="pilula">${esc(v.nome || v.sigla)}</span>`).join('')}<span class="evun">${esc(U(e.un)?.nome)}</span></div>
    ${meta ? `<div class="meta">${meta}</div>` : ''}
    ${e.desc ? `<div class="desc">${esc(e.desc)}</div>` : ''}</div>`;
}

export function abrirDia(k) {
  S.sel = k;
  const d = parse(k);
  const mudou = d.getMonth() !== S.mes || d.getFullYear() !== S.ano;
  if (mudou && S.view !== 'prox') { S.ano = d.getFullYear(); S.mes = d.getMonth(); carregar(); }
  detalhe();
  if (!$('dia').open) $('dia').showModal();
  $('fechar').focus();
}

export function detalhe() {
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

function quando(e) {
  const d = parse(e.data), h = e.hs === 'definido' ? horario(e) : e.hs === 'dia_inteiro' ? 'dia inteiro' : 'horário a definir';
  return e.ate ? `${fmtBR(e.data)} a ${fmtBR(e.ate)} · ${h}` : `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} · ${h}`;
}

function textoEv(e) {
  return `*${e.titulo}*\n📅 ${quando(e)}\n📍 ${e.local || 'Local a definir'}${e.modal ? ' (' + MODAL[e.modal] + ')' : ''}\n👤 ${e.resp || 'A definir'}\n🪷 ${U(e.un)?.nome || ''}${e.desc ? '\n' + e.desc : ''}`;
}

function ics(e) {
  const dt = (d, h) => d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00';
  const dd = d => d.replace(/-/g, '');
  // escapa \;, primeiro e só por último as quebras de linha (\r\n, \r ou \n), senão um título
  // importado com uma quebra de linha "crua" (ex.: de um CSV) injeta uma linha nova no .ics
  const t = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\r\n|\r|\n/g, '\\n');
  let ini, fim;
  if (e.hs === 'definido') {
    const f = e.fim || (() => { const [h, m] = e.ini.split(':').map(Number); return pad(Math.min(h + 1, 23)) + ':' + pad(m); })();
    ini = 'DTSTART:' + dt(e.data, e.ini); fim = 'DTEND:' + dt(fimDe(e), f);
  } else { ini = 'DTSTART;VALUE=DATE:' + dd(e.data); fim = 'DTEND;VALUE=DATE:' + dd(addDias(fimDe(e), 1)); }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nittei//PT', 'BEGIN:VEVENT', 'UID:' + e.id + '@agenda',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), ini, fim,
    'SUMMARY:' + t(e.titulo), 'LOCATION:' + t(e.local), 'DESCRIPTION:' + t([e.resp && 'Responsável: ' + e.resp, e.desc].filter(Boolean).join('\n')), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

export function bindDia() {
  $('fechar').onclick = () => $('dia').close();
  $('detail').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.dataset.edit || b.dataset.del || b.dataset.share || b.dataset.ics;
    const ev = S.ev.find(x => x.id === id); if (!ev) return;
    if (b.dataset.edit) { $('dia').close(); abrirForm({ ev }); }
    else if (b.dataset.del) excluir(id);
    else if (b.dataset.share) abrirWhatsApp(textoEv(ev));
    else if (b.dataset.ics) baixar(ev.titulo.replace(/[^\w\-]+/g, '_').slice(0, 40) + '.ics', ics(ev), 'text/calendar;charset=utf-8');
  };
}
