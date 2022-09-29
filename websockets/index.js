var app = require('../fotg');
var jwt = require('jsonwebtoken');
var queryString = require('query-string');
const WebSocket = require('ws');
var IngredientService = require('../services/ingredients.service');
var ingredientService = new IngredientService();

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

  websocketServer.on('connection', (websocketConnection, connectionRequest) => {
    const [_path, params] = connectionRequest?.url?.split('?');
    const connectionParams = params ? queryString.parse(params) : {};
    websocketConnection.userId = connectionParams.userId;
    websocketConnection.send(JSON.stringify({ msg: 'connected' }));

    websocketConnection.on('message', (message) => {
      let req;
      const data = JSON.parse(message);
      const token = data.token;

      jwt.verify(token, app.get('superSecret'), function (err, decoded) {
        if (!err) {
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

          // Initial list request
          if (data.init) {
            console.log('init request');
            sendCollection(req, app.db, client);
          }
          // An update push
          else {
            console.log('update request');

            req.body = {
              ingredientList: data.list,
              userId: decoded.username,
              completedList: null,
            };

            ingredientService.addOrUpdateIngredientWS(
              req,
              app.db,
              function (res) {
                console.log(res);
                sendCollectionToAllWithUserId(req, app.db);
              }
            );
          }
        }
      });
    });
  });

  function sendCollection(req, db, client) {
    ingredientService.getIngredientListForWSUser(req, db, function (response) {
      client.send(response, { binary: false });
    });
  }

  function sendCollectionToAllWithUserId(req, db) {
    ingredientService.getIngredientListForWSUser(req, db, function (response) {
      const clients = [];

      const clientIterator = websocketServer.clients.values();

      for (const v of clientIterator) {
        if (v.userId === req.decoded.username) {
          console.log('client pushed');
          clients.push(v);
        }
      }

      clients.forEach(function (client) {
        if (client.readyState === WebSocket.OPEN) {
          console.log('message sent');
          client.send(response, { binary: false });
        }
      });
    });
  }

  return websocketServer;
};

module.exports = websockets;
