const mongoose = require('mongoose');
const MongooseUser = require('./User');
const MongoosePost = require('./Post');
const MongooseComment = require('./Comment');
const { LocalUser, LocalPost, LocalComment } = require('../config/localStore');

const isDbReady = () => mongoose.connection.readyState === 1;

// Dynamic proxy handler that routes to Mongoose when connected, or LocalStore when offline
const createProxy = (MongooseModel, LocalModel) => {
  return new Proxy(MongooseModel, {
    get(target, prop) {
      if (isDbReady()) {
        return target[prop];
      }
      if (prop in LocalModel) {
        return LocalModel[prop];
      }
      return target[prop];
    }
  });
};

module.exports = {
  User: createProxy(MongooseUser, LocalUser),
  Post: createProxy(MongoosePost, LocalPost),
  Comment: createProxy(MongooseComment, LocalComment),
  isDbReady
};
