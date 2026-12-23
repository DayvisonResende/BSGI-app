/* Perguntas sobre o estado: árvore de unidades, quem pode editar o quê, o que está visível e marcos do dia. */

import { cmp } from './dominio.js';
import { S } from './estado.js';
import { esc } from './util.js';

export const U = id => S.un.find(u => u.id === id);

export const T = id => S.tipos.find(t => t.id === id) || { nome: 'Sem tipo', cor: '#6b7280' };

export const DV = id => S.divs.find(d => d.id === id);

export const nomeNivel = u => S.niveis.find(n => n.id === u.nivel)?.nome || '';

export const filhos = id => S.un.filter(u => u.pai === id);

export function ancestrais(id) { // a própria unidade e todas as de cima
  const out = [], seen = new Set(); let u = U(id);
  while (u && !seen.has(u.id)) { seen.add(u.id); out.push(u.id); u = U(u.pai); }
  return out;
}

export function descendentes(id) {
  const out = [], seen = new Set();
  const walk = i => filhos(i).forEach(c => { if (!seen.has(c.id)) { seen.add(c.id); out.push(c.id); walk(c.id); } });
  walk(id); return out;
}

export function arvore() { // lista plana na ordem da árvore, com profundidade
  const out = [], seen = new Set();
  const walk = (u, prof) => { if (seen.has(u.id)) return; seen.add(u.id); out.push({ u, prof }); filhos(u.id).forEach(c => walk(c, prof + 1)); };
  S.un.filter(u => !u.pai || !U(u.pai)).forEach(r => walk(r, 0));
  S.un.forEach(u => walk(u, 0));
  return out;
}

export const isDev = () => S.me?.papel === 'dev';

export const isAdm = () => S.me?.papel === 'admin' || S.me?.papel === 'dev';

export function pode(unId) {
  if (!S.me) return false;
  if (isAdm()) return true;
  return ancestrais(unId).some(a => S.me.perms.includes(a));
}

export const podeMarco = un => un ? pode(un) : isAdm();

export const editaveis = () => S.un.filter(u => pode(u.id));

export const unNome = id => id ? (U(id)?.nome || '?') : 'Todos os calendários';

export function conjuntoDe(un, abaixo) { // null = tudo
  if (un === 'all' || !U(un)) return null;
  const s = new Set(ancestrais(un));
  if (abaixo) descendentes(un).forEach(i => s.add(i));
  return s;
}

export function conjuntoVisivel() { return conjuntoDe(S.filtro, S.abaixo); }

const divOk = e => !S.divisao || !e.divs.length || e.divs.includes(S.divisao);

export const visiveis = () => { const set = conjuntoVisivel(); return S.ev.filter(e => (!S.soTipos.length || S.soTipos.includes(e.tipo || '_')) && (!set || set.has(e.un)) && divOk(e)).sort(cmp); };

export function acesso(m) {
  if (m.papel === 'dev') return 'DEV · acesso total';
  if (m.papel === 'admin') return 'Administrador · acesso a tudo';
  return 'Manutenção · ' + (m.perms.length ? 'pode editar: ' + m.perms.map(p => (U(p)?.nome || '?') + (filhos(p).length ? ' (e tudo abaixo)' : '')).join(', ') : 'sem acesso a nenhum calendário');
}

export function opcoesUn(lista, todos) {
  const ok = id => !lista || lista.some(u => u.id === id);
  let h = todos ? '<option value="all">Todos os calendários</option>' : '';
  for (const { u, prof } of arvore()) if (ok(u.id)) h += `<option value="${u.id}">${'   '.repeat(prof)}${prof ? '↳ ' : ''}${esc(u.nome)}</option>`;
  return h;
}

export const unOk = (id, set) => id == null || !set || set.has(id);

export function marcosDia(k) {
  const set = conjuntoVisivel(), out = [];
  for (const p of S.periodos) if (p.ini <= k && p.fim >= k && unOk(p.un, set)) out.push({ t: p.titulo, cat: p.cat, cor: p.cor, ini: p.ini });
  const [, m, d] = k.split('-').map(Number);
  for (const c of S.com) if (c.mes === m && c.dia === d && unOk(c.un, set)) out.push({ t: c.titulo, cat: c.cat === 'feriado' ? 'feriado' : 'comemorativa', cor: c.cat === 'feriado' ? '#ffe600' : '#7c4dff', ini: k });
  return out;
}

export const CAT_NOME = { periodo: 'Período', feriado: 'Feriado', comemorativa: 'Data comemorativa' };
