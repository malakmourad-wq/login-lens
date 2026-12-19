// Run after rebuilding index.html. No npm packages required.
const fs = require('node:fs'), assert = require('node:assert/strict');
const engine = require('../web/analysis.js');
const demo = JSON.parse(fs.readFileSync('index.html','utf8').split('id="report">')[1].split('</script>')[0]);
const csv = fs.readFileSync('sample.csv','utf8');
const parsed = engine.parse(csv,demo.cfg);
assert.deepEqual(parsed.events,demo.events);
for (const n of demo.choices) {
  assert.deepEqual(engine.analyze(parsed.events,n,demo.cfg), demo.alerts[n]);
}
const noCity = csv.trim().split('\n').map(line=>line.split(',').slice(0,4).join(',')).join('\n');
const short = engine.parse(noCity,demo.cfg);
for (const n of demo.choices) {
  assert.deepEqual(engine.analyze(short.events,n,demo.cfg), demo.alerts[n].filter(a=>a.kind!=='travel'));
}
assert.throws(()=>engine.parse(csv.replace('success','unknown'),demo.cfg));
console.log('Python and JavaScript agree on all four thresholds with and without cities.');
