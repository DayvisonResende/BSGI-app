/* Carregamento de dados (atividades, marcos, estrutura) e da pessoa logada. */

import { api } from './api/index.js';
import { S } from './estado.js';
import { render } from './render.js';
import { msgErro } from './ui.js';
import { addDias, hojeK, key } from './util.js';

let tokenCarga = 0;

function janela() {
  const ini = new Date(S.ano, S.mes, 1); ini.setDate(1 - ini.getDay());
  const fim = new Date(S.ano, S.mes + 1, 0); fim.setDate(fim.getDate() + (6 - fim.getDay()));
  const hoje = hojeK(), p60 = addDias(hoje, 60);
  const de = key(ini) < hoje ? key(ini) : hoje;
  return { de, ate: key(fim) > p60 ? key(fim) : p60, mi: key(ini), mf: key(fim) };
}

export async function carregar({ base = false } = {}) {
  const tk = ++tokenCarga;
  S.carregando = true; S.erro = '';
  render();
  try {
    if (base) { const b = await api.base(); Object.assign(S, { un: b.un, niveis: b.niveis, tipos: b.tipos, divs: b.divs }); }
    const j = janela();
    const dm = j.mi < S.ano + '-01-01' ? j.mi : S.ano + '-01-01', am = j.mf > S.ano + '-12-31' ? j.mf : S.ano + '-12-31';
    const [ev, mc] = await Promise.all([api.eventos(j.de, j.ate), api.marcos(dm, am)]);
    if (tk !== tokenCarga) return;
    S.ev = ev; S.periodos = mc.periodos; S.com = mc.com; S.ori = mc.ori;
  } catch (e) {
    if (tk !== tokenCarga) return;
    S.erro = 'Não foi possível carregar os dados: ' + msgErro(e);
  }
  S.carregando = false;
  render();
}

export async function carregarEu() {
  S.sessao = await api.session();
  S.me = S.sessao ? await api.eu(S.sessao.email).catch(() => null) : null;
}
