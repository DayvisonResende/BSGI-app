/* Dados de verdade: Supabase (banco, login e tempo real). Converte entre o formato do banco e o do app. */

import { cfg } from '../ambiente.js';
import { GRUPOS_HIST } from './comum.js';

const dbToApp = r => ({
  id: r.id, un: r.unidade_id, tipo: r.tipo_id, titulo: r.titulo, data: r.data, ate: r.data_fim || null,
  hs: r.hora_status || 'definido', ini: (r.hora_inicio || '').slice(0, 5), fim: (r.hora_fim || '').slice(0, 5),
  local: r.local || '', resp: r.responsavel || '', desc: r.descricao || '', serie: r.serie_id || null,
  modal: r.modalidade || '', real: r.realizacao || '', divs: r.divisoes || []
});

const appToDb = e => ({
  unidade_id: e.un, tipo_id: e.tipo || null, titulo: e.titulo, data: e.data, data_fim: e.ate || null,
  hora_status: e.hs, hora_inicio: e.hs === 'definido' ? e.ini : null, hora_fim: e.hs === 'definido' ? (e.fim || null) : null,
  local: e.local || null, responsavel: e.resp || null, descricao: e.desc || null, serie_id: e.serie || null,
  modalidade: e.modal || null, realizacao: e.real || null, divisoes: e.divs || []
});

const patchDb = p => {
  const m = { un: 'unidade_id', tipo: 'tipo_id', titulo: 'titulo', data: 'data', ate: 'data_fim', hs: 'hora_status', ini: 'hora_inicio', fim: 'hora_fim',
    local: 'local', resp: 'responsavel', desc: 'descricao', modal: 'modalidade', real: 'realizacao', divs: 'divisoes' };
  const o = {};
  for (const k in p) o[m[k]] = (p[k] === '' ? null : p[k]);
  return o;
};

export function sbApi() {
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const ok = r => { if (r.error) throw r.error; return r.data; };
  const ins = (t, o) => sb.from(t).insert(o).then(ok);
  const upd = (t, id, o) => sb.from(t).update(o).eq('id', id).then(ok);
  const del = (t, id) => sb.from(t).delete().eq('id', id).then(ok);
  return {
    demo: false,
    async base() {
      const [un, niv, tipos, divs] = await Promise.all([
        sb.from('unidades').select('*').order('ordem').order('nome').then(ok),
        sb.from('niveis').select('*').order('ordem').order('nome').then(ok),
        sb.from('tipos').select('*').order('ordem').order('nome').then(ok),
        sb.from('divisoes').select('*').order('ordem').order('sigla').then(ok)
      ]);
      return {
        un: un.map(u => ({ id: u.id, nome: u.nome, nivel: u.nivel_id, pai: u.pai_id })),
        niveis: niv.map(n => ({ id: n.id, nome: n.nome })),
        tipos: tipos.map(t => ({ id: t.id, nome: t.nome, cor: t.cor })),
        divs: divs.map(d => ({ id: d.id, sigla: d.sigla, nome: d.nome || '', cor: d.cor }))
      };
    },
    async eventos(de, ate) {
      const out = []; const P = 1000;
      for (let from = 0; ; from += P) {
        const r = ok(await sb.from('atividades').select('*').lte('data', ate).or(`data.gte.${de},data_fim.gte.${de}`).order('data').order('hora_inicio').range(from, from + P - 1));
        out.push(...r);
        if (r.length < P) break;
      }
      return out.map(dbToApp);
    },
    async marcos(de, ate) {
      const [p, c, o] = await Promise.all([
        sb.from('periodos').select('*').lte('data_ini', ate).gte('data_fim', de).order('data_ini').then(ok),
        sb.from('comemorativas').select('*').order('mes').order('dia').then(ok),
        sb.from('orientacoes').select('*').gte('ano', +de.slice(0, 4)).lte('ano', +ate.slice(0, 4)).order('ordem').order('created_at').then(ok)
      ]);
      return {
        periodos: p.map(x => ({ id: x.id, un: x.unidade_id, titulo: x.titulo, cat: x.categoria, ini: x.data_ini, fim: x.data_fim, cor: x.cor })),
        com: c.map(x => ({ id: x.id, un: x.unidade_id, mes: x.mes, dia: x.dia, titulo: x.titulo, cat: x.categoria })),
        ori: o.map(x => ({ id: x.id, un: x.unidade_id, texto: x.texto, ano: x.ano, mi: x.mes_ini, mf: x.mes_fim }))
      };
    },
    async session() { const { data } = await sb.auth.getSession(); return data.session ? { email: data.session.user.email.toLowerCase(), trocar: !!data.session.user.user_metadata?.trocar_senha } : null; },
    onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s ? { email: s.user.email.toLowerCase() } : null)); },
    async signIn(email, senha) { ok(await sb.auth.signInWithPassword({ email, password: senha })); },
    async signUp(email, senha, convite) {
      const d = ok(await sb.auth.signUp({ email, password: senha, options: { data: { convite }, emailRedirectTo: location.href.split('#')[0] } }));
      return !!d.session;
    },
    async reset(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })); },
    async novaSenha(senha) { ok(await sb.auth.updateUser({ password: senha, data: { trocar_senha: false } })); },
    async redefinirSenha(email, senha) { ok(await sb.rpc('redefinir_senha', { alvo: email, nova: senha })); },
    async signOut() { await sb.auth.signOut(); },
    async eu(email) {
      const m = ok(await sb.from('membros').select('*').eq('email', email).maybeSingle());
      if (!m) return null;
      const p = ok(await sb.from('permissoes').select('unidade_id').eq('email', email));
      return { email, nome: m.nome, papel: m.papel, perms: p.map(x => x.unidade_id) };
    },
    async backup() {
      const out = { app: 'Nittei', versao: 1, gerado_em: new Date().toISOString() };
      for (const t of ['niveis', 'unidades', 'tipos', 'divisoes', 'atividades', 'periodos', 'comemorativas', 'orientacoes']) {
        const rows = [];
        for (let f = 0; ; f += 1000) { const r = ok(await sb.from(t).select('*').range(f, f + 999)); rows.push(...r); if (r.length < 1000) break; }
        out[t] = rows;
      }
      return out;
    },
    async historico({ de = 0, n = 50, grupo = 'todos' } = {}) {
      let q = sb.from('historico').select('*').order('criado_em', { ascending: false }).order('id', { ascending: false }).range(de, de + n - 1);
      const g = GRUPOS_HIST[grupo]; if (g) q = q.in('tabela', g);
      return ok(await q);
    },
    async zerar(escopo, confirmacao) { ok(await sb.rpc('zerar_dados', { escopo, confirmacao })); },
    async inserir(lista) { ok(await sb.from('atividades').insert(lista.map(appToDb))); },
    async atualizar(id, p) { ok(await sb.from('atividades').update(patchDb(p)).eq('id', id)); },
    async atualizarSerie(serie, desde, p) { ok(await sb.from('atividades').update(patchDb(p)).eq('serie_id', serie).gte('data', desde)); },
    async apagar(id) { ok(await sb.from('atividades').delete().eq('id', id)); },
    async apagarSerie(serie, desde) { ok(await sb.from('atividades').delete().eq('serie_id', serie).gte('data', desde)); },
    async membros() {
      const [m, p, c] = await Promise.all([sb.from('membros').select('*').order('nome').then(ok), sb.from('permissoes').select('*').then(ok), sb.rpc('membros_com_conta').then(ok)]);
      const contas = new Set((c || []).map(x => typeof x === 'string' ? x : Object.values(x)[0]));
      return m.map(x => ({ email: x.email, nome: x.nome, papel: x.papel, perms: p.filter(y => y.email === x.email).map(y => y.unidade_id), conta: contas.has(x.email), convite: x.convite || null, expira: x.convite_expira || null }));
    },
    async addMembro(email, nome, papel, convite, expira) { ok(await sb.from('membros').insert({ email, nome, papel, convite, convite_expira: expira })); },
    async novoConvite(email, convite, expira) { ok(await sb.from('membros').update({ convite, convite_expira: expira }).eq('email', email)); },
    async setPapel(email, papel) { ok(await sb.from('membros').update({ papel }).eq('email', email)); },
    async delMembro(email) { ok(await sb.from('membros').delete().eq('email', email)); },
    async setPerm(email, unidade, on) {
      if (on) ok(await sb.from('permissoes').upsert({ email, unidade_id: unidade }));
      else ok(await sb.from('permissoes').delete().eq('email', email).eq('unidade_id', unidade));
    },
    addUn: (nome, nivel, pai) => ins('unidades', { nome, nivel_id: nivel || null, pai_id: pai || null }),
    updUn: (id, o) => upd('unidades', id, { nome: o.nome, nivel_id: o.nivel || null, pai_id: o.pai || null }),
    delUn: id => del('unidades', id),
    addNivel: (nome, ordem) => ins('niveis', { nome, ordem }),
    renNivel: (id, nome) => upd('niveis', id, { nome }),
    delNivel: id => del('niveis', id),
    addDiv: (sigla, nome, cor) => ins('divisoes', { sigla, nome: nome || null, cor }),
    updDiv: (id, sigla, nome, cor) => upd('divisoes', id, { sigla, nome: nome || null, cor }),
    delDiv: id => del('divisoes', id),
    addTipo: (nome, cor) => ins('tipos', { nome, cor }),
    updTipo: (id, nome, cor) => upd('tipos', id, { nome, cor }),
    delTipo: id => del('tipos', id),
    inserirPeriodos: l => ins('periodos', l.map(p => ({ unidade_id: p.un, titulo: p.titulo, categoria: p.cat, data_ini: p.ini, data_fim: p.fim, cor: p.cor }))),
    inserirComs: l => ins('comemorativas', l.map(c => ({ unidade_id: c.un, mes: c.mes, dia: c.dia, titulo: c.titulo, categoria: c.cat }))),
    inserirOris: l => ins('orientacoes', l.map(o => ({ unidade_id: o.un, texto: o.texto, ano: o.ano, mes_ini: o.mi, mes_fim: o.mf }))),
    addPeriodo: p => ins('periodos', { unidade_id: p.un, titulo: p.titulo, categoria: p.cat, data_ini: p.ini, data_fim: p.fim, cor: p.cor }),
    updPeriodo: (id, p) => upd('periodos', id, { unidade_id: p.un, titulo: p.titulo, categoria: p.cat, data_ini: p.ini, data_fim: p.fim, cor: p.cor }),
    delPeriodo: id => del('periodos', id),
    addCom: c => ins('comemorativas', { unidade_id: c.un, mes: c.mes, dia: c.dia, titulo: c.titulo, categoria: c.cat }),
    updCom: (id, c) => upd('comemorativas', id, { unidade_id: c.un, mes: c.mes, dia: c.dia, titulo: c.titulo, categoria: c.cat }),
    delCom: id => del('comemorativas', id),
    addOri: o => ins('orientacoes', { unidade_id: o.un, texto: o.texto, ano: o.ano, mes_ini: o.mi, mes_fim: o.mf }),
    updOri: (id, o) => upd('orientacoes', id, { unidade_id: o.un, texto: o.texto, mes_ini: o.mi, mes_fim: o.mf }),
    delOri: id => del('orientacoes', id),
    assinar(cb) {
      let t;
      const f = () => { clearTimeout(t); t = setTimeout(cb, 400); };
      let ch = sb.channel('agenda');
      for (const tb of ['atividades', 'unidades', 'niveis', 'tipos', 'divisoes', 'periodos', 'comemorativas', 'orientacoes'])
        ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: tb }, f);
      ch.subscribe();
    }
  };
}
