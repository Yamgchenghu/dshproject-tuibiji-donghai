#!/usr/bin/env node
const { PeerServer } = require('peer');
const port = Number(process.env.PEER_PORT || 9000);
PeerServer({ port, path: '/', allow_discovery: false });
console.log('PeerServer on 0.0.0.0:' + port + ' path /');
