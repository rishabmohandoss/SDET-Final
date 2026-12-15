// Says whether the server accepts each key in .env. Prints no key.
require('./lib/rest');

const check = async (label, header, value) => {
  const res = await fetch(`${process.env.PARSE_SERVER_URL}/classes/KeyCheck?limit=0`, {
    headers: { 'X-Parse-Application-Id': process.env.PARSE_APP_ID, [header]: value || '' },
  });
  const body = await res.json().catch(() => ({}));
  const rejected = res.status === 401 || body.error === 'unauthorized';
  console.log(`${label}: ${rejected ? 'REJECTED' : 'accepted'} (HTTP ${res.status}${body.error ? `, ${body.error}` : ''})`);
};

(async () => {
  await check('JavaScript key', 'X-Parse-Javascript-Key', process.env.PARSE_JS_KEY);
  await check('REST API key', 'X-Parse-REST-API-Key', process.env.PARSE_REST_KEY);
  await check('Master key', 'X-Parse-Master-Key', process.env.PARSE_MASTER_KEY);
  await check('Control (a wrong key)', 'X-Parse-Javascript-Key', 'definitely-not-the-key');
})();
