const { withMainActivity } = require('expo/config-plugins')

const override = `
  // Wallet requests go straight to the wallet picked at connect, not through Android's chooser.
  override fun startActivityForResult(intent: Intent, requestCode: Int, options: Bundle?) {
    WalletPin.direct(this, intent)
    super.startActivityForResult(intent, requestCode, options)
  }
}
`

const steps = [
  [/^import android\.os\.Bundle$/m, 'import android.content.Intent\nimport android.os.Bundle'],
  [/^import expo\.modules\.ReactActivityDelegateWrapper$/m, '$&\nimport run.rings.tiptag.wallets.WalletPin'],
  [/\n}\s*$/, `\n${override}`],
]

function addWalletPin(activity) {
  if (activity.includes('WalletPin')) {
    return activity
  }
  return steps.reduce((text, [pattern, replacement]) => {
    if (!pattern.test(text)) {
      throw new Error(`with-wallet-pin: ${pattern} not found in MainActivity.kt`)
    }
    return text.replace(pattern, replacement)
  }, activity)
}

module.exports = function withWalletPin(config) {
  return withMainActivity(config, (mod) => {
    mod.modResults.contents = addWalletPin(mod.modResults.contents)
    return mod
  })
}

module.exports.addWalletPin = addWalletPin
