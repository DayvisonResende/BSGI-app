/* Aplicativo instalável (PWA): service worker e botão "Instalar". */

import { abrirAjuda } from './ajuda.js';
import { DEMO } from './ambiente.js';
import { toast } from './ui.js';
import { $ } from './util.js';

/* Registra o service worker (cache para funcionar como aplicativo). Não roda em modo demonstração. */
export function registrarServiceWorker() {
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !DEMO) navigator.serviceWorker.register('sw.js').catch(() => {});
}

export function bindPwa() {
  let promptInstalar = null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; $('instalar').hidden = false; });
  addEventListener('appinstalled', () => { promptInstalar = null; $('instalar').hidden = true; toast('Nittei instalado.'); });
  if (ios && !standalone) $('instalar').hidden = false;
  $('instalar').onclick = async () => { if (promptInstalar) { promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; $('instalar').hidden = true; } else abrirAjuda('instalar_ios'); };
}
