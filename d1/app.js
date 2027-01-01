(function () {
  'use strict';

  var FORM_ENDPOINT =
    'https://docs.google.com/forms/d/e/1FAIpQLSdLNP3pZSJ34yjSki08_Xe2bgQ_RXuyScKg6kBpjKsxUpqf0g/formResponse';
  var ENTRY_EXPERIMENT_ID = 'entry.127618428';
  var ENTRY_SESSION_ID = 'entry.249897736';
  var ENTRY_RESULT_JSON = 'entry.297860338';
  var CONTACT_EMAIL = 'gobs-experiments@muse.ai';

  var Data = window.D1Data;
  var audio = new window.D1AudioEngine();

  function $(id) {
    return document.getElementById(id);
  }

  function makeSessionId() {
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
    return 'D1-' + out;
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

  function buildMainOrder() {
    var list = [];
    Data.STIMULI.forEach(function (stim) {
      for (var k = 0; k < Data.MAIN_REPS_PER_CONDITION; k++) {
        list.push(stim);
      }
    });
    return shuffleArray(list);
  }

  var state = {
    screen: 'intro',
    sessionId: makeSessionId(),
    startedAt: new Date().toISOString(),
    completedAt: null,

    anchorHeard: { even: false, swing: false },
    playingAnchor: null,

    phase: 'practice', // 'practice' | 'main'
    practiceOrder: Data.PRACTICE_STIMULI.slice(),
    mainOrder: buildMainOrder(),
    trialIndex: 0,
    currentPlayed: false,
    trialPlaying: false,
    playCount: 0,
    trialAdvancing: false,

    practiceTrials: [],
    mainTrials: [],

    finalResult: null,
    resultCode: '',
    isSubmitting: false,
    hasSubmitted: false
  };

  var screens = {
    intro: $('screen-intro'),
    volume: $('screen-volume'),
    anchor: $('screen-anchor'),
    trial: $('screen-trial'),
    demo: $('screen-demo'),
    done: $('screen-done')
  };

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('show');
    }, 2200);
  }

  function setProgress(pct, label) {
    $('progress-bar').style.width = pct + '%';
    if (label) {
      $('step-label').textContent = label;
    }
  }

  function showScreen(name) {
    audio.stop();
    state.screen = name;
    Object.keys(screens).forEach(function (k) {
      screens[k].hidden = (k !== name);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ==================== ラジオ選択肢の動的構築 ==================== */
  function buildRadioChoices(container, name, options) {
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

      var textWrap = document.createElement('span');
      textWrap.appendChild(document.createTextNode(opt.label));

      if (opt.sub) {
        var sub = document.createElement('span');
        sub.className = 'sub';
        sub.textContent = opt.sub;
        textWrap.appendChild(sub);
      }

      box.appendChild(input);
      box.appendChild(textWrap);
      label.appendChild(box);
      container.appendChild(label);
    });
  }

  function syncCheckedClasses(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    var inputs = container.querySelectorAll('input[type="radio"]');
    inputs.forEach(function (inp) {
      var box = inp.parentElement;
      if (box && box.classList) {
        box.classList.toggle('is-checked', !!inp.checked);
      }
    });
  }

  /* ==================== 2. 音量確認 ==================== */
  function resetVolUI(statusText, isError) {
    $('btn-vol-play').disabled = false;
    $('vol-status').classList.remove('playing');
    $('vol-status').classList.toggle('is-error', !!isError);
    $('vol-wave').classList.remove('on');
    $('vol-progress').style.width = '0%';
    if (typeof statusText === 'string') {
      $('vol-status').textContent = statusText;
    }
  }

  function handleVolumePlay() {
    var btn = $('btn-vol-play');
    var statusEl = $('vol-status');
    var waveEl = $('vol-wave');
    var progEl = $('vol-progress');

    btn.disabled = true;
    statusEl.classList.remove('is-error');
    statusEl.classList.add('playing');
    statusEl.textContent = '再生中です… 最後まで聴いてください';
    waveEl.classList.add('on');
    progEl.style.width = '0%';

    audio.play({
      url: Data.ANCHOR_EVEN.path,
      durationSec: Data.ANCHOR_EVEN.durationSec,
      onStart: function () {
        audio.preload([Data.ANCHOR_EVEN.path, Data.ANCHOR_SWING.path]);
      },
      onProgress: function (ratio) {
        progEl.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        statusEl.textContent = '別方式に切り替えて再生しています…';
      },
      onEnded: function () {
        btn.disabled = false;
        btn.textContent = '↻';
        statusEl.classList.remove('playing', 'is-error');
        statusEl.textContent = 'テスト音が流れました。聞こえ方はいかがでしたか？';
        waveEl.classList.remove('on');
        progEl.style.width = '100%';
        $('btn-vol-next').disabled = false;
      },
      onStop: function () {
        resetVolUI('再生を止めました。もう一度押すと、最初から再生されます。', false);
      },
      onError: function (msg) {
        resetVolUI(msg, true);
      }
    });
  }

  /* ==================== 3. アンカー提示 ==================== */
  function updateAnchorNext() {
    if (state.anchorHeard.even && state.anchorHeard.swing) {
      $('btn-anchor-next').disabled = false;
    }
  }

  function playAnchor(which) {
    var isEven = (which === 'even');
    var stim = isEven ? Data.ANCHOR_EVEN : Data.ANCHOR_SWING;
    var btn = $(isEven ? 'btn-anchor-1' : 'btn-anchor-2');
    var statusEl = $(isEven ? 'anchor1-status' : 'anchor2-status');
    var waveEl = $(isEven ? 'anchor1-wave' : 'anchor2-wave');
    var progEl = $(isEven ? 'anchor1-progress' : 'anchor2-progress');
    var doneText = isEven
      ? '例1を聴きました（もう一度聴くこともできます）'
      : '例2を聴きました（もう一度聴くこともできます）';

    audio.stop();
    state.playingAnchor = which;
    btn.disabled = true;
    statusEl.classList.remove('is-error');
    statusEl.classList.add('playing');
    statusEl.textContent = '再生中です… 最後まで聴いてください';
    waveEl.classList.add('on');
    progEl.style.width = '0%';

    audio.play({
      url: stim.path,
      durationSec: stim.durationSec,
      onProgress: function (ratio) {
        progEl.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        statusEl.textContent = '別方式に切り替えて再生しています…';
      },
      onEnded: function () {
        if (state.playingAnchor === which) state.playingAnchor = null;
        btn.disabled = false;
        btn.textContent = '↻';
        statusEl.classList.remove('playing', 'is-error');
        statusEl.textContent = doneText;
        waveEl.classList.remove('on');
        progEl.style.width = '100%';
        state.anchorHeard[which] = true;
        updateAnchorNext();
      },
      onStop: function () {
        if (state.playingAnchor === which) state.playingAnchor = null;
        btn.disabled = false;
        statusEl.classList.remove('playing', 'is-error');
        waveEl.classList.remove('on');
        progEl.style.width = '0%';
        statusEl.textContent = state.anchorHeard[which]
          ? doneText
          : '再生を止めました。もう一度押すと、最初から再生されます。';
      },
      onError: function (msg) {
        if (state.playingAnchor === which) state.playingAnchor = null;
        btn.disabled = false;
        statusEl.classList.remove('playing');
        statusEl.classList.add('is-error');
        waveEl.classList.remove('on');
        progEl.style.width = '0%';
        statusEl.textContent = msg;
      }
    });
  }

  /* ==================== 4 & 5. 試行画面 ==================== */
  function currentStim() {
    return state.phase === 'practice'
      ? state.practiceOrder[state.trialIndex]
      : state.mainOrder[state.trialIndex];
  }

  function totalTrials() {
    return state.phase === 'practice'
      ? state.practiceOrder.length
      : state.mainOrder.length;
  }

  function selectedQ1() {
    var checked = document.querySelector('#trial-form input[name="q1"]:checked');
    return checked ? checked.value : null;
  }

  function validateTrial() {
    $('btn-trial-next').disabled = !(state.currentPlayed && !state.trialPlaying && selectedQ1());
  }

  function loadTrial() {
    var stim = currentStim();
    var isPractice = (state.phase === 'practice');
    var total = totalTrials();

    state.currentPlayed = false;
    state.trialPlaying = false;
    state.playCount = 0;
    state.trialAdvancing = false;

    var phaseBadge = $('trial-phase');
    phaseBadge.textContent = isPractice ? '練習' : '本番';
    phaseBadge.classList.toggle('is-main', !isPractice);

    $('trial-count').textContent = (state.trialIndex + 1) + ' / ' + total + (isPractice ? ' 回' : ' 試行');
    $('trial-title').textContent = isPractice
      ? ('練習 ' + (state.trialIndex + 1) + ' 回目')
      : ('試行 ' + (state.trialIndex + 1));
    $('trial-hint').textContent = isPractice
      ? '再生ボタンを押すと音が流れます。本番と同じように、最後まで聴いてから回答してください。音は何度でも聴き直せます。'
      : '再生ボタンを押すと音が流れます。最後まで聴いてから回答してください。音は何度でも聴き直せます。';

    $('btn-trial-next').textContent = isPractice
      ? (state.trialIndex === total - 1 ? '練習を終えて本番へ進む' : '次の練習へ進む')
      : (state.trialIndex === total - 1 ? '回答を終える' : '次の音へ進む');

    $('btn-practice-skip').hidden = !isPractice;
    $('trial-form').reset();
    syncCheckedClasses($('trial-choices'));
    $('q1-field').disabled = true;
    $('btn-trial-next').disabled = true;

    $('btn-trial-play').disabled = false;
    $('btn-trial-play').textContent = '▶';
    $('btn-trial-replay').hidden = true;
    $('btn-trial-replay').disabled = false;
    $('trial-progress').style.width = '0%';
    $('trial-status').textContent = 'まだ再生していません';
    $('trial-status').classList.remove('playing', 'is-error');
    $('trial-wave').classList.remove('on');

    if (isPractice) {
      setProgress(12 + Math.round((state.trialIndex / total) * 8), '練習');
    } else {
      setProgress(
        20 + Math.round((state.trialIndex / total) * 62),
        '本番 ' + (state.trialIndex + 1) + ' / ' + total
      );
    }

    // 現在試行と次試行の音源を先読み
    var order = isPractice ? state.practiceOrder : state.mainOrder;
    var preloadUrls = [stim.path];
    if (order[state.trialIndex + 1]) {
      preloadUrls.push(order[state.trialIndex + 1].path);
    }
    audio.preload(preloadUrls);
  }

  function restoreTrialAfterInterrupt(statusText, isError) {
    state.trialPlaying = false;
    $('btn-trial-play').disabled = false;
    $('trial-wave').classList.remove('on');
    $('trial-progress').style.width = '0%';
    $('trial-status').classList.remove('playing');
    $('trial-status').classList.toggle('is-error', !!isError);
    $('trial-status').textContent = statusText;

    if (state.currentPlayed) {
      $('q1-field').disabled = false;
      $('btn-trial-replay').hidden = false;
      $('btn-trial-replay').disabled = false;
    } else {
      $('q1-field').disabled = true;
    }
    validateTrial();
  }

  function startTrialPlayback() {
    if (state.trialPlaying) return;

    var stim = currentStim();
    var btnPlay = $('btn-trial-play');
    var btnReplay = $('btn-trial-replay');
    var statusEl = $('trial-status');
    var waveEl = $('trial-wave');
    var progEl = $('trial-progress');

    state.trialPlaying = true;
    btnPlay.disabled = true;
    btnReplay.disabled = true;
    $('q1-field').disabled = true;
    $('btn-trial-next').disabled = true;

    statusEl.classList.remove('is-error');
    statusEl.classList.add('playing');
    statusEl.textContent = '再生中です… 最後まで聴いてください';
    waveEl.classList.add('on');
    progEl.style.width = '0%';

    audio.play({
      url: stim.path,
      durationSec: stim.durationSec,
      onProgress: function (ratio) {
        progEl.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        statusEl.textContent = '別方式に切り替えて再生しています…';
      },
      onEnded: function () {
        state.trialPlaying = false;
        state.playCount += 1;
        state.currentPlayed = true;

        btnPlay.disabled = false;
        btnPlay.textContent = '↻';
        waveEl.classList.remove('on');
        progEl.style.width = '100%';
        statusEl.classList.remove('playing', 'is-error');
        statusEl.textContent =
          '再生が終わりました（' + state.playCount + '回聴きました）。下の質問にお答えください。もう一度聴くこともできます。';

        $('q1-field').disabled = false;
        btnReplay.hidden = false;
        btnReplay.disabled = false;
        validateTrial();
      },
      onStop: function () {
        restoreTrialAfterInterrupt('再生を止めました。もう一度押すと、最初から再生されます。', false);
      },
      onError: function (msg) {
        restoreTrialAfterInterrupt(msg, true);
      }
    });
  }

  function handleTrialSubmit(e) {
    e.preventDefault();
    if (state.screen !== 'trial' || state.trialAdvancing) return;
    var q1 = selectedQ1();
    if (!state.currentPlayed || state.trialPlaying || !q1) return;

    state.trialAdvancing = true;
    $('btn-trial-next').disabled = true;
    audio.stop();

    var stim = currentStim();
    var rec = {
      trial: (state.phase === 'practice' ? state.practiceTrials.length : state.mainTrials.length) + 1,
      stimulusFile: stim.file,
      condition: stim.condition,
      p: stim.p,
      firstMs: stim.firstMs,
      secondMs: stim.secondMs,
      playCount: state.playCount,
      answer: q1,
      answerLabel: Data.Q1_LABELS[q1] || null
    };

    if (state.phase === 'practice') {
      state.practiceTrials.push(rec);
      if (state.trialIndex < state.practiceOrder.length - 1) {
        state.trialIndex += 1;
        loadTrial();
      } else {
        state.phase = 'main';
        state.trialIndex = 0;
        toast('練習は終わりです。本番をはじめます');
        loadTrial();
      }
    } else {
      state.mainTrials.push(rec);
      if (state.trialIndex < state.mainOrder.length - 1) {
        state.trialIndex += 1;
        loadTrial();
      } else {
        showScreen('demo');
        setProgress(88, '最後の質問');
      }
    }
  }

  /* ==================== 6. 属性質問・結果JSON・送信 ==================== */
  function demoValid() {
    return !!(
      document.querySelector('#demo-form input[name="age"]:checked') &&
      document.querySelector('#demo-form input[name="music"]:checked') &&
      document.querySelector('#demo-form input[name="pitch"]:checked')
    );
  }

  // 現行スペース版と完全一致する UTF-8 Base64 エンコード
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

  function buildResultObject() {
    var age = document.querySelector('#demo-form input[name="age"]:checked').value;
    var music = document.querySelector('#demo-form input[name="music"]:checked').value;
    var pitch = document.querySelector('#demo-form input[name="pitch"]:checked').value;
    state.completedAt = new Date().toISOString();

    // 現行スペース版D1の結果JSON形式（キー構造・format文字列・値コード）をそのまま維持
    return {
      format: 'swing-ratio-perception-experiment/v1',
      experiment: 'スウィング比率の知覚実験（試用版）',
      sessionId: state.sessionId,
      startedAt: state.startedAt,
      completedAt: state.completedAt,
      volume: audio.getVolume(),
      demographics: {
        age: age,
        ageLabel: Data.AGE_LABELS[age],
        musicExperience: music,
        musicExperienceLabel: Data.MUSIC_LABELS[music],
        absolutePitch: pitch,
        absolutePitchLabel: Data.PITCH_LABELS[pitch]
      },
      practiceTrials: state.practiceTrials,
      trials: state.mainTrials
    };
  }

  function postResultToForm(resultObj, allowKeepalive) {
    var params = new URLSearchParams();
    params.append(ENTRY_EXPERIMENT_ID, 'D1');
    params.append(ENTRY_SESSION_ID, resultObj.sessionId);
    params.append(ENTRY_RESULT_JSON, JSON.stringify(resultObj));
    var bodyStr = params.toString();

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

  function handleDemoSubmit(e) {
    e.preventDefault();
    if (!demoValid() || state.isSubmitting || state.hasSubmitted) return;

    state.isSubmitting = true;
    $('btn-demo-submit').disabled = true;
    $('btn-demo-submit').textContent = '送信中…';
    $('submit-status-msg').textContent = '結果を送信しています…';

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
    var banner = $('complete-banner');
    var icon = $('done-icon');
    var heading = $('done-heading');
    var message = $('complete-message');
    var retryBox = $('retry-submit-box');

    if (status === 'ok') {
      banner.classList.remove('is-warn');
      banner.classList.add('is-success');
      icon.textContent = '✓';
      heading.textContent = '実験は完了しました';
      message.textContent =
        'ご参加ありがとうございました。最後までお答えいただき、とても助かります。結果は自動で送信されました。このままページを閉じて終了していただいて構いません。';
      retryBox.hidden = true;
    } else if (status === 'timeout') {
      banner.classList.remove('is-success');
      banner.classList.add('is-warn');
      icon.textContent = '!';
      heading.textContent = '実験は完了しました（送信の確認をお願いします）';
      message.textContent =
        '送信に時間がかかっています。念のため下の「結果を再送信する」を押すか、結果コードをコピーしてお送りください。';
      retryBox.hidden = false;
      $('btn-retry-submit').disabled = false;
    } else {
      banner.classList.remove('is-success');
      banner.classList.add('is-warn');
      icon.textContent = '!';
      heading.textContent = '実験は完了しました（送信の確認をお願いします）';
      message.textContent =
        '回答は完了していますが、自動送信時に通信エラーが発生しました。下のボタンから再送信するか、結果コードをお送りください。';
      retryBox.hidden = false;
      $('btn-retry-submit').disabled = false;
    }
  }

  function renderCompleteScreen(status) {
    var hasCode = !!state.resultCode;
    $('result-code').value = hasCode ? state.resultCode : '（コード生成エラー：セッションIDをお伝えください）';
    $('btn-copy').disabled = !hasCode;
    $('btn-download').disabled = !hasCode;
    $('complete-session-id').textContent = state.sessionId;

    var mailSubject = encodeURIComponent('知覚実験D1の結果');
    var mailBody = encodeURIComponent(
      '知覚実験D1の結果コードを送ります。\n' +
      'セッションID：' + state.sessionId + '\n\n' +
      '【コピーした結果コードを下に貼り付けてください】\n\n'
    );
    $('btn-mailto').href = 'mailto:' + CONTACT_EMAIL + '?subject=' + mailSubject + '&body=' + mailBody;

    updateCompleteBanner(status);
    showScreen('done');
    setProgress(100, '完了');
  }

  function handleRetrySubmit() {
    if (!state.finalResult || state.isSubmitting || state.hasSubmitted) return;
    state.isSubmitting = true;
    $('btn-retry-submit').disabled = true;
    $('retry-status-msg').classList.remove('is-error');
    $('retry-status-msg').textContent = '再送信しています…';

    submitWithUiTimeout(state.finalResult, 6000, function () {
      state.hasSubmitted = true;
      if (state.screen === 'done') {
        $('retry-status-msg').textContent = '';
        updateCompleteBanner('ok');
      }
    }, false).then(function (status) {
      state.isSubmitting = false;
      if (status === 'ok') {
        state.hasSubmitted = true;
        $('retry-status-msg').textContent = '';
        updateCompleteBanner('ok');
      } else {
        $('btn-retry-submit').disabled = false;
        $('retry-status-msg').textContent =
          '再送信でも通信を確認できませんでした。下の結果コードをコピーしてお送りください。';
        $('retry-status-msg').classList.add('is-error');
      }
    });
  }

  function handleCopyCode() {
    var code = state.resultCode;
    if (!code) return;
    var ta = $('result-code');

    function onSuccess() {
      $('copy-feedback').textContent = '結果コードをコピーしました。';
      toast('結果コードをコピーしました');
    }

    function fallbackCopy() {
      ta.focus();
      ta.select();
      try {
        document.execCommand('copy');
        onSuccess();
      } catch (e) {
        $('copy-feedback').textContent = '自動コピーできませんでした。長押し／選択してコピーしてください。';
        toast('コピーできませんでした。長押し／選択してコピーしてください');
      }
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
    var blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'swing-experiment-result-' + state.sessionId + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
    toast('結果コードを保存しました');
  }

  /* ==================== 初期化 ==================== */
  function init() {
    buildRadioChoices($('trial-choices'), 'q1', Data.Q1_OPTIONS);
    buildRadioChoices($('demo-age-choices'), 'age', Data.DEMOGRAPHICS_OPTIONS.age);
    buildRadioChoices($('demo-music-choices'), 'music', Data.DEMOGRAPHICS_OPTIONS.musicExperience);
    buildRadioChoices($('demo-pitch-choices'), 'pitch', Data.DEMOGRAPHICS_OPTIONS.absolutePitch);

    // 導入
    $('btn-start').addEventListener('click', function () {
      state.startedAt = new Date().toISOString();
      showScreen('volume');
      setProgress(5, '音量の確認');
    });

    // 音量確認
    $('vol-slider').addEventListener('input', function (e) {
      var pct = parseInt(e.target.value, 10);
      $('vol-value').textContent = pct + '%';
      audio.setVolume(pct / 100);
    });
    audio.setVolume(parseInt($('vol-slider').value, 10) / 100);

    $('btn-vol-play').addEventListener('click', handleVolumePlay);
    $('btn-vol-next').addEventListener('click', function () {
      showScreen('anchor');
      setProgress(12, '例の提示');
    });

    // アンカー提示
    $('btn-anchor-1').addEventListener('click', function () {
      playAnchor('even');
    });
    $('btn-anchor-2').addEventListener('click', function () {
      playAnchor('swing');
    });
    $('btn-anchor-next').addEventListener('click', function () {
      state.phase = 'practice';
      state.trialIndex = 0;
      showScreen('trial');
      loadTrial();
    });

    // 試行画面
    $('btn-trial-play').addEventListener('click', startTrialPlayback);
    $('btn-trial-replay').addEventListener('click', startTrialPlayback);
    document.querySelectorAll('#trial-form input[name="q1"]').forEach(function (r) {
      r.addEventListener('change', function () {
        syncCheckedClasses($('trial-choices'));
        validateTrial();
      });
    });
    $('btn-practice-skip').addEventListener('click', function () {
      if (state.phase !== 'practice') return;
      audio.stop();
      state.phase = 'main';
      state.trialIndex = 0;
      loadTrial();
    });
    $('trial-form').addEventListener('submit', handleTrialSubmit);

    // 属性質問
    ['age', 'music', 'pitch'].forEach(function (name) {
      var containerId = name === 'age'
        ? 'demo-age-choices'
        : (name === 'music' ? 'demo-music-choices' : 'demo-pitch-choices');
      document.querySelectorAll('#demo-form input[name="' + name + '"]').forEach(function (r) {
        r.addEventListener('change', function () {
          syncCheckedClasses($(containerId));
          if (!state.isSubmitting && !state.hasSubmitted) {
            $('btn-demo-submit').disabled = !demoValid();
          }
        });
      });
    });
    $('demo-form').addEventListener('submit', handleDemoSubmit);

    // 完了画面
    $('btn-retry-submit').addEventListener('click', handleRetrySubmit);
    $('btn-copy').addEventListener('click', handleCopyCode);
    $('btn-download').addEventListener('click', handleDownloadCode);

    // ページ非表示時に再生が凍結しないよう安全停止（凍結対策の補強）
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && audio.isPlaying) {
        var interruptedAnchor = state.playingAnchor;
        audio.stop();
        if (state.screen === 'volume') {
          resetVolUI('別画面へ切り替わったため再生を停止しました。もう一度再生してください。', false);
        } else if (state.screen === 'anchor' && interruptedAnchor) {
          var statusEl = $(interruptedAnchor === 'even' ? 'anchor1-status' : 'anchor2-status');
          if (statusEl) {
            statusEl.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
          }
        } else if (state.screen === 'trial') {
          restoreTrialAfterInterrupt(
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
