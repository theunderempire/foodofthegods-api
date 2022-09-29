var RequestService = require('./request.service');
var requestService = new RequestService();

var IngredientService = function () {
  this.addOrUpdateIngredient = addOrUpdateIngredient;
  this.getIngredientListForUser = getIngredientListForUser;
  this.getIngredientListForWSUser = getIngredientListForWSUser;
  this.addOrUpdateIngredientWS = addOrUpdateIngredientWS;

  // Updates the list for the user with the passed id with the request body
  function addOrUpdateIngredient(req, res) {
    var id = req.params.userId;
    var collection = getIngredientListCollection(req);

    if (requestService.checkUser(req, id)) {
      collection.update(
        { "userId": id },
        {
          "userId": id,
          "ingredientList": req.body.ingredientList,
          "completedList": req.body.completedList
        },
        { 'upsert': true },
        function (err, result) {
          requestService.printMsg(res, err, 'list updated');
        }
      );
    } else {
      requestService.returnUnauthorized(res);
    }
  }

  function addOrUpdateIngredientWS(req, db, callback) {
    var id = req.params.userId;
    var collection = getIngredientListCollectionWS(db);

    if (requestService.checkUser(req, id)) {
      collection.update(
        { "userId": id },
        {
          "userId": id,
          "ingredientList": req.body.ingredientList,
          "completedList": req.body.completedList
        },
        { 'upsert': true },
        function (err, result) {
          callback(result);
        }
      );
    } else {
      callback({ msg: "unauthorized" });
    }
  }

  function getIngredientListForWSUser(req, db, callback) {
    var id = req.params.userId;
    var collection = getIngredientListCollectionWS(db);

    if (requestService.checkUser(req, id)) {
      collection.find({ "userId": id }, {}, function (e, docs) {
        callback(JSON.stringify({list: docs[0].ingredientList}));
      });
    } else {
      callback({ msg: "unauthorized" });
    }
  }

  // TODO: Remove this once WS works
  // Returns the ingredient list for a specific user
  function getIngredientListForUser(req, res) {
    var id = req.params.userId;
    var collection = getIngredientListCollection(req);

    if (requestService.checkUser(req, id)) {
      collection.find({ "userId": id }, {}, function (e, docs) {
        res.json({ success: true, data: docs });
      });
    } else {
      requestService.returnUnauthorized(res);
    }
  }

  // Returns the 'recipelist' collection from the db
  function getIngredientListCollection(req) {
    return requestService.getCollection(req, 'ingredientlist');
  }

  function getIngredientListCollectionWS(db) {
    return db.get('ingredientlist')
  }
};

module.exports = IngredientService;

