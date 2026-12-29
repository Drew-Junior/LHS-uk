import crypto from 'node:crypto';
const [email,password]=process.argv.slice(2);
if(!email||!password||password.length<12){console.log('Use: node scripts/make-admin.mjs email "password of 12+ characters"');process.exit(1)}
const salt=crypto.randomBytes(16).toString('hex');
console.log('ADMIN_USERS entry:\n'+`${email.toLowerCase()}:${salt}:${crypto.scryptSync(password,salt,32).toString('hex')}`);
console.log('\nSESSION_SECRET:\n'+crypto.randomBytes(32).toString('hex'));
