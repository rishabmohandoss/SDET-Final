const C = require('../generated/constants');
const db = require('./db');

const getSetting = async (key) => {
  const row = await db.first('AppSetting', { key });
  const value = row && row.get('value');
  return value && value.v !== undefined ? value.v : C.APP_SETTING_DEFAULTS[key];
};
// AppSetting.value is an Object column, so scalars are wrapped as { v }.
const setSetting = async (key, v) => {
  const row = await db.first('AppSetting', { key });
  if (row) return db.save(row, { value: { v } });
  return db.createUnique('AppSetting', { key }, { value: { v } });
};
module.exports = { getSetting, setSetting };
