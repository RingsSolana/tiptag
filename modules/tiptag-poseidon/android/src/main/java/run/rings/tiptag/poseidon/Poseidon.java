package run.rings.tiptag.poseidon;

import java.math.BigInteger;
import java.util.List;

// Poseidon with circom's parameters (same as poseidon-lite) on 4x64-bit Montgomery limbs; BigInteger is too slow.
final class Poseidon {
  static final BigInteger MODULUS =
      new BigInteger("21888242871839275222246405745257275088548364400416034343698204186575808495617");
  private static final int FULL_ROUNDS = 8;
  private static final BigInteger TWO_64 = BigInteger.ONE.shiftLeft(64);
  private static final long[] P = limbs(MODULUS);
  private static final long P0 = P[0], P1 = P[1], P2 = P[2], P3 = P[3];
  // -p^-1 mod 2^64
  private static final long INV = MODULUS.modInverse(TWO_64).negate().mod(TWO_64).longValue();
  // R^2 mod p, to convert into Montgomery form
  private static final long[] R2 = limbs(BigInteger.ONE.shiftLeft(512).mod(MODULUS));
  private static final long[] ONE = {1, 0, 0, 0};
  // 10^77 < 2^256
  private static final int MAX_DIGITS = 77;
  private static final int CHUNK_DIGITS = 18;
  private static final long[] POWERS_OF_TEN = new long[CHUNK_DIGITS + 1];
  private static final char[] HEX = "0123456789abcdef".toCharArray();

  static {
    POWERS_OF_TEN[0] = 1;
    for (int i = 1; i <= CHUNK_DIGITS; i++) {
      POWERS_OF_TEN[i] = POWERS_OF_TEN[i - 1] * 10;
    }
  }

  private final int width;
  private final int rounds;
  private final int partialRounds;
  private final long[][] constants;
  private final long[][][] matrix;

  Poseidon(int inputs, BigInteger[] constants, BigInteger[][] matrix) {
    width = inputs + 1;
    if (matrix.length != width) {
      throw new IllegalArgumentException("poseidon: the matrix is not " + width + "x" + width);
    }
    if (constants.length == 0 || constants.length % width != 0 || constants.length / width <= FULL_ROUNDS) {
      throw new IllegalArgumentException("poseidon: " + constants.length + " constants for width " + width);
    }
    rounds = constants.length / width;
    partialRounds = rounds - FULL_ROUNDS;
    this.constants = new long[constants.length][];
    for (int i = 0; i < constants.length; i++) {
      this.constants[i] = toMontgomery(constants[i]);
    }
    this.matrix = new long[width][width][];
    for (int row = 0; row < width; row++) {
      if (matrix[row].length != width) {
        throw new IllegalArgumentException("poseidon: the matrix is not " + width + "x" + width);
      }
      for (int column = 0; column < width; column++) {
        this.matrix[row][column] = toMontgomery(matrix[row][column]);
      }
    }
  }

  // Inputs as decimal strings, the hash as 64 hex digits.
  String hash(List<String> inputs) {
    if (inputs.size() != width - 1) {
      throw new IllegalArgumentException("poseidon: " + inputs.size() + " inputs for width " + width);
    }
    long[][] state = new long[width][];
    state[0] = new long[4];
    for (int i = 1; i < width; i++) {
      state[i] = parse(inputs.get(i - 1));
    }
    long[][] next = new long[width][4];
    long[] product = new long[4];
    int half = FULL_ROUNDS / 2;
    for (int round = 0; round < rounds; round++) {
      boolean full = round < half || round >= half + partialRounds;
      for (int i = 0; i < width; i++) {
        add(state[i], constants[round * width + i], state[i]);
        if (full || i == 0) {
          pow5(state[i], product);
        }
      }
      for (int row = 0; row < width; row++) {
        long[] sum = next[row];
        sum[0] = 0;
        sum[1] = 0;
        sum[2] = 0;
        sum[3] = 0;
        for (int column = 0; column < width; column++) {
          multiply(matrix[row][column], state[column], product);
          add(sum, product, sum);
        }
      }
      long[][] swap = state;
      state = next;
      next = swap;
    }
    return toHex(state[0]);
  }

  private static void pow5(long[] value, long[] scratch) {
    multiply(value, value, scratch);
    multiply(scratch, scratch, scratch);
    multiply(scratch, value, value);
  }

  // Fast path for plain digits; anything else goes through BigInteger.
  static long[] parse(String decimal) {
    int length = decimal.length();
    if (length == 0 || length > MAX_DIGITS) {
      return toMontgomery(new BigInteger(decimal));
    }
    long[] value = new long[4];
    int start = 0;
    int end = length % CHUNK_DIGITS == 0 ? CHUNK_DIGITS : length % CHUNK_DIGITS;
    while (start < length) {
      long chunk = 0;
      for (int i = start; i < end; i++) {
        char digit = decimal.charAt(i);
        if (digit < '0' || digit > '9') {
          return toMontgomery(new BigInteger(decimal));
        }
        chunk = chunk * 10 + (digit - '0');
      }
      multiplyAdd(value, POWERS_OF_TEN[end - start], chunk);
      start = end;
      end += CHUNK_DIGITS;
    }
    while (!belowModulus(value[0], value[1], value[2], value[3])) {
      reduce(value[0], value[1], value[2], value[3], 0, value);
    }
    multiply(value, R2, value);
    return value;
  }

  static long[] toMontgomery(BigInteger value) {
    long[] out = limbs(value.mod(MODULUS));
    multiply(out, R2, out);
    return out;
  }

  static String toHex(long[] value) {
    long[] out = new long[4];
    multiply(value, ONE, out);
    char[] hex = new char[64];
    for (int i = 0; i < 64; i++) {
      hex[i] = HEX[(int) (out[3 - i / 16] >>> (60 - 4 * (i % 16))) & 15];
    }
    return new String(hex);
  }

  private static long[] limbs(BigInteger value) {
    long[] out = new long[4];
    for (int i = 0; i < 4; i++) {
      out[i] = value.shiftRight(64 * i).longValue();
    }
    return out;
  }

  // value * scale + addend (result must fit in 256 bits)
  private static void multiplyAdd(long[] value, long scale, long addend) {
    long over = addend;
    for (int i = 0; i < 4; i++) {
      long lo = value[i] * scale;
      long hi = multiplyHigh(value[i], scale);
      long sum = lo + over;
      value[i] = sum;
      over = hi + carry(sum, over);
    }
  }

  // High half of the unsigned 64x64 product.
  private static long multiplyHigh(long x, long y) {
    long x0 = x & 0xFFFFFFFFL;
    long x1 = x >>> 32;
    long y0 = y & 0xFFFFFFFFL;
    long y1 = y >>> 32;
    long p00 = x0 * y0;
    long p01 = x0 * y1;
    long p10 = x1 * y0;
    long middle = (p00 >>> 32) + (p01 & 0xFFFFFFFFL) + (p10 & 0xFFFFFFFFL);
    return x1 * y1 + (p01 >>> 32) + (p10 >>> 32) + (middle >>> 32);
  }

  private static long carry(long sum, long addend) {
    return Long.compareUnsigned(sum, addend) < 0 ? 1 : 0;
  }

  // Montgomery product a * b / R mod p (CIOS). out may alias a or b.
  static void multiply(long[] a, long[] b, long[] out) {
    long a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3];
    long t0 = 0, t1 = 0, t2 = 0, t3 = 0, t4 = 0;
    for (int i = 0; i < 4; i++) {
      long bi = b[i];
      long lo, hi, sum, high;

      lo = a0 * bi;
      hi = multiplyHigh(a0, bi);
      sum = t0 + lo;
      high = hi + carry(sum, lo);
      t0 = sum;

      lo = a1 * bi;
      hi = multiplyHigh(a1, bi);
      sum = t1 + lo;
      hi += carry(sum, lo);
      sum += high;
      hi += carry(sum, high);
      t1 = sum;
      high = hi;

      lo = a2 * bi;
      hi = multiplyHigh(a2, bi);
      sum = t2 + lo;
      hi += carry(sum, lo);
      sum += high;
      hi += carry(sum, high);
      t2 = sum;
      high = hi;

      lo = a3 * bi;
      hi = multiplyHigh(a3, bi);
      sum = t3 + lo;
      hi += carry(sum, lo);
      sum += high;
      hi += carry(sum, high);
      t3 = sum;
      high = hi;

      sum = t4 + high;
      long t5 = carry(sum, high);
      t4 = sum;

      // + m * p clears the low limb; shift down.
      long m = t0 * INV;
      lo = m * P0;
      hi = multiplyHigh(m, P0);
      sum = t0 + lo;
      high = hi + carry(sum, lo);

      lo = m * P1;
      hi = multiplyHigh(m, P1);
      sum = t1 + lo;
      hi += carry(sum, lo);
      sum += high;
      hi += carry(sum, high);
      t0 = sum;
      high = hi;

      lo = m * P2;
      hi = multiplyHigh(m, P2);
      sum = t2 + lo;
      hi += carry(sum, lo);
      sum += high;
      hi += carry(sum, high);
      t1 = sum;
      high = hi;

      lo = m * P3;
      hi = multiplyHigh(m, P3);
      sum = t3 + lo;
      hi += carry(sum, lo);
      sum += high;
      hi += carry(sum, high);
      t2 = sum;
      high = hi;

      sum = t4 + high;
      t3 = sum;
      t4 = t5 + carry(sum, high);
    }
    reduce(t0, t1, t2, t3, t4, out);
  }

  // a + b mod p. out may alias a or b.
  static void add(long[] a, long[] b, long[] out) {
    long s0 = a[0] + b[0];
    long c = carry(s0, b[0]);
    long s1 = a[1] + b[1];
    long c1 = carry(s1, b[1]);
    s1 += c;
    c1 += carry(s1, c);
    long s2 = a[2] + b[2];
    long c2 = carry(s2, b[2]);
    s2 += c1;
    c2 += carry(s2, c1);
    long s3 = a[3] + b[3];
    long c3 = carry(s3, b[3]);
    s3 += c2;
    c3 += carry(s3, c2);
    reduce(s0, s1, s2, s3, c3, out);
  }

  // Input is below 2p.
  private static void reduce(long t0, long t1, long t2, long t3, long t4, long[] out) {
    if (t4 == 0 && belowModulus(t0, t1, t2, t3)) {
      out[0] = t0;
      out[1] = t1;
      out[2] = t2;
      out[3] = t3;
      return;
    }
    long d0 = t0 - P0;
    long borrow = Long.compareUnsigned(t0, P0) < 0 ? 1 : 0;
    long d1 = t1 - P1 - borrow;
    borrow = Long.compareUnsigned(t1, P1) < 0 || (t1 == P1 && borrow != 0) ? 1 : 0;
    long d2 = t2 - P2 - borrow;
    borrow = Long.compareUnsigned(t2, P2) < 0 || (t2 == P2 && borrow != 0) ? 1 : 0;
    long d3 = t3 - P3 - borrow;
    out[0] = d0;
    out[1] = d1;
    out[2] = d2;
    out[3] = d3;
  }

  private static boolean belowModulus(long t0, long t1, long t2, long t3) {
    if (t3 != P3) return Long.compareUnsigned(t3, P3) < 0;
    if (t2 != P2) return Long.compareUnsigned(t2, P2) < 0;
    if (t1 != P1) return Long.compareUnsigned(t1, P1) < 0;
    return Long.compareUnsigned(t0, P0) < 0;
  }
}
