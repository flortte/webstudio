import { WebSocketServer } from 'ws';
// 创建WebSocket服务器监听特定端点
const wss = new WebSocketServer({ port: 92 });

wss.on('connection', function connection(ws) {
  console.log('A new client Connected!');
  ws.send('Welcome New Client!');
  ws.on('message', function incoming(message) {
    console.log('收到消息: %s', message);
    fetch('http://127.0.0.1:92/v1/History/Check')
      .then(response => {
        console.log(response);
      })
      .catch(error => {
        console.error(error);
      });
    // 处理接收到的消息
    // ...

    // 发送消息回前端
    ws.send('Hello, Client!');
  });

  // 当连接关闭时
  ws.on('close', function close() {
    console.log('连接已关闭');
  });

  // 处理错误
  ws.on('error', function error(err) {
    console.error('发生错误: %o', err);
  });
});
