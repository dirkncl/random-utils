/**
 * @fileoverview Cryptographic and random number utilities based on the Web Crypto API,
 * with no dependencies on the Math object or external libraries. 
 */
var MAX_BYTES = 65536
var MAX_UINT32 = 0xffffffff // 4294967295
var kBufferMaxLength = 0x7fffffff // 2147483647
var kMaxUint32 = 0xffffffff // 4294967295

var HIGH_SHIFT = 4294967296 // 2**32
var HIGH_MASK = 0x1fffff // (2**21) - 1 = 2097151
var DENOMINATOR = 9007199254740992 // 2**53


function assertOffset(offset, length) {
  if (typeof offset !== 'number' || offset !== offset) {
    throw new TypeError('offset must be a number')
  }

  if (offset > kMaxUint32 || offset < 0) {
    throw new TypeError('offset must be a uint32')
  }

  if (offset > kBufferMaxLength || offset > length) {
    throw new RangeError('offset out of range')
  }
}

function assertSize(size, offset, length) {
  if (typeof size !== 'number' || size !== size) {
    throw new TypeError('size must be a number')
  }

  if (size > kMaxUint32 || size < 0) {
    throw new TypeError('size must be a uint32')
  }

  if (size + offset > length || size > kBufferMaxLength) {
    throw new RangeError('buffer too small')
  }
}

function actualFill(buf, offset, size, cb) {
  var uint = new Uint8Array(buf.buffer, buf.byteOffset + offset, size)

  if (size > 0) {
    if (size > MAX_BYTES) {
      for (var generated = 0; generated < size; generated += MAX_BYTES) {
        globalThis.crypto.getRandomValues(uint.subarray(generated, generated + MAX_BYTES))
      }
    } else {
      globalThis.crypto.getRandomValues(uint)
    }
  }

  if (typeof cb === 'function') {
    setTimeout(function() {
      cb(null, buf)
    }, 0)
    return
  }

  return buf
}

/**
 * Callback for asynchronous random byte generation operations. 
 * @callback RandomBytesCallback
 * @param {Error | null} err An error object if a failure occurs, or null if successful. 
 * @param {Uint8Array} bytes A buffer containing the generated random bytes. 
 * @returns {void}
 */
/**
 * Generates cryptographically random data as a Uint8Array. 
 * Automatically handles sizes exceeding 65,536 bytes via chunking. 
 *
 * @overload
 * @param {number} size The number of random bytes desired (0 to 4,294,967,295). 
 * @returns {Uint8Array}
 */
/**
 * @overload
 * @param {number} size The number of random bytes desired (0 to 4,294,967,295). 
 * @param {RandomBytesCallback} cb A callback function for asynchronous mode. 
 * @returns {ReturnType<typeof setTimeout>}
 */
/**
 * @param {number} size The number of random bytes desired (0 to 4,294,967,295). 
 * @param {RandomBytesCallback} [cb] An optional callback function for asynchronous mode. 
 * @returns {Uint8Array | ReturnType<typeof setTimeout>} A Uint8Array if synchronous, or a timer ID if asynchronous. 
 * @throws {RangeError} If `size` exceeds 4,294,967,295 (MAX_UINT32). 
 */
export function randomBytes(size, cb) {
  if (size > MAX_UINT32) {
    throw new RangeError('requested too many random bytes')
  }

  var bytes = new Uint8Array(size)

  if (size > 0) {
    if (size > MAX_BYTES) {
      for (var generated = 0; generated < size; generated += MAX_BYTES) {
        globalThis.crypto.getRandomValues(bytes.subarray(generated, generated + MAX_BYTES))
      }
    } else {
      globalThis.crypto.getRandomValues(bytes)
    }
  }

  if (typeof cb === 'function') {
    return setTimeout(function() {
      cb(null, bytes)
    }, 0)
  }

  return bytes
}

/**
 * Asynchronously fills an existing Uint8Array buffer with random bytes (in-place). 
 *
 * @overload
 * @param {Uint8Array} buf The target buffer to be filled. 
 * @param {RandomBytesCallback} cb The callback to execute when filling is complete. 
 * @returns {void}
 */
/**
 * @overload
 * @param {Uint8Array} buf The target buffer to be filled. 
 * @param {number} offset The starting byte index for filling. 
 * @param {RandomBytesCallback} cb The callback to execute when filling is complete. 
 * @returns {void}
 */
/**
 * @overload
 * @param {Uint8Array} buf The target buffer to be filled. 
 * @param {number} offset The starting byte index for filling. 
 * @param {number} size The number of bytes to be filled. 
 * @param {RandomBytesCallback} cb The callback to execute when filling is complete. 
 * @returns {void}
 */
/**
 * @param {Uint8Array} buf The target buffer to be filled. 
 * @param {number | RandomBytesCallback} offset The starting index or the callback function. 
 * @param {number | RandomBytesCallback} [size] The number of bytes to fill or the callback function. 
 * @param {RandomBytesCallback} [cb] The callback function, if `offset` and `size` are provided. 
 * @returns {void}
 * @throws {TypeError} If `buf` is not a Uint8Array, `cb` is not a function, or if any numeric arguments are invalid. 
 * @throws {RangeError} If `offset` or `size` fall outside the bounds of the buffer's capacity. 
 */
export function randomFill(buf, offset, size, cb) {
  if (!(buf instanceof globalThis.Uint8Array)) {
    throw new TypeError('"buf" argument must be a Buffer or Uint8Array')
  }

  if (typeof offset === 'function') {
    cb = offset
    offset = 0
    size = buf.length
  } else if (typeof size === 'function') {
    cb = size
    size = buf.length - offset
  } else if (typeof cb !== 'function') {
    throw new TypeError('"cb" argument must be a function')
  }

  assertOffset(offset, buf.length)
  assertSize(size, offset, buf.length)

  return actualFill(buf, offset, size, cb)
}

/**
 * Synchronously fills an existing Uint8Array buffer with random bytes (in-place). 
 *
 * @param {Uint8Array} buf The target buffer to be filled. 
 * @param {number} [offset=0] The starting byte index for the fill operation. 
 * @param {number} [size=buf.length - offset] The number of bytes to fill. 
 * @returns {Uint8Array} A reference to the filled `buf` buffer. 
 * @throws {TypeError} If `buf` is not a Uint8Array, or if `offset` or `size` are not valid numbers. 
 * @throws {RangeError} If `offset` or `size` fall outside the bounds of the buffer's capacity. 
 */
export function randomFillSync(buf, offset, size) {
  if (typeof offset === 'undefined') {
    offset = 0
  }
  if (!(buf instanceof globalThis.Uint8Array)) {
    throw new TypeError('"buf" argument must be a Buffer or Uint8Array')
  }

  assertOffset(offset, buf.length)

  if (size === undefined) {
    size = buf.length - offset
  }

  assertSize(size, offset, buf.length)

  return actualFill(buf, offset, size)
}

/**
 * Generates a cryptographically secure random floating-point number with 53-bit precision. 
 *
 * @overload
 * @returns {number} A random number in the interval [0, 1). 
 */
/**
 * @overload
 * @param {number} max The exclusive upper bound. 
 * @returns {number} A random number in the interval [0, max). 
 */
/**
 * @overload
 * @param {number} min The inclusive lower bound. 
 * @param {number} max The exclusive upper bound. 
 * @returns {number} A random number in the interval [min, max). 
 */
/**
 * @param {number} [min] The lower bound (if 2 arguments are provided) or the upper bound (if 1 argument is provided). 
 * @param {number} [max] The exclusive upper bound. 
 * @returns {number} A random floating-point number. 
 */
export function random(min, max) {
  var array = new Uint32Array(2)
  globalThis.crypto.getRandomValues(array)

  var numerator = ((array[0] & HIGH_MASK) * HIGH_SHIFT) + array[1]
  var rand = numerator / DENOMINATOR

  if (arguments.length === 2) {
    min = Number(min)
    max = Number(max)
    return rand * (max - min) + min
  }
  if (arguments.length === 1) {
    return rand * Number(min)
  }
  return rand
}

function floor(n) {
  if (n !== n || n === Infinity || n === -Infinity) return n
  var rem = n % 1
  if (rem === 0) return n
  return n > 0 ? n - rem : n - rem - 1
}

function ceil(n) {
  if (n !== n || n === Infinity || n === -Infinity) return n
  var rem = n % 1
  if (rem === 0) return n
  return n > 0 ? n - rem + 1 : n - rem
}


/**
 * Generates a cryptographically secure random integer without modulo bias,
 * using rejection sampling within the half-open interval [min, max). 
 *
 * @overload
 * @param {number} max The exclusive upper bound (min defaults to 0). 
 * @returns {number} A random integer within the interval [0, max). 
 */
/**
 * @overload
 * @param {number} min The inclusive lower bound. 
 * @param {number} max The exclusive upper bound. 
 * @returns {number} A random integer within the interval [min, max). 
 */
/**
 * @param {number} min The inclusive lower bound (or the exclusive upper bound if only 1 argument is provided). 
 * @param {number} [max] The exclusive upper bound. 
 * @returns {number} A fair, bias-free random integer. 
 * @throws {TypeError} If `min` or `max` is not a valid number (i.e., is NaN). 
 * @throws {RangeError} If `max <= min` or the range `(max - min)` exceeds 2^53. 
 */
export function randomInt(min, max) {
  if (arguments.length === 1) {
    max = min
    min = 0
  }

  min = ceil(Number(min))
  max = floor(Number(max))

  if (min !== min || max !== max) {
    throw new TypeError('min and max must be valid numbers')
  }
  if (max <= min) {
    throw new RangeError('max must be greater than min')
  }

  var range = max - min
  if (range > DENOMINATOR) {
    throw new RangeError('range must be <= 2^53')
  }

  var limit = DENOMINATOR - (DENOMINATOR % range)
  var array = new Uint32Array(2)
  var value

  do {
    globalThis.crypto.getRandomValues(array)
    value = ((array[0] & HIGH_MASK) * HIGH_SHIFT) + array[1]
  } while (value >= limit)

  return min + (value % range)
}

/**
 * Generates a version 4 (random) UUID that complies with the RFC 4122 specification.
 * Can be used in both secure (HTTPS) and insecure (HTTP) contexts. 
 *
 * @returns {string} A version 4 UUID string in the format `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`. 
 */
export function randomUUID() {
  var bytes = randomBytes(16)

  bytes[6] = (bytes[6] & 0x0f) | 0x40

  bytes[8] = (bytes[8] & 0x3f) | 0x80
  var hex = bytesToHex(bytes)
  return (
    hex.slice(0, 8) + '-' +
    hex.slice(8, 12) + '-' +
    hex.slice(12, 16) + '-' +
    hex.slice(16, 20) + '-' +
    hex.slice(20, 32)
  )
}

var HEX_CHARS = '0123456789abcdef'

/**
 * Converts a Uint8Array into a lowercase hexadecimal string. 
 * @param {Uint8Array} bytes The byte array to be converted. 
 * @returns {string} A hexadecimal string representation. 
 * @throws {TypeError} If bytes is not an instance of Uint8Array. 
 */
export function bytesToHex(bytes) {
  if (!(bytes instanceof globalThis.Uint8Array)) {
    throw new TypeError('"bytes" argument must be a Uint8Array')
  }
  var hex = ''
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes[i]
    hex += HEX_CHARS[(b >>> 4) & 0x0f] + HEX_CHARS[b & 0x0f]
  }
  return hex
}

/**
 * Converts a hexadecimal string (lowercase or uppercase) into a Uint8Array. 
 * @param {string} hex A hexadecimal string with an even length. 
 * @returns {Uint8Array} The decoded buffer. 
 * @throws {TypeError} If hex is not a string. 
 * @throws {RangeError} If the length of the hex string is odd. 
 * @throws {SyntaxError} If a character outside the range 0-9, a-f, or A-F is encountered. 
 */
export function hexToBytes(hex) {
  if (typeof hex !== 'string') {
    throw new TypeError('"hex" argument must be a string')
  }
  if ((hex.length & 1) !== 0) {
    throw new RangeError('hex string must have an even length')
  }
  var len = hex.length >>> 1
  var bytes = new Uint8Array(len)
  for (var i = 0; i < len; i++) {
    var hi = hexCharToNibble(hex.charCodeAt(i * 2))
    var lo = hexCharToNibble(hex.charCodeAt(i * 2 + 1))
    if (hi === -1 || lo === -1) {
      throw new SyntaxError('invalid hex character at position ' + (i * 2))
    }
    bytes[i] = (hi << 4) | lo
  }
  return bytes
}

function hexCharToNibble(code) {
  if (code >= 48 && code <= 57) return code - 48 // '0'-'9' -> 0-9
  if (code >= 97 && code <= 102) return code - 87 // 'a'-'f' -> 10-15
  if (code >= 65 && code <= 70) return code - 55 // 'A'-'F' -> 10-15
  return -1
}


var B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/**
 * Converts a Uint8Array into a standard Base64 or Base64URL string. 
 * @param {Uint8Array} bytes The byte array to be encoded. 
 * @param {boolean} [urlSafe=false] If true, produces a Base64URL-formatted string (using -, _, and no = padding). 
 * @returns {string} The resulting Base64-encoded string. 
 * @throws {TypeError} If bytes is not an instance of Uint8Array. 
 */
export function bytesToBase64(bytes, urlSafe) {
  if (!(bytes instanceof globalThis.Uint8Array)) {
    throw new TypeError('"bytes" argument must be a Uint8Array')
  }
  var len = bytes.length
  var base64 = ''
  for (var i = 0; i < len; i += 3) {
    var b1 = bytes[i]
    var hasB2 = (i + 1) < len
    var hasB3 = (i + 2) < len
    var b2 = hasB2 ? bytes[i + 1] : 0
    var b3 = hasB3 ? bytes[i + 2] : 0
    var triplet = (b1 << 16) | (b2 << 8) | b3
    base64 += B64_CHARS[(triplet >>> 18) & 0x3f]
    base64 += B64_CHARS[(triplet >>> 12) & 0x3f]
    base64 += hasB2 ? B64_CHARS[(triplet >>> 6) & 0x3f] : '='
    base64 += hasB3 ? B64_CHARS[triplet & 0x3f] : '='
  }
  if (urlSafe) {
    var safe = ''
    for (var j = 0; j < base64.length; j++) {
      var ch = base64[j]
      if (ch === '+') safe += '-'
      else if (ch === '/') safe += '_'
      else if (ch !== '=') safe += ch
    }
    return safe
  }
  return base64
}

/**
 * Converts a standard Base64 or Base64URL string back into a Uint8Array. 
 * @param {string} base64 A Base64 or Base64URL string (with or without '=' padding). 
 * @returns {Uint8Array} The decoded buffer. 
 * @throws {TypeError} If the input is not a string. 
 * @throws {RangeError} If the length of the Base64 string is invalid. 
 * @throws {SyntaxError} If the string contains characters outside the Base64/Base64URL alphabet. 
 */
export function base64ToBytes(base64) {
  if (typeof base64 !== 'string') {
    throw new TypeError('"base64" argument must be a string')
  }
  var clean = ''
  for (var i = 0; i < base64.length; i++) {
    var ch = base64[i]
    if (ch === '-') clean += '+'
    else if (ch === '_') clean += '/'
    else if (ch !== '=') clean += ch
  }
  var len = clean.length
  if ((len & 3) === 1) {
    throw new RangeError('invalid base64 string length')
  }
  var outLen = (len * 3) >>> 2
  var bytes = new Uint8Array(outLen)
  var byteIndex = 0
  for (var j = 0; j < len; j += 4) {
    var c1 = B64_CHARS.indexOf(clean[j])
    var c2 = B64_CHARS.indexOf(clean[j + 1])
    var hasC3 = (j + 2) < len
    var hasC4 = (j + 3) < len
    var c3 = hasC3 ? B64_CHARS.indexOf(clean[j + 2]) : 0
    var c4 = hasC4 ? B64_CHARS.indexOf(clean[j + 3]) : 0
    if (c1 === -1 || c2 === -1 || c3 === -1 || c4 === -1) {
      throw new SyntaxError('invalid base64 character')
    }
    var triplet = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4
    bytes[byteIndex++] = (triplet >>> 16) & 0xff
    if (hasC3) bytes[byteIndex++] = (triplet >>> 8) & 0xff
    if (hasC4) bytes[byteIndex++] = triplet & 0xff
  }
  return bytes
}

/**
 * Selects a single element cryptographically at random from an array or array-like object (such as a string or TypedArray). 
 *
 * @template T
 * @param {ArrayLike<T>} array A non-empty source array or collection. 
 * @returns {T} A single randomly selected element. 
 * @throws {TypeError} If `array` is null/undefined or does not have a valid `length` property. 
 * @throws {RangeError} If `array` is empty (`length === 0`). 
 */
export function randomChoice (array) {
  if (array == null || typeof array.length !== 'number') {
    throw new TypeError('"array" argument must be an Array or ArrayLike')
  }
  if (array.length === 0) {
    throw new RangeError('"array" must not be empty')
  }

  var index = randomInt(0, array.length)
  return array[index]
}

/**
 * Shuffles the order of array elements using the Fisher-Yates (Durstenfeld) algorithm
 * in a cryptographically secure manner. Returns a new copy without modifying the original array. 
 *
 * @template T
 * @param {ArrayLike<T>} array The source array to be shuffled. 
 * @returns {T[]} A new array containing all elements in a fair, randomized order. 
 * @throws {TypeError} If `array` is null/undefined or lacks a valid `length` property. 
 */
export function shuffle (array) {
  //immutable Fisher-Yates
  if (array == null || typeof array.length !== 'number') {
    throw new TypeError('"array" argument must be an Array or ArrayLike')
  }

  var len = array.length
  var result = new Array(len)
  for (var i = 0; i < len; i++) {
    result[i] = array[i]
  }

  for (var j = len - 1; j > 0; j--) {
    var k = randomInt(0, j + 1)
    var temp = result[j]
    result[j] = result[k]
    result[k] = temp
  }

  return result
}

/**
 * Retrieves a specified `count` of unique elements at random (without replacement) from an array. 
 * Uses a partial Fisher-Yates shuffle for memory efficiency and to ensure an unbiased result. 
 *
 * @template T
 * @param {ArrayLike<T>} array The source array. 
 * @param {number} count The number of unique elements to retrieve (`0 <= count <= array.length`). 
 * @returns {T[]} A new array containing the `count` selected unique elements. 
 * @throws {TypeError} If `array` is invalid or `count` is not a valid integer. 
 * @throws {RangeError} If `count < 0` or `count > array.length`. 
 */
export function randomSample (array, count) {
  //partial Fisher-Yates without duplicates
  if (array == null || typeof array.length !== 'number') {
    throw new TypeError('"array" argument must be an Array or ArrayLike')
  }
  if (typeof count !== 'number' || count !== count || (count % 1) !== 0) {
    throw new TypeError('"count" must be an integer')
  }

  var len = array.length
  if (count < 0 || count > len) {
    throw new RangeError('"count" must be between 0 and array.length')
  }

  var pool = new Array(len)
  for (var i = 0; i < len; i++) {
    pool[i] = array[i]
  }

  var sampled = new Array(count)
  for (var j = 0; j < count; j++) {
    var r = randomInt(j, len)
    sampled[j] = pool[r]
    pool[r] = pool[j]
  }

  return sampled
}

var ALPHANUMERIC_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

/**
 * Generates a cryptographically random string or token from a custom alphabet
 * using bitmask rejection sampling to ensure it is free from modulo bias. 
 *
 * @param {number} [length=16] The desired length of the string (an integer >= 0). 
 * @param {string} [alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'] The source set of characters. 
 * @returns {string} A random string of the specified `length`. 
 * @throws {TypeError} If `length` is not a valid integer or `alphabet` is not a string. 
 * @throws {RangeError} If `length < 0` or `alphabet` is empty. 
 */
export function randomString (length, alphabet) {
  if (typeof length === 'undefined') {
    length = 16
  }
  if (typeof alphabet === 'undefined') {
    alphabet = ALPHANUMERIC_CHARS
  }

  if (typeof length !== 'number' || length !== length || (length % 1) !== 0) {
    throw new TypeError('"length" must be an integer')
  }
  if (length < 0) {
    throw new RangeError('"length" must be >= 0')
  }
  if (typeof alphabet !== 'string') {
    throw new TypeError('"alphabet" must be a string')
  }

  var alphaLen = alphabet.length
  if (alphaLen === 0) {
    throw new RangeError('"alphabet" must not be empty')
  }
  if (length === 0) {
    return ''
  }

  // Calculate smallest bitmask >= (alphaLen - 1) without Math.log2 / Math.clz32
  var mask = 1
  while (mask < alphaLen - 1) {
    mask = (mask << 1) | 1
  }

  // Efficient estimation of random byte batch sizes without Math.ceil
  var step = (((1.6 * mask * length) / alphaLen) - (((1.6 * mask * length) / alphaLen) % 1)) + 1
  if (step < 16) step = 16

  var id = ''
  while (true) {
    var bytes = randomBytes(step)
    for (var i = 0; i < step; i++) {
      var idx = bytes[i] & mask
      if (idx < alphaLen) {
        id += alphabet[idx]
        if (id.length === length) {
          return id
        }
      }
    }
  }
}

var NANOID_CHARS = 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict' // 64 URL-safe characters

/**
 * Generates a short, URL-safe unique ID similar to NanoID,
 * using a 64-character alphabet (`A-Z`, `a-z`, `0-9`, `_`, `-`). 
 *
 * @param {number} [size=21] The length of the generated ID (default is 21 characters = ~126 bits of entropy). 
 * @returns {string} A random, URL-safe ID string. 
 * @throws {TypeError} If `size` is not a valid integer. 
 * @throws {RangeError} If `size < 0`. 
 */
export function nanoid (size) {
  if (typeof size === 'undefined') {
    size = 21
  }
  if (typeof size !== 'number' || size !== size || (size % 1) !== 0) {
    throw new TypeError('"size" must be an integer')
  }
  if (size < 0) {
    throw new RangeError('"size" must be >= 0')
  }
  if (size === 0) {
    return ''
  }

  // Since NANOID_CHARS consists of exactly 64 characters (2^6), the 0x3f (63) bitmask is always 100% utilized, with no remainder.
  var bytes = randomBytes(size)
  var id = ''
  for (var i = 0; i < size; i++) {
    id += NANOID_CHARS[bytes[i] & 0x3f]
  }
  return id
}

/*
• Byte & Buffer Operations: randomBytes(), randomFill(), and randomFillSync() (automatically supporting sizes > 64 KB).
• High-Precision Random Numbers: random() (53-bit float) and randomInt() (unbiased integer, free from modulo bias).
• Identifiers & Bidirectional Conversions: randomUUID() (RFC 4122 v4), bytesToHex() / hexToBytes(), and bytesToBase64() / base64ToBytes() (standard & URL-safe).
• Array Utilities: randomChoice(), shuffle() (immutable Fisher-Yates), and randomSample() (partial Fisher-Yates without duplicates).
*/

