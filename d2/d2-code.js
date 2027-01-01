(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.D2Code = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CONDITIONS = [
    'S1', 'S2', 'S3', 'S4', 'S5', 'S6',
    'E1', 'E2', 'E3', 'E4', 'E5', 'E6'
  ];

  var POSITIONS = [114.6, 125.0, 135.4, 145.8, 156.3, 166.7];
  var COND_TABLE = {};
  for (var i = 0; i < POSITIONS.length; i++) {
    COND_TABLE['S' + (i + 1)] = { context: 'swing', pos: POSITIONS[i], offbeat: 333.333 };
    COND_TABLE['E' + (i + 1)] = { context: 'even', pos: POSITIONS[i], offbeat: 250.0 };
  }

  var ANSWERS = ['front', 'straight', 'back'];
  var ANSWER_LABELS = {
    front: '前寄り',
    straight: 'まっすぐ',
    back: '後ろ寄り'
  };

  // 属性の index 対応（D2_短い結果コード仕様.md / d2_code.py 準拠）
  var AGE_VALUES = ['10s', '20s', '30s', '40s', '50plus', '60plus', null];
  var AGE_LABELS = ['10代', '20代', '30代', '40代', '50代以上', '60代以上（ページに選択肢なし）', '未回答'];
  var AGE_TO_INDEX = {
    '10s': 0,
    '20s': 1,
    '30s': 2,
    '40s': 3,
    '50s': 4,
    '50plus': 4,
    '60plus': 5
  };

  var MUSIC_VALUES = ['none', 'lt1y', '1to5y', '3to5y', '5to10y', 'gt10y', null];
  var MUSIC_LABELS = ['なし', '1年未満', '1〜5年', '3〜5年（ページに選択肢なし）', '5〜10年', '10年以上', '未回答'];
  var MUSIC_TO_INDEX = {
    'none': 0,
    'lt1y': 1,
    '1to3y': 2,
    '1to5y': 2,
    '3to5y': 3,
    '5to10y': 4,
    'gt10y': 5
  };

  var PITCH_VALUES = ['yes', 'no', 'unknown', null];
  var PITCH_LABELS = ['ある', 'ない', 'わからない', '未回答'];
  var PITCH_TO_INDEX = {
    'yes': 0,
    'no': 1,
    'unknown': 2
  };

  var B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var B64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function BitWriter() {
    this.bits = [];
  }

  BitWriter.prototype.put = function (value, n) {
    for (var i = n - 1; i >= 0; i--) {
      this.bits.push((value >> i) & 1);
    }
  };

  BitWriter.prototype.bytesPadded = function () {
    var bits = this.bits.slice();
    while (bits.length % 8 !== 0) {
      bits.push(0);
    }
    var out = [];
    for (var i = 0; i < bits.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) {
        b = (b << 1) | bits[i + j];
      }
      out.push(b);
    }
    return out;
  };

  function BitReader(bits) {
    this.bits = bits;
    this.pos = 0;
  }

  BitReader.prototype.get = function (n) {
    var v = 0;
    for (var i = 0; i < n; i++) {
      v = (v << 1) | this.bits[this.pos];
      this.pos += 1;
    }
    return v;
  };

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function encodeShort(result) {
    var w = new BitWriter();
    w.put(1, 4); // 版 = 1

    var demo = result.demographics || {};
    var age = (demo.age != null && hasOwn(AGE_TO_INDEX, demo.age)) ? AGE_TO_INDEX[demo.age] : 6;
    var music = (demo.musicExperience != null && hasOwn(MUSIC_TO_INDEX, demo.musicExperience)) ? MUSIC_TO_INDEX[demo.musicExperience] : 6;
    var pitch = (demo.absolutePitch != null && hasOwn(PITCH_TO_INDEX, demo.absolutePitch)) ? PITCH_TO_INDEX[demo.absolutePitch] : 3;

    w.put(age, 3);
    w.put(music, 3);
    w.put(pitch, 2);

    var parts = String(result.sessionId || '').split('-');
    var suffix = parts.length > 1 ? parts.slice(1).join('-') : '';
    if (suffix.length < 3) {
      throw new Error('セッションIDの形式が不正です: ' + result.sessionId);
    }
    for (var s = 0; s < 3; s++) {
      var ch = suffix.charAt(s).toUpperCase();
      var idx = B36.indexOf(ch);
      if (idx < 0) {
        throw new Error('セッションIDにbase36外の文字が含まれています: ' + ch);
      }
      w.put(idx, 6);
    }

    var trials = result.trials || [];
    if (trials.length !== 18) {
      throw new Error('本試行は18問のはずが ' + trials.length + ' 問です');
    }

    for (var tIdx = 0; tIdx < trials.length; tIdx++) {
      var t = trials[tIdx];
      var condIdx = CONDITIONS.indexOf(t.condition);
      if (condIdx < 0) {
        throw new Error('不明な条件です: ' + t.condition);
      }
      var ansIdx = ANSWERS.indexOf(t.answer);
      if (ansIdx < 0) {
        throw new Error('不明な回答です: ' + t.answer);
      }
      var plays = Math.min(Math.max(0, parseInt(t.playCount || 0, 10) || 0), 3);
      w.put(condIdx, 4);
      w.put(ansIdx, 2);
      w.put(plays, 2);
    }

    var paddedBytes = w.bytesPadded();
    var sum = 0;
    for (var b = 0; b < paddedBytes.length; b++) {
      sum += paddedBytes[b];
    }
    var checksum = sum % 64;
    w.put(checksum, 6);

    var rawBits = w.bits;
    if (rawBits.length !== 180) {
      throw new Error('ビット長が180ではありません: ' + rawBits.length);
    }

    var chars = [];
    for (var i = 0; i < 180; i += 6) {
      var v = 0;
      for (var j = 0; j < 6; j++) {
        v = (v << 1) | rawBits[i + j];
      }
      chars.push(B64URL.charAt(v));
    }

    return 'D2-' + chars.join('');
  }

  function decodeShort(code) {
    var trimmed = String(code || '').trim();
    if (trimmed.indexOf('D2-') !== 0) {
      throw new Error('短い形式は D2- で始まる必要があります');
    }
    var body = trimmed.slice(3);
    if (body.length !== 30) {
      throw new Error('本体は30文字のはずが ' + body.length + ' 文字です');
    }

    var bits = [];
    for (var i = 0; i < body.length; i++) {
      var v = B64URL.indexOf(body.charAt(i));
      if (v < 0) {
        throw new Error('base64url外の文字が含まれています: ' + body.charAt(i));
      }
      for (var shift = 5; shift >= 0; shift--) {
        bits.push((v >> shift) & 1);
      }
    }

    // チェックサム照合を先に実行（破損コードでフィールド展開時のTypeErrorより先に検出する）
    var head = bits.slice(0, 174);
    while (head.length % 8 !== 0) {
      head.push(0);
    }
    var total = 0;
    for (var b = 0; b < head.length; b += 8) {
      var byteVal = 0;
      for (var k = 0; k < 8; k++) {
        byteVal = (byteVal << 1) | head[b + k];
      }
      total += byteVal;
    }
    var checksumRead = 0;
    for (var c = 174; c < 180; c++) {
      checksumRead = (checksumRead << 1) | bits[c];
    }
    if (checksumRead !== total % 64) {
      throw new Error('チェックサム不一致（読んだ値 ' + checksumRead + ' / 計算 ' + (total % 64) + '）');
    }

    var r = new BitReader(bits);
    var version = r.get(4);
    var age = r.get(3);
    var music = r.get(3);
    var pitch = r.get(2);
    var frag = B36.charAt(r.get(6)) + B36.charAt(r.get(6)) + B36.charAt(r.get(6));

    var trials = [];
    for (var n = 0; n < 18; n++) {
      var condIdx = r.get(4);
      var ansIdx = r.get(2);
      var plays = r.get(2);
      var cond = CONDITIONS[condIdx];
      var ans = ANSWERS[ansIdx];
      if (!cond || !ans) {
        throw new Error('コード内に範囲外の値が含まれています');
      }
      var meta = COND_TABLE[cond];
      var numStr = (condIdx + 1 < 10 ? '0' : '') + (condIdx + 1);
      trials.push({
        trial: n + 1,
        stimulusFile: 'stim_d2_' + numStr + '.wav',
        condition: cond,
        context: meta.context,
        targetDesignMs: meta.pos,
        targetRealizedMs: meta.pos,
        offbeatMs: meta.offbeat,
        deviationFromEvenMs: Math.round((meta.pos - 125.0) * 1000) / 1000,
        playCount: plays,
        playCountCapped: plays === 3,
        answer: ans,
        answerLabel: ANSWER_LABELS[ans]
      });
    }
    r.get(6); // チェックサム読み飛ばし（上で照合済み）

    return {
      format: 'note-value-position-perception-experiment/v1 (short-code decoded)',
      experiment: '音価の位置の知覚実験',
      experimentId: 'D2',
      sessionId: 'D2-' + frag + '?????',
      sessionFragment: frag,
      codeVersion: version,
      startedAt: null,
      completedAt: null,
      volume: null,
      demographics: {
        age: AGE_VALUES[age],
        ageLabel: AGE_LABELS[age],
        musicExperience: MUSIC_VALUES[music],
        musicExperienceLabel: MUSIC_LABELS[music],
        absolutePitch: PITCH_VALUES[pitch],
        absolutePitchLabel: PITCH_LABELS[pitch]
      },
      practiceTrials: [],
      trials: trials
    };
  }

  return {
    encodeShort: encodeShort,
    decodeShort: decodeShort,
    B36: B36,
    CONDITIONS: CONDITIONS,
    ANSWERS: ANSWERS,
    ANSWER_LABELS: ANSWER_LABELS
  };
});
