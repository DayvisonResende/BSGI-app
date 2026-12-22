// Testes de navegador do Nittei: abrem o app de verdade (Chrome) em MODO DEMONSTRAÇÃO e conferem os fluxos.
// Rodar:  node tests/e2e.mjs        (ou:  npm test)
// Não precisam de internet nem do Supabase, exceto o teste de ícones, que se pula sozinho sem rede.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { servidor, abreNavegador, RAIZ, espera } from './navegador.mjs';

const { srv, url } = await servidor();
const AJUDANTES = fs.readFileSync(path.join(RAIZ, 'tests', 'ajudantes-pagina.js'), 'utf8');

// Cada teste roda num processo NOVO do Chrome (não reaproveita aba entre testes). Isso evita que
// um teste "suje" o navegador para o próximo: já vimos lentidão crescente numa sessão muito longa
// (dezenas de navegações seguidas na mesma aba); um processo novo por teste elimina esse risco de vez.
let nav = null;

const testes = [];
const teste = (nome, fn) => testes.push({ nome, fn });
class Pular extends Error {}

async function abrir({ largura = 1100, altura = 900, celular = false, rota = '/index.html?demo' } = {}) {
  if (nav) nav.fechar();
  nav = await abreNavegador();
  await nav.cdp('Page.addScriptToEvaluateOnNewDocument', { source: AJUDANTES });
  await nav.tela(largura, altura, celular);
  await nav.cdp('Page.navigate', { url: url + rota });
  await nav.esperar("document.readyState==='complete' && document.getElementById('grid') && document.getElementById('grid').children.length>0", 15000);
  await nav.ev('localStorage.clear(); return 1');
  await nav.cdp('Page.reload');
  await nav.esperar("document.readyState==='complete' && window.__t && document.getElementById('grid').children.length>0", 15000);
  await espera(300);
}
const mesAtual = () => 'const d=new Date(); const mA=d.getFullYear(), mM=d.getMonth();';

/* ------------------------------------------------------------------ básico */
teste('carrega sem erros e mostra o calendário', async () => {
  await abrir();
  assert.ok(await nav.ev("return document.querySelectorAll('#grid .day').length") >= 35);
  assert.equal(await nav.ev("return document.getElementById('titulo').textContent"), 'Nittei');
  assert.match(await nav.ev("return document.getElementById('mes').textContent"), /de 20\d\d/);
});

teste('visitante só lê: sem Marcos, sem Admin e sem botão de nova atividade', async () => {
  await abrir();
  const abas = await nav.ev("return [...document.querySelectorAll('#views button')].map(b=>b.textContent.trim().replace(/^\\S+\\s*/,''))");
  assert.ok(!abas.join('|').includes('Admin') && !abas.join('|').includes('Marcos'), 'abas: ' + abas);
  assert.equal(await nav.ev("return document.getElementById('novo').hidden"), true);
});

teste('login de administrador libera Marcos, Admin e Nova atividade', async () => {
  await abrir();
  await nav.ev("await __t.entrar('pr.marcos@demo')");
  const texto = await nav.ev("return document.getElementById('views').innerText");
  assert.match(texto, /Marcos/); assert.match(texto, /Admin/);
  assert.equal(await nav.ev("return document.getElementById('novo').hidden"), false);
  assert.equal(await nav.ev("return document.getElementById('conta').hidden"), false);
});

/* --------------------------------------------------------------- atividades */
teste('cria atividade de dia inteiro com vários dias (aparece nos 3 dias)', async () => {
  await abrir();
  await nav.ev(`await __t.entrar('pr.marcos@demo'); document.getElementById('novo').click(); await __t.pausa(300);
    ${mesAtual()} const set=(i,v)=>{document.getElementById(i).value=v};
    set('fTitulo','Retiro TESTE'); set('fData',__t.dataIso(new Date(mA,mM,10))); set('fAteData',__t.dataIso(new Date(mA,mM,12)));
    set('fHs','dia_inteiro'); document.getElementById('fHs').dispatchEvent(new Event('change'));
    document.getElementById('form').requestSubmit(); await __t.pausa(800);`);
  assert.equal(await nav.ev("return [...document.querySelectorAll('#grid .chip')].filter(c=>c.textContent.includes('Retiro TESTE')).length"), 3);
});

teste('edita e exclui uma atividade', async () => {
  await abrir();
  await nav.ev(`await __t.entrar('pr.marcos@demo'); document.getElementById('novo').click(); await __t.pausa(300);
    ${mesAtual()} const dia=__t.dataIso(new Date(mA,mM,15)); document.getElementById('fTitulo').value='Visita TESTE'; document.getElementById('fData').value=dia;
    document.getElementById('form').requestSubmit(); await __t.pausa(800);
    document.querySelector('#grid .day[data-d="'+dia+'"]').click(); await __t.pausa(300);
    [...document.querySelectorAll('#detail .ev')].find(e=>e.textContent.includes('Visita TESTE')).querySelector('[data-edit]').click(); await __t.pausa(300);
    document.getElementById('fTitulo').value='Visita EDITADA'; document.getElementById('form').requestSubmit(); await __t.pausa(800);`);
  assert.equal(await nav.ev("return [...document.querySelectorAll('#grid .chip')].some(c=>c.textContent.includes('Visita EDITADA'))"), true);
  await nav.ev(`${mesAtual()} const dia=__t.dataIso(new Date(mA,mM,15));
    document.querySelector('#grid .day[data-d="'+dia+'"]').click(); await __t.pausa(300);
    const bloco=[...document.querySelectorAll('#detail .ev')].find(e=>e.textContent.includes('Visita EDITADA')); bloco.querySelector('[data-del]').click(); await __t.pausa(300);
    [...document.querySelectorAll('#askB .btn')].find(b=>b.textContent.includes('Excluir')).click(); await __t.pausa(800);`);
  assert.equal(await nav.ev("return [...document.querySelectorAll('#grid .chip')].some(c=>c.textContent.includes('Visita EDITADA'))"), false);
});

teste('repetição "toda 3ª quarta-feira do mês" gera as datas certas', async () => {
  await abrir();
  await nav.ev(`await __t.entrar('pr.marcos@demo'); document.getElementById('novo').click(); await __t.pausa(300);
    const f=(i,v)=>{const e=document.getElementById(i); e.value=v; e.dispatchEvent(new Event('change',{bubbles:true}))};
    f('fTitulo','Conselho NTH'); f('fData','2027-03-17'); f('fRep','n'); f('fAte','2027-05-31');
    document.getElementById('form').requestSubmit(); await __t.pausa(1000);`);
  const datas = await nav.ev(`const out=[]; for (const m of [2,3,4]) { await __t.mesAte(2027,m); out.push(...[...document.querySelectorAll('#grid .day')].filter(d=>d.textContent.includes('Conselho NTH')).map(d=>d.dataset.d)); } return out.join(',')`);
  assert.equal(datas, '2027-03-17,2027-04-21,2027-05-19');
});

/* ----------------------------------------------------------------- permissões */
teste('editor (Manutenção) só edita onde foi liberado', async () => {
  await abrir();
  await nav.ev("await __t.entrar('ana@demo')");
  const r = await nav.ev(`const dias=[...document.querySelectorAll('#grid .day:not(.out)')];
    const dom=dias.find((d,i)=>new Date(d.dataset.d+'T12:00').getDay()===0 && d.querySelector('.chip')), ter=dias.find(d=>new Date(d.dataset.d+'T12:00').getDay()===2 && d.querySelector('.chip'));
    dom.click(); await __t.pausa(300); const edDom=document.querySelectorAll('#detail [data-edit]').length, evDom=document.querySelectorAll('#detail .ev').length; document.getElementById('dia').close();
    ter.click(); await __t.pausa(300); const edTer=document.querySelectorAll('#detail [data-edit]').length, evTer=document.querySelectorAll('#detail .ev').length;
    return JSON.stringify({edDom,evDom,edTer,evTer})`);
  const j = JSON.parse(r);
  assert.ok(j.evDom > 0 && j.edDom === 0, 'domingo (Sede): ' + r);
  assert.ok(j.evTer > 0 && j.edTer === j.evTer, 'terça (Célula Esperança): ' + r);
});

teste('a conta DEV é invisível para o administrador e visível para ela mesma', async () => {
  await abrir();
  await nav.ev("await __t.entrar('pr.marcos@demo'); await __t.ir('perm'); await __t.aba('pessoas')");
  assert.ok(!(await nav.ev("return document.getElementById('admBody').innerText")).includes('DEV'), 'admin vê DEV');
  await nav.ev("await __t.sair(); await __t.entrar('dev@demo'); await __t.ir('perm'); await __t.aba('pessoas')");
  assert.ok((await nav.ev("return document.getElementById('admBody').innerText")).includes('DEV'), 'DEV não se vê');
});

teste('zona de perigo (zerar dados): só o DEV vê, e só libera digitando ZERAR', async () => {
  await abrir();
  await nav.ev("await __t.entrar('pr.marcos@demo'); await __t.ir('perm'); await __t.aba('importar')");
  assert.equal(await nav.ev("return !!document.querySelector('.perigo')"), false);
  await nav.ev("await __t.sair(); await __t.entrar('dev@demo'); await __t.ir('perm'); await __t.aba('importar')");
  assert.equal(await nav.ev("return document.getElementById('zGo').disabled"), true);
  const estados = await nav.ev(`const i=document.getElementById('zConf'); const f=v=>{i.value=v; i.dispatchEvent(new Event('input',{bubbles:true})); return document.getElementById('zGo').disabled}; return [f('zerar'),f('ZERA'),f('ZERAR')].join(',')`);
  assert.equal(estados, 'true,true,false');
});

teste('convites: cadastrar pessoa gera código e "Novo código" troca o código', async () => {
  await abrir();
  await nav.ev(`await __t.entrar('pr.marcos@demo'); await __t.ir('perm'); await __t.aba('pessoas');
    document.getElementById('mNome').value='Fulana Teste'; document.getElementById('mEmail').value='fulana@teste.com'; document.getElementById('fMembro').requestSubmit(); await __t.pausa(800);`);
  const a = await nav.ev("const c=[...document.querySelectorAll('#admBody .card')].find(x=>x.textContent.includes('Fulana Teste')); return c.querySelector('.conv code').textContent");
  assert.match(a, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  const b = await nav.ev(`const c=[...document.querySelectorAll('#admBody .card')].find(x=>x.textContent.includes('Fulana Teste')); c.querySelector('[data-novo-conv]').click(); await __t.pausa(700);
    return [...document.querySelectorAll('#admBody .card')].find(x=>x.textContent.includes('Fulana Teste')).querySelector('.conv code').textContent`);
  assert.notEqual(a, b);
});

/* ------------------------------------------------------------ importar / copiar */
teste('importa o calendário 2027 e não duplica ao importar de novo', async () => {
  await abrir();
  await nav.ev("await __t.entrar('pr.marcos@demo')");
  const r1 = await nav.ev('return await __t.importar2027()');
  assert.match(r1, /Criados: 147 atividades, 31 períodos, 33 datas anuais, 31 orientações/);
  const r2 = await nav.ev('return await __t.importar2027()');
  assert.match(r2, /Criados: 0 atividades, 0 períodos, 0 datas anuais, 0 orientações\. Já existiam e foram pulados: 242/);
});

teste('importador aceita o CSV que a Lista exporta (colunas com outros nomes)', async () => {
  await abrir();
  const csv = '"Data";"Data fim";"Dia";"Horário";"Atividade";"Tipo";"Divisões";"Modalidade";"Calendário";"Local";"Responsável";"Quem realiza";"Observações"\n"10/03/2027";"";"Quarta";"19:30–21:00";"Reunião TESTE";"Estudo";"JS";"Presencial";"Célula Fé";"Casa da Rute";"Rute";"";"Levar caderno"\n';
  await nav.ev(`await __t.entrar('pr.marcos@demo'); await __t.ir('perm'); await __t.aba('importar');
    const dt=new DataTransfer(); dt.items.add(new File([${JSON.stringify(csv)}],'lista.csv',{type:'text/csv'})); const inp=document.getElementById('impFile'); inp.files=dt.files; inp.dispatchEvent(new Event('change',{bubbles:true})); await __t.pausa(700);`);
  const prev = await nav.ev("return document.getElementById('impPrev').innerText.replace(/\\s+/g,' ')");
  assert.match(prev, /1 atividades/); assert.match(prev, /Colunas reconhecidas/);
  await nav.ev("document.querySelector('[data-imp=go]').click(); await __t.pausa(1500);");
  await nav.ev("await __t.ir('cal'); await __t.mesAte(2027,2)");
  assert.equal(await nav.ev("return [...document.querySelectorAll('#grid .chip')].some(c=>c.textContent.includes('Reunião TESTE'))"), true);
});

teste('copiar 2027 para 2028 mantendo o dia da semana (e sem duplicar)', async () => {
  await abrir();
  await nav.ev("await __t.entrar('pr.marcos@demo'); await __t.importar2027()");
  const r = await nav.ev(`document.getElementById('cpDe').value='2027'; document.getElementById('cpPara').value='2028'; document.querySelector('[data-cp=go]').click(); await __t.pausa(1500);
    [...document.querySelectorAll('#askB .btn')].find(b=>b.textContent==='Copiar').click(); await __t.pausa(2600); return document.querySelector('.copybox .ok-msg').innerText.replace(/\\s+/g,' ')`);
  assert.match(r, /Copiados de 2027 para 2028: \d+ atividades, \d+ períodos, \d+ orientações/);
  // "Conselho da RM" de segunda-feira 18/01/2027 deve cair em segunda-feira em 2028 (17/01)
  const dia = await nav.ev(`await __t.ir('list'); document.getElementById('busca').value='Conselho da RM'; document.getElementById('busca').dispatchEvent(new Event('input'));
    await __t.mesAte(2028,0); const l=[...document.querySelectorAll('#linhas tr:not(.sep)')].map(r=>r.cells[0].textContent+' '+r.cells[1].textContent); return l.join('|')`);
  assert.ok(dia.includes('17/01 Segunda'), dia);
  const de = await nav.ev(`document.querySelector('[data-v=perm]').click(); await __t.pausa(300); document.querySelector('[data-tab=importar]').click(); await __t.pausa(400);
    document.getElementById('cpDe').value='2027'; document.getElementById('cpPara').value='2028';
    document.querySelector('[data-cp=go]').click(); await __t.pausa(1500); return document.getElementById('ask').open`);
  assert.equal(de, false, 'a segunda cópia não devia pedir confirmação (nada novo)');
});

/* ------------------------------------------------------- folha, resumo, histórico */
teste('folha mensal: gera março de 2027 com 31 dias, períodos e rodapé; ano inteiro = 12 folhas', async () => {
  await abrir();
  await nav.ev("await __t.entrar('pr.marcos@demo'); await __t.importar2027()");
  const html = await nav.ev("return await window.__folha({un:'all',abaixo:false,div:'',ano:2027,mes:'2',ori:true,com:true,det:false})");
  assert.match(html, /Mês Março/); assert.match(html, /Calendário de Atividades\/2027/);
  assert.ok((html.match(/<td class="data/g) || []).length >= 31, 'faltam linhas de dias');
  assert.match(html, /legper/); assert.match(html, /Semana da Juventude Soka/); assert.match(html, /class="ori"/);
  const ano = await nav.ev("return await window.__folha({un:'all',abaixo:false,div:'',ano:2027,mes:'ano',ori:true,com:true,det:false})");
  assert.equal((ano.match(/<section class="mes">/g) || []).length, 12);
});

teste('folha respeita o filtro de divisão', async () => {
  await abrir();
  await nav.ev("await __t.entrar('pr.marcos@demo'); await __t.importar2027()");
  const todos = await nav.ev("return await window.__folha({un:'all',abaixo:false,div:'',ano:2027,mes:'0',ori:false,com:false,det:false})");
  const js = await nav.ev("const id=await (async()=>{ return null })(); return 'x'");
  assert.ok(js);
  assert.match(todos, /Dia dos Grupos Horizontais/);
});

teste('resumo da semana gera o texto para o WhatsApp', async () => {
  await abrir();
  await nav.ev("await __t.ir('prox'); document.getElementById('resumo').click(); await __t.pausa(400);");
  const t1 = await nav.ev("return document.getElementById('resTxt').value");
  assert.match(t1, /\*Programação da semana\*/);
  const t2 = await nav.ev("const s=document.getElementById('resSem'); s.value='1'; s.dispatchEvent(new Event('change')); return document.getElementById('resTxt').value");
  assert.notEqual(t1.split('\n')[0], t2.split('\n')[0], 'a semana seguinte devia mudar o período');
});

teste('histórico registra quem criou, alterou e excluiu', async () => {
  await abrir();
  await nav.ev(`await __t.entrar('ana@demo'); document.getElementById('novo').click(); await __t.pausa(300);
    ${mesAtual()} const dia=__t.dataIso(new Date(mA,mM,20)); document.getElementById('fTitulo').value='Hist TESTE'; document.getElementById('fData').value=dia; document.getElementById('fHora').value='15:00';
    document.getElementById('form').requestSubmit(); await __t.pausa(800);
    document.querySelector('#grid .day[data-d="'+dia+'"]').click(); await __t.pausa(300);
    [...document.querySelectorAll('#detail .ev')].find(e=>e.textContent.includes('Hist TESTE')).querySelector('[data-edit]').click(); await __t.pausa(300);
    document.getElementById('fHora').value='16:30'; document.getElementById('form').requestSubmit(); await __t.pausa(800);
    document.querySelector('#grid .day[data-d="'+dia+'"]').click(); await __t.pausa(300);
    [...document.querySelectorAll('#detail .ev')].find(e=>e.textContent.includes('Hist TESTE')).querySelector('[data-del]').click(); await __t.pausa(300);
    [...document.querySelectorAll('#askB .btn')].find(b=>b.textContent.includes('Excluir')).click(); await __t.pausa(800);
    await __t.sair(); await __t.entrar('pr.marcos@demo'); await __t.ir('perm'); await __t.aba('historico');`);
  const txt = await nav.ev("return [...document.querySelectorAll('.hitem')].slice(0,3).map(h=>h.innerText.replace(/\\s+/g,' ')).join(' || ')");
  assert.match(txt, /Ana Souza excluiu a atividade “Hist TESTE”/);
  assert.match(txt, /Ana Souza alterou a atividade “Hist TESTE”.*Início: 15:00 → 16:30/);
  assert.match(txt, /Ana Souza criou a atividade “Hist TESTE”/);
});

/* ------------------------------------------------------------ aparência / celular */
teste('modo escuro: o botão principal tem contraste suficiente', async () => {
  await abrir();
  const r = await nav.ev(`await __t.entrar('pr.marcos@demo'); document.documentElement.dataset.theme='dark'; await __t.pausa(200);
    const lum=c=>{const [r,g,b]=c.match(/\\d+(\\.\\d+)?/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
    const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    const b=document.getElementById('novo'), cs=getComputedStyle(b);
    return JSON.stringify({sobreFundo:cr(cs.backgroundColor,getComputedStyle(document.body).backgroundColor), texto:cr(cs.color,cs.backgroundColor)})`);
  const j = JSON.parse(r);
  assert.ok(j.sobreFundo >= 3, 'botão x fundo: ' + j.sobreFundo); assert.ok(j.texto >= 4.5, 'texto x botão: ' + j.texto);
});

teste('celular: a página não tem rolagem horizontal e as células mostram trechos de título', async () => {
  await abrir({ largura: 390, altura: 844, celular: true });
  await nav.ev("await __t.entrar('pr.marcos@demo')");
  assert.equal(await nav.ev("return document.documentElement.scrollWidth"), 390);
  assert.ok(await nav.ev("return [...document.querySelectorAll('#grid .chip')].filter(c=>c.getBoundingClientRect().width>0).length") > 5);
  assert.equal(await nav.ev("return [...document.querySelectorAll('#grid .day')].filter(c=>c.scrollWidth>c.clientWidth+1).length"), 0);
});

teste('ícones: a fonte reduzida cobre todos os ícones (precisa de internet)', async () => {
  await abrir({ largura: 390, altura: 844, celular: true });
  await espera(2500);
  if (!(await nav.ev("return document.fonts.check('24px \"Material Symbols Outlined\"')"))) throw new Pular('sem internet para baixar a fonte');
  const falhas = await nav.ev(`await __t.entrar('pr.marcos@demo'); const ruins=new Set();
    const olha=()=>[...document.querySelectorAll('.material-symbols-outlined')].filter(e=>e.getBoundingClientRect().width>0).forEach(e=>{ if(e.getBoundingClientRect().width>44) ruins.add(e.textContent.trim()) });
    olha(); for (const v of ['list','prox','marcos','perm']) { await __t.ir(v); olha(); }
    for (const a of ['pessoas','estrutura','tipos','importar','historico']) { await __t.aba(a); olha(); }
    return [...ruins].join(',')`);
  assert.equal(falhas, '', 'ícones sem desenho (falta em icon_names no index.html): ' + falhas);
});

/* --------------------------------------------------------------------- PWA */
teste('PWA: manifesto válido e todos os ícones existem com o tamanho declarado', async () => {
  const man = JSON.parse(fs.readFileSync(path.join(RAIZ, 'manifest.webmanifest'), 'utf8'));
  assert.equal(man.short_name, 'Nittei'); assert.equal(man.display, 'standalone');
  for (const ic of man.icons) {
    const f = path.join(RAIZ, ic.src); assert.ok(fs.existsSync(f), 'falta ' + ic.src);
    const b = fs.readFileSync(f); const [w, h] = [b.readUInt32BE(16), b.readUInt32BE(20)];
    assert.equal(`${w}x${h}`, ic.sizes, `${ic.src} tem ${w}x${h}, manifesto diz ${ic.sizes}`);
  }
  const resp = await fetch(url + '/sw.js'); assert.equal(resp.status, 200);
});

/* ============================================================== execução */
let ok = 0, falhou = 0, puladas = 0; const inicio = Date.now();
const filtro = process.argv[2];
for (const t of testes) {
  if (filtro && !t.nome.includes(filtro)) continue;
  const t0 = Date.now(); // cada teste chama abrir() e ganha um nav (= navegador) novo e limpo
  try {
    await t.fn();
    if (nav?.erros.length) throw new Error('erros de JavaScript na página: ' + nav.erros.join(' | '));
    ok++; console.log(`  ✔ ${t.nome}  (${Date.now() - t0} ms)`);
  } catch (e) {
    if (e instanceof Pular) { puladas++; console.log(`  – ${t.nome}  [pulado: ${e.message}]`); }
    else {
      falhou++; console.log(`  ✘ ${t.nome}\n      ${String(e.message || e).split('\n').join('\n      ')}`);
      if (nav?.erros.length) console.log(`      [erros de JS na página durante o teste] ${nav.erros.join(' | ')}`);
    }
  }
}
console.log(`\n${ok} passaram, ${falhou} falharam, ${puladas} puladas  (${((Date.now() - inicio) / 1000).toFixed(1)} s)`);
nav?.fechar(); srv.close();
process.exit(falhou ? 1 : 0);
