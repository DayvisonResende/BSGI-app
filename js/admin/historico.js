/* Administração › Histórico de alterações (quem criou, alterou ou excluiu o quê). */

import { admin } from './index.js';
import { api } from '../api/index.js';
import { DV, T, U } from '../consultas.js';
import { S } from '../estado.js';
import { msgErro, toast } from '../ui.js';
import { $, MODAL, esc, fmtBR, ic, inf, key, pad } from '../util.js';

/* Aba "Histórico de alterações". */
export async function abaHistorico(B) {
  if (!S.histOk) {
    B.innerHTML = '<p class="empty">Carregando…</p>';
    try { await carregarHist(true); } catch (e) { B.innerHTML = `<p class="erro">${esc(msgErro(e))}</p>`; return; }
    if (S.view !== 'perm' || S.admTab !== 'historico') return;
  }
  B.innerHTML = histHtml();
}

const TAB_HIST = { atividades: 'a atividade', periodos: 'o período', comemorativas: 'a data anual', orientacoes: 'a orientação', unidades: 'o calendário', niveis: 'o nível', tipos: 'o tipo', divisoes: 'a divisão' };

const CAMPO = { titulo: 'Nome', data: 'Data', data_fim: 'Termina em', hora_inicio: 'Início', hora_fim: 'Fim', hora_status: 'Horário', unidade_id: 'Calendário', tipo_id: 'Tipo', local: 'Local', responsavel: 'Responsável', descricao: 'Observações', modalidade: 'Modalidade', realizacao: 'Quem realiza', divisoes: 'Divisões', data_ini: 'De', cor: 'Cor', categoria: 'Categoria', mes: 'Mês', dia: 'Dia', texto: 'Texto', ano: 'Ano', mes_ini: 'Mês inicial', mes_fim: 'Mês final', nome: 'Nome', sigla: 'Sigla', nivel_id: 'Nível', pai_id: 'Dentro de', serie_id: 'Repetição' };

function fmtVal(col, v) {
  if (v === null || v === undefined || v === '') return '—';
  if (col === 'unidade_id' || col === 'pai_id') return U(v)?.nome || '(removido)';
  if (col === 'tipo_id') return T(v).nome;
  if (col === 'nivel_id') return S.niveis.find(n => n.id === v)?.nome || '—';
  if (col === 'divisoes') return v.length ? v.map(i => DV(i)?.sigla || '?').join(' + ') : 'todos';
  if (col === 'hora_inicio' || col === 'hora_fim') return String(v).slice(0, 5);
  if (col === 'hora_status') return { definido: 'com horário', dia_inteiro: 'dia inteiro', a_definir: 'a definir' }[v] || v;
  if (col === 'modalidade') return MODAL[v] || v;
  if (col === 'data' || col === 'data_fim' || col === 'data_ini') return fmtBR(String(v));
  if (col === 'serie_id') return 'alterada';
  return String(v);
}

async function carregarHist(reset) {
  if (reset) { S.hist = { linhas: [], fim: false, grupo: S.hist?.grupo || 'todos' }; }
  const n = 50, r = await api.historico({ de: S.hist.linhas.length, n, grupo: S.hist.grupo });
  S.hist.linhas.push(...r); if (r.length < n) S.hist.fim = true; S.histOk = true;
}

function quandoHist(iso) {
  const d = new Date(iso), hoje = new Date(), h = pad(d.getHours()) + ':' + pad(d.getMinutes());
  if (key(d) === key(hoje)) return 'hoje ' + h;
  const ont = new Date(hoje); ont.setDate(hoje.getDate() - 1);
  return (key(d) === key(ont) ? 'ontem ' : pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ') + h;
}

function histHtml() {
  const H = S.hist, ico = { INSERT: 'add_circle', UPDATE: 'edit', DELETE: 'delete', ZERAR: 'warning' };
  const verbo = { INSERT: 'criou', UPDATE: 'alterou', DELETE: 'excluiu' };
  const item = h => {
    const o = TAB_HIST[h.tabela] || 'o item';
    const frase = h.acao === 'ZERAR' ? `<b>${esc(h.quem)}</b>: ${esc(h.titulo)}` : `<b>${esc(h.quem || 'Sistema')}</b> ${verbo[h.acao] || h.acao} ${o} <b>“${esc(h.titulo || '')}”</b>`;
    const meta = [h.unidade_nome, h.data_ref && (/^\d{4}-/.test(h.data_ref) ? fmtBR(h.data_ref) : h.data_ref)].filter(Boolean).map(esc).join(' · ');
    const mud = h.mudancas ? `<ul class="hmud">${Object.entries(h.mudancas).map(([c, [x, y]]) => `<li><span>${esc(CAMPO[c] || c)}:</span> ${esc(fmtVal(c, x))} <i>→</i> <b>${esc(fmtVal(c, y))}</b></li>`).join('')}</ul>` : '';
    return `<div class="hitem ${h.acao}"><span class="hic">${ic(ico[h.acao] || 'info')}</span><div class="htxt"><div>${frase}</div>${meta ? `<small>${meta}</small>` : ''}${mud}</div><time>${esc(quandoHist(h.criado_em))}</time></div>`;
  };
  return `<div class="treehead"><h3>Histórico de alterações ${inf('a_historico')}</h3><button class="btn" data-hist="atualizar">${ic('refresh')} Atualizar</button></div>
    <div class="tabs hfiltro" role="group" aria-label="Filtrar">${[['todos', 'Tudo'], ['atividades', 'Atividades'], ['marcos', 'Marcos'], ['estrutura', 'Estrutura']].map(([k, n]) => `<button type="button" data-hist="${k}" aria-selected="${H.grupo === k}">${n}</button>`).join('')}</div>
    <div class="hlista">${H.linhas.map(item).join('') || '<p class="empty">Nada registrado ainda. As próximas alterações aparecem aqui.</p>'}</div>
    ${H.fim ? '' : `<div style="margin-top:12px"><button class="btn" data-hist="mais">Ver mais</button></div>`}`;
}

export function bindHistorico() {
  $('permView').addEventListener('click', async e => {
    const hb = e.target.closest('[data-hist]');
    if (hb) {
      const k = hb.dataset.hist;
      try {
        if (k === 'mais') await carregarHist(false);
        else { if (k !== 'atualizar') S.hist = { ...S.hist, grupo: k }; await carregarHist(true); }
        S.forcaAdm = true; admin();
      } catch (x) { toast(msgErro(x), true); }
      return;
    }
  });
}
