const { withAppBuildGradle } = require('expo/config-plugins')

const loadKeys = `// The release key lives outside the project: TIPTAG_RELEASE_KEYS or ~/Android/keys/tiptag-release.properties.
def releaseKeys = new Properties()
def releaseKeysFile = file(System.getenv("TIPTAG_RELEASE_KEYS") ?: "\${System.getProperty('user.home')}/Android/keys/tiptag-release.properties")
if (releaseKeysFile.exists()) releaseKeysFile.withInputStream { releaseKeys.load(it) }

android {`

const releaseConfig = `
        if (releaseKeys.storeFile) {
            release {
                storeFile file(releaseKeys.storeFile)
                storePassword releaseKeys.storePassword
                keyAlias releaseKeys.keyAlias
                keyPassword releaseKeys.keyPassword
            }
        }`

const steps = [
  [/^android \{/m, loadKeys],
  [/(signingConfigs \{\s*debug \{[^}]*\})/, `$1${releaseConfig}`],
  [
    /(\n(\s*)release \{\n)(?:\s*\/\/.*\n)*\s*signingConfig signingConfigs\.debug/,
    '$1$2    // Without the release key (a fresh clone), release builds fall back to the debug key.\n' +
      '$2    signingConfig releaseKeys.storeFile ? signingConfigs.release : signingConfigs.debug',
  ],
]

function addReleaseSigning(gradle) {
  if (gradle.includes('releaseKeys')) {
    return gradle
  }
  return steps.reduce((text, [pattern, replacement]) => {
    if (!pattern.test(text)) {
      throw new Error(`with-release-signing: ${pattern} not found in app/build.gradle`)
    }
    return text.replace(pattern, replacement)
  }, gradle)
}

// Signs release builds with your own key when its properties file is there (storeFile, storePassword,
// keyAlias, keyPassword). Without it they keep the debug key.
module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = addReleaseSigning(mod.modResults.contents)
    return mod
  })

module.exports.addReleaseSigning = addReleaseSigning
