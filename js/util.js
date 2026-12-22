/* Utilidades sem dependência do resto do app: nomes de meses e dias, datas em texto (AAAA-MM-DD), escape de HTML,
   atalhos de DOM, ids e armazenamento local. */

export const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

export const MES3 = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

export const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

export const DIAS_LONGO = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];

export const MODAL = { presencial: 'Presencial', online: 'Online', hibrido: 'Presencial e online' };

export const pad = n => String(n).padStart(2, '0');

export const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

export const parse = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };

export const addDias = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return key(d); };

export const difDias = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

export const fmtBR = s => s.split('-').reverse().join('/');

export const fmtCurto = s => { const [, m, d] = s.split('-'); return d + '/' + m; };

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const $ = i => document.getElementById(i);

export const ic = n => `<span class="material-symbols-outlined" aria-hidden="true">${n}</span>`;

export const inf = k => `<button type="button" class="info" data-ajuda="${k}" aria-label="O que é isto?" title="O que é isto?">${ic('info')}</button>`;

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now() + Math.random().toString(16).slice(2));

export const hojeK = () => key(new Date());

export const hh = h => (h || '').replace(':00', 'h').replace(':', 'h');

export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
