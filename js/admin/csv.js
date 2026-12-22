/* Leitura de planilhas CSV: nomes de colunas flexíveis, datas, horários e o plano do que será importado. */

import { S } from '../estado.js';
import { PALETA } from '../paleta.js';
import { pad } from '../util.js';

/* Nomes de coluna aceitos (sem acento, maiúsculas ou pontuação): cada um vira a coluna padrão do Nittei */
const ALIAS_CSV = {
  registro: ['registro', 'tipo de registro'],
  titulo: ['titulo', 'atividade', 'nome', 'nome da atividade', 'evento', 'descricao', 'assunto'],
  data: ['data', 'data inicio', 'data inicial', 'date'],
  data_fim: ['data fim', 'data final', 'data de fim', 'data termino', 'termina em', 'ate'],
  horario: ['horario', 'hora', 'hora inicio', 'horario inicio', 'inicio', 'hora de inicio'],
  fim: ['fim', 'hora fim', 'horario fim', 'termino', 'hora termino', 'hora de fim'],
  tipo: ['tipo', 'tipo de atividade', 'categoria'],
  divisoes: ['divisoes', 'divisao', 'publico'],
  modalidade: ['modalidade', 'formato'],
  cor: ['cor'],
  local: ['local', 'onde', 'endereco'],
  responsavel: ['responsavel', 'responsaveis', 'quem'],
  real: ['quem realiza', 'realiza', 'realizacao'],
  calendario: ['calendario', 'celula distrito', 'celula', 'distrito', 'unidade', 'regiao'],
  observacoes: ['observacoes', 'observacao', 'obs', 'notas', 'detalhes'],
  ano: ['ano'], mes_ini: ['mes ini', 'mes inicio', 'mes inicial'], mes_fim: ['mes fim', 'mes final'], marca: ['marca']
};

const semAcento = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function chaveCSV(h) {
  const n = semAcento(h);
  for (const [k, lista] of Object.entries(ALIAS_CSV)) if (lista.includes(n) || n.replace(/ /g, '_') === k) return k;
  return '';
}

function lerHorario(txt) {
  const h = (txt || '').trim().toLowerCase();
  if (!h) return { hs: 'a_definir' };
  if (/dia\s*(todo|inteiro)/.test(h)) return { hs: 'dia_inteiro' };
  if (/definir/.test(h)) return { hs: 'a_definir' };
  const m = h.match(/^(\d{1,2}(?:[:h]\d{2})?h?)\s*(?:-|–|—|~|a|à|às|as|ate|até)\s*(\d{1,2}(?:[:h]\d{2})?h?)$/);
  if (m) { const i = isoHora(m[1]), f = isoHora(m[2]); return i ? { hs: 'definido', ini: i, fim: f && f > i ? f : '' } : { erro: true }; }
  const i = isoHora(h);
  return i ? { hs: 'definido', ini: i } : { erro: true };
}

export function parseCSV(txt) {
  txt = txt.replace(/^\uFEFF/, '');
  const prim = txt.split(/\r?\n/)[0] || '';
  const d = (prim.match(/;/g) || []).length >= (prim.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let r = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === d) { r.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; r.push(c); c = ''; if (r.some(x => x.trim() !== '')) rows.push(r); r = []; }
    else c += ch;
  }
  r.push(c); if (r.some(x => x.trim() !== '')) rows.push(r);
  if (!rows.length) return [];
  const cab = rows[0].map(x => chaveCSV(x));
  const out = rows.slice(1).map((l, i) => { const o = { _linha: i + 2 }; cab.forEach((k, j) => { if (k && o[k] === undefined) o[k] = (l[j] ?? '').trim(); }); return o; });
  out.meta = { reconhecidas: [...new Set(cab.filter(Boolean))], ignoradas: rows[0].filter((_, j) => !cab[j]).map(x => x.trim()).filter(Boolean) };
  return out;
}

function isoData(s) {
  s = (s || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), y, mo, d;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else return null;
  const t = new Date(y, mo - 1, d);
  return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d ? `${y}-${pad(mo)}-${pad(d)}` : null;
}

function isoHora(s) {
  const m = (s || '').trim().toLowerCase().match(/^(\d{1,2})(?:[:h]\s*(\d{2}))?\s*h?(?:rs?)?$/);
  if (!m || +m[1] > 23 || (m[2] && +m[2] > 59)) return null;
  return pad(+m[1]) + ':' + (m[2] || '00');
}

function corDaPaleta(s) {
  s = (s || '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  return PALETA.find(([n]) => n.toLowerCase() === s)?.[1] || null;
}

export function planejarImport(linhas) {
  const p = { ativ: [], per: [], com: [], ori: [], avisos: [], tiposNovos: new Set(), divsNovas: new Set(), total: linhas.length, meta: linhas.meta || { reconhecidas: [], ignoradas: [] } };
  const aviso = (l, m) => p.avisos.push(`Linha ${l._linha}: ${m}`);
  for (const l of linhas) {
    const reg = (l.registro || (l.titulo && l.data ? 'atividade' : '')).toLowerCase();
    if (reg === 'atividade') {
      const data = isoData(l.data), ate = l.data_fim ? isoData(l.data_fim) : null;
      if (!l.titulo) { aviso(l, 'atividade sem título (pulada).'); continue; }
      if (!data) { aviso(l, `data inválida em "${l.titulo}" (pulada).`); continue; }
      if (l.data_fim && (!ate || ate < data)) { aviso(l, `data de fim inválida em "${l.titulo}" (pulada).`); continue; }
      const hr = lerHorario(l.horario);
      let hs = hr.hs, ini = hr.ini || null, fim = hr.fim || '';
      if (hr.erro) { aviso(l, `horário "${l.horario}" inválido em "${l.titulo}" (ficou "a definir").`); hs = 'a_definir'; }
      if (hs === 'definido' && l.fim && !fim) { const f = isoHora(l.fim); if (f && f > ini && !ate) fim = f; else aviso(l, `horário de fim ignorado em "${l.titulo}".`); }
      if (l.calendario && !S.un.some(u => u.nome.toLowerCase() === l.calendario.toLowerCase())) aviso(l, `calendário "${l.calendario}" não existe (usou o destino escolhido).`);
      const divs = (l.divisoes || '').split(/[+,/;]/).map(x => x.trim().toUpperCase()).filter(Boolean);
      divs.forEach(sg => { if (!S.divs.some(d => d.sigla.toUpperCase() === sg)) p.divsNovas.add(sg); });
      if (l.tipo && !/^sem tipo$/i.test(l.tipo) && !S.tipos.some(t => t.nome.toLowerCase() === l.tipo.toLowerCase())) p.tiposNovos.add(l.tipo);
      const mod = (l.modalidade || '').toLowerCase();
      p.ativ.push({ titulo: l.titulo, data, ate: ate === data ? null : ate, hs, ini, fim, tipoNome: /^sem tipo$/i.test(l.tipo || '') ? '' : (l.tipo || ''), divsSig: divs, modal: /presencial e online|h[ií]brido/.test(mod) ? 'hibrido' : mod.startsWith('online') ? 'online' : mod.startsWith('presencial') ? 'presencial' : '', desc: l.observacoes || '', local: l.local || '', resp: l.responsavel || '', real: l.real || '', calNome: l.calendario || '', _l: l });
    } else if (reg === 'periodo') {
      const ini = isoData(l.data), fim = isoData(l.data_fim || l.data);
      if (!l.titulo || !ini || !fim || fim < ini) { aviso(l, 'período inválido (pulado).'); continue; }
      const cat = (l.tipo || '').toLowerCase() === 'feriado' ? 'feriado' : 'periodo';
      p.per.push({ titulo: l.titulo, cat, ini, fim, cor: corDaPaleta(l.cor) || (cat === 'feriado' ? '#ffe600' : '#f2b300') });
    } else if (reg === 'anual') {
      const d = isoData(l.data);
      if (!l.titulo || !d) { aviso(l, 'data anual inválida (pulada).'); continue; }
      p.com.push({ titulo: l.titulo, mes: +d.slice(5, 7), dia: +d.slice(8, 10), cat: (l.tipo || '').toLowerCase() === 'feriado' ? 'feriado' : 'comemorativa' });
    } else if (reg === 'orientacao') {
      const ano = +l.ano, mi = +l.mes_ini, mf = +l.mes_fim || mi;
      if (!l.titulo || !ano || !(mi >= 1 && mi <= 12) || !(mf >= mi && mf <= 12)) { aviso(l, 'orientação inválida (pulada).'); continue; }
      p.ori.push({ texto: l.titulo, ano, mi, mf });
    } else aviso(l, `tipo de registro "${l.registro}" não reconhecido (pulado).`);
  }
  return p;
}
