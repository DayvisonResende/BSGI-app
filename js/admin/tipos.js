/* Administração › Tipos de atividade e divisões. */

import { acao } from './comum.js';
import { api } from '../api/index.js';
import { carregar } from '../carga.js';
import { DV } from '../consultas.js';
import { S } from '../estado.js';
import { corTxt, getPaleta, setPaleta } from '../paleta.js';
import { ask, msgErro, toast } from '../ui.js';
import { $, esc, ic, inf } from '../util.js';

/* Aba "Tipos e divisões". */
export function abaTipos(B) {
  const lin = (kind, id, esquerda, meio) => `<div class="drow">${esquerda}<span class="dtxt">${meio}</span><span class="nodebtns"><button class="btn" data-it-ed="${kind}:${id}" aria-label="Editar" title="Editar">${ic('edit')}</button><button class="btn bad" data-it-del="${kind}:${id}" aria-label="Excluir" title="Excluir">${ic('delete')}</button></span></div>`;
  B.innerHTML = `<div class="twocol">
    <section>
      <div class="treehead"><h3>Tipos de atividade ${inf('a_tipos')}</h3><button class="btn main" data-it-add="tipo">${ic('add')} Novo tipo</button></div>
      <div class="dense">${S.tipos.map(t => lin('tipo', t.id, `<span class="sw" style="background:${esc(t.cor)}"></span>`, `<b>${esc(t.nome)}</b>`)).join('') || '<p class="empty">Nenhum tipo ainda.</p>'}</div>
    </section>
    <section>
      <div class="treehead"><h3>Divisões ${inf('a_divisoes')}</h3><button class="btn main" data-it-add="div">${ic('add')} Nova divisão</button></div>
      <div class="dense">${S.divs.map(d => lin('div', d.id, `<span class="dvtag big" style="background:${esc(d.cor)};color:${corTxt(d.cor)}">${esc(d.sigla)}</span>`, d.nome ? esc(d.nome) : '<small>sem nome completo</small>')).join('') || '<p class="empty">Nenhuma divisão ainda.</p>'}</div>
    </section>
  </div>`;
}

function abrirIt({ kind, id }) {
  S.it = { kind, id: id || null };
  const tipo = kind === 'tipo', x = id ? (tipo ? S.tipos.find(t => t.id === id) : DV(id)) : null;
  $('itT').textContent = (x ? 'Editar ' : 'Novo ') + (tipo ? 'tipo' : 'divisão');
  $('itSiglaL').hidden = tipo;
  $('itSigla').required = !tipo;
  $('itNomeT').textContent = tipo ? 'Nome' : 'Nome completo (opcional)';
  $('itNome').required = tipo;
  $('itNome').placeholder = tipo ? 'Ex.: Celebração' : 'Ex.: Juventude Soka';
  $('itSigla').value = x && !tipo ? x.sigla : '';
  $('itNome').value = x ? x.nome : '';
  setPaleta($('itCor'), x ? x.cor : (tipo ? '#1f5fbf' : '#6b7280'));
  $('itErro').hidden = true; $('itOk').disabled = false;
  $('itOk').textContent = x ? 'Salvar' : 'Criar';
  $('itDlg').showModal(); (tipo ? $('itNome') : $('itSigla')).focus();
}

async function enviarIt(e) {
  e.preventDefault();
  const { kind, id } = S.it, tipo = kind === 'tipo', cor = getPaleta($('itCor')), nome = $('itNome').value.trim(), sigla = $('itSigla').value.trim();
  if (tipo ? !nome : !sigla) return;
  $('itOk').disabled = true; $('itErro').hidden = true;
  try {
    if (tipo) await (id ? api.updTipo(id, nome, cor) : api.addTipo(nome, cor));
    else await (id ? api.updDiv(id, sigla, nome, cor) : api.addDiv(sigla, nome, cor));
    $('itDlg').close(); toast('Salvo.');
    S.forcaAdm = true; await carregar({ base: true });
  } catch (x) { $('itErro').textContent = msgErro(x); $('itErro').hidden = false; }
  $('itOk').disabled = false;
}

export function bindTipos() {
  $('itForm').onsubmit = enviarIt;
  $('itCancel').onclick = () => $('itDlg').close();
  $('permView').addEventListener('click', async e => {
    const ia = e.target.closest('[data-it-add]');
    if (ia) { abrirIt({ kind: ia.dataset.itAdd }); return; }
    const ie = e.target.closest('[data-it-ed]');
    if (ie) { const [kind, id] = ie.dataset.itEd.split(':'); abrirIt({ kind, id }); return; }
    const id_ = e.target.closest('[data-it-del]');
    if (id_) {
      const [kind, id] = id_.dataset.itDel.split(':');
      const tipo = kind === 'tipo';
      if ((await ask(tipo ? 'Excluir tipo' : 'Excluir divisão', tipo ? 'As atividades desse tipo ficam "Sem tipo". Continuar?' : 'Ela será removida das atividades. Continuar?', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => tipo ? api.delTipo(id) : api.delDiv(id), tipo ? 'Tipo excluído.' : 'Divisão excluída.');
      return;
    }
  });
}
