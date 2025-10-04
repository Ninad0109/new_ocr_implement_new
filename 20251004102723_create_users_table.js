

exports.up = function(knex) {
  return knex.schema.createTable('soil_reports', table => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().references('id').inTable('users');
    table.float('ph').nullable(); 
    table.float('nitrogen').nullable();
    table.float('phosphorus').nullable();
    table.float('potassium').nullable();
    table.float('organic_carbon').nullable();
    table.timestamps(true, true);
  });
};
exports.down = function(knex) {
  return knex.schema.dropTableIfExists('soil_reports');
};