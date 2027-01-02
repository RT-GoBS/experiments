(function (root) {
  'use strict';

  // stimuli_f3_v2/stimuli_key.json および現行スペース版 F3 と一致する刺激定義
  var REFERENCE_PATTERN = {
    stimulusFile: 'reference_pattern.wav',
    path: 'stimuli/reference_pattern.wav',
    condition: 'reference',
    attackMs: 1,
    durationSec: 8.0
  };

  var STIMULI = {
    A0: {
      stimulusFile: 'stim_f01.wav',
      path: 'stimuli/stim_f01.wav',
      condition: 'A0',
      attackMs: 1,
      durationSec: 8.0
    },
    A1: {
      stimulusFile: 'stim_f02.wav',
      path: 'stimuli/stim_f02.wav',
      condition: 'A1',
      attackMs: 10,
      durationSec: 8.0
    },
    A2: {
      stimulusFile: 'stim_f03.wav',
      path: 'stimuli/stim_f03.wav',
      condition: 'A2',
      attackMs: 25,
      durationSec: 8.0
    },
    A3: {
      stimulusFile: 'stim_f04.wav',
      path: 'stimuli/stim_f04.wav',
      condition: 'A3',
      attackMs: 50,
      durationSec: 8.0
    },
    A4: {
      stimulusFile: 'stim_f05.wav',
      path: 'stimuli/stim_f05.wav',
      condition: 'A4',
      attackMs: 100,
      durationSec: 8.0
    }
  };

  // 練習2試行（計画書§3・現行スペース版：A0とA4）
  var PRACTICE_CONDITIONS = ['A0', 'A4'];

  // 本試行10試行（計画書§3・現行スペース版：5条件 × 2回 = 10試行、ランダム提示）
  var MAIN_CONDITIONS = [
    'A0', 'A1', 'A2', 'A3', 'A4',
    'A0', 'A1', 'A2', 'A3', 'A4'
  ];

  // 主質問の選択肢（現行スペース版に準拠）
  var PRIMARY_OPTIONS = [
    { value: 'front', label: '前に置かれている感じ（前ノリっぽい）' },
    { value: 'back', label: '後ろに置かれている感じ（後ノリっぽい）' },
    { value: 'none', label: '置き方の違いは感じなかった' },
    { value: 'unknown', label: 'わからない' }
  ];

  // 副質問（任意）の選択肢（現行スペース版に準拠）
  var SUB_OPTIONS = [
    { value: 'sharp', label: '鋭い' },
    { value: 'normal', label: 'ふつう' },
    { value: 'soft', label: '柔らかい' }
  ];

  // 属性質問の選択肢（現行スペース版に準拠）
  var DEMOGRAPHICS_OPTIONS = {
    age: [
      { value: 'under20', label: '10代以下' },
      { value: '20s', label: '20代' },
      { value: '30s', label: '30代' },
      { value: '40s', label: '40代' },
      { value: '50plus', label: '50代以上' }
    ],
    musicExperience: [
      { value: 'none', label: 'なし' },
      { value: 'lt1y', label: '1年未満' },
      { value: '1to5y', label: '1〜5年' },
      { value: '5to10y', label: '5〜10年' },
      { value: 'gt10y', label: '10年以上' }
    ],
    absolutePitch: [
      { value: 'yes', label: 'ある' },
      { value: 'no', label: 'ない' },
      { value: 'unknown', label: 'わからない' }
    ]
  };

  var SESSION_ID_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  root.F3Data = {
    REFERENCE_PATTERN: REFERENCE_PATTERN,
    STIMULI: STIMULI,
    PRACTICE_CONDITIONS: PRACTICE_CONDITIONS,
    MAIN_CONDITIONS: MAIN_CONDITIONS,
    PRIMARY_OPTIONS: PRIMARY_OPTIONS,
    SUB_OPTIONS: SUB_OPTIONS,
    DEMOGRAPHICS_OPTIONS: DEMOGRAPHICS_OPTIONS,
    SESSION_ID_CHARS: SESSION_ID_CHARS
  };
})(typeof self !== 'undefined' ? self : this);
