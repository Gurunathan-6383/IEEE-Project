
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ieee_projects_madurai_new',

  // TiDB Cloud secure SSL connection
  ssl: process.env.DB_SSL === 'true'
    ? {
        rejectUnauthorized: true
      }
    : undefined,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: false,
});

pool.getConnection()
  .then((connection) => {
    console.log(`Connected to MySQL/TiDB: ${process.env.DB_NAME || 'ieee_projects_madurai_new'}`);
    connection.release();
  })
  .catch((error) => {
    console.error('MySQL connection error:', error.message);
  });

module.exports = pool;
