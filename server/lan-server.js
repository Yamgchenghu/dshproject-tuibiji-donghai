#!/usr/bin/env node
/* 局域网房主服务：静态页 + WebSocket 房间。为局域网/无网热点提供同一入口。 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const ROOT = path.resolve(__dirname, '../online');
const PORT = Number(process.env.LAN_PORT || 8787);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const wss = new WebSocketServer({ server, path: '/ws' });
const rooms = new Map();
let nextId = 1;
const COLORS = ['red', 'blue', 'green', 'yellow'];
function roomInfo(room, selfId) {
  return { t: 'room', room: room.code, selfId, players: room.players.map(p => ({ id: p.id, color: p.color, hex: p.hex, host: p.host })) };
}
function broadcast(room) {
  for (const p of room.players) if (p.ws.readyState === 1) p.ws.send(JSON.stringify(roomInfo(room, p.id)));
}
function allocColor(room, want) {
  const used = new Set(room.players.map(p => p.color));
  if (!used.has(want)) return want;
  return COLORS.find(c => !used.has(c)) || want;
}
const HEX = { red: '#ff5866', blue: '#4b8dff', green: '#35d97a', yellow: '#ffd84d' };
wss.on('connection', (ws) => {
  const id = String(nextId++);
  ws.on('message', (buf) => {
    let m; try { m = JSON.parse(String(buf)); } catch { return; }
    if (m.t === 'create') {
      let code; do { code = String(1000 + Math.floor(Math.random() * 9000)); } while (rooms.has(code));
      const room = { code, players: [] };
      rooms.set(code, room);
      const color = allocColor(room, m.color);
      room.players.push({ id, ws, color, hex: HEX[color], host: true });
      broadcast(room);
    } else if (m.t === 'join') {
      const room = rooms.get(String(m.room));
      if (!room) { ws.send(JSON.stringify({ t: 'error', message: '房间不存在' })); return; }
      if (room.players.length >= 4) { ws.send(JSON.stringify({ t: 'error', message: '房间已满' })); return; }
      if (room.players.some(p => p.id === id)) return;
      const color = allocColor(room, m.color);
      room.players.push({ id, ws, color, hex: HEX[color], host: false });
      broadcast(room);
    }
  });
  ws.on('close', () => {
    for (const [code, room] of rooms) {
      const idx = room.players.findIndex(p => p.id === id);
      if (idx < 0) continue;
      room.players.splice(idx, 1);
      if (!room.players.length) rooms.delete(code);
      else { if (!room.players.some(p => p.host)) room.players[0].host = true; broadcast(room); }
      break;
    }
  });
});
server.listen(PORT, '0.0.0.0', () => {
  const nets = require('os').networkInterfaces();
  const ips = [];
  for (const k of Object.keys(nets)) for (const a of nets[k] || []) if (a.family === 'IPv4' && !a.internal) ips.push(a.address);
  console.log('LAN server on 0.0.0.0:' + PORT);
  if (ips.length) console.log('Open on phones: ' + ips.map(ip => 'http://' + ip + ':' + PORT + '/').join(' | '));
});
