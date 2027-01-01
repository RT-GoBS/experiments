(function () {
  'use strict';

  var FORM_ENDPOINT =
    'https://docs.google.com/forms/d/e/1FAIpQLSdLNP3pZSJ34yjSki08_Xe2bgQ_RXuyScKg6kBpjKsxUpqf0g/formResponse';
  var ENTRY_EXPERIMENT_ID = 'entry.127618428';
  var ENTRY_SESSION_ID = 'entry.249897736';
  var ENTRY_RESULT_JSON = 'entry.297860338';
  var EXPERIMENT_ID = 'C2';
  var CONTACT_EMAIL = 'gobs-experiments@muse.ai';

  var Data = window.C2Data;
  var audio = new window.C2AudioEngine();

  var state = {
    screen: 'intro',
    sessionId: generateSessionId(),
    startedAt: null,
    completedAt: null,
    volumeChecked: false,

    refPlayed: false,
    refPlayCount: 0,
    refListenedToEnd: false,

    phase: 'practice', // 'practice' | 'main'
    practiceOrder: [],
    mainOrder: [],
    trialIndex: 0,
    currentPlayCount: 0,
    currentListenedOnce: false,
    currentAnswer: null,
    currentSubAnswer: null,

    practiceResults: [],
    mainResults: [],

    finalResult: null,
    resultCode: '',
    isSubmitting: false,
    hasSubmitted: false
  };

  // DOM 要素参照
  var el = {
    globalProgressWrap: document.getElementById('global-progress-wrap'),
    globalProgressLabel: document.getElementById('global-progress-label'),
    globalProgressCount: document.getElementById('global-progress-count'),
    globalProgressFill: document.getElementById('global-progress-fill'),

    screens: {
      intro: document.getElementById('screen-intro'),
      volume: document.getElementById('screen-volume'),
      ref: document.getElementById('screen-ref'),
      trial: document.getElementById('screen-trial'),
      practiceDone: document.getElementById('screen-practice-done'),
      demographics: document.getElementById('screen-demographics'),
      complete: document.getElementById('screen-complete')
    },

    consentCheckbox: document.getElementById('consent-checkbox'),
    btnStartExperiment: document.getElementById('btn-start-experiment'),

    btnVolumePlay: document.getElementById('btn-volume-play'),
    btnVolumePlayLabel: document.getElementById('btn-volume-play-label'),
    volumeAudioProgress: document.getElementById('volume-audio-progress'),
    volumeAudioStatus: document.getElementById('volume-audio-status'),
    volumeSlider: document.getElementById('volume-slider'),
    volumeValueDisplay: document.getElementById('volume-value-display'),
    btnVolumeBack: document.getElementById('btn-volume-back'),
    btnToRef: document.getElementById('btn-to-ref'),

    btnRefPlay: document.getElementById('btn-ref-play'),
    btnRefPlayLabel: document.getElementById('btn-ref-play-label'),
    refAudioProgress: document.getElementById('ref-audio-progress'),
    refAudioStatus: document.getElementById('ref-audio-status'),
    btnSkipRef: document.getElementById('btn-skip-ref'),
    btnToPractice: document.getElementById('btn-to-practice'),

    trialPhaseBadge: document.getElementById('trial-phase-badge'),
    trialHeading: document.getElementById('trial-heading'),
    btnSkipPractice: document.getElementById('btn-skip-practice'),
    trialPhaseNote: document.getElementById('trial-phase-note'),
    btnTrialPlay: document.getElementById('btn-trial-play'),
    btnTrialPlayLabel: document.getElementById('btn-trial-play-label'),
    trialAudioProgress: document.getElementById('trial-audio-progress'),
    trialAudioStatus: document.getElementById('trial-audio-status'),
    trialPlayCount: document.getElementById('trial-play-count'),
    trialQuestionArea: document.getElementById('trial-question-area'),
    trialLockHint: document.getElementById('trial-lock-hint'),
    trialOptions: document.getElementById('trial-options'),
    trialSubArea: document.getElementById('trial-sub-area'),
    trialSubHint: document.getElementById('trial-sub-hint'),
    trialSubOptions: document.getElementById('trial-sub-options'),
    trialComment: document.getElementById('trial-comment'),
    btnTrialNext: document.getElementById('btn-trial-next'),

    practiceDoneHeading: document.getElementById('practice-done-heading'),
    practiceDoneLead: document.getElementById('practice-done-lead'),
    btnStartMain: document.getElementById('btn-start-main'),

    demographicsForm: document.getElementById('demographics-form'),
    demoAgeOptions: document.getElementById('demo-age-options'),
    demoMusicOptions: document.getElementById('demo-music-options'),
    demoPitchOptions: document.getElementById('demo-pitch-options'),
    btnSubmitResults: document.getElementById('btn-submit-results'),
    submitStatusMsg: document.getElementById('submit-status-msg'),

    completeBanner: document.getElementById('complete-banner'),
    completeHeading: document.getElementById('complete-heading'),
    completeMessage: document.getElementById('complete-message'),
    retrySubmitBox: document.getElementById('retry-submit-box'),
    btnRetrySubmit: document.getElementById('btn-retry-submit'),
    retryStatusMsg: document.getElementById('retry-status-msg'),
    resultCodeDisplay: document.getElementById('result-code-display'),
    btnCopyCode: document.getElementById('btn-copy-code'),
    btnDownloadCode: document.getElementById('btn-download-code'),
    btnMailtoCode: document.getElementById('btn-mailto-code'),
    copyFeedback: document.getElementById('copy-feedback'),
    completeSessionId: document.getElementById('complete-session-id')
  };

  function generateSessionId() {
    var chars = Data.SESSION_ID_CHARS;
    var out = '';
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint32Array(8);
      window.crypto.getRandomValues(arr);
      for (var i = 0; i < 8; i++) {
        out += chars.charAt(arr[i] % chars.length);
      }
    } else {
      for (var j = 0; j < 8; j++) {
        out += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    }
    return 'C2-' + out;
  }

  function shuffleArray(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j;
      if (window.crypto && window.crypto.getRandomValues) {
        var r = new Uint32Array(1);
        window.crypto.getRandomValues(r);
        j = r[0] % (i + 1);
      } else {
        j = Math.floor(Math.random() * (i + 1));
      }
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function findOptionLabel(options, value) {
    if (!value) return null;
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === value) return options[i].label;
    }
    return null;
  }

  function showScreen(name) {
    // 画面遷移時は必ず再生中の音を停止する
    audio.stop();
    resetVolumePlayUI(true);
    resetRefPlayUI(true);

    state.screen = name;
    Object.keys(el.screens).forEach(function (key) {
      el.screens[key].hidden = (key !== name);
    });
    updateGlobalProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateGlobalProgress() {
    if (state.screen === 'intro' || state.screen === 'complete') {
      el.globalProgressWrap.hidden = true;
      return;
    }
    el.globalProgressWrap.hidden = false;

    // ステップ総数目安：音量(1) + 基準パターン(1) + 練習(2) + 本番(14) + 属性(1) = 19
    if (state.screen === 'volume') {
      el.globalProgressLabel.textContent = 'ステップ：音量の確認';
      el.globalProgressCount.textContent = '';
      el.globalProgressFill.style.width = '5%';
    } else if (state.screen === 'ref') {
      el.globalProgressLabel.textContent = 'ステップ：基準パターンの確認';
      el.globalProgressCount.textContent = 'スキップ可';
      el.globalProgressFill.style.width = '11%';
    } else if (state.screen === 'trial' && state.phase === 'practice') {
      el.globalProgressLabel.textContent = '練習';
      el.globalProgressCount.textContent = (state.trialIndex + 1) + ' / ' + state.practiceOrder.length;
      el.globalProgressFill.style.width = Math.round(((2 + state.trialIndex + 1) / 19) * 100) + '%';
    } else if (state.screen === 'practiceDone') {
      el.globalProgressLabel.textContent = '本番の準備';
      el.globalProgressCount.textContent = '次は本番（14回）';
      el.globalProgressFill.style.width = '21%';
    } else if (state.screen === 'trial' && state.phase === 'main') {
      el.globalProgressLabel.textContent = '本番';
      el.globalProgressCount.textContent = (state.trialIndex + 1) + ' / ' + state.mainOrder.length;
      var pct = Math.round(((4 + state.trialIndex + 1) / 19) * 100);
      el.globalProgressFill.style.width = pct + '%';
    } else if (state.screen === 'demographics') {
      el.globalProgressLabel.textContent = '最後の質問';
      el.globalProgressCount.textContent = 'あと少し';
      el.globalProgressFill.style.width = '96%';
    }
  }

  /* ==================== 2. 音量確認画面 ==================== */
  function resetVolumePlayUI(resetStatus) {
    el.btnVolumePlay.classList.remove('is-playing');
    var icon = el.btnVolumePlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '▶';
    el.btnVolumePlayLabel.textContent = state.volumeChecked ? 'もう一度サンプル音を再生する' : 'サンプル音を再生する';
    el.volumeAudioProgress.style.width = '0%';
    if (resetStatus) {
      el.volumeAudioStatus.classList.remove('is-error');
      el.volumeAudioStatus.textContent = state.volumeChecked
        ? 'サンプル音を確認済みです。必要であればもう一度再生できます。'
        : '再生ボタンを押して、音が聴こえることを確認してください（約8秒）。';
    }
  }

  function handleVolumePlayClick() {
    if (audio.isPlaying) {
      audio.stop();
      resetVolumePlayUI();
      el.volumeAudioStatus.textContent = '再生を停止しました。';
      return;
    }

    var testStim = Data.REFERENCE_PATTERN;
    el.volumeAudioStatus.classList.remove('is-error');
    el.btnVolumePlay.classList.add('is-playing');
    var icon = el.btnVolumePlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '■';
    el.btnVolumePlayLabel.textContent = '再生を止める';
    el.volumeAudioStatus.textContent = 'サンプル音を再生中… 聴きやすい音量に調整してください。';

    audio.play({
      url: testStim.path,
      durationSec: testStim.durationSec,
      onStart: function () {
        state.volumeChecked = true;
        el.btnToRef.disabled = false;
        audio.preload([Data.STIMULI.control.path, Data.STIMULI.four_back.path]);
      },
      onProgress: function (ratio) {
        el.volumeAudioProgress.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        el.volumeAudioStatus.textContent = 'サンプル音を別方式で再生しています…';
      },
      onEnded: function () {
        state.volumeChecked = true;
        el.btnToRef.disabled = false;
        resetVolumePlayUI();
        el.volumeAudioStatus.textContent = 'サンプル音の再生が終わりました。音量が大丈夫であれば次へお進みください。';
      },
      onError: function (msg) {
        resetVolumePlayUI();
        el.volumeAudioStatus.textContent = msg;
        el.volumeAudioStatus.classList.add('is-error');
      }
    });
  }

  /* ==================== 3. 基準パターン提示画面 ==================== */
  function resetRefPlayUI(resetStatus) {
    el.btnRefPlay.classList.remove('is-playing');
    var icon = el.btnRefPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '▶';
    el.btnRefPlayLabel.textContent = state.refPlayed ? 'もう一度基準パターンを再生する' : '基準パターンを再生する';
    el.refAudioProgress.style.width = '0%';
    if (resetStatus) {
      el.refAudioStatus.classList.remove('is-error');
      el.refAudioStatus.textContent = state.refListenedToEnd
        ? '基準パターンを確認済みです。練習へお進みください。'
        : '再生ボタンを押して基準パターンを聴いてください（スキップして進むこともできます）。';
    }
  }

  function handleRefPlayToggle() {
    if (audio.isPlaying) {
      audio.stop();
      resetRefPlayUI();
      el.refAudioStatus.textContent = '再生を停止しました。';
      return;
    }

    var refStim = Data.REFERENCE_PATTERN;
    el.refAudioStatus.classList.remove('is-error');
    el.btnRefPlay.classList.add('is-playing');
    var icon = el.btnRefPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '■';
    el.btnRefPlayLabel.textContent = '再生を止める';
    el.refAudioStatus.textContent = '基準パターンを再生中… 最後まで聴いてみてください。';

    var countedThisPlay = false;

    audio.play({
      url: refStim.path,
      durationSec: refStim.durationSec,
      onStart: function () {
        if (!countedThisPlay) {
          countedThisPlay = true;
          state.refPlayed = true;
          state.refPlayCount += 1;
          el.btnToPractice.disabled = false;
        }
        audio.preload([Data.STIMULI.control.path, Data.STIMULI.four_back.path]);
      },
      onProgress: function (ratio) {
        el.refAudioProgress.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        el.refAudioStatus.textContent = '基準パターンを別方式で再生しています…';
      },
      onEnded: function () {
        if (!countedThisPlay) {
          countedThisPlay = true;
          state.refPlayed = true;
          state.refPlayCount += 1;
          el.btnToPractice.disabled = false;
        }
        state.refListenedToEnd = true;
        el.btnSkipRef.hidden = true;
        resetRefPlayUI();
        el.refAudioStatus.textContent = '最後まで聴きました。このパターンが基準です。練習へお進みください。';
      },
      onError: function (msg) {
        if (countedThisPlay) {
          countedThisPlay = false;
          state.refPlayCount = Math.max(0, state.refPlayCount - 1);
        }
        if (state.refPlayCount === 0 && !state.refListenedToEnd) {
          state.refPlayed = false;
          el.btnToPractice.disabled = true;
        }
        resetRefPlayUI();
        el.refAudioStatus.textContent = msg;
        el.refAudioStatus.classList.add('is-error');
      }
    });
  }

  function startPracticePhase() {
    state.phase = 'practice';
    state.practiceOrder = Data.PRACTICE_CONDITIONS.slice();
    state.practiceResults = [];
    state.trialIndex = 0;
    startTrial();
  }

  function showPracticeDoneScreen(wasSkipped) {
    if (wasSkipped) {
      el.practiceDoneHeading.textContent = '本番をはじめます';
      el.practiceDoneLead.textContent = '練習をスキップしました。ここから本番（全14回）をはじめます。';
    } else {
      el.practiceDoneHeading.textContent = '練習はおわりです';
      el.practiceDoneLead.textContent = 'ここから本番（全14回）をはじめます。';
    }
    showScreen('practiceDone');
  }

  /* ==================== 4 & 5. 試行画面 ==================== */
  function buildTrialOptions() {
    el.trialOptions.innerHTML = '';
    Data.PRIMARY_OPTIONS.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.setAttribute('data-value', opt.value);
      btn.disabled = true;

      var radio = document.createElement('span');
      radio.className = 'choice-radio';
      radio.setAttribute('aria-hidden', 'true');

      var label = document.createElement('span');
      label.textContent = opt.label;

      btn.appendChild(radio);
      btn.appendChild(label);
      btn.addEventListener('click', function () {
        selectPrimaryAnswer(opt.value);
      });

      el.trialOptions.appendChild(btn);
    });

    el.trialSubOptions.innerHTML = '';
    Data.SUB_OPTIONS.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.setAttribute('data-value', opt.value);
      btn.disabled = true;

      var radio = document.createElement('span');
      radio.className = 'choice-radio';
      radio.setAttribute('aria-hidden', 'true');

      var label = document.createElement('span');
      label.textContent = opt.label;

      btn.appendChild(radio);
      btn.appendChild(label);
      btn.addEventListener('click', function () {
        selectSubAnswer(opt.value);
      });

      el.trialSubOptions.appendChild(btn);
    });
  }

  function getCurrentCondition() {
    if (state.phase === 'practice') {
      return state.practiceOrder[state.trialIndex];
    }
    return state.mainOrder[state.trialIndex];
  }

  function requiresSubQuestion(q1) {
    return q1 === 'front' || q1 === 'back';
  }

  function updateTrialNextEnabled() {
    if (audio.isPlaying || !state.currentListenedOnce || !state.currentAnswer) {
      el.btnTrialNext.disabled = true;
      return;
    }
    if (requiresSubQuestion(state.currentAnswer)) {
      // 「前に置かれている感じ」「後ろに置かれている感じ」の場合は副質問の選択を必須とする
      el.btnTrialNext.disabled = !state.currentSubAnswer;
      return;
    }
    // 「置き方の違いは感じなかった」「わからない」の場合は副質問を出さずそのまま進行可能
    el.btnTrialNext.disabled = false;
  }

  function clearSubSelectionUI() {
    state.currentSubAnswer = null;
    var subBtns = el.trialSubOptions.querySelectorAll('.choice-btn');
    subBtns.forEach(function (b) {
      b.classList.remove('is-selected');
      b.setAttribute('aria-checked', 'false');
    });
  }

  function startTrial() {
    var total = (state.phase === 'practice') ? state.practiceOrder.length : state.mainOrder.length;
    var num = state.trialIndex + 1;

    state.currentPlayCount = 0;
    state.currentListenedOnce = false;
    state.currentAnswer = null;
    state.currentSubAnswer = null;

    if (state.phase === 'practice') {
      el.trialPhaseBadge.textContent = '練習';
      el.trialPhaseBadge.classList.remove('is-main');
      el.btnSkipPractice.hidden = false;
      el.trialPhaseNote.textContent = '前半でパターンをつかんで、後半のスネアに注目してください（練習はスキップも可能です）。';
    } else {
      el.trialPhaseBadge.textContent = '本番';
      el.trialPhaseBadge.classList.add('is-main');
      el.btnSkipPractice.hidden = true;
      el.trialPhaseNote.textContent = '前半でパターンをつかんで、後半のスネアに注目してください。聴こえたままの感覚でお答えください。';
    }

    el.trialHeading.textContent = num + ' / ' + total;
    el.btnTrialPlay.disabled = false;
    el.btnTrialPlay.classList.remove('is-playing');
    var icon = el.btnTrialPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '▶';
    el.btnTrialPlayLabel.textContent = '音を再生する';
    el.trialAudioProgress.style.width = '0%';
    el.trialAudioStatus.classList.remove('is-error');
    el.trialAudioStatus.textContent = 'まず音を最後まで聴いてください（約8秒）。';
    el.trialPlayCount.textContent = '再生回数：0回';

    el.trialQuestionArea.classList.add('is-locked');
    el.trialLockHint.textContent = '音を最後まで聴くと回答できるようになります。1回最後まで聴いたあとは何度でも聴き直せます。';

    var primaryBtns = el.trialOptions.querySelectorAll('.choice-btn');
    primaryBtns.forEach(function (b) {
      b.disabled = true;
      b.classList.remove('is-selected');
      b.setAttribute('aria-checked', 'false');
    });

    clearSubSelectionUI();
    var subBtns = el.trialSubOptions.querySelectorAll('.choice-btn');
    subBtns.forEach(function (b) {
      b.disabled = true;
    });
    el.trialSubArea.hidden = true;
    el.trialComment.value = '';
    el.trialComment.disabled = true;

    el.btnTrialNext.disabled = true;
    if (state.phase === 'practice' && num === total) {
      el.btnTrialNext.textContent = '決定して練習をおわる';
    } else if (state.phase === 'main' && num === total) {
      el.btnTrialNext.textContent = '決定して最後の質問へ';
    } else {
      el.btnTrialNext.textContent = '決定して次へ';
    }

    showScreen('trial');

    // 現在試行と次試行の刺激を先読みキャッシュ
    var order = (state.phase === 'practice') ? state.practiceOrder : state.mainOrder;
    var preloadUrls = [];
    var curCond = order[state.trialIndex];
    var nextCond = order[state.trialIndex + 1];
    if (curCond && Data.STIMULI[curCond]) preloadUrls.push(Data.STIMULI[curCond].path);
    if (nextCond && Data.STIMULI[nextCond]) preloadUrls.push(Data.STIMULI[nextCond].path);
    if (preloadUrls.length > 0) {
      audio.preload(preloadUrls);
    }
  }

  function handleTrialPlayClick() {
    if (audio.isPlaying) {
      return;
    }

    var cond = getCurrentCondition();
    var stim = Data.STIMULI[cond];

    el.btnTrialPlay.disabled = true;
    el.btnTrialPlay.classList.add('is-playing');
    var icon = el.btnTrialPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '♪';
    el.btnTrialPlayLabel.textContent = '再生中…';
    el.trialAudioProgress.style.width = '0%';
    el.trialAudioStatus.classList.remove('is-error');
    el.trialAudioStatus.textContent = '再生中です。最後まで聴いてください…';
    el.btnTrialNext.disabled = true;

    var countedThisPlay = false;

    function rollbackIncompletePlay() {
      if (countedThisPlay) {
        countedThisPlay = false;
        state.currentPlayCount = Math.max(0, state.currentPlayCount - 1);
        el.trialPlayCount.textContent = '再生回数：' + state.currentPlayCount + '回';
      }
    }

    audio.play({
      url: stim.path,
      durationSec: stim.durationSec,
      onStart: function () {
        if (!countedThisPlay) {
          countedThisPlay = true;
          state.currentPlayCount += 1;
          el.trialPlayCount.textContent = '再生回数：' + state.currentPlayCount + '回';
        }
      },
      onProgress: function (ratio) {
        el.trialAudioProgress.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        el.trialAudioStatus.textContent = '別方式に切り替えて再生しています…';
      },
      onEnded: function () {
        if (!countedThisPlay) {
          countedThisPlay = true;
          state.currentPlayCount += 1;
          el.trialPlayCount.textContent = '再生回数：' + state.currentPlayCount + '回';
        }
        state.currentListenedOnce = true;

        el.btnTrialPlay.disabled = false;
        el.btnTrialPlay.classList.remove('is-playing');
        if (icon) icon.textContent = '▶';
        el.btnTrialPlayLabel.textContent = 'もう一度聴く';
        el.trialAudioStatus.textContent = '再生が終わりました。下の質問に答えるか、もう一度聴けます。';

        unlockTrialChoices();
      },
      onStop: function () {
        // 画面切替やタブ非表示等で途中中断された未完再生をロールバックする
        rollbackIncompletePlay();
      },
      onError: function (msg) {
        rollbackIncompletePlay();
        el.btnTrialPlay.disabled = false;
        el.btnTrialPlay.classList.remove('is-playing');
        if (icon) icon.textContent = '▶';
        el.btnTrialPlayLabel.textContent = state.currentPlayCount > 0 ? 'もう一度聴く' : '音を再生する';
        el.trialAudioProgress.style.width = '0%';
        el.trialAudioStatus.textContent = msg;
        el.trialAudioStatus.classList.add('is-error');
        updateTrialNextEnabled();
      }
    });
  }

  function unlockTrialChoices() {
    el.trialQuestionArea.classList.remove('is-locked');
    el.trialLockHint.textContent = '当てはまるものを1つ選んでください。';
    var primaryBtns = el.trialOptions.querySelectorAll('.choice-btn');
    primaryBtns.forEach(function (b) {
      b.disabled = false;
    });
    var subBtns = el.trialSubOptions.querySelectorAll('.choice-btn');
    subBtns.forEach(function (b) {
      b.disabled = false;
    });
    el.trialComment.disabled = false;
    updateTrialNextEnabled();
  }

  function selectPrimaryAnswer(val) {
    if (!state.currentListenedOnce) return;
    state.currentAnswer = val;

    var primaryBtns = el.trialOptions.querySelectorAll('.choice-btn');
    primaryBtns.forEach(function (b) {
      var selected = (b.getAttribute('data-value') === val);
      b.classList.toggle('is-selected', selected);
      b.setAttribute('aria-checked', selected ? 'true' : 'false');
    });

    if (requiresSubQuestion(val)) {
      // 現行スペース版C2仕様：「前に置かれている感じ／後ろに置かれている感じ」の時だけ副質問・自由記述を表示する
      el.trialSubArea.hidden = false;
      el.trialSubHint.textContent = '当てはまるものを1つ選んでください。';
    } else {
      // 「置き方の違いは感じなかった」「わからない」を選んだ場合は副質問・自由記述を非表示にし、選択・入力をクリアする
      el.trialSubArea.hidden = true;
      clearSubSelectionUI();
      el.trialComment.value = '';
    }

    updateTrialNextEnabled();
  }

  function selectSubAnswer(val) {
    if (!state.currentListenedOnce || !requiresSubQuestion(state.currentAnswer)) return;

    state.currentSubAnswer = val;
    var subBtns = el.trialSubOptions.querySelectorAll('.choice-btn');
    subBtns.forEach(function (b) {
      var selected = (b.getAttribute('data-value') === val);
      b.classList.toggle('is-selected', selected);
      b.setAttribute('aria-checked', selected ? 'true' : 'false');
    });

    updateTrialNextEnabled();
  }

  function handleTrialNextClick() {
    if (state.screen !== 'trial' || audio.isPlaying || !state.currentListenedOnce || !state.currentAnswer) return;
    var hasDirection = requiresSubQuestion(state.currentAnswer);
    if (hasDirection && !state.currentSubAnswer) {
      return;
    }

    // 二重クリックによる重複記録を防止
    state.currentListenedOnce = false;
    el.btnTrialNext.disabled = true;

    audio.stop();
    var cond = getCurrentCondition();
    var stim = Data.STIMULI[cond];

    var subVal = hasDirection ? state.currentSubAnswer : null;
    var commentText = hasDirection ? String(el.trialComment.value || '').trim() : '';

    // 現行スペース版C2と完全一致するレコード形式
    var record = {
      trial: state.trialIndex + 1,
      stimulusFile: stim.stimulusFile,
      condition: stim.condition,
      playCount: state.currentPlayCount,
      q1: state.currentAnswer,
      q1Label: findOptionLabel(Data.PRIMARY_OPTIONS, state.currentAnswer),
      q2: subVal,
      q2Label: hasDirection ? findOptionLabel(Data.SUB_OPTIONS, subVal) : null,
      freeText: commentText
    };

    if (state.phase === 'practice') {
      state.practiceResults.push(record);
      if (state.trialIndex + 1 < state.practiceOrder.length) {
        state.trialIndex += 1;
        startTrial();
      } else {
        showPracticeDoneScreen(false);
      }
    } else {
      state.mainResults.push(record);
      if (state.trialIndex + 1 < state.mainOrder.length) {
        state.trialIndex += 1;
        startTrial();
      } else {
        showScreen('demographics');
      }
    }
  }

  /* ==================== 6. 属性質問 ==================== */
  function buildDemographicChips(container, name, options) {
    container.innerHTML = '';
    options.forEach(function (opt) {
      var label = document.createElement('label');
      label.className = 'chip-option';

      var input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = opt.value;
      input.addEventListener('change', updateDemographicsSubmitEnabled);

      var span = document.createElement('span');
      span.textContent = opt.label;

      label.appendChild(input);
      label.appendChild(span);
      container.appendChild(label);
    });
  }

  function isDemographicsValid() {
    return !!(
      el.demographicsForm.querySelector('input[name="age"]:checked') &&
      el.demographicsForm.querySelector('input[name="musicExperience"]:checked') &&
      el.demographicsForm.querySelector('input[name="absolutePitch"]:checked')
    );
  }

  function updateDemographicsSubmitEnabled() {
    if (state.isSubmitting || state.hasSubmitted) return;
    el.btnSubmitResults.disabled = !isDemographicsValid();
  }

  function readDemographics() {
    var ageInput = el.demographicsForm.querySelector('input[name="age"]:checked');
    var musicInput = el.demographicsForm.querySelector('input[name="musicExperience"]:checked');
    var pitchInput = el.demographicsForm.querySelector('input[name="absolutePitch"]:checked');

    var ageVal = ageInput ? ageInput.value : null;
    var musicVal = musicInput ? musicInput.value : null;
    var pitchVal = pitchInput ? pitchInput.value : null;

    return {
      age: ageVal,
      ageLabel: findOptionLabel(Data.DEMOGRAPHICS_OPTIONS.age, ageVal),
      musicExperience: musicVal,
      musicExperienceLabel: findOptionLabel(Data.DEMOGRAPHICS_OPTIONS.musicExperience, musicVal),
      absolutePitch: pitchVal,
      absolutePitchLabel: findOptionLabel(Data.DEMOGRAPHICS_OPTIONS.absolutePitch, pitchVal)
    };
  }

  /* ==================== 7. 結果JSON構築 & 送信 ==================== */
  function encodeResultCode(obj) {
    var json = JSON.stringify(obj);
    if (typeof TextEncoder !== 'undefined') {
      var bytes = new TextEncoder().encode(json);
      var bin = '';
      var chunk = 0x8000;
      for (var i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      return btoa(bin);
    }
    return btoa(unescape(encodeURIComponent(json)));
  }

  // 現行スペース版C2と完全一致する結果JSON形式
  function buildResultObject() {
    state.completedAt = new Date().toISOString();
    var demo = readDemographics();

    return {
      format: 'phrase-shift-perception-experiment/v1',
      experiment: 'ズレの知覚実験 C2（公開版）',
      sessionId: state.sessionId,
      startedAt: state.startedAt || state.completedAt,
      completedAt: state.completedAt,
      volume: audio.getVolume(),
      demographics: demo,
      practiceTrials: state.practiceResults,
      trials: state.mainResults
    };
  }

  function postResultToForm(resultObj, allowKeepalive) {
    var params = new URLSearchParams();
    params.append(ENTRY_EXPERIMENT_ID, EXPERIMENT_ID);
    params.append(ENTRY_SESSION_ID, resultObj.sessionId);
    params.append(ENTRY_RESULT_JSON, JSON.stringify(resultObj));
    var bodyStr = params.toString();

    // Fetch Standard の keepalive 累積 64 KiB 制限による失敗を防ぐため、
    // 大きいボディや再送信時は通常送信とし、keepalive 送信失敗時も通常送信へ自動フォールバックする
    var useKeepalive = (allowKeepalive !== false) && (bodyStr.length <= 28000);

    function sendFetch(withKeepalive) {
      return fetch(FORM_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: withKeepalive,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
        },
        body: bodyStr
      });
    }

    if (useKeepalive) {
      return sendFetch(true).catch(function () {
        return sendFetch(false);
      });
    }
    return sendFetch(false);
  }

  /**
   * 通信ハング時に完了画面（予備の結果コード）へ必ず到達できるようUIタイムアウトを設ける。
   * fetch 自体は中断せず継続させ、遅延解決した場合は完了画面を成功状態へ更新する。
   */
  function submitWithUiTimeout(resultObj, timeoutMs, onLateSuccess, allowKeepalive) {
    var settled = false;
    var fetchPromise;
    try {
      fetchPromise = postResultToForm(resultObj, allowKeepalive);
    } catch (err) {
      return Promise.resolve('error');
    }

    return new Promise(function (resolve) {
      var timer = setTimeout(function () {
        if (!settled) {
          settled = true;
          resolve('timeout');
        }
      }, timeoutMs);

      fetchPromise.then(
        function () {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve('ok');
          } else if (typeof onLateSuccess === 'function') {
            onLateSuccess();
          }
        },
        function () {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve('error');
          }
        }
      );
    });
  }

  function handleDemographicsSubmit(evt) {
    evt.preventDefault();
    if (state.isSubmitting || state.hasSubmitted || !isDemographicsValid()) return;

    state.isSubmitting = true;
    el.btnSubmitResults.disabled = true;
    el.btnSubmitResults.textContent = '送信中…';
    el.submitStatusMsg.textContent = '結果を送信しています…';

    var resultObj = buildResultObject();
    state.finalResult = resultObj;
    // 予備の結果コードは現行スペース版C2と同じく結果JSONのUTF-8 Base64文字列とする
    try {
      state.resultCode = encodeResultCode(resultObj);
    } catch (err) {
      state.resultCode = '';
    }

    submitWithUiTimeout(resultObj, 6000, function () {
      state.hasSubmitted = true;
      if (state.screen === 'complete') {
        updateCompleteBanner('ok');
      }
    }).then(function (status) {
      state.isSubmitting = false;
      if (status === 'ok') {
        state.hasSubmitted = true;
      }
      renderCompleteScreen(status);
    });
  }

  /* ==================== 8. 完了画面 ==================== */
  function updateCompleteBanner(status) {
    if (status === 'ok') {
      el.completeBanner.classList.remove('is-warn');
      el.completeBanner.classList.add('is-success');
      el.completeHeading.textContent = 'ご協力ありがとうございました';
      el.completeMessage.textContent =
        '結果は自動で送信されました。このままページを閉じて終了していただいて構いません。';
      el.retrySubmitBox.hidden = true;
    } else if (status === 'timeout') {
      el.completeBanner.classList.remove('is-success');
      el.completeBanner.classList.add('is-warn');
      el.completeHeading.textContent = '実験は完了しました（送信の確認をお願いします）';
      el.completeMessage.textContent =
        '送信に時間がかかっています。念のため下の「結果を再送信する」を押すか、結果コードをコピーしてお送りください。';
      el.retrySubmitBox.hidden = false;
      el.btnRetrySubmit.disabled = false;
    } else {
      el.completeBanner.classList.remove('is-success');
      el.completeBanner.classList.add('is-warn');
      el.completeHeading.textContent = '実験は完了しました（送信の確認をお願いします）';
      el.completeMessage.textContent =
        '回答は完了していますが、自動送信時に通信エラーが発生しました。下のボタンから再送信するか、結果コードをお送りください。';
      el.retrySubmitBox.hidden = false;
      el.btnRetrySubmit.disabled = false;
    }
  }

  function renderCompleteScreen(status) {
    el.resultCodeDisplay.textContent = state.resultCode || '（コード生成エラー：セッションIDをお伝えください）';
    el.completeSessionId.textContent = state.sessionId;

    var mailSubject = encodeURIComponent('ズレの知覚実験の結果');
    var mailBody = encodeURIComponent(
      'ズレの知覚実験の結果コードを送ります。\n' +
      'セッションID：' + state.sessionId + '\n\n' +
      '【コピーした結果コードを下に貼り付けてください】\n\n'
    );
    el.btnMailtoCode.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + mailSubject + '&body=' + mailBody;

    updateCompleteBanner(status);
    showScreen('complete');
  }

  function handleRetrySubmit() {
    if (!state.finalResult || state.isSubmitting || state.hasSubmitted) return;
    state.isSubmitting = true;
    el.btnRetrySubmit.disabled = true;
    el.retryStatusMsg.classList.remove('is-error');
    el.retryStatusMsg.textContent = '再送信しています…';

    submitWithUiTimeout(state.finalResult, 6000, function () {
      state.hasSubmitted = true;
      if (state.screen === 'complete') {
        el.retryStatusMsg.textContent = '';
        updateCompleteBanner('ok');
      }
    }, false).then(function (status) {
      state.isSubmitting = false;
      if (status === 'ok') {
        state.hasSubmitted = true;
        el.retryStatusMsg.textContent = '';
        updateCompleteBanner('ok');
      } else if (!state.hasSubmitted) {
        el.btnRetrySubmit.disabled = false;
        el.retryStatusMsg.textContent =
          '再送信でも通信を確認できませんでした。下の結果コードをコピーしてお送りください。';
        el.retryStatusMsg.classList.add('is-error');
      }
    });
  }

  function handleCopyCode() {
    var code = state.resultCode;
    if (!code) return;

    function onSuccess() {
      el.copyFeedback.textContent = '結果コードをコピーしました。';
    }

    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = code;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        onSuccess();
      } catch (e) {
        el.copyFeedback.textContent = '自動コピーできませんでした。コードを選択してコピーしてください。';
      }
      document.body.removeChild(ta);
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(code).then(onSuccess, fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function handleDownloadCode() {
    var code = state.resultCode;
    if (!code) return;
    try {
      var blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'c2-experiment-result-' + state.sessionId + '.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1500);
      el.copyFeedback.textContent = '結果コードをファイルで保存しました。';
    } catch (e) {
      el.copyFeedback.textContent = 'ファイル保存に失敗しました。「結果コードをコピー」をご利用ください。';
    }
  }

  /* ==================== 初期化 ==================== */
  function init() {
    buildTrialOptions();
    buildDemographicChips(el.demoAgeOptions, 'age', Data.DEMOGRAPHICS_OPTIONS.age);
    buildDemographicChips(el.demoMusicOptions, 'musicExperience', Data.DEMOGRAPHICS_OPTIONS.musicExperience);
    buildDemographicChips(el.demoPitchOptions, 'absolutePitch', Data.DEMOGRAPHICS_OPTIONS.absolutePitch);

    el.btnStartExperiment.disabled = !el.consentCheckbox.checked;
    el.consentCheckbox.addEventListener('change', function () {
      el.btnStartExperiment.disabled = !el.consentCheckbox.checked;
    });

    el.btnStartExperiment.addEventListener('click', function () {
      if (!el.consentCheckbox.checked) return;
      if (!state.startedAt) {
        state.startedAt = new Date().toISOString();
      }
      showScreen('volume');
    });

    // 音量確認
    el.volumeSlider.addEventListener('input', function () {
      var pct = parseInt(el.volumeSlider.value, 10);
      el.volumeValueDisplay.textContent = pct + '%';
      audio.setVolume(pct / 100);
    });
    audio.setVolume(parseInt(el.volumeSlider.value, 10) / 100);

    el.btnVolumePlay.addEventListener('click', handleVolumePlayClick);
    el.btnVolumeBack.addEventListener('click', function () {
      showScreen('intro');
    });
    el.btnToRef.addEventListener('click', function () {
      showScreen('ref');
    });

    // 基準パターン提示（スキップ可）
    el.btnRefPlay.addEventListener('click', handleRefPlayToggle);
    el.btnSkipRef.addEventListener('click', function () {
      startPracticePhase();
    });
    el.btnToPractice.addEventListener('click', function () {
      startPracticePhase();
    });

    // 試行操作（練習スキップ可）
    el.btnSkipPractice.addEventListener('click', function () {
      if (state.phase !== 'practice') return;
      showPracticeDoneScreen(true);
    });
    el.btnTrialPlay.addEventListener('click', handleTrialPlayClick);
    el.btnTrialNext.addEventListener('click', handleTrialNextClick);

    // 本番開始
    el.btnStartMain.addEventListener('click', function () {
      state.phase = 'main';
      state.mainOrder = shuffleArray(Data.MAIN_CONDITIONS);
      state.mainResults = [];
      state.trialIndex = 0;
      startTrial();
    });

    // 属性質問・送信
    updateDemographicsSubmitEnabled();
    el.demographicsForm.addEventListener('submit', handleDemographicsSubmit);

    // 完了画面
    el.btnRetrySubmit.addEventListener('click', handleRetrySubmit);
    el.btnCopyCode.addEventListener('click', handleCopyCode);
    el.btnDownloadCode.addEventListener('click', handleDownloadCode);

    // ページ非表示時に再生が凍結しないよう安全停止
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && audio.isPlaying) {
        audio.stop();
        if (state.screen === 'volume') {
          resetVolumePlayUI();
          el.volumeAudioStatus.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
        } else if (state.screen === 'ref') {
          resetRefPlayUI();
          el.refAudioStatus.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
        } else if (state.screen === 'trial') {
          el.btnTrialPlay.disabled = false;
          el.btnTrialPlay.classList.remove('is-playing');
          var icon = el.btnTrialPlay.querySelector('.btn-icon');
          if (icon) icon.textContent = '▶';
          el.btnTrialPlayLabel.textContent = state.currentPlayCount > 0 ? 'もう一度聴く' : '音を再生する';
          el.trialAudioProgress.style.width = '0%';
          el.trialAudioStatus.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
          updateTrialNextEnabled();
        }
      }
    });
  }

  init();
})();
