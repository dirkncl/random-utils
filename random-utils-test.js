import {
  randomBytes,
  randomFill,
  randomFillSync,
  random,
  randomInt,
  randomUUID,
  bytesToHex,
  hexToBytes,
  bytesToBase64,
  base64ToBytes,
  randomChoice,
  shuffle,
  randomSample,
  randomString,
  nanoid
} from './random-utils.js'

var passed = 0
var failed = 0

function assert(condition, message) {
  if (condition) {
    passed++
    console.log('✅ PASS:', message)
  } else {
    failed++
    console.error('❌ FAIL:', message)
  }
}

function assertThrows(fn, ExpectedError, message) {
  try {
    fn()
    failed++
    console.error('❌ FAIL (does not throw an error):', message)
  } catch (err) {
    if (err instanceof ExpectedError) {
      passed++
      console.log('✅ PASS:', message)
    } else {
      failed++
      console.error('❌ FAIL (wrong error type - can be ' + err.name + '):', message)
    }
  }
}

function bytesEqual(a, b) {
  if (a.length !== b.length) return false
  for (var i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

console.log('--- Starting Tests for random-utils.js ---\n')

// 1. Testing randomBytes
var emptyBytes = randomBytes(0)
assert(emptyBytes instanceof Uint8Array && emptyBytes.length === 0, 'randomBytes(0) produces an empty Uint8Array')

var smallBytes = randomBytes(16)
assert(smallBytes instanceof Uint8Array && smallBytes.length === 16, 'randomBytes(16) produces a length of 16')

var largeBytes = randomBytes(100000)
assert(largeBytes.length === 100000, 'randomBytes(100000) successfully exceeded the 65536-byte limit')

assertThrows(function() {
  randomBytes(4294967296)
}, RangeError, 'randomBytes throws a RangeError if size > MAX_UINT32')

// 2. Testing randomFillSync
var buf = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])
randomFillSync(buf, 2, 4)
assert(buf[0] === 1 && buf[1] === 2 && buf[6] === 7 && buf[7] === 8, 'randomFillSync does not modify bytes outside of [offset, offset + size)')

var largeBuf = new Uint8Array(100000)
randomFillSync(largeBuf)
assert(largeBuf.length === 100000, 'randomFillSync successfully filled a buffer larger than 65536 bytes without a QuotaExceededError')

assertThrows(function() {
  randomFillSync([1, 2, 3])
}, TypeError, 'randomFillSync throws a TypeError if it is not a Uint8Array')

assertThrows(function() {
  randomFillSync(new Uint8Array(10), 12)
}, RangeError, 'randomFillSync throws a RangeError if the offset exceeds the buffer length')

assertThrows(function() {
  randomFillSync(new Uint8Array(10), 5, 6)
}, RangeError, 'randomFillSync throws a RangeError if offset + size exceeds the length of the buffer')

// 3. random()
var rDefault = random()
assert(typeof rDefault === 'number' && rDefault >= 0 && rDefault < 1, 'random() is in the interval [0, 1]')

var rMax = random(50)
assert(rMax >= 0 && rMax < 50, 'random(50) is in the interval [0, 50]')

var rRange = random(-20, -10)
assert(rRange >= -20 && rRange < -10, 'random(-20, -10) is in the interval [-20, -10]')

// 4. randomInt()
var fracValid = true
for (var i = 0; i < 100; i++) {
  var val = randomInt(1.2, 4.8)
  if (val !== 2 && val !== 3) {
    fracValid = false
    break
  }
}
assert(fracValid, 'randomInt(1.2, 4.8) rounds the bounds to [2, 4) accurately, without using Math')

var negFracValid = true
for (var j = 0; j < 100; j++) {
  var negVal = randomInt(-4.8, -1.2)
  if (negVal !== -4 && negVal !== -3) {
    negFracValid = false
    break
  }
}
assert(negFracValid, 'randomInt(-4.8, -1.2) accurately rounds the negative bounds to [-4, -2) without using Math')

var bigMin = 9007199254740980
var bigMax = 9007199254740991
var bigVal = randomInt(bigMin, bigMax)
assert(bigVal >= bigMin && bigVal < bigMax && (bigVal % 1 === 0), 'randomInt is accurate up to a large 53-bit limit')

var counts = [0, 0, 0, 0, 0, 0]
for (var k = 0; k < 6000; k++) {
  var roll = randomInt(1, 7)
  counts[roll - 1]++
}
var uniform = true
for (var m = 0; m < 6; m++) {
  if (counts[m] < 850 || counts[m] > 1150) {
    uniform = false
  }
}
assert(uniform, 'The distribution of randomInt(1, 7) is uniform (~1000 per side): ' + counts.join(', '))

assertThrows(function() {
  randomInt(5, 5)
}, RangeError, 'randomInt(5, 5) throws a RangeError because max <= min')

assertThrows(function() {
  randomInt(2.1, 2.9)
}, RangeError, 'randomInt(2.1, 2.9) throws a RangeError after rounding the bounds')

assertThrows(function() {
  randomInt('abc', 10)
}, TypeError, 'randomInt throws a TypeError for non-numeric input')

// 5. randomUUID()
var uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
var uuid1 = randomUUID()
var uuid2 = randomUUID()
assert(uuidRegex.test(uuid1), 'randomUUID() adheres to the RFC 4122 version 4 format (' + uuid1 + ')')
assert(uuid1 !== uuid2, 'randomUUID() generates a unique value each time it is called')

// 6. bytesToHex & hexToBytes
var sampleHexBytes = new Uint8Array([0x00, 0x0f, 0x7a, 0xbc, 0xff])
var hexStr = bytesToHex(sampleHexBytes)
assert(hexStr === '000f7abcff', 'bytesToHex accurately converts bytes with a leading zero')
assert(bytesEqual(hexToBytes(hexStr), sampleHexBytes), 'A round-trip through hexToBytes results in an identical Uint8Array.')
assert(bytesEqual(hexToBytes('000F7ABCFF'), sampleHexBytes), 'hexToBytes supports uppercase letters')

assertThrows(function() {
  hexToBytes('abc')
}, RangeError, 'hexToBytes throws a RangeError if the string length is odd')

assertThrows(function() {
  hexToBytes('zzzz')
}, SyntaxError, 'hexToBytes throws a SyntaxError if it contains non-hex characters')

// 7. bytesToBase64 & base64ToBytes
var b1 = new Uint8Array([0xfb])
var b2 = new Uint8Array([0xfb, 0xff])
var b3 = new Uint8Array([0xfb, 0xff, 0xbf])

assert(bytesToBase64(b1) === '+w==' && bytesToBase64(b1, true) === '-w', 'bytesToBase64(1 byte) handles `==` padding and is urlSafe')
assert(bytesToBase64(b2) === '+/8=' && bytesToBase64(b2, true) === '-_8', 'bytesToBase64(2 bytes) handles `=` padding and `urlSafe`')
assert(bytesToBase64(b3) === '+/+/' && bytesToBase64(b3, true) === '-_-_', 'bytesToBase64(3 bytes) handles this without padding and in a URL-safe manner')

assert(bytesEqual(base64ToBytes('+w=='), b1) && bytesEqual(base64ToBytes('-w'), b1), 'base64ToBytes round-trip 1 byte (standard & URL-safe)')
assert(bytesEqual(base64ToBytes('+/8='), b2) && bytesEqual(base64ToBytes('-_8'), b2), 'base64ToBytes round-trip 2 bytes (standard & URL-safe)')
assert(bytesEqual(base64ToBytes('+/+/'), b3) && bytesEqual(base64ToBytes('-_-_'), b3), 'base64ToBytes round-trip 3 bytes (standard & URL-safe)')

var randomPayload = randomBytes(37)
assert(bytesEqual(base64ToBytes(bytesToBase64(randomPayload, true)), randomPayload), 'base64ToBytes round-trip for 37 random bytes successful')

assertThrows(function() {
  base64ToBytes('abcde')
}, RangeError, 'base64ToBytes throws a RangeError if the length is invalid (a remainder of 1)')

assertThrows(function() {
  base64ToBytes('ab$d')
}, SyntaxError, 'base64 To Bytes throws a Syntax Error if it contains illegal characters')

// 8. Async tests
randomBytes(16, function(err, asyncBytes) {
  assert(err === null && asyncBytes instanceof Uint8Array && asyncBytes.length === 16, 'randomBytes async callback successful')

  var asyncTarget = new Uint8Array(10)
  randomFill(asyncTarget, 2, 5, function(fillErr, filled) {
    assert(fillErr === null && filled === asyncTarget, 'randomFill async callback successful')

    console.log('\n--- Test Summary ---')
    console.log('Total Passed:', passed)
    console.log('Total Failed:', failed)
  })
})

// 9. randomChoice, shuffle, randomSample
var fruits = ['apple', 'orange', 'mango', 'banana', 'grape']

var picked = randomChoice(fruits)
assert(fruits.indexOf(picked) !== -1, 'randomChoice selects a valid element from the array (' + picked + ')')

assertThrows(function() {
  randomChoice([])
}, RangeError, 'randomChoice throws a RangeError if the array is empty')

var original = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
var shuffled = shuffle(original)
assert(original.join(',') === '1,2,3,4,5,6,7,8,9,10', 'shuffle does not modify the original array (it is immutable)')

var sortedBack = shuffled.slice().sort(function(a, b) {
  return a - b
})
assert(sortedBack.join(',') === original.join(','), 'A shuffle preserves all elements, with none lost or duplicated.')

var sample = randomSample(fruits, 3)
var uniqueSample = (
  sample.length === 3 &&
  sample[0] !== sample[1] &&
  sample[0] !== sample[2] &&
  sample[1] !== sample[2]
)
assert(uniqueSample, 'randomSample retrieves 3 unique elements without duplicates: ' + sample.join(', '))
assert(randomSample(fruits, 0).length === 0, 'randomSample with count = 0 produces an empty array')

assertThrows(function() {
  randomSample(fruits, 6)
}, RangeError, 'randomSample throws a RangeError if count > array.length')

// 10. randomString & nanoid
var defaultStr = randomString()
assert(defaultStr.length === 16 && /^[A-Za-z0-9]{16}$/.test(defaultStr), 'randomString() generates 16 alphanumeric characters by default: ' + defaultStr)

var pinCode = randomString(6, '0123456789')
assert(pinCode.length === 6 && /^[0-9]{6}$/.test(pinCode), 'randomString(6, "0123456789") generates a 6-digit PIN: ' + pinCode)

assert(randomString(0) === '', 'randomString(0) produces an empty string')

assertThrows(function() {
  randomString(-1)
}, RangeError, 'randomString throws a RangeError if length < 0')

assertThrows(function() {
  randomString(10, '')
}, RangeError, 'randomString throws a RangeError if the alphabet is empty')

var nid1 = nanoid()
var nid2 = nanoid(10)
assert(nid1.length === 21 && /^[A-Za-z0-9_-]{21}$/.test(nid1), 'nanoid() by default generates 21 URL-safe characters: ' + nid1)
assert(nid2.length === 10 && /^[A-Za-z0-9_-]{10}$/.test(nid2), 'nanoid(10) generates 10 URL-safe characters: ' + nid2)
assert(nanoid(0) === '', 'nanoid(0) produces an empty string')

assertThrows(function() {
  nanoid(-5)
}, RangeError, 'nanoid throws a RangeError if size < 0')
