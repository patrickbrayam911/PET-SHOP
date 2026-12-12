// Captura quadros da página em resolução cheia, controlando o Chrome em modo headless
// pelo DevTools Protocol (Node 22+ já traz WebSocket e fetch — nada para instalar).
//
// Uso (com o servidor local rodando em http://127.0.0.1:8765):
//   node producao/scripts/capturar.mjs gif     -> quadros da rolagem (desktop) em trabalho/gif/
//   node producao/scripts/capturar.mjs telas   -> capturas das cenas (desktop + mobile) em docs/screenshots/
//
// Depois, o GIF é montado com ffmpeg (ver docs/PRODUCAO.md, seção "GIF do README").
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const MODE = process.argv[2] || 'telas';
const URL = process.env.URL || 'http://127.0.0.1:8765/index.html';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = resolve(import.meta.dirname, '../..');
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = join(tmpdir(), 'patas-capture-profile');
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
  '--autoplay-policy=no-user-gesture-required', 'about:blank',
], { stdio: 'ignore' });

let ws, seq = 0;
const pending = new Map();
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r) => ws.addEventListener('open', r, { once: true }));
        ws.addEventListener('message', (e) => {
          const msg = JSON.parse(e.data);
          if (msg.id && pending.has(msg.id)) {
            const p = pending.get(msg.id); pending.delete(msg.id);
            msg.error ? p.rej(new Error(msg.error.message)) : p.res(msg.result);
          }
        });
        return;
      }
    } catch { /* Chrome ainda abrindo */ }
    await sleep(200);
  }
  throw new Error('Não consegui conectar ao Chrome headless');
}
const evalJS = async (expr) =>
  (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;

async function open(width, height, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await send('Page.navigate', { url: `${URL}?cap=${Date.now()}` });
  await sleep(2500);
  // percorre a página uma vez para todos os vídeos carregarem (o motor carrega sob demanda)
  await evalJS(`(async()=>{const H=document.documentElement.scrollHeight-innerHeight;
    for(const f of [.15,.3,.45,.6,.75,.9,1,0]){scrollTo(0,H*f);await new Promise(r=>setTimeout(r,1200));}
    return [...document.querySelectorAll('video')].filter(v=>v.readyState>=2).length})()`);
}
async function shotAt(frac, file, wait = 900) {
  await evalJS(`(async()=>{scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*${frac});
    await new Promise(r=>setTimeout(r,${wait}));return 1})()`);
  const { data } = await send('Page.captureScreenshot', { format: file.endsWith('.png') ? 'png' : 'jpeg', quality: 90 });
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log('ok', file);
}

try {
  await connect();
  await send('Page.enable'); await send('Runtime.enable');
  if (MODE === 'gif') {
    const out = join(ROOT, 'trabalho', 'gif'); mkdirSync(out, { recursive: true });
    await open(1280, 720, false);
    const N = 48;
    for (let i = 0; i <= N; i++) await shotAt(i / N, join(out, `${String(i).padStart(3, '0')}.jpg`), 450);
  } else if (MODE === 'sonda') {
    // procura o melhor ponto: captura de DE até ATE (frações da rolagem) em trabalho/sonda/
    const out = join(ROOT, 'trabalho', 'sonda'); mkdirSync(out, { recursive: true });
    await open(1280, 720, false);
    const de = +process.env.DE, ate = +process.env.ATE, passo = +(process.env.PASSO || 0.01);
    for (let f = de; f <= ate + 1e-9; f += passo) await shotAt(+f.toFixed(3), join(out, `${f.toFixed(3)}.jpg`), 700);
  } else {
    const out = join(ROOT, 'docs', 'screenshots'); mkdirSync(out, { recursive: true });
    await open(1440, 810, false);
    for (const [frac, name] of [[0, 'fachada'], [0.3, 'loja'], [+(process.env.BANHO || 0.49), 'banho-e-tosa'], [+(process.env.VET || 0.68), 'veterinario'], [1, 'creche']])
      await shotAt(frac, join(out, `${name}.jpg`), 1800);
    await open(390, 844, true);
    for (const [frac, name] of [[0, 'mobile-fachada'], [0.49, 'mobile-banho-e-tosa'], [1, 'mobile-creche']])
      await shotAt(frac, join(out, `${name}.jpg`), 1800);
  }
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
