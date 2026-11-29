(() => {
  const q = new URLSearchParams(location.search);
  const role = q.get('net');
  if (!['host', 'client', 'peerhost', 'peerclient'].includes(role)) return;
  const room = q.get('room') || '';
  const id = q.get('id') || '';
  const me = Number(q.get('me') || 0);
  const isPeer = role.startsWith('peer');
  const __q = new URLSearchParams(location.search);
  const __peer = { host: '0.peerjs.com', port: 443, secure: true, path: '/' };
  if (__q.get('peerhost')) { __peer.host = __q.get('peerhost'); __peer.port = Number(__q.get('peerport') || 9000); __peer.secure = __peer.port === 443; __peer.path = __q.get('peerpath') || '/'; }
  const ready = () => window.game && window.game.state;
  window.DSH_NET = { fire() {} };
  function setLocal() {
    if (!ready()) return;
    window.game.state.online = true;
    window.game.state.localPlayer = me;
    window.game.state.remote = role === 'client' || role === 'peerclient';
  }
  setLocal(); setTimeout(setLocal, 80); setTimeout(setLocal, 300);

  function snapshotLoop(send) {
    setTimeout(() => {
      setInterval(() => {
        if (ready()) send(window.game.snapshotState());
      }, 100);
    }, 250);
  }

  if (!isPeer) {
    const proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
    const ws = new WebSocket(proto + location.host + '/ws');
    ws.onopen = () => ws.send(JSON.stringify({ t: 'joinGame', room, id, role }));
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'gameReady' && ready()) { window.game.state.localPlayer = m.owner; setLocal(); }
      else if (m.t === 'snap' && role === 'client' && ready()) window.game.applySnapshot(m.data);
      else if (m.t === 'fire' && role === 'host' && ready() && window.game.launchForOwner) window.game.launchForOwner(m.owner);
    };
    if (role === 'client') window.DSH_NET.fire = () => { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'fire', room, id })); };
    else snapshotLoop(data => { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'snap', room, data })); });
    return;
  }

  function loadPeer(cb) {
    if (window.Peer) return cb();
    const s = document.createElement('script');
    s.src = location.protocol === 'file:' ? '../online/vendor/peerjs.min.js' : '/vendor/peerjs.min.js';
    s.onload = cb;
    s.onerror = () => console.error('PeerJS load failed');
    document.head.appendChild(s);
  }

  loadPeer(() => {
    if (role === 'peerhost') {
      let conns = new Map();
      const openHost = (attempt = 0) => {
        const p = new Peer('dsh-tuibi-game-' + room, { debug: 0, ...__peer });
        p.on('open', () => {
          p.on('connection', (conn) => {
            conn.on('data', (d) => {
              if (!d) return;
              if (d.t === 'join') { conn.owner = Number(d.owner); conns.set(conn.peer, conn); }
              else if (d.t === 'fire' && window.game.launchForOwner) window.game.launchForOwner(Number(d.owner));
            });
            conn.on('close', () => conns.delete(conn.peer));
          });
          snapshotLoop(data => { for (const c of conns.values()) if (c.open) c.send({ t: 'snap', data }); });
        });
        p.on('error', (e) => {
          if (e.type === 'unavailable-id' && attempt < 5) setTimeout(() => openHost(attempt + 1), 450);
          else console.error('PeerJS host', e.type || e.message);
        });
      };
      openHost();
    } else {
      const p = new Peer({ debug: 0, ...__peer });
      let conn = null;
      p.on('open', () => {
        setTimeout(() => {
          conn = p.connect('dsh-tuibi-game-' + room, { reliable: true });
          conn.on('open', () => conn.send({ t: 'join', owner: me }));
          conn.on('data', (d) => { if (d && d.t === 'snap' && ready()) window.game.applySnapshot(d.data); });
        }, 500);
      });
      p.on('error', (e) => console.error('PeerJS client', e.type || e.message));
      window.DSH_NET.fire = () => { if (conn && conn.open) conn.send({ t: 'fire', owner: me }); };
    }
  });
})();
