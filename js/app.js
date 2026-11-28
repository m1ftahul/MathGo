/* app.js — UI, navigasi skrin, PWA install & pendaftaran service worker */
(function (root, doc) {
  'use strict';

  var i18n = root.MathGo.i18n;
  var storage = root.MathGo.storage;
  var audio = root.MathGo.audio;
  var game = root.MathGo.game;

  var TOPIC_EMOJI = { tambah: '➕', tolak: '➖', darab: '✖️', bahagi: '➗', campur: '🎲' };
  var TOPIC_ORDER = ['tambah', 'tolak', 'darab', 'bahagi', 'campur'];
  var TIMER_CIRCUMFERENCE = 2 * Math.PI * 19; // padan dengan r="19" dalam SVG

  var $ = function (id) { return doc.getElementById(id); };

  var el = {};
  var selection = { topic: 'tambah', level: 'mudah', mode: 'latihan' };
  var deferredInstall = null;
  var editingId = null;      // pemain yang sedang diedit (null = cipta baharu)
  var draftAvatar = '';      // avatar dipilih dalam editor, belum disimpan
  var reducedMotion = root.matchMedia
    ? root.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

  // ---------- navigasi skrin ----------

  var currentScreen = 'home';

  function show(name) {
    var screens = doc.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) {
      screens[i].classList.toggle('active', screens[i].id === 'screen-' + name);
    }
    currentScreen = name;
    root.scrollTo(0, 0);
  }

  // ---------- home ----------

  /** Pulangkan false jika belum ada profil aktif untuk dipaparkan. */
  function renderHome() {
    var data = storage.player();
    if (!data) return false;
    game.syncUnlocks();

    $('player-chip-avatar').textContent = data.avatar;
    $('player-chip-name').textContent = data.name;

    var need = game.xpForLevel(data.level);
    $('level-num').textContent = data.level;
    $('xp-now').textContent = data.xp;
    $('xp-need').textContent = need;
    $('xp-fill').style.width = Math.min(100, (data.xp / need) * 100) + '%';

    var grid = $('topic-grid');
    grid.innerHTML = '';

    TOPIC_ORDER.forEach(function (topic) {
      var unlocked = game.isUnlocked(topic);
      var stars = data.stars[topic] || 0;

      var card = doc.createElement('button');
      card.type = 'button';
      card.className = 'topic-card' + (unlocked ? '' : ' locked');
      card.setAttribute('data-topic', topic);
      if (!unlocked) card.disabled = true;

      var emoji = doc.createElement('span');
      emoji.className = 'topic-emoji';
      emoji.setAttribute('aria-hidden', 'true');
      emoji.textContent = unlocked ? TOPIC_EMOJI[topic] : '🔒';
      card.appendChild(emoji);

      var name = doc.createElement('span');
      name.className = 'topic-name';
      name.textContent = i18n.t('topic.' + topic);
      card.appendChild(name);

      var note = doc.createElement('span');
      if (unlocked) {
        note.className = 'topic-stars';
        note.textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
      } else {
        note.className = 'topic-lock';
        note.textContent = i18n.t('home.locked', { n: game.unlockLevel(topic) });
      }
      card.appendChild(note);

      card.addEventListener('click', function () {
        audio.unlock();
        audio.tap();
        openSetup(topic);
      });

      grid.appendChild(card);
    });

    return true;
  }

  /** Ke menu utama; jika tiada profil langsung, ke onboarding. */
  function goHome() {
    if (renderHome()) {
      show('home');
    } else {
      renderEditor(null);
      show('editor');
    }
  }

  // ---------- setup ----------

  function openSetup(topic) {
    selection.topic = topic;
    $('setup-topic-name').textContent = i18n.t('topic.' + topic);
    markSelection();
    updateBestLine();
    show('setup');
  }

  function markSelection() {
    var levels = $('difficulty-row').querySelectorAll('[data-level]');
    for (var i = 0; i < levels.length; i++) {
      var on = levels[i].getAttribute('data-level') === selection.level;
      levels[i].classList.toggle('selected', on);
      levels[i].setAttribute('aria-checked', on ? 'true' : 'false');
    }
    var modes = $('mode-row').querySelectorAll('[data-mode]');
    for (var j = 0; j < modes.length; j++) {
      var active = modes[j].getAttribute('data-mode') === selection.mode;
      modes[j].classList.toggle('selected', active);
      modes[j].setAttribute('aria-checked', active ? 'true' : 'false');
    }
  }

  function updateBestLine() {
    var data = storage.player();
    if (!data) return;
    var best = data.best[game.bestKey(selection.topic, selection.level, selection.mode)] || 0;
    $('setup-best').textContent = best > 0 ? i18n.t('setup.best', { n: best }) : ' ';
  }

  // ---------- permainan ----------

  function startGame() {
    audio.unlock();
    game.start({
      topic: selection.topic,
      level: selection.level,
      mode: selection.mode,
      onTick: onTimerTick,
      onEnd: showResult
    });

    var timed = selection.mode === 'masa';
    $('timer').hidden = !timed;
    $('chip-progress').hidden = timed;
    $('timer-fill').style.strokeDasharray = TIMER_CIRCUMFERENCE;
    $('timer-fill').style.strokeDashoffset = '0';
    $('timer').classList.remove('urgent');
    $('timer-num').textContent = game.CHALLENGE_TIME;

    show('game');
    renderQuestion();
  }

  function renderQuestion() {
    var s = game.state();
    if (!s || !s.current) return;

    $('question-text').textContent = s.current.text;
    $('feedback').innerHTML = '&nbsp;';
    $('feedback').className = 'feedback';

    $('chip-streak').textContent = '🔥 ' + s.streak;
    $('chip-score').textContent = s.score;

    if (s.mode === 'latihan') {
      $('chip-progress').textContent = s.index + ' / ' + s.total;
      $('progress-fill').style.width = (((s.index - 1) / s.total) * 100) + '%';
    } else {
      $('chip-progress').textContent = '';
    }

    var card = $('question-card');
    card.classList.remove('pop-in');
    void card.offsetWidth; // paksa reflow supaya animasi ulang
    card.classList.add('pop-in');

    var grid = $('answer-grid');
    grid.innerHTML = '';
    s.current.choices.forEach(function (choice) {
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'answer-btn';
      btn.textContent = choice;
      btn.setAttribute('data-value', choice);
      btn.addEventListener('click', function () { onAnswer(choice, btn); });
      grid.appendChild(btn);
    });
  }

  function onAnswer(value, btn) {
    var result = game.answer(value);
    if (!result) return; // sudah dijawab — abaikan klik berulang

    var buttons = $('answer-grid').querySelectorAll('.answer-btn');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].disabled = true;
      if (Number(buttons[i].getAttribute('data-value')) === result.answer) {
        buttons[i].classList.add('is-correct');
      }
    }

    var s = game.state();
    $('chip-streak').textContent = '🔥 ' + result.streak;
    $('chip-score').textContent = result.score;

    if (result.correct) {
      btn.classList.add('pop');
      $('feedback').textContent = i18n.t('game.correct');
      $('feedback').className = 'feedback good';
      audio.correct();
      burstConfetti();
    } else {
      btn.classList.add('is-wrong');
      $('feedback').textContent = i18n.t('game.wrong');
      $('feedback').className = 'feedback bad';
      audio.wrong();
    }

    if (s && s.mode === 'latihan') {
      $('progress-fill').style.width = ((s.index / s.total) * 100) + '%';
    }

    var delay = result.correct ? 600 : 1100;
    root.setTimeout(function () {
      var next = game.advance();
      if (next) renderQuestion();
    }, delay);
  }

  function onTimerTick(secondsLeft, fraction) {
    $('timer-num').textContent = secondsLeft;
    $('timer-fill').style.strokeDashoffset = (TIMER_CIRCUMFERENCE * (1 - fraction)) + '';
    var urgent = secondsLeft <= 10;
    $('timer').classList.toggle('urgent', urgent);
    if (secondsLeft <= 5 && secondsLeft > 0) audio.tick();
  }

  // ---------- keputusan ----------

  function showResult(summary) {
    var me = storage.player();
    if (me) {
      $('result-player-avatar').textContent = me.avatar;
      $('result-player-name').textContent = me.name;
    }

    var headline, emoji;
    if (summary.accuracy >= 90) { headline = 'result.great'; emoji = '🏆'; }
    else if (summary.accuracy >= 60) { headline = 'result.good'; emoji = '🎉'; }
    else { headline = 'result.keepGoing'; emoji = '💪'; }

    $('result-emoji').textContent = emoji;
    $('result-headline').textContent = i18n.t(headline);
    $('result-headline').setAttribute('data-i18n', headline);

    $('result-stars').textContent =
      '★★★'.slice(0, summary.stars) + '☆☆☆'.slice(0, 3 - summary.stars);

    $('result-score').textContent = summary.score;
    $('result-correct').textContent = summary.correct;
    $('result-wrong').textContent = summary.wrong;
    $('result-accuracy').textContent = summary.accuracy + '%';
    $('result-streak').textContent = summary.bestStreak;
    $('result-xp').textContent = i18n.t('result.xpEarned', { n: summary.xpEarned });

    $('badge-new').hidden = !(summary.newBest && summary.score > 0);

    var levelUp = $('result-levelup');
    if (summary.levelsGained > 0) {
      levelUp.textContent = i18n.t('result.levelUp', { n: summary.newLevel });
      levelUp.hidden = false;
    } else {
      levelUp.hidden = true;
    }

    var unlock = $('result-unlock');
    if (summary.unlocked.length > 0) {
      unlock.textContent = i18n.t('result.unlocked', {
        topic: summary.unlocked.map(function (tp) { return i18n.t('topic.' + tp); }).join(', ')
      });
      unlock.hidden = false;
    } else {
      unlock.hidden = true;
    }

    show('result');

    if (summary.levelsGained > 0) {
      audio.levelUp();
      burstConfetti(30);
    } else {
      audio.finish();
      if (summary.accuracy >= 90) burstConfetti(24);
    }
  }

  // ---------- konfeti ----------

  function burstConfetti(count) {
    if (reducedMotion) return;
    var layer = $('confetti');
    var total = count || 12;
    var colors = ['#f472b6', '#fbbf24', '#34d399', '#60a5fa', '#a78bfa'];

    for (var i = 0; i < total; i++) {
      var bit = doc.createElement('span');
      bit.className = 'confetti-bit';
      bit.style.left = (10 + Math.random() * 80) + '%';
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = (Math.random() * 0.15) + 's';
      bit.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
      layer.appendChild(bit);

      (function (node) {
        root.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 1400);
      })(bit);
    }
  }

  // ---------- profil pemain ----------

  /**
   * Guna bahasa & bunyi milik pemain aktif. Mesti dipanggil setiap kali pemain
   * ditukar — tanpa ini, tukar pemain tidak menukar bahasa.
   */
  function applyPlayerPrefs() {
    var lang = storage.pref('lang');
    var sound = storage.pref('sound');
    i18n.apply(lang);
    syncLangButtons(lang);
    audio.setEnabled(sound);
  }

  function renderPlayers() {
    var list = storage.players();
    var active = storage.player();
    var activeId = active ? active.id : null;

    $('players-welcome').hidden = list.length > 0;
    $('btn-players-back').hidden = list.length === 0; // tiada tempat untuk berundur

    var grid = $('player-grid');
    grid.innerHTML = '';

    list.forEach(function (p) {
      var card = doc.createElement('div');
      card.className = 'player-card' + (p.id === activeId ? ' active' : '');

      var pick = doc.createElement('button');
      pick.type = 'button';
      pick.className = 'player-pick';

      var av = doc.createElement('span');
      av.className = 'player-card-avatar';
      av.setAttribute('aria-hidden', 'true');
      av.textContent = p.avatar;
      pick.appendChild(av);

      var nm = doc.createElement('span');
      nm.className = 'player-card-name';
      nm.textContent = p.name; // textContent, bukan innerHTML — nama ditaip pengguna
      pick.appendChild(nm);

      var lv = doc.createElement('span');
      lv.className = 'player-card-level';
      lv.textContent = i18n.t('home.level') + ' ' + p.level;
      pick.appendChild(lv);

      pick.addEventListener('click', function () {
        audio.unlock();
        audio.tap();
        selectPlayer(p.id);
      });
      card.appendChild(pick);

      var edit = doc.createElement('button');
      edit.type = 'button';
      edit.className = 'player-edit';
      edit.textContent = '✏';
      edit.setAttribute('aria-label', i18n.t('players.edit'));
      edit.addEventListener('click', function () {
        renderEditor(p.id);
        show('editor');
      });
      card.appendChild(edit);

      grid.appendChild(card);
    });

    var full = storage.isFull();
    $('btn-add-player').hidden = full;
    $('players-full-hint').hidden = !full;
    if (full) {
      $('players-full-hint').textContent = i18n.t('players.full', { n: storage.MAX_PLAYERS });
    }
  }

  function selectPlayer(id) {
    game.abort(); // buang sesi yang mungkin sedang berjalan
    storage.setActive(id);
    applyPlayerPrefs();
    goHome();
  }

  /** @param {string|null} id  null = cipta pemain baharu */
  function renderEditor(id) {
    editingId = id;
    var existing = id ? storage.playerById(id) : null;
    var count = storage.players().length;

    $('editor-title').textContent = i18n.t(existing ? 'players.edit' : 'players.new');
    $('player-name').value = existing ? existing.name : '';
    $('name-error').hidden = true;

    draftAvatar = existing
      ? existing.avatar
      : storage.AVATARS[Math.floor(Math.random() * storage.AVATARS.length)];
    $('editor-preview').textContent = draftAvatar;

    // Padam hanya bermakna semasa mengedit, dan bukan pada pemain terakhir
    $('btn-delete-player').hidden = !existing || count <= 1;
    $('btn-editor-back').hidden = count === 0;

    var grid = $('avatar-grid');
    grid.innerHTML = '';

    storage.AVATARS.forEach(function (emoji) {
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'avatar-btn' + (emoji === draftAvatar ? ' selected' : '');
      btn.textContent = emoji;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', emoji === draftAvatar ? 'true' : 'false');

      btn.addEventListener('click', function () {
        draftAvatar = emoji;
        $('editor-preview').textContent = emoji;
        audio.tap();

        var all = grid.querySelectorAll('.avatar-btn');
        for (var i = 0; i < all.length; i++) {
          var on = all[i].textContent === emoji;
          all[i].classList.toggle('selected', on);
          all[i].setAttribute('aria-checked', on ? 'true' : 'false');
        }
      });

      grid.appendChild(btn);
    });
  }

  function savePlayer() {
    var name = $('player-name').value.trim();
    if (!name) {
      $('name-error').hidden = false;
      $('player-name').focus();
      return;
    }

    if (editingId) {
      storage.updatePlayer(editingId, name, draftAvatar);
    } else if (!storage.addPlayer(name, draftAvatar)) {
      return; // sudah penuh
    }

    editingId = null;
    applyPlayerPrefs();
    goHome();
  }

  function deletePlayer() {
    var target = storage.playerById(editingId);
    if (!target) return;
    if (!root.confirm(i18n.t('players.deleteConfirm', { name: target.name }))) return;

    storage.removePlayer(target.id);
    editingId = null;

    if (!storage.players().length) {
      renderEditor(null);
      show('editor');
      return;
    }

    applyPlayerPrefs();
    renderPlayers();
    show('players');
  }

  function renderLeaderboard() {
    var rows = storage.leaderboard();
    var active = storage.player();
    var activeId = active ? active.id : null;
    var medals = ['🥇', '🥈', '🥉'];

    $('leaderboard-empty').hidden = rows.length > 0;

    var wrap = $('leaderboard-list');
    wrap.innerHTML = '';

    rows.forEach(function (p, i) {
      var row = doc.createElement('div');
      row.className = 'leaderboard-row' + (p.id === activeId ? ' me' : '');

      var rank = doc.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = i < 3 ? medals[i] : String(i + 1);
      row.appendChild(rank);

      var av = doc.createElement('span');
      av.className = 'lb-avatar';
      av.setAttribute('aria-hidden', 'true');
      av.textContent = p.avatar;
      row.appendChild(av);

      var info = doc.createElement('div');
      info.className = 'lb-info';

      var nm = doc.createElement('span');
      nm.className = 'lb-name';
      nm.textContent = p.name;
      if (p.id === activeId) {
        var tag = doc.createElement('span');
        tag.className = 'lb-you';
        tag.textContent = i18n.t('players.you');
        nm.appendChild(tag);
      }
      info.appendChild(nm);

      var sub = doc.createElement('span');
      sub.className = 'lb-sub';
      sub.textContent = i18n.t('home.level') + ' ' + p.level +
        ' \u00B7 ' + p.totalStars + '\u2605' +
        ' \u00B7 ' + i18n.t('players.rounds', { n: p.played });
      info.appendChild(sub);

      row.appendChild(info);

      var score = doc.createElement('span');
      score.className = 'lb-score';
      score.textContent = p.topScore;
      row.appendChild(score);

      wrap.appendChild(row);
    });
  }

  // ---------- tetapan ----------

  function renderSettings() {
    var data = storage.player();
    if (data) {
      $('settings-player-avatar').textContent = data.avatar;
      $('settings-player-name').textContent = data.name;
      $('stat-played').textContent = data.stats.played;
      $('stat-correct').textContent = data.stats.correct;
      $('stat-streak').textContent = data.stats.bestStreak;
    }

    var sound = storage.pref('sound');
    var sw = $('btn-sound');
    sw.classList.toggle('on', sound);
    sw.setAttribute('aria-checked', sound ? 'true' : 'false');

    $('btn-install').hidden = !deferredInstall;

    var isIos = /iphone|ipad|ipod/i.test(root.navigator.userAgent);
    var standalone = root.matchMedia
      ? root.matchMedia('(display-mode: standalone)').matches
      : false;
    $('ios-hint').hidden = !(isIos && !root.navigator.standalone && !standalone);
    $('offline-hint').hidden = !root.navigator.serviceWorker ||
      !root.navigator.serviceWorker.controller;
  }

  function setLang(lang) {
    storage.setPref({ lang: lang });
    i18n.apply(lang);
    syncLangButtons(lang);
    renderHome();
    if (currentScreen === 'setup') {
      $('setup-topic-name').textContent = i18n.t('topic.' + selection.topic);
      updateBestLine();
    }
  }

  function syncLangButtons(lang) {
    var btns = doc.querySelectorAll('.lang-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-lang') === lang);
    }
  }

  // ---------- PWA ----------

  function registerServiceWorker() {
    if (!('serviceWorker' in root.navigator)) return;
    if (root.location.protocol.indexOf('http') !== 0) return; // file:// tidak disokong

    root.navigator.serviceWorker.register('sw.js').catch(function () {
      /* offline tidak tersedia — game masih boleh dimain */
    });

    var refreshing = false;
    root.navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshing) return;
      refreshing = true;
      root.location.reload();
    });

    root.navigator.serviceWorker.ready.then(function (reg) {
      reg.addEventListener('updatefound', function () {
        var incoming = reg.installing;
        if (!incoming) return;
        incoming.addEventListener('statechange', function () {
          if (incoming.state === 'installed' && root.navigator.serviceWorker.controller) {
            showToast();
          }
        });
      });
    }).catch(function () { /* abaikan */ });
  }

  function showToast() {
    var toast = $('toast');
    toast.hidden = false;
    $('toast-action').onclick = function () {
      toast.hidden = true;
      root.location.reload();
    };
  }

  // ---------- pemasangan awal ----------

  function bind() {
    el.langButtons = doc.querySelectorAll('.lang-btn');
    for (var i = 0; i < el.langButtons.length; i++) {
      el.langButtons[i].addEventListener('click', function (ev) {
        audio.unlock();
        setLang(ev.currentTarget.getAttribute('data-lang'));
      });
    }

    $('btn-settings').addEventListener('click', function () {
      renderSettings();
      show('settings');
    });
    $('btn-settings-back').addEventListener('click', function () { goHome(); });
    $('btn-setup-back').addEventListener('click', function () { show('home'); });

    var levelBtns = $('difficulty-row').querySelectorAll('[data-level]');
    for (var j = 0; j < levelBtns.length; j++) {
      levelBtns[j].addEventListener('click', function (ev) {
        selection.level = ev.currentTarget.getAttribute('data-level');
        audio.tap();
        markSelection();
        updateBestLine();
      });
    }

    var modeBtns = $('mode-row').querySelectorAll('[data-mode]');
    for (var k = 0; k < modeBtns.length; k++) {
      modeBtns[k].addEventListener('click', function (ev) {
        selection.mode = ev.currentTarget.getAttribute('data-mode');
        audio.tap();
        markSelection();
        updateBestLine();
      });
    }

    $('btn-start').addEventListener('click', startGame);

    // --- profil pemain ---
    $('player-chip').addEventListener('click', function () {
      renderPlayers();
      show('players');
    });
    $('settings-player-chip').addEventListener('click', function () {
      renderPlayers();
      show('players');
    });
    $('btn-players-back').addEventListener('click', function () { goHome(); });
    $('btn-add-player').addEventListener('click', function () {
      renderEditor(null);
      show('editor');
    });
    $('btn-editor-back').addEventListener('click', function () {
      renderPlayers();
      show('players');
    });
    $('btn-save-player').addEventListener('click', savePlayer);
    $('btn-delete-player').addEventListener('click', deletePlayer);

    $('player-name').addEventListener('input', function () {
      $('name-error').hidden = true;
    });
    $('player-name').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') savePlayer();
    });

    $('btn-leaderboard').addEventListener('click', function () {
      renderLeaderboard();
      show('leaderboard');
    });
    $('btn-leaderboard-back').addEventListener('click', function () { goHome(); });

    $('btn-quit').addEventListener('click', function () {
      game.pauseTimer();
      if (root.confirm(i18n.t('game.quitConfirm'))) {
        game.abort();
        goHome();
      } else {
        game.resumeTimer();
      }
    });

    $('btn-again').addEventListener('click', startGame);
    $('btn-menu').addEventListener('click', function () { goHome(); });

    $('btn-sound').addEventListener('click', function () {
      var on = !storage.pref('sound');
      storage.setPref({ sound: on });
      audio.setEnabled(on);
      if (on) { audio.unlock(); audio.tap(); }
      renderSettings();
    });

    $('btn-reset').addEventListener('click', function () {
      var target = storage.player();
      if (!target) return;
      if (!root.confirm(i18n.t('settings.resetConfirm', { name: target.name }))) return;
      storage.resetPlayer(target.id);
      applyPlayerPrefs();
      renderHome();
      renderSettings();
    });

    $('btn-install').addEventListener('click', function () {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      deferredInstall.userChoice.then(function () {
        deferredInstall = null;
        renderSettings();
      });
    });

    root.addEventListener('beforeinstallprompt', function (ev) {
      ev.preventDefault();
      deferredInstall = ev;
      if (currentScreen === 'settings') renderSettings();
    });

    root.addEventListener('appinstalled', function () {
      deferredInstall = null;
      if (currentScreen === 'settings') renderSettings();
    });

    // Jeda timer bila pengguna tukar tab supaya tidak 'hilang' masa.
    doc.addEventListener('visibilitychange', function () {
      if (currentScreen !== 'game') return;
      if (doc.hidden) game.pauseTimer();
      else game.resumeTimer();
    });

    // Kekunci 1-4 untuk memilih jawapan (mesra papan kekunci desktop).
    doc.addEventListener('keydown', function (ev) {
      if (currentScreen !== 'game') return;
      var idx = ['1', '2', '3', '4'].indexOf(ev.key);
      if (idx === -1) return;
      var btns = $('answer-grid').querySelectorAll('.answer-btn');
      if (btns[idx] && !btns[idx].disabled) btns[idx].click();
    });

    // Buka kunci AudioContext pada interaksi pertama (dasar autoplay pelayar).
    doc.addEventListener('pointerdown', function once() {
      audio.unlock();
      doc.removeEventListener('pointerdown', once);
    });
  }

  function init() {
    storage.load();
    bind();
    applyPlayerPrefs();
    markSelection();

    if (!storage.players().length) {
      renderEditor(null);   // onboarding — cipta pemain pertama
      show('editor');
    } else {
      goHome();             // ingat pemain terakhir
    }

    registerServiceWorker();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
