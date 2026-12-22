/* Tela Marcos: períodos, feriados, datas anuais e orientações do mês. */

import { api } from '../api/index.js';
import { carregar } from '../carga.js';
import { CAT_NOME, editaveis, isAdm, opcoesUn, podeMarco, unNome } from '../consultas.js';
import { S } from '../estado.js';
import { getPaleta, setPaleta } from '../paleta.js';
import { ask, msgErro, setOpts, toast } from '../ui.js';
import { $, MES3, MESES, esc, fmtBR, ic, pad } from '../util.js';

export function marcos() {
  $('mAno').textContent = S.ano;
  const opts = (isAdm() ? '<option value="">Todos os calendários</option>' : '') + opcoesUn(editaveis(), false);
  for (const id of ['pUn', 'cUn', 'oUn']) setOpts($(id), opts);
  setOpts($('cMes'), MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join(''));
  setOpts($('oMi'), MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join(''));
  setOpts($('oMf'), MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join(''));
  const a = S.ano + '-01-01', b = S.ano + '-12-31';
  const btns = (pode_, tag, id) => pode_ ? `<span class="rowbtns"><button class="btn" data-${tag}-ed="${id}" aria-label="Editar">${ic('edit')}</button><button class="btn bad" data-${tag}-del="${id}" aria-label="Excluir">${ic('delete')}</button></span>` : '';
  const per = S.periodos.filter(p => p.ini <= b && p.fim >= a).sort((x, y) => x.ini.localeCompare(y.ini));
  $('mPer').innerHTML = per.map(p => `<div class="mrow"><span class="sw" style="background:${esc(p.cor)}"></span><div class="mtxt"><b>${esc(p.titulo)}</b><small>${p.ini === p.fim ? fmtBR(p.ini) : fmtBR(p.ini) + ' a ' + fmtBR(p.fim)} · ${CAT_NOME[p.cat]} · ${esc(unNome(p.un))}</small></div>${btns(podeMarco(p.un), 'p', p.id)}</div>`).join('') || '<p class="empty">Nenhum período neste ano.</p>';
  const com = [...S.com].sort((x, y) => x.mes - y.mes || x.dia - y.dia);
  $('mCom').innerHTML = com.map(c => `<div class="mrow"><span class="sw" style="background:${c.cat === 'feriado' ? '#ffe600' : '#7c4dff'}"></span><div class="mtxt"><b>${esc(c.titulo)}</b><small>${pad(c.dia)}/${pad(c.mes)} · ${c.cat === 'feriado' ? 'Feriado fixo' : 'Data comemorativa'} · ${esc(unNome(c.un))}</small></div>${btns(podeMarco(c.un), 'c', c.id)}</div>`).join('') || '<p class="empty">Nenhuma data anual cadastrada.</p>';
  const ori = S.ori.filter(o => o.ano === S.ano).sort((x, y) => x.mi - y.mi);
  $('mOri').innerHTML = ori.map(o => `<div class="mrow"><span class="sw" style="background:var(--acc)"></span><div class="mtxt"><b>${esc(o.texto)}</b><small>${o.mi === o.mf ? MES3[o.mi - 1] : MES3[o.mi - 1] + ' a ' + MES3[o.mf - 1]} · ${esc(unNome(o.un))}</small></div>${btns(podeMarco(o.un), 'o', o.id)}</div>`).join('') || '<p class="empty">Nenhuma orientação neste ano.</p>';
}

function limparMarco(f, id, ok, rot) {
  $(f).reset(); if (f === 'fPer') setPaleta($('pCor'), '#f2b300'); $(id).value = ''; $(ok).textContent = rot; $(id === 'pId' ? 'pCancel' : id === 'cId' ? 'cCancel' : 'oCancel').hidden = true;
}

async function salvarMarco(tipo, e) {
  e.preventDefault();
  const sub = e.submitter; if (sub) sub.disabled = true;
  try {
    if (tipo === 'p') {
      const p = { un: $('pUn').value || null, titulo: $('pTitulo').value.trim(), cat: $('pCat').value, ini: $('pIni').value, fim: $('pFim').value, cor: getPaleta($('pCor')) };
      if (p.fim < p.ini) throw new Error('A data final precisa ser depois da inicial.');
      if (!isAdm() && !p.un) throw new Error('Escolha um calendário.');
      if ($('pId').value) await api.updPeriodo($('pId').value, p); else await api.addPeriodo(p);
      limparMarco('fPer', 'pId', 'pOk', 'Adicionar período');
    } else if (tipo === 'c') {
      const c = { un: $('cUn').value || null, mes: +$('cMes').value, dia: +$('cDia').value, titulo: $('cTitulo').value.trim(), cat: $('cCat').value };
      if (!isAdm() && !c.un) throw new Error('Escolha um calendário.');
      if ($('cId').value) await api.updCom($('cId').value, c); else await api.addCom(c);
      limparMarco('fCom', 'cId', 'cOk', 'Adicionar data');
    } else {
      const o = { un: $('oUn').value || null, texto: $('oTexto').value.trim(), ano: S.ano, mi: +$('oMi').value, mf: +$('oMf').value };
      if (o.mf < o.mi) throw new Error('O mês final precisa ser depois do inicial.');
      if (!isAdm() && !o.un) throw new Error('Escolha um calendário.');
      if ($('oId').value) await api.updOri($('oId').value, o); else await api.addOri(o);
      limparMarco('fOri', 'oId', 'oOk', 'Adicionar orientação');
    }
    toast('Salvo.'); await carregar();
  } catch (x) { toast(msgErro(x), true); }
  if (sub) sub.disabled = false;
}

function editarMarco(tipo, id) {
  if (tipo === 'p') {
    const p = S.periodos.find(x => x.id === id); if (!p) return;
    $('pId').value = id; $('pTitulo').value = p.titulo; $('pCat').value = p.cat; $('pIni').value = p.ini; $('pFim').value = p.fim; setPaleta($('pCor'), p.cor); $('pUn').value = p.un || '';
    $('pOk').textContent = 'Salvar alterações'; $('pCancel').hidden = false; $('fPer').scrollIntoView({ block: 'center' }); $('pTitulo').focus();
  } else if (tipo === 'c') {
    const c = S.com.find(x => x.id === id); if (!c) return;
    $('cId').value = id; $('cTitulo').value = c.titulo; $('cDia').value = c.dia; $('cMes').value = c.mes; $('cCat').value = c.cat; $('cUn').value = c.un || '';
    $('cOk').textContent = 'Salvar alterações'; $('cCancel').hidden = false; $('fCom').scrollIntoView({ block: 'center' }); $('cTitulo').focus();
  } else {
    const o = S.ori.find(x => x.id === id); if (!o) return;
    $('oId').value = id; $('oTexto').value = o.texto; $('oMi').value = o.mi; $('oMf').value = o.mf; $('oUn').value = o.un || '';
    $('oOk').textContent = 'Salvar alterações'; $('oCancel').hidden = false; $('fOri').scrollIntoView({ block: 'center' }); $('oTexto').focus();
  }
}

async function apagarMarco(tipo, id) {
  if ((await ask('Excluir', 'Excluir este item? Não dá para desfazer.', [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }])) !== 0) return;
  try { await (tipo === 'p' ? api.delPeriodo(id) : tipo === 'c' ? api.delCom(id) : api.delOri(id)); toast('Excluído.'); await carregar(); }
  catch (e) { toast(msgErro(e), true); }
}

export function bindMarcos() {
  $('aPrev').onclick = () => { S.ano--; carregar(); };
  $('aNext').onclick = () => { S.ano++; carregar(); };
  $('fPer').onsubmit = e => salvarMarco('p', e);
  $('fCom').onsubmit = e => salvarMarco('c', e);
  $('fOri').onsubmit = e => salvarMarco('o', e);
  $('pCancel').onclick = () => limparMarco('fPer', 'pId', 'pOk', 'Adicionar período');
  $('cCancel').onclick = () => limparMarco('fCom', 'cId', 'cOk', 'Adicionar data');
  $('oCancel').onclick = () => limparMarco('fOri', 'oId', 'oOk', 'Adicionar orientação');
  $('marcosView').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    for (const t of ['p', 'c', 'o']) {
      if (b.dataset[t + 'Ed']) return editarMarco(t, b.dataset[t + 'Ed']);
      if (b.dataset[t + 'Del']) return apagarMarco(t, b.dataset[t + 'Del']);
    }
  });
}
