/* Formulário de atividade (criar/editar, repetição) e exclusão. */

import { api } from '../api/index.js';
import { carregar } from '../carga.js';
import { editaveis, opcoesUn, pode } from '../consultas.js';
import { gerarDatas, opcoesRep } from '../dominio.js';
import { S, salvarPref } from '../estado.js';
import { ask, msgErro, setOpts, toast } from '../ui.js';
import { $, addDias, difDias, esc, key, parse, uid } from '../util.js';

function atualizaHs() { $('fHoras').hidden = $('fHs').value !== 'definido'; }

function atualizaRep() {
  const v = $('fRep').value;
  setOpts($('fRep'), opcoesRep($('fData').value));
  if ([...$('fRep').options].some(o => o.value === v)) $('fRep').value = v; else $('fRep').value = '';
  $('repAteL').hidden = !$('fRep').value;
}

const setTipoSel = id => { const r = $('fTipo').querySelector(`input[value="${id}"]`) || $('fTipo').querySelector('input'); if (r) r.checked = true; };

const getTipoSel = () => $('fTipo').querySelector('input:checked')?.value || '';

export function abrirForm({ ev, data } = {}) {
  const ed = editaveis(); if (!ed.length) return;
  S.form = ev ? { id: ev.id, serie: ev.serie, dataOrig: ev.data } : null;
  $('form').reset();
  $('formErro').hidden = true;
  $('formT').textContent = ev ? 'Editar atividade' : 'Nova atividade';
  $('fUn').innerHTML = opcoesUn(ed, false);
  $('fTipo').innerHTML = [...S.tipos, { id: '', nome: 'Sem tipo', cor: '#6b7280' }].map(t => `<label class="chk"><input type="radio" name="fTipoR" value="${t.id}"><span><i class="dot" style="background:${esc(t.cor)}"></i>${esc(t.nome)}</span></label>`).join('');
  $('fDivsBox').hidden = !S.divs.length;
  $('fDivs').innerHTML = S.divs.map(d => `<label class="chk"><input type="checkbox" value="${d.id}"><span style="border-color:${esc(d.cor)}">${esc(d.sigla)}</span></label>`).join('');
  const marca = ids => $('fDivs').querySelectorAll('input').forEach(i => { i.checked = ids.includes(i.value); });
  if (ev) {
    $('fTitulo').value = ev.titulo; $('fUn').value = ev.un; setTipoSel(ev.tipo || '');
    $('fData').value = ev.data; $('fAteData').value = ev.ate || ''; $('fHs').value = ev.hs;
    $('fHora').value = ev.ini || '19:00'; $('fFim').value = ev.fim;
    $('fLocal').value = ev.local; $('fResp').value = ev.resp; $('fDesc').value = ev.desc; $('fModal').value = ev.modal; $('fReal').value = ev.real;
    marca(ev.divs);
  } else {
    if (S.filtro !== 'all' && pode(S.filtro)) $('fUn').value = S.filtro;
    $('fData').value = data || S.sel; $('fHora').value = '19:00';
    setTipoSel(S.tipos.some(t => t.id === S.ultimoTipo) ? S.ultimoTipo : (S.tipos[0]?.id || ''));
    if (S.divisao) marca([S.divisao]);
  }
  $('repBox').hidden = !!ev;
  $('fRep').dataset.sig = ''; atualizaRep(); $('fRep').value = '';
  $('repAteL').hidden = true;
  $('serieBox').hidden = !(ev && ev.serie);
  atualizaHs();
  $('salvar').disabled = false;
  $('dlg').showModal();
  $('fTitulo').focus();
}

async function enviarForm(e) {
  e.preventDefault();
  const erro = m => { $('formErro').textContent = m; $('formErro').hidden = false; };
  const hs = $('fHs').value;
  const n = {
    un: $('fUn').value, tipo: getTipoSel() || null, data: $('fData').value, ate: $('fAteData').value || null, hs,
    ini: hs === 'definido' ? $('fHora').value : null, fim: hs === 'definido' ? $('fFim').value : '',
    titulo: $('fTitulo').value.trim(), local: $('fLocal').value.trim(), resp: $('fResp').value.trim(), desc: $('fDesc').value.trim(),
    modal: $('fModal').value, real: $('fReal').value.trim(), divs: [...$('fDivs').querySelectorAll('input:checked')].map(i => i.value)
  };
  if (!n.titulo) return erro('Escreva o nome da atividade.');
  if (!pode(n.un)) return erro('Você não tem permissão neste calendário.');
  if (n.ate && n.ate < n.data) return erro('A data em que termina precisa ser depois da data de início.');
  if (n.ate === n.data) n.ate = null;
  if (hs === 'definido' && !n.ini) return erro('Informe o horário de início (ou escolha "Dia inteiro").');
  if (n.fim && n.ini && !n.ate && n.fim <= n.ini) return erro('O horário de fim precisa ser depois do início.');
  $('salvar').disabled = true; $('formErro').hidden = true;
  try {
    if (S.form) {
      const { id, serie, dataOrig } = S.form;
      await api.atualizar(id, n);
      if (serie && $('fSerie').checked) {
        // as datas não mudam nas próximas da repetição: tira data e ate, o resto é aplicado a todas
        // eslint-disable-next-line no-unused-vars
        const { data, ate, ...resto } = n;
        await api.atualizarSerie(serie, dataOrig, resto);
      }
      toast('Atividade atualizada.');
    } else {
      const rep = $('fRep').value, dur = n.ate ? difDias(n.data, n.ate) : 0;
      let datas = [n.data], serie = null;
      if (rep) {
        const ate = $('fAte').value;
        if (!ate || ate < n.data) { $('salvar').disabled = false; return erro('Escolha até quando repetir.'); }
        datas = gerarDatas(n.data, rep, ate);
        if (datas.length > 1) serie = uid();
      }
      await api.inserir(datas.map(d => ({ ...n, id: uid(), data: d, ate: dur ? addDias(d, dur) : null, serie })));
      toast(datas.length > 1 ? `${datas.length} atividades criadas.` : 'Atividade criada.');
      S.ultimoTipo = n.tipo || ''; salvarPref();
    }
    $('dlg').close();
    const d = parse(n.data); S.sel = n.data; S.ano = d.getFullYear(); S.mes = d.getMonth();
    await carregar();
  } catch (x) { erro(msgErro(x)); $('salvar').disabled = false; }
}

export async function excluir(id) {
  const ev = S.ev.find(x => x.id === id); if (!ev) return;
  let r;
  if (ev.serie) {
    r = await ask('Excluir atividade repetida', `"${ev.titulo}" faz parte de uma repetição. O que deseja excluir?`, [{ t: 'Só esta', cls: 'bad' }, { t: 'Esta e as próximas', cls: 'bad' }, { t: 'Cancelar' }]);
    if (r === 2 || r < 0) return;
  } else {
    r = await ask('Excluir atividade', `Excluir "${ev.titulo}"? Não dá para desfazer.`, [{ t: 'Excluir', cls: 'bad' }, { t: 'Cancelar' }]);
    if (r !== 0) return;
  }
  try {
    if (ev.serie && r === 1) await api.apagarSerie(ev.serie, ev.data); else await api.apagar(id);
    toast('Atividade excluída.'); await carregar();
  } catch (e) { toast(msgErro(e), true); }
}

export function bindForm() {
  $('novoDia').onclick = () => { $('dia').close(); abrirForm({ data: S.sel }); };
  $('novo').onclick = () => abrirForm();
  $('cancelar').onclick = () => $('dlg').close();
  $('form').onsubmit = enviarForm;
  $('fHs').onchange = atualizaHs;
  $('fData').onchange = () => { if (!S.form) atualizaRep(); };
  $('fRep').onchange = e => {
    $('repAteL').hidden = !e.target.value;
    if (e.target.value && !$('fAte').value) { const d = parse($('fData').value || S.sel); d.setMonth(d.getMonth() + 3); $('fAte').value = key(d); }
  };
}
