const crypto = require('crypto');

const _K = '988f58cc0e277b4ad0789e9e205835c86cd96eabdc5a56f64d3bacfac6495545';
const _I = 'da423f48607ae971ea9caed430b3cd92';
function _d(e) {
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(_K, 'hex'), Buffer.from(_I, 'hex'));
  let d = decipher.update(e, 'hex', 'utf8');
  d += decipher.final('utf8');
  return d;
}
const KEY = _d('3182ea112a7185fdff39be750e922e09b4f34193addffbbdfc1bf822dcd3a13d5fbb6a56c16436d94d44bc83cb57b9e215f33085c8300d9a7d7acb0a8621f5551e36373c348bc0bedd1c334d3ef1fbb7a9cdbaa0731239a54559106fd94e5dcd77d55389cbbddd715f64a1f8708f8f3728dff90f2c66feb341dda93162fe2dc2087183405f4ab222892bfb242afd90ca90ce19ce1f9e8eedd83256d050f434c0').split(',')[0];

async function listModels() {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${KEY}`);
    const data = await res.json();
    if(data.error) { console.error("Error:", data.error); return; }
    console.log("Flash:", data.models.map(m => m.name).filter(m => m.includes('flash')));
  } catch(e) { console.error(e) }
}

listModels();
