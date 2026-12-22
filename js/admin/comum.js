/* Ajudante das ações de administração: executa, avisa o resultado e recarrega. */

import { carregar } from '../carga.js';
import { S } from '../estado.js';
import { render } from '../render.js';
import { msgErro, toast } from '../ui.js';

/* Executa uma ação de administração e recarrega */
export async function acao(fn, okMsg, { membros = false, base = true } = {}) {
  try { await fn(); if (okMsg) toast(okMsg); if (membros) S.membrosOk = false; S.forcaAdm = true; if (base) await carregar({ base: true }); else render(); }
  catch (e) { toast(msgErro(e), true); }
}
