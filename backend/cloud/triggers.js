const C = require('./generated/constants');
const E = require('./core/errors');
const V = require('./core/validate');

Parse.Cloud.beforeSave(Parse.User, (request) => {
  const user = request.object;
  const isNew = user.isNew();
  if (!request.master) {
    // Schema defaults are filled in before this trigger runs, so a new row is checked by value.
    for (const key of ['isDisabled', 'disabledReason']) {
      if (isNew ? !!user.get(key) : user.dirty(key)) throw E.FORBIDDEN(`${key} cannot be changed`);
    }
  }
  if (isNew) {
    for (const [k, v] of Object.entries({ ...C.USER_DEFAULTS, notificationsEnabled: true, isDisabled: false })) {
      if (user.get(k) === undefined) user.set(k, v);
    }
  }
  const inRange = (key, [min, max]) => {
    const v = user.get(key);
    if (user.dirty(key) && v !== undefined && !(Number.isInteger(v) && v >= min && v <= max)) {
      throw E.VALIDATION(`${key} must be from ${min} to ${max}`);
    }
  };
  inRange('ptoAnnualDays', C.PTO_ANNUAL_RANGE);
  inRange('ptoCapPerTrip', C.PTO_CAP_RANGE);
  if (user.dirty('timezone') && !V.isTimeZone(user.get('timezone'))) throw E.VALIDATION('timezone is not recognized');
});

// A new user's row is readable and writable by that user only.
Parse.Cloud.afterSave(Parse.User, async (request) => {
  if (request.original) return;
  const user = request.object;
  const acl = new Parse.ACL();
  acl.setReadAccess(user.id, true);
  acl.setWriteAccess(user.id, true);
  const copy = Parse.User.createWithoutData(user.id);
  copy.setACL(acl);
  await copy.save(null, { useMasterKey: true });
});

Parse.Cloud.beforeLogin((request) => {
  if (request.object.get('isDisabled')) throw E.FORBIDDEN('This account is disabled');
});

Parse.Cloud.beforeSave('Trip', (request) => {
  if (!request.master) throw E.FORBIDDEN('Trips are changed through Cloud Functions');
});
