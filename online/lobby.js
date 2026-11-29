(() => {
  const COLORS = [
    ['red', '#ff5866', '红'], ['blue', '#4b8dff', '蓝'],
    ['green', '#35d97a', '绿'], ['yellow', '#ffd84d', '黄']
  ];
  const $ = (id) => document.getElementById(id);
  function makeColors(box, onChange) {
    box.innerHTML = '';
    let selected = 'red';
    for (const [key, hex, name] of COLORS) {
      const b = document.createElement('button');
      b.className = 'color' + (key === selected ? ' sel' : '');
      b.dataset.c = key;
      b.title = name;
      b.style.background = hex;
      b.onclick = () => {
        box.querySelectorAll('.color').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel');
        selected = key;
        onChange(key);
      };
      box.appendChild(b);
    }
    return () => selected;
  }
  const lanColor = makeColors($('lanColors'), () => {});
  const peerColor = makeColors($('peerColors'), () => {});

  function renderPlayers(el, players) {
    el.innerHTML = '';
    for (const p of players) {
      const li = document.createElement('li');
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = p.hex || '#fff';
      li.appendChild(dot);
      li.appendChild(document.createTextNode(p.color));
      if (p.host) {
        const b = document.createElement('span');
        b.className = 'badge';
        b.textContent = '房主';
        li.appendChild(b);
      }
      el.appendChild(li);
    }
  }

  // ---------- LAN ----------
  let ws = null;
  let lanSelf = null;
  let lanRoom = null;
  let lanPlayers = [];
  function ensureWs() {
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
      ws = new WebSocket(url);
      ws.onopen = () => resolve();
      ws.onerror = () => reject(new Error('无法连接房主服务'));
      ws.onmessage = (ev) => {
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        if (m.t === 'room') {
          lanSelf = m.selfId; lanRoom = m.room; lanPlayers = m.players;
          $('lanRoom').textContent = '房间码 ' + m.room;
          $('lanStatus').textContent = m.players.length + '/4 人 · ' + (m.players.length < 2 ? '等其他人加入' : '可以开始');
          renderPlayers($('lanPlayers'), m.players);
          const self = m.players.find(p => p.id === m.selfId);
          $('startLan').disabled = !(self && self.host && m.players.length >= 2);
        } else if (m.t === 'start') {
          const idx = m.players.findIndex(p => p.id === lanSelf);
          const self = m.players.find(p => p.id === lanSelf);
          const role = self && self.host ? 'host' : 'client';
          location.href = '/game/index.html?online=' + m.players.length + '&autostart=1&net=' + role + '&room=' + encodeURIComponent(m.room) + '&id=' + encodeURIComponent(lanSelf) + '&me=' + Math.max(0, idx);
        } else if (m.t === 'error') {
          $('lanStatus').textContent = m.message;
        }
      };
      ws.onclose = () => { ws = null; $('lanStatus').textContent = '房主服务已断开'; };
    });
  }
  $('createLan').onclick = async () => {
    try {
      await ensureWs();
      ws.send(JSON.stringify({ t: 'create', color: lanColor() }));
      $('lanStatus').textContent = '已请求创建房间…';
      if ($('hotspotToggle').checked) $('lanStatus').textContent = '已请求创建房间；无网热点需房主 APK 支持';
    } catch (e) { $('lanStatus').textContent = e.message; }
  };
  $('startLan').onclick = () => {
    if (ws && ws.readyState === 1 && lanRoom) ws.send(JSON.stringify({ t: 'start', room: lanRoom }));
  };
  $('joinLan').onclick = async () => {
    const room = $('roomInput').value.trim();
    if (!/^\d{4}$/.test(room)) { $('lanStatus').textContent = '请输入 4 位房间码'; return; }
    try {
      await ensureWs();
      ws.send(JSON.stringify({ t: 'join', room, color: lanColor() }));
    } catch (e) { $('lanStatus').textContent = e.message; }
  };

  // ---------- PeerJS ----------
  let peer = null, peerConn = null, peerHost = false, peerRoom = '', peerSelf = null;
  let peerPlayers = [];
  function peerStatus(s) { $('peerStatus').textContent = s; }
  function peerRoomRender() {
    $('peerRoom').textContent = peerRoom ? '房间码 ' + peerRoom : '';
    renderPlayers($('peerPlayers'), peerPlayers);
    if (peerPlayers.length) $('peerStatus').textContent = peerPlayers.length + '/4 人 · ' + (peerPlayers.length < 2 ? '等其他人加入' : '可以开始');
  }
  function hostInit(code) {
    if (!window.Peer) { peerStatus('PeerJS 未加载'); return; }
    peer = new Peer('dsh-tuibi-' + code, { debug: 0 });
    peer.on('open', () => { peerStatus('房间已创建，等待加入'); });
    peer.on('connection', (conn) => {
      conn.on('data', (d) => {
        if (d && d.t === 'join') {
          const used = new Set(peerPlayers.map(p => p.color));
          let color = d.color;
          if (used.has(color)) color = COLORS.map(c => c[0]).find(c => !used.has(c)) || color;
          const p = { id: conn.peer, color, hex: COLORS.find(c => c[0] === color)[1], host: false };
          peerPlayers.push(p);
          conn.send({ t: 'room', room: peerRoom, selfId: conn.peer, players: peerPlayers });
          peer.status = p;
        }
      });
      conn.on('open', () => {
        if (!peerPlayers.some(p => p.id === conn.peer)) {
          peerPlayers.push({ id: conn.peer, color: 'blue', hex: '#4b8dff', host: false });
        }
        peerRoomRender();
      });
      conn.on('close', () => {
        peerPlayers = peerPlayers.filter(p => p.id !== conn.peer);
        peerRoomRender();
      });
    });
    peer.on('error', (e) => peerStatus('PeerJS: ' + (e.type || e.message)));
  }
  $('createPeer').onclick = () => {
    if (peer) { try { peer.destroy(); } catch {} peer = null; }
    peerRoom = String(1000 + Math.floor(Math.random() * 9000));
    peerHost = true;
    peerSelf = 'host';
    peerPlayers = [{ id: 'host', color: peerColor(), hex: COLORS.find(c => c[0] === peerColor())[1], host: true }];
    peerRoomRender();
    hostInit(peerRoom);
  };
  $('joinPeer').onclick = () => {
    const code = $('peerRoomInput').value.trim();
    if (!/^\d{4}$/.test(code)) { peerStatus('请输入 4 位房间码'); return; }
    if (!window.Peer) { peerStatus('PeerJS 未加载'); return; }
    if (peer) { try { peer.destroy(); } catch {} }
    peerRoom = code; peerHost = false;
    peer = new Peer({ debug: 0 });
    peer.on('open', () => {
      peerConn = peer.connect('dsh-tuibi-' + code, { reliable: true });
      peerConn.on('open', () => {
        const color = peerColor();
        peerSelf = peer.id;
        peerPlayers = [{ id: peer.id, color, hex: COLORS.find(c => c[0] === color)[1], host: false }];
        peerRoomRender();
        peerConn.send({ t: 'join', color });
      });
      peerConn.on('data', (d) => {
        if (d && d.t === 'room') { peerPlayers = d.players || peerPlayers; peerRoomRender(); }
      });
      peerConn.on('close', () => peerStatus('与房主断开'));
    });
    peer.on('error', (e) => peerStatus('PeerJS: ' + (e.type || e.message)));
  };
  window.__onlineLobby = { lanColor, peerColor };
})();
