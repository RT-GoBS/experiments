(function (root) {
  'use strict';

  // stimuli_c2/stimuli_key.json および計画書・現行スペース版C2の現行形と一致する刺激定義
  // 実ファイル長は全音源とも 8.5秒（44.1kHz / 1ch / 16bit、4小節8.0秒＋末尾余韻0.5秒）
  var REFERENCE_PATTERN = {
    stimulusFile: 'reference_pattern.wav',
    path: 'stimuli/reference_pattern.wav',
    condition: 'reference',
    tempoBpm: 120,
    durationSec: 8.5
  };

  var STIMULI = {
    control: {
      stimulusFile: 'stim_01.wav',
      path: 'stimuli/stim_01.wav',
      condition: 'control',
      shiftedSnareCount: 0,
      shiftMs: 0,
      tempoBpm: 120,
      durationSec: 8.5
    },
    one_front: {
      stimulusFile: 'stim_02.wav',
      path: 'stimuli/stim_02.wav',
      condition: 'one_front',
      shiftedSnareCount: 1,
      shiftMs: -40,
      tempoBpm: 120,
      durationSec: 8.5
    },
    one_back: {
      stimulusFile: 'stim_03.wav',
      path: 'stimuli/stim_03.wav',
      condition: 'one_back',
      shiftedSnareCount: 1,
      shiftMs: 40,
      tempoBpm: 120,
      durationSec: 8.5
    },
    two_front: {
      stimulusFile: 'stim_04.wav',
      path: 'stimuli/stim_04.wav',
      condition: 'two_front',
      shiftedSnareCount: 2,
      shiftMs: -40,
      tempoBpm: 120,
      durationSec: 8.5
    },
    two_back: {
      stimulusFile: 'stim_05.wav',
      path: 'stimuli/stim_05.wav',
      condition: 'two_back',
      shiftedSnareCount: 2,
      shiftMs: 40,
      tempoBpm: 120,
      durationSec: 8.5
    },
    four_front: {
      stimulusFile: 'stim_06.wav',
      path: 'stimuli/stim_06.wav',
      condition: 'four_front',
      shiftedSnareCount: 4,
      shiftMs: -40,
      tempoBpm: 120,
      durationSec: 8.5
    },
    four_back: {
      stimulusFile: 'stim_07.wav',
      path: 'stimuli/stim_07.wav',
      condition: 'four_back',
      shiftedSnareCount: 4,
      shiftMs: 40,
      tempoBpm: 120,
      durationSec: 8.5
    }
  };

  // 練習2試行（計画書§3・現行スペース版C2どおり：control と four_back）
  var PRACTICE_CONDITIONS = ['control', 'four_back'];

  // 本試行14試行（計画書§3・現行スペース版C2どおり：7条件 × 2回 = 14試行、ランダム提示）
  var MAIN_CONDITIONS = [
    'control', 'one_front', 'one_back', 'two_front', 'two_back', 'four_front', 'four_back',
    'control', 'one_front', 'one_back', 'two_front', 'two_back', 'four_front', 'four_back'
  ];

  // 主質問の選択肢（計画書§4 2026-12-08改訂・現行スペース版C2と完全一致）
  var PRIMARY_OPTIONS = [
    { value: 'front', label: '前に置かれている感じ（前ノリっぽい）' },
    { value: 'back', label: '後ろに置かれている感じ（後ノリっぽい）' },
    { value: 'none', label: '置き方の違いは感じなかった' },
    { value: 'unknown', label: 'わからない' }
  ];

  // 副質問の選択肢（主質問で front / back を選んだ場合のみ提示、現行スペース版C2と完全一致）
  var SUB_OPTIONS = [
    { value: 'whole', label: 'フレーズ全体がずれている感じ' },
    { value: 'partial', label: '一部の音だけがずれている感じ' },
    { value: 'unknown', label: 'わからない' }
  ];

  // 属性質問の選択肢（現行スペース版C2と完全一致）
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

  root.C2Data = {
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
