// Twin City Concrete Yard & Garden — page behavior.
// Every page works with this file missing; it only adds the interactive parts.
(function () {
  'use strict';

  // ── Home: drag the sun down ────────────────────────────────────────────
  var sun = document.getElementById('sun');
  var photo = document.querySelector('[data-sun-photo]');
  var clock = document.querySelector('[data-sun-clock]');
  function setSun(v) {
    var t = v / 100;
    photo.style.setProperty('--bright', (1.12 - t * 0.5).toFixed(2));
    photo.style.setProperty('--night-a', (t * t).toFixed(2));
    photo.style.setProperty('--glow', (t * 0.32).toFixed(2));
    if (clock) {
      var mins = Math.round(12 * 60 + t * 12 * 60);
      var h24 = Math.floor(mins / 60) % 24;
      var m = mins % 60;
      var h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      clock.textContent = h12 + ':' + (m < 10 ? '0' + m : m) + (h24 >= 12 ? ' pm' : ' am');
    }
  }
  if (sun && photo) {
    sun.addEventListener('input', function () { setSun(Number(sun.value)); });
    setSun(Number(sun.value));
  }

  // ── Lit Stones: size it against a front door ───────────────────────────
  var sizer = document.querySelector('[data-sizer]');
  if (sizer) {
    var sizes = JSON.parse(sizer.getAttribute('data-sizer'));
    var stone = sizer.querySelector('[data-stone]');
    var out = {
      name: sizer.querySelectorAll('[data-size-name]'),
      price: sizer.querySelector('[data-size-price]'),
      dims: sizer.querySelector('[data-size-dims]'),
      blurb: sizer.querySelector('[data-size-blurb]'),
      stage: sizer.querySelector('[data-size-stage]')
    };
    var pills = sizer.querySelectorAll('[data-size]');
    function pick(i) {
      var s = sizes[i];
      if (!s) return;
      stone.style.width = s.w + 'px';
      stone.style.height = s.h + 'px';
      stone.style.fontSize = Math.round(s.h * 0.5) + 'px';
      out.name.forEach(function (el) { el.textContent = s.label.toLowerCase(); });
      out.price.textContent = s.price;
      out.dims.textContent = s.dims;
      out.blurb.textContent = s.blurb;
      out.stage.setAttribute('aria-label', 'A ' + s.label.toLowerCase() + ' stone, ' + s.dims + ', drawn to scale beside a standard front door');
      pills.forEach(function (p, j) { p.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    }
    pills.forEach(function (p, i) { p.addEventListener('click', function () { pick(i); }); });
  }

  // ── Catalog: filter by category ────────────────────────────────────────
  var filters = document.querySelectorAll('[data-filter]');
  if (filters.length) {
    var pieces = document.querySelectorAll('[data-cat]');
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var want = btn.getAttribute('data-filter');
        filters.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        pieces.forEach(function (el) { el.hidden = want !== 'all' && el.getAttribute('data-cat') !== want; });
      });
    });
  }

  // ── Thank you: say so if the photo did not come through ─────────────────
  var photoNote = document.querySelector('[data-photo-missing]');
  if (photoNote && /[?&]photo=missing\b/.test(location.search)) photoNote.hidden = false;
  // The page head has already sent the Ads conversion for ?q=; drop it from the
  // address so a bookmark or a shared link never carries it.
  if (photoNote && /[?&]q=/.test(location.search) && window.history && history.replaceState) {
    try {
      var tyParams = new URLSearchParams(location.search);
      tyParams.delete('q');
      var rest = tyParams.toString();
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    } catch (urlError) { /* leave the address as it is */ }
  }

  // ── Start: prefill what they asked about, then send the request ─────────
  var form = document.getElementById('quote-form');
  if (form) {
    var params = new URLSearchParams(location.search);
    var about = params.get('about');
    if (about) {
      var kind = form.querySelector('[name="type"]');
      var note = form.querySelector('[name="message"]');
      if (params.get('kind') && kind) {
        Array.prototype.forEach.call(kind.options, function (o) { if (o.value === params.get('kind')) kind.value = o.value; });
      }
      if (note && !note.value) note.value = 'Asking about: ' + about.slice(0, 80);
    }

    // The stone message only applies to stones, so hide it for planters and statuary.
    var typeSel = form.querySelector('[name="type"]');
    var stoneField = form.querySelector('[name="stoneMessage"]');
    stoneField = stoneField && stoneField.closest('.field');
    var noStone = ['Concrete Planters', 'Statuary'];
    function syncStone() {
      if (stoneField && typeSel) stoneField.hidden = noStone.indexOf(typeSel.value) !== -1;
    }
    if (typeSel) { typeSel.addEventListener('change', syncStone); syncStone(); }

    var status = document.getElementById('form-status');
    var submitBtn = form.querySelector('[type="submit"]');
    var file = form.querySelector('[name="photo"]');
    if (file) {
      file.addEventListener('change', function () {
        var f = file.files && file.files[0];
        if (f && f.size > 8 * 1024 * 1024) {
          file.value = '';
          say('That photo is over 8MB. Please pick a smaller one.', true);
        } else { say('', false); }
      });
    }
    function say(msg, isErr) {
      status.textContent = msg;
      status.className = 'form-status' + (isErr ? ' err' : '');
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
      var data = {
        name: val('name'),
        phone: val('phone'),
        address: val('address') || '—',
        type: val('type'),
        'Stone Message': (stoneField && stoneField.hidden ? '' : val('stoneMessage')) || '—',
        message: val('message') || '—'
      };
      // Formspree checks anything named "email", so only send it when given.
      if (val('email')) data.email = val('email');
      var f = file && file.files && file.files[0];
      function asJson(body) {
        return { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
      }
      function send(opts) {
        return fetch(form.action, opts).then(function (res) {
          if (!res.ok) throw new Error('rejected');
        });
      }
      // Shrink the photo in the browser so it uploads fast and fits the
      // upload limit. Returns null if this browser cannot read the image.
      function shrink(file) {
        return new Promise(function (resolve) {
          var url = URL.createObjectURL(file);
          var im = new Image();
          im.onload = function () {
            var max = 1800;
            var scale = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
            var cv = document.createElement('canvas');
            cv.width = Math.round(im.naturalWidth * scale);
            cv.height = Math.round(im.naturalHeight * scale);
            cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
            URL.revokeObjectURL(url);
            if (!cv.toBlob) return resolve(null);
            cv.toBlob(function (b) { resolve(b); }, 'image/jpeg', 0.82);
          };
          im.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
          im.src = url;
        });
      }
      function uploadPhoto(file) {
        return shrink(file).then(function (small) {
          var body = small || file;
          if (body.size > 4 * 1024 * 1024) throw new Error('too big');
          return fetch(form.getAttribute('data-photo-endpoint'), {
            method: 'POST',
            headers: { 'Content-Type': small ? 'image/jpeg' : (file.type || 'image/jpeg') },
            body: body
          });
        }).then(function (res) {
          if (!res.ok) throw new Error('photo rejected');
          return res.json();
        }).then(function (j) {
          if (!j || !j.url) throw new Error('no url');
          return j.url;
        });
      }
      var photoDropped = false;
      var attempt;
      if (f) {
        // The form service does not take attachments on Kurt's plan, so the
        // photo is stored on the site and the lead carries a link to it.
        // If that fails, the request still goes through without the photo.
        attempt = uploadPhoto(f).then(function (link) {
          var withLink = {};
          Object.keys(data).forEach(function (k) { withLink[k] = data[k]; });
          withLink['Site Photo'] = link;
          return send(asJson(withLink));
        }, function () {
          photoDropped = true;
          var plain = {};
          Object.keys(data).forEach(function (k) { plain[k] = data[k]; });
          plain['Site Photo'] = 'The customer tried to attach a photo (' + f.name + '), but it could not be uploaded. Ask them to send it.';
          return send(asJson(plain));
        });
      } else {
        attempt = send(asJson(data));
      }
      submitBtn.disabled = true;
      say('Sending…', false);
      attempt.then(function () {
        // One id per accepted request. The thank-you page sends it to Google Ads
        // as the transaction_id, so each quote counts as one conversion.
        var txid = 'q-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
        // Signal accepted inquiries only. Never include customer-entered text.
        try {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ event: 'quote_request_success', form_id: 'quote_request', product_type: data.type, transaction_id: txid });
        } catch (trackingError) { /* the inquiry still went through */ }
        location.href = form.getAttribute('data-thanks') + '?' + (photoDropped ? 'photo=missing&' : '') + 'q=' + txid;
      }).catch(function () {
        submitBtn.disabled = false;
        say('That did not send. Please try again, or call ' + form.getAttribute('data-phone') + '.', true);
      });
    });
  }
})();
