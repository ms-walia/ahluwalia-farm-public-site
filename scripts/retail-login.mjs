// Makes a retailer login.  Usage: node scripts/retail-login.mjs "Retailer Name" username "Address" number
// Prints the password to give the retailer, and the entry to add to RETAIL_LOGINS on the host (join entries with ;).
// Password pattern: Ahl-<Name>-<8 random characters>. The prefix is the pattern we follow; the random part keeps it safe.
import crypto from 'node:crypto';
const [name, username, address = '', number = ''] = process.argv.slice(2);
if (!name || !username) { console.error('Usage: node scripts/retail-login.mjs "Retailer Name" username "Address" number'); process.exit(1); }
if (/[|;]/.test(name + username + address)) { console.error('Name and username cannot contain | or ;'); process.exit(1); }
const A = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rnd = Array.from(crypto.randomBytes(8), (b) => A[b % A.length]).join('');
const first = name.split(/\s+/)[0].replace(/[^A-Za-z]/g, '');
const password = number ? `AhluwaliaFarm@${String(number).padStart(2, '0')}` : `Ahl-${first[0].toUpperCase()}${first.slice(1).toLowerCase()}-${rnd}`;
const salt = crypto.randomBytes(16).toString('hex');
const hash = crypto.scryptSync(password, salt, 32).toString('hex');
console.log(JSON.stringify({ name, username: username.toLowerCase(), password, entry: `${username.toLowerCase()}|${name}|${address}|${salt}|${hash}` }));
