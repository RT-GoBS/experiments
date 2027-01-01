(function () {
  'use strict';

  var FORM_ENDPOINT =
    'https://docs.google.com/forms/d/e/1FAIpQLSdLNP3pZSJ34yjSki08_Xe2bgQ_RXuyScKg6kBpjKsxUpqf0g/formResponse';
  var ENTRY_EXPERIMENT_ID = 'entry.127618428';
  var ENTRY_SESSION_ID = 'entry.249897736';
  var ENTRY_RESULT_JSON = 'entry.297860338';
  var CONTACT_EMAIL = 'gobs-experiments@muse.ai';

  var Data = window.D2Data;
  var D2Code = window.D2Code;
  var audio = new window.D2AudioEngine();

  var state = {
    screen: 'intro',
    sessionId: generateSessionId(),
    startedAt: null,
    completedAt: null,
    volumeChecked: false,
    activeIntroBtn: null,

    phase: 'practice', // 'practice' | 'main'
    practiceOrder: [],
    mainOrder: [],
    trialIndex: 0,
    currentPlayCount: 0,
    currentListenedOnce: false,
    currentAnswer: null,

    practiceResults: [],
    mainResults: [],

    finalResult: null,
    shortCode: '',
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
      trial: document.getElementById('screen-trial'),
      practiceDone: document.getElementById('screen-practice-done'),
      demographics: document.getElementById('screen-demographics'),
      complete: document.getElementById('screen-complete')
    },

    introExampleCards: document.getElementById('intro-example-cards'),
    introAudioStatus: document.getElementById('intro-audio-status'),
    consentCheckbox: document.getElementById('consent-checkbox'),
    btnStartExperiment: document.getElementById('btn-start-experiment'),

    btnVolumePlay: document.getElementById('btn-volume-play'),
    btnVolumePlayLabel: document.getElementById('btn-volume-play-label'),
    volumeAudioProgress: document.getElementById('volume-audio-progress'),
    volumeAudioStatus: document.getElementById('volume-audio-status'),
    volumeSlider: document.getElementById('volume-slider'),
    volumeValueDisplay: document.getElementById('volume-value-display'),
    btnVolumeBack: document.getElementById('btn-volume-back'),
    btnToPractice: document.getElementById('btn-to-practice'),

    trialPhaseBadge: document.getElementById('trial-phase-badge'),
    trialHeading: document.getElementById('trial-heading'),
    trialPhaseNote: document.getElementById('trial-phase-note'),
    btnTrialPlay: document.getElementById('btn-trial-play'),
    btnTrialPlayLabel: document.getElementById('btn-trial-play-label'),
    trialAudioProgress: document.getElementById('trial-audio-progress'),
    trialAudioStatus: document.getElementById('trial-audio-status'),
    trialPlayCount: document.getElementById('trial-play-count'),
    trialQuestionArea: document.getElementById('trial-question-area'),
    trialLockHint: document.getElementById('trial-lock-hint'),
    trialOptions: document.getElementById('trial-options'),
    btnTrialNext: document.getElementById('btn-trial-next'),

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
    shortCodeDisplay: document.getElementById('short-code-display'),
    btnCopyCode: document.getElementById('btn-copy-code'),
    btnMailtoCode: document.getElementById('btn-mailto-code'),
    copyFeedback: document.getElementById('copy-feedback'),
    completeSessionId: document.getElementById('complete-session-id')
  };

  function generateSessionId() {
    var chars = D2Code.B36;
    var out = '';
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint8Array(8);
      window.crypto.getRandomValues(arr);
      for (var i = 0; i < 8; i++) {
        out += chars.charAt(arr[i] % chars.length);
      }
    } else {
      for (var j = 0; j < 8; j++) {
        out += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    }
    return 'D2-' + out;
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

  function showScreen(name) {
    // 画面遷移時は必ず再生中の音を停止する
    audio.stop();
    clearIntroPlayingState();
    resetVolumePlayUI();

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

    if (state.screen === 'volume') {
      el.globalProgressLabel.textContent = 'ステップ：音量確認';
      el.globalProgressCount.textContent = '';
      el.globalProgressFill.style.width = '5%';
    } else if (state.screen === 'trial' && state.phase === 'practice') {
      el.globalProgressLabel.textContent = '練習';
      el.globalProgressCount.textContent = (state.trialIndex + 1) + ' / ' + state.practiceOrder.length;
      el.globalProgressFill.style.width = Math.round(((state.trialIndex + 1) / 22) * 100) + '%';
    } else if (state.screen === 'practiceDone') {
      el.globalProgressLabel.textContent = '練習完了';
      el.globalProgressCount.textContent = '次は本番（18問）';
      el.globalProgressFill.style.width = '14%';
    } else if (state.screen === 'trial' && state.phase === 'main') {
      el.globalProgressLabel.textContent = '本番';
      el.globalProgressCount.textContent = (state.trialIndex + 1) + ' / ' + state.mainOrder.length;
      var pct = Math.round(((3 + state.trialIndex + 1) / 22) * 100);
      el.globalProgressFill.style.width = pct + '%';
    } else if (state.screen === 'demographics') {
      el.globalProgressLabel.textContent = '最後の質問';
      el.globalProgressCount.textContent = 'あと少し';
      el.globalProgressFill.style.width = '96%';
    }
  }

  /* ==================== 1. 導入画面 ==================== */
  function buildIntroExamples() {
    el.introExampleCards.innerHTML = '';
    Data.INTRO_EXAMPLES.forEach(function (ex) {
      var card = document.createElement('div');
      card.className = 'example-card';
      card.setAttribute('data-example-id', ex.id);

      var body = document.createElement('div');
      body.className = 'example-card-body';

      var title = document.createElement('h4');
      title.className = 'example-card-title';
      title.textContent = ex.label;

      var desc = document.createElement('p');
      desc.className = 'example-card-desc';
      desc.textContent = ex.desc;

      body.appendChild(title);
      body.appendChild(desc);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-subtle btn-sm js-intro-audio';
      btn.setAttribute('data-audio-kind', 'example');
      btn.setAttribute('data-condition', ex.condition);
      btn.setAttribute('data-label', ex.label);
      btn.innerHTML = '<span class="btn-icon" aria-hidden="true">▶</span><span class="btn-text">例を聴く</span>';

      card.appendChild(body);
      card.appendChild(btn);
      el.introExampleCards.appendChild(card);
    });
  }

  function clearIntroPlayingState() {
    if (state.activeIntroBtn) {
      var prev = state.activeIntroBtn;
      prev.classList.remove('is-playing');
      var card = prev.closest('.example-card');
      if (card) card.classList.remove('is-playing');
      var icon = prev.querySelector('.btn-icon');
      var txt = prev.querySelector('.btn-text');
      if (icon) icon.textContent = '▶';
      if (txt) {
        if (prev.getAttribute('data-audio-kind') === 'example') {
          txt.textContent = '例を聴く';
        } else if (prev.getAttribute('data-audition-key') === 'noMiddle') {
          txt.textContent = '土台の音だけ聴く';
        } else {
          txt.textContent = '間の音だけ聴く';
        }
      }
      state.activeIntroBtn = null;
    }
  }

  function handleIntroAudioClick(btn) {
    var wasSame = (state.activeIntroBtn === btn && audio.isPlaying);
    audio.stop();
    clearIntroPlayingState();
    el.introAudioStatus.classList.remove('is-error');

    if (wasSame) {
      el.introAudioStatus.textContent = '再生を停止しました。';
      return;
    }

    var kind = btn.getAttribute('data-audio-kind');
    var url;
    var dur;
    var label;

    if (kind === 'example') {
      var cond = btn.getAttribute('data-condition');
      var stim = Data.STIMULI[cond];
      url = stim.path;
      dur = stim.durationSec;
      label = '例「' + btn.getAttribute('data-label') + '」';
    } else {
      var key = btn.getAttribute('data-audition-key');
      var aud = Data.AUDITION[key];
      url = aud.path;
      dur = aud.durationSec;
      label = (key === 'noMiddle') ? '土台の音だけ' : '間の音だけ';
    }

    state.activeIntroBtn = btn;
    btn.classList.add('is-playing');
    var card = btn.closest('.example-card');
    if (card) card.classList.add('is-playing');
    var icon = btn.querySelector('.btn-icon');
    var txt = btn.querySelector('.btn-text');
    if (icon) icon.textContent = '■';
    if (txt) txt.textContent = '停止';
    el.introAudioStatus.textContent = label + 'を再生しています…';

    audio.play({
      url: url,
      durationSec: dur,
      onStart: function () {
        el.introAudioStatus.textContent = label + 'を再生中…';
      },
      onFallback: function () {
        el.introAudioStatus.textContent = label + 'を別方式で再生しています…';
      },
      onEnded: function () {
        clearIntroPlayingState();
        el.introAudioStatus.textContent = label + 'の再生が終わりました。';
      },
      onError: function (msg) {
        clearIntroPlayingState();
        el.introAudioStatus.textContent = msg;
        el.introAudioStatus.classList.add('is-error');
      }
    });
  }

  /* ==================== 2. 音量確認画面 ==================== */
  function resetVolumePlayUI() {
    el.btnVolumePlay.classList.remove('is-playing');
    var icon = el.btnVolumePlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '▶';
    el.btnVolumePlayLabel.textContent = state.volumeChecked ? 'もう一度テスト音を再生する' : 'テスト音を再生する';
    el.volumeAudioProgress.style.width = '0%';
  }

  function handleVolumePlayClick() {
    if (audio.isPlaying) {
      audio.stop();
      resetVolumePlayUI();
      el.volumeAudioStatus.textContent = '再生を停止しました。';
      return;
    }

    var testStim = Data.STIMULI[Data.VOLUME_TEST_CONDITION];
    el.volumeAudioStatus.classList.remove('is-error');
    el.btnVolumePlay.classList.add('is-playing');
    var icon = el.btnVolumePlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '■';
    el.btnVolumePlayLabel.textContent = '再生を止める';
    el.volumeAudioStatus.textContent = 'テスト音を再生中… 聴きやすい音量に調整してください。';

    audio.play({
      url: testStim.path,
      durationSec: testStim.durationSec,
      onStart: function () {
        // 再生が始まったら練習へ進めるようにアンロック
        state.volumeChecked = true;
        el.btnToPractice.disabled = false;
        // 練習用音源の事前キャッシュ
        audio.preload([Data.STIMULI.S2.path, Data.STIMULI.S6.path]);
      },
      onProgress: function (ratio) {
        el.volumeAudioProgress.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        el.volumeAudioStatus.textContent = 'テスト音を別方式で再生しています…';
      },
      onEnded: function () {
        state.volumeChecked = true;
        el.btnToPractice.disabled = false;
        resetVolumePlayUI();
        el.volumeAudioStatus.textContent = 'テスト音の再生が終わりました。音量が大丈夫であれば練習へお進みください。';
      },
      onError: function (msg) {
        resetVolumePlayUI();
        el.volumeAudioStatus.textContent = msg;
        el.volumeAudioStatus.classList.add('is-error');
      }
    });
  }

  /* ==================== 3 & 4. 試行画面 ==================== */
  function buildTrialOptions() {
    el.trialOptions.innerHTML = '';
    Data.ANSWER_OPTIONS.forEach(function (opt) {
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
      label.textContent = opt.fullLabel;

      btn.appendChild(radio);
      btn.appendChild(label);
      btn.addEventListener('click', function () {
        selectTrialAnswer(opt.value);
      });

      el.trialOptions.appendChild(btn);
    });
  }

  function getCurrentCondition() {
    if (state.phase === 'practice') {
      return state.practiceOrder[state.trialIndex];
    }
    return state.mainOrder[state.trialIndex];
  }

  function startTrial() {
    var total = (state.phase === 'practice') ? state.practiceOrder.length : state.mainOrder.length;
    var num = state.trialIndex + 1;

    state.currentPlayCount = 0;
    state.currentListenedOnce = false;
    state.currentAnswer = null;

    if (state.phase === 'practice') {
      el.trialPhaseBadge.textContent = '練習';
      el.trialPhaseBadge.classList.remove('is-main');
      el.trialPhaseNote.textContent = '練習問題は集計に含まれません。操作に慣れてください。';
    } else {
      el.trialPhaseBadge.textContent = '本番';
      el.trialPhaseBadge.classList.add('is-main');
      el.trialPhaseNote.textContent = '音を最後まで聴いてから、直感で位置を選んでください。';
    }

    el.trialHeading.textContent = num + ' / ' + total;
    el.btnTrialPlay.disabled = false;
    el.btnTrialPlay.classList.remove('is-playing');
    var icon = el.btnTrialPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '▶';
    el.btnTrialPlayLabel.textContent = '音を再生する';
    el.trialAudioProgress.style.width = '0%';
    el.trialAudioStatus.classList.remove('is-error');
    el.trialAudioStatus.textContent = 'まず音を最後まで聴いてください（4秒）。';
    el.trialPlayCount.textContent = '再生回数：0回';

    el.trialQuestionArea.classList.add('is-locked');
    el.trialLockHint.textContent = '音を最後まで聴くと回答できるようになります。何度でも聴き直せます。';

    var buttons = el.trialOptions.querySelectorAll('.choice-btn');
    buttons.forEach(function (b) {
      b.disabled = true;
      b.classList.remove('is-selected');
      b.setAttribute('aria-checked', 'false');
    });

    el.btnTrialNext.disabled = true;
    if (state.phase === 'practice' && num === total) {
      el.btnTrialNext.textContent = '決定して練習をおわる';
    } else if (state.phase === 'main' && num === total) {
      el.btnTrialNext.textContent = '決定して最後の質問へ';
    } else {
      el.btnTrialNext.textContent = '決定して次へ';
    }

    showScreen('trial');

    // 現在試行と次試行の刺激を先読みキャッシュ（本番1問目も含む）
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

    var countedThisPlay = false;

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
        el.trialAudioStatus.textContent = '再生が終わりました。回答を選ぶか、もう一度聴けます。';

        unlockTrialChoices();
      },
      onError: function (msg) {
        // 再生が完走せずエラー終了した場合、この試行回の未完カウントをロールバックする
        if (countedThisPlay) {
          countedThisPlay = false;
          state.currentPlayCount = Math.max(0, state.currentPlayCount - 1);
          el.trialPlayCount.textContent = '再生回数：' + state.currentPlayCount + '回';
        }
        el.btnTrialPlay.disabled = false;
        el.btnTrialPlay.classList.remove('is-playing');
        if (icon) icon.textContent = '▶';
        el.btnTrialPlayLabel.textContent = state.currentPlayCount > 0 ? 'もう一度聴く' : '音を再生する';
        el.trialAudioStatus.textContent = msg;
        el.trialAudioStatus.classList.add('is-error');
      }
    });
  }

  function unlockTrialChoices() {
    el.trialQuestionArea.classList.remove('is-locked');
    el.trialLockHint.textContent = '当てはまる位置を1つ選んでください。';
    var buttons = el.trialOptions.querySelectorAll('.choice-btn');
    buttons.forEach(function (b) {
      b.disabled = false;
    });
    if (state.currentAnswer) {
      el.btnTrialNext.disabled = false;
    }
  }

  function selectTrialAnswer(val) {
    if (!state.currentListenedOnce) return;
    state.currentAnswer = val;

    var buttons = el.trialOptions.querySelectorAll('.choice-btn');
    buttons.forEach(function (b) {
      var selected = (b.getAttribute('data-value') === val);
      b.classList.toggle('is-selected', selected);
      b.setAttribute('aria-checked', selected ? 'true' : 'false');
    });

    el.btnTrialNext.disabled = false;
  }

  function handleTrialNextClick() {
    if (state.screen !== 'trial' || !state.currentListenedOnce || !state.currentAnswer) return;

    // 最終試行等での二重クリックによる重複記録を防止
    state.currentListenedOnce = false;
    el.btnTrialNext.disabled = true;

    audio.stop();
    var cond = getCurrentCondition();
    var stim = Data.STIMULI[cond];

    var record = {
      trial: state.trialIndex + 1,
      stimulusFile: stim.stimulusFile,
      condition: stim.condition,
      context: stim.context,
      targetDesignMs: stim.targetDesignMs,
      targetRealizedMs: stim.targetRealizedMs,
      offbeatMs: stim.offbeatMs,
      deviationFromEvenMs: stim.deviationFromEvenMs,
      playCount: state.currentPlayCount,
      answer: state.currentAnswer,
      answerLabel: D2Code.ANSWER_LABELS[state.currentAnswer]
    };

    if (state.phase === 'practice') {
      state.practiceResults.push(record);
      if (state.trialIndex + 1 < state.practiceOrder.length) {
        state.trialIndex += 1;
        startTrial();
      } else {
        showScreen('practiceDone');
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

  /* ==================== 5. 属性質問 ==================== */
  function buildDemographicChips(container, name, options) {
    container.innerHTML = '';
    var list = options.concat([{ value: '', label: '回答しない' }]);
    list.forEach(function (opt) {
      var label = document.createElement('label');
      label.className = 'chip-option';

      var input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = opt.value;

      var span = document.createElement('span');
      span.textContent = opt.label;

      label.appendChild(input);
      label.appendChild(span);
      container.appendChild(label);
    });
  }

  function findLabel(options, value) {
    if (!value) return '未回答';
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === value) return options[i].label;
    }
    return '未回答';
  }

  function readDemographics() {
    var ageInput = el.demographicsForm.querySelector('input[name="age"]:checked');
    var musicInput = el.demographicsForm.querySelector('input[name="musicExperience"]:checked');
    var pitchInput = el.demographicsForm.querySelector('input[name="absolutePitch"]:checked');

    var ageVal = (ageInput && ageInput.value) ? ageInput.value : null;
    var musicVal = (musicInput && musicInput.value) ? musicInput.value : null;
    var pitchVal = (pitchInput && pitchInput.value) ? pitchInput.value : null;

    return {
      age: ageVal,
      ageLabel: findLabel(Data.DEMOGRAPHICS_OPTIONS.age, ageVal),
      musicExperience: musicVal,
      musicExperienceLabel: findLabel(Data.DEMOGRAPHICS_OPTIONS.musicExperience, musicVal),
      absolutePitch: pitchVal,
      absolutePitchLabel: findLabel(Data.DEMOGRAPHICS_OPTIONS.absolutePitch, pitchVal)
    };
  }

  /* ==================== 6. 結果JSON構築 & 送信 ==================== */
  function buildResultObject() {
    state.completedAt = new Date().toISOString();
    var demo = readDemographics();

    return {
      format: 'note-value-position-perception-experiment/v1',
      experiment: '音価の位置の知覚実験',
      experimentId: 'D2',
      sessionId: state.sessionId,
      startedAt: state.startedAt || state.completedAt,
      completedAt: state.completedAt,
      volume: audio.getVolume(),
      demographics: demo,
      practiceTrials: state.practiceResults,
      trials: state.mainResults
    };
  }

  function postResultToForm(resultObj) {
    var params = new URLSearchParams();
    params.append(ENTRY_EXPERIMENT_ID, 'D2');
    params.append(ENTRY_SESSION_ID, resultObj.sessionId);
    params.append(ENTRY_RESULT_JSON, JSON.stringify(resultObj));

    return fetch(FORM_ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
      },
      body: params.toString()
    });
  }

  /**
   * 通信ハング時に完了画面（予備の結果コード）へ必ず到達できるようUIタイムアウトを設ける。
   * fetch 自体は中断せず継続させ、遅延解決した場合は完了画面を成功状態へ更新する。
   */
  function submitWithUiTimeout(resultObj, timeoutMs, onLateSuccess) {
    var settled = false;
    var fetchPromise = postResultToForm(resultObj);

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
    if (state.isSubmitting || state.hasSubmitted) return;

    state.isSubmitting = true;
    el.btnSubmitResults.disabled = true;
    el.btnSubmitResults.textContent = '送信中…';
    el.submitStatusMsg.textContent = '結果を送信しています…';

    var resultObj = buildResultObject();
    state.finalResult = resultObj;
    try {
      state.shortCode = D2Code.encodeShort(resultObj);
    } catch (e) {
      state.shortCode = '';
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

  /* ==================== 7. 完了画面 ==================== */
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
    el.shortCodeDisplay.textContent = state.shortCode || '（コード生成エラー：セッションIDをお伝えください）';
    el.completeSessionId.textContent = state.sessionId;

    var mailSubject = encodeURIComponent('知覚実験D2の結果');
    var mailBody = encodeURIComponent(
      '知覚実験D2の結果コードを送ります。\n\n' + (state.shortCode || state.sessionId) + '\n'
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
    }).then(function (status) {
      state.isSubmitting = false;
      if (status === 'ok') {
        state.hasSubmitted = true;
        el.retryStatusMsg.textContent = '';
        updateCompleteBanner('ok');
      } else {
        el.btnRetrySubmit.disabled = false;
        el.retryStatusMsg.textContent =
          '再送信でも通信を確認できませんでした。下の結果コードをコピーしてお送りください。';
        el.retryStatusMsg.classList.add('is-error');
      }
    });
  }

  function handleCopyCode() {
    var code = state.shortCode;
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

  /* ==================== 初期化 ==================== */
  function init() {
    buildIntroExamples();
    buildTrialOptions();
    buildDemographicChips(el.demoAgeOptions, 'age', Data.DEMOGRAPHICS_OPTIONS.age);
    buildDemographicChips(el.demoMusicOptions, 'musicExperience', Data.DEMOGRAPHICS_OPTIONS.musicExperience);
    buildDemographicChips(el.demoPitchOptions, 'absolutePitch', Data.DEMOGRAPHICS_OPTIONS.absolutePitch);

    // 導入画面の例・音色確認ボタン（イベント委譲）
    el.screens.intro.addEventListener('click', function (evt) {
      var target = evt.target && evt.target.nodeType === 1 ? evt.target : (evt.target && evt.target.parentElement);
      var btn = target && typeof target.closest === 'function' ? target.closest('.js-intro-audio') : null;
      if (btn) {
        handleIntroAudioClick(btn);
      }
    });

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
    el.btnToPractice.addEventListener('click', function () {
      state.phase = 'practice';
      state.practiceOrder = Data.PRACTICE_CONDITIONS.slice();
      state.practiceResults = [];
      state.trialIndex = 0;
      startTrial();
    });

    // 試行操作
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
    el.demographicsForm.addEventListener('submit', handleDemographicsSubmit);

    // 完了画面
    el.btnRetrySubmit.addEventListener('click', handleRetrySubmit);
    el.btnCopyCode.addEventListener('click', handleCopyCode);

    // ページ非表示時に再生が凍結しないよう安全停止
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && audio.isPlaying) {
        audio.stop();
        clearIntroPlayingState();
        if (state.screen === 'volume') {
          resetVolumePlayUI();
          el.volumeAudioStatus.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
        } else if (state.screen === 'trial') {
          el.btnTrialPlay.disabled = false;
          el.btnTrialPlay.classList.remove('is-playing');
          var icon = el.btnTrialPlay.querySelector('.btn-icon');
          if (icon) icon.textContent = '▶';
          el.btnTrialPlayLabel.textContent = state.currentPlayCount > 0 ? 'もう一度聴く' : '音を再生する';
          el.trialAudioProgress.style.width = '0%';
          el.trialAudioStatus.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
        }
      }
    });
  }

  init();
})();
