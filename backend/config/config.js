'use strict';

require('dotenv').config();

const connection = {
  username: process.env.DB_USER || 'synergy_exam',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'synergy_exam',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 5432),
  dialect: 'postgres',
  logging: false
};

module.exports = {
  development: connection,
  test: { ...connection, database: process.env.DB_TEST_NAME || 'synergy_exam_test' },
  production: connection
};
