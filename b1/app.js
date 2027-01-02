(function () {
  'use strict';

  var FORM_ENDPOINT =
    'https://docs.google.com/forms/d/e/1FAIpQLSdLNP3pZSJ34yjSki08_Xe2bgQ_RXuyScKg6kBpjKsxUpqf0g/formResponse';
  var ENTRY_EXPERIMENT_ID = 'entry.127618428';
  var ENTRY_SESSION_ID = 'entry.249897736';
  var ENTRY_RESULT_JSON = 'entry.297860338';
  var EXPERIMENT_ID = 'B1';
  var CONTACT_EMAIL = 'gobs-experiments@muse.ai';

  var Data = window.B1Data;
  var audio = new window.B1AudioEngine();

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
    return 'B1-' + out;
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

  function duplicateAndShuffle(list, times) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      for (var k = 0; k < times; k++) {
        out.push(list[i]);
      }
    }
    return shuffleArray(out);
  }

  // フェーズ定義：第1部練習(1) → 第1部本番(6) → 第2部練習(1) → 第2部本番(18)
  var phases = [
    { key: 'p1practice', part: 1, practice: true, order: [Data.PART1_PRACTICE_STIMULUS] },
    { key: 'p1main', part: 1, practice: false, order: shuffleArray(Data.PART1_STIMULI) },
    { key: 'p2practice', part: 2, practice: true, order: [Data.PART2_PRACTICE_STIMULUS] },
    { key: 'p2main', part: 2, practice: false, order: duplicateAndShuffle(Data.PART2_STIMULI, 2) }
  ];

  var state = {
    screen: 'intro',
    sessionId: generateSessionId(),
    startedAt: null,
    completedAt: null,
    volumeChecked: false,

    phaseIdx: 0,
    trialIndex: 0,
    currentPlayed: false,
    trialPlaying: false,
    playCount: 0,
    trialSubmitted: false,

    records: {
      p1practice: [],
      p1main: [],
      p2practice: [],
      p2main: []
    },

    finalResult: null,
    resultCode: '',
    isSubmitting: false,
    hasSubmitted: false
  };

  var el = {
    stepLabel: document.getElementById('step-label'),
    progressBar: document.getElementById('progress-bar'),

    screens: {
      intro: document.getElementById('screen-intro'),
      volume: document.getElementById('screen-volume'),
      part1: document.getElementById('screen-part1'),
      part2: document.getElementById('screen-part2'),
      trial: document.getElementById('screen-trial'),
      demo: document.getElementById('screen-demo'),
      done: document.getElementById('screen-done')
    },

    btnStart: document.getElementById('btn-start'),

    btnVolPlay: document.getElementById('btn-vol-play'),
    btnVolPlayLabel: document.getElementById('btn-vol-play-label'),
    volAudioProgress: document.getElementById('vol-audio-progress'),
    volStatus: document.getElementById('vol-status'),
    volSlider: document.getElementById('vol-slider'),
    volValueDisplay: document.getElementById('vol-value-display'),
    btnVolNext: document.getElementById('btn-vol-next'),

    btnPart1Start: document.getElementById('btn-part1-start'),
    btnPart2Start: document.getElementById('btn-part2-start'),

    trialPhase: document.getElementById('trial-phase'),
    trialCount: document.getElementById('trial-count'),
    trialTitle: document.getElementById('trial-title'),
    trialHint: document.getElementById('trial-hint'),
    btnTrialPlay: document.getElementById('btn-trial-play'),
    btnTrialPlayLabel: document.getElementById('btn-trial-play-label'),
    trialAudioProgress: document.getElementById('trial-audio-progress'),
    trialStatus: document.getElementById('trial-status'),
    trialPlayCount: document.getElementById('trial-play-count'),
    trialQuestionArea: document.getElementById('trial-question-area'),
    trialForm: document.getElementById('trial-form'),
    q1Field: document.getElementById('q1-field'),
    q1Legend: document.getElementById('q1-legend'),
    q1Choices: document.getElementById('q1-choices'),
    q2Choices: document.getElementById('q2-choices'),
    btnTrialNext: document.getElementById('btn-trial-next'),
    btnPracticeSkip: document.getElementById('btn-practice-skip'),

    demoForm: document.getElementById('demo-form'),
    demoAgeChoices: document.getElementById('demo-age-choices'),
    demoMusicChoices: document.getElementById('demo-music-choices'),
    demoPitchChoices: document.getElementById('demo-pitch-choices'),
    btnDemoNext: document.getElementById('btn-demo-next'),
    submitStatusMsg: document.getElementById('submit-status-msg'),

    completeBanner: document.getElementById('complete-banner'),
    completeHeading: document.getElementById('complete-heading'),
    completeMessage: document.getElementById('complete-message'),
    retrySubmitBox: document.getElementById('retry-submit-box'),
    btnRetrySubmit: document.getElementById('btn-retry-submit'),
    retryStatusMsg: document.getElementById('retry-status-msg'),
    resultCode: document.getElementById('result-code'),
    btnCopy: document.getElementById('btn-copy'),
    btnDownload: document.getElementById('btn-download'),
    btnMailto: document.getElementById('btn-mailto'),
    copyFeedback: document.getElementById('copy-feedback'),
    completeSessionId: document.getElementById('complete-session-id'),

    toast: document.getElementById('toast')
  };

  var toastTimer = null;

  function findOptionLabel(options, value) {
    if (!value) return null;
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === value) return options[i].label;
    }
    return null;
  }

  function setProgress(pct, label) {
    el.progressBar.style.width = pct + '%';
    if (label) el.stepLabel.textContent = label;
  }

  function showToast(msg) {
    if (toastTimer !== null) {
      clearTimeout(toastTimer);
    }
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
      toastTimer = null;
    }, 2400);
  }

  function showScreen(name) {
    audio.stop();
    resetVolPlayUI(true);
    state.screen = name;
    Object.keys(el.screens).forEach(function (k) {
      el.screens[k].hidden = (k !== name);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function buildRadioChoices(container, name, options, onChange) {
    container.innerHTML = '';
    options.forEach(function (opt) {
      var label = document.createElement('label');
      label.className = 'choice';

      var box = document.createElement('span');
      box.className = 'box';

      var input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = opt.value;
      if (typeof onChange === 'function') {
        input.addEventListener('change', onChange);
      }

      var textWrap = document.createElement('span');
      textWrap.appendChild(document.createTextNode(opt.label));
      if (opt.sub) {
        var subSpan = document.createElement('span');
        subSpan.className = 'sub';
        subSpan.textContent = opt.sub;
        textWrap.appendChild(subSpan);
      }

      box.appendChild(input);
      box.appendChild(textWrap);
      label.appendChild(box);
      container.appendChild(label);
    });
  }

  /* ==================== 2. 音量確認 ==================== */
  function resetVolPlayUI(resetStatus) {
    el.btnVolPlay.classList.remove('is-playing');
    var icon = el.btnVolPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '▶';
    el.btnVolPlayLabel.textContent = state.volumeChecked ? 'もう一度テスト音を再生する' : 'テスト音を再生する';
    el.volAudioProgress.style.width = '0%';
    el.volStatus.classList.remove('is-playing');
    if (resetStatus) {
      el.volStatus.classList.remove('is-error');
      el.volStatus.textContent = state.volumeChecked
        ? 'テスト音が流れました。聞こえ方はいかがでしたか？'
        : 'ボタンを押すとテスト音が流れます（約6秒）';
    }
  }

  function handleVolPlayClick() {
    if (audio.isPlaying) {
      audio.stop();
      resetVolPlayUI(false);
      el.volStatus.textContent = '再生を停止しました。';
      return;
    }

    var testStim = Data.VOLUME_TEST_STIMULUS;
    el.volStatus.classList.remove('is-error');
    el.volStatus.classList.add('is-playing');
    el.btnVolPlay.classList.add('is-playing');
    var icon = el.btnVolPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '■';
    el.btnVolPlayLabel.textContent = '再生を止める';
    el.volStatus.textContent = '再生中です… 聞きやすい音量に調整してください';

    audio.play({
      url: testStim.path,
      durationSec: testStim.durationSec,
      onStart: function () {
        state.volumeChecked = true;
        el.btnVolNext.disabled = false;
        audio.preload([Data.PART1_PRACTICE_STIMULUS.path]);
      },
      onProgress: function (ratio) {
        el.volAudioProgress.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        el.volStatus.textContent = 'テスト音を別方式で再生しています…';
      },
      onEnded: function () {
        state.volumeChecked = true;
        el.btnVolNext.disabled = false;
        resetVolPlayUI(false);
        el.volStatus.textContent = 'テスト音が流れました。聞こえ方はいかがでしたか？';
      },
      onError: function (msg) {
        resetVolPlayUI(false);
        el.volStatus.textContent = msg;
        el.volStatus.classList.add('is-error');
      }
    });
  }

  /* ==================== 5. 試行画面（第1部・第2部 共通） ==================== */
  function currentPhase() {
    return phases[state.phaseIdx];
  }

  function currentStim() {
    return currentPhase().order[state.trialIndex];
  }

  function selectedAnswer() {
    var part = currentPhase().part;
    var scope = (part === 1) ? el.q1Choices : el.q2Choices;
    var checked = scope.querySelector('input[type="radio"]:checked');
    return checked ? checked.value : null;
  }

  function validateTrial() {
    el.btnTrialNext.disabled = !(state.currentPlayed && !state.trialPlaying && !!selectedAnswer());
  }

  function setTrialPlayButtonIdle() {
    el.btnTrialPlay.disabled = false;
    el.btnTrialPlay.classList.remove('is-playing');
    var icon = el.btnTrialPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = state.currentPlayed ? '↻' : '▶';
    el.btnTrialPlayLabel.textContent = state.currentPlayed ? 'もう一度聴く' : '音を再生する';
  }

  function restoreTrialAfterInterruption(statusMsg, isError) {
    state.trialPlaying = false;
    el.trialStatus.classList.remove('is-playing');
    el.trialStatus.classList.toggle('is-error', !!isError);
    el.trialStatus.textContent = statusMsg;
    el.trialAudioProgress.style.width = '0%';
    setTrialPlayButtonIdle();

    if (state.currentPlayed) {
      el.trialQuestionArea.classList.remove('is-locked');
      el.q1Field.disabled = false;
    } else {
      el.trialQuestionArea.classList.add('is-locked');
      el.q1Field.disabled = true;
    }
    validateTrial();
  }

  function loadTrial() {
    audio.stop();
    var ph = currentPhase();
    var stim = currentStim();
    var isPractice = ph.practice;
    var total = ph.order.length;
    var isLast = (state.trialIndex === total - 1);

    state.currentPlayed = false;
    state.trialPlaying = false;
    state.playCount = 0;
    state.trialSubmitted = false;

    el.trialPhase.textContent = (ph.part === 1 ? '第1部' : '第2部') + (isPractice ? '・練習' : '・本番');
    el.trialPhase.classList.toggle('is-main', !isPractice);
    el.trialCount.textContent = (state.trialIndex + 1) + ' / ' + total + (isPractice ? ' 回' : ' 試行');
    el.trialTitle.textContent = isPractice
      ? '練習'
      : ((ph.part === 1 ? '第1部 ' : '第2部 ') + '試行 ' + (state.trialIndex + 1));

    el.trialHint.textContent = (ph.part === 1)
      ? '再生ボタンを押すと音が流れます。最後まで聴いてから、拍のはっきりさをお答えください。音は何度でも聴き直せます。'
      : '再生ボタンを押すと音が流れます。前半で間隔をつかみ、後半の音の位置を前半と比べてお答えください。音は何度でも聴き直せます。';

    el.q1Legend.textContent = (ph.part === 1)
      ? '拍（音の位置）は、どれくらいはっきり感じられましたか？'
      : '後半の音は、前半の間隔と比べてどう感じましたか？';

    el.q1Choices.hidden = (ph.part !== 1);
    el.q2Choices.hidden = (ph.part !== 2);

    el.btnTrialNext.textContent = isPractice
      ? (isLast ? '練習を終えて本番へ進む' : '次の練習へ進む')
      : (isLast ? (ph.part === 1 ? '第1部を終える' : '回答を終える') : '次の音へ進む');
    el.btnPracticeSkip.hidden = !isPractice;

    el.trialForm.reset();
    el.trialQuestionArea.classList.add('is-locked');
    el.q1Field.disabled = true;
    el.btnTrialNext.disabled = true;

    el.trialAudioProgress.style.width = '0%';
    el.trialStatus.classList.remove('is-playing', 'is-error');
    el.trialStatus.textContent = 'まだ再生していません';
    el.trialPlayCount.textContent = '再生回数：0回';
    setTrialPlayButtonIdle();

    // 進捗バー（現行スペース版と同様の区間配分）
    var blockStart = 10;
    var blockSpan = 28;
    if (ph.key === 'p1main') {
      blockStart = 13;
      blockSpan = 25;
    } else if (ph.key === 'p2practice') {
      blockStart = 42;
      blockSpan = 3;
    } else if (ph.key === 'p2main') {
      blockStart = 45;
      blockSpan = 41;
    }
    var frac = state.trialIndex / total;
    setProgress(
      Math.round(blockStart + frac * blockSpan),
      (ph.part === 1 ? '第1部' : '第2部') + (isPractice ? '・練習' : ' ' + (state.trialIndex + 1) + ' / ' + total)
    );

    // 現在試行と次試行の刺激を先読み
    var preloadUrls = [stim.path];
    var nextStim = ph.order[state.trialIndex + 1];
    if (nextStim && nextStim.path) {
      preloadUrls.push(nextStim.path);
    }
    audio.preload(preloadUrls);
  }

  function handleTrialPlayClick() {
    if (state.trialPlaying || audio.isPlaying) {
      return;
    }

    var stim = currentStim();
    state.trialPlaying = true;
    el.btnTrialPlay.disabled = true;
    el.btnTrialPlay.classList.add('is-playing');
    var icon = el.btnTrialPlay.querySelector('.btn-icon');
    if (icon) icon.textContent = '♪';
    el.btnTrialPlayLabel.textContent = '再生中…';
    el.trialAudioProgress.style.width = '0%';
    el.trialStatus.classList.remove('is-error');
    el.trialStatus.classList.add('is-playing');
    el.trialStatus.textContent = '再生中です… 最後まで聴いてください';

    el.trialQuestionArea.classList.add('is-locked');
    el.q1Field.disabled = true;
    el.btnTrialNext.disabled = true;

    audio.play({
      url: stim.path,
      durationSec: stim.durationSec,
      onProgress: function (ratio) {
        el.trialAudioProgress.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        el.trialStatus.textContent = '別方式に切り替えて再生しています…';
      },
      onEnded: function () {
        state.trialPlaying = false;
        state.playCount += 1;
        state.currentPlayed = true;
        el.trialPlayCount.textContent = '再生回数：' + state.playCount + '回';
        el.trialStatus.classList.remove('is-playing', 'is-error');
        el.trialStatus.textContent =
          '再生が終わりました（' + state.playCount + '回聴きました）。下の質問にお答えください。もう一度聴くこともできます。';

        setTrialPlayButtonIdle();
        el.trialQuestionArea.classList.remove('is-locked');
        el.q1Field.disabled = false;
        validateTrial();
      },
      onError: function (msg) {
        restoreTrialAfterInterruption(msg, true);
      }
    });
  }

  function advancePhase() {
    state.phaseIdx += 1;
    state.trialIndex = 0;

    if (state.phaseIdx === 1) {
      showToast('練習は終わりです。第1部の本番をはじめます');
      showScreen('trial');
      loadTrial();
    } else if (state.phaseIdx === 2) {
      showScreen('part2');
      setProgress(41, '第2部');
    } else if (state.phaseIdx === 3) {
      showToast('練習は終わりです。第2部の本番をはじめます');
      showScreen('trial');
      loadTrial();
    } else {
      showScreen('demo');
      setProgress(90, '最後の質問');
    }
  }

  function handleTrialSubmit(evt) {
    evt.preventDefault();
    if (state.screen !== 'trial' || state.trialSubmitted) return;
    if (!state.currentPlayed || state.trialPlaying) return;

    var ans = selectedAnswer();
    if (!ans) return;

    state.trialSubmitted = true;
    el.btnTrialNext.disabled = true;
    audio.stop();

    var ph = currentPhase();
    var stim = currentStim();
    var rec;

    if (ph.part === 1) {
      rec = {
        trial: state.records[ph.key].length + 1,
        stimulusFile: stim.stimulusFile,
        condition: stim.condition,
        releaseMs: stim.releaseMs,
        playCount: state.playCount,
        rating: parseInt(ans, 10),
        ratingLabel: findOptionLabel(Data.PART1_OPTIONS, ans) || null
      };
    } else {
      var correctAns = Data.CORRECT_FOR_SHIFT[String(stim.shiftMs)];
      rec = {
        trial: state.records[ph.key].length + 1,
        stimulusFile: stim.stimulusFile,
        condition: stim.condition,
        releaseMs: stim.releaseMs,
        shiftMs: stim.shiftMs,
        playCount: state.playCount,
        answer: ans,
        answerLabel: findOptionLabel(Data.PART2_OPTIONS, ans) || null,
        correctAnswer: correctAns,
        correct: ans === 'unknown' ? null : (ans === correctAns)
      };
    }

    state.records[ph.key].push(rec);

    if (state.trialIndex < ph.order.length - 1) {
      state.trialIndex += 1;
      loadTrial();
    } else {
      advancePhase();
    }
  }

  /* ==================== 6. 属性質問 & 送信 ==================== */
  function demoValid() {
    return !!(
      el.demoForm.querySelector('input[name="age"]:checked') &&
      el.demoForm.querySelector('input[name="music"]:checked') &&
      el.demoForm.querySelector('input[name="pitch"]:checked')
    );
  }

  function updateDemoSubmitState() {
    el.btnDemoNext.disabled = !demoValid() || state.isSubmitting || state.hasSubmitted;
  }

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

  // 結果JSONの形式は現行スペース版 B1 と完全一致（キー・値コード・型を変えない）
  function buildResultObject() {
    var age = el.demoForm.querySelector('input[name="age"]:checked').value;
    var music = el.demoForm.querySelector('input[name="music"]:checked').value;
    var pitch = el.demoForm.querySelector('input[name="pitch"]:checked').value;
    state.completedAt = new Date().toISOString();

    return {
      format: 'release-clarity-perception-experiment/v1',
      experiment: 'リリース明瞭度の知覚実験（試用版）',
      sessionId: state.sessionId,
      startedAt: state.startedAt || state.completedAt,
      completedAt: state.completedAt,
      volume: audio.getVolume(),
      demographics: {
        age: age,
        ageLabel: findOptionLabel(Data.DEMOGRAPHICS_OPTIONS.age, age),
        musicExperience: music,
        musicExperienceLabel: findOptionLabel(Data.DEMOGRAPHICS_OPTIONS.musicExperience, music),
        absolutePitch: pitch,
        absolutePitchLabel: findOptionLabel(Data.DEMOGRAPHICS_OPTIONS.absolutePitch, pitch)
      },
      part1Practice: state.records.p1practice,
      part1Trials: state.records.p1main,
      part2Practice: state.records.p2practice,
      part2Trials: state.records.p2main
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

  function handleDemoSubmit(evt) {
    evt.preventDefault();
    if (!demoValid() || state.isSubmitting || state.hasSubmitted) return;

    state.isSubmitting = true;
    el.btnDemoNext.disabled = true;
    el.btnDemoNext.textContent = '送信中…';
    el.submitStatusMsg.textContent = '結果を送信しています…';

    var resultObj = buildResultObject();
    state.finalResult = resultObj;
    try {
      state.resultCode = encodeResultCode(resultObj);
    } catch (err) {
      state.resultCode = '';
    }

    submitWithUiTimeout(resultObj, 6000, function () {
      state.hasSubmitted = true;
      if (state.screen === 'done') {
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
      el.completeHeading.textContent = '実験は完了しました';
      el.completeMessage.textContent =
        'ご参加ありがとうございました。結果は自動で送信されました。このままページを閉じて終了していただいて構いません。';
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
    el.resultCode.value = state.resultCode || '（コード生成エラー：セッションIDをお伝えください）';
    el.completeSessionId.textContent = state.sessionId;

    var mailSubject = encodeURIComponent('リリース明瞭度の知覚実験の結果');
    var mailBody = encodeURIComponent(
      'リリース明瞭度の知覚実験の結果コードを送ります。\n' +
      'セッションID：' + state.sessionId + '\n\n' +
      '【コピーした結果コードを下に貼り付けてください】\n\n'
    );
    el.btnMailto.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + mailSubject + '&body=' + mailBody;

    updateCompleteBanner(status);
    showScreen('done');
    setProgress(100, '完了');
  }

  function handleRetrySubmit() {
    if (!state.finalResult || state.isSubmitting || state.hasSubmitted) return;
    state.isSubmitting = true;
    el.btnRetrySubmit.disabled = true;
    el.retryStatusMsg.classList.remove('is-error');
    el.retryStatusMsg.textContent = '再送信しています…';

    submitWithUiTimeout(state.finalResult, 6000, function () {
      state.hasSubmitted = true;
      if (state.screen === 'done') {
        el.retryStatusMsg.textContent = '';
        updateCompleteBanner('ok');
      }
    }, false).then(function (status) {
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
    var code = state.resultCode;
    if (!code) return;

    function onSuccess() {
      el.copyFeedback.textContent = '結果コードをコピーしました。';
      showToast('結果コードをコピーしました');
    }

    function fallbackCopy() {
      el.resultCode.focus();
      el.resultCode.select();
      try {
        document.execCommand('copy');
        onSuccess();
      } catch (e) {
        el.copyFeedback.textContent = 'コピーできませんでした。長押し／選択してコピーしてください。';
        showToast('コピーできませんでした');
      }
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(code).then(onSuccess, fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function handleDownloadCode() {
    if (!state.resultCode) return;
    var blob = new Blob([state.resultCode], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'release-experiment-result-' + state.sessionId + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
    showToast('結果コードを保存しました');
  }

  /* ==================== 初期化 ==================== */
  function init() {
    buildRadioChoices(el.q1Choices, 'q1p1', Data.PART1_OPTIONS, validateTrial);
    buildRadioChoices(el.q2Choices, 'q1p2', Data.PART2_OPTIONS, validateTrial);

    buildRadioChoices(el.demoAgeChoices, 'age', Data.DEMOGRAPHICS_OPTIONS.age, updateDemoSubmitState);
    buildRadioChoices(el.demoMusicChoices, 'music', Data.DEMOGRAPHICS_OPTIONS.musicExperience, updateDemoSubmitState);
    buildRadioChoices(el.demoPitchChoices, 'pitch', Data.DEMOGRAPHICS_OPTIONS.absolutePitch, updateDemoSubmitState);

    el.btnStart.addEventListener('click', function () {
      if (!state.startedAt) {
        state.startedAt = new Date().toISOString();
      }
      showScreen('volume');
      setProgress(5, '音量の確認');
    });

    // 音量確認
    el.volSlider.addEventListener('input', function () {
      var pct = parseInt(el.volSlider.value, 10);
      el.volValueDisplay.textContent = pct + '%';
      audio.setVolume(pct / 100);
    });
    audio.setVolume(parseInt(el.volSlider.value, 10) / 100);

    el.btnVolPlay.addEventListener('click', handleVolPlayClick);
    el.btnVolNext.addEventListener('click', function () {
      showScreen('part1');
      setProgress(9, '第1部');
    });

    // 第1部・第2部開始
    el.btnPart1Start.addEventListener('click', function () {
      state.phaseIdx = 0;
      state.trialIndex = 0;
      showScreen('trial');
      loadTrial();
    });
    el.btnPart2Start.addEventListener('click', function () {
      state.phaseIdx = 2;
      state.trialIndex = 0;
      showScreen('trial');
      loadTrial();
    });

    // 試行操作
    el.btnTrialPlay.addEventListener('click', handleTrialPlayClick);
    el.trialForm.addEventListener('submit', handleTrialSubmit);
    el.btnPracticeSkip.addEventListener('click', function () {
      var ph = currentPhase();
      if (!ph || !ph.practice) return;
      audio.stop();
      advancePhase();
    });

    // 属性質問・送信
    el.demoForm.addEventListener('submit', handleDemoSubmit);

    // 完了画面
    el.btnRetrySubmit.addEventListener('click', handleRetrySubmit);
    el.btnCopy.addEventListener('click', handleCopyCode);
    el.btnDownload.addEventListener('click', handleDownloadCode);

    // ページ非表示時に再生が凍結しないよう安全停止
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && audio.isPlaying) {
        audio.stop();
        if (state.screen === 'volume') {
          resetVolPlayUI(false);
          el.volStatus.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
        } else if (state.screen === 'trial') {
          restoreTrialAfterInterruption(
            '別画面へ切り替わったため再生を停止しました。もう一度再生してください。',
            false
          );
        }
      }
    });

    setProgress(3, 'はじめに');
  }

  init();
})();
