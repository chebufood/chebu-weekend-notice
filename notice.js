
/* CHEBU weekend delivery notice v2 */
(function () {
  'use strict';
  if (window.__chebuWeekendNoticeLoaded) return;
  window.__chebuWeekendNoticeLoaded = true;

  var KEY = 'chebu_weekend_delivery_notice';
  var months = ['janvārī','februārī','martā','aprīlī','maijā','jūnijā',
    'jūlijā','augustā','septembrī','oktobrī','novembrī','decembrī'];

  var preview = new URLSearchParams(window.location.search)
    .get('chebu_notice_preview') === '1';

  var exceptions = {};

  var rigaDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Riga',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });

  function localTime(now) {
    var parts = {};
    rigaDate.formatToParts(now).forEach(function (p) {
      parts[p.type] = p.value;
    });
    return {
      date: new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day)),
      minutes: (+parts.hour * 60) + (+parts.minute)
    };
  }

  function plusDays(d, n) {
    var copy = new Date(d.getTime());
    copy.setUTCDate(copy.getUTCDate() + n);
    return copy;
  }

  function dateLabel(a, b) {
    if (a.getUTCFullYear() === b.getUTCFullYear() &&
        a.getUTCMonth() === b.getUTCMonth()) {
      return a.getUTCDate() + '.–' + b.getUTCDate() +
        '. ' + months[b.getUTCMonth()];
    }
    return a.getUTCDate() + '. ' + months[a.getUTCMonth()] +
      ' – ' + b.getUTCDate() + '. ' + months[b.getUTCMonth()];
  }

  function message(now) {
    var local = localTime(now);
    var today = local.date;
    var day = today.getUTCDay();

    var active = (day === 6 && local.minutes >= 9 * 60) ||
      (day === 0 && local.minutes < 22 * 60);

    if (!active && !preview) return '';

    if (day !== 6 && day !== 0) {
      today = plusDays(today, (6 - day + 7) % 7);
      day = 6;
    }

    var saturday = day === 0 ? plusDays(today, -1) : today;
    var override = exceptions[saturday.toISOString().slice(0, 10)];

    var sunday = override
      ? new Date(override[0] + 'T00:00:00Z')
      : plusDays(saturday, 8);

    var monday = override
      ? new Date(override[1] + 'T00:00:00Z')
      : plusDays(saturday, 9);

    return 'Pasūtot tagad, piegāde: ' +
      dateLabel(sunday, monday) +
      ' (ēdienkarte var mainīties).';
  }

  var previous;
  var needsRefresh = false;

  function update() {
    var title = message(new Date());

    if (title !== previous) {
      window.ec = window.ec || {};
      window.ec.order = window.ec.order || {};
      window.ec.order.extraFields =
        window.ec.order.extraFields || {};

      if (title) {
        window.ec.order.extraFields[KEY] = {
          title: title,
          type: 'empty',
          required: false,
          available: true,
          checkoutDisplaySection: 'payment_details'
        };
      } else if (window.ec.order.extraFields[KEY]) {
        window.ec.order.extraFields[KEY].available = false;
      }

      needsRefresh = Boolean(title || previous);
      previous = title;
    }

    if (needsRefresh && window.Ecwid &&
        typeof window.Ecwid.refreshConfig === 'function') {
      needsRefresh = false;
      window.Ecwid.refreshConfig();
    }
  }

  update();
  window.setInterval(update, 1000);
  window.addEventListener('focus', update);
  document.addEventListener('visibilitychange', update);
})();
