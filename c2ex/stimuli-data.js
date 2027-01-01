(function (root) {
  'use strict';

  // stimuli_c2l/stimuli_key.json および現行スペース版C2拡張と一致する刺激定義
  // 波形は無加工コピーを stimuli/ に配置し相対パスで参照する
  var FORMAT = 'phrase-shift-casual-experiment/v1';

  var STIMULI = {
    control: {
      stimulusFile: 'stim_01.wav',
      path: 'stimuli/stim_01.wav',
      condition: 'control',
      shiftMs: 0,
      target: 'snare',
      tempoBpm: 120,
      durationSec: 8.5
    },
    four_back: {
      stimulusFile: 'stim_07.wav',
      path: 'stimuli/stim_07.wav',
      condition: 'four_back',
      shiftMs: 40,
      target: 'snare',
      tempoBpm: 120,
      durationSec: 8.5
    },
    four_front: {
      stimulusFile: 'stim_06.wav',
      path: 'stimuli/stim_06.wav',
      condition: 'four_front',
      shiftMs: -40,
      target: 'snare',
      tempoBpm: 120,
      durationSec: 8.5
    },
    one_back: {
      stimulusFile: 'stim_03.wav',
      path: 'stimuli/stim_03.wav',
      condition: 'one_back',
      shiftMs: 40,
      target: 'snare',
      tempoBpm: 120,
      durationSec: 8.5
    },
    uniform_back: {
      stimulusFile: 'stim_u_back.wav',
      path: 'stimuli/stim_u_back.wav',
      condition: 'uniform_back',
      shiftMs: 40,
      target: 'all_tracks',
      tempoBpm: 120,
      durationSec: 8.54
    },
    uniform_front: {
      stimulusFile: 'stim_u_front.wav',
      path: 'stimuli/stim_u_front.wav',
      condition: 'uniform_front',
      shiftMs: -40,
      target: 'all_tracks',
      tempoBpm: 120,
      durationSec: 8.46
    }
  };

  // 本試行6試行（6条件 × 1回、ランダム提示）
  var CONDITIONS = [
    'control',
    'four_back',
    'four_front',
    'one_back',
    'uniform_back',
    'uniform_front'
  ];

  // 違和感評定を提示する条件（本番の four_back / four_front のみ）
  var WEIRDNESS_CONDITIONS = {
    four_back: true,
    four_front: true
  };

  var ALL_STIMULUS_URLS = CONDITIONS.map(function (c) {
    return STIMULI[c].path;
  });

  // セッションID生成文字種（現行スペース版と同一：紛らわしい I/L/O/0/1 を除外）
  var SESSION_ID_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  root.C2ExData = {
    FORMAT: FORMAT,
    STIMULI: STIMULI,
    CONDITIONS: CONDITIONS,
    WEIRDNESS_CONDITIONS: WEIRDNESS_CONDITIONS,
    ALL_STIMULUS_URLS: ALL_STIMULUS_URLS,
    SESSION_ID_CHARS: SESSION_ID_CHARS
  };
})(typeof self !== 'undefined' ? self : this);
