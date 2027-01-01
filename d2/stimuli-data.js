(function (root) {
  'use strict';

  // stimuli_key.json と完全一致する刺激定義（ファイルパスは相対参照）
  var STIMULI = {
    S1: {
      stimulusFile: 'stim_d2_01.wav',
      path: 'stimuli/stim_d2_01.wav',
      condition: 'S1',
      context: 'swing',
      offbeatMs: 333.333,
      targetDesignMs: 114.6,
      targetRealizedMs: 114.603,
      deviationFromEvenMs: -10.397,
      durationSec: 4.0
    },
    S2: {
      stimulusFile: 'stim_d2_02.wav',
      path: 'stimuli/stim_d2_02.wav',
      condition: 'S2',
      context: 'swing',
      offbeatMs: 333.333,
      targetDesignMs: 125.0,
      targetRealizedMs: 124.989,
      deviationFromEvenMs: -0.011,
      durationSec: 4.0
    },
    S3: {
      stimulusFile: 'stim_d2_03.wav',
      path: 'stimuli/stim_d2_03.wav',
      condition: 'S3',
      context: 'swing',
      offbeatMs: 333.333,
      targetDesignMs: 135.4,
      targetRealizedMs: 135.397,
      deviationFromEvenMs: 10.397,
      durationSec: 4.0
    },
    S4: {
      stimulusFile: 'stim_d2_04.wav',
      path: 'stimuli/stim_d2_04.wav',
      condition: 'S4',
      context: 'swing',
      offbeatMs: 333.333,
      targetDesignMs: 145.8,
      targetRealizedMs: 145.805,
      deviationFromEvenMs: 20.805,
      durationSec: 4.0
    },
    S5: {
      stimulusFile: 'stim_d2_05.wav',
      path: 'stimuli/stim_d2_05.wav',
      condition: 'S5',
      context: 'swing',
      offbeatMs: 333.333,
      targetDesignMs: 156.3,
      targetRealizedMs: 156.304,
      deviationFromEvenMs: 31.304,
      durationSec: 4.0
    },
    S6: {
      stimulusFile: 'stim_d2_06.wav',
      path: 'stimuli/stim_d2_06.wav',
      condition: 'S6',
      context: 'swing',
      offbeatMs: 333.333,
      targetDesignMs: 166.667,
      targetRealizedMs: 166.667,
      deviationFromEvenMs: 41.667,
      durationSec: 4.0
    },
    E1: {
      stimulusFile: 'stim_d2_07.wav',
      path: 'stimuli/stim_d2_07.wav',
      condition: 'E1',
      context: 'even',
      offbeatMs: 250.0,
      targetDesignMs: 114.6,
      targetRealizedMs: 114.603,
      deviationFromEvenMs: -10.397,
      durationSec: 4.0
    },
    E2: {
      stimulusFile: 'stim_d2_08.wav',
      path: 'stimuli/stim_d2_08.wav',
      condition: 'E2',
      context: 'even',
      offbeatMs: 250.0,
      targetDesignMs: 125.0,
      targetRealizedMs: 124.989,
      deviationFromEvenMs: -0.011,
      durationSec: 4.0
    },
    E3: {
      stimulusFile: 'stim_d2_09.wav',
      path: 'stimuli/stim_d2_09.wav',
      condition: 'E3',
      context: 'even',
      offbeatMs: 250.0,
      targetDesignMs: 135.4,
      targetRealizedMs: 135.397,
      deviationFromEvenMs: 10.397,
      durationSec: 4.0
    },
    E4: {
      stimulusFile: 'stim_d2_10.wav',
      path: 'stimuli/stim_d2_10.wav',
      condition: 'E4',
      context: 'even',
      offbeatMs: 250.0,
      targetDesignMs: 145.8,
      targetRealizedMs: 145.805,
      deviationFromEvenMs: 20.805,
      durationSec: 4.0
    },
    E5: {
      stimulusFile: 'stim_d2_11.wav',
      path: 'stimuli/stim_d2_11.wav',
      condition: 'E5',
      context: 'even',
      offbeatMs: 250.0,
      targetDesignMs: 156.3,
      targetRealizedMs: 156.304,
      deviationFromEvenMs: 31.304,
      durationSec: 4.0
    },
    E6: {
      stimulusFile: 'stim_d2_12.wav',
      path: 'stimuli/stim_d2_12.wav',
      condition: 'E6',
      context: 'even',
      offbeatMs: 250.0,
      targetDesignMs: 166.667,
      targetRealizedMs: 166.667,
      deviationFromEvenMs: 41.667,
      durationSec: 4.0
    }
  };

  // 導入例用の補助音源（2.0秒）
  var AUDITION = {
    noMiddle: {
      path: 'stimuli/audition_no_middle.wav',
      durationSec: 2.0
    },
    middleOnly: {
      path: 'stimuli/audition_middle_only.wav',
      durationSec: 2.0
    }
  };

  // 導入の聴ける例3つ（計画書§8：スウィング文脈の T1=前寄り / T2=まっすぐ / T6=後ろ寄り）
  var INTRO_EXAMPLES = [
    { id: 'front', label: '前寄り', desc: '前の音に近い位置', condition: 'S1' },
    { id: 'straight', label: 'まっすぐ', desc: '等分された真ん中の位置', condition: 'S2' },
    { id: 'back', label: '後ろ寄り', desc: '後ろの音に近い位置', condition: 'S6' }
  ];

  // 音量テスト音（計画書§8：イーブン文脈の T2 = E2）
  var VOLUME_TEST_CONDITION = 'E2';

  // 練習2試行（計画書§3：スウィング文脈の T2 と T6）
  var PRACTICE_CONDITIONS = ['S2', 'S6'];

  // 本番18試行（計画書§2：スウィング文脈 6段階×2回＝12試行、イーブン文脈 6段階×1回＝6試行）
  var MAIN_CONDITIONS = [
    'S1', 'S2', 'S3', 'S4', 'S5', 'S6',
    'S1', 'S2', 'S3', 'S4', 'S5', 'S6',
    'E1', 'E2', 'E3', 'E4', 'E5', 'E6'
  ];

  // 主質問の選択肢（計画書§4）
  var ANSWER_OPTIONS = [
    { value: 'front', shortLabel: '前寄り', fullLabel: '前寄り（前の音に近い位置）' },
    { value: 'straight', shortLabel: 'まっすぐ', fullLabel: 'まっすぐ（等分された真ん中の位置）' },
    { value: 'back', shortLabel: '後ろ寄り', fullLabel: '後ろ寄り（後ろの音に近い位置）' }
  ];

  // 属性質問の選択肢（計画書§8 / D2_短い結果コード仕様.md / d2_code.py 準拠）
  var DEMOGRAPHICS_OPTIONS = {
    age: [
      { value: '10s', label: '10代' },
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

  root.D2Data = {
    STIMULI: STIMULI,
    AUDITION: AUDITION,
    INTRO_EXAMPLES: INTRO_EXAMPLES,
    VOLUME_TEST_CONDITION: VOLUME_TEST_CONDITION,
    PRACTICE_CONDITIONS: PRACTICE_CONDITIONS,
    MAIN_CONDITIONS: MAIN_CONDITIONS,
    ANSWER_OPTIONS: ANSWER_OPTIONS,
    DEMOGRAPHICS_OPTIONS: DEMOGRAPHICS_OPTIONS
  };
})(typeof self !== 'undefined' ? self : this);
