// Read only. Pass the database printed by verify.js to mongosh.
const filter = { _id: "O80421", customerId: "C2081" };
const receipt = {status:1,lines:1,fee:1,total:1,placedAt:1};
const statusOnly = {_id:1,status:1};
function bytes(projection) {
  const row = db.orders.aggregate([
    {$match:filter}, {$project:projection},
    {$project:{_id:0,size:{$bsonSize:"$$ROOT"}}}
  ]).next();
  assert(row, "Load the sample first");
  return row.size;
}
const full=bytes(receipt), brief=bytes(statusOnly);
let baseline=0, mixed=0;
for (let i=0;i<12;i++) {
  baseline+=bytes(receipt);
  mixed+=bytes(i===0?receipt:statusOnly);
}
assert.strictEqual(baseline,12*full);
assert.strictEqual(mixed,full+11*brief);
printjson({server:db.version(),full,brief,baseline,mixed,
  saved:baseline-mixed,percent:100*(baseline-mixed)/baseline,
  dailyBytesSaved:1000*(baseline-mixed)});
