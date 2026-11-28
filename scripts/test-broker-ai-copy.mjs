import assert from 'node:assert/strict';import {parseBrokerCopy} from '../src/lib/broker-ai-copy.ts';
const copy={opening:'صباح الخير على شركائنا في التسويق العقاري.',closing:'يسعدنا استقبال استفساراتكم عن تفاصيل الإتاحات.'};
assert.deepEqual(parseBrokerCopy({response:JSON.stringify(copy)}),copy);
for(const opening of ['خصم خاص لشركائنا في التسويق العقاري','سعر ثابت للعملاء اليوم ١٠٠ جنيه','<script>صباح الخير على شركائنا</script>','مرحباً\nبشركائنا في التسويق العقاري'])assert.equal(parseBrokerCopy({response:{...copy,opening}}),null);
console.log('PASS: bounded AI copy parsing');