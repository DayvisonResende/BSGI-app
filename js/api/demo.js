/* Modo demonstração: a mesma interface do Supabase, com os dados guardados só neste navegador (localStorage). */

import { GRUPOS_HIST } from './comum.js';
import { fimDe } from '../dominio.js';
import { addDias, key, store, uid } from '../util.js';

/* Modo demonstração: mesma interface, dados no navegador */
export function demoApi() {
  const K = 'agenda-demo-v4';
  const exemplo = () => {
    const un = [
      { id: 'sede', nome: 'Sede', nivel: 'n0', pai: null },
      { id: 'd1', nome: 'Distrito Norte', nivel: 'n1', pai: 'sede' },
      { id: 'c1', nome: 'Célula Esperança', nivel: 'n2', pai: 'd1' },
      { id: 'c2', nome: 'Célula Vida Nova', nivel: 'n2', pai: 'd1' },
      { id: 'd2', nome: 'Distrito Sul', nivel: 'n1', pai: 'sede' },
      { id: 'c3', nome: 'Célula Fé', nivel: 'n2', pai: 'd2' },
      { id: 'c4', nome: 'Célula Graça', nivel: 'n2', pai: 'd2' }
    ];
    const niveis = [{ id: 'n0', nome: 'Sede' }, { id: 'n1', nome: 'Distrito' }, { id: 'n2', nome: 'Célula' }];
    const tipos = [
      { id: 'culto', nome: 'Celebração', cor: '#1f5fbf' }, { id: 'oracao', nome: 'Oração', cor: '#7b3fb2' },
      { id: 'estudo', nome: 'Estudo', cor: '#2e7d32' }, { id: 'jovens', nome: 'Jovens', cor: '#d35400' },
      { id: 'social', nome: 'Ação social', cor: '#c0392b' }, { id: 'festa', nome: 'Festa / Evento', cor: '#8a6d00' },
      { id: 'reuniao', nome: 'Reunião', cor: '#4b5563' }
    ];
    const divs = [{ id: 'dv1', sigla: 'DF', nome: 'Divisão Feminina', cor: '#c2185b' }, { id: 'dv2', sigla: 'DS', nome: 'Divisão dos Senhores', cor: '#1565c0' }, { id: 'dv3', sigla: 'JS', nome: 'Juventude', cor: '#ef6c00' }];
    const membros = [
      { email: 'pr.marcos@demo', nome: 'Pr. Marcos', papel: 'admin', perms: [] },
      { email: 'ana@demo', nome: 'Ana Souza', papel: 'editor', perms: ['c1'] },
      { email: 'joao@demo', nome: 'João Pereira', papel: 'editor', perms: ['d1'] },
      { email: 'dev@demo', nome: 'Conta DEV (demonstração)', papel: 'dev', perms: [] }
    ];
    const ev = [];
    const add = (un, data, ini, titulo, tipo, local, resp, fim = '', extra = {}) => ev.push({ id: uid(), un, data, ate: null, hs: ini ? 'definido' : 'dia_inteiro', ini: ini || '', fim, titulo, tipo, local, resp, desc: '', serie: null, modal: '', real: '', divs: [], ...extra });
    const t = new Date(), a = new Date(t.getFullYear(), t.getMonth() - 1, 1), b = new Date(t.getFullYear(), t.getMonth() + 4, 0);
    const cel = { c1: [2, 'Casa da família Souza', 'Ana Souza'], c2: [3, 'Casa do irmão Tiago', 'Tiago Alves'], c3: [4, 'Casa da irmã Rute', 'Rute Melo'], c4: [5, 'Casa da família Lima', 'Carla Lima'] };
    for (const d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
      const k = key(d), w = d.getDay(), n = d.getDate();
      if (w === 0) { add('sede', k, '09:00', 'Celebração da manhã', 'culto', 'Templo principal', 'Pe. Antônio', '10:30'); add('sede', k, '19:00', 'Celebração da noite', 'culto', 'Templo principal', 'Pr. Marcos', '20:30'); }
      if (w === 0 && n >= 15 && n <= 21) add('sede', k, '', 'Dia dos Grupos Horizontais', 'reuniao', '', '');
      if (w === 3) add('sede', k, '19:30', 'Grupo de oração', 'oracao', 'Capela', 'Dona Cida', '', { divs: ['dv1'] });
      if (w === 6) add('sede', k, '17:00', 'Encontro de jovens', 'jovens', 'Salão de festas', 'Júlia e Rafael', '', { divs: ['dv3'] });
      for (const [c, [wd, loc, r]] of Object.entries(cel)) if (w === wd) add(c, k, '20:00', 'Reunião da célula', 'estudo', loc, r);
      if (w === 6 && n <= 7) add('d1', k, '08:30', 'Distribuição de cestas básicas', 'social', 'Pátio do Distrito Norte', 'João Pereira');
      if (w === 1 && n <= 7) add('d1', k, '19:30', 'Reunião de líderes do distrito', 'reuniao', 'Sala 1', 'João Pereira', '', { modal: 'online' });
    }
    const r = new Date(t.getFullYear(), t.getMonth() + 1, 19);
    add('d2', key(r), '', 'Retiro do Distrito Sul', 'jovens', 'Chácara Esperança', 'Carla Lima', '', { ate: addDias(key(r), 2), hs: 'dia_inteiro' });
    add('sede', key(new Date(t.getFullYear(), t.getMonth(), Math.min(t.getDate() + 3, 28))), '', 'Gongyokai (horário a definir)', 'oracao', 'Templo principal', 'Pr. Marcos', '', { hs: 'a_definir' });
    const y = t.getFullYear();
    const periodos = [
      { id: uid(), un: null, titulo: 'Semana da Juventude Soka', cat: 'periodo', ini: key(new Date(y, t.getMonth() + 1, 10)), fim: key(new Date(y, t.getMonth() + 1, 16)), cor: '#fbbf24' },
      { id: uid(), un: 'd1', titulo: 'Semana de organização de base', cat: 'periodo', ini: key(new Date(y, t.getMonth() + 1, 17)), fim: key(new Date(y, t.getMonth() + 1, 23)), cor: '#cbd5e1' },
      { id: uid(), un: null, titulo: 'Recesso de atividades', cat: 'periodo', ini: key(new Date(y, 11, 20)), fim: key(new Date(y, 11, 31)), cor: '#ffe600' }
    ];
    const com = [
      [1, 1, 'Confraternização Universal', 'feriado'], [4, 21, 'Dia do Tiradentes / Dia da Família', 'feriado'], [5, 1, 'Dia do Trabalho / Dia da Família', 'feriado'],
      [9, 7, 'Dia da Independência do Brasil / Dia da Família', 'feriado'], [10, 12, 'Dia da Nossa Sra. Aparecida / Dia da Família', 'feriado'],
      [11, 2, 'Dia de Finados / Dia da Família', 'feriado'], [11, 15, 'Dia da Proclamação da República / Dia da Família', 'feriado'], [12, 25, 'Natal', 'feriado'],
      [t.getMonth() + 1, Math.min(t.getDate() + 5, 28), 'Fundação da comunidade (exemplo)', 'comemorativa']
    ].map(([mes, dia, titulo, cat]) => ({ id: uid(), un: null, mes, dia, titulo, cat }));
    const ori = [
      { id: uid(), un: null, texto: 'Realizar reunião para convidados e agendar entrevista', ano: y, mi: 1, mf: 12 },
      { id: uid(), un: 'd1', texto: 'Movimento de visitas no distrito', ano: y, mi: Math.max(1, t.getMonth() + 1 - 1), mf: Math.min(12, t.getMonth() + 1 + 1) }
    ];
    return { un, niveis, tipos, divs, membros, ev, periodos, com, ori, sessao: null };
  };
  let D = store.get(K, null) || exemplo();
  const save = () => store.set(K, D);
  const cp = x => JSON.parse(JSON.stringify(x));
  const em = e => D.membros.find(m => m.email === e);
  const COL = { un: 'unidade_id', tipo: 'tipo_id', ini: 'hora_inicio', fim: 'hora_fim', ate: 'data_fim', hs: 'hora_status', resp: 'responsavel', desc: 'descricao', modal: 'modalidade', real: 'realizacao', divs: 'divisoes' };
  const logD = (tabela, acao, titulo, extra = {}) => {
    const eu_ = em(D.sessao); D.hist = D.hist || [];
    D.hist.unshift({ id: uid(), criado_em: new Date().toISOString(), quem: eu_?.papel === 'dev' ? 'Manutenção do sistema' : (eu_?.nome || 'Sistema'), tabela, acao, titulo, unidade_nome: null, data_ref: null, mudancas: null, ...extra });
    D.hist = D.hist.slice(0, 300);
  };
  return {
    demo: true,
    async base() { return cp({ un: D.un, niveis: D.niveis, tipos: D.tipos, divs: D.divs }); },
    async eventos(de, ate) { return cp(D.ev.filter(e => e.data <= ate && fimDe(e) >= de)); },
    async marcos(de, ate) {
      return cp({ periodos: D.periodos.filter(p => p.ini <= ate && p.fim >= de), com: D.com, ori: D.ori.filter(o => o.ano >= +de.slice(0, 4) && o.ano <= +ate.slice(0, 4)) });
    },
    async session() { return D.sessao ? { email: D.sessao } : null; },
    async redefinirSenha() {},
    onAuth() {},
    contasDemo() { return cp(D.membros); },
    async entrarDemo(email) { D.sessao = email; save(); },
    async signOut() { D.sessao = null; save(); },
    async eu(email) { const m = em(email); return m ? cp(m) : null; },
    async backup() { return cp({ app: 'Nittei (demo)', versao: 1, gerado_em: new Date().toISOString(), niveis: D.niveis, unidades: D.un, tipos: D.tipos, divisoes: D.divs, atividades: D.ev, periodos: D.periodos, comemorativas: D.com, orientacoes: D.ori }); },
    async zerar(escopo, conf) {
      if (em(D.sessao)?.papel !== 'dev') throw new Error('Apenas a conta DEV pode zerar os dados.');
      if (conf !== 'ZERAR') throw new Error('Confirmação inválida.');
      D.ev = []; D.periodos = []; D.com = []; D.ori = [];
      logD('sistema', 'ZERAR', escopo === 'tudo' ? 'Todos os dados foram apagados' : 'O conteúdo do calendário foi apagado');
      if (escopo === 'tudo') { D.un = []; D.niveis = []; D.tipos = []; D.divs = []; D.membros.forEach(m => { m.perms = []; }); }
      save();
    },
    async inserir(l) { D.ev.push(...cp(l)); l.slice(0, 20).forEach(e => logD('atividades', 'INSERT', e.titulo, { unidade_nome: D.un.find(u => u.id === e.un)?.nome, data_ref: e.data })); save(); },
    async historico({ de = 0, n = 50, grupo = 'todos' } = {}) { const g = GRUPOS_HIST[grupo]; return cp((D.hist || []).filter(h => !g || g.includes(h.tabela)).slice(de, de + n)); },
    async atualizar(id, p) {
      const e = D.ev.find(x => x.id === id);
      if (e) {
        const mud = {}; for (const k in p) if (JSON.stringify(e[k]) !== JSON.stringify(p[k])) mud[COL[k] || k] = [e[k] ?? null, p[k] ?? null];
        Object.assign(e, cp(p));
        if (Object.keys(mud).length) logD('atividades', 'UPDATE', e.titulo, { unidade_nome: D.un.find(u => u.id === e.un)?.nome, data_ref: e.data, mudancas: mud });
      }
      save();
    },
    async atualizarSerie(s, desde, p) { D.ev.filter(e => e.serie === s && e.data >= desde).forEach(e => Object.assign(e, cp(p))); save(); },
    async apagar(id) { const e = D.ev.find(x => x.id === id); if (e) logD('atividades', 'DELETE', e.titulo, { unidade_nome: D.un.find(u => u.id === e.un)?.nome, data_ref: e.data }); D.ev = D.ev.filter(e => e.id !== id); save(); },
    async apagarSerie(s, desde) { D.ev = D.ev.filter(e => !(e.serie === s && e.data >= desde)); save(); },
    async membros() { const eu_ = em(D.sessao); return cp(D.membros.filter(m => m.papel !== 'dev' || eu_?.papel === 'dev')).map(m => ({ ...m, conta: !m.convite, expira: m.expira || null })); },
    async addMembro(email, nome, papel, convite, expira) { if (em(email)) throw new Error('duplicate key'); D.membros.push({ email, nome, papel, perms: [], convite, expira }); save(); },
    async novoConvite(email, convite, expira) { Object.assign(em(email), { convite, expira }); save(); },
    async setPapel(email, papel) { em(email).papel = papel; save(); },
    async delMembro(email) { D.membros = D.membros.filter(m => m.email !== email); save(); },
    async setPerm(email, un, on) { const m = em(email); m.perms = m.perms.filter(p => p !== un); if (on) m.perms.push(un); save(); },
    async addUn(nome, nivel, pai) { D.un.push({ id: uid(), nome, nivel: nivel || null, pai: pai || null }); save(); },
    async updUn(id, o) {
      let p = o.pai || null;
      while (p) { if (p === id) throw new Error('ciclo'); p = D.un.find(u => u.id === p)?.pai; }
      Object.assign(D.un.find(u => u.id === id), { nome: o.nome, nivel: o.nivel || null, pai: o.pai || null }); save();
    },
    async delUn(id) {
      if (D.un.some(u => u.pai === id)) throw new Error('foreign key');
      D.un = D.un.filter(u => u.id !== id); D.ev = D.ev.filter(e => e.un !== id);
      D.periodos = D.periodos.filter(p => p.un !== id); D.com = D.com.filter(c => c.un !== id); D.ori = D.ori.filter(o => o.un !== id);
      D.membros.forEach(m => m.perms = m.perms.filter(p => p !== id)); save();
    },
    async addNivel(nome) { D.niveis.push({ id: uid(), nome }); save(); },
    async renNivel(id, nome) { D.niveis.find(n => n.id === id).nome = nome; save(); },
    async delNivel(id) { D.niveis = D.niveis.filter(n => n.id !== id); D.un.forEach(u => { if (u.nivel === id) u.nivel = null; }); save(); },
    async addDiv(sigla, nome, cor) { D.divs.push({ id: uid(), sigla, nome: nome || '', cor }); save(); },
    async updDiv(id, sigla, nome, cor) { Object.assign(D.divs.find(d => d.id === id), { sigla, nome: nome || '', cor }); save(); },
    async delDiv(id) { D.divs = D.divs.filter(d => d.id !== id); D.ev.forEach(e => e.divs = e.divs.filter(x => x !== id)); save(); },
    async addTipo(nome, cor) { D.tipos.push({ id: uid(), nome, cor }); save(); },
    async updTipo(id, nome, cor) { Object.assign(D.tipos.find(t => t.id === id), { nome, cor }); save(); },
    async delTipo(id) { D.tipos = D.tipos.filter(t => t.id !== id); D.ev.forEach(e => { if (e.tipo === id) e.tipo = null; }); save(); },
    async inserirPeriodos(l) { l.forEach(p => D.periodos.push({ id: uid(), ...cp(p) })); save(); },
    async inserirComs(l) { l.forEach(c => D.com.push({ id: uid(), ...cp(c) })); save(); },
    async inserirOris(l) { l.forEach(o => D.ori.push({ id: uid(), ...cp(o) })); save(); },
    async addPeriodo(p) { D.periodos.push({ id: uid(), ...cp(p) }); save(); },
    async updPeriodo(id, p) { Object.assign(D.periodos.find(x => x.id === id), cp(p)); save(); },
    async delPeriodo(id) { D.periodos = D.periodos.filter(x => x.id !== id); save(); },
    async addCom(c) { D.com.push({ id: uid(), ...cp(c) }); save(); },
    async updCom(id, c) { Object.assign(D.com.find(x => x.id === id), cp(c)); save(); },
    async delCom(id) { D.com = D.com.filter(x => x.id !== id); save(); },
    async addOri(o) { D.ori.push({ id: uid(), ...cp(o) }); save(); },
    async updOri(id, o) { Object.assign(D.ori.find(x => x.id === id), cp(o)); save(); },
    async delOri(id) { D.ori = D.ori.filter(x => x.id !== id); save(); },
    assinar() {}
  };
}
