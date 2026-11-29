#!/usr/bin/env node
/* 局域网房主服务：静态页 + 大厅房间 + 游戏快照/输入中继。 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.LAN_PORT || 8787);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  let file;
  if (p.startsWith('/game/')) file = path.normalize(path.join(ROOT, 'web', p.slice(6)));
  else file = path.normalize(path.join(ROOT, 'online', p.replace(/^\//, '')));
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
const HEX = { red: '#ff5866', blue: '#4b8dff', green: '#35d97a', yellow: '#ffd84d' };
function roomInfo(room, selfId) {
  return { t: 'room', room: room.code, selfId, players: room.players.map(p => ({ id: p.id, color: p.color, hex: p.hex, host: p.host })) };
}
function broadcastLobby(room) {
  for (const p of room.players) if (p.ws.readyState === 1) p.ws.send(JSON.stringify(roomInfo(room, p.id)));
}
function allocColor(room, want) {
  const used = new Set(room.players.map(p => p.color));
  if (!used.has(want)) return want;
  return COLORS.find(c => !used.has(c)) || want;
}
wss.on('connection', (ws) => {
  const id = String(nextId++);
  ws.id = id;
  ws.on('message', (buf) => {
    let m; try { m = JSON.parse(String(buf)); } catch { return; }
    if (m.t === 'create') {
      let code; do { code = String(1000 + Math.floor(Math.random() * 9000)); } while (rooms.has(code));
      const room = { code, players: [], started: false, gameHost: null, gameClients: new Map() };
      rooms.set(code, room);
      const color = allocColor(room, m.color);
      room.players.push({ id, ws, color, hex: HEX[color], host: true });
      broadcastLobby(room);
    } else if (m.t === 'join') {
      const room = rooms.get(String(m.room));
      if (!room) { ws.send(JSON.stringify({ t: 'error', message: '房间不存在' })); return; }
      if (room.players.length >= 4) { ws.send(JSON.stringify({ t: 'error', message: '房间已满' })); return; }
      if (room.players.some(p => p.id === id)) return;
      const color = allocColor(room, m.color);
      room.players.push({ id, ws, color, hex: HEX[color], host: false });
      broadcastLobby(room);
    } else if (m.t === 'start') {
      const room = rooms.get(String(m.room));
      const p = room && room.players.find(x => x.id === id);
      if (!room || !p || !p.host) return;
      room.started = true;
      const players = room.players.map((x, i) => ({ id: x.id, color: x.color, hex: x.hex, host: x.host, index: i }));
      for (const x of room.players) if (x.ws.readyState === 1) x.ws.send(JSON.stringify({ t: 'start', room: room.code, players }));
    } else if (m.t === 'joinGame') {
      const room = rooms.get(String(m.room));
      if (!room) return;
      const pid = String(m.id || '');
      const player = room.players.find(x => x.id === pid);
      if (!player) return;
      ws.playerId = pid;
      if (m.role === 'host') room.gameHost = ws; else room.gameClients.set(pid, ws);
      ws.send(JSON.stringify({ t: 'gameReady', room: room.code, owner: room.players.indexOf(player), players: room.players.length }));
      if (room.gameHost && room.gameHost.readyState === 1) room.gameHost.send(JSON.stringify({ t: 'peerJoin', owner: room.players.indexOf(player) }));
    } else if (m.t === 'snap') {
      const room = rooms.get(String(m.room));
      if (!room || room.gameHost !== ws) return;
      const msg = JSON.stringify({ t: 'snap', data: m.data });
      for (const c of room.gameClients.values()) if (c.readyState === 1) c.send(msg);
    } else if (m.t === 'fire') {
      const room = rooms.get(String(m.room));
      if (!room || !room.gameHost || room.gameHost.readyState !== 1) return;
      const player = room.players.find(x => x.id === ws.playerId);
      if (!player) return;
      room.gameHost.send(JSON.stringify({ t: 'fire', owner: room.players.indexOf(player) }));
    }
  });
  ws.on('close', () => {
    for (const [code, room] of rooms) {
      if (room.gameHost === ws) room.gameHost = null;
      for (const [gid, c] of room.gameClients) if (c === ws) room.gameClients.delete(gid);
      const idx = room.players.findIndex(p => p.id === id);
      if (idx >= 0 && !room.started) {
        room.players.splice(idx, 1);
        if (!room.players.length) rooms.delete(code);
        else { if (!room.players.some(p => p.host)) room.players[0].host = true; broadcastLobby(room); }
      }
      break;
    }
  });
});
server.listen(PORT, '0.0.0.0', () => {
  const nets = require('os').networkInterfaces(); const ips = [];
  for (const k of Object.keys(nets)) for (const a of nets[k] || []) if (a.family === 'IPv4' && !a.internal) ips.push(a.address);
  console.log('LAN server on 0.0.0.0:' + PORT);
  if (ips.length) console.log('Open on phones: ' + ips.map(ip => 'http://' + ip + ':' + PORT + '/').join(' | '));
});
