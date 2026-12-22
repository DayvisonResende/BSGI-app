// Ajudantes para os testes de navegador: servidor estático + Chrome controlado por DevTools (CDP).
// Precisa de Node 22+ (WebSocket nativo) e do Chrome, Edge ou Chromium instalado.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ico': 'image/x-icon', '.csv': 'text/csv; charset=utf-8', '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8' };
export const espera = ms => new Promise(r => setTimeout(r, ms));

export function achaChrome() {
  const c = [process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  const f = c.find(p => fs.existsSync(p));
  if (!f) throw new Error('Chrome/Edge não encontrado. Defina a variável CHROME_PATH.');
  return f;
}

export function servidor() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(RAIZ, p);
    if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('não encontrado'); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ srv, url: `http://127.0.0.1:${srv.address().port}` })));
}

export async function abreNavegador() {
  const porta = 9400 + Math.floor(Math.random() * 400);
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'nittei-teste-'));
  const proc = spawn(achaChrome(), ['--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let alvos; for (let i = 0; i < 60; i++) { try { alvos = await (await fetch(`http://127.0.0.1:${porta}/json`)).json(); if (alvos.length) break; } catch {} await espera(250); }
  const ws = new WebSocket(alvos.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let n = 0; const pend = new Map(); const erros = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') erros.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  const cdp = (method, params = {}) => new Promise(r => { const i = ++n; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  const nav = {
    cdp, erros,
    // executa código JS na página (use "return ..." para devolver um valor)
    async ev(corpo) {
      const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${corpo}\n})()`, awaitPromise: true, returnByValue: true });
      if (r.result.exceptionDetails) throw new Error('Erro na página: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
      return r.result.result.value;
    },
    async tela(largura, altura, celular = false) { await cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: celular }); },
    async esperar(condicao, ms = 6000) { const t = Date.now(); while (Date.now() - t < ms) { if (await nav.ev(`return !!(${condicao})`)) return true; await espera(120); } throw new Error('Tempo esgotado esperando: ' + condicao); },
    async foto(arquivo) { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(arquivo, Buffer.from(r.result.data, 'base64')); },
    fechar() { try { ws.close(); } catch {} proc.kill(); try { fs.rmSync(perfil, { recursive: true, force: true }); } catch {} },
  };
  return nav;
}
