/* Entrar, primeiro acesso (convite), nova senha e a janela "Minha conta". */

import { DEMO, cfg } from '../ambiente.js';
import { api } from '../api/index.js';
import { carregarEu } from '../carga.js';
import { U, acesso, filhos } from '../consultas.js';
import { S } from '../estado.js';
import { render } from '../render.js';
import { msgErro, toast } from '../ui.js';
import { $, esc, ic, inf } from '../util.js';

const rotuloPapel = p => p === 'dev' ? 'DEV (manutenção do sistema)' : p === 'admin' ? 'Administrador' : 'Manutenção';

export function contaInfo() {
  const m = S.me;
  let h = `<div class="conta-id">${ic('account_circle')}<div><b>${esc(m ? (m.papel === 'dev' ? 'Conta de manutenção' : m.nome) : 'Sem acesso de edição')}</b><small>${esc(S.sessao.email)}</small></div></div>`;
  if (!m) h += '<p class="conta-p">O seu e-mail ainda não foi liberado para editar. Peça ao administrador para cadastrá-lo em Admin → Pessoas.</p>';
  else {
    h += `<p class="conta-p"><b>Função:</b> ${rotuloPapel(m.papel)}</p>`;
    h += `<p class="conta-p"><b>Pode editar:</b> ${m.papel !== 'editor' ? 'todos os calendários' : m.perms.length ? m.perms.map(p => esc(U(p)?.nome || '?') + (filhos(p).length ? ' (e tudo abaixo)' : '')).join(', ') : 'nenhum calendário liberado ainda'}</p>`;
  }
  $('contaInfo').innerHTML = h;
}

export function abrirLogin(modo = 'entrar', convite = '', aviso = '') {
  const B = $('loginBody');
  if (DEMO) {
    $('loginT').textContent = 'Entrar (demonstração)';
    B.innerHTML = `<p class="hint" style="margin:0;display:block">No app real cada pessoa entra com e-mail e senha. Aqui, escolha uma conta de exemplo.</p><div class="conta">${api.contasDemo().map(u => `<button data-demo="${esc(u.email)}"><b>${esc(u.nome)}</b><span>${esc(acesso(u))}</span></button>`).join('')}</div>`;
    if (!$('login').open) $('login').showModal();
    return;
  }
  const cadastro = cfg.PERMITIR_CADASTRO !== false;
  if (!cadastro && modo === 'criar') modo = 'entrar';
  const tabs = cadastro ? `<div class="tabs"><button type="button" data-lm="entrar" aria-selected="${modo === 'entrar'}">Entrar</button><button type="button" data-lm="criar" aria-selected="${modo === 'criar'}">Primeiro acesso</button></div>` : '<p class="hint" style="margin:0;display:block">Use o e-mail e a senha que o administrador criou para você.</p>';
  if (modo === 'nova') {
    $('loginT').textContent = aviso ? 'Crie a sua nova senha' : 'Nova senha';
    B.innerHTML = `<form id="fLogin" data-modo="nova">${aviso ? `<p class="hint" style="margin:0;display:block">${esc(aviso)}</p>` : ''}<label>Nova senha<input id="lSenha" type="password" required minlength="6" autocomplete="new-password"></label><p class="erro" id="lErro" hidden></p><div class="ok"><button class="btn main">Salvar senha</button></div></form>`;
  } else if (modo === 'esqueci') {
    $('loginT').textContent = 'Recuperar senha';
    B.innerHTML = `<form id="fLogin" data-modo="esqueci"><label>E-mail<input id="lEmail" type="email" required autocomplete="email"></label><p class="erro" id="lErro" hidden></p><p class="ok-msg" id="lOk" hidden></p><div class="ok"><button type="button" class="btn" data-lm="entrar">Voltar</button><button class="btn main">Enviar link</button></div></form>`;
  } else {
    $('loginT').textContent = modo === 'criar' ? 'Primeiro acesso' : 'Entrar';
    B.innerHTML = tabs + `<form id="fLogin" data-modo="${modo}">
      ${modo === 'criar' ? '<p class="hint" style="margin:0;display:block">Use o e-mail que o administrador cadastrou e o código do convite que ele enviou. Você escolhe a sua senha.</p>' : ''}
      <label>E-mail<input id="lEmail" type="email" required autocomplete="email"></label>
      ${modo === 'criar' ? `<label><span class="lt">Código do convite ${inf('login_convite')}</span><input id="lConvite" required autocomplete="off" maxlength="14" value="${esc(convite)}" style="text-transform:uppercase"></label>` : ''}
      <label>Senha<input id="lSenha" type="password" required minlength="6" autocomplete="${modo === 'criar' ? 'new-password' : 'current-password'}"></label>
      <p class="erro" id="lErro" hidden></p><p class="ok-msg" id="lOk" hidden></p>
      ${modo === 'entrar' && !cfg.RECUPERAR_POR_EMAIL ? '<p class="hint" style="margin:0;display:block">Esqueceu a senha? Peça ao administrador para redefinir.</p>' : ''}
      <div class="ok">${modo === 'entrar' && cfg.RECUPERAR_POR_EMAIL ? '<button type="button" class="linkbtn" data-lm="esqueci" style="margin-right:auto">Esqueci a senha</button>' : ''}<button class="btn main">${modo === 'criar' ? 'Criar minha conta' : 'Entrar'}</button></div></form>`;
  }
  if (!$('login').open) $('login').showModal();
}

async function enviarLogin(e) {
  e.preventDefault();
  const modo = e.target.dataset.modo, erro = $('lErro'), okm = $('lOk');
  erro.hidden = true; if (okm) okm.hidden = true;
  const btn = e.target.querySelector('button.main'); btn.disabled = true;
  try {
    const email = $('lEmail')?.value.trim().toLowerCase(), senha = $('lSenha')?.value;
    if (modo === 'entrar') { await api.signIn(email, senha); $('login').close(); toast('Bem-vindo!'); }
    else if (modo === 'criar') {
      const logou = await api.signUp(email, senha, $('lConvite').value.trim());
      if (logou) { $('login').close(); toast('Conta criada.'); }
      else { okm.textContent = 'Conta criada! Confirme seu e-mail pelo link que enviamos e depois entre.'; okm.hidden = false; }
    } else if (modo === 'esqueci') { await api.reset(email); okm.textContent = 'Se este e-mail tiver conta, enviamos um link para criar nova senha.'; okm.hidden = false; }
    else if (modo === 'nova') { await api.novaSenha(senha); $('login').close(); toast('Senha alterada.'); await aposAuth(); }
  } catch (x) { erro.textContent = msgErro(x); erro.hidden = false; }
  btn.disabled = false;
}

export async function aposAuth() {
  await carregarEu();
  S.membrosOk = false;
  render();
  if (S.sessao?.trocar && !DEMO && !$('login').open) abrirLogin('nova', '', 'O administrador redefiniu a sua senha. Crie agora uma senha só sua para continuar.');
}

export function bindLogin() {
  $('loginX').onclick = () => $('login').close();
  $('entrar').onclick = () => abrirLogin('entrar');
  $('conta').onclick = () => { if (S.sessao) { contaInfo(); $('contaDlg').showModal(); } };
  $('contaX').onclick = () => $('contaDlg').close();
  $('trocarSenha').onclick = () => { $('contaDlg').close(); abrirLogin('nova'); };
  $('sair').onclick = async () => { $('contaDlg').close(); await api.signOut(); if (DEMO) await aposAuth(); };
  $('login').addEventListener('click', async e => {
    const lm = e.target.closest('[data-lm]'); if (lm) return abrirLogin(lm.dataset.lm);
    const dm = e.target.closest('[data-demo]');
    if (dm) { await api.entrarDemo(dm.dataset.demo); $('login').close(); await aposAuth(); }
  });
  $('loginBody').addEventListener('submit', enviarLogin);
}
