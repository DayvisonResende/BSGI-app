/* Nittei — service worker.
   Estratégia: REDE PRIMEIRO. Sempre tenta buscar a versão nova do app (por isso as atualizações
   chegam logo) e só usa a cópia guardada se estiver sem internet. Os dados do Supabase
   (outro domínio) NUNCA passam por aqui: o calendário só aparece com internet. */
const VERSAO = 'nittei-v50';
// A lista dos módulos (js/...) é gerada: rode "npm run sincronizar" depois de criar, renomear ou apagar arquivos em js/.
const BASICO = [
  './', 'index.html', 'style.css', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/logo-96.png', 'icons/favicon-32.png',
  /* modulos:inicio */
  'js/admin/comum.js', 'js/admin/csv.js', 'js/admin/dados.js', 'js/admin/estrutura.js', 'js/admin/historico.js', 'js/admin/index.js', 'js/admin/pessoas.js', 'js/admin/tipos.js', 'js/ajuda.js', 'js/ambiente.js', 'js/api/comum.js', 'js/api/demo.js', 'js/api/index.js', 'js/api/supabase.js', 'js/carga.js', 'js/consultas.js', 'js/credenciais.js', 'js/dominio.js', 'js/estado.js', 'js/paleta.js', 'js/principal.js', 'js/pwa.js', 'js/render.js', 'js/telas/calendario.js', 'js/telas/dia.js', 'js/telas/folha.js', 'js/telas/form.js', 'js/telas/lista.js', 'js/telas/login.js', 'js/telas/marcos.js', 'js/telas/navegacao.js', 'js/telas/proximas.js', 'js/tema.js', 'js/ui.js', 'js/util.js'
  /* modulos:fim */
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASICO)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;           // Supabase, fontes, CDN: direto na rede
  e.respondWith(
    fetch(r, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(VERSAO).then(c => c.put(r, copia)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html')))
  );
});
