/* Estado global do app (um único objeto S) e as preferências guardadas no navegador. */

import { hojeK, store } from './util.js';

const t0 = new Date();

const pref = store.get('agenda-pref', {});

export const S = {
  un: [], niveis: [], tipos: [], divs: [], ev: [], periodos: [], com: [], ori: [], me: null, sessao: null,
  ano: t0.getFullYear(), mes: t0.getMonth(),
  view: pref.view || 'cal', sel: hojeK(),
  soTipos: pref.soTipos || [], busca: '', filtro: pref.filtro || 'all', abaixo: !!pref.abaixo, divisao: pref.divisao || '', ultimoTipo: pref.ultimoTipo || '',
  admTab: 'pessoas', membros: [], membrosOk: false, carregando: true, erro: '', form: null,
  orientAberto: !matchMedia('(max-width:700px)').matches, filtrosAberto: !matchMedia('(max-width:700px)').matches, forcaAdm: false
};

export const salvarPref = () => store.set('agenda-pref', { view: ['perm', 'marcos'].includes(S.view) ? 'cal' : S.view, soTipos: S.soTipos, filtro: S.filtro, abaixo: S.abaixo, divisao: S.divisao, ultimoTipo: S.ultimoTipo });
