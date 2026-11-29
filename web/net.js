(() => {
  const q = new URLSearchParams(location.search);
  const role = q.get('net');
  if (role !== 'host' && role !== 'client') return;
  const room = q.get('room') || '';
  const id = q.get('id') || '';
  const me = Number(q.get('me') || 0);
  const proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
  const ws = new WebSocket(proto + location.host + '/ws');
  let game = null;
  const ready = () => window.game && window.game.state;
  ws.onopen = () => ws.send(JSON.stringify({ t: 'joinGame', room, id, role }));
  ws.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.t === 'gameReady') {
      if (ready()) {
        window.game.state.localPlayer = m.owner;
        window.game.state.online = true;
        window.game.state.remote = role === 'client';
      }
    } else if (m.t === 'snap' && role === 'client') {
      if (ready()) window.game.applySnapshot(m.data);
    } else if (m.t === 'fire' && role === 'host') {
      if (ready() && window.game.launchForOwner) window.game.launchForOwner(m.owner);
    }
  };
  window.DSH_NET = {
    fire() { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'fire', room, id })); }
  };
  if (role === 'client') {
    const apply = () => { if (ready()) { window.game.state.remote = true; window.game.state.localPlayer = me; } };
    apply(); setTimeout(apply, 80); setTimeout(apply, 300);
  } else {
    setTimeout(() => {
      if (ready()) window.game.state.localPlayer = me;
      setInterval(() => {
        if (ready() && ws.readyState === 1) ws.send(JSON.stringify({ t: 'snap', room, data: window.game.snapshotState() }));
      }, 100);
    }, 250);
  }
})();
