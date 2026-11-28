/* storage.js — simpan tetapan peranti + profil setiap pemain dalam localStorage */
(function (root) {
  'use strict';

  var KEY = 'mathgo.v2';
  var LEGACY_KEY = 'mathgo.v1';
  var MAX_PLAYERS = 8;

  // Nilai di root hanyalah default sebelum sebarang profil dicipta (skrin
  // onboarding). Sebaik ada pemain aktif, tetapannya yang digunakan — root
  // sekadar mencerminkan pilihan terakhir supaya skrin pilih-pemain betul.
  var DEFAULTS = {
    v: 2,
    lang: 'ms',
    sound: true,
    activeId: null,
    players: []
  };

  // Progres + tetapan milik setiap pemain
  var PLAYER_DEFAULTS = {
    id: '',
    name: '',
    avatar: '🦊',
    lang: 'ms',
    sound: true,
    level: 1,
    xp: 0,
    unlocked: ['tambah', 'tolak'],
    stars: {},
    best: {},
    stats: { played: 0, correct: 0, wrong: 0, bestStreak: 0 }
  };

  var AVATARS = [
    '🦊', '🐼', '🐯', '🦁', '🐨', '🐵', '🐸', '🐧',
    '🦄', '🐢', '🐝', '🦋', '🐙', '🦖', '🐳', '⭐'
  ];

  // Jika localStorage disekat (incognito, kuki dimatikan), game tetap boleh
  // dimain — data hidup dalam memori sahaja untuk sesi semasa.
  var memoryOnly = false;
  var cache = null;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function available() {
    try {
      var probe = '__mathgo_probe__';
      root.localStorage.setItem(probe, '1');
      root.localStorage.removeItem(probe);
      return true;
    } catch (err) {
      return false;
    }
  }

  function readKey(key) {
    try {
      return root.localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function parse(raw) {
    if (!raw) return null;
    try {
      var out = JSON.parse(raw);
      return (out && typeof out === 'object') ? out : null;
    } catch (err) {
      return null; // data rosak — abaikan, guna default
    }
  }

  function makeId() {
    return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /** Pastikan satu objek pemain lengkap walaupun data lama tiada medan baharu. */
  function normalizePlayer(raw) {
    var p = clone(PLAYER_DEFAULTS);
    if (!raw || typeof raw !== 'object') return p;

    if (typeof raw.id === 'string' && raw.id) p.id = raw.id;
    if (typeof raw.name === 'string') p.name = raw.name;
    if (typeof raw.avatar === 'string' && raw.avatar) p.avatar = raw.avatar;
    if (typeof raw.lang === 'string' && raw.lang) p.lang = raw.lang;
    if (typeof raw.sound === 'boolean') p.sound = raw.sound;
    if (typeof raw.level === 'number' && raw.level >= 1) p.level = Math.floor(raw.level);
    if (typeof raw.xp === 'number' && raw.xp >= 0) p.xp = raw.xp;
    if (Array.isArray(raw.unlocked) && raw.unlocked.length) p.unlocked = raw.unlocked.slice();
    if (raw.stars && typeof raw.stars === 'object') p.stars = raw.stars;
    if (raw.best && typeof raw.best === 'object') p.best = raw.best;

    if (raw.stats && typeof raw.stats === 'object') {
      Object.keys(PLAYER_DEFAULTS.stats).forEach(function (k) {
        if (typeof raw.stats[k] === 'number') p.stats[k] = raw.stats[k];
      });
    }

    if (!p.id) p.id = makeId();
    return p;
  }

  /** Data v1 (satu pemain sahaja) menjadi profil pertama dalam skema v2. */
  function migrateLegacy(data) {
    var old = parse(readKey(LEGACY_KEY));
    if (!old) return data;

    // normalizePlayer() menyalin sekali lang/sound lama kerana dalam skema v1
    // kedua-duanya berada di aras yang sama dengan progres.
    var player = normalizePlayer(old);
    player.name = 'Pemain 1';
    data.players.push(player);
    data.activeId = player.id;
    if (typeof old.lang === 'string') data.lang = old.lang;
    if (typeof old.sound === 'boolean') data.sound = old.sound;

    try {
      root.localStorage.removeItem(LEGACY_KEY);
    } catch (err) {
      /* abaikan */
    }
    return data;
  }

  function load() {
    if (cache) return cache;

    if (!available()) {
      memoryOnly = true;
      cache = clone(DEFAULTS);
      return cache;
    }

    var parsed = parse(readKey(KEY));
    cache = clone(DEFAULTS);

    if (parsed) {
      if (typeof parsed.lang === 'string') cache.lang = parsed.lang;
      if (typeof parsed.sound === 'boolean') cache.sound = parsed.sound;
      if (Array.isArray(parsed.players)) {
        cache.players = parsed.players.map(normalizePlayer).slice(0, MAX_PLAYERS);
      }
      if (typeof parsed.activeId === 'string') cache.activeId = parsed.activeId;
    } else {
      migrateLegacy(cache);
    }

    // activeId mesti menunjuk kepada pemain yang wujud
    if (!findIndex(cache.activeId) && cache.players.length) {
      cache.activeId = cache.players[0].id;
    }
    if (!cache.players.length) cache.activeId = null;

    return cache;
  }

  function findIndex(id) {
    var data = cache || clone(DEFAULTS);
    for (var i = 0; i < data.players.length; i++) {
      if (data.players[i].id === id) return i + 1; // 1-based supaya 0 = tiada
    }
    return 0;
  }

  function save() {
    if (!cache || memoryOnly) return false;
    try {
      root.localStorage.setItem(KEY, JSON.stringify(cache));
      return true;
    } catch (err) {
      // Kuota penuh atau storan disekat separuh jalan — teruskan dalam memori.
      memoryOnly = true;
      return false;
    }
  }

  /** Kemas kini tetapan peranti (lang / sound) lalu simpan. */
  function set(patch) {
    var data = load();
    Object.keys(patch).forEach(function (k) {
      data[k] = patch[k];
    });
    save();
    return data;
  }

  function get(key) {
    return load()[key];
  }

  // ---------- tetapan (milik pemain aktif) ----------

  /**
   * Baca tetapan `lang` / `sound`. Ambil daripada pemain aktif; jika belum ada
   * profil (skrin onboarding), jatuh balik ke nilai default peranti.
   */
  function pref(key) {
    var active = player();
    if (active && active[key] !== undefined) return active[key];
    return load()[key];
  }

  /**
   * Tulis tetapan kepada pemain aktif, dan cermin ke root supaya skrin sebelum
   * pemain dipilih (onboarding / pilih pemain) memakai pilihan terakhir.
   */
  function setPref(patch) {
    var data = load();
    var active = player();
    Object.keys(patch).forEach(function (k) {
      if (active) active[k] = patch[k];
      data[k] = patch[k];
    });
    save();
    return active || data;
  }

  // ---------- pemain ----------

  function players() {
    return load().players;
  }

  /** Pemain aktif, atau null jika belum ada profil dicipta. */
  function player() {
    var data = load();
    var idx = findIndex(data.activeId);
    return idx ? data.players[idx - 1] : null;
  }

  function playerById(id) {
    var idx = findIndex(id);
    return idx ? load().players[idx - 1] : null;
  }

  function isFull() {
    return players().length >= MAX_PLAYERS;
  }

  /**
   * Senarai pemain untuk papan pendahulu — disusun tahap menurun, kemudian XP
   * menurun. Setiap entri ialah salinan cetek supaya pemanggil tidak boleh
   * tersilap mengubah data sebenar.
   */
  function leaderboard() {
    return players().map(function (p) {
      var totalStars = 0;
      Object.keys(p.stars).forEach(function (topic) {
        totalStars += p.stars[topic] || 0;
      });

      var topScore = 0;
      Object.keys(p.best).forEach(function (key) {
        if (p.best[key] > topScore) topScore = p.best[key];
      });

      return {
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        level: p.level,
        xp: p.xp,
        totalStars: totalStars,
        topScore: topScore,
        played: p.stats.played
      };
    }).sort(function (a, b) {
      if (b.level !== a.level) return b.level - a.level;
      if (b.xp !== a.xp) return b.xp - a.xp;
      return b.topScore - a.topScore;
    });
  }

  function addPlayer(name, avatar) {
    var data = load();
    if (data.players.length >= MAX_PLAYERS) return null;

    var fresh = clone(PLAYER_DEFAULTS);
    fresh.id = makeId();
    fresh.name = String(name).trim().slice(0, 12);
    fresh.avatar = avatar || AVATARS[0];

    data.players.push(fresh);
    data.activeId = fresh.id;
    save();
    return fresh;
  }

  function updatePlayer(id, name, avatar) {
    var target = playerById(id);
    if (!target) return null;
    target.name = String(name).trim().slice(0, 12);
    target.avatar = avatar || target.avatar;
    save();
    return target;
  }

  function removePlayer(id) {
    var data = load();
    var idx = findIndex(id);
    if (!idx) return false;

    data.players.splice(idx - 1, 1);
    if (data.activeId === id) {
      data.activeId = data.players.length ? data.players[0].id : null;
    }
    save();
    return true;
  }

  function setActive(id) {
    var data = load();
    if (!findIndex(id)) return false;
    data.activeId = id;
    save();
    return true;
  }

  /** Kosongkan progres seorang pemain tetapi kekalkan nama & avatarnya. */
  function resetPlayer(id) {
    var target = playerById(id);
    if (!target) return null;

    var blank = clone(PLAYER_DEFAULTS);
    blank.id = target.id;
    blank.name = target.name;
    blank.avatar = target.avatar;

    var data = load();
    data.players[findIndex(id) - 1] = blank;
    save();
    return blank;
  }

  /** Padam semua pemain dan tetapan peranti. */
  function resetAll() {
    cache = clone(DEFAULTS);
    if (!memoryOnly) {
      try {
        root.localStorage.removeItem(KEY);
        root.localStorage.removeItem(LEGACY_KEY);
      } catch (err) {
        /* abaikan */
      }
    }
    return cache;
  }

  function isPersistent() {
    load();
    return !memoryOnly;
  }

  root.MathGo = root.MathGo || {};
  root.MathGo.storage = {
    load: load,
    save: save,
    set: set,
    get: get,
    pref: pref,
    setPref: setPref,
    leaderboard: leaderboard,
    players: players,
    player: player,
    playerById: playerById,
    addPlayer: addPlayer,
    updatePlayer: updatePlayer,
    removePlayer: removePlayer,
    setActive: setActive,
    resetPlayer: resetPlayer,
    resetAll: resetAll,
    isFull: isFull,
    isPersistent: isPersistent,
    AVATARS: AVATARS,
    MAX_PLAYERS: MAX_PLAYERS,
    DEFAULTS: DEFAULTS,
    PLAYER_DEFAULTS: PLAYER_DEFAULTS
  };
})(window);
