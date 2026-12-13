package run.rings.tiptag.wallets

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.util.Base64
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

class WalletsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TiptagWallets")

    Function("list") {
      val packageManager = context.packageManager
      WalletPin.wallets(context).map { info ->
        mapOf(
          "id" to info.activityInfo.packageName,
          "name" to info.loadLabel(packageManager).toString(),
          "icon" to png(info.loadIcon(packageManager)),
        )
      }
    }

    Function("pin") { packageName: String? -> WalletPin.set(context, packageName) }
  }

  private fun png(drawable: Drawable, size: Int = 96): String {
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    drawable.setBounds(0, 0, size, size)
    drawable.draw(Canvas(bitmap))
    val bytes = ByteArrayOutputStream().use { out ->
      bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
      out.toByteArray()
    }
    return "data:image/png;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
  }
}
