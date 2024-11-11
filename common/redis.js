const redis = require('redis');
const db = require('../models');
let client = '';

client = redis.createClient();
client.select(process.env.redisDBInstance);

client.on('error', (err) => {
  console.log("Error Connecting to Redis Server");
  console.log(err);
});

module.exports = client