const db = require('./db');
const E = require('./errors');

const RANK = { viewer: 1, editor: 2, owner: 3 };

// Load a trip and confirm the caller is an accepted member with at least `need`.
// Outsiders get NOT_FOUND so trip ids reveal nothing.
const access = async (user, tripId, need = 'viewer') => {
  const trip = await db.get('Trip', tripId, 'Trip');
  const member = await db.first('TripMember', { trip, user, status: 'accepted' });
  if (!member) throw E.NOT_FOUND('Trip not found');
  const role = member.get('role');
  if (RANK[role] < RANK[need]) throw E.FORBIDDEN(`This needs ${need} access; you are a ${role}`);
  return { trip, role, member };
};

const roleName = (tripId) => `trip_${tripId}`;
const tripRole = (tripId) => db.first('_Role', { name: roleName(tripId) });
const tripAcl = (tripId) => {
  const acl = new Parse.ACL();
  acl.setRoleReadAccess(roleName(tripId), true);
  return acl;
};
const setRoleMember = async (tripId, userId, present) => {
  const role = await tripRole(tripId);
  if (!role) return;
  role.getUsers()[present ? 'add' : 'remove'](Parse.User.createWithoutData(userId));
  await role.save(null, db.MASTER);
};

module.exports = { access, roleName, tripRole, tripAcl, setRoleMember };
