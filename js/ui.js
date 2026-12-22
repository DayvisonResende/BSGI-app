/* Peças de interface reutilizáveis: avisos, confirmações, mensagens de erro, listas suspensas, download de arquivos e WhatsApp. */

import { $, esc } from './util.js';

export const setOpts = (el, html) => {
  if (el.dataset.sig === html) return;
  const v = el.value; el.innerHTML = html; el.dataset.sig = html;
  if ([...el.options].some(o => o.value === v)) el.value = v;
};

export function msgErro(e) {
  const m = (e && (e.message || e.error_description)) || String(e);
  if (/row-level security|permission denied|violates row/i.test(m)) return 'Você não tem permissão para fazer isso.';
  if (/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/already registered|duplicate key/i.test(m)) return 'Este item já existe.';
  if (/Password should be/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/Email not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link que enviamos e tente de novo.';
  if (/Signups not allowed|signup.*disabled/i.test(m)) return 'Cadastro desativado. Peça ao administrador para criar a sua conta.';
  if (/Database error (saving|creating) new user|Convite inv/i.test(m)) return 'Não foi possível criar a conta. Confira o e-mail e o código do convite (vale 7 dias e só pode ser usado uma vez) ou peça um novo ao administrador.';
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com a internet.';
  if (/foreign key|referenced/i.test(m)) return 'Não dá para apagar: ainda existem itens ligados a isto.';
  if (/ciclo/i.test(m)) return 'Uma unidade não pode ficar dentro dela mesma.';
  if (/does not exist|schema cache|Could not find/i.test(m)) return 'O banco ainda não foi atualizado. Rode o arquivo supabase/schema.sql no SQL Editor do Supabase.';
  return m;
}

export function toast(msg, err) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.textContent = msg;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), err ? 6000 : 3200);
}

/* Confirmação com botões personalizados. Retorna o índice do botão (ou -1). */
export function ask(titulo, msg, botoes) {
  return new Promise(res => {
    $('askT').textContent = titulo;
    $('askM').textContent = msg;
    $('askB').innerHTML = botoes.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${esc(b.t)}</button>`).join('');
    const d = $('ask');
    const fim = v => { d.onclose = null; $('askB').onclick = null; if (d.open) d.close(); res(v); };
    $('askB').onclick = e => { const b = e.target.closest('[data-i]'); if (b) fim(+b.dataset.i); };
    d.onclose = () => fim(-1);
    d.showModal();
  });
}

export function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const anosOpts = sel => { const y = new Date().getFullYear(); let h = ''; for (let i = y - 3; i <= y + 3; i++) h += `<option value="${i}" ${i === sel ? 'selected' : ''}>${i}</option>`; return h; };

/* Fecha o <dialog> quando a pessoa clica no fundo escurecido (fora da janelinha). */
export function fecharPeloFundo(...ids) {
  for (const id of ids) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).close(); });
}

/* Abre uma conversa do WhatsApp com o texto já pronto. */
export function abrirWhatsApp(texto) {
  window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');
}

/* Copia um texto para a área de transferência e avisa se deu certo ou não. */
export async function copiarTexto(texto, msgOk, msgFalha) {
  try { await navigator.clipboard.writeText(texto); toast(msgOk); } catch { toast(msgFalha, true); }
}
