# 东海龙珠 · 联机测试版

## 局域网 / 无网热点
```bash
npm install
npm run lan
```
房主手机/电脑运行后，终端会显示 `http://<LAN IP>:8787/`。同一 Wi-Fi 下其他人打开该地址；热点场景需先让其他人连到房主热点。大厅里创建房间、加入、点开始游戏。

## PeerJS 公网
```bash
npm run lan
```
打开大厅的 PeerJS 卡片，默认信令 `0.peerjs.com`。也可用本地 PeerServer 测试：
```bash
npm run peer
```
然后在大厅 URL 加 `?peerhost=127.0.0.1&peerport=9000&peerpath=/`。

## 当前限制
- 4 人共享机、房主权威、每人 60 币/60 秒已通
- Android APK 内的热点房主/内置 WS 服务尚未完成
- 无网热点目前需要房主先启动热点，再手动运行本服务（Node 环境）
