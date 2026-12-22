// Android'de ana ekranda görünen uygulama adını ayarlar (iPhone'da CFBundleDisplayName kullanılır).
const { withStringsXml, AndroidConfig } = require('expo/config-plugins');

module.exports = function withAndroidLabel(config, label) {
  return withStringsXml(config, (c) => {
    c.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: 'app_name', translatable: 'false' }, _: label }],
      c.modResults
    );
    return c;
  });
};
