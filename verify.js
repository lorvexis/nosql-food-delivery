// Run from the repository root with mongosh --file verify.js
const fs = require('fs');
const database = 'a3_kulanbayev_' + new ObjectId().toHexString();
db = db.getSiblingDB(database);
print('Database: ' + database + ' / MongoDB ' + db.version());
for (const name of ['restaurants','customers','couriers','orders']) {
  const d = EJSON.parse(fs.readFileSync('data/samples/'+name+'.json','utf8'));
  assert(db[name].insertOne(d).acknowledged);
  print(name+' BSON bytes: '+db[name].aggregate([{$project:{n:{$bsonSize:"$$ROOT"}}}]).next().n);
}
const o=db.orders.findOne();
assert(db.customers.findOne({_id:o.customerId}));
assert(db.couriers.findOne({_id:o.courierId}));
const r=db.restaurants.findOne({_id:o.restaurantId});
assert(r && r.menu.length<=80 && o.lines.length<=20);
assert(o.lines.every(l=>r.menu.some(m=>m.sku===l.sku)));
assert.strictEqual(o.total,o.fee+o.lines.reduce((s,l)=>s+l.qty*l.price,0));
assert(o.placedAt instanceof Date);
const receipt = db.orders.findOne(
  { _id: "O80421", customerId: "C2081" },
  { status: 1, lines: 1, fee: 1, total: 1, placedAt: 1 }
);
printjson(receipt);
assert.strictEqual(receipt.total,5650);
assert.strictEqual(receipt.status,'ready');
const shop = db.restaurants.findOne(
  { _id: "R104", open: true },
  { name: 1, menu: 1 }
);
printjson(shop);
assert.strictEqual(shop.menu[0].price,2450);
assert.strictEqual(receipt.lines[0].price,2300);
const pickup = () => db.orders.updateOne(
  { _id: "O80421", courierId: "D407", status: "ready" },
  { $set: { status: "picked_up" } },
  { writeConcern: { w: "majority", j: true } }
);
const first=pickup(), replay=pickup();
assert.strictEqual(first.modifiedCount,1);
assert.strictEqual(replay.matchedCount,0);
assert.strictEqual(db.orders.findOne().status,'picked_up');
print('Pickup changes: '+first.modifiedCount+' / replay matches: '+replay.matchedCount);
assert.strictEqual(db.orders.updateOne({_id:o._id,status:'picked_up'},{$set:{status:'ready'}}).modifiedCount,1);
print('PASS / restored ready');
