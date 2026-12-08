// Small local web server so the app runs on your laptop and on phones on the same Wi-Fi.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HouseDatabase } from './database.mjs';
import { House } from './public/js/models/House.js';

const root = fileURLToPath(new URL('./public', import.meta.url));
const port = Number(process.env.PORT) || 3000;
const database = new HouseDatabase(process.env.DB_FILE || fileURLToPath(new URL('./data/bahin.db', import.meta.url)));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  let text = '';
  for await (const chunk of request) {
    text += chunk;
    if (text.length > 1_000_000) throw new Error('Request too large');
  }
  return JSON.parse(text);
}

// The app talks to the database through /api/house.
async function api(request, response) {
  if (request.method === 'GET') {
    return sendJson(response, 200, { house: database.load(), revision: database.revision });
  }
  if (!['PUT', 'DELETE'].includes(request.method)) return sendJson(response, 405, { error: 'Method not allowed' });
  if (request.headers['content-type'] !== 'application/json') return sendJson(response, 415, { error: 'Send JSON' });
  try {
    const body = await readJson(request);
    // Stops one device from silently overwriting what another device just saved.
    if (body.revision !== database.revision) return sendJson(response, 409, { error: 'Changed on another device' });
    if (request.method === 'DELETE') database.clear();
    else database.save(House.fromJSON(body.house).toJSON()); // the model classes validate the data first
    return sendJson(response, 200, { revision: database.revision });
  } catch (error) {
    console.error(error.message);
    return sendJson(response, 400, { error: 'Could not save' });
  }
}

createServer(async (request, response) => {
  try {
    if (request.url === '/api/house') return await api(request, response);
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = normalize(join(root, path === '/' ? 'index.html' : path));
    if (!file.startsWith(root + sep)) throw new Error('Outside the public folder');
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '0.0.0.0', () => {
  console.log(`\nBahin is running:\n  This computer:  http://localhost:${port}`);
  for (const net of Object.values(networkInterfaces()).flat()) {
    if (net.family === 'IPv4' && !net.internal) console.log(`  On your phone:  http://${net.address}:${port}`);
  }
});
