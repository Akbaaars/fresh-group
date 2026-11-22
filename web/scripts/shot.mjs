import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME =
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9300 + Math.floor(Math.random() * 300);
const [, , url, widthArg, heightArg, out, fullArg] = process.argv;

if (!url || !out) {
  console.error('usage: node shot.mjs <url> <width> <height> <out.png> [full]');
  process.exit(1);
}

const width = Number(widthArg) || 390;
const height = Number(heightArg) || 844;
const full = fullArg === 'full';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh-shot-'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function waitForDevtools() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) return;
    } catch {
      // still starting
    }
    await sleep(200);
  }
  throw new Error('DevTools endpoint did not start');
}

async function openTarget() {
  const endpoint = `http://127.0.0.1:${PORT}/json/new?about:blank`;
  let response = await fetch(endpoint, { method: 'PUT' });
  if (!response.ok) response = await fetch(endpoint);
  if (!response.ok) throw new Error(`Cannot open tab: ${response.status}`);
  return response.json();
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    const pending = new Map();
    let sequence = 0;

    socket.addEventListener('open', () => {
      resolve({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = ++sequence;
            pending.set(id, { res, rej });
            socket.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          socket.close();
        },
      });
    });
    socket.addEventListener('error', () => reject(new Error('WebSocket error')));
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data));
      if (!message.id || !pending.has(message.id)) return;
      const { res, rej } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) rej(new Error(message.error.message));
      else res(message.result);
    });
  });
}

try {
  await waitForDevtools();
  const target = await openTarget();
  const client = await connect(target.webSocketDebuggerUrl);
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 700,
  });
  await client.send('Page.navigate', { url });

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const state = await client.send('Runtime.evaluate', {
      expression: 'document.readyState',
      returnByValue: true,
    });
    if (state.result.value === 'complete') break;
    await sleep(200);
  }

  await client.send('Runtime.evaluate', {
    expression:
      'document.querySelectorAll(\'img[loading="lazy"]\').forEach((img) => { img.loading = "eager"; })',
  });
  if (full && width < 900) {
    await client.send('Runtime.evaluate', {
      expression:
        'document.querySelector(".bottom-nav").style.position = "static"; document.querySelector(".app-main").style.paddingBottom = "0";',
    });
  }
  if (full) {
    await client.send('Runtime.evaluate', {
      expression: 'window.scrollTo(0, document.body.scrollHeight)',
    });
    await sleep(800);
    await client.send('Runtime.evaluate', { expression: 'window.scrollTo(0, 0)' });
    await sleep(300);
  }

  await client.send('Runtime.evaluate', {
    expression:
      'Promise.race([Promise.all(Array.from(document.images).map((img) => img.complete ? 1 : new Promise((r) => { img.onload = img.onerror = r; }))).then(() => document.fonts.ready).then(() => true), new Promise((r) => setTimeout(() => r(true), 4000))])',
    awaitPromise: true,
  });
  await sleep(500);

  const images = await client.send('Runtime.evaluate', {
    expression:
      'JSON.stringify(Array.from(document.images).map((img) => ({ src: img.getAttribute("src"), complete: img.complete, nw: img.naturalWidth })))',
    returnByValue: true,
  });
  if (process.env.DEBUG_IMAGES === '1') console.log(images.result.value);

  if (process.env.SHOT_STORAGE_FILE) {
    const entries = JSON.parse(fs.readFileSync(process.env.SHOT_STORAGE_FILE, 'utf8'));
    const script = Object.entries(entries)
      .map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)});`)
      .join(' ');
    await client.send('Runtime.evaluate', { expression: script });
    await client.send('Page.navigate', { url });
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const state = await client.send('Runtime.evaluate', {
        expression: 'document.readyState',
        returnByValue: true,
      });
      if (state.result.value === 'complete') break;
      await sleep(200);
    }
    await client.send('Runtime.evaluate', {
      expression:
        'Promise.race([Promise.all(Array.from(document.images).map((img) => img.complete ? 1 : new Promise((r) => { img.onload = img.onerror = r; }))).then(() => document.fonts.ready).then(() => true), new Promise((r) => setTimeout(() => r(true), 4000))])',
      awaitPromise: true,
    });
    await sleep(500);
  }

  if (process.env.SHOT_ACTION) {
    await client.send('Runtime.evaluate', { expression: process.env.SHOT_ACTION });
    await sleep(600);
  }

  let clipHeight = height;
  if (full) {
    const metrics = await client.send('Page.getLayoutMetrics');
    clipHeight = Math.ceil(metrics.cssContentSize.height);
  }

  const shot = await client.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: full,
    clip: { x: 0, y: 0, width, height: clipHeight, scale: 1 },
  });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`saved ${out} (${width}x${clipHeight})`);
  client.close();
} finally {
  chrome.kill();
  await sleep(300);
  fs.rmSync(profile, { recursive: true, force: true });
}
