// Only cloud/ is deployed, so copy the single source of constants into it.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
fs.mkdirSync(path.join(root, 'cloud/generated'), { recursive: true });
fs.copyFileSync(path.join(root, 'config/constants.js'), path.join(root, 'cloud/generated/constants.js'));
