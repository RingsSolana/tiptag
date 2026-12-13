package run.rings.tiptag.wallets

import android.content.Context
import android.content.Intent
import android.content.pm.ResolveInfo
import android.net.Uri

// Android shows its app chooser on every wallet request unless the request names the wallet's package.
object WalletPin {
  private const val PREFS = "tiptag-wallet"
  private const val KEY = "package"
  private const val SCHEME = "solana-wallet"

  private val probe = Intent(Intent.ACTION_VIEW, Uri.parse("$SCHEME:/v1/associate/local?association=x&port=1"))
    .addCategory(Intent.CATEGORY_BROWSABLE)

  @Suppress("DEPRECATION")
  fun wallets(context: Context): List<ResolveInfo> =
    context.packageManager.queryIntentActivities(probe, 0).distinctBy { it.activityInfo.packageName }

  fun set(context: Context, packageName: String?) {
    val editor = prefs(context).edit()
    if (packageName == null) editor.remove(KEY) else editor.putString(KEY, packageName)
    editor.apply()
  }

  // Points a wallet request at the wallet picked at connect, as long as it's still installed.
  fun direct(context: Context, intent: Intent) {
    if (intent.data?.scheme != SCHEME || intent.`package` != null) return
    val packageName = prefs(context).getString(KEY, null) ?: return
    intent.setPackage(packageName)
    if (intent.resolveActivity(context.packageManager) == null) intent.setPackage(null)
  }

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}
