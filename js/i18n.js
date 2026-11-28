/* i18n.js — kamus dwibahasa (BM / English) */
(function (root) {
  'use strict';

  var DICT = {
    ms: {
      'app.title': 'MathGo',
      'app.tagline': 'Jom latih matematik!',

      'home.level': 'Tahap',
      'home.xp': 'XP',
      'home.pickTopic': 'Pilih topik',
      'home.settings': 'Tetapan',
      'home.locked': 'Buka pada Tahap {n}',

      'players.title': 'Siapa yang main?',
      'players.add': 'Tambah Pemain',
      'players.switch': 'Tukar pemain',
      'players.new': 'Pemain Baharu',
      'players.edit': 'Edit Pemain',
      'players.name': 'Nama',
      'players.namePlaceholder': 'Tulis nama…',
      'players.avatar': 'Pilih avatar',
      'players.save': 'Simpan',
      'players.delete': 'Padam Pemain',
      'players.deleteConfirm': 'Padam {name} dan semua progresnya? Tindakan ini tidak boleh dibatalkan.',
      'players.nameRequired': 'Sila tulis nama dahulu',
      'players.full': 'Sudah cukup {n} pemain',
      'players.welcome': 'Selamat datang! Cipta pemain pertama untuk mula.',
      'players.leaderboard': 'Papan Pendahulu',
      'players.rounds': '{n} sesi',
      'players.noPlayers': 'Belum ada pemain lagi.',
      'players.you': 'Anda',

      'topic.tambah': 'Tambah',
      'topic.tolak': 'Tolak',
      'topic.darab': 'Darab',
      'topic.bahagi': 'Bahagi',
      'topic.campur': 'Campur',

      'setup.title': 'Sedia?',
      'setup.difficulty': 'Tahap kesukaran',
      'setup.mode': 'Mod permainan',
      'setup.start': 'Mula Main',
      'setup.back': 'Kembali',
      'setup.best': 'Terbaik: {n}',

      'diff.mudah': 'Mudah',
      'diff.sederhana': 'Sederhana',
      'diff.sukar': 'Sukar',
      'diff.mudah.hint': 'Nombor kecil',
      'diff.sederhana.hint': 'Nombor sederhana',
      'diff.sukar.hint': 'Nombor besar',

      'mode.latihan': 'Latihan',
      'mode.masa': 'Cabaran Masa',
      'mode.latihan.hint': '10 soalan, santai',
      'mode.masa.hint': '60 saat, cepat!',

      'game.quit': 'Berhenti',
      'game.question': 'Soalan',
      'game.streak': 'Streak',
      'game.score': 'Skor',
      'game.correct': 'Betul!',
      'game.wrong': 'Cuba lagi!',
      'game.quitConfirm': 'Berhenti main? Progres sesi ini tidak disimpan.',

      'result.title': 'Tamat!',
      'result.great': 'Hebat!',
      'result.good': 'Bagus!',
      'result.keepGoing': 'Teruskan usaha!',
      'result.score': 'Skor',
      'result.correct': 'Betul',
      'result.wrong': 'Salah',
      'result.accuracy': 'Ketepatan',
      'result.bestStreak': 'Streak terbaik',
      'result.xpEarned': '+{n} XP',
      'result.newBest': 'Rekod baharu!',
      'result.levelUp': 'Naik ke Tahap {n}!',
      'result.unlocked': 'Topik baharu dibuka: {topic}',
      'result.again': 'Main Lagi',
      'result.menu': 'Menu',

      'settings.title': 'Tetapan',
      'settings.language': 'Bahasa',
      'settings.sound': 'Bunyi',
      'settings.on': 'Hidup',
      'settings.off': 'Mati',
      'settings.install': 'Pasang App',
      'settings.installed': 'App sudah dipasang',
      'settings.iosHint': 'iPhone/iPad: tekan Kongsi ↑ → "Add to Home Screen"',
      'settings.player': 'Pemain',
      'settings.reset': 'Set Semula Progres',
      'settings.resetConfirm': 'Padam semua progres dan skor {name}? Nama dan avatar akan dikekalkan.',
      'settings.stats': 'Statistik',
      'settings.played': 'Sesi dimain',
      'settings.totalCorrect': 'Jumlah betul',
      'settings.close': 'Tutup',
      'settings.offlineReady': 'Sedia digunakan offline',

      'toast.update': 'Versi baharu tersedia',
      'toast.reload': 'Muat semula'
    },

    en: {
      'app.title': 'MathGo',
      'app.tagline': "Let's practise maths!",

      'home.level': 'Level',
      'home.xp': 'XP',
      'home.pickTopic': 'Pick a topic',
      'home.settings': 'Settings',
      'home.locked': 'Unlocks at Level {n}',

      'players.title': "Who's playing?",
      'players.add': 'Add Player',
      'players.switch': 'Switch player',
      'players.new': 'New Player',
      'players.edit': 'Edit Player',
      'players.name': 'Name',
      'players.namePlaceholder': 'Type a name…',
      'players.avatar': 'Pick an avatar',
      'players.save': 'Save',
      'players.delete': 'Delete Player',
      'players.deleteConfirm': 'Delete {name} and all their progress? This cannot be undone.',
      'players.nameRequired': 'Please enter a name first',
      'players.full': 'That is already {n} players',
      'players.welcome': 'Welcome! Create your first player to begin.',
      'players.leaderboard': 'Leaderboard',
      'players.rounds': '{n} rounds',
      'players.noPlayers': 'No players yet.',
      'players.you': 'You',

      'topic.tambah': 'Addition',
      'topic.tolak': 'Subtraction',
      'topic.darab': 'Multiplication',
      'topic.bahagi': 'Division',
      'topic.campur': 'Mixed',

      'setup.title': 'Ready?',
      'setup.difficulty': 'Difficulty',
      'setup.mode': 'Game mode',
      'setup.start': 'Start',
      'setup.back': 'Back',
      'setup.best': 'Best: {n}',

      'diff.mudah': 'Easy',
      'diff.sederhana': 'Medium',
      'diff.sukar': 'Hard',
      'diff.mudah.hint': 'Small numbers',
      'diff.sederhana.hint': 'Medium numbers',
      'diff.sukar.hint': 'Big numbers',

      'mode.latihan': 'Practice',
      'mode.masa': 'Time Challenge',
      'mode.latihan.hint': '10 questions, relaxed',
      'mode.masa.hint': '60 seconds, be quick!',

      'game.quit': 'Quit',
      'game.question': 'Question',
      'game.streak': 'Streak',
      'game.score': 'Score',
      'game.correct': 'Correct!',
      'game.wrong': 'Try again!',
      'game.quitConfirm': 'Quit the game? This round will not be saved.',

      'result.title': 'Finished!',
      'result.great': 'Amazing!',
      'result.good': 'Well done!',
      'result.keepGoing': 'Keep practising!',
      'result.score': 'Score',
      'result.correct': 'Correct',
      'result.wrong': 'Wrong',
      'result.accuracy': 'Accuracy',
      'result.bestStreak': 'Best streak',
      'result.xpEarned': '+{n} XP',
      'result.newBest': 'New record!',
      'result.levelUp': 'Level up to {n}!',
      'result.unlocked': 'New topic unlocked: {topic}',
      'result.again': 'Play Again',
      'result.menu': 'Menu',

      'settings.title': 'Settings',
      'settings.language': 'Language',
      'settings.sound': 'Sound',
      'settings.on': 'On',
      'settings.off': 'Off',
      'settings.install': 'Install App',
      'settings.installed': 'App is installed',
      'settings.iosHint': 'iPhone/iPad: tap Share ↑ → "Add to Home Screen"',
      'settings.player': 'Player',
      'settings.reset': 'Reset Progress',
      'settings.resetConfirm': "Erase all of {name}'s progress and scores? Their name and avatar are kept.",
      'settings.stats': 'Statistics',
      'settings.played': 'Rounds played',
      'settings.totalCorrect': 'Total correct',
      'settings.close': 'Close',
      'settings.offlineReady': 'Ready to use offline',

      'toast.update': 'A new version is available',
      'toast.reload': 'Reload'
    }
  };

  var current = 'ms';

  /** Terjemah satu kunci. `vars` menggantikan token {nama}. */
  function t(key, vars) {
    var table = DICT[current] || DICT.ms;
    var str = table[key];
    if (str === undefined) str = (DICT.ms[key] !== undefined ? DICT.ms[key] : key);
    if (vars) {
      str = str.replace(/\{(\w+)\}/g, function (match, name) {
        return Object.prototype.hasOwnProperty.call(vars, name) ? vars[name] : match;
      });
    }
    return str;
  }

  /** Tukar bahasa aktif dan cat semula semua teks dalam DOM. */
  function apply(lang) {
    if (DICT[lang]) current = lang;
    document.documentElement.lang = current === 'ms' ? 'ms' : 'en';

    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute('data-i18n'));
    }
    var labels = document.querySelectorAll('[data-i18n-aria]');
    for (var j = 0; j < labels.length; j++) {
      labels[j].setAttribute('aria-label', t(labels[j].getAttribute('data-i18n-aria')));
    }
    var fields = document.querySelectorAll('[data-i18n-placeholder]');
    for (var k = 0; k < fields.length; k++) {
      fields[k].setAttribute('placeholder', t(fields[k].getAttribute('data-i18n-placeholder')));
    }
  }

  function lang() {
    return current;
  }

  root.MathGo = root.MathGo || {};
  root.MathGo.i18n = { t: t, apply: apply, lang: lang };
})(window);
