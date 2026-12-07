const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// La logique de jeu est partagée avec le site (../src) : Metro doit la surveiller,
// et résoudre les dépendances de ces fichiers depuis mobile/node_modules.
config.watchFolders = [path.resolve(__dirname, '../src')];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];

module.exports = config;
