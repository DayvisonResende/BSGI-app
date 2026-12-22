/* Tema claro/escuro. */

import { $, store } from './util.js';

/* Aplica o tema (claro/escuro) que a pessoa escolheu da última vez. */
export function aplicarTemaSalvo() {
  const tema = store.get('agenda-tema', null);
  if (tema) document.documentElement.dataset.theme = tema;
}

export function bindTema() {
  $('tema').onclick = () => {
    const atual = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
    const novo = atual === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = novo; store.set('agenda-tema', novo);
  };
}
