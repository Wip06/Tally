// L'environnement de jest-expo, avec CanvasKit (Skia compilé pour le web) : les dés y sont réellement
// dessinés. CanvasKit est évalué dans le contexte même des tests, sans quoi il ne reconnaîtrait pas
// leurs tableaux (il les vérifie avec instanceof).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ExpoEnvironment = require('jest-expo/src/preset/nativeEnvironment');

const file = require.resolve('canvaskit-wasm/bin/full/canvaskit.js');
const source = `(function (require, __dirname, module, exports) {\n${fs.readFileSync(file, 'utf8')}\nreturn CanvasKitInit;\n})`;

module.exports = class SkiaEnvironment extends ExpoEnvironment {
  async setup() {
    await super.setup();
    const load = vm.runInContext(source, this.getVmContext(), { filename: file });
    const CanvasKitInit = load(require, path.dirname(file), undefined, undefined);
    this.global.CanvasKit = await CanvasKitInit({});
  }
};
