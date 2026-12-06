/* THE PLAYTEST NOTE, FOR A PAGE THAT STANDS OUTSIDE THE GAME (2026-12-06, Sam: "Add the NOTE button to the climb page").
   The game has its own (Dream Street Shuffle.twee, "PLAYTEST NOTE"); this is the same box, button and Shift+N for a page opened on its own, and it writes to the same list in the
   browser (localStorage dssPlaytestNotes), so notes made here and in the game on the same site export together. Shown only in test mode, by the game's own rule: on localhost, or
   after ?dev=1 (remembered until ?dev=0). Never inside the game's frame (?embed=1): there the game's own button is on top. The page says where it is with window.dssNoteWhere()
   -> { passage, tags }, and may clear its held keys in window.dssNoteOnOpen(). */
(function () {
  if (/[?&]embed=1/.test(location.search)) return;
  var DEV = (function () { try { var m = location.search.match(/[?&]dev=([01])/); if (m) localStorage.setItem('dssDev', m[1]); if (localStorage.getItem('dssDev') === '1') return true; if (localStorage.getItem('dssDev') === '0') return false; } catch (e) {} return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); })();
  if (!DEV) return;
  var KEY = 'dssPlaytestNotes', open = null;
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch(e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch(e) { return false; } }
  function where() { try { if (window.dssNoteWhere) return window.dssNoteWhere(); } catch (e) {} return { passage: document.title || location.pathname, tags: '' }; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function stamp(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function asMarkdown(list) {
    var out = '# Dream Street Shuffle playtest notes\n\nExported ' + stamp(new Date()) + ', ' + list.length + ' note' + (list.length === 1 ? '' : 's') + '.\n\n';
    list.forEach(function(n, i) {
      out += (i + 1) + '. **' + n.passage + '**' + (n.tags ? ' (' + n.tags + ')' : '') + ', ' + n.time + '\n   ' + String(n.note).replace(/\n/g, '\n   ') + '\n';
    });
    return out;
  }
  function exportNotes(msg) {
    var list = load(); if (!list.length) { msg('No notes yet.'); return; }
    var md = asMarkdown(list), d = new Date(), name = 'dss-playtest-notes-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.md';
    try { if (navigator.clipboard) navigator.clipboard.writeText(md).catch(function(){}); } catch(e) {}
    try {
      var url = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
      msg('Exported ' + list.length + ' note' + (list.length === 1 ? '' : 's') + ' to ' + name + ' (also on the clipboard).');
    } catch(e) { msg('Download failed; the notes are on the clipboard.'); }
  }
  function toast(text) {
    var t = document.createElement('div'); t.textContent = text;
    t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483001;background:#173126;color:#d8f2e2;border:1px solid #4f9a76;border-radius:6px;padding:8px 14px;font:13px/1.3 system-ui,sans-serif;pointer-events:none;opacity:1;transition:opacity .4s';
    document.body.appendChild(t); setTimeout(function() { t.style.opacity = '0'; }, 1400); setTimeout(function() { t.remove(); }, 1900);
  }
  function close() { if (!open) return; window.removeEventListener('keydown', open.trap, true); open.el.remove(); open = null; }
  function show() {
    if (open) { open.ta.focus(); return; }
    var w = where(), el = document.createElement('div');
    el.id = 'dss-playtest-note';
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px';
    el.innerHTML = '<div style="width:min(520px,100%);background:#141a17;color:#e6efe9;border:1px solid #4f9a76;border-radius:8px;padding:14px 16px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5)">' +
      '<div style="font-size:11px;letter-spacing:.12em;color:#8fd0ad;margin-bottom:6px">PLAYTEST NOTE</div>' +
      '<div class="pn-where" style="font-size:12px;color:#a9bdb1;margin-bottom:8px"></div>' +
      '<textarea rows="4" style="width:100%;box-sizing:border-box;background:#0d1210;color:#f2f7f4;border:1px solid #3c6a55;border-radius:5px;padding:8px;font:14px/1.4 system-ui,sans-serif;resize:vertical"></textarea>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px">' +
        '<button type="button" class="pn-save" style="background:#2f7a57;color:#fff;border:0;border-radius:5px;padding:7px 12px;cursor:pointer;font:13px system-ui,sans-serif">Save (Enter)</button>' +
        '<button type="button" class="pn-cancel" style="background:transparent;color:#cfe3d7;border:1px solid #3c6a55;border-radius:5px;padding:7px 12px;cursor:pointer;font:13px system-ui,sans-serif">Cancel (Esc)</button>' +
        '<span style="flex:1"></span>' +
        '<span class="pn-count" style="font-size:12px;color:#a9bdb1"></span>' +
        '<button type="button" class="pn-export" style="background:transparent;color:#8fd0ad;border:1px solid #3c6a55;border-radius:5px;padding:7px 10px;cursor:pointer;font:12px system-ui,sans-serif">Export</button>' +
        '<button type="button" class="pn-clear" style="background:transparent;color:#e3a3a3;border:1px solid #6a3c3c;border-radius:5px;padding:7px 10px;cursor:pointer;font:12px system-ui,sans-serif">Clear</button>' +
      '</div><div class="pn-msg" style="font-size:12px;color:#8fd0ad;margin-top:8px;min-height:1em"></div></div>';
    el.querySelector('.pn-where').textContent = w.passage + (w.tags ? '  ·  ' + w.tags : '');
    document.body.appendChild(el);
    var ta = el.querySelector('textarea'), msg = function(t) { el.querySelector('.pn-msg').textContent = t; };
    var count = function() { var n = load().length; el.querySelector('.pn-count').textContent = n + ' saved'; };
    count();
    function commit() {
      var text = ta.value.trim(); if (!text) { close(); return; }
      var list = load(); list.push({ time: stamp(new Date()), passage: w.passage, tags: w.tags, note: text });
      if (save(list)) { close(); toast('Noted (' + list.length + ')'); } else msg('Could not save: this browser blocks local storage.');
    }
    var trap = function(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === 'Enter' && !e.shiftKey && document.activeElement === ta) { e.preventDefault(); e.stopPropagation(); commit(); return; }
      e.stopPropagation(); /* everything else stays in the box; the game never sees it */
    };
    window.addEventListener('keydown', trap, true);
    el.addEventListener('mousedown', function(e) { if (e.target === el) close(); });
    el.querySelector('.pn-save').onclick = commit;
    el.querySelector('.pn-cancel').onclick = close;
    el.querySelector('.pn-export').onclick = function() { exportNotes(msg); };
    el.querySelector('.pn-clear').onclick = function() { if (!load().length) { msg('Nothing to clear.'); return; } if (confirm('Delete all ' + load().length + ' playtest notes from this browser? Export first if you want them.')) { save([]); count(); msg('Cleared.'); } };
    open = { el: el, ta: ta, trap: trap }; try { if (window.dssNoteOnOpen) window.dssNoteOnOpen(); } catch (e) {}
    setTimeout(function() { ta.focus(); }, 0);
  }
  window.dssPlaytestNote = show;
  window.dssPlaytestNotes = { list: load, exportMarkdown: function () { return asMarkdown(load()); } };
  window.addEventListener('keydown', function (e) {
    if (open) return;
    if (!((e.key === 'N' || e.key === 'n' || e.code === 'KeyN') && e.shiftKey) || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement, tag = a && a.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || (a && a.isContentEditable)) return;
    e.preventDefault(); e.stopImmediatePropagation(); show();
  }, true);
  function noteBtn() {
    if (!document.body || document.getElementById('dss-note-btn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'dss-note-btn'; b.textContent = 'NOTE'; b.title = 'Playtest note (Shift+N)';
    b.style.cssText = 'position:fixed;left:10px;top:50%;z-index:2147482999;background:#173126;color:#d8f2e2;border:1px solid #4f9a76;border-radius:5px;padding:5px 10px;font:600 11px/1 system-ui,sans-serif;letter-spacing:.08em;cursor:pointer;opacity:.8';
    document.body.appendChild(b);
  }
  window.addEventListener('pointerdown', function (e) { if (e.target && e.target.id === 'dss-note-btn') { e.preventDefault(); e.stopImmediatePropagation(); if (!open) show(); } }, true);
  window.addEventListener('click', function (e) { if (e.target && e.target.id === 'dss-note-btn') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  setInterval(noteBtn, 1000); noteBtn();
})();
