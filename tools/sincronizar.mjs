// Mantém em dia o que depende da lista de arquivos do app:
//   • o "importmap" do index.html (faz cada módulo ser pedido com ?v=NN, para o navegador nunca misturar versões);
//   • a lista de arquivos do cache offline do sw.js;
//   • o número da versão (?v=NN) de style.css, config.js e js/principal.js.
//
// Uso:
//   npm run sincronizar   → só atualiza as listas (use depois de criar/renomear/apagar um arquivo em js/)
//   npm run versao        → o mesmo + sobe a versão em 1 (use ANTES de publicar uma mudança)
//   node tools/sincronizar.mjs --check   → não altera nada; sai com erro se algo estiver desatualizado
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const subir = process.argv.includes('--bump');
const so_checar = process.argv.includes('--check');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const gravar = (f, t) => fs.writeFileSync(path.join(RAIZ, f), t);

function listaModulos(dir = 'js') {
  return fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true })
    .flatMap(d => d.isDirectory() ? listaModulos(path.posix.join(dir, d.name)) : d.name.endsWith('.js') ? [path.posix.join(dir, d.name)] : [])
    .sort();
}
const trocaBloco = (texto, ini, fim, conteudo, arq) => {
  const a = texto.indexOf(ini), b = texto.indexOf(fim);
  if (a < 0 || b < 0 || b < a) throw new Error(`${arq}: marcadores "${ini}" / "${fim}" não encontrados`);
  return texto.slice(0, a + ini.length) + conteudo + texto.slice(b);
};

const modulos = listaModulos();
let html = ler('index.html');
const atual = +(html.match(/style\.css\?v=(\d+)/)?.[1] ?? NaN);
if (!Number.isInteger(atual)) throw new Error('não achei a versão (style.css?v=NN) no index.html');
const versao = subir ? atual + 1 : atual;

// index.html: versão em tudo + importmap
html = html.replace(/\?v=\d+/g, `?v=${versao}`);
const mapa = Object.fromEntries(modulos.map(m => [`./${m}`, `./${m}?v=${versao}`]));
const importmap = `\n<script type="importmap">\n${JSON.stringify({ imports: mapa }, null, 2)}\n</script>\n`;
html = trocaBloco(html, '<!-- modulos:inicio (gerado por "npm run sincronizar"; não edite à mão) -->', '<!-- modulos:fim -->', importmap, 'index.html');

// sw.js: nome do cache + lista de módulos
let sw = ler('sw.js');
sw = sw.replace(/const VERSAO = 'nittei-v\d+';/, `const VERSAO = 'nittei-v${versao}';`);
const itens = modulos.map(m => `'${m}'`).join(', ');
sw = trocaBloco(sw, '/* modulos:inicio */', '/* modulos:fim */', `\n  ${itens}\n  `, 'sw.js');

if (so_checar) {
  const velhos = [];
  if (ler('index.html') !== html) velhos.push('index.html');
  if (ler('sw.js') !== sw) velhos.push('sw.js');
  if (velhos.length) { console.error(`Desatualizado: ${velhos.join(', ')}. Rode: npm run sincronizar`); process.exit(1); }
  console.log(`Em dia (${modulos.length} módulos, versão ${versao}).`);
} else {
  gravar('index.html', html); gravar('sw.js', sw);
  console.log(`${modulos.length} módulos listados. Versão ${versao}${subir ? ' (subiu de ' + atual + ')' : ''}.`);
}
