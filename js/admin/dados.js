/* Administração › Importar e dados: importar planilha, cópia de segurança, copiar um ano e zerar dados (somente DEV). */

import { parseCSV, planejarImport } from './csv.js';
import { admin } from './index.js';
import { api } from '../api/index.js';
import { carregar } from '../carga.js';
import { U, arvore, isDev, opcoesUn } from '../consultas.js';
import { moverAno } from '../dominio.js';
import { S } from '../estado.js';
import { PALETA, corTxt } from '../paleta.js';
import { anosOpts, ask, baixar, msgErro, toast } from '../ui.js';
import { $, addDias, difDias, esc, hojeK, ic, inf, uid } from '../util.js';

/* Aba "Importar e dados": importar planilha, cópia de segurança, copiar ano e zona de perigo (DEV). */
export function abaDados(B) {
  const destino = S.impUn && U(S.impUn) ? S.impUn : (arvore()[0]?.u.id || '');
  S.impUn = destino;
  B.innerHTML = `<div class="intro">${ic('upload_file')}<div><b>Importe um calendário inteiro de uma planilha.</b> Você vê tudo antes de gravar, e o que já existe é pulado. ${inf('a_importar')}</div></div>
  <div class="impbox">
    <label class="fld grow"><span class="lt">1. Calendário de destino</span><select id="impUn">${opcoesUn(null, false)}</select></label>
    <div><span class="lt"><b>2. Arquivo</b></span><div class="rowbtns2" style="margin-top:6px">
      <button class="btn main" data-imp="exemplo">${ic('event')} Usar o calendário 2027 do projeto</button>
      <label class="btn filebtn">${ic('folder_open')} Escolher arquivo CSV<input type="file" id="impFile" accept=".csv,text/csv" hidden></label>
      <button class="btn" data-imp="modelo">${ic('download')} Baixar modelo</button>
    </div></div>
    <div id="impPrev">${impPrev()}</div>
  </div>
  <h3>Cópia de segurança ${inf('a_backup')}</h3>
  <p class="hint" style="display:block">Baixa um arquivo com todo o conteúdo do calendário. Não inclui pessoas nem senhas.</p>
  <button class="btn" data-dado="backup">${ic('download')} Baixar cópia de segurança</button>
  <h3>Copiar um ano para outro ${inf('a_copiar')}</h3>
  <div class="copybox">
    <div class="row">
      <label class="fld"><span>Copiar de</span><select id="cpDe">${anosOpts(new Date().getFullYear())}</select></label>
      <label class="fld"><span>Para</span><select id="cpPara">${anosOpts(new Date().getFullYear() + 1)}</select></label>
    </div>
    <label class="ck"><input type="checkbox" id="cpAtiv" checked><span>Atividades (de todos os calendários)</span></label>
    <label class="ck"><input type="checkbox" id="cpPer" checked><span>Períodos (semanas, recesso...). Feriados não são copiados, porque mudam de data</span></label>
    <label class="ck"><input type="checkbox" id="cpOri" checked><span>Orientações do mês</span></label>
    <label class="ck"><input type="radio" name="cpModo" value="semana" checked><span><b>Mesmo dia da semana</b> (recomendado): uma quarta-feira vira a quarta-feira mais próxima da mesma data</span></label>
    <label class="ck"><input type="radio" name="cpModo" value="data"><span><b>Mesma data</b> (dia e mês): o dia da semana muda</span></label>
    <div><button class="btn main" data-cp="go">${ic('content_copy')} Copiar</button></div>
    ${S.cpRes ? `<p class="ok-msg">${ic('check_circle')} ${esc(S.cpRes)}</p>` : ''}
  </div>
  ${isDev() ? `<section class="perigo"><h3>${ic('warning')} Zona de perigo · somente DEV ${inf('a_zerar')}</h3>
    <p style="margin:0">Apaga dados do app. <b>Não dá para desfazer</b> (só pela cópia de segurança).</p>
    <label class="ck"><input type="radio" name="zScope" value="conteudo" checked><span><b>Só o conteúdo do calendário</b>: atividades, períodos, feriados, datas anuais e orientações. Mantém unidades, tipos, divisões e pessoas.</span></label>
    <label class="ck"><input type="radio" name="zScope" value="tudo"><span><b>Tudo</b>: além do conteúdo, apaga unidades, níveis, tipos e divisões. Mantém só as pessoas e as contas.</span></label>
    <label class="ck"><input type="checkbox" id="zBackup" checked><span>Baixar uma cópia de segurança antes de apagar</span></label>
    <label class="fld grow"><span>Digite <b>ZERAR</b> para liberar o botão</span><input id="zConf" autocomplete="off" placeholder="ZERAR" style="max-width:260px"></label>
    <div><button class="btn bad" id="zGo" disabled>${ic('delete_forever')} Apagar dados</button></div></section>` : ''}`;
  $('impUn').value = destino;
}

function impPrev() {
  const I = S.imp;
  if (!I) return '<p class="hint" style="display:block">Escolha um arquivo para ver a pré-visualização.</p>';
  const p = I.plano;
  const lista = (t, s) => s.size ? `<li>${t}: <b>${[...s].map(esc).join(', ')}</b></li>` : '';
  const n = p.ativ.length + p.per.length + p.com.length + p.ori.length;
  return `<div class="impprev"><h3>3. Pré-visualização <small>${esc(I.nome)}</small></h3>
    <ul class="impcount"><li><b>${p.ativ.length}</b> atividades</li><li><b>${p.per.length}</b> períodos</li><li><b>${p.com.length}</b> datas anuais</li><li><b>${p.ori.length}</b> orientações</li></ul>
    ${p.meta.reconhecidas.length ? `<p class="hint" style="display:block;margin:0">Colunas reconhecidas: <b>${p.meta.reconhecidas.map(esc).join(', ')}</b>${p.meta.ignoradas.length ? ` · ignoradas: ${p.meta.ignoradas.map(esc).join(', ')}` : ''}</p>` : ''}
    <ul class="implist">${lista('Tipos de atividade novos (serão criados)', p.tiposNovos)}${lista('Divisões novas (serão criadas, só com a sigla)', p.divsNovas)}</ul>
    <label class="ck"><input type="checkbox" id="impGlobal" ${S.impGlobal === false ? '' : 'checked'}><span>Períodos, datas anuais e orientações valem para <b>todos os calendários</b> (desmarque para valerem só no destino)</span></label>
    ${p.avisos.length ? `<details class="impav" ${p.avisos.length < 8 ? 'open' : ''}><summary>${ic('warning')} ${p.avisos.length} aviso(s)</summary><ul>${p.avisos.slice(0, 40).map(x => `<li>${esc(x)}</li>`).join('')}${p.avisos.length > 40 ? `<li>… e mais ${p.avisos.length - 40}</li>` : ''}</ul></details>` : ''}
    ${S.impRes ? `<p class="ok-msg">${ic('check_circle')} ${esc(S.impRes)}</p>` : ''}
    <div class="rowbtns2"><button class="btn main" data-imp="go" ${n && !S.impBusy ? '' : 'disabled'}>${ic('upload')} ${S.impBusy ? 'Importando…' : 'Importar agora'}</button><button class="btn" data-imp="limpar">Cancelar</button></div></div>`;
}

function lerPlano(nome, texto) {
  const linhas = parseCSV(texto);
  S.imp = { nome, plano: planejarImport(linhas) }; S.impRes = '';
  S.forcaAdm = true; admin();
}

async function importarAgora() {
  const I = S.imp; if (!I || S.impBusy) return;
  const p = I.plano, destino = S.impUn, glob = $('impGlobal') ? $('impGlobal').checked : true;
  S.impGlobal = glob; S.impBusy = true; S.forcaAdm = true; admin();
  const un = glob ? null : destino;
  try {
    // 1) tipos e divisões que faltam
    const usadas = new Set(S.tipos.map(t => t.cor.toLowerCase()));
    const prox = () => (PALETA.find(([, c]) => !usadas.has(c) && corTxt(c) === '#fff') || PALETA.find(([, c]) => !usadas.has(c)) || PALETA[S.tipos.length % PALETA.length])[1];
    for (const nome of p.tiposNovos) { const cor = prox(); usadas.add(cor); await api.addTipo(nome, cor); }
    for (const sg of p.divsNovas) await api.addDiv(sg, '', '#6b7280');
    const b = await api.base(); Object.assign(S, { un: b.un, niveis: b.niveis, tipos: b.tipos, divs: b.divs });
    const idTipo = n => S.tipos.find(t => t.nome.toLowerCase() === (n || '').toLowerCase())?.id || null;
    const idDiv = sg => S.divs.find(d => d.sigla.toUpperCase() === sg)?.id;
    // 2) o que já existe (para não duplicar)
    const todas = [...p.ativ.flatMap(x => [x.data, x.ate].filter(Boolean)), ...p.per.flatMap(x => [x.ini, x.fim]), ...p.ori.flatMap(o => [o.ano + '-01-01', o.ano + '-12-31'])].sort();
    const de = todas[0] || hojeK(), ate = todas[todas.length - 1] || hojeK();
    const [exEv, exMc] = await Promise.all([api.eventos(de, ate), api.marcos(de, ate)]);
    const kEv = new Set(exEv.map(e => `${e.data}|${e.titulo.toLowerCase()}|${e.un}`));
    const unDe = x => (x.calNome && S.un.find(u => u.nome.toLowerCase() === x.calNome.toLowerCase())?.id) || destino;
    const novas = p.ativ.filter(x => !kEv.has(`${x.data}|${x.titulo.toLowerCase()}|${unDe(x)}`)).map(x => ({
      id: uid(), un: unDe(x), tipo: idTipo(x.tipoNome), titulo: x.titulo, data: x.data, ate: x.ate, hs: x.hs, ini: x.ini, fim: x.fim,
      local: x.local, resp: x.resp, desc: x.desc, serie: null, modal: x.modal, real: x.real, divs: x.divsSig.map(idDiv).filter(Boolean)
    }));
    for (let i = 0; i < novas.length; i += 100) await api.inserir(novas.slice(i, i + 100));
    const kPer = new Set(exMc.periodos.map(x => `${x.titulo.toLowerCase()}|${x.ini}|${x.un || ''}`));
    const per = p.per.filter(x => !kPer.has(`${x.titulo.toLowerCase()}|${x.ini}|${un || ''}`)).map(x => ({ ...x, un }));
    if (per.length) await api.inserirPeriodos(per);
    const kCom = new Set(exMc.com.map(x => `${x.titulo.toLowerCase()}|${x.mes}|${x.dia}|${x.un || ''}`));
    const com = p.com.filter(x => !kCom.has(`${x.titulo.toLowerCase()}|${x.mes}|${x.dia}|${un || ''}`)).map(x => ({ ...x, un }));
    if (com.length) await api.inserirComs(com);
    const kOri = new Set(exMc.ori.map(x => `${x.texto.toLowerCase()}|${x.ano}|${x.mi}|${x.un || ''}`));
    const ori = p.ori.filter(x => !kOri.has(`${x.texto.toLowerCase()}|${x.ano}|${x.mi}|${un || ''}`)).map(x => ({ ...x, un }));
    if (ori.length) await api.inserirOris(ori);
    S.impRes = `Pronto! Criados: ${novas.length} atividades, ${per.length} períodos, ${com.length} datas anuais, ${ori.length} orientações. Já existiam e foram pulados: ${(p.ativ.length - novas.length) + (p.per.length - per.length) + (p.com.length - com.length) + (p.ori.length - ori.length)}.`;
    toast('Importação concluída.');
    S.imp.plano.tiposNovos = new Set(); S.imp.plano.divsNovas = new Set();
  } catch (e) { toast(msgErro(e), true); S.impRes = ''; }
  S.impBusy = false; S.forcaAdm = true;
  await carregar({ base: true });
}

function modeloCSV() {
  const cab = 'registro;titulo;data;data_fim;horario;fim;tipo;divisoes;modalidade;cor;observacoes;ano;mes_ini;mes_fim;marca';
  const ex = [
    'atividade;Reunião da célula;2027-03-10;;19:30;21:00;Reunião;JS;presencial;;Levar o caderno;;;;',
    'atividade;Retiro;2027-03-19;2027-03-21;dia inteiro;;Encontro e evento;DF+JS;;;;;;;',
    'atividade;Gongyokai;2027-03-28;;a definir;;Daimoku e Gongyo;;online;;;;;;',
    'periodo;Semana da Juventude;2027-03-01;2027-03-07;;;periodo;;;Âmbar;;;;;',
    'anual;Fundação do grupo (05/03/1966);2027-03-05;;;;comemorativa;;;;;;;;',
    'orientacao;Realizar reunião para convidados;;;;;;;;;;2027;3;5;'
  ];
  baixar('modelo-importacao.csv', '\ufeff' + [cab, ...ex].join('\r\n'), 'text/csv;charset=utf-8');
}

async function baixarBackup() {
  const d = await api.backup();
  baixar(`nittei-backup-${hojeK()}.json`, JSON.stringify(d, null, 1), 'application/json');
}

async function zerarAgora() {
  if (!isDev() || $('zConf').value !== 'ZERAR') return;
  const escopo = document.querySelector('input[name=zScope]:checked').value;
  $('zGo').disabled = true;
  try {
    if ($('zBackup').checked) await baixarBackup();
    await api.zerar(escopo, 'ZERAR');
    toast(escopo === 'tudo' ? 'Tudo foi apagado.' : 'Conteúdo do calendário apagado.');
    S.imp = null; S.impRes = '';
  } catch (e) { toast(msgErro(e), true); }
  S.forcaAdm = true; await carregar({ base: true });
}

async function copiarAno() {
  const de = +$('cpDe').value, para = +$('cpPara').value, modo = document.querySelector('input[name=cpModo]:checked').value;
  if (de === para) { toast('Escolha anos diferentes.', true); return; }
  const doEv = $('cpAtiv').checked, doPer = $('cpPer').checked, doOri = $('cpOri').checked;
  if (!doEv && !doPer && !doOri) { toast('Marque o que copiar.', true); return; }
  try {
    const [evO, mcO, evD, mcD] = await Promise.all([api.eventos(`${de}-01-01`, `${de}-12-31`), api.marcos(`${de}-01-01`, `${de}-12-31`), api.eventos(`${para - 1}-12-25`, `${para + 1}-01-07`), api.marcos(`${para}-01-01`, `${para}-12-31`)]);
    const kEv = new Set(evD.map(e => `${e.data}|${e.titulo.toLowerCase()}|${e.un}`));
    const novas = !doEv ? [] : evO.filter(e => e.data.startsWith(de + '-')).map(e => {
      const data = moverAno(e.data, para, modo), dur = e.ate ? difDias(e.data, e.ate) : 0;
      return { ...e, id: uid(), data, ate: dur ? addDias(data, dur) : null, serie: null };
    }).filter(e => !kEv.has(`${e.data}|${e.titulo.toLowerCase()}|${e.un}`));
    const kPer = new Set(mcD.periodos.map(x => `${x.titulo.toLowerCase()}|${x.ini}|${x.un || ''}`));
    const pers = !doPer ? [] : mcO.periodos.filter(x => x.cat === 'periodo' && x.ini.startsWith(de + '-')).map(x => {
      const ini = moverAno(x.ini, para, modo); return { un: x.un, titulo: x.titulo, cat: x.cat, ini, fim: addDias(ini, difDias(x.ini, x.fim)), cor: x.cor };
    }).filter(x => !kPer.has(`${x.titulo.toLowerCase()}|${x.ini}|${x.un || ''}`));
    const kOri = new Set(mcD.ori.map(x => `${x.texto.toLowerCase()}|${x.ano}|${x.mi}|${x.un || ''}`));
    const oris = !doOri ? [] : mcO.ori.filter(x => x.ano === de).map(x => ({ un: x.un, texto: x.texto, ano: para, mi: x.mi, mf: x.mf })).filter(x => !kOri.has(`${x.texto.toLowerCase()}|${x.ano}|${x.mi}|${x.un || ''}`));
    if (!novas.length && !pers.length && !oris.length) { S.cpRes = `Nada a copiar: ${de} não tem itens novos para ${para}.`; S.forcaAdm = true; admin(); return; }
    const r = await ask(`Copiar ${de} para ${para}?`, `Serão criados ${novas.length} atividades, ${pers.length} períodos e ${oris.length} orientações. O que já existe em ${para} é pulado.`, [{ t: 'Copiar', cls: 'main' }, { t: 'Cancelar' }]);
    if (r !== 0) return;
    for (let i = 0; i < novas.length; i += 100) await api.inserir(novas.slice(i, i + 100));
    if (pers.length) await api.inserirPeriodos(pers);
    if (oris.length) await api.inserirOris(oris);
    S.cpRes = `Pronto! Copiados de ${de} para ${para}: ${novas.length} atividades, ${pers.length} períodos, ${oris.length} orientações.`;
    toast('Cópia concluída.'); S.forcaAdm = true; await carregar({ base: true });
  } catch (e) { toast(msgErro(e), true); }
}

export function bindDados() {
  $('permView').addEventListener('input', e => { if (e.target.id === 'zConf') $('zGo').disabled = e.target.value !== 'ZERAR'; });
  $('permView').addEventListener('click', async e => {
    if (e.target.closest('[data-cp]')) { copiarAno(); return; }
    if (e.target.closest('#zGo')) { zerarAgora(); return; }
    const dd_ = e.target.closest('[data-dado]');
    if (dd_) { try { await baixarBackup(); toast('Cópia baixada.'); } catch (x) { toast(msgErro(x), true); } return; }
    const im = e.target.closest('[data-imp]');
    if (im) {
      const k = im.dataset.imp;
      if (k === 'modelo') modeloCSV();
      else if (k === 'limpar') { S.imp = null; S.impRes = ''; S.forcaAdm = true; admin(); }
      else if (k === 'go') importarAgora();
      else if (k === 'exemplo') {
        try { const r = await fetch('dados/calendario-2027.csv?v=' + Date.now()); if (!r.ok) throw new Error('HTTP ' + r.status); lerPlano('calendario-2027.csv', await r.text()); }
        catch (x) { toast('Não foi possível abrir o arquivo do projeto: ' + msgErro(x), true); }
      }
      return;
    }
  });
  $('permView').addEventListener('change', e => {
  const c = e.target;
    if (c.id === 'impUn') { S.impUn = c.value; return; }
    if (c.id === 'impGlobal') { S.impGlobal = c.checked; return; }
    if (c.id === 'impFile') { const f = c.files[0]; if (f) f.text().then(t => lerPlano(f.name, t)); return; }
  });
}
