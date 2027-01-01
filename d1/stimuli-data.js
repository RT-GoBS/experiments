(function (root) {
  'use strict';

  // stimuli_d1_v3/stimuli_key.json および現行スペース版D1と一致する刺激定義（9段階・v3）
  var STIMULI = [
    {
      file: 'stim_d01.wav',
      path: 'stimuli/stim_d01.wav',
      condition: 'S1',
      p: 0.500,
      firstMs: 250.0,
      secondMs: 250.0,
      durationSec: 4.0
    },
    {
      file: 'stim_d02.wav',
      path: 'stimuli/stim_d02.wav',
      condition: 'S2',
      p: 0.520,
      firstMs: 260.0,
      secondMs: 240.0,
      durationSec: 4.0
    },
    {
      file: 'stim_d03.wav',
      path: 'stimuli/stim_d03.wav',
      condition: 'S3',
      p: 0.540,
      firstMs: 270.0,
      secondMs: 230.0,
      durationSec: 4.0
    },
    {
      file: 'stim_d04.wav',
      path: 'stimuli/stim_d04.wav',
      condition: 'S4',
      p: 0.571,
      firstMs: 285.5,
      secondMs: 214.5,
      durationSec: 4.0
    },
    {
      file: 'stim_d05.wav',
      path: 'stimuli/stim_d05.wav',
      condition: 'S5',
      p: 0.600,
      firstMs: 300.0,
      secondMs: 200.0,
      durationSec: 4.0
    },
    {
      file: 'stim_d06.wav',
      path: 'stimuli/stim_d06.wav',
      condition: 'S6',
      p: 0.636,
      firstMs: 318.0,
      secondMs: 182.0,
      durationSec: 4.0
    },
    {
      file: 'stim_d07.wav',
      path: 'stimuli/stim_d07.wav',
      condition: 'S7',
      p: 0.667,
      firstMs: 333.5,
      secondMs: 166.5,
      durationSec: 4.0
    },
    {
      file: 'stim_d08.wav',
      path: 'stimuli/stim_d08.wav',
      condition: 'S8',
      p: 0.750,
      firstMs: 375.0,
      secondMs: 125.0,
      durationSec: 4.0
    },
    {
      file: 'stim_d09.wav',
      path: 'stimuli/stim_d09.wav',
      condition: 'S9',
      p: 0.800,
      firstMs: 400.0,
      secondMs: 100.0,
      durationSec: 4.0
    }
  ];

  // 両端のアンカー（現行スペース版・計画書§3：S1 と S9）
  var ANCHOR_EVEN = STIMULI[0];
  var ANCHOR_SWING = STIMULI[8];

  // 練習2試行（現行スペース版・計画書§3：S1 と S9）
  var PRACTICE_STIMULI = [ANCHOR_EVEN, ANCHOR_SWING];

  // 本試行の繰り返し回数（現行形v3：9段階 × 2回 = 18試行）
  var MAIN_REPS_PER_CONDITION = 2;

  // 主質問の選択肢（強制2択、現行スペース版に準拠）
  var Q1_OPTIONS = [
    {
      value: 'even',
      label: 'イーブンっぽい',
      sub: '2つの音の長さがそろっている感じ'
    },
    {
      value: 'swing',
      label: 'スウィングっぽい',
      sub: '前の音が長く、後ろの音が短い感じ'
    }
  ];

  var Q1_LABELS = {
    even: 'イーブンっぽい',
    swing: 'スウィングっぽい'
  };

  // 属性質問の選択肢（現行スペース版と完全一致）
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

  var AGE_LABELS = {
    under20: '10代以下',
    '20s': '20代',
    '30s': '30代',
    '40s': '40代',
    '50plus': '50代以上'
  };

  var MUSIC_LABELS = {
    none: 'なし',
    lt1y: '1年未満',
    '1to5y': '1〜5年',
    '5to10y': '5〜10年',
    gt10y: '10年以上'
  };

  var PITCH_LABELS = {
    yes: 'ある',
    no: 'ない',
    unknown: 'わからない'
  };

  // セッションID生成文字セット（現行スペース版と同一：紛らわしい文字を除外）
  var SESSION_ID_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  root.D1Data = {
    STIMULI: STIMULI,
    ANCHOR_EVEN: ANCHOR_EVEN,
    ANCHOR_SWING: ANCHOR_SWING,
    PRACTICE_STIMULI: PRACTICE_STIMULI,
    MAIN_REPS_PER_CONDITION: MAIN_REPS_PER_CONDITION,
    Q1_OPTIONS: Q1_OPTIONS,
    Q1_LABELS: Q1_LABELS,
    DEMOGRAPHICS_OPTIONS: DEMOGRAPHICS_OPTIONS,
    AGE_LABELS: AGE_LABELS,
    MUSIC_LABELS: MUSIC_LABELS,
    PITCH_LABELS: PITCH_LABELS,
    SESSION_ID_CHARS: SESSION_ID_CHARS
  };
})(typeof self !== 'undefined' ? self : this);
