// Turns plain lines such as "dentist tue 4pm" into tasks and habits. Pure: the clock comes in as
// arguments. It is careful on purpose: a word it is not sure about stays in the title.
import { addDays, dayKey, keyToDate, MAX_POMOS } from './tasks.js';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const TARGET_MAX = 999; // the most a habit can hold
const HOLE = '\u0001'; // left where something was understood and taken out

// ---- word lists ----------------------------------------------------------------
const DAY = '(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)';
const DAY_STARTS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const dayNumber = (word) => DAY_STARTS.indexOf(word.slice(0, 3).toLowerCase());

const MONTH_STARTS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

const PART = '(?:morning|afternoon|evening|night)';
const PART_TIMES = { morning: '08:00', afternoon: '14:00', evening: '19:00', night: '20:00' };

const NUMBER_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const toNumber = (word) => NUMBER_WORDS[word.toLowerCase()] ?? Number(word);

/** Words that can carry on a sentence after a day or a time. */
const LINKING = /^(?:with|about|for|to|at|in|on|and|then|from|before|after)\b/i;
/** After these a day or a time belongs to the thing being named: "the 4pm train", "since monday". */
const NAMING = /(?:^|\s)(?:the|an?|my|our|your|his|her|their|this|last|past|before|after|until|till?|since|from|of|black|good|happy|casual)\s+$/i;
const EVENING_WORDS = /\b(?:tonight|evening|dinner|supper|drinks|party|cinema|movie|concert|theatre)\b/i;

/** Units that say how much of the title: "read 20 pages" is "Read", but "water 3 plants" is "Water plants". */
const MEASURE = /^(?:pages?|chapters?|km|kms|kilomet(?:re|er)s?|miles?|met(?:re|er)s?|steps|laps?|glass(?:es)?|cups?|lit(?:re|er)s?|reps?|sets?|times)$/i;
const NOT_UNITS = /^(?:up|down|in|at|on|of|to|and|or|for|by|with|am|pm|x|a|the|days?|weeks?|months?|years?|st|nd|rd|th)$/i;
/** Verbs that say nothing alone, so the unit stays: "Do pushups". */
const BARE_VERB = /^(?:do|have|get|take|eat|drink|make)?$/i;

const pad = (n) => String(n).padStart(2, '0');
const clock = (h, m = 0) => `${pad(h)}:${pad(m)}`;
const minutesOf = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

// ---- looking around a match -------------------------------------------------------
/** Nothing more is said after this point, other than things already understood. */
const endsAt = (after) => /^[\s,;.!?)\u0001]*$/.test(after) || /^[\s,;]*\u0001/.test(after);
const startsAt = (before) => /^[\s\u0001]*$/.test(before);
const isCapital = (word) => /^[A-Z]/.test(word);

/**
 * Tries `pattern` on every place in the line. `accept(match, before, after)` returns what was
 * understood or null. In it, `keep: true` leaves the words in the title and `put` swaps them.
 */
function take(state, pattern, accept) {
  const re = new RegExp(pattern, 'gi');
  for (let m = re.exec(state.text); m; m = re.exec(state.text)) {
    const before = state.text.slice(0, m.index);
    const after = state.text.slice(m.index + m[0].length);
    const partOfWord = /[\w'’/-]$/.test(before) || /^(?:[\w/]|['’-]\w)/.test(after);
    const found = partOfWord ? null : accept(m, before, after);
    if (found) {
      const { keep, put = HOLE, ...fields } = found;
      Object.assign(state, fields);
      if (!keep) state.text = `${before}${put}${after}`;
      return true;
    }
    re.lastIndex = m.index + 1;
  }
  return false;
}

// ---- how often ------------------------------------------------------------------------
const inRange = (from, to) => EVERY_DAY.filter((d) => (from <= to ? d >= from && d <= to : d >= from || d <= to));

function takeRepeat(state) {
  if (state.days) return false;
  const day = `(${DAY})s?`;
  const list = `${DAY}s?(?:(?:\\s*(?:,|&|/|\\+|\\band\\b)\\s*|\\s+)+${DAY}s?)*`;
  const daysIn = (text) => [...new Set((text.match(new RegExp(`\\b${DAY}`, 'gi')) ?? []).map(dayNumber))].sort();
  const named = (m, after) => isCapital(m[0].split(/\s+/).pop()) && /^\s+[A-Z]/.test(after);

  return (
    take(state, `(?:every|each)\\s+(?:single\\s+)?day`, () => ({ days: EVERY_DAY })) ||
    take(state, `(?:every|each)\\s+(${PART})`, (m) => ({ days: EVERY_DAY, part: m[1].toLowerCase() })) ||
    take(state, `(?:every|each)\\s+(weekday|weekend)s?`, (m) => ({ days: /day/i.test(m[1]) ? inRange(0, 4) : [5, 6] })) ||
    take(state, `(?:(?:every|each|on)\\s+)?${day}\\s*(?:-|–|to)\\s*${day}`, (m) => ({ days: inRange(dayNumber(m[1]), dayNumber(m[2])) })) ||
    take(state, `(?:every|each)\\s+(${list})(?:\\s+(${PART})s?)?`, (m) => ({ days: daysIn(m[1]), ...(m[2] && { part: m[2].toLowerCase() }) })) ||
    // "20 pages a day"
    take(state, `(?:a|per)\\s+day`, (m, before, after) => (/\d\s+\S+(?:\s+of\s+\S+)?\s+$/.test(before) && endsAt(after) ? { days: EVERY_DAY } : null)) ||
    take(state, `daily|everyday`, (m, before, after) =>
      (endsAt(after) && !NAMING.test(before)) || (startsAt(before) && !named(m, after)) || /^\s+\d/.test(after) ? { days: EVERY_DAY } : null
    ) ||
    take(state, `(on\\s+)?(weekdays|weekends)`, (m, before, after) =>
      m[1] || endsAt(after) || startsAt(before) ? { days: /days/i.test(m[2]) ? inRange(0, 4) : [5, 6] } : null
    ) ||
    // several days in a row, or "mondays"
    take(state, `(on\\s+)?(${list})`, (m, before, after) => {
      const days = daysIn(m[2]);
      const plural = /days$/i.test(m[2]);
      return (days.length > 1 || plural) && (m[1] || endsAt(after)) && !named(m, after) && !NAMING.test(before) ? { days } : null;
    })
  );
}

// ---- which day ---------------------------------------------------------------------------
/** The key of a day and month from today on, or null when there is no such date. */
function dateOf(today, month, date, year) {
  const find = (y) => {
    const d = new Date(y, month, date);
    return d.getMonth() === month && d.getDate() === date ? dayKey(d) : null;
  };
  if (year) return find(year);
  const thisYear = keyToDate(today).getFullYear();
  const key = find(thisYear);
  return key && key >= today ? key : find(thisYear + 1);
}

function takeDay(state, today) {
  if (state.day || state.weekday !== undefined) return false;
  const part = `(?:\\s+(?:in\\s+the\\s+)?(${PART}))?`;
  const lead = '(?:(on|by|this|for)\\s+)?';
  const named = `(?:${DAY},?\\s+)?`; // "tue 29 dec"
  const partOf = (word) => (word ? { part: word.toLowerCase() } : {});
  const keepFor = (word) => /^for$/i.test(word ?? '');

  const onDate = (m, before, after, date, month, year) => {
    const lower = month.slice(0, 3).toLowerCase();
    // "may" and "march" are also verbs
    const verb = /^(?:may|march)$/.test(month) && !m[1] && !endsAt(after) && !LINKING.test(after.trimStart());
    const day = verb || NAMING.test(before) ? null : dateOf(today, MONTH_STARTS.indexOf(lower), Number(date), Number(year) || 0);
    return day && { day, keep: keepFor(m[1]) };
  };

  return (
    take(state, `tonight`, () => ({ day: today, part: 'night' })) ||
    take(state, `this\\s+(morning|afternoon|evening)`, (m) => ({ day: today, ...partOf(m[1]) })) ||
    take(state, `${lead}(today|tomorrow|tmrw?)${part}`, (m, before) =>
      isCapital(m[2]) && /[A-Z]\w*\s+$/.test(before) && !startsAt(before)
        ? null // "USA Today"
        : { day: /^today/i.test(m[2]) ? today : addDays(today, 1), ...partOf(m[3]), keep: keepFor(m[1]) }
    ) ||
    take(state, `in\\s+(\\d{1,2}|${Object.keys(NUMBER_WORDS).join('|')})\\s+(day|week)s?(?:['’]?\\s+time)?`, (m) => ({
      day: addDays(today, toNumber(m[1]) * (/week/i.test(m[2]) ? 7 : 1)),
    })) ||
    take(state, `${lead}${named}(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH})(?:,?\\s+(20\\d\\d))?`, (m, b, a) => onDate(m, b, a, m[2], m[3], m[4])) ||
    take(state, `${lead}${named}(${MONTH})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d\\d))?`, (m, b, a) => onDate(m, b, a, m[3], m[2], m[4])) ||
    take(state, `(?:on\\s+)?next\\s+(${DAY})${part}`, (m) => ({ weekday: dayNumber(m[1]), nextWeek: true, ...partOf(m[2]) })) ||
    take(state, `${lead}(${DAY})${part}`, (m, before, after) => {
      const [, prefix, word, partWord] = m;
      const full = /day$/i.test(word);
      const rest = after.trimStart();
      if (NAMING.test(before)) return null;
      if (!partWord && isCapital(word) && isCapital(rest)) {
        // "Sunday Times"; at the very start only "Sunday Call mum" could be meant, and that is a guess
        return null;
      }
      const found = { weekday: dayNumber(word), ...partOf(partWord), keep: keepFor(prefix) };
      if (prefix || partWord || endsAt(after)) return found;
      if (startsAt(before)) {
        if (/^\s*[:,–-]\s/.test(after)) return found;
        return full ? { ...found, keep: true } : null; // "Monday team meeting" keeps its name
      }
      return full && LINKING.test(rest) ? found : null;
    })
  );
}

// ---- what time -----------------------------------------------------------------------------
function takeTime(state) {
  if (state.time || state.hour !== undefined) return false;
  const half = (h, m, letter) => (h >= 1 && h <= 12 && m < 60 ? clock((h % 12) + (/p/i.test(letter) ? 12 : 0), m) : null);
  const ampm = '([ap])\\.?m\\.?';
  const lead = '(?:(?:at|by|@)\\s*)?';

  return (
    // "4-5pm" and "9am to 11am": starts at the first; the words stay, because the end matters too
    take(state, `(\\d{1,2})(?:[:.](\\d\\d))?\\s*(?:${ampm})?\\s*(?:-|–|to)\\s*\\d{1,2}(?:[:.]\\d\\d)?\\s*${ampm}`, (m, before) => {
      const time = half(Number(m[1]), Number(m[2] ?? 0), m[3] ?? m[4]);
      return time && !NAMING.test(before.replace(/from\s+$/i, '')) ? { time, keep: true } : null;
    }) ||
    take(state, `${lead}(\\d{1,2})(?:[:.](\\d\\d))?\\s*${ampm}`, (m, before) => {
      const time = half(Number(m[1]), Number(m[2] ?? 0), m[3]);
      return time && !NAMING.test(before) ? { time } : null;
    }) ||
    take(state, `(\\d{1,2}):(\\d\\d)\\s*(?:-|–|to)\\s*\\d{1,2}:\\d\\d`, (m) =>
      m[1] < 24 && m[2] < 60 ? { time: clock(Number(m[1]), Number(m[2])), keep: true } : null
    ) ||
    take(state, `${lead}(\\d{1,2}):(\\d\\d)`, (m, before) => {
      const [h, min] = [Number(m[1]), Number(m[2])];
      if (h > 23 || min > 59 || NAMING.test(before)) return null;
      return h >= 1 && h <= 11 && m[1].length === 1 ? { hour: h, minute: min } : { time: clock(h, min) };
    }) ||
    take(state, `(at\\s+)?(?:noon|midday)`, (m, before, after) =>
      m[1] || (endsAt(after) && !/[A-Z]\w*\s+$/.test(before)) ? { time: '12:00' } : null
    ) ||
    take(state, `(?:at\\s+|@\\s*)(\\d{1,2})(?:\\s*o['’]?clock)?`, (m, before, after) => {
      const h = Number(m[1]);
      if (h > 23 || !(endsAt(after) || LINKING.test(after.trimStart()))) return null;
      return h >= 1 && h <= 11 ? { hour: h, minute: 0 } : { time: clock(h) };
    })
  );
}

// ---- how much ----------------------------------------------------------------------------------
function takePomos(state) {
  if (state.pomos) return false;
  const ok = (n) => (n >= 1 && n <= MAX_POMOS ? { pomos: n } : null);
  return (
    take(state, `(\\d)\\s*(?:pomodoro(?:s|es)?|pomos?)`, (m) => ok(Number(m[1]))) ||
    take(state, `x\\s?(\\d)`, (m, before, after) => (m[0][0] === 'x' && endsAt(after) ? ok(Number(m[1])) : null))
  );
}

/** "20 pages" or "20 min" in a habit. */
function takeAmount(state) {
  const minutes = (n) => (n >= 1 && n <= TARGET_MAX ? { habitKind: 'time', target: Math.round(n), unit: 'min' } : null);
  return (
    take(state, `(?:for\\s+)?half\\s+an\\s+hour`, () => minutes(30)) ||
    take(state, `(?:for\\s+)?(\\d+)\\s*h(?:ours?|rs?)?\\s*(\\d+)\\s*m(?:in(?:ute)?s?)?`, (m) => minutes(m[1] * 60 + Number(m[2]))) ||
    take(state, `(?:for\\s+)?(\\d+(?:\\.\\d+)?|an?|one|two)[\\s-]*(?:hours?|hrs?|h)`, (m) => minutes(toNumber(m[1]) * 60)) ||
    take(state, `(?:for\\s+)?(\\d+)[\\s-]*min(?:ute)?s?`, (m) => minutes(Number(m[1]))) ||
    take(state, `(\\d+)\\s*([a-z][a-z-]*)(\\s+of\\b)?`, (m, before, after) => {
      const [, amount, unit] = m;
      const target = Number(amount);
      const measure = MEASURE.test(unit);
      if (NOT_UNITS.test(unit) || target < 1 || target > TARGET_MAX || !(measure || (endsAt(after) && !m[3]))) return null;
      const verb = `${before}${after}`.replaceAll(HOLE, ' ').trim();
      const found = { habitKind: 'count', target, unit: unit.toLowerCase() };
      return measure && !BARE_VERB.test(verb) ? found : { ...found, put: unit };
    })
  );
}

// ---- putting it together -----------------------------------------------------------------------------
function tidyTitle(text) {
  const title = text
    .replace(/\(\s*\u0001\s*\)/g, HOLE)
    .replace(/[\s,;]*\u0001[\s\u0001]*(?=[.!?)])/g, '')
    .replace(/[\s,;]*\u0001[\s,;\u0001]*/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, '');
  // "iPhone" keeps its own spelling
  return /^[a-z][A-Z]/.test(title) ? title : title.charAt(0).toUpperCase() + title.slice(1);
}

/** Day and time still open to reading get their simplest meaning; `now` is minutes since midnight. */
function settle(state, today, now, line) {
  const { part, hour, nextWeek } = state;
  const wd = (keyToDate(today).getDay() + 6) % 7;
  const maybeToday = !state.days && (state.weekday === undefined ? (state.day ?? today) === today : state.weekday === wd && !nextWeek);
  let time = state.time ?? '';
  if (hour !== undefined) {
    // Bare hours: 1 to 5 is the afternoon, 6 to 11 the morning, or the evening when that has gone by
    const evening = part ? part !== 'morning' : EVENING_WORDS.test(line);
    const gone = !part && maybeToday && state.weekday === undefined && hour * 60 + state.minute <= now;
    time = clock(hour + (evening || (part !== 'morning' && hour <= 5) || gone ? 12 : 0), state.minute);
  } else if (!time && part && !(maybeToday && minutesOf(PART_TIMES[part]) <= now)) time = PART_TIMES[part];

  let day = state.day ?? today;
  if (state.weekday !== undefined) {
    let ahead = nextWeek ? 7 - wd + state.weekday : (state.weekday - wd + 7) % 7;
    if (ahead === 0 && time && minutesOf(time) <= now) ahead = 7;
    day = addDays(today, ahead);
  }
  return { day, time };
}

/** The first day from `today` on that falls on one of `days`. */
const firstOf = (days, today) => {
  const wd = (keyToDate(today).getDay() + 6) % 7;
  return addDays(today, Math.min(...days.map((d) => (d - wd + 7) % 7)));
};

/**
 * One line. `kind` forces a task or a habit; without it a line that repeats is a habit and anything
 * else a task. Returns null for an empty line.
 */
export function parseLine(line, today, now = 0, kind) {
  const source = line.trim();
  if (!source) return null;
  const plain = source.replace(/^(?:[-*•]\s+|\d{1,2}[.)]\s+)?(?:\[[ x]?\]\s+)?/i, '');
  const bare = plain.replace(/^!+\s*|\s*!+$/g, '');
  const star = bare !== plain && bare !== '';
  const state = { text: bare || plain || source };

  // What one rule takes out can settle the next ("tue 4pm"), so go round until nothing changes
  const rules = [takeRepeat, takeTime, (s) => !s.days && takeDay(s, today)];
  while (rules.some((rule) => rule(state)));

  const result = kind ?? (state.days ? 'habit' : 'task');
  if (result === 'task') takePomos(state);
  else takeAmount(state);

  const { day, time } = settle(state, today, now, source);
  const said = state.day !== undefined || state.weekday !== undefined;
  const title = tidyTitle(state.text) || tidyTitle(plain) || source;
  const common = { kind: result, title, time, star, source };
  if (result === 'task') {
    return { ...common, day: state.days ? firstOf(state.days, today) : day, pomos: state.pomos ?? 1, days: null, habitKind: null, target: null, unit: '' };
  }
  return {
    ...common,
    day: null,
    pomos: 1,
    days: state.days ?? (said ? [(keyToDate(day).getDay() + 6) % 7] : EVERY_DAY),
    habitKind: state.habitKind ?? 'check',
    target: state.target ?? 1,
    unit: state.unit ?? '',
  };
}

/** Every line that says something, in order. */
export const parseQuick = (text, today, now = 0) =>
  text
    .split(/\r?\n/)
    .map((line) => parseLine(line, today, now))
    .filter(Boolean);
