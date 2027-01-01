(function (root) {
  'use strict';

  // stimuli_v4/stimuli_key.json および計画書（付記3・付記4の現行形）と一致する刺激定義
  // 現行形で使用する6条件（stim_08.wav = ratio_5554 は ratio_8887 へ差し替え済みのため除外）
  var REFERENCE_CLICK = {
    stimulusFile: 'reference_click.wav',
    path: 'stimuli/reference_click.wav',
    condition: 'reference',
    totalIntervalMs: 800,
    durationSec: 10.5
  };

  var STIMULI = {
    nochange: {
      stimulusFile: 'stim_01.wav',
      path: 'stimuli/stim_01.wav',
      condition: 'nochange',
      ratio: '4:4:4:4',
      totalIntervalMs: 800,
      subIntervalsMs: [200.0, 200.0, 200.0, 200.0],
      lastIntervalDeltaMs: 0.0,
      durationSec: 13.1
    },
    ratio_4443: {
      stimulusFile: 'stim_02.wav',
      path: 'stimuli/stim_02.wav',
      condition: 'ratio_4443',
      ratio: '4:4:4:3',
      totalIntervalMs: 800,
      subIntervalsMs: [213.3, 213.3, 213.3, 160.0],
      lastIntervalDeltaMs: -40.0,
      durationSec: 13.1
    },
    ratio_4445: {
      stimulusFile: 'stim_03.wav',
      path: 'stimuli/stim_03.wav',
      condition: 'ratio_4445',
      ratio: '4:4:4:5',
      totalIntervalMs: 800,
      subIntervalsMs: [188.2, 188.2, 188.2, 235.3],
      lastIntervalDeltaMs: 35.3,
      durationSec: 13.1
    },
    tempo_700: {
      stimulusFile: 'stim_06.wav',
      path: 'stimuli/stim_06.wav',
      condition: 'tempo_700',
      ratio: 'equal_700',
      totalIntervalMs: 700,
      subIntervalsMs: [175.0, 175.0, 175.0, 175.0],
      lastIntervalDeltaMs: -25.0,
      durationSec: 12.3
    },
    tempo_900: {
      stimulusFile: 'stim_07.wav',
      path: 'stimuli/stim_07.wav',
      condition: 'tempo_900',
      ratio: 'equal_900',
      totalIntervalMs: 900,
      subIntervalsMs: [225.0, 225.0, 225.0, 225.0],
      lastIntervalDeltaMs: 25.0,
      durationSec: 13.9
    },
    ratio_8887: {
      stimulusFile: 'stim_09.wav',
      path: 'stimuli/stim_09.wav',
      condition: 'ratio_8887',
      ratio: '8:8:8:7',
      totalIntervalMs: 800,
      subIntervalsMs: [206.5, 206.5, 206.5, 180.6],
      lastIntervalDeltaMs: -19.4,
      durationSec: 13.1
    }
  };

  // 練習2試行（計画書§3・付記3：無変化と、明らかなテンポ変化）
  var PRACTICE_CONDITIONS = ['nochange', 'tempo_700'];

  // 本試行12試行（計画書付記3・付記4最終形：6条件 × 2回 = 12試行、ランダム提示）
  var MAIN_CONDITIONS = [
    'nochange', 'ratio_4443', 'ratio_4445', 'tempo_700', 'tempo_900', 'ratio_8887',
    'nochange', 'ratio_4443', 'ratio_4445', 'tempo_700', 'tempo_900', 'ratio_8887'
  ];

  // 1問目（4択、計画書付記3・値コードは現行スペース版に準拠）
  var PRIMARY_OPTIONS = [
    { value: 'packed', label: '間隔が詰まって聴こえた' },
    { value: 'no_change', label: '変わらなかった' },
    { value: 'stretched', label: '間隔が間延びして聴こえた' },
    { value: 'unknown', label: 'わからない' }
  ];

  // 補助質問（1問目で「間隔が詰まって聴こえた」「間隔が間延びして聴こえた」を選んだ場合に提示、現行スペース版に準拠）
  var SUB_OPTIONS = [
    { value: 'tempo_itself', label: 'テンポそのものが変わった感じ' },
    { value: 'placement_only', label: 'テンポは同じで、音の置き方だけが変わった感じ' }
  ];

  // 属性質問の選択肢（現行スペース版と統一）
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

  root.E1Data = {
    REFERENCE_CLICK: REFERENCE_CLICK,
    STIMULI: STIMULI,
    PRACTICE_CONDITIONS: PRACTICE_CONDITIONS,
    MAIN_CONDITIONS: MAIN_CONDITIONS,
    PRIMARY_OPTIONS: PRIMARY_OPTIONS,
    SUB_OPTIONS: SUB_OPTIONS,
    DEMOGRAPHICS_OPTIONS: DEMOGRAPHICS_OPTIONS,
    SESSION_ID_CHARS: SESSION_ID_CHARS
  };
})(typeof self !== 'undefined' ? self : this);
