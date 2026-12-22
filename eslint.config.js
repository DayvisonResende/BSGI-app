// Verificação estática do código ("npm run lint"). Acusa:
//   • nomes usados sem terem sido definidos ou importados (o erro clássico depois de mover código de lugar);
//   • variáveis e funções que ninguém usa (código morto).
// Não precisa instalar nada no projeto: o "npx" baixa o ESLint só na hora de rodar (precisa de internet).
const somenteLeitura = nomes => Object.fromEntries(nomes.map(n => [n, 'readonly']));

// o que o app (js/) usa do navegador. Se usar algo novo e o lint reclamar "não definido", acrescente aqui.
const navegador = somenteLeitura(['Blob', 'URL', 'URLSearchParams', 'addEventListener', 'clearTimeout', 'crypto', 'document', 'fetch', 'history', 'localStorage', 'location', 'matchMedia', 'navigator', 'setTimeout', 'window']);
const node = somenteLeitura(['console', 'process', 'fetch', 'URL', 'WebSocket', 'setTimeout', 'clearTimeout']);

const regras = {
  'no-undef': 'error',
  'no-redeclare': 'error',
  'no-dupe-keys': 'error',
  'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
};

export default [
  { files: ['js/**/*.js'], languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: navegador }, rules: regras },
  { files: ['tools/**/*.mjs', 'tests/**/*.mjs'], languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: node }, rules: regras },
];
