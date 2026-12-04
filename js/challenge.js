/* ==========================================================================
   STUNT REQUIREMENTS – turns IGN's one-line challenge into a short list
     "Land the jump going over 75mph using a vehicle from the Pickups category"
       → Vehicle: any Pickup · Speed: over 75 mph
   Stunt Jumps have "Challenge: …", Base Jumps "Par Time: 0:35.000".
   parse() never loses text: anything it can't place becomes an "other" row.
   ========================================================================== */
App.Challenge = (function () {
  function cap(s) { s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  /* split a description into the place text and the challenge line */
  function split(desc) {
    var d = String(desc || ''), m = /(?:^|\n)\s*(Challenge|Par Time)\s*:\s*([^\n]+)/i.exec(d);
    if (!m) return { text: d.trim(), kind: '', line: '' };
    return { text: (d.slice(0, m.index) + d.slice(m.index + m[0].length)).replace(/\n{2,}/g, '\n').trim(), kind: m[1].toLowerCase(), line: m[2].trim() };
  }

  function vehicle(v) {
    v = v.trim().replace(/^(?:a|an|any)\s+/i, '');
    var m;
    if ((m = /^vehicle from the (.+?) category$/i.exec(v))) return 'Any ' + m[1].replace(/s$/, '') + ' (' + m[1] + ' class)';
    if (/^personal vehicle$/i.test(v)) return 'Your personal vehicle';
    if (/^stolen vehicle$/i.test(v)) return 'Any stolen vehicle';
    if ((m = /^stolen (.+)$/i.exec(v))) return cap(m[1]) + ' (stolen)';
    if (/^law enforcement vehicle$/i.test(v)) return 'A police vehicle';
    return cap(v);
  }

  /* → [{ k, label }] in a fixed order; k: vehicle speed distance trick where wanted partner radio extra chain time other */
  function parse(line, kind) {
    var s = ' ' + String(line || '').replace(/\s+/g, ' ').trim() + ' ', out = [], m;
    if (!s.trim()) return out;
    function take(re, fn) { var x = re.exec(s); if (x) { fn(x); s = s.slice(0, x.index) + ' ' + s.slice(x.index + x[0].length); } return x; }

    if (kind === 'par time' || /^\s*\d+:\d/.test(s)) {
      var t = s.trim().replace(/\.0+$/, '').replace(/^0:/, '0:');
      return [{ k: 'time', label: 'Beat the par time: ' + t }];
    }
    s = s.replace(/blackflip/gi, 'backflip').replace(/(\d+)\s*mpg\b/gi, '$1mph').replace(/’/g, "'");

    take(/^\s*chain both jumps\s*/i, function () { out.push({ k: 'chain', label: 'Chain both jumps in one go' }); });
    take(/\s+while listening to (.+?)\s*$/i, function (x) { out.push({ k: 'radio', label: 'Radio: ' + x[1].trim() }); });
    take(/\s+with your partner\b/i, function () { out.push({ k: 'partner', label: 'With your partner' }); });
    take(/\s+with an? (\d)-star wanted level\b/i, function (x) { out.push({ k: 'wanted', label: x[1] + '-star wanted level' }); });
    take(/\s+with the siren on\b/i, function () { out.push({ k: 'extra', label: 'Siren on' }); });
    take(/\s+with the roof down\b/i, function () { out.push({ k: 'extra', label: 'Roof down' }); });
    take(/\s+(?:and\s+)?going over (\d+)\s*mph\b/i, function (x) { out.push({ k: 'speed', label: 'Over ' + x[1] + ' mph' }); });
    take(/\s+with (?:a )?distance over (\d+)\s*ft\b/i, function (x) { out.push({ k: 'distance', label: 'Over ' + x[1] + ' ft' }); });
    take(/\s+using (.+?)(?=\s+(?:over|on|in|inside|through)\s|\s*$)/i, function (x) { out.push({ k: 'vehicle', label: vehicle(x[1]) }); });
    take(/\s*(?:and\s+)?land an? (double )?(front ?flip|backflip)\b/i, function (x) {
      var tn = /front/i.test(x[2]) ? 'front flip' : 'backflip';
      out.push({ k: 'trick', label: x[1] ? 'Double ' + tn : cap(tn) });
    });
    take(/\s*land (?:the|your) jump\b/i, function () {});
    take(/^\s*(?:and\s+)?((?:over|on|in|inside|through|from|by|south of|north of)\s.+?)\s*$/i, function (x) { out.push({ k: 'where', label: cap(x[1]) }); });
    var left = s.replace(/^\s*and\s+/i, '').trim();
    if (left) out.push({ k: 'other', label: cap(left) });

    var ORDER = ['chain', 'vehicle', 'speed', 'distance', 'trick', 'where', 'wanted', 'partner', 'extra', 'radio', 'other'];
    return out.sort(function (a, b) { return ORDER.indexOf(a.k) - ORDER.indexOf(b.k); });
  }

  var NAMES = { vehicle: 'Vehicle', speed: 'Speed', distance: 'Distance', trick: 'Trick', where: 'Land', wanted: 'Wanted', partner: 'Partner',
                radio: 'Radio', extra: 'Also', chain: 'Chain', time: 'Time', other: 'Also' };
  return { split: split, parse: parse, NAMES: NAMES };
})();
