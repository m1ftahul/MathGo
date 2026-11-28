/* game.js — enjin permainan: state sesi, skor, timer, XP & progres */
(function (root) {
  'use strict';

  var storage = root.MathGo.storage;
  var questions = root.MathGo.questions;

  var PRACTICE_COUNT = 10;   // bilangan soalan mod Latihan
  var CHALLENGE_TIME = 60;   // saat bagi mod Cabaran Masa

  var MULTIPLIER = { mudah: 1, sederhana: 1.5, sukar: 2 };

  // Tahap minimum untuk membuka setiap topik
  var UNLOCK_AT = { tambah: 1, tolak: 1, darab: 3, bahagi: 5, campur: 7 };

  var session = null;

  // ---------- progres (XP / tahap / bintang) ----------

  /** XP diperlukan untuk naik dari `level` ke `level + 1`. */
  function xpForLevel(level) {
    return 50 * level;
  }

  function unlockLevel(topic) {
    return UNLOCK_AT[topic] || 1;
  }

  function isUnlocked(topic) {
    var data = storage.player();
    if (!data) return unlockLevel(topic) === 1;
    if (data.unlocked.indexOf(topic) !== -1) return true;
    return data.level >= unlockLevel(topic);
  }

  /** Selaraskan senarai `unlocked` dengan tahap semasa. Pulangkan topik baharu. */
  function syncUnlocks() {
    var data = storage.player();
    if (!data) return [];
    var fresh = [];
    Object.keys(UNLOCK_AT).forEach(function (topic) {
      if (data.level >= UNLOCK_AT[topic] && data.unlocked.indexOf(topic) === -1) {
        data.unlocked.push(topic);
        fresh.push(topic);
      }
    });
    if (fresh.length) storage.save();
    return fresh;
  }

  function starsFor(accuracy) {
    if (accuracy >= 100) return 3;
    if (accuracy >= 80) return 2;
    if (accuracy >= 60) return 1;
    return 0;
  }

  function bestKey(topic, level, mode) {
    return topic + '|' + level + '|' + mode;
  }

  // ---------- timer ----------
  // requestAnimationFrame + performance.now() supaya tiada drift, dan
  // dijeda automatik bila tab tidak kelihatan.

  var raf = null;
  var lastTickSecond = -1;

  function now() {
    return (root.performance && root.performance.now)
      ? root.performance.now()
      : Date.now();
  }

  function stopTimer() {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
  }

  function startTimer() {
    stopTimer();
    if (!session || session.mode !== 'masa') return;

    session.deadline = now() + session.timeLeft * 1000;
    lastTickSecond = -1;

    function loop() {
      if (!session || session.finished) return;

      var remaining = Math.max(0, (session.deadline - now()) / 1000);
      session.timeLeft = remaining;

      var whole = Math.ceil(remaining);
      if (whole !== lastTickSecond) {
        lastTickSecond = whole;
        if (session.onTick) session.onTick(whole, remaining / CHALLENGE_TIME);
      }

      if (remaining <= 0) {
        raf = null;
        finish('timeup');
        return;
      }
      raf = requestAnimationFrame(loop);
    }

    raf = requestAnimationFrame(loop);
  }

  function pauseTimer() {
    if (!session || session.mode !== 'masa' || session.finished) return;
    stopTimer();
    session.timeLeft = Math.max(0, (session.deadline - now()) / 1000);
  }

  function resumeTimer() {
    if (!session || session.mode !== 'masa' || session.finished) return;
    if (session.timeLeft <= 0) return;
    startTimer();
  }

  // ---------- kitaran sesi ----------

  /**
   * Mula sesi baharu.
   * @param {object} opts { topic, level, mode, onTick, onEnd }
   */
  function start(opts) {
    stopTimer();
    questions.resetHistory();

    session = {
      topic: opts.topic,
      level: opts.level,
      mode: opts.mode,
      onTick: opts.onTick || null,
      onEnd: opts.onEnd || null,
      index: 0,
      total: opts.mode === 'latihan' ? PRACTICE_COUNT : 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      bestStreak: 0,
      score: 0,
      xpEarned: 0,
      timeLeft: CHALLENGE_TIME,
      deadline: 0,
      locked: false,
      finished: false,
      current: null
    };

    nextQuestion();
    if (session.mode === 'masa') startTimer();
    return session;
  }

  function nextQuestion() {
    if (!session || session.finished) return null;
    session.index += 1;
    session.current = questions.generate(session.topic, session.level);
    session.locked = false;
    return session.current;
  }

  /**
   * Hantar jawapan pengguna.
   * Pulangkan null jika soalan sudah dijawab (elak spam-klik dikira dua kali).
   */
  function answer(value) {
    if (!session || session.finished || session.locked || !session.current) return null;
    session.locked = true;

    var correct = value === session.current.answer;
    var mult = MULTIPLIER[session.level] || 1;
    var gainedScore = 0;
    var gainedXp = 0;

    if (correct) {
      session.correct += 1;
      session.streak += 1;
      if (session.streak > session.bestStreak) session.bestStreak = session.streak;

      var streakBonus = Math.min(session.streak, 5) * 2;
      gainedScore = Math.round((10 + streakBonus) * mult);
      gainedXp = Math.round(5 * mult);

      session.score += gainedScore;
      session.xpEarned += gainedXp;
    } else {
      session.wrong += 1;
      session.streak = 0; // tiada tolak mata — elak demotivasi
    }

    var isLast = session.mode === 'latihan' && session.index >= session.total;

    return {
      correct: correct,
      answer: session.current.answer,
      gainedScore: gainedScore,
      gainedXp: gainedXp,
      streak: session.streak,
      score: session.score,
      isLast: isLast
    };
  }

  /** Teruskan ke soalan berikut, atau tamatkan jika sesi Latihan sudah habis. */
  function advance() {
    if (!session || session.finished) return null;
    if (session.mode === 'latihan' && session.index >= session.total) {
      finish('complete');
      return null;
    }
    return nextQuestion();
  }

  function finish(reason) {
    if (!session || session.finished) return null;
    session.finished = true;
    stopTimer();

    var answered = session.correct + session.wrong;
    var accuracy = answered > 0 ? Math.round((session.correct / answered) * 100) : 0;

    var data = storage.player();
    if (!data) return null; // tiada profil aktif — tiada tempat untuk simpan
    var startLevel = data.level;

    // Skor terbaik
    var key = bestKey(session.topic, session.level, session.mode);
    var previousBest = data.best[key] || 0;
    var newBest = session.score > previousBest;
    if (newBest) data.best[key] = session.score;

    // Bintang (perlu sekurang-kurangnya 5 soalan supaya tidak boleh 'curi' 3★)
    var earnedStars = answered >= 5 ? starsFor(accuracy) : 0;
    if (earnedStars > (data.stars[session.topic] || 0)) {
      data.stars[session.topic] = earnedStars;
    }

    // XP & kenaikan tahap
    data.xp += session.xpEarned;
    var levelsGained = 0;
    while (data.xp >= xpForLevel(data.level)) {
      data.xp -= xpForLevel(data.level);
      data.level += 1;
      levelsGained += 1;
    }

    // Statistik
    data.stats.played += 1;
    data.stats.correct += session.correct;
    data.stats.wrong += session.wrong;
    if (session.bestStreak > data.stats.bestStreak) {
      data.stats.bestStreak = session.bestStreak;
    }

    storage.save();
    var unlockedNow = syncUnlocks();

    var summary = {
      reason: reason,
      topic: session.topic,
      level: session.level,
      mode: session.mode,
      score: session.score,
      correct: session.correct,
      wrong: session.wrong,
      answered: answered,
      accuracy: accuracy,
      bestStreak: session.bestStreak,
      xpEarned: session.xpEarned,
      stars: earnedStars,
      newBest: newBest,
      previousBest: previousBest,
      levelsGained: levelsGained,
      newLevel: data.level,
      startLevel: startLevel,
      unlocked: unlockedNow
    };

    if (session.onEnd) session.onEnd(summary);
    return summary;
  }

  /** Batalkan sesi tanpa menyimpan apa-apa. */
  function abort() {
    stopTimer();
    if (session) session.finished = true;
    session = null;
  }

  function state() {
    return session;
  }

  root.MathGo = root.MathGo || {};
  root.MathGo.game = {
    start: start,
    answer: answer,
    advance: advance,
    finish: finish,
    abort: abort,
    state: state,
    pauseTimer: pauseTimer,
    resumeTimer: resumeTimer,
    xpForLevel: xpForLevel,
    isUnlocked: isUnlocked,
    unlockLevel: unlockLevel,
    syncUnlocks: syncUnlocks,
    bestKey: bestKey,
    PRACTICE_COUNT: PRACTICE_COUNT,
    CHALLENGE_TIME: CHALLENGE_TIME,
    UNLOCK_AT: UNLOCK_AT
  };
})(window);
