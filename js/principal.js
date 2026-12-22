/* Nittei — ponto de entrada. Liga as telas, aplica tema e carrega os dados.
   Se o config.js não estiver preenchido (ou a URL tiver ?demo), roda em modo demonstração (localStorage). */

import { bindAdmin } from './admin/index.js';
import { bindAjuda } from './ajuda.js';
import { DEMO } from './ambiente.js';
import { api } from './api/index.js';
import { carregar, carregarEu } from './carga.js';
import { opcoesRep } from './dominio.js';
import { S } from './estado.js';
import { setPaleta } from './paleta.js';
import { bindPwa, registrarServiceWorker } from './pwa.js';
import { render } from './render.js';
import { bindCalendario } from './telas/calendario.js';
import { bindDia } from './telas/dia.js';
import { bindFolha } from './telas/folha.js';
import { bindForm } from './telas/form.js';
import { bindLista } from './telas/lista.js';
import { abrirLogin, aposAuth, bindLogin } from './telas/login.js';
import { bindMarcos } from './telas/marcos.js';
import { bindNavegacao } from './telas/navegacao.js';
import { bindProximas } from './telas/proximas.js';
import { aplicarTemaSalvo, bindTema } from './tema.js';
import { fecharPeloFundo } from './ui.js';
import { $, hojeK } from './util.js';

/* Liga todos os botões e campos da tela (cada área cuida dos seus). */
function bindTudo() {
  bindAjuda();
  fecharPeloFundo('dia', 'login', 'dlg', 'resumoDlg', 'itDlg', 'unDlg', 'ajuda', 'folhaDlg', 'contaDlg');
  bindNavegacao();
  bindCalendario();
  bindLista();
  bindDia();
  bindProximas();
  bindForm();
  bindMarcos();
  bindFolha();
  bindLogin();
  bindAdmin();
  bindTema();
  bindPwa();
}

async function iniciar() {
  registrarServiceWorker();
  aplicarTemaSalvo();
  bindTudo();
  $('fRep').innerHTML = opcoesRep(hojeK());
  setPaleta($('pCor'), '#f2b300');
  render();
  if (!DEMO) {
    api.onAuth(async (ev, s) => {
      if (ev === 'PASSWORD_RECOVERY') { await aposAuth(); abrirLogin('nova'); return; }
      if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') {
        const mudou = (s?.email || null) !== (S.sessao?.email || null);
        if (mudou) setTimeout(aposAuth, 0);
      }
    });
    api.assinar(() => carregar({ base: true }));
  }
  await carregarEu();
  if (S.sessao?.trocar && !DEMO) abrirLogin('nova', '', 'O administrador redefiniu a sua senha. Crie agora uma senha só sua para continuar.');
  const cv = new URLSearchParams(location.search).get('convite');
  if (cv && !DEMO) {
    history.replaceState(null, '', location.pathname);
    if (!S.sessao) abrirLogin('criar', cv);
  }
  await carregar({ base: true });
}

iniciar();
