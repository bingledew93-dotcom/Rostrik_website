/* ==========================================================================
   Rostrik — interactive rotation planner
   A miniature version of what the app does: pick a rotation, and watch the
   roster and the wake-up alarms it would set fall into place.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.getElementById('planner');
  if (!root) return;

  var DAY_MS = 86400000;
  var DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                'August', 'September', 'October', 'November', 'December'];

  /* --- Rotation patterns -------------------------------------------------
     Each cycle is an array of one entry per day: 'day' | 'arvo' | 'night' | 'off'
     ---------------------------------------------------------------------- */
  function rep(value, times) {
    var out = [];
    for (var i = 0; i < times; i++) out.push(value);
    return out;
  }

  var PATTERNS = {
    'four-four': {
      label: '4 on / 4 off',
      hint: 'Days',
      summary: '4 on / 4 off',
      cycle: rep('day', 4).concat(rep('off', 4))
    },
    'seven-seven': {
      label: '7/7 D & N',
      hint: 'Swing',
      summary: '7/7 Day & Night swing',
      cycle: rep('day', 7).concat(rep('off', 7), rep('night', 7), rep('off', 7))
    },
    'panama': {
      label: '2-2-3 Panama',
      hint: '12 hr',
      summary: '2-2-3 Panama',
      cycle: ['day', 'day', 'off', 'off', 'day', 'day', 'day', 'off', 'off',
              'day', 'day', 'off', 'off', 'off',
              'night', 'night', 'off', 'off', 'night', 'night', 'night',
              'off', 'off', 'night', 'night', 'off', 'off', 'off']
    },
    'continental': {
      label: 'D / A / N',
      hint: 'Continental',
      summary: 'Continental D/A/N',
      cycle: ['day', 'day', 'arvo', 'arvo', 'night', 'night', 'off', 'off']
    },
    'custom': {
      label: 'Custom',
      hint: 'Your own',
      summary: 'Custom rotation',
      cycle: null
    }
  };

  var SHIFT_META = {
    day:   { name: 'Day shift',       cls: 'day' },
    arvo:  { name: 'Afternoon shift', cls: 'arvo' },
    night: { name: 'Night shift',     cls: 'night' },
    off:   { name: 'Off',             cls: 'off' }
  };

  /* --- State ------------------------------------------------------------ */
  var today = startOfDay(new Date());

  var state = {
    pattern: 'seven-seven',
    // Default the cycle to the 1st of this month so the preview month is full.
    start: new Date(today.getFullYear(), today.getMonth(), 1),
    lead: 90,                       // minutes before shift start
    times: { day: '06:00', arvo: '14:00', night: '18:00' },
    custom: { on: 5, off: 3, type: 'day' },
    view: new Date(today.getFullYear(), today.getMonth(), 1)
  };

  /* --- Element refs ----------------------------------------------------- */
  var els = {
    chips:      root.querySelectorAll('[data-pattern]'),
    startInput: root.querySelector('#pl-start'),
    lead:       root.querySelector('#pl-lead'),
    leadOut:    root.querySelector('#pl-lead-out'),
    customBox:  root.querySelector('#pl-custom'),
    customOn:   root.querySelector('#pl-on'),
    customOff:  root.querySelector('#pl-off'),
    customType: root.querySelector('#pl-type'),
    timeFields: root.querySelectorAll('[data-time-field]'),
    calTitle:   root.querySelector('#pl-cal-title'),
    cal:        root.querySelector('#pl-cal'),
    prev:       root.querySelector('#pl-prev'),
    next:       root.querySelector('#pl-next'),
    summary:    root.querySelector('#pl-summary'),
    alarms:     root.querySelector('#pl-alarms'),
    empty:      root.querySelector('#pl-empty')
  };

  /* --- Date helpers ----------------------------------------------------- */
  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function daysBetween(a, b) {
    return Math.round((startOfDay(a) - startOfDay(b)) / DAY_MS);
  }

  function addDays(d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  }

  function toInputValue(d) {
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function parseInputValue(v) {
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    if (!parts) return null;
    return new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  }

  // Monday-first weekday index (0 = Monday)
  function isoDow(d) {
    return (d.getDay() + 6) % 7;
  }

  function formatDate(d) {
    return DOW[isoDow(d)] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3);
  }

  function formatTime(d) {
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    return h + ':' + m;
  }

  function formatLead(mins) {
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    if (h && m) return h + ' h ' + m + ' min';
    if (h) return h + (h === 1 ? ' hour' : ' hours');
    return m + ' min';
  }

  /* --- Rotation maths --------------------------------------------------- */
  function activeCycle() {
    if (state.pattern !== 'custom') return PATTERNS[state.pattern].cycle;
    var on = Math.max(1, Math.min(14, state.custom.on));
    var off = Math.max(1, Math.min(14, state.custom.off));
    return rep(state.custom.type, on).concat(rep('off', off));
  }

  function shiftOn(date) {
    var cycle = activeCycle();
    var offset = daysBetween(date, state.start);
    if (offset < 0) return null;                 // before the roster begins
    return cycle[offset % cycle.length];
  }

  // Shift types this rotation actually uses — drives which time inputs show.
  function usedTypes() {
    var cycle = activeCycle();
    var seen = {};
    cycle.forEach(function (s) { if (s !== 'off') seen[s] = true; });
    return seen;
  }

  function shiftStartAt(date, type) {
    var parts = (state.times[type] || '06:00').split(':');
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(),
                    Number(parts[0]) || 0, Number(parts[1]) || 0, 0, 0);
  }

  /* Next N working shifts from today (or from the roster start, if later). */
  function upcomingShifts(count) {
    var from = state.start > today ? new Date(state.start) : new Date(today);
    var out = [];
    var cycle = activeCycle();
    var horizon = cycle.length * 3 + 62;

    for (var i = 0; i < horizon && out.length < count; i++) {
      var d = addDays(from, i);
      var type = shiftOn(d);
      if (!type || type === 'off') continue;

      var starts = shiftStartAt(d, type);
      var alarm = new Date(starts.getTime() - state.lead * 60000);

      // Only surface alarms that are still ahead of the viewer.
      if (alarm < new Date()) continue;

      out.push({ date: d, type: type, starts: starts, alarm: alarm });
    }
    return out;
  }

  /* --- Rendering -------------------------------------------------------- */
  function renderCalendar() {
    var view = state.view;
    var year = view.getFullYear();
    var month = view.getMonth();

    els.calTitle.textContent = MONTHS[month] + ' ' + year;

    var first = new Date(year, month, 1);
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var pad = isoDow(first);

    var html = '';
    for (var d = 0; d < 7; d++) {
      html += '<div class="cal__dow">' + DOW[d].charAt(0) + '</div>';
    }

    var cellIndex = 0;
    for (var p = 0; p < pad; p++) {
      html += '<div class="cal__cell cal__cell--pad" aria-hidden="true"></div>';
    }

    for (var n = 1; n <= daysInMonth; n++) {
      var date = new Date(year, month, n);
      var type = shiftOn(date);
      var isToday = date.getTime() === today.getTime();
      var delay = Math.min(cellIndex, 34) * 11;
      var label = formatDate(date) + ' — ' +
                  (type ? SHIFT_META[type].name : 'not rostered');

      html += '<div class="cal__cell"' +
              (type ? ' data-shift="' + SHIFT_META[type].cls + '"' : '') +
              (isToday ? ' data-today="true"' : '') +
              ' style="animation-delay:' + delay + 'ms"' +
              ' title="' + label + '">' + n + '</div>';
      cellIndex++;
    }

    els.cal.innerHTML = html;
  }

  function renderAlarms() {
    var shifts = upcomingShifts(4);

    if (!shifts.length) {
      els.alarms.innerHTML = '';
      els.empty.hidden = false;
      return;
    }
    els.empty.hidden = true;

    els.alarms.innerHTML = shifts.map(function (s, i) {
      var meta = SHIFT_META[s.type];
      var sameDay = s.alarm.getDate() === s.date.getDate() &&
                    s.alarm.getMonth() === s.date.getMonth();
      var when = formatDate(s.alarm) + (sameDay ? '' : ' (night before)');

      return '<li class="alarm alarm--' + meta.cls + '" style="animation-delay:' +
               (i * 90 + 120) + 'ms">' +
               '<span class="alarm__icon" aria-hidden="true">' +
                 '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
                 'stroke-linecap="round" stroke-linejoin="round">' +
                 '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/>' +
                 '<path d="M5 3 2 6"/><path d="m22 6-3-3"/></svg>' +
               '</span>' +
               '<span class="alarm__body">' +
                 '<span class="alarm__time">' + formatTime(s.alarm) + '</span>' +
                 '<span class="alarm__meta">' + when + ' · ' + meta.name +
                   ' starts ' + formatTime(s.starts) + '</span>' +
               '</span>' +
               '<span class="alarm__tag">' + meta.cls + '</span>' +
             '</li>';
    }).join('');
  }

  function renderSummary() {
    var name = PATTERNS[state.pattern].summary;
    if (state.pattern === 'custom') {
      name = state.custom.on + ' on / ' + state.custom.off + ' off';
    }
    var cycle = activeCycle();
    els.summary.textContent = name + ' · ' + cycle.length + '-day cycle · starts ' +
                              formatDate(state.start) + ' · alarm ' +
                              formatLead(state.lead) + ' before each shift';
  }

  function syncTimeFields() {
    var used = usedTypes();
    Array.prototype.forEach.call(els.timeFields, function (field) {
      field.hidden = !used[field.getAttribute('data-time-field')];
    });
  }

  function syncLeadTrack() {
    var min = Number(els.lead.min);
    var max = Number(els.lead.max);
    var pct = ((state.lead - min) / (max - min)) * 100;
    els.lead.style.setProperty('--fill', pct + '%');
    els.leadOut.textContent = formatLead(state.lead);
  }

  function render() {
    syncTimeFields();
    renderSummary();
    renderCalendar();
    renderAlarms();
  }

  /* --- Wiring ----------------------------------------------------------- */
  Array.prototype.forEach.call(els.chips, function (chip) {
    chip.addEventListener('click', function () {
      state.pattern = chip.getAttribute('data-pattern');

      Array.prototype.forEach.call(els.chips, function (c) {
        c.setAttribute('aria-pressed', String(c === chip));
      });

      els.customBox.hidden = state.pattern !== 'custom';
      render();
    });
  });

  els.startInput.addEventListener('change', function () {
    var d = parseInputValue(els.startInput.value);
    if (!d) {
      els.startInput.value = toInputValue(state.start);
      return;
    }
    state.start = d;
    state.view = new Date(d.getFullYear(), d.getMonth(), 1);
    render();
  });

  els.lead.addEventListener('input', function () {
    state.lead = Number(els.lead.value);
    syncLeadTrack();
    renderSummary();
    renderAlarms();
  });

  root.querySelectorAll('[data-time-input]').forEach(function (input) {
    input.addEventListener('change', function () {
      state.times[input.getAttribute('data-time-input')] = input.value || '06:00';
      renderSummary();
      renderAlarms();
    });
  });

  [els.customOn, els.customOff].forEach(function (input) {
    input.addEventListener('change', function () {
      var v = Math.max(1, Math.min(14, Number(input.value) || 1));
      input.value = String(v);
      state.custom[input === els.customOn ? 'on' : 'off'] = v;
      render();
    });
  });

  els.customType.addEventListener('change', function () {
    state.custom.type = els.customType.value;
    render();
  });

  els.prev.addEventListener('click', function () {
    state.view = new Date(state.view.getFullYear(), state.view.getMonth() - 1, 1);
    renderCalendar();
  });

  els.next.addEventListener('click', function () {
    state.view = new Date(state.view.getFullYear(), state.view.getMonth() + 1, 1);
    renderCalendar();
  });

  /* --- Boot ------------------------------------------------------------- */
  els.startInput.value = toInputValue(state.start);
  els.lead.value = String(state.lead);
  els.customOn.value = String(state.custom.on);
  els.customOff.value = String(state.custom.off);
  syncLeadTrack();
  render();
}());
