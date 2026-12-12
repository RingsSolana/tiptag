package run.rings.tiptag.poseidon

import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.math.BigInteger

class PoseidonModule : Module() {
  private val loaded = HashMap<Int, Poseidon>()

  override fun definition() = ModuleDefinition {
    Name("TiptagPoseidon")

    // Round constants and MDS matrix for one input count, base64 as poseidon-lite ships them.
    Function("load") { inputs: Int, constants: List<String>, matrix: List<List<String>> ->
      loaded[inputs] = Poseidon(
        inputs,
        constants.map(::decode).toTypedArray(),
        matrix.map { row -> row.map(::decode).toTypedArray() }.toTypedArray(),
      )
    }

    Function("isLoaded") { inputs: Int -> loaded.containsKey(inputs) }

    // Inputs as decimal strings, the hash as 64 hex digits.
    Function("hash") { inputs: List<String> ->
      val poseidon = loaded[inputs.size] ?: throw IllegalStateException("poseidon: nothing loaded for ${inputs.size} inputs")
      poseidon.hash(inputs)
    }
  }

  private fun decode(value: String) = BigInteger(1, Base64.decode(value, Base64.DEFAULT))
}
