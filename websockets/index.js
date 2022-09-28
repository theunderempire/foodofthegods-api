var app = require('../fotg');
var jwt = require('jsonwebtoken');
var queryString = require('query-string');
const WebSocket = require('ws');
var IngredientService = require('../services/ingredients.service');
var ingredientService = new IngredientService();

const websockets = (expressServer) => {
  const users = [];
  const websocketServer = new WebSocket.Server({
    noServer: true,
    path: '/websockets',
  });

  expressServer.on('upgrade', (request, socket, head) => {
    websocketServer.handleUpgrade(request, socket, head, (websocket) => {
      websocketServer.emit('connection', websocket, request);
    });
  });

  websocketServer.on('connection', (websocketConnection, connectionRequest) => {
    const [_path, params] = connectionRequest?.url?.split('?');
    const connectionParams = params ? queryString.parse(params) : {};
    websocketConnection.userId = connectionParams.userId;

    websocketConnection.on('message', (message) => {
      let req;
      const data = JSON.parse(message);
      const token = data.token;
      // const model = {
      //   token: string;
      //   list: UserIngredientListDto;
      // };

      jwt.verify(token, app.get('superSecret'), function (err, decoded) {
        if (err) {
          message.client.send({ msg: 'invalid token' });
        } else {
          let client = null;
          const clientIterator = websocketServer.clients.values();

          for (const v of clientIterator) {
            if (v.userId === decoded.username) {
              client = v;
              break;
            }
          }

          decodedInfo = decoded;
          req = {
            decoded: decoded,
            params: {
              userId: decoded.username,
            },
          };

          ingredientService.getIngredientListForWSUser(
            req,
            app.db,
            function (response) {
              client.send(response);
            }
          );
        }
      });

      // if (data === []) {
      //   ingredientService.getIngredientListForUser()
      // }

      // websocketServer.clients.forEach((client) => {
      //   if (client.readyState === WebSocket.OPEN) {
      //     console.log(`sending back: ${data}`);
      //     client.send(
      //       Buffer.from(
      //         JSON.stringify({
      //           source: 'server',
      //           content: `You sent: ${data}`,
      //         }),
      //       ),
      //       { binary: false },
      //     );
      //   }
      // });
    });
  });

  return websocketServer;
};

module.exports = websockets;
