const { run } = require('../lib/rest');
run(async () => {
  await require('./holidays')();
  await require('./catalog')();
});
