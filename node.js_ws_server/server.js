const WebSocket = require('ws');
const readline = require('readline');
const net = require('net');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// 配置
const CLIENT_TIMEOUT = 30000; // 30秒闲置超时断开
let clientIdCounter = 1;

// 获取随机可用端口
function getRandomFreePort() {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(0, () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

// 创建WS服务并绑定端口
function createWSServer(port) {
  const wss = new WebSocket.Server({ port });
  console.log(`\n[系统] WebSocket局域网服务器启动成功，端口:${port}`);
  console.log(`[提示] TurboWarp连接地址示例 ws://本机局域网IP:${port}\n`);

  // 广播函数移到内部，可访问wss
  function broadcast(senderWs, msg) {
    wss.clients.forEach(client => {
      if (client !== senderWs && client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    });
  }

  wss.on('connection', (ws) => {
    const clientId = clientIdCounter++;
    let timeoutTimer;

    function resetTimeout() {
      clearTimeout(timeoutTimer);
      timeoutTimer = setTimeout(() => {
        console.log(`[超时] 客户端${clientId} 闲置超过${CLIENT_TIMEOUT/1000}秒，自动断开`);
        ws.close(1008, "闲置超时");
      }, CLIENT_TIMEOUT);
    }

    resetTimeout();
    console.log(`[连接] 客户端${clientId} 已接入`);

    ws.on('message', (rawData) => {
      const data = rawData.toString();
      console.log(`[消息] 客户端${clientId} → 内容：${data}`);
      resetTimeout();
      broadcast(ws, data);
    });

    ws.on('close', (code, reason) => {
      clearTimeout(timeoutTimer);
      console.log(`[断开] 客户端${clientId} 关闭连接，code:${code}, 原因:${reason || "无"}`);
    });

    ws.on('error', (err) => {
      clearTimeout(timeoutTimer);
      console.log(`[错误] 客户端${clientId} 异常：${err.message}`);
    });
  });

  wss.on('error', (err) => {
    console.log(`[服务致命错误] ${err.message}`);
  });

  return wss;
}

// 交互式流程
async function startFlow() {
  rl.question('是否使用随机端口? (y/n) ', async (ans1) => {
    const useRandom = ans1.trim().toLowerCase() === 'y';

    if (useRandom) {
      const port = await getRandomFreePort();
      createWSServer(port);
      rl.close();
    } else {
      rl.question('请输入自定义端口号（回车留空则随机）: ', async (portInput) => {
        let targetPort;
        const num = parseInt(portInput.trim());
        if (!isNaN(num) && num > 0 && num < 65536) {
          targetPort = num;
        } else {
          targetPort = await getRandomFreePort();
          console.log(`输入端口无效/为空，自动分配随机端口 ${targetPort}`);
        }
        createWSServer(targetPort);
        rl.close();
      });
    }
  });
}

startFlow();