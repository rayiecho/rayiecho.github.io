/*
 * Company docs and media helpers (company.html, media.html), talking to rayiecho-backend:
 *  - [data-decks="jua" | "afrivid" | "all"]: the pitch decks, for anyone to view or download (files in the
 *    admin's "Pitch Decks" category).
 *  - [data-request="jua" | "afrivid"] buttons: a form to ask for the restricted sections. Regan approves it in
 *    his admin; the visitor keeps a private link where the documents open once approved.
 */
(function () {
  var API = 'https://rayiecho-backend.reaganayiecho.workers.dev';
  var css = document.createElement('style');
  css.textContent =
    '.rd-decks{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin:1rem 0}' +
    '.rd-deck{background:#fff;border:1px solid rgba(27,67,50,.15);border-radius:10px;padding:1.1rem 1.2rem;display:flex;flex-direction:column;gap:.6rem}' +
    '.rd-deck b{font-size:1rem;color:#0D1F0F}.rd-deck span{font-size:.8rem;color:#4B6352}' +
    '.rd-row{display:flex;gap:.5rem;flex-wrap:wrap}' +
    '.rd-btn{display:inline-block;border-radius:999px;padding:.5rem 1rem;font-size:.85rem;font-weight:600;text-decoration:none;cursor:pointer;border:1px solid #1B4332;background:#1B4332;color:#fff;font-family:inherit}' +
    '.rd-btn.light{background:#fff;color:#1B4332}' +
    '.rd-modal{position:fixed;inset:0;background:rgba(13,31,15,.55);display:none;align-items:flex-start;justify-content:center;padding:5vh 1rem;z-index:9999;overflow:auto}' +
    '.rd-card{background:#FAFAF8;border-radius:14px;max-width:520px;width:100%;padding:1.6rem;color:#0D1F0F;font-family:Outfit,system-ui,sans-serif;box-shadow:0 30px 60px rgba(0,0,0,.3)}' +
    '.rd-card h3{font-family:"Cormorant Garamond",Georgia,serif;font-size:1.7rem;color:#1B4332;margin:0 0 .3rem}' +
    '.rd-card label{display:block;font-size:.8rem;font-weight:600;color:#4B6352;margin:.75rem 0 .25rem}' +
    '.rd-card input,.rd-card select,.rd-card textarea{width:100%;box-sizing:border-box;border:1px solid rgba(27,67,50,.2);border-radius:8px;padding:.6rem .7rem;font:inherit;background:#fff;color:#0D1F0F}' +
    '.rd-card textarea{min-height:90px}.rd-msg{font-size:.85rem;margin-top:.6rem}.rd-err{color:#B3261E}' +
    '.rd-link{word-break:break-all;background:#fff;border:1px solid rgba(27,67,50,.2);border-radius:8px;padding:.6rem;font-size:.85rem;margin:.6rem 0}' +
    '.rd-hp{position:absolute;left:-5000px;width:1px;height:1px;overflow:hidden}';
  document.head.appendChild(css);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function size(n) { return n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round((n || 0) / 1e3)) + ' KB'; }

  // ---------------------------------------------------------------- pitch decks
  var boxes = document.querySelectorAll('[data-decks]');
  if (boxes.length) {
    fetch(API + '/api/public/decks').then(function (r) { return r.json(); }).then(function (d) {
      boxes.forEach(function (box) {
        var want = box.getAttribute('data-decks');
        var list = (d.decks || []).filter(function (x) { return want === 'all' || x.company === want; });
        if (!list.length) { box.innerHTML = ''; return; }
        box.innerHTML = '<div class="rd-decks">' + list.map(function (x) {
          return '<div class="rd-deck"><b>' + esc(x.title) + '</b><span>PDF &middot; ' + size(x.size_bytes) + '</span><div class="rd-row">' +
            '<a class="rd-btn" href="' + esc(x.view_url) + '" target="_blank" rel="noopener">View</a>' +
            '<a class="rd-btn light" href="' + esc(x.download_url) + '">Download</a></div></div>';
        }).join('') + '</div>';
      });
    }).catch(function () { boxes.forEach(function (b) { b.innerHTML = ''; }); });
  }

  // ---------------------------------------------------------------- access requests
  var buttons = document.querySelectorAll('[data-request]');
  if (!buttons.length) return;
  var modal = document.createElement('div');
  modal.className = 'rd-modal';
  modal.innerHTML =
    '<div class="rd-card" role="dialog" aria-modal="true" aria-labelledby="rd-title"><div id="rd-body">' +
    '<h3 id="rd-title">Request access</h3><p style="margin:0;color:#4B6352;font-size:.9rem">Business and technical documents are shared with investors, partners, funders and possible hires. Regan reads every request.</p>' +
    '<form id="rd-form"><label for="rd-name">Your name</label><input id="rd-name" required maxlength="120" autocomplete="name">' +
    '<label for="rd-email">Email</label><input id="rd-email" type="email" required maxlength="160" autocomplete="email">' +
    '<label for="rd-org">Organisation (optional)</label><input id="rd-org" maxlength="160" autocomplete="organization">' +
    '<label for="rd-role">You are</label><select id="rd-role"><option value="investor">An investor</option><option value="partner">A partner</option><option value="funder">A funder or donor</option><option value="potential hire">A possible hire</option><option value="journalist">A journalist</option><option value="other">Other</option></select>' +
    '<label for="rd-company">For</label><select id="rd-company"><option value="jua">Jua Institute</option><option value="afrivid">AfriVid Studio</option><option value="both">Both</option></select>' +
    '<label for="rd-wants">You would like</label><select id="rd-wants"><option value="both">Business and technical documents</option><option value="business">Business details</option><option value="technical">Technical documentation</option></select>' +
    '<label for="rd-msg">Why you are asking (optional)</label><textarea id="rd-msg" maxlength="2000"></textarea>' +
    '<div class="rd-hp" aria-hidden="true"><label for="rd-web">Website</label><input id="rd-web" tabindex="-1" autocomplete="off"></div>' +
    '<div class="rd-row" style="margin-top:1rem"><button class="rd-btn" type="submit" id="rd-send">Send request</button><button class="rd-btn light" type="button" id="rd-cancel">Cancel</button></div>' +
    '<p class="rd-msg" id="rd-out"></p></form></div></div>';
  document.body.appendChild(modal);
  var original = document.getElementById('rd-body').innerHTML;
  function close() { modal.style.display = 'none'; }
  function open(company, wants) {
    document.getElementById('rd-body').innerHTML = original;
    modal.style.display = 'flex';
    document.getElementById('rd-company').value = company || 'jua';
    if (wants) document.getElementById('rd-wants').value = wants;
    document.getElementById('rd-cancel').onclick = close;
    document.getElementById('rd-name').focus();
    document.getElementById('rd-form').onsubmit = function (e) {
      e.preventDefault();
      var out = document.getElementById('rd-out');
      var btn = document.getElementById('rd-send');
      btn.disabled = true; out.className = 'rd-msg'; out.textContent = 'Sending…';
      fetch(API + '/api/access-requests', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('rd-name').value, email: document.getElementById('rd-email').value,
          organisation: document.getElementById('rd-org').value, role: document.getElementById('rd-role').value,
          company: document.getElementById('rd-company').value, wants: document.getElementById('rd-wants').value,
          message: document.getElementById('rd-msg').value, website: document.getElementById('rd-web').value,
        }),
      }).then(function (r) { return r.json().then(function (b) { return { ok: r.ok, b: b }; }); }).then(function (x) {
        if (!x.ok) { out.className = 'rd-msg rd-err'; out.textContent = x.b.error || 'Something went wrong. Please try again.'; btn.disabled = false; return; }
        document.getElementById('rd-body').innerHTML =
          '<h3>Request sent</h3><p>Thank you. Regan has your request and will reply by email. Keep this private link: the documents open there once he approves.</p>' +
          '<div class="rd-link" id="rd-link">' + esc(x.b.link || '') + '</div>' +
          '<div class="rd-row"><button class="rd-btn" type="button" id="rd-copy">Copy the link</button><button class="rd-btn light" type="button" id="rd-done">Close</button></div>';
        document.getElementById('rd-done').onclick = close;
        document.getElementById('rd-copy').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(x.b.link || ''); this.textContent = 'Copied'; };
      }).catch(function () { out.className = 'rd-msg rd-err'; out.textContent = 'Could not send. Check your connection, or write to regan@juainstitute.tech.'; btn.disabled = false; });
    };
  }
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  buttons.forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); open(b.getAttribute('data-request'), b.getAttribute('data-wants')); }); });
})();
