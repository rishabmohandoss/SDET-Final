const suggest = ({ days, rainy = false, travelerType, children = 0, international = false, month }) => {
  const out = [];
  const add = (group, ...items) => items.forEach((text) => out.push({ group, text }));
  add('Documents', 'Photo ID', 'Boarding passes', 'Health insurance card');
  if (international) add('Documents', 'Passport', 'Check entry requirements', 'Power adapter');
  add('Clothing', `Tops x${Math.min(days, 7)}`, `Underwear x${Math.min(days + 1, 8)}`, 'Comfortable walking shoes', 'Sleepwear');
  add('Toiletries', 'Toothbrush and toothpaste', 'Medications');
  add('Electronics', 'Phone charger');
  if (rainy) add('Weather', 'Rain jacket', 'Compact umbrella', 'Water resistant shoes');
  if ([12, 1, 2].includes(month)) add('Weather', 'Warm layer');
  if ([6, 7, 8].includes(month)) add('Weather', 'Sunscreen', 'Sun hat');
  if (travelerType === 'family' || children > 0) add('Family', 'Snacks', 'Entertainment for the kids', 'Child documents');
  if (travelerType === 'couple') add('Extras', 'Dinner outfit');
  if (travelerType === 'friends') add('Extras', 'Portable speaker');
  if (travelerType === 'solo') add('Extras', 'Portable battery');
  return out;
};
module.exports = { suggest };
