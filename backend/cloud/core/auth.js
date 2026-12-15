const E = require('./errors');
const db = require('./db');

const requireUser = (request) => {
  const { user } = request;
  if (!user) throw E.FORBIDDEN('Sign in first');
  if (user.get('isDisabled')) throw E.FORBIDDEN('This account is disabled');
  return user;
};
const isAdmin = async (user) => {
  const role = await db.first('_Role', { name: 'Admin' });
  if (!role) return false;
  return !!(await role.getUsers().query().equalTo('objectId', user.id).first(db.MASTER));
};
const requireAdmin = async (request) => {
  const user = requireUser(request);
  if (!(await isAdmin(user))) throw E.FORBIDDEN('Admin only');
  return user;
};
const requireMaster = (request) => {
  if (!request.master) throw E.FORBIDDEN('Master key only');
};
const ownerAcl = (user) => {
  const acl = new Parse.ACL();
  acl.setReadAccess(user.id, true);
  return acl;
};
const userPointer = (id) => Parse.User.createWithoutData(id);

module.exports = { requireUser, requireAdmin, requireMaster, isAdmin, ownerAcl, userPointer };
