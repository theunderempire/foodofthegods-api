const WebSocket = require('ws');

const websockets = (expressServer) => {
  const websocketServer = new WebSocket.Server({
    noServer: true,
    path: '/websockets',
  });

  expressServer.on('upgrade', (request, socket, head) => {
    websocketServer.handleUpgrade(request, socket, head, (websocket) => {
      websocketServer.emit('connection', websocket, request);
    });
  });

  websocketServer.on(
    'connection',
    (websocketConnection, connectionRequest) => {
      const [_path, params] = connectionRequest?.url?.split('?');

      const connectionParams = params ? queryString.parse(params) : {};

      // NOTE: connectParams are not used here but good to understand how to get
      // to them if you need to pass data with the connection to identify it (e.g., a userId).
      console.log(connectionParams);

      websocketConnection.on('message', (message) => {
        const data = JSON.parse(message).content;
        console.log(data);

        websocketServer.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            console.log(`sending back: ${data}`);
            client.send(
              Buffer.from(
                JSON.stringify({
                  source: 'server',
                  content: `You sent: ${data}`,
                }),
              ),
              { binary: false },
            );
          }
        });
      });
    },
  );

  return websocketServer;
};

module.exports = websockets;
