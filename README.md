# random-utils.js

Cryptographic utilities, random number generation, and random data manipulation based on the **Web Crypto API** (`crypto.getRandomValues`), without reliance on the built-in `Math` object or any external libraries.

## Key Features

* **Cryptographically Secure:** All randomness is sourced from the system's CSPRNG via `globalThis.crypto.getRandomValues()`.
* **Bypasses 64 KB Limit:** Automatically chunks requests that exceed the Web Crypto API’s 65,536-byte limit, preventing `QuotaExceededError`.
* **Zero Dependencies & No `Math`:** Does not rely on `Math.floor`, `Math.ceil`, `Math.pow`, or any third-party libraries.
* **Unbiased:** Employs rejection sampling for `randomInt()` and bitmask rejection for `randomString()` to eliminate modulo bias.
* **Cross-Environment Compatible:** Runs in modern browsers (including insecure HTTP contexts for `randomUUID`) as well as Node.js (v19+).

---

## API Reference

### 1. Byte Generation & Buffer Filling

#### `randomBytes(size, [cb])`
Generates a `Uint8Array` containing `size` random bytes (`0` to `4294967295`).
* **Synchronous Mode:** Returns a `Uint8Array` directly if `cb` is not provided.
* **Asynchronous Mode:** Executes the callback `cb(err, bytes)` via `setTimeout(..., 0)` if `cb` is provided.

```javascript
import { randomBytes } from './random-utils.js'

const iv = randomBytes(16)
const largeBuffer = randomBytes(100000) // Automatically split into 65,536-byte segments

randomBytes(32, (err, key) => {
  if (err) throw err
  console.log(key)
})
```

#### `randomFillSync(buf, [offset], [size])` & `randomFill(buf, [offset], [size], cb)`
Fills part or all of an existing `Uint8Array` buffer *in-place*.

```javascript
import { randomFillSync, randomFill } from './random-utils.js'

const packet = new Uint8Array(12)
packet.set([0xAA, 0xBB, 0xCC, 0xDD], 0)
randomFillSync(packet, 4, 8) // Only fills 8 bytes after the header

const asyncBuf = new Uint8Array(8)
randomFill(asyncBuf, (err, filled) => {
  if (err) throw err
})
```

---

### 2. High-Precision Random Numbers

#### `random([min], [max])`
Generates a full-precision **53-bit** floating-point number within the half-open interval `[min, max)`.
* `random()` → `[0, 1]`
* `random(max)` → `[0, max]`
* `random(min, max)` → `[min, max]`

```javascript
import { random } from './random-utils.js'

console.log(random())        // Example: 0.25912967870294334
console.log(random(100))     // Example: 69.90616281880048
console.log(random(10, 20))  // Example: 15.468960239841294
```

#### `randomInt([min], max)`
Generates a random integer without *modulo bias* within the interval `[min, max)`. It supports negative numbers as well as large limits up to 53 bits.

```javascript
import { randomInt } from './random-utils.js'

console.log(randomInt(1, 7))     // Roll the die: 1 to 6
console.log(randomInt(100))      // 0 to 99
console.log(randomInt(-50, 50))  // -50 to 49
```

---

### 3. Identity & Bidirectional Format Conversion

#### `randomUUID()`
Generates a **version 4 UUID** string in accordance with the **RFC 4122** specification (`xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`). It can be executed in a standard HTTP context without being restricted by browser *Secure Context* rules.

```javascript
import { randomUUID } from './random-utils.js'

console.log(randomUUID()) // Example: "8d330a54-f6c4-4700-b3c0-6eb1c80d9bd1"
```

#### `bytesToHex(bytes)` & `hexToBytes(hex)`
Converts a `Uint8Array` to a lowercase hexadecimal string and vice versa (supports both lowercase and uppercase input).

```javascript
import { randomBytes, bytesToHex, hexToBytes } from './random-utils.js'

const hex = bytesToHex(randomBytes(16)) // 32 hex characters
const bytes = hexToBytes(hex)           // Convert back to Uint8Array(16)
```

#### `bytesToBase64(bytes, [urlSafe])` & `base64ToBytes(base64)`
Converts a `Uint8Array` to a standard Base64 string or a Base64URL string (`-`, `_`, without `=`). The `base64ToBytes` function automatically recognizes both formats.

```javascript
import { randomBytes, bytesToBase64, base64ToBytes } from './random-utils.js'

const raw = randomBytes(24)
const standard = bytesToBase64(raw)       // Standard Base64 format
const urlSafe = bytesToBase64(raw, true)  // Base64URL format
const decoded = base64ToBytes(urlSafe)    // Back to being a Uint8Array(24)
```

---

### 4. Array Utilities

#### `randomChoice(array)`
Selects a single element at random from an array or an `ArrayLike` object (such as a string or a `TypedArray`).

#### `shuffle(array)`
Randomizes the order of elements using the **Fisher-Yates** algorithm. It is *immutable* (returns a new array without modifying the original one).

#### `randomSample(array, count)`
Selects a specified number (`count`) of unique elements at random, without repetition, using a *partial Fisher-Yates shuffle*.

```javascript
import { randomChoice, shuffle, randomSample } from './random-utils.js'

const items = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko']

console.log(randomChoice(items))     // 1 random name
console.log(shuffle(items))          // A copy of an array with a random order
console.log(randomSample(items, 3))  // 3 unique names with no duplicates
```

---

### 5. Token & Custom ID Generator

#### `randomString([length], [alphabet])`
Generates a random string of length `length` (default `16`) using the character set `alphabet` (default: alphanumeric `A-Za-z0-9`).

#### `nanoid([size])`
Generates a short, URL-safe ID (`A-Za-z0-9_-`) in the style of NanoID, with a default length of `21` characters (~126-bit entropy).

```javascript
import { randomString, nanoid } from './random-utils.js'

console.log(randomString())                 // 16 alphanumeric characters
console.log(randomString(6, '0123456789'))  // 6-digit OTP code
console.log(nanoid())                       // 21 URL-safe characters
console.log(nanoid(10))                     // 10 URL-safe characters
```

---

## Struktur Proyek & Pengujian

```text
├── random-utils.js         # Main module (with JSDoc documentation)
├── random-utils.html       # Interactive demo page (open the browser Console)
├── random-utils.test.html  # 53 independent unit tests with no dependencies (browser)
├── random-utils.test.js    # 53 independent unit tests with no dependencies
└── README.md               # Usage documentation
```

### Running Unit Tests
1. **Browser:** Start a local server (such as Live Server or `npx serve`) and open the test page that loads `random-utils.test.js` as a `<script type="module">`, then check the results in the **Console (`F12`)**.
2. **Node.js (v19+):**
   ```bash
   node random-utils.test.js
   ```
