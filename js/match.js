/**
 * ReturnIt — Pure text logic (no DOM, no state access).
 *
 * LFMatch.score(a, b)   -> match score 0-100 with reasons (section 6 of the plan)
 * LFMatch.suggest(text) -> offline category / colour / zone / tag suggestions
 * LFMatch.guard(text)   -> blocks phone numbers, emails, links, handles, app names
 * LFMatch.maskDigits(t) -> replaces long digit runs in public descriptions
 *
 * Loaded before engine.js. Must not read window.AppState at load time.
 */
(function (global) {
  'use strict';

  var STOP = (
    'the a an my of and with in on near lost found new old small big one water at to for is it its ' +
    'this that some very left from back side row next by'
  ).split(' ');
  var STOP_MAP = {};
  STOP.forEach(function (w) {
    STOP_MAP[w] = true;
  });

  var SYNONYMS = {
    flask: 'bottle',
    tumbler: 'bottle',
    sipper: 'bottle',
    bottle: 'bottle',
    bottles: 'bottle',
    calc: 'calculator',
    calculator: 'calculator',
    calculators: 'calculator',
    key: 'key',
    keys: 'key',
    keychain: 'key',
    tiffin: 'tiffin',
    lunchbox: 'tiffin',
    lunch: 'tiffin',
    dabba: 'tiffin',
    bag: 'bag',
    backpack: 'bag',
    schoolbag: 'bag',
    id: 'idcard',
    idcard: 'idcard',
    card: 'idcard',
    hoodie: 'hoodie',
    sweatshirt: 'hoodie',
    sweater: 'sweater',
    notebook: 'notebook',
    notebooks: 'notebook',
    copy: 'notebook',
    earphones: 'earphones',
    earbuds: 'earphones',
    headphones: 'earphones'
  };

  var COLOUR_WORDS = {
    blue: 'Blue',
    red: 'Red',
    green: 'Green',
    black: 'Black',
    white: 'White',
    grey: 'Grey',
    gray: 'Grey',
    yellow: 'Yellow',
    pink: 'Pink',
    purple: 'Purple',
    orange: 'Orange',
    brown: 'Brown',
    silver: 'Silver',
    golden: 'Golden',
    gold: 'Golden'
  };

  // Word (root) -> category. Longest phrase wins; ties go to the first match.
  var CATEGORY_WORDS = {
    'water bottle': 'Water Bottle',
    bottle: 'Water Bottle',
    flask: 'Water Bottle',
    tumbler: 'Water Bottle',
    sipper: 'Water Bottle',
    milton: 'Water Bottle',
    'id card': 'ID Card',
    idcard: 'ID Card',
    'identity card': 'ID Card',
    'bus pass': 'ID Card',
    pen: 'Stationery',
    pencil: 'Stationery',
    eraser: 'Stationery',
    sharpener: 'Stationery',
    'geometry box': 'Stationery',
    compass: 'Stationery',
    ruler: 'Stationery',
    scale: 'Stationery',
    marker: 'Stationery',
    'pencil box': 'Stationery',
    calculator: 'Calculator',
    calc: 'Calculator',
    keys: 'Keys',
    key: 'Keys',
    keychain: 'Keys',
    'key ring': 'Keys',
    earphones: 'Electronics',
    earbuds: 'Electronics',
    headphones: 'Electronics',
    charger: 'Electronics',
    watch: 'Electronics',
    phone: 'Electronics',
    tablet: 'Electronics',
    pendrive: 'Electronics',
    'power bank': 'Electronics',
    hoodie: 'Clothing',
    jacket: 'Clothing',
    sweater: 'Clothing',
    sweatshirt: 'Clothing',
    cap: 'Clothing',
    scarf: 'Clothing',
    tie: 'Clothing',
    blazer: 'Clothing',
    shirt: 'Clothing',
    socks: 'Clothing',
    bag: 'Bags & Tiffin',
    backpack: 'Bags & Tiffin',
    schoolbag: 'Bags & Tiffin',
    tiffin: 'Bags & Tiffin',
    lunchbox: 'Bags & Tiffin',
    'lunch box': 'Bags & Tiffin',
    dabba: 'Bags & Tiffin',
    pouch: 'Bags & Tiffin',
    notebook: 'Books & Notebooks',
    book: 'Books & Notebooks',
    copy: 'Books & Notebooks',
    diary: 'Books & Notebooks',
    textbook: 'Books & Notebooks',
    ball: 'Sports Gear',
    racket: 'Sports Gear',
    bat: 'Sports Gear',
    football: 'Sports Gear',
    cricket: 'Sports Gear',
    skates: 'Sports Gear',
    shuttlecock: 'Sports Gear',
    jersey: 'Sports Gear',
    ring: 'Jewellery',
    chain: 'Jewellery',
    bracelet: 'Jewellery',
    earring: 'Jewellery',
    necklace: 'Jewellery',
    spectacles: 'Other',
    glasses: 'Other',
    umbrella: 'Other'
  };

  var ZONE_WORDS = {
    playground: 'Playground',
    swings: 'Playground',
    field: 'Playground',
    basketball: 'Playground',
    canteen: 'Canteen',
    cafeteria: 'Canteen',
    library: 'Library',
    'gate 2': 'Gate 2',
    gate: 'Gate 2',
    'computer lab': 'Computer Lab',
    lab: 'Computer Lab',
    classroom: 'Classroom',
    class: 'Classroom',
    corridor: 'Corridor',
    washroom: 'Washroom',
    toilet: 'Washroom',
    'sports hall': 'Sports Hall',
    auditorium: 'Auditorium',
    hall: 'Auditorium',
    bus: 'School Bus'
  };

  var GENERIC_PLACE = { school: true, room: true, floor: true, area: true, near: true, behind: true, front: true };

  /* ---------- Normalisation helpers ---------- */

  function stripInvisible(text) {
    return String(text == null ? '' : text).replace(/[​-‍﻿⁠]/g, '');
  }

  function normalise(text) {
    return stripInvisible(text)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function rootWord(word) {
    return SYNONYMS[word] || word;
  }

  /** Meaningful tokens of a title plus tags. Colour words and stop-words removed; synonyms folded. */
  function tokens(item) {
    var parts = [item && item.title ? item.title : ''];
    if (item && Array.isArray(item.tags)) parts = parts.concat(item.tags);
    var seen = {};
    var out = [];
    normalise(parts.join(' '))
      .split(' ')
      .forEach(function (w) {
        if (!w || w.length < 2 || STOP_MAP[w] || COLOUR_WORDS[w]) return;
        var root = rootWord(w);
        if (!seen[root]) {
          seen[root] = true;
          out.push(root);
        }
      });
    return out;
  }

  function placeWords(where) {
    var seen = {};
    var out = [];
    normalise(where)
      .split(' ')
      .forEach(function (w) {
        if (!w || w.length < 3 || STOP_MAP[w] || GENERIC_PLACE[w] || /^\d+$/.test(w)) return;
        if (!seen[w]) {
          seen[w] = true;
          out.push(w);
        }
      });
    return out;
  }

  function colourSet(c) {
    if (!c) return null;
    var v = String(c).trim().toLowerCase();
    if (!v || v === 'other') return null;
    return v;
  }

  function dayNumber(iso) {
    var t = Date.parse(String(iso || '').slice(0, 10));
    return isNaN(t) ? null : Math.round(t / 86400000);
  }

  /* ---------- Scoring ---------- */

  /**
   * Score two items of opposite type. Returns { score, breakdown, reasons }.
   * Same-type pairs return score 0. Pure: never throws on missing fields.
   */
  function score(a, b) {
    var empty = { score: 0, breakdown: { category: 0, colour: 0, keywords: 0, place: 0, date: 0 }, reasons: [] };
    if (!a || !b || a.type === b.type) return empty;

    var lost = a.type === 'lost' ? a : b;
    var found = a.type === 'lost' ? b : a;
    var bd = { category: 0, colour: 0, keywords: 0, place: 0, date: 0 };
    var reasons = [];

    // Category (40; 15 when both are Other)
    if (a.category && a.category === b.category) {
      if (a.category === 'Other') {
        bd.category = 15;
      } else {
        bd.category = 40;
        reasons.push('Same category');
      }
    }

    // Colour (+20 / 0 / -25)
    var ca = colourSet(a.colour);
    var cb = colourSet(b.colour);
    if (ca && cb) {
      if (ca === cb) {
        bd.colour = 20;
        reasons.push('Same colour');
      } else {
        bd.colour = -25;
        reasons.push('Different colour');
      }
    }

    // Keywords (up to 25)
    var ta = tokens(a);
    var tb = tokens(b);
    if (ta.length && tb.length) {
      var setB = {};
      tb.forEach(function (w) {
        setB[w] = true;
      });
      var shared = ta.filter(function (w) {
        return setB[w];
      });
      bd.keywords = Math.round((25 * shared.length) / Math.min(ta.length, tb.length));
      if (shared.length) reasons.push('Shared words: ' + shared.slice(0, 3).join(', '));
    }

    // Place (10 same zone, 6 shared word)
    if (a.zone && b.zone && a.zone === b.zone) {
      bd.place = 10;
      reasons.push('Same place: ' + a.zone);
    } else {
      var pa = placeWords(a.where);
      var pb = placeWords(b.where);
      var common = pa.filter(function (w) {
        return pb.indexOf(w) !== -1;
      });
      if (common.length) {
        bd.place = 6;
        reasons.push('Same place: ' + common[0]);
      }
    }

    // Date (found 0-1 day after lost = 5, 2-3 days = 3, otherwise 0)
    var dl = dayNumber(lost.when);
    var df = dayNumber(found.when);
    if (dl !== null && df !== null) {
      var gap = df - dl;
      if (gap >= 0 && gap <= 1) {
        bd.date = 5;
        if (gap === 1) reasons.push('Found 1 day later');
        else reasons.push('Found the same day');
      } else if (gap >= 2 && gap <= 3) {
        bd.date = 3;
        reasons.push('Found ' + gap + ' days later');
      }
    }

    var total = bd.category + bd.colour + bd.keywords + bd.place + bd.date;
    total = Math.max(0, Math.min(100, total));
    return { score: total, breakdown: bd, reasons: reasons };
  }

  /* ---------- Offline categoriser (layer 1 "AI") ---------- */

  function suggest(text) {
    var norm = normalise(text);
    var out = { category: null, colour: null, zone: null, tags: [], confidence: 'low' };
    if (!norm) return out;
    var padded = ' ' + norm + ' ';

    function longestMatch(dict) {
      var best = null;
      var bestLen = 0;
      Object.keys(dict).forEach(function (phrase) {
        if (padded.indexOf(' ' + phrase + ' ') !== -1 && phrase.length > bestLen) {
          best = dict[phrase];
          bestLen = phrase.length;
        }
      });
      return best;
    }

    out.category = longestMatch(CATEGORY_WORDS);
    out.zone = longestMatch(ZONE_WORDS);

    var words = norm.split(' ');
    for (var i = 0; i < words.length; i++) {
      if (COLOUR_WORDS[words[i]]) {
        out.colour = COLOUR_WORDS[words[i]];
        break;
      }
    }

    var tagSeen = {};
    words.forEach(function (w) {
      if (w.length < 3 || STOP_MAP[w] || COLOUR_WORDS[w] || /^\d+$/.test(w)) return;
      if (CATEGORY_WORDS[w] || ZONE_WORDS[w]) return;
      if (/^[a-z0-9]{2,20}$/.test(w) && !tagSeen[w] && out.tags.length < 6) {
        tagSeen[w] = true;
        out.tags.push(w);
      }
    });

    out.confidence = out.category && out.colour ? 'high' : out.category || out.colour ? 'low' : 'low';
    return out;
  }

  /* ---------- Contact guard ---------- */

  var NUMBER_WORDS = '(zero|one|two|three|four|five|six|seven|eight|nine|oh)';
  var NUMBER_WORD_RUN = new RegExp('\\b' + NUMBER_WORDS + '(?:[\\s,.\\-]+' + NUMBER_WORDS + '){5,}\\b');
  var EMAIL_RE = /[a-z0-9._%+\-]+@[a-z0-9\-]+\.[a-z]{2,}/;
  var MAIL_HOST_RE = /\b(gmail|yahoo|outlook|hotmail|proton)\s*(?:\.|dot)?\s*(com|in)\b/;
  var URL_RE = /(https?:\/\/|www\.)/;
  var DOMAIN_RE = /\b[a-z0-9\-]+\.(com|in|me|io|net|org|co|xyz|app|link)\b/;
  var HANDLE_RE = /(^|\s)@[a-z0-9_.]{2,}/;
  var APP_RE = /\b(whatsapp|whats app|wa me|insta|instagram|snap|snapchat|telegram|discord|signal)\b/;

  function digitRunLength(text) {
    // Longest run of digits allowing separators between digits; ISO dates and clock times are ignored.
    var cleaned = text.replace(/\d{4}-\d{2}-\d{2}/g, ' ').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' ');
    var best = 0;
    var re = /\d[\d\s\-.()]*\d|\d/g;
    var m;
    while ((m = re.exec(cleaned)) !== null) {
      var n = (m[0].match(/\d/g) || []).length;
      if (n > best) best = n;
    }
    return best;
  }

  /**
   * guard(text, opts) -> { ok, code, text }
   * opts.max: maximum length (default 500)
   * opts.profanity: array of words to block (optional)
   */
  function guard(text, opts) {
    opts = opts || {};
    var raw = stripInvisible(text).trim();
    var max = opts.max || 500;
    if (raw.length > max) return { ok: false, code: 'length', text: raw.slice(0, max) };

    var lower = raw.toLowerCase().replace(/\s+/g, ' ');
    var mailForm = lower.replace(/\s*[\(\[]?\bat\b[\)\]]?\s*/g, '@').replace(/\s*[\(\[]?\bdot\b[\)\]]?\s*/g, '.');

    if (digitRunLength(lower) >= 7) return { ok: false, code: 'digits', text: raw };
    if (NUMBER_WORD_RUN.test(lower)) return { ok: false, code: 'digits', text: raw };
    if (EMAIL_RE.test(mailForm) || EMAIL_RE.test(lower) || MAIL_HOST_RE.test(lower)) {
      return { ok: false, code: 'email', text: raw };
    }
    if (URL_RE.test(lower) || DOMAIN_RE.test(lower)) return { ok: false, code: 'url', text: raw };
    if (HANDLE_RE.test(' ' + lower)) return { ok: false, code: 'handle', text: raw };
    if (APP_RE.test(lower)) return { ok: false, code: 'app', text: raw };

    var bad = opts.profanity || [];
    for (var i = 0; i < bad.length; i++) {
      if (bad[i] && lower.indexOf(String(bad[i]).toLowerCase()) !== -1) {
        return { ok: false, code: 'profanity', text: raw };
      }
    }
    return { ok: true, code: null, text: raw };
  }

  /** Replace runs of 6+ digits (allowing separators) with ***. Dates and clock times survive. */
  function maskDigits(text) {
    return stripInvisible(text).replace(/\d[\d\s\-.()]*\d/g, function (run) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(run)) return run;
      var n = (run.match(/\d/g) || []).length;
      return n >= 6 ? '***' : run;
    });
  }

  /** Short check used for nicknames: rejects phone/email-like values. */
  function looksLikeContact(text) {
    var g = guard(text, { max: 100 });
    return !g.ok && (g.code === 'digits' || g.code === 'email' || g.code === 'url' || g.code === 'handle' || g.code === 'app');
  }

  global.LFMatch = {
    normalise: normalise,
    tokens: tokens,
    score: score,
    suggest: suggest,
    guard: guard,
    maskDigits: maskDigits,
    looksLikeContact: looksLikeContact
  };
})(window);
