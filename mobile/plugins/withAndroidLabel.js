/**
 * Nom affiché sous l'icône Android.
 * `expo.name` reste « Plus1 » : il sert aussi à nommer les projets natifs, où « +1 » deviendrait « 1 ».
 * Sur iOS, `ios.infoPlist.CFBundleDisplayName` suffit.
 */
const { AndroidConfig, withStringsXml } = require('expo/config-plugins');

module.exports = (config, { label }) =>
  withStringsXml(config, mod => {
    const item = AndroidConfig.Resources.buildResourceItem({ name: 'app_name', value: label });
    mod.modResults = AndroidConfig.Strings.setStringItem([item], mod.modResults);
    return mod;
  });
