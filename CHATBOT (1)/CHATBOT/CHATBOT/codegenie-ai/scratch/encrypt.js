const crypto = require('crypto');

const _K = Buffer.from('988f58cc0e277b4ad0789e9e205835c86cd96eabdc5a56f64d3bacfac6495545', 'hex');
const _I = Buffer.from('da423f48607ae971ea9caed430b3cd92', 'hex');

const keys = [
  'AIzaSyAkqvqAaVyzD27bLKMdrPN2cnOfPDyNRN0',
  'AIzaSyC9w-MVKx-WNgBC1vrE6uSvhZSqq8uASWA',
  'AIzaSyC38ruwX7yhCrdWyVEFdrMVJCh-9CNrIjA',
  'AIzaSyCjLzYelEFQvNofJuXm8xnFTwZ0B9lbXgQ'
].join(',');

const cipher = crypto.createCipheriv('aes-256-cbc', _K, _I);
let encrypted = cipher.update(keys, 'utf8', 'hex');
encrypted += cipher.final('hex');

console.log("ENCRYPTED:", encrypted);
// Test decryption
const decipher = crypto.createDecipheriv('aes-256-cbc', _K, _I);
let decrypted = decipher.update(encrypted, 'hex', 'utf8');
decrypted += decipher.final('utf8');
console.log("DECRYPTED:", decrypted);

