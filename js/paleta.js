/* Paleta padrão de cores (a mesma em períodos, tipos e divisões) e o seletor de cor. */

/* Paleta padrão de cores (use sempre estas, para o calendário ficar uniforme) */
export const PALETA = [['Azul', '#1f5fbf'], ['Azul-céu', '#0ea5e9'], ['Turquesa', '#0d9488'], ['Verde', '#2e7d32'], ['Lima', '#84cc16'], ['Amarelo', '#ffe600'], ['Dourado', '#f2b300'], ['Âmbar', '#fbbf24'],
  ['Laranja', '#d35400'], ['Vermelho', '#c0392b'], ['Rosa', '#db2777'], ['Roxo', '#7b3fb2'], ['Mostarda', '#8a6d00'], ['Cinza', '#6b7280'], ['Grafite', '#4b5563'], ['Cinza-claro', '#cbd5e1']];

export const corTxt = c => { const n = parseInt(c.slice(1), 16); return ((0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255) > 0.62 ? '#1d1600' : '#fff'; };

function paletaHtml(name, valor) {
  valor = (valor || '').toLowerCase();
  const lista = !valor || PALETA.some(([, c]) => c === valor) ? PALETA : [...PALETA, ['Cor atual (fora da paleta)', valor]];
  const sel = valor || PALETA[0][1];
  return lista.map(([n, c]) => `<label class="pal"><input type="radio" name="${name}" value="${c}" aria-label="${n}" ${c === sel ? 'checked' : ''}><span style="background:${c};--ck:${corTxt(c)}" title="${n}"></span></label>`).join('');
}

export const setPaleta = (el, valor) => { el.innerHTML = paletaHtml(el.id || 'pal', valor); };

export const getPaleta = el => el?.querySelector('input:checked')?.value || PALETA[0][1];
