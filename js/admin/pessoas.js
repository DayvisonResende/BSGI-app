/* Administração › Pessoas e permissões (convites, funções, redefinir senha). */

import { acao } from './comum.js';
import { DEMO, cfg } from '../ambiente.js';
import { api } from '../api/index.js';
import { U, ancestrais, arvore, descendentes, nomeNivel } from '../consultas.js';
import { conviteAtivo, expiraEm, fmtConvite, gerarConvite, gerarSenha, msgConvite } from '../credenciais.js';
import { S } from '../estado.js';
import { abrirWhatsApp, ask, copiarTexto, msgErro, toast } from '../ui.js';
import { $, esc, ic, inf } from '../util.js';

/* Aba "Pessoas e permissões". */
export async function abaPessoas(B) {
  if (!S.membrosOk) { B.innerHTML = '<p class="empty">Carregando…</p>'; try { S.membros = await api.membros(); S.membrosOk = true; } catch (e) { B.innerHTML = `<p class="erro">${esc(msgErro(e))}</p>`; return; } if (S.view !== 'perm' || S.admTab !== 'pessoas') return; }
  const arv = arvore();
  const statusConta = m => m.conta ? `<div class="conv ok">${ic('check_circle')} Conta ativa<button class="btn" data-reset="${esc(m.email)}">${ic('lock_reset')} Redefinir senha</button></div>`
    : conviteAtivo(m) ? `<div class="conv"><b>${ic('hourglass_top')} Aguardando cadastro</b><div>Código: <code>${esc(fmtConvite(m.convite))}</code></div><div class="rowbtns2"><button class="btn" data-cp-conv="${esc(m.email)}">${ic('content_copy')} Copiar convite</button><button class="btn" data-wa-conv="${esc(m.email)}">${ic('share')} WhatsApp</button><button class="btn" data-novo-conv="${esc(m.email)}">Novo código</button></div></div>`
    : `<div class="conv">${ic('schedule')} Sem conta · convite vencido <button class="btn" data-novo-conv="${esc(m.email)}">Gerar novo convite</button></div>`;
  B.innerHTML = `<p class="hint" style="display:block">${inf('a_funcoes')} Marcar uma unidade dá acesso a ela e a tudo que está abaixo dela. ${DEMO ? '' : 'Depois de cadastrar, envie o <b>convite</b> à pessoa: ela cria a própria senha e entra com o mesmo e-mail.'}</p>
  <div class="cards">${S.membros.map(m => {
    const eleMesmo = m.email === S.sessao?.email;
    const ck = ({ u, prof }) => {
      const herdado = ancestrais(u.id).slice(1).some(a => m.perms.includes(a));
      return `<label class="ck" style="padding-left:${prof * 22}px"><input type="checkbox" data-pm="${esc(m.email)}" data-un="${u.id}" ${m.perms.includes(u.id) || herdado ? 'checked' : ''} ${herdado ? 'disabled' : ''}><span>${esc(u.nome)}${nomeNivel(u) ? ` <small>${esc(nomeNivel(u))}</small>` : ''}</span></label>`;
    };
    return `<div class="card"><div class="top"><div><b>${esc(m.nome)}</b><div class="hint" style="margin:0">${esc(m.email)}</div></div>
      ${eleMesmo ? '<span class="tag">Você</span>' : `<button class="rm" data-rm="${esc(m.email)}">Remover</button>`}</div>
      <div class="dist"><label class="ck dis">Função:&nbsp;<select data-papel="${esc(m.email)}" ${eleMesmo ? 'disabled' : ''}><option value="editor" ${m.papel === 'editor' ? 'selected' : ''}>Manutenção</option><option value="admin" ${m.papel === 'admin' ? 'selected' : ''}>Administrador</option>${m.papel === 'dev' ? '<option value="dev" selected>DEV</option>' : ''}</select></label></div>
      ${eleMesmo ? '' : statusConta(m)}
      ${m.papel !== 'editor' ? '<p class="hint" style="margin-top:10px;display:block">Edita todos os calendários.</p>' : `<div class="dist">${arv.map(ck).join('') || '<p class="empty">Crie unidades na aba Estrutura.</p>'}</div>`}
    </div>`;
  }).join('') || '<p class="empty">Nenhuma pessoa cadastrada.</p>'}</div>
  <h3>Adicionar pessoa ${inf('a_convite')}</h3>
  <form class="row" id="fMembro"><input id="mNome" required placeholder="Nome" maxlength="80"><input id="mEmail" type="email" required placeholder="E-mail" maxlength="120"><select id="mPapel" aria-label="Função"><option value="editor">Manutenção (edita o que for liberado)</option><option value="admin">Administrador (tudo, cria contas)</option></select><button class="btn main">Adicionar e gerar convite</button></form>`;
}

function msgSenha(m, senha) { return `Olá, ${m.nome}! A sua senha do ${cfg.NOME || 'Nittei'} foi redefinida.\nEntre com o e-mail ${m.email} e esta senha temporária: ${senha}\nO app vai pedir para você criar uma senha nova.`; }

function mostrarSenha(m, senha) {
  S.senhaTmp = { m, senha };
  $('senhaT').textContent = `Senha temporária de ${m.nome}`;
  $('senhaV').textContent = senha;
  $('senhaDlg').showModal();
}

export function bindPessoas() {
  $('senhaOk').onclick = () => { S.senhaTmp = null; $('senhaDlg').close(); };
  $('senhaCp').onclick = () => { const t = S.senhaTmp; if (t) copiarTexto(msgSenha(t.m, t.senha), 'Mensagem copiada.', 'Não foi possível copiar. Use o WhatsApp.'); };
  $('senhaWa').onclick = () => { const t = S.senhaTmp; if (t) abrirWhatsApp(msgSenha(t.m, t.senha)); };
  $('permView').addEventListener('click', async e => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { const m = S.membros.find(x => x.email === rm.dataset.rm); if ((await ask('Remover pessoa', `Remover ${m?.nome || ''}? Ela perde o acesso de edição.`, [{ t: 'Remover', cls: 'bad' }, { t: 'Cancelar' }])) === 0) acao(() => api.delMembro(rm.dataset.rm), 'Pessoa removida.', { membros: true, base: false }); return; }
    const rs = e.target.closest('[data-reset]');
    if (rs) {
      const m = S.membros.find(x => x.email === rs.dataset.reset); if (!m) return;
      if ((await ask('Redefinir senha', `Criar uma senha temporária para ${m.nome}? A senha atual deixa de funcionar e ela será desconectada. No próximo acesso o app pede para criar uma nova senha.`, [{ t: 'Redefinir', cls: 'bad' }, { t: 'Cancelar' }])) !== 0) return;
      const senha = gerarSenha();
      try { await api.redefinirSenha(m.email, senha); mostrarSenha(m, senha); } catch (x) { toast(msgErro(x), true); }
      return;
    }
    const cp = e.target.closest('[data-cp-conv]');
    if (cp) { const m = S.membros.find(x => x.email === cp.dataset.cpConv); if (m) await copiarTexto(msgConvite(m), 'Convite copiado. Cole no WhatsApp ou e-mail.', 'Não foi possível copiar. Use o botão WhatsApp.'); return; }
    const wa = e.target.closest('[data-wa-conv]');
    if (wa) { const m = S.membros.find(x => x.email === wa.dataset.waConv); if (m) abrirWhatsApp(msgConvite(m)); return; }
    const nc = e.target.closest('[data-novo-conv]');
    if (nc) { acao(() => api.novoConvite(nc.dataset.novoConv, gerarConvite(), expiraEm()), 'Novo convite gerado.', { membros: true, base: false }); return; }
  });
  $('permView').addEventListener('change', e => {
  const c = e.target;
    if (c.dataset.pm) {
      const m = S.membros.find(x => x.email === c.dataset.pm), un = U(c.dataset.un);
      acao(async () => {
        await api.setPerm(m.email, un.id, c.checked);
        if (c.checked) for (const f of descendentes(un.id)) if (m.perms.includes(f)) await api.setPerm(m.email, f, false);
      }, null, { membros: true, base: false });
    } else if (c.dataset.papel) acao(() => api.setPapel(c.dataset.papel, c.value), 'Função alterada.', { membros: true, base: false });
  });
  $('permView').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.id, v = id => $(id)?.value.trim();
    if (f === 'fMembro') acao(() => api.addMembro(v('mEmail').toLowerCase(), v('mNome'), $('mPapel').value, gerarConvite(), expiraEm()), 'Pessoa adicionada. Envie o convite a ela.', { membros: true, base: false });
  });
}
