import assert from 'node:assert/strict';
import {verifySenderToken} from '../src/lib/broker-sender-token.ts';
const key='test-only-credential-'.repeat(3);
assert.equal(await verifySenderToken(key,key),true);
for(const [a,b] of [[key,undefined],['short','short'],[key,'other'.repeat(15)],['x'.repeat(513),key]])assert.equal(await verifySenderToken(a,b),false);
console.log('PASS: sender token valid, wrong, missing, weak and oversized credentials');
