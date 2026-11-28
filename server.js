const WebSocket = require('ws');
const port = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port });

console.log('Сервер Rust Web запущен на порту ' + port);

wss.on('connection', (ws) => {
  ws.serverMode = '1x';
  ws.on('message', (rawMessage) => {
    try {
      const data = JSON.parse(rawMessage);
      if (data.type === 'join_mode') { ws.serverMode = data.mode; return; }
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN && client.serverMode === ws.serverMode) {
          client.send(JSON.stringify(data));
        }
      });
    } catch (e) {}
  });
});
