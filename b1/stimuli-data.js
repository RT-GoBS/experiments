(function (root) {
  'use strict';

  // stimuli_b1/stimuli_key.json および現行スペース版 B1 と一致する刺激定義
  // （条件名・リリース値・シフト量は参加者向け画面には一切表示しない）
  var PART1_STIMULI = [
    {
      stimulusFile: 'stim_b1_p1_01.wav',
      path: 'stimuli/stim_b1_p1_01.wav',
      part: 1,
      condition: 'R1',
      releaseMs: 20,
      variant: 1,
      durationSec: 6.0
    },
    {
      stimulusFile: 'stim_b1_p1_02.wav',
      path: 'stimuli/stim_b1_p1_02.wav',
      part: 1,
      condition: 'R1',
      releaseMs: 20,
      variant: 2,
      durationSec: 6.0
    },
    {
      stimulusFile: 'stim_b1_p1_03.wav',
      path: 'stimuli/stim_b1_p1_03.wav',
      part: 1,
      condition: 'R2',
      releaseMs: 300,
      variant: 1,
      durationSec: 6.0
    },
    {
      stimulusFile: 'stim_b1_p1_04.wav',
      path: 'stimuli/stim_b1_p1_04.wav',
      part: 1,
      condition: 'R2',
      releaseMs: 300,
      variant: 2,
      durationSec: 6.0
    },
    {
      stimulusFile: 'stim_b1_p1_05.wav',
      path: 'stimuli/stim_b1_p1_05.wav',
      part: 1,
      condition: 'R3',
      releaseMs: 4000,
      variant: 1,
      durationSec: 7.0
    },
    {
      stimulusFile: 'stim_b1_p1_06.wav',
      path: 'stimuli/stim_b1_p1_06.wav',
      part: 1,
      condition: 'R3',
      releaseMs: 4000,
      variant: 2,
      durationSec: 7.0
    }
  ];

  var PART2_STIMULI = [
    {
      stimulusFile: 'stim_b1_p2_01.wav',
      path: 'stimuli/stim_b1_p2_01.wav',
      part: 2,
      condition: 'R1',
      releaseMs: 20,
      shiftMs: -20,
      durationSec: 6.5
    },
    {
      stimulusFile: 'stim_b1_p2_02.wav',
      path: 'stimuli/stim_b1_p2_02.wav',
      part: 2,
      condition: 'R1',
      releaseMs: 20,
      shiftMs: 0,
      durationSec: 6.5
    },
    {
      stimulusFile: 'stim_b1_p2_03.wav',
      path: 'stimuli/stim_b1_p2_03.wav',
      part: 2,
      condition: 'R1',
      releaseMs: 20,
      shiftMs: 20,
      durationSec: 6.5
    },
    {
      stimulusFile: 'stim_b1_p2_04.wav',
      path: 'stimuli/stim_b1_p2_04.wav',
      part: 2,
      condition: 'R2',
      releaseMs: 300,
      shiftMs: -20,
      durationSec: 6.5
    },
    {
      stimulusFile: 'stim_b1_p2_05.wav',
      path: 'stimuli/stim_b1_p2_05.wav',
      part: 2,
      condition: 'R2',
      releaseMs: 300,
      shiftMs: 0,
      durationSec: 6.5
    },
    {
      stimulusFile: 'stim_b1_p2_06.wav',
      path: 'stimuli/stim_b1_p2_06.wav',
      part: 2,
      condition: 'R2',
      releaseMs: 300,
      shiftMs: 20,
      durationSec: 6.5
    },
    {
      stimulusFile: 'stim_b1_p2_07.wav',
      path: 'stimuli/stim_b1_p2_07.wav',
      part: 2,
      condition: 'R3',
      releaseMs: 4000,
      shiftMs: -20,
      durationSec: 7.5
    },
    {
      stimulusFile: 'stim_b1_p2_08.wav',
      path: 'stimuli/stim_b1_p2_08.wav',
      part: 2,
      condition: 'R3',
      releaseMs: 4000,
      shiftMs: 0,
      durationSec: 7.5
    },
    {
      stimulusFile: 'stim_b1_p2_09.wav',
      path: 'stimuli/stim_b1_p2_09.wav',
      part: 2,
      condition: 'R3',
      releaseMs: 4000,
      shiftMs: 20,
      durationSec: 7.5
    }
  ];

  // 現行スペース版 B1 と同一の割当
  var VOLUME_TEST_STIMULUS = PART1_STIMULI[1]; // stim_b1_p1_02.wav (R1, variant 2, 6.0s)
  var PART1_PRACTICE_STIMULUS = PART1_STIMULI[2]; // stim_b1_p1_03.wav (R2, variant 1, 6.0s)
  var PART2_PRACTICE_STIMULUS = PART2_STIMULI[4]; // stim_b1_p2_05.wav (R2, shift 0, 6.5s)

  // 第1部 5件法選択肢（現行スペース版 B1 準拠）
  var PART1_OPTIONS = [
    { value: '5', label: 'とてもはっきり' },
    { value: '4', label: 'ややはっきり' },
    { value: '3', label: 'どちらともいえない' },
    { value: '2', label: 'ややぼんやり' },
    { value: '1', label: 'とてもぼんやり' }
  ];

  // 第2部 位置判定選択肢（現行スペース版 B1 準拠）
  // label は結果 JSON の answerLabel にそのまま使用される値（sub は表示用の補足説明のみ）
  var PART2_OPTIONS = [
    { value: 'front', label: '前（早め）', sub: '後半の音が、前半の間隔より少し早く感じた' },
    { value: 'same', label: '同じ', sub: '後半も前半と同じ間隔に感じた' },
    { value: 'back', label: '後ろ（遅め）', sub: '後半の音が、前半の間隔より少し遅く感じた' },
    { value: 'unknown', label: 'わからない', sub: null }
  ];

  // 第2部 正答対応（現行スペース版 B1 準拠）
  var CORRECT_FOR_SHIFT = {
    '-20': 'front',
    '0': 'same',
    '20': 'back'
  };

  // 属性質問の選択肢（現行スペース版 B1 準拠）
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

  root.B1Data = {
    PART1_STIMULI: PART1_STIMULI,
    PART2_STIMULI: PART2_STIMULI,
    VOLUME_TEST_STIMULUS: VOLUME_TEST_STIMULUS,
    PART1_PRACTICE_STIMULUS: PART1_PRACTICE_STIMULUS,
    PART2_PRACTICE_STIMULUS: PART2_PRACTICE_STIMULUS,
    PART1_OPTIONS: PART1_OPTIONS,
    PART2_OPTIONS: PART2_OPTIONS,
    CORRECT_FOR_SHIFT: CORRECT_FOR_SHIFT,
    DEMOGRAPHICS_OPTIONS: DEMOGRAPHICS_OPTIONS,
    SESSION_ID_CHARS: SESSION_ID_CHARS
  };
})(typeof self !== 'undefined' ? self : this);
