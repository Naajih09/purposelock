import{test}from'node:test';import assert from'node:assert';
import{lockState,refundPlan,aggregate}from'../src/logic.js';
test('state machine',()=>{assert.equal(lockState({balance:15,target:10,deadline:9e15}),'ready');
assert.equal(lockState({balance:5,target:10,deadline:1}),'expired');
assert.equal(lockState({balance:5,target:10,deadline:9e15}),'funding');});
test('refund proportional, reserve kept',()=>{const p=refundPlan([{from:'A',amount:30},{from:'B',amount:10}],20.1);
assert.deepEqual(p,[{to:'A',amount:15},{to:'B',amount:5}]);});
test('aggregate only native into lock',()=>{assert.deepEqual(aggregate([{to:'L',from:'A',amount:'5',asset_type:'native'},{to:'X',from:'A',amount:'9',asset_type:'native'}],'L'),[{from:'A',amount:5}]);});
