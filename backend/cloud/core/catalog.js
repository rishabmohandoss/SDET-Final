const db = require('./db');
const plain = async (className, where) => (await db.all(db.query(className, where))).map((o) => ({ ...o.attributes }));
module.exports = {
  airports: () => plain('Airport'),
  destinations: () => plain('Destination', { active: true }),
};
