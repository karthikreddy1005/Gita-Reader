/**
 * Signs release builds with the Play upload key.
 *
 * Reads ../keystore.properties (project root, gitignored). Without that file,
 * release falls back to the debug key, so a fresh clone still builds.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// with-release-signing';

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    let gradle = mod.modResults.contents;

    if (!gradle.includes(MARKER)) {
      gradle = gradle.replace(
        /signingConfigs \{\n/,
        `signingConfigs { ${MARKER}
        release {
            def props = new Properties()
            def file = rootProject.file('../keystore.properties')
            if (file.exists()) {
                file.withInputStream { props.load(it) }
                storeFile new File(props['storeFile'])
                storePassword props['storePassword']
                keyAlias props['keyAlias']
                keyPassword props['keyPassword']
            }
        }
`
      );
    }

    gradle = gradle.replace(
      /(release \{\n\s*\/\/ Caution![^\n]*\n[^\n]*\n\s*)signingConfig(\s*=\s*|\s+)signingConfigs\.debug/,
      "$1signingConfig$2rootProject.file('../keystore.properties').exists() ? signingConfigs.release : signingConfigs.debug"
    );

    mod.modResults.contents = gradle;
    return mod;
  });
};
