const E = require('./errors');
const MASTER = { useMasterKey: true };

const query = (className, where = {}) => {
  const q = new Parse.Query(className);
  for (const [k, v] of Object.entries(where)) q.equalTo(k, v);
  return q;
};
const all = (q) => q.findAll(MASTER);
const first = (className, where) => query(className, where).ascending('createdAt').first(MASTER);
const get = async (className, id, label = className) => {
  const obj = typeof id === 'string' && id ? await query(className, { objectId: id }).first(MASTER) : null;
  if (!obj) throw E.NOT_FOUND(`${label} not found`);
  return obj;
};
const create = (className, values, acl) => {
  const obj = new Parse.Object(className);
  obj.set(values);
  if (acl) obj.setACL(acl);
  return obj.save(null, MASTER);
};
const save = (obj, values) => {
  if (values) obj.set(values);
  return obj.save(null, MASTER);
};
const destroy = (objs) => Parse.Object.destroyAll(objs, MASTER);

// The schema API cannot create unique indexes. Save, then keep only the oldest match.
const createUnique = async (className, where, values, acl) => {
  const existing = await first(className, where);
  if (existing) return { object: existing, created: false };
  const mine = await create(className, { ...where, ...values }, acl);
  const winner = await query(className, where).ascending('createdAt,objectId').first(MASTER);
  if (winner.id === mine.id) return { object: mine, created: true };
  await mine.destroy(MASTER);
  return { object: winner, created: false };
};

// Plain JSON for responses, without ACLs.
const json = (obj) => {
  const out = obj.toJSON();
  delete out.ACL;
  return out;
};

module.exports = { MASTER, query, all, first, get, create, save, destroy, createUnique, json };
