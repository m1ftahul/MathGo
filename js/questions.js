/* questions.js — penjana soalan matematik sekolah rendah */
(function (root) {
  'use strict';

  var TOPICS = ['tambah', 'tolak', 'darab', 'bahagi', 'campur'];

  var RANGES = {
    mudah:     { add: [1, 10],  mul: [1, 5],  divQuot: [1, 5],  divDiv: [2, 5] },
    sederhana: { add: [1, 50],  mul: [1, 10], divQuot: [1, 10], divDiv: [2, 10] },
    sukar:     { add: [1, 100], mul: [1, 12], divQuot: [1, 12], divDiv: [2, 12] }
  };

  var SYMBOL = { tambah: '+', tolak: '−', darab: '×', bahagi: '÷' };

  // Ingat beberapa soalan terakhir supaya tidak berulang berturut-turut.
  var recent = [];
  var RECENT_MAX = 6;

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function build(op, level) {
    var r = RANGES[level] || RANGES.mudah;
    var a, b, answer;

    if (op === 'tambah') {
      a = randInt(r.add[0], r.add[1]);
      b = randInt(r.add[0], r.add[1]);
      answer = a + b;
    } else if (op === 'tolak') {
      a = randInt(r.add[0], r.add[1]);
      b = randInt(r.add[0], r.add[1]);
      if (b > a) {           // pastikan jawapan tidak negatif
        var swap = a; a = b; b = swap;
      }
      answer = a - b;
    } else if (op === 'darab') {
      a = randInt(r.mul[0], r.mul[1]);
      b = randInt(r.mul[0], r.mul[1]);
      answer = a * b;
    } else { // bahagi — bina dari hasil supaya sentiasa bahagi tepat
      answer = randInt(r.divQuot[0], r.divQuot[1]);
      b = randInt(r.divDiv[0], r.divDiv[1]);
      a = answer * b;
    }

    return { a: a, b: b, op: op, answer: answer };
  }

  /** Pengecoh yang munasabah — dekat dengan jawapan atau hasil silap biasa. */
  function makeChoices(q) {
    var answer = q.answer;
    var pool = [];

    function add(n) {
      if (typeof n !== 'number' || !isFinite(n)) return;
      n = Math.round(n);
      if (n < 0 || n === answer) return;
      if (pool.indexOf(n) === -1) pool.push(n);
    }

    // Silap operasi biasa untuk kanak-kanak
    if (q.op === 'tambah') {
      add(q.a - q.b >= 0 ? q.a - q.b : q.b - q.a);
      add(answer + 10);
    } else if (q.op === 'tolak') {
      add(q.a + q.b);
      add(answer + 10);
    } else if (q.op === 'darab') {
      add(q.a + q.b);
      add(answer + q.a);
      add(answer - q.b);
    } else if (q.op === 'bahagi') {
      add(q.a - q.b);
      add(answer + q.b);
    }

    // Jiran rapat
    add(answer + 1);
    add(answer - 1);
    add(answer + 2);
    add(answer - 2);
    add(answer + 10);
    add(answer - 10);

    shuffle(pool);

    var choices = [answer];
    for (var i = 0; i < pool.length && choices.length < 4; i++) {
      choices.push(pool[i]);
    }

    // Jaring keselamatan: jika masih kurang 4 (jawapan sangat kecil), tambah menaik.
    var extra = answer + 3;
    while (choices.length < 4) {
      if (choices.indexOf(extra) === -1) choices.push(extra);
      extra++;
    }

    return shuffle(choices);
  }

  /**
   * Jana satu soalan.
   * @param {string} topic  tambah | tolak | darab | bahagi | campur
   * @param {string} level  mudah | sederhana | sukar
   */
  function generate(topic, level) {
    var q = null;
    var key = '';

    // Cuba beberapa kali untuk elak ulangan; jangan gelung selamanya.
    for (var attempt = 0; attempt < 12; attempt++) {
      var op = topic === 'campur'
        ? ['tambah', 'tolak', 'darab', 'bahagi'][randInt(0, 3)]
        : topic;

      q = build(op, level);
      key = q.a + op + q.b;
      if (recent.indexOf(key) === -1) break;
    }

    recent.push(key);
    if (recent.length > RECENT_MAX) recent.shift();

    q.text = q.a + ' ' + SYMBOL[q.op] + ' ' + q.b;
    q.choices = makeChoices(q);
    return q;
  }

  function resetHistory() {
    recent.length = 0;
  }

  root.MathGo = root.MathGo || {};
  root.MathGo.questions = {
    generate: generate,
    resetHistory: resetHistory,
    TOPICS: TOPICS,
    LEVELS: ['mudah', 'sederhana', 'sukar'],
    SYMBOL: SYMBOL
  };
})(window);
