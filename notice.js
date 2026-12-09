
/* CHEBU weekend delivery notice v3 */
(function () {
  'use strict';
  if (window.__chebuWeekendNoticeLoaded) return;
  window.__chebuWeekendNoticeLoaded = true;

  var allowed = ['00078', '00208', '00221'];
  var id = 'chebu-weekend-delivery-notice';
  var eligible = false, attached = false, revision = 0;

  var preview = new URLSearchParams(location.search)
    .get('chebu_notice_preview') === '1';

  try {
    preview = preview ||
      sessionStorage.getItem('chebu_notice_preview') === '1';
  } catch (e) {}

  var riga = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Riga',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });

  var months = [
    'janvārī','februārī','martā','aprīlī',
    'maijā','jūnijā','jūlijā','augustā',
    'septembrī','oktobrī','novembrī','decembrī'
  ];

  var exceptions = {};

  function plus(d, n) {
    var x = new Date(d.getTime());
    x.setUTCDate(x.getUTCDate() + n);
    return x;
  }

  function message(now) {
    var p = {};
    riga.formatToParts(now).forEach(function (x) {
      p[x.type] = x.value;
    });

    var d = new Date(Date.UTC(
      +p.year, +p.month - 1, +p.day
    ));

    var day = d.getUTCDay();
    var min = +p.hour * 60 + +p.minute;

    if (!preview && !(
      (day === 6 && min >= 540) ||
      (day === 0 && min < 1320)
    )) return '';

    var sat = day === 0
      ? plus(d, -1)
      : plus(d, (6 - day + 7) % 7);

    var override = exceptions[
      sat.toISOString().slice(0, 10)
    ];

    var a = override
      ? new Date(override[0] + 'T00:00:00Z')
      : plus(sat, 8);

    var b = override
      ? new Date(override[1] + 'T00:00:00Z')
      : plus(sat, 9);

    var label =
      a.getUTCMonth() === b.getUTCMonth() &&
      a.getUTCFullYear() === b.getUTCFullYear()
      ? a.getUTCDate() + '.–' +
        b.getUTCDate() + '. ' +
        months[b.getUTCMonth()]
      : a.getUTCDate() + '. ' +
        months[a.getUTCMonth()] + ' – ' +
        b.getUTCDate() + '. ' +
        months[b.getUTCMonth()];

    return 'Pasūtot tagad, piegāde: ' +
      label + ' (ēdienkarte var mainīties).';
  }

  function render() {
    var old = document.getElementById(id);
    var text = eligible ? message(new Date()) : '';

    var button = text && Array.from(
      document.querySelectorAll(
        'button, [role="button"], input[type="submit"], a.form-control__button'
      )
    ).find(function (el) {
      var label = (el.value || el.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();

      return el.getClientRects().length &&
        ['doties uz maksājumu',
         'go to payment',
         'proceed to payment'].indexOf(label) !== -1;
    });

    if (!button) {
      if (old) old.remove();
      return;
    }

    var anchor =
      button.closest('.form-control--button') || button;

    var notice = old || document.createElement('div');

    notice.id = id;
    notice.style.cssText =
      'font-size:15px;line-height:1.5;color:inherit;' +
      'margin:12px 0;font-weight:500;';

    if (notice.textContent !== text) {
      notice.textContent = text;
    }

    if (notice.nextElementSibling !== anchor) {
      anchor.parentNode.insertBefore(notice, anchor);
    }
  }

  function applyCart(cart) {
    var items = cart && cart.items;

    eligible = Array.isArray(items) &&
      items.length > 0 &&
      items.every(function (item) {
        return item.product &&
          allowed.indexOf(
            String(item.product.sku)
          ) !== -1;
      });

    render();
  }

  function readCart() {
    var ticket = ++revision;

    try {
      window.Ecwid.Cart.get(function (cart) {
        if (ticket === revision) applyCart(cart);
      });
    } catch (e) {
      eligible = false;
      render();
    }
  }

  function attach() {
    if (attached) return;

    var ecwid = window.Ecwid;

    if (!ecwid || !ecwid.Cart ||
        !ecwid.Cart.get ||
        !ecwid.OnCartChanged ||
        !ecwid.OnPageLoaded) return;

    attached = true;

    ecwid.OnCartChanged.add(function (cart) {
      ++revision;
      applyCart(cart);
    });

    ecwid.OnPageLoaded.add(readCart);
    readCart();
  }

  attach();

  setInterval(function () {
    attach();
    render();
  }, 500);
})();
