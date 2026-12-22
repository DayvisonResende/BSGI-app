/* Administração › Estrutura (árvore de calendários e níveis). */

import { acao } from './comum.js';
import { api } from '../api/index.js';
import { carregar } from '../carga.js';
import { U, arvore, descendentes, filhos, nomeNivel } from '../consultas.js';
import { S } from '../estado.js';
import { ask, msgErro, toast } from '../ui.js';
import { $, esc, ic, inf } from '../util.js';

/* Aba "Estrutura": árvore de calendários + nomes dos níveis. */
export function abaEstrutura(B) {
  const arv = arvore();
  B.innerHTML = `<div class="intro">${ic('lightbulb')}<div><b>Monte a organização de cima para baixo.</b> Cada item abaixo é um calendário. Quem está <i>dentro</i> de um item enxerga também as atividades dele. Para começar, adicione a unidade do topo e depois use <b>Adicionar dentro</b> em cada uma. ${inf('a_unidades')}</div></div>
  <div class="treehead"><h3>Calendários</h3><button class="btn main" data-un-add="">${ic('add')} Adicionar no topo</button></div>
  <div class="tree2">${arv.map(({ u, prof }) => {
    const nf = filhos(u.id).length;
    return `<div class="node" style="--d:${Math.min(prof, 6)}"><span class="nodeico">${ic(prof ? 'subdirectory_arrow_right' : 'account_tree')}</span><div class="nodetxt"><b>${esc(u.nome)}</b>${nomeNivel(u) ? `<span class="badge">${esc(nomeNivel(u))}</span>` : ''}${nf ? `<small>${nf} dentro</small>` : ''}</div><span class="nodebtns"><button class="btn" data-un-add="${u.id}" title="Adicionar uma unidade dentro de ${esc(u.nome)}">${ic('add')} Adicionar dentro</button><button class="btn" data-un-ed="${u.id}" aria-label="Editar ${esc(u.nome)}" title="Editar">${ic('edit')}</button><button class="btn bad" data-del-un="${u.id}" aria-label="Excluir ${esc(u.nome)}" ${nf ? 'disabled title="Primeiro mova ou exclua o que está dentro dela"' : 'title="Excluir"'}>${ic('delete')}</button></span></div>`;
  }).join('') || '<p class="empty">Nenhuma unidade ainda. Comece adicionando a unidade do topo.</p>'}</div>
  <details class="nivdet"><summary>Nomes dos níveis (Sede, Distrito, Bloco...) ${inf('a_niveis')}</summary>
    <p class="hint" style="display:block">Só rótulos para identificar cada degrau. Mudar o nome aqui muda em todas as unidades daquele nível.</p>
    <div class="list">${S.niveis.map(n => `<div class="row"><input data-nome-nv="${n.id}" value="${esc(n.nome)}" maxlength="60" aria-label="Nome do nível"><button class="btn" data-sv-nv="${n.id}">Salvar</button><button class="btn bad" data-del-nv="${n.id}">Excluir</button></div>`).join('') || '<p class="empty">Nenhum nível.</p>'}</div>
    <form class="row" id="fNivN" style="margin-top:10px"><input id="novoNivel" required maxlength="60" placeholder="Novo nível (ex.: Regional)"><button class="btn">Criar nível</button></form>
  </details>`;
}

function proxNivel(paiId) {
  const p = paiId ? U(paiId) : null;
  if (!p) return S.niveis[0]?.id || '';
  const i = S.niveis.findIndex(n => n.id === p.nivel);
  return (i >= 0 && S.niveis[i + 1] ? S.niveis[i + 1].id : p.nivel) || '';
}

function abrirUn({ id, pai } = {}) {
  S.unEdit = id || null;
  const u = id ? U(id) : null;
  $('unT').textContent = u ? `Editar "${u.nome}"` : pai ? `Nova unidade dentro de "${U(pai)?.nome}"` : 'Nova unidade no topo';
  $('unNome').value = u ? u.nome : '';
  $('unNivel').innerHTML = '<option value="">— sem nível —</option>' + S.niveis.map(n => `<option value="${n.id}">${esc(n.nome)}</option>`).join('');
  $('unNivel').value = u ? (u.nivel || '') : proxNivel(pai);
  const fora = u ? [u.id, ...descendentes(u.id)] : [];
  $('unPai').innerHTML = '<option value="">— Nenhuma (fica no topo) —</option>' + arvore().filter(x => !fora.includes(x.u.id)).map(({ u: x, prof }) => `<option value="${x.id}">${'\u00A0\u00A0\u00A0'.repeat(prof)}${prof ? '↳ ' : ''}${esc(x.nome)}</option>`).join('');
  $('unPai').value = u ? (u.pai || '') : (pai || '');
  $('unOk').textContent = u ? 'Salvar' : 'Criar unidade';
  $('unErro').hidden = true; $('unOk').disabled = false;
  $('unDlg').showModal(); $('unNome').focus();
}

async function enviarUn(e) {
  e.preventDefault();
  const nome = $('unNome').value.trim(); if (!nome) return;
  $('unOk').disabled = true; $('unErro').hidden = true;
  try {
    if (S.unEdit) await api.updUn(S.unEdit, { nome, nivel: $('unNivel').value, pai: $('unPai').value });
    else await api.addUn(nome, $('unNivel').value, $('unPai').value);
    $('unDlg').close(); toast(S.unEdit ? 'Unidade salva.' : 'Unidade criada.');
    S.forcaAdm = true; await carregar({ base: true });
  } catch (x) { $('unErro').textContent = msgErro(x); $('unErro').hidden = false; }
  $('unOk').disabled = false;
}

export function bindEstrutura() {
  $('unForm').onsubmit = enviarUn;
  $('unCancel').onclick = () => $('unDlg').close();
  const val = s => document.querySelector(s)?.value.trim();
  $('permView').addEventListener('click', async e => {
    const sn = e.target.closest('[data-sv-nv]');
    if (sn) { const v = val(`[data-nome-nv="${sn.dataset.svNv}"]`); if (v) acao(() => api.renNivel(sn.dataset.svNv, v), 'Nível salvo.'); return; }
    const dn = e.target.closest('[data-del-nv]');
    if (dn) { if ((await ask('Excluir nível', 'As unidades desse nível ficam sem nível. Continuar?', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delNivel(dn.dataset.delNv), 'Nível excluído.'); return; }
    const ua = e.target.closest('[data-un-add]');
    if (ua) { abrirUn({ pai: ua.dataset.unAdd || undefined }); return; }
    const ue = e.target.closest('[data-un-ed]');
    if (ue) { abrirUn({ id: ue.dataset.unEd }); return; }
    const du = e.target.closest('[data-del-un]');
    if (du) { const u = U(du.dataset.delUn); if ((await ask('Excluir calendário', `Excluir "${u?.nome}" e TODAS as atividades dele? Não dá para desfazer.`, [{ t: 'Excluir tudo', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delUn(du.dataset.delUn), 'Calendário excluído.', { membros: true }); return; }
  });
  $('permView').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.id, v = id => $(id)?.value.trim();
    if (f === 'fNivN') acao(() => api.addNivel(v('novoNivel'), S.niveis.length), 'Nível criado.');
  });
}
