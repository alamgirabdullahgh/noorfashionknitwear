// firestore.rules ফাইলটা Firebase-এ বসায় (চাবি আসে FIREBASE_SERVICE_ACCOUNT সিক্রেট থেকে)
const fs = require('fs'), { execSync } = require('child_process');
const admin = require('firebase-admin');
const norm = s => s.replace(/\/\/.*$/gm, '').replace(/\s+/g, '');
const note = m => console.log('::notice::' + m);
(async () => {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const rules = fs.readFileSync('firestore.rules', 'utf8'), sr = admin.securityRules();
  try {
    const old = await sr.getFirestoreRuleset(), live = norm(old.source[0].content);
    const hit = execSync('git log --format=%h -- firestore.rules').toString().trim().split('\n')
      .find(h => norm(execSync(`git show ${h}:firestore.rules`).toString()) === live);
    note(`আগের ruleset ${old.name.split('/').pop()} (${old.createTime}); রিপোর সংস্করণ: ${hit || 'মেলেনি'}`);
  } catch (e) { note('আগের নিয়ম পড়া যায়নি: ' + e.code); }
  await sr.releaseFirestoreRulesetFromSource(rules);
  const now = await sr.getFirestoreRuleset();
  if (norm(now.source[0].content) !== norm(rules)) throw new Error('বসানো নিয়ম মিলছে না');
  note('নিয়ম বসেছে ও যাচাই হয়েছে: ' + now.name.split('/').pop());
})().catch(e => { console.log('::error::' + (e.code || '') + ' ' + e.message); process.exit(1); });
