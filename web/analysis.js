// Browser-only import. Bundled reports already have results computed by Python.
// tests/parity.js checks both implementations using the same input rows.
const lensEngine = (() => {
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  function seconds(time) {
    const [h, m, s] = time.split(':').map(Number);
    return h * 3600 + m * 60 + s;
  }
  function distance(a, b) {
    const [y, x, v, u] = [...a, ...b].map(deg => deg * Math.PI / 180);
    const d = Math.sin((y-v)/2)**2 + Math.cos(y)*Math.cos(v)*Math.sin((x-u)/2)**2;
    return Math.round(12742 * Math.asin(Math.sqrt(Math.min(1, d))));
  }
  function analyze(events, threshold, cfg) {
    const cases = [], pairs = new Map(), sources = new Map(), previous = new Map();
    const times = events.map(e => seconds(e.time)), windowSize = cfg.minutes * 60;
    const within = (i, j) => times[i] - times[j] <= windowSize;
    function getGroup(groups, name) {
      if (!groups.has(name)) groups.set(name, {recent: [], active: null, counts:new Map()});
      return groups.get(name);
    }
    function addFailure(group, i, shared) {
      const {recent, active, counts} = group;
      if (active && within(i, active.ids.at(-1))) {
        active.ids.push(i);
        if (!shared && active.ids.length >= 5) active.risk = 'Medium';
        return;
      }
      group.active = null;
      while (recent.length && !within(i, recent[0])) {
        const account = events[recent.shift()].account;
        if (counts.get(account) === 1) counts.delete(account);
        else counts.set(account, counts.get(account) - 1);
      }
      recent.push(i);
      const name = events[i].account;
      counts.set(name, (counts.get(name) || 0) + 1);
      if (shared ? counts.size >= cfg.accounts : recent.length >= threshold) {
        group.active = {kind:shared ? 'shared' : 'repeat', trigger:i, ids:recent.slice(),
                        risk:shared || recent.length >= 5 ? 'Medium' : 'Low'};
        cases.push(group.active);
        recent.length=0;
        counts.clear();
      }
    }
    events.forEach((e,i) => {
      const key = JSON.stringify([e.account, e.ip]);
      const pair = getGroup(pairs, key);
      if (e.result === 'failure') {
        addFailure(pair, i, false);
        addFailure(getGroup(sources, e.ip), i, true);
        return;
      }
      if (pair.active && within(i, pair.active.ids.at(-1))) {
        pair.active.kind = 'recovery';
        pair.active.risk = 'High';
        pair.active.ids.push(i);
      }
      pairs.delete(key);
      const last = previous.get(e.account);
      previous.set(e.account, i);
      if (last === undefined || times[i] - times[last] > cfg.travel*60) return;
      if (!own(cfg.cities, e.city) || !own(cfg.cities, events[last].city)) return;
      const km = distance(cfg.cities[events[last].city], cfg.cities[e.city]);
      if (km >= cfg.km) cases.push({kind:'travel', risk:'High', ids:[last,i], trigger:i, km});
    });
    return cases.sort((a,b) => b.ids.at(-1) - a.ids.at(-1) || a.kind.localeCompare(b.kind));
  }

  function parseLine(line) {
    const fields = [];
    let value = '', quoted = false, closed = false;
    for (let i=0; i<line.length; i++) {
      const c=line[i];
      if (quoted) {
        if (c !== '"') value+=c;
        else if (line[i+1] === '"') {value+='"'; i++;}
        else {quoted=false; closed=true;}
      } else if (c === ',') {
        fields.push(value); value=''; closed=false;
      } else if (closed) throw Error('Unexpected text after a closing quote.');
      else if (c === '"' && value === '') quoted=true;
      else value+=c;
    }
    if (quoted) throw Error('Check the quotation marks. Use one event per line.');
    fields.push(value);
    return fields;
  }

  function ipAddress(ip) {
    if (/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/.test(ip) &&
        ip.split('.').every(n => Number(n)<256)) return ip;
    if (ip.includes(':') && /^[\da-f:.]+$/i.test(ip)) {
      // URL parsing only normalizes the address. No connection is made.
      try {return new URL('https://['+ip+']/').hostname.slice(1,-1);} catch {}
    }
    throw Error('Enter a valid IPv4 or IPv6 address.');
  }
  function parse(text, cfg) {
    const lines = text.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/);
    const header = parseLine(lines.shift());
    const expected = ['timestamp','account','ip','result'];
    if ((header.length!==4 && header.length!==5) ||
        expected.some((name,i) => header[i]!==name) || (header.length===5 && header[4]!=='city')) {
      throw Error('Expected timestamp,account,ip,result with an optional final city column.');
    }
    const events = [];
    let day;
    lines.forEach((line, i) => {
      if (!line) return;
      try {
        const row = parseLine(line);
        if (row.length!==header.length) throw Error('Check the number of columns.');
        const [stamp, account, address, result, city=''] = row.map(s=>s.trim());
        if (!/^[1-9]\d{3}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(stamp) ||
           !Number.isFinite(Date.parse(stamp)) || new Date(stamp).toISOString().replace('.000','')!==stamp)
          throw Error('Use a valid UTC time like 2026-12-18T08:04:09Z.');
        if (!account || [account,city].some(s=>Array.from(s).length>60 || /[\x00-\x1f]/.test(s)))
          throw Error('Check account and city names (60 characters max).');
        if (!['success','failure'].includes(result)) throw Error('Expected success or failure.');
        if (events.length>=cfg.limit) throw Error('Keep the file to '+cfg.limit+' events or fewer.');
        if (!day) day = stamp.slice(0,10);
        if (day !== stamp.slice(0,10)) throw Error('Use just one UTC date per report.');
        events.push({time:stamp.slice(11,19),account,ip:ipAddress(address),result,city});
      } catch (e) {throw Error('CSV line '+(i+2)+'. '+e.message);}
    });
    if (!events.length) throw Error('Add at least one event.');
    events.sort((a,b)=>a.time.localeCompare(b.time));
    return {events,day};
  }
  return {parse, analyze, seconds};
})();
if (typeof module !== 'undefined') module.exports = lensEngine;
