/* Regras de atividades que não dependem da tela: ordenação, duração, repetições ("toda 3ª quarta") e mudança de ano. */

import { DIAS_LONGO, hojeK, key, parse } from './util.js';

const sk = e => e.hs === 'definido' ? (e.ini || '00:00') : e.hs === 'dia_inteiro' ? '00:00' : '99:99';

export const cmp = (a, b) => (a.data + sk(a)).localeCompare(b.data + sk(b)) || a.titulo.localeCompare(b.titulo);

export const fimDe = e => e.ate || e.data;

export const cobre = (e, k) => e.data <= k && fimDe(e) >= k;

export const horario = e => e.hs === 'dia_inteiro' ? 'Dia inteiro' : e.hs === 'a_definir' ? 'Horário a definir' : e.ini + (e.fim ? '–' + e.fim : '');

function infoNth(s) {
  const d = parse(s), ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return { w: d.getDay(), n: Math.ceil(d.getDate() / 7), ultima: d.getDate() + 7 > ult };
}

function dataNth(ano, mes, w, n, ultima) {
  if (ultima) { const u = new Date(ano, mes + 1, 0); u.setDate(u.getDate() - ((u.getDay() - w + 7) % 7)); return u; }
  const p = new Date(ano, mes, 1); p.setDate(1 + ((w - p.getDay() + 7) % 7) + (n - 1) * 7); return p;
}

export function opcoesRep(data) {
  const d = parse(data || hojeK()), { w, n, ultima } = infoNth(key(d));
  let h = '<option value="">Não repetir</option><option value="7">Toda semana</option><option value="14">A cada 2 semanas</option>';
  h += `<option value="m">Todo mês, no dia ${d.getDate()}</option>`;
  if (n <= 4) h += `<option value="n">Todo mês, na ${n}ª ${DIAS_LONGO[w]}</option>`;
  if (ultima) h += `<option value="u">Todo mês, na última ${DIAS_LONGO[w]}</option>`;
  return h;
}

export function gerarDatas(inicio, rep, ate) {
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

export function moverAno(iso, para, modo) {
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
