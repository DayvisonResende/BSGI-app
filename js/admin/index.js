/* Tela Administração: as abas e a ligação dos botões de cada área. */

import { abaDados, bindDados } from './dados.js';
import { abaEstrutura, bindEstrutura } from './estrutura.js';
import { abaHistorico, bindHistorico } from './historico.js';
import { abaPessoas, bindPessoas } from './pessoas.js';
import { abaTipos, bindTipos } from './tipos.js';
import { S } from '../estado.js';
import { $, ic } from '../util.js';

export async function admin() {
  const tabs = [['pessoas', ic('group') + '<span class="tl">Pessoas e permissões</span><span class="ts">Pessoas</span>'], ['estrutura', ic('account_tree') + '<span class="tl">Estrutura</span><span class="ts">Estrutura</span>'], ['tipos', ic('palette') + '<span class="tl">Tipos e divisões</span><span class="ts">Tipos</span>'], ['importar', ic('database') + '<span class="tl">Importar e dados</span><span class="ts">Dados</span>'], ['historico', ic('history') + '<span class="tl">Histórico</span><span class="ts">Histórico</span>']];
  $('admTabs').innerHTML = tabs.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${S.admTab === k}">${n}</button>`).join('');
  const B = $('admBody');
  const ativo = document.activeElement;
  if (!S.forcaAdm && ativo && B.contains(ativo) && ativo.matches('input,select,textarea')) return; // não apaga o que está sendo digitado
  S.forcaAdm = false;
  if (S.admTab === 'pessoas') return abaPessoas(B);
  if (S.admTab === 'estrutura') return abaEstrutura(B);
  if (S.admTab === 'historico') return abaHistorico(B);
  if (S.admTab === 'importar') return abaDados(B);
  return abaTipos(B);
}

/* Liga tudo da Administração: as abas e cada área (cada uma cuida dos seus próprios botões). */
export function bindAdmin() {
  $('permView').addEventListener('click', async e => {
    const t = e.target.closest('[data-tab]'); if (t) { S.admTab = t.dataset.tab; S.membrosOk = false; S.histOk = false; S.forcaAdm = true; return admin(); }
  });
  bindPessoas(); bindEstrutura(); bindHistorico(); bindDados(); bindTipos();
}
