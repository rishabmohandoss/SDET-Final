// The Parse SDK asks Node's `crypto` for randomUUID, which React Native does not have.
// Point only Parse's import at a small shim. Parse uses it for ids (installation id, request ids), never for secrets.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'crypto' && context.originModulePath.includes(`${path.sep}node_modules${path.sep}parse${path.sep}`)) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'src', 'shims', 'crypto.js') };
  }
  return (upstream ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
