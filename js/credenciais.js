/* Convites e senhas temporárias: códigos aleatórios, mensagens e prazos. */

import { cfg } from './ambiente.js';

/* Código aleatório sem caracteres que se confundem (sem 0/O, 1/I). */
const sorteio = n => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(n))].map(x => A[x % 32]).join(''); };

export const gerarConvite = () => sorteio(8);

export const gerarSenha = () => sorteio(10);

export const expiraEm = () => new Date(Date.now() + 7 * 864e5).toISOString();

export const fmtConvite = c => (c || '').length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : (c || '');

export const conviteAtivo = m => !!m.convite && (!m.expira || new Date(m.expira) > new Date());

const linkConvite = c => location.href.split('#')[0].split('?')[0] + '?convite=' + c;

export const msgConvite = m => `Olá, ${m.nome}! Você foi cadastrado(a) no ${cfg.NOME || 'Nittei'}.\nPara criar a sua conta, abra: ${linkConvite(m.convite)}\nUse este e-mail: ${m.email}\nCódigo do convite: ${fmtConvite(m.convite)} (vale 7 dias).`;
