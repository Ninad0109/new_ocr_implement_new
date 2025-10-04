// A common Knex configuration example
module.exports = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: './db.sqlite3' // Make sure this path is correct
    },
    useNullAsDefault: true,
    migrations: {
      directory: './migrations'
    }
  }
};