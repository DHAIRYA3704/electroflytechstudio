/* Electrofly Circuit Studio — plans & tokens.
   Only Circuit Studio is paid. 1 token = 1 simulation run.
   Launch offer: free & unlimited for everyone till 31/03/2027, then free for life with 10 runs a day, or Starter ₹29 / Plus ₹49 (limited runs) or Unlimited ₹99 a month. */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbwQ5PQUr76AbfPhTxpdsPtf8Y3CahD3mHRK0Q4iKJMWcy_eqM6Kce9dt3xb7spPx_xf/exec';
  var st = null, loading = null;
  var FREE_UNTIL = new Date('2027-03-31T23:59:59+05:30').getTime();   /* launch offer: truly unlimited for everyone */
  function offer() { return Date.now() < FREE_UNTIL; }
  function auth() {
    var keys = [localStorage, (function () { try { return window.top.localStorage; } catch (e) { return null; } })()];
    for (var i = 0; i < keys.length; i++) { try { var a = keys[i] && JSON.parse(keys[i].getItem('ef_auth') || 'null'); if (a && a.token) return a; } catch (e) {} }
    return null;
  }
  function post(o) { return fetch(API, { method: 'POST', body: JSON.stringify(o) }).then(function (r) { return r.json(); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dmy(ts) { var d = new Date(ts); if (isNaN(d)) return ''; var z = function (n) { return String(n).padStart(2, '0'); }; return z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function hm(ts) { var d = new Date(ts); return isNaN(d) ? '' : d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + ' ' + dmy(ts); }
  function bar(label, left, total, note) {
    var pct = total ? Math.round((total - left) / total * 100) : 0;
    return '<div style="margin-top:10px"><div style="display:flex;justify-content:space-between;font-size:13px;color:#33475e"><span>' + label + '</span><span><b>' + left + '</b> of ' + total + ' left</span></div>' +
      '<div style="height:8px;background:#dfe9f1;border-radius:6px;overflow:hidden;margin-top:4px"><div style="height:100%;width:' + pct + '%;background:' + (pct >= 90 ? '#e5484d' : '#0DA9D1') + '"></div></div>' +
      '<div style="font-size:12px;color:#5a6b80;margin-top:3px">' + note + '</div></div>';
  }
  function meters() {
    return (st.dailyLimit ? bar('Today', st.dayLeft, st.dailyLimit, 'Resets ' + hm(st.dayResetTs)) : '') + (st.noMonthly ? '' : bar('This month', st.tokensLeft, st.tokensMonth, 'Renews on ' + dmy(st.endsTs)));
  }
  function signInUrl() { return /(^|\.)verse\./.test(location.hostname) ? location.origin + '/' : 'https://electroflytechstudio.in/#account'; }

  function load(force) {
    var a = auth(); if (!a) { st = { signedOut: true }; badge(); return Promise.resolve(st); }
    if (st && !st.signedOut && !force) return Promise.resolve(st);
    if (loading && !force) return loading;
    loading = post({ action: 'studioPlan', token: a.token }).then(function (j) {
      st = j && j.ok ? j : (j && j.auth === false ? { signedOut: true } : { offline: true }); loading = null; badge(); return st;
    }).catch(function () { loading = null; st = { offline: true }; badge(); return st; });
    return loading;
  }

  function badgeText() {
    if (offer()) return auth() ? 'Unlimited & free till 31/03/2027' : 'Sign in free · unlimited till 31/03/2027';
    if (!st) return 'Checking plan…';
    if (st.signedOut) return 'Sign in to use';
    if (st.offline) return 'Circuit Studio';
    if (st.plan === 'trial') return 'Free · till ' + dmy(st.trialEndsTs);
    if (st.plan === 'none') return 'Choose a plan';
    if (st.unlimited) return 'Unlimited';
    if (st.plan === 'free') return 'Free · ' + st.dayLeft + '/' + st.dailyLimit + ' today';
    if (st.dailyLimit) return st.dayLeft + '/' + st.dailyLimit + ' today · ' + st.tokensLeft + ' this month';
    return st.tokensLeft + ' run' + (st.tokensLeft === 1 ? '' : 's') + ' left';
  }
  function badge() {
    var run = document.getElementById('stRun'); if (!run) return;
    var b = document.getElementById('stPlan');
    if (!b) {
      b = document.createElement('button'); b.id = 'stPlan'; b.className = 'wbb'; b.type = 'button'; b.title = 'Your Circuit Studio plan';
      b.style.cssText = 'border-color:#0DA9D1;color:#0b6f8a;font-weight:700';
      b.addEventListener('click', function () { show(); });
      run.parentNode.insertBefore(b, run);
    }
    b.textContent = '⚡ ' + badgeText();
  }

  /* called at the start of every simulation run; returns true to let it run now */
  function gate(retry) {
    if (offer()) { var a0 = auth(); if (!a0) { show(); return false; } post({ action: 'studioUse', token: a0.token }).catch(function () {}); return true; }   // launch offer: free & unlimited, sign-in required
    if (!st || loading) { load().then(function (s) { if (s && (s.canRun || s.offline)) retry(); else show(); }); return false; }
    if (st.offline) { load(true); return true; }            // never block students because of a network hiccup
    if (st.signedOut || !st.canRun) { show(); return false; }
    var a = auth();
    if (!st.unlimited) { if (!st.noMonthly) st.tokensLeft = Math.max(0, st.tokensLeft - 1); if (st.dailyLimit) st.dayLeft = Math.max(0, st.dayLeft - 1); st.canRun = (st.noMonthly || st.tokensLeft > 0) && (!st.dailyLimit || st.dayLeft > 0); }
    badge();
    if (a) post({ action: 'studioUse', token: a.token }).then(function (j) {
      if (!j) return;
      if (j.auth === false) { st = { signedOut: true }; badge(); return; }
      if (j.ok) { st = j; badge(); }
      else if (j.need === 'plan') { st = j; badge(); show(); }
    }).catch(function () {});
    return true;
  }

  function modal(html) {
    var m = document.getElementById('efPlanM');
    if (!m) {
      m = document.createElement('div'); m.id = 'efPlanM';
      m.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(8,20,40,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit';
      m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-efpx]')) m.remove(); });
      document.body.appendChild(m);
    }
    m.innerHTML = '<div style="background:#fff;color:#0b2545;border-radius:18px;max-width:760px;width:100%;max-height:92vh;overflow:auto;padding:22px 22px 18px;box-shadow:0 20px 60px rgba(0,0,0,.3)">' + html + '</div>';
    return m;
  }
  function planCards() {
    var cur = st && st.plan;
    return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:14px 0">' +
      (st.plans || []).map(function (p) {
        var on = cur === p.id, best = p.id === 'p49';
        return '<div style="border:2px solid ' + (on ? '#0DA9D1' : best ? '#9fd9ea' : '#e3e8ef') + ';border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:6px;position:relative">' +
          (best ? '<span style="position:absolute;top:-10px;right:10px;background:#0DA9D1;color:#fff;font-size:11px;font-weight:700;border-radius:20px;padding:2px 8px">Popular</span>' : '') +
          '<b style="font-size:16px">' + esc(p.name) + '</b><div><b style="font-size:26px">₹' + p.price + '</b><span style="color:#5a6b80"> / month</span></div>' +
          '<div style="color:#33475e;font-size:14px">' + (p.unlimited ? '<b>Unlimited</b> simulation runs<br>No daily limit' : '<b>' + p.daily + '</b> runs a day<br><b>' + p.tokens + '</b> runs a month') + '</div>' +
          '<div style="color:#5a6b80;font-size:12.5px">' + (p.unlimited ? 'Renews every 30 days' : 'Daily runs reset at midnight · monthly runs renew every 30 days') + '</div>' +
          (on ? '<span style="margin-top:auto;text-align:center;font-weight:700;color:#0b6f8a;padding:8px">Your plan</span>'
            : '<button data-efbuy="' + p.id + '" style="margin-top:auto;border:0;border-radius:10px;padding:10px;font-weight:700;cursor:pointer;background:' + (st.payOn ? '#0b2545;color:#fff' : '#e9eef4;color:#5a6b80') + '">' + (st.payOn ? 'Choose ' + esc(p.name) : 'Opens soon') + '</button>') +
          '</div>';
      }).join('') + '</div>';
  }
  function show(msg) {
    if (offer()) { modal('<div style="display:flex;justify-content:space-between;gap:10px"><b style="font-size:20px">⚡ Circuit Studio — launch offer</b><button data-efpx aria-label="Close" style="border:0;background:#eef2f6;border-radius:10px;width:34px;height:34px;font-size:18px;cursor:pointer">×</button></div>' +
      (auth() ? '<div style="margin:14px 0;padding:14px;border-radius:12px;background:#eaf7fb"><b>You are signed in — free and unlimited till 31/03/2027.</b><div style="color:#33475e;margin-top:4px">No limits on simulation runs. Build and simulate as much as you like.</div></div>'
        : '<div style="margin:14px 0;padding:14px;border-radius:12px;background:#eaf7fb"><b>Sign in free to use Circuit Studio — unlimited till 31/03/2027.</b><div style="color:#33475e;margin-top:4px">Use your Electrofly account (same as the website). It takes a few seconds with your email.</div><a href="' + signInUrl() + '" target="_top" style="display:inline-block;margin-top:10px;background:#0DA9D1;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:11px 18px">Sign in free</a></div>') +
      '<div style="color:#33475e;font-size:14px">From 01/04/2027 Circuit Studio stays free with 10 runs a day, with optional plans for more:</div>' + (st && st.plans ? planCards() : '<div style="margin:10px 0;color:#33475e;font-size:14px">Starter ₹29/month · Plus ₹49/month · Unlimited ₹99/month</div>') +
      '<div style="color:#5a6b80;font-size:12.5px">Lessons, Verse coding and everything else in Electrofly Verse stay free for life.</div>'); return; }
    var head = '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><b style="font-size:20px">⚡ Circuit Studio plans</b><div style="color:#5a6b80;font-size:14px;margin-top:2px">Everything else in Electrofly Verse and Learn Lab stays free for life. 1 token = 1 simulation run.</div></div><button data-efpx aria-label="Close" style="border:0;background:#eef2f6;border-radius:10px;width:34px;height:34px;font-size:18px;cursor:pointer">×</button></div>';
    if (!st || st.signedOut) {
      modal(head + '<div style="margin:16px 0;padding:14px;border-radius:12px;background:#eaf7fb"><b>Sign in to use Circuit Studio.</b><div style="color:#33475e;margin-top:4px">Use your Electrofly account (same as the website). Free with ' + 10 + ' runs a day, or pick a plan for more.</div></div>' +
        '<a href="' + signInUrl() + '" target="_top" style="display:inline-block;background:#0DA9D1;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:11px 18px">Sign in</a>');
      return;
    }
    if (st.offline) { modal(head + '<p style="margin:16px 0">Could not check your plan right now. Please check your internet and try again.</p>'); return; }
    var top;
    if (st.plan === 'trial') top = '<b>Launch offer — unlimited runs.</b><div style="color:#33475e;margin-top:4px">Unlimited until <b>' + dmy(st.trialEndsTs) + '</b>. After that Circuit Studio stays free with ' + (st.freeDaily || 10) + ' runs a day, or pick a plan below for more.</div>';
    else if (st.plan === 'free') top = '<b>Free plan — ' + st.dailyLimit + ' simulation runs every day, free for life.</b><div style="color:#33475e;margin-top:4px">Need more? Pick a plan below.</div>' + meters();
    else top = '<b>' + esc(st.label) + '</b>' + (st.unlimited ? '<div style="color:#33475e;margin-top:4px">Unlimited runs · renews on ' + dmy(st.endsTs) + '</div>' : meters());
    if (st.plan !== 'trial' && !st.unlimited && !st.canRun) top = st.why === 'day'
      ? '<b>Daily limit reached — ' + st.dailyLimit + ' runs used today.</b><div style="color:#33475e;margin-top:4px">More runs at ' + hm(st.dayResetTs) + ' (midnight), or upgrade now.</div>' + meters()
      : '<b>You have used all ' + st.tokensMonth + ' runs this month.</b><div style="color:#33475e;margin-top:4px">They renew on ' + dmy(st.endsTs) + ', or upgrade now for more.</div>' + meters();
    modal(head + '<div style="margin:16px 0 4px;padding:14px;border-radius:12px;background:#eaf7fb">' + top + '</div>' + (st.plan === 'free' || st.plan === 'trial' ? '<div style="margin-top:12px;padding:10px 12px;border:1.5px dashed #cfd9e3;border-radius:12px;color:#33475e;font-size:14px"><b>Free</b> · ₹0 · ' + (st.freeDaily || 10) + ' runs a day, forever</div>' : '') + (msg ? '<div style="color:#b42318;margin-top:8px">' + esc(msg) + '</div>' : '') + planCards() +
      (st.payOn ? '' : '<div style="color:#5a6b80;font-size:12.5px">Paid plans open soon. You will see the payment option here.</div>'));
  }
  function rzpJs() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-efbuy]'); if (!b) return;
    var a = auth(); if (!a) { show(); return; }
    if (!st.payOn) return;
    b.disabled = true; b.textContent = 'Opening payment…';
    post({ action: 'studioBuy', token: a.token, plan: b.dataset.efbuy }).then(function (j) {
      if (!j.ok) throw new Error(j.error || 'Could not start the payment.');
      return rzpJs().then(function () {
        var o = j.razorpay;
        o.handler = function (r) {
          post({ action: 'studioPaid', token: a.token, razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature })
            .then(function (k) { if (k.ok) { st = k; badge(); show(); } else show(k.error || 'Payment received but not confirmed yet. Please contact us on WhatsApp.'); })
            .catch(function () { show('Payment received but not confirmed yet. Please contact us on WhatsApp.'); });
        };
        o.theme = { color: '#0DA9D1' };
        o.modal = { ondismiss: function () { show(); } };
        new window.Razorpay(o).open();
      });
    }).catch(function (x) { show(x.message); });
  });

  window.EFPLAN = { gate: gate, load: load, show: show, state: function () { return st; } };
  var tries = 0; (function wait() { if (document.getElementById('stRun')) { badge(); load(); } else if (tries++ < 600) setTimeout(wait, 500); })();
  addEventListener('storage', function (e) { if (e.key === 'ef_auth') load(true); });
  addEventListener('focus', function () { if (st && st.signedOut && auth()) load(true); });
})();
