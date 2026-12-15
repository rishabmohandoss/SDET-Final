const C = require('../generated/constants');
const db = require('../core/db');
const E = require('../core/errors');
const V = require('../core/validate');
const T = require('../core/tripaccess');
const catalog = require('../core/catalog');
const { requireUser } = require('../core/auth');
const { createNotification } = require('../core/notify');
const D = require('../lib/dates');
const W = require('../lib/windows');
const Costs = require('../lib/costs');
const pto = require('../lib/pto');
const K = require('../lib/dedupe');
const { observedSet } = require('../lib/holidays');
const { ownedTrips, destinationBySlug } = require('./accounts');

const CHILDREN = ['TripMember', 'ItineraryItem', 'Expense', 'PackingItem'];

const tripFields = (p, partial) => {
  const o = { optional: true };
  const req = { optional: partial };
  return V.compact({
    title: V.str(p, 'title', { ...o, max: 80 }),
    destinationSlug: V.str(p, 'destinationSlug', { ...req, max: 80 }),
    startDate: V.date(p, 'startDate', req),
    endDate: V.date(p, 'endDate', req),
    originIata: V.str(p, 'originIata', { ...o, max: 3 }),
    travelerType: V.oneOf(p, 'travelerType', { ...o, values: ['solo', 'couple', 'family', 'friends'] }),
    adults: V.int(p, 'adults', { ...o, min: 1, max: 12 }),
    children: V.int(p, 'children', { ...o, max: 12 }),
    budgetCents: V.int(p, 'budgetCents', o),
    budgetType: V.oneOf(p, 'budgetType', { ...o, values: ['strict', 'flexible'] }),
    flexPct: V.int(p, 'flexPct', { ...o, max: 100 }),
    status: V.oneOf(p, 'status', { ...o, values: ['draft', 'planned', 'past', 'cancelled'] }),
  });
};

// Derive the calendar fields from the dates; the client never supplies PTO.
const calendar = (startDate, endDate) => {
  const days = D.diffDays(startDate, endDate) + 1;
  if (days < 1 || days > C.MAX_WINDOW_DAYS) throw E.VALIDATION(`A trip must be 1 to ${C.MAX_WINDOW_DAYS} days`);
  const w = W.describe(startDate, endDate, observedSet(Number(startDate.slice(0, 4))));
  return { ptoDates: w.ptoDates, ptoDays: w.ptoDays, daysOff: w.daysOff, freeDays: w.freeDays, windowKey: w.windowKey };
};

// PTO belongs to the trip owner, and is counted in the year the trip starts.
const checkPto = async (owner, trip, excludeId) => {
  if (trip.status === 'cancelled') return;
  const year = Number(trip.startDate.slice(0, 4));
  const reason = pto.violation({
    ptoDays: trip.ptoDays,
    capPerTrip: owner.get('ptoCapPerTrip') ?? C.USER_DEFAULTS.ptoCapPerTrip,
    annual: owner.get('ptoAnnualDays') ?? C.USER_DEFAULTS.ptoAnnualDays,
    reservedDays: pto.reserved(await ownedTrips(owner), year, excludeId),
  });
  if (reason) throw E.PTO_CAP(reason);
};

const computeEstimate = async (trip) => {
  const destination = (await destinationBySlug(trip.destinationSlug)).attributes;
  const origin = trip.originIata && (await catalog.airports()).find((a) => a.iata === trip.originIata);
  if (!origin) return null;
  return Costs.estimateTripCost({ origin, destination, startDate: trip.startDate, days: trip.daysOff, adults: trip.adults, children: trip.children });
};

Parse.Cloud.define('createTrip', async (request) => {
  const user = requireUser(request);
  const f = tripFields(request.params, false);
  const destination = await destinationBySlug(f.destinationSlug);
  const data = {
    title: destination.get('name'), adults: 1, children: 0, travelerType: 'solo', status: 'draft',
    budgetType: 'strict', flexPct: C.DEFAULT_FLEX_PCT, originIata: (user.get('homeAirportIatas') || [])[0],
    ...f, ...calendar(f.startDate, f.endDate),
  };
  if (data.originIata && !(await db.first('Airport', { iata: data.originIata }))) throw E.VALIDATION('originIata is not a known airport');
  await checkPto(user, data);
  const estimate = await computeEstimate(data);

  const trip = await db.create('Trip', V.compact({ ...data, owner: user, estimate: estimate || undefined, estimateAt: estimate ? new Date() : undefined }), new Parse.ACL());
  const role = new Parse.Role(T.roleName(trip.id), new Parse.ACL());
  role.getUsers().add(user);
  await role.save(null, db.MASTER);
  trip.setACL(T.tripAcl(trip.id));
  await db.save(trip);
  await db.create('TripMember', { trip, user, role: 'owner', status: 'accepted' }, T.tripAcl(trip.id));
  return db.json(trip);
});

Parse.Cloud.define('updateTrip', async (request) => {
  const user = requireUser(request);
  const tripId = V.str(request.params, 'tripId');
  const { trip } = await T.access(user, tripId, 'editor');
  const f = tripFields(request.params, true);
  if (f.destinationSlug) await destinationBySlug(f.destinationSlug);
  if (f.originIata && !(await db.first('Airport', { iata: f.originIata }))) throw E.VALIDATION('originIata is not a known airport');
  const next = { ...trip.attributes, ...f };
  Object.assign(f, calendar(next.startDate, next.endDate));
  Object.assign(next, f);
  const owner = await new Parse.Query(Parse.User).get(trip.get('owner').id, db.MASTER);
  // Only changes that can raise PTO use are checked, so other edits never get stuck.
  if (['startDate', 'endDate'].some((k) => next[k] !== trip.get(k)) || (trip.get('status') === 'cancelled' && next.status !== 'cancelled')) {
    await checkPto(owner, next, trip.id);
  }
  const priceKeys = ['destinationSlug', 'startDate', 'endDate', 'originIata', 'adults', 'children'];
  if (priceKeys.some((k) => next[k] !== trip.get(k))) {
    const estimate = await computeEstimate(next);
    if (estimate) Object.assign(f, { estimate, estimateAt: new Date() });
  }
  if (['startDate', 'endDate', 'destinationSlug'].some((k) => next[k] !== trip.get(k))) {
    trip.unset('lastWeatherSig');
    trip.unset('rainDays');
  }
  return db.json(await db.save(trip, f));
});

Parse.Cloud.define('deleteTrip', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'), 'owner');
  for (const className of CHILDREN) await db.destroy(await db.all(db.query(className, { trip })));
  const role = await T.tripRole(trip.id);
  if (role) await role.destroy(db.MASTER);
  await trip.destroy(db.MASTER);
  return { deleted: true };
});

Parse.Cloud.define('listTrips', async (request) => {
  const user = requireUser(request);
  const memberships = await db.all(db.query('TripMember', { user, status: 'accepted' }).include('trip'));
  return memberships.filter((m) => m.get('trip') && m.get('trip').get('startDate'))
    .map((m) => ({ ...db.json(m.get('trip')), myRole: m.get('role') }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
});

Parse.Cloud.define('getTrip', async (request) => {
  const user = requireUser(request);
  const { trip, role } = await T.access(user, V.str(request.params, 'tripId'));
  const members = await db.all(db.query('TripMember', { trip }).containedIn('status', ['accepted', 'pending']).include('user'));
  const items = await db.query('ItineraryItem', { trip }).ascending('dayIndex,position').limit(1000).find(db.MASTER);
  return {
    trip: db.json(trip), myRole: role,
    members: members.map((m) => ({
      memberId: m.id, role: m.get('role'), status: m.get('status'),
      userId: m.get('user') && m.get('user').id,
      displayName: m.get('user') && (m.get('user').get('displayName') || m.get('user').get('username')),
      invitedEmail: role === 'owner' ? m.get('invitedEmail') : undefined,
    })),
    itinerary: items.map(db.json),
  };
});

Parse.Cloud.define('estimateTrip', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'), 'editor');
  const estimate = await computeEstimate(trip.attributes);
  if (!estimate) throw E.VALIDATION('Set originIata on the trip first');
  await db.save(trip, { estimate, estimateAt: new Date() });
  return { estimate, estimateLabel: 'Estimate, not a quote', moneyUnit: 'cents' };
});

const memberOf = async (user, memberId) => {
  const member = await db.get('TripMember', memberId, 'Member');
  const { trip } = await T.access(user, member.get('trip').id, 'owner');
  return { member, trip };
};

Parse.Cloud.define('inviteMember', async (request) => {
  const user = requireUser(request);
  const p = request.params;
  const { trip } = await T.access(user, V.str(p, 'tripId'), 'owner');
  const email = V.str(p, 'email', { max: 120 }).trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw E.VALIDATION('email is not valid');
  const role = V.oneOf(p, 'role', { values: ['editor', 'viewer'] });
  const invitee = await new Parse.Query(Parse.User).equalTo('email', email).first(db.MASTER);
  if (invitee && await db.first('TripMember', { trip, user: invitee, status: 'accepted' })) throw E.VALIDATION('That person is already a member');
  const expiresAt = new Date(Date.now() + C.INVITE_EXPIRY_DAYS * D.DAY);
  const { object: member, created } = await db.createUnique('TripMember', { trip, invitedEmail: email, status: 'pending' },
    { role, invitedBy: user, expiresAt }, T.tripAcl(trip.id));
  if (!created) await db.save(member, { role, expiresAt });
  if (invitee) {
    await createNotification({
      userId: invitee.id, type: 'trip_invite', title: 'Trip invitation',
      body: `${user.get('displayName') || 'Someone'} invited you to ${trip.get('title')}`,
      data: { memberId: member.id, tripId: trip.id }, dedupeKey: K.invite(member.id),
    });
  }
  return { memberId: member.id, expiresAt };
});

// Lets someone who signed up after being invited find the invitation.
Parse.Cloud.define('listMyInvites', async (request) => {
  const user = requireUser(request);
  const email = (user.get('email') || '').toLowerCase();
  if (!email) return [];
  const rows = await db.all(db.query('TripMember', { invitedEmail: email, status: 'pending' }).greaterThan('expiresAt', new Date()).include('trip'));
  return rows.map((m) => ({ memberId: m.id, role: m.get('role'), tripTitle: m.get('trip').get('title'), expiresAt: m.get('expiresAt') }));
});

Parse.Cloud.define('respondToInvite', async (request) => {
  const user = requireUser(request);
  const member = await db.get('TripMember', V.str(request.params, 'memberId'), 'Invitation');
  const accept = V.bool(request.params, 'accept');
  const email = (user.get('email') || '').toLowerCase();
  if (!email || member.get('invitedEmail') !== email) throw E.NOT_FOUND('Invitation not found');
  if (member.get('status') !== 'pending') throw E.VALIDATION('This invitation was already answered');
  if (member.get('expiresAt') < new Date()) throw E.VALIDATION('This invitation has expired');
  const trip = member.get('trip');
  if (accept && await db.first('TripMember', { trip, user, status: 'accepted' })) throw E.VALIDATION('You are already a member');
  await db.save(member, { user, status: accept ? 'accepted' : 'declined' });
  if (accept) await T.setRoleMember(trip.id, user.id, true);
  return { tripId: trip.id, status: member.get('status') };
});

Parse.Cloud.define('changeMemberRole', async (request) => {
  const user = requireUser(request);
  const role = V.oneOf(request.params, 'role', { values: ['editor', 'viewer'] });
  const { member } = await memberOf(user, V.str(request.params, 'memberId'));
  if (member.get('role') === 'owner') throw E.VALIDATION('The owner role cannot be changed');
  await db.save(member, { role });
  return { memberId: member.id, role };
});

const drop = async (member, tripId) => {
  const userId = member.get('user') && member.get('user').id;
  const wasAccepted = member.get('status') === 'accepted';
  await db.save(member, { status: 'removed' });
  if (wasAccepted && userId) await T.setRoleMember(tripId, userId, false);
};

Parse.Cloud.define('removeMember', async (request) => {
  const user = requireUser(request);
  const { member, trip } = await memberOf(user, V.str(request.params, 'memberId'));
  if (member.get('role') === 'owner') throw E.VALIDATION('The owner cannot be removed');
  await drop(member, trip.id);
  return { removed: true };
});

Parse.Cloud.define('leaveTrip', async (request) => {
  const user = requireUser(request);
  const { trip, member, role } = await T.access(user, V.str(request.params, 'tripId'));
  if (role === 'owner') throw E.VALIDATION('The owner cannot leave; delete the trip instead');
  await drop(member, trip.id);
  return { left: true };
});

