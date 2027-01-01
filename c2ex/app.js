(function () {
  'use strict';

  var FORM_ENDPOINT =
    'https://docs.google.com/forms/d/e/1FAIpQLSdLNP3pZSJ34yjSki08_Xe2bgQ_RXuyScKg6kBpjKsxUpqf0g/formResponse';
  var ENTRY_EXPERIMENT_ID = 'entry.127618428';
  var ENTRY_SESSION_ID = 'entry.249897736';
  var ENTRY_RESULT_JSON = 'entry.297860338';
  var CONTACT_EMAIL = 'gobs-experiments@muse.ai';

  // 暫定値：現行スペース版C2拡張にはGoogleフォーム送信実装および experimentId 項目がないため、
  // 現行スペース版のセッションID接頭辞（C2L-）および刺激フォルダ（stimuli_c2l）に合わせて仮置きしている。
  // 公開前に凪・ごーぶす側でフォーム集計用の確定ID（例: "C2L" / "C2EX" 等）を確認・必要に応じて差し替えること。
  var EXPERIMENT_ID = 'C2L';

  var Data = window.C2ExData;
  var audio = new window.C2ExAudioEngine();

  function $(id) {
    return document.getElementById(id);
  }

  var screens = {
    intro: $('screen-intro'),
    trial: $('screen-trial'),
    attrs: $('screen-attrs'),
    done: $('screen-done')
  };

  var el = {
    btnVolume: $('btn-volume'),
    btnVolumeIcon: $('btn-volume-icon'),
    btnVolumeLabel: $('btn-volume-label'),
    volumeAudioProgress: $('volume-audio-progress'),
    waveIntro: $('wave-intro'),
    noteIntro: $('note-intro'),
    errAudio: $('err-audio'),
    btnStart: $('btn-start'),

    progressText: $('progress-text'),
    progressCount: $('progress-count'),
    progressFill: $('progress-fill'),
    btnPlay: $('btn-play'),
    btnPlayIcon: $('btn-play-icon'),
    btnPlayLabel: $('btn-play-label'),
    trialAudioProgress: $('trial-audio-progress'),
    waveTrial: $('wave-trial'),
    noteTrial: $('note-trial'),
    errTrialAudio: $('err-trial-audio'),
    formTrial: $('form-trial'),
    qSub: $('q-sub'),
    qWeird: $('q-weird'),
    btnNext: $('btn-next'),
    hintNext: $('hint-next'),

    formAttrs: $('form-attrs'),
    freeText: $('free-text'),
    btnFinish: $('btn-finish'),
    submitStatusMsg: $('submit-status-msg'),

    completeBanner: $('complete-banner'),
    completeHeading: $('complete-heading'),
    completeMessage: $('complete-message'),
    retrySubmitBox: $('retry-submit-box'),
    btnRetrySubmit: $('btn-retry-submit'),
    retryStatusMsg: $('retry-status-msg'),
    resultCode: $('result-code'),
    btnCopy: $('btn-copy'),
    btnMailto: $('btn-mailto'),
    copiedMsg: $('copied-msg'),
    sessionIdView: $('session-id-view')
  };

  var state = {
    screen: 'intro',
    sessionId: makeSessionId(),
    startedAt: null,
    trialOrder: [],
    results: [],
    phase: 'practice', // 'practice' | 'main'
    trialIndex: 0,
    currentCond: 'control',
    plays: 0,
    listenedOnce: false,
    isPlaying: false,
    isAdvancingTrial: false,
    finalPayload: null,
    resultCode: '',
    isSubmitting: false,
    hasSubmitted: false
  };

  function makeSessionId() {
    var chars = Data.SESSION_ID_CHARS;
    var s = '';
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint32Array(8);
      window.crypto.getRandomValues(arr);
      for (var i = 0; i < 8; i++) {
        s += chars.charAt(arr[i] % chars.length);
      }
    } else {
      for (var j = 0; j < 8; j++) {
        s += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    }
    return 'C2L-' + s;
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j;
      if (window.crypto && window.crypto.getRandomValues) {
        var r = new Uint32Array(1);
        window.crypto.getRandomValues(r);
        j = r[0] % (i + 1);
      } else {
        j = Math.floor(Math.random() * (i + 1));
      }
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  /**
   * 現行スペース版と同一の UTF-8 → Base64URL（パディングなし）符号化
   */
  function b64urlEncodeUtf8(str) {
    var b64;
    if (typeof TextEncoder !== 'undefined') {
      var bytes = new TextEncoder().encode(str);
      var bin = '';
      var chunk = 0x8000;
      for (var i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      b64 = window.btoa(bin);
    } else {
      b64 = window.btoa(unescape(encodeURIComponent(str)));
    }
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function showScreen(name) {
    audio.stop();
    resetIntroPlayUI();
    state.screen = name;
    for (var k in screens) {
      if (Object.prototype.hasOwnProperty.call(screens, k)) {
        screens[k].classList.toggle('hidden', k !== name);
      }
    }
    window.scrollTo(0, 0);
  }

  /* ---------- Intro / volume check ---------- */
  function resetIntroPlayUI() {
    el.btnVolume.disabled = false;
    el.btnVolume.classList.remove('is-playing');
    el.btnVolumeIcon.textContent = '▶';
    el.btnVolumeLabel.textContent = '基準のパターンを聴く';
    el.volumeAudioProgress.style.width = '0%';
    el.waveIntro.classList.remove('playing');
  }

  function handleVolumeClick() {
    if (audio.isPlaying) {
      audio.stop();
      resetIntroPlayUI();
      el.noteIntro.textContent = '再生を停止しました。';
      return;
    }

    var stim = Data.STIMULI.control;
    el.errAudio.textContent = '';
    el.btnVolume.classList.add('is-playing');
    el.btnVolumeIcon.textContent = '■';
    el.btnVolumeLabel.textContent = '再生を止める';
    el.waveIntro.classList.add('playing');
    el.noteIntro.textContent = '再生中…（約8秒）';
    el.volumeAudioProgress.style.width = '0%';

    audio.play({
      url: stim.path,
      durationSec: stim.durationSec,
      onStart: function () {
        // ユーザー操作後に AudioContext が稼働したタイミングで全刺激を先読み
        audio.preload(Data.ALL_STIMULUS_URLS);
      },
      onProgress: function (ratio) {
        el.volumeAudioProgress.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        el.noteIntro.textContent = '別方式に切り替えて再生しています…（約8秒）';
      },
      onEnded: function () {
        resetIntroPlayUI();
        el.noteIntro.textContent = '聴こえましたか？ 必要なら音量を調整して、もう一度聴いても大丈夫です。';
      },
      onError: function (msg) {
        resetIntroPlayUI();
        el.noteIntro.textContent = '';
        el.errAudio.textContent = msg;
      }
    });
  }

  /* ---------- Trial flow ---------- */
  function currentCondition() {
    return state.phase === 'practice' ? 'control' : state.trialOrder[state.trialIndex];
  }

  function setPlayingUI(playing) {
    state.isPlaying = playing;
    el.btnPlay.disabled = playing;
    el.btnPlay.classList.toggle('is-playing', playing);
    el.btnPlayIcon.textContent = playing ? '♪' : '▶';
    el.btnPlayLabel.textContent = playing ? '再生中…' : (state.plays > 0 ? 'もう一度聴く' : '再生する');
    el.waveTrial.classList.toggle('playing', playing);
  }

  function clearSubRadios() {
    var radios = el.formTrial.querySelectorAll('input[name="sub"]');
    for (var i = 0; i < radios.length; i++) {
      radios[i].checked = false;
    }
  }

  function checkedValue(name) {
    var checked = el.formTrial.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : null;
  }

  function updateNextEnabled() {
    var main = checkedValue('main');
    var needSub = (main === 'front' || main === 'back');
    el.qSub.classList.toggle('hidden', !needSub);
    if (!needSub) {
      clearSubRadios();
    }

    var okAll = state.listenedOnce && state.plays >= 1 && !!main;
    if (needSub && !checkedValue('sub')) okAll = false;
    if (state.phase === 'main' && Data.WEIRDNESS_CONDITIONS[state.currentCond] && !checkedValue('weirdness')) {
      okAll = false;
    }
    el.btnNext.disabled = !okAll;
    if (okAll) {
      el.hintNext.textContent = '';
    } else if (!state.listenedOnce) {
      el.hintNext.textContent = '音を聴いて、質問に答えると進めます';
    } else {
      el.hintNext.textContent = 'すべての質問に答えると進めます';
    }
  }

  function startTrial() {
    state.currentCond = currentCondition();
    state.plays = 0;
    state.listenedOnce = false;
    state.isAdvancingTrial = false;

    el.formTrial.reset();
    el.qSub.classList.add('hidden');
    el.qWeird.classList.toggle(
      'hidden',
      !(state.phase === 'main' && Data.WEIRDNESS_CONDITIONS[state.currentCond])
    );
    setPlayingUI(false);
    el.trialAudioProgress.style.width = '0%';
    el.errTrialAudio.textContent = '';
    el.noteTrial.textContent = 'まず音を聴いてください。何回でも聴き直せます。';

    if (state.phase === 'practice') {
      el.progressText.textContent = '練習（結果には含まれません）';
      el.progressCount.textContent = '';
      el.progressFill.style.width = '0%';
      el.btnNext.textContent = '練習をおわる';
    } else {
      el.progressText.textContent = '試行 ' + (state.trialIndex + 1) + ' / ' + state.trialOrder.length;
      el.progressCount.textContent = '';
      el.progressFill.style.width = Math.round((state.trialIndex / state.trialOrder.length) * 100) + '%';
      el.btnNext.textContent = state.trialIndex === state.trialOrder.length - 1 ? '最後の質問へ' : '次へ';
    }

    updateNextEnabled();
    showScreen('trial');

    // 現在試行と次試行を先読み
    var preloadUrls = [];
    if (Data.STIMULI[state.currentCond]) {
      preloadUrls.push(Data.STIMULI[state.currentCond].path);
    }
    if (state.phase === 'main' && state.trialIndex + 1 < state.trialOrder.length) {
      var nextCond = state.trialOrder[state.trialIndex + 1];
      if (Data.STIMULI[nextCond]) {
        preloadUrls.push(Data.STIMULI[nextCond].path);
      }
    }
    if (preloadUrls.length > 0) {
      audio.preload(preloadUrls);
    }
  }

  function handleTrialPlayClick() {
    if (state.isPlaying || audio.isPlaying) return;

    var stim = Data.STIMULI[state.currentCond];
    if (!stim) return;

    var countedThisPlay = false;

    function rollbackThisPlay() {
      if (countedThisPlay) {
        countedThisPlay = false;
        state.plays = Math.max(0, state.plays - 1);
      }
    }

    el.errTrialAudio.textContent = '';
    el.trialAudioProgress.style.width = '0%';
    setPlayingUI(true);
    el.noteTrial.textContent = '再生中…（約8秒）／ 再生回数 ' + (state.plays + 1) + '回';

    audio.play({
      url: stim.path,
      durationSec: stim.durationSec,
      onStart: function () {
        if (!countedThisPlay) {
          countedThisPlay = true;
          state.plays += 1;
          el.noteTrial.textContent = '再生中…（約8秒）／ 再生回数 ' + state.plays + '回';
        }
        audio.preload(Data.ALL_STIMULUS_URLS);
      },
      onProgress: function (ratio) {
        el.trialAudioProgress.style.width = Math.round(ratio * 100) + '%';
      },
      onFallback: function () {
        var countLabel = countedThisPlay ? state.plays : (state.plays + 1);
        el.noteTrial.textContent = '別方式に切り替えて再生しています…（約8秒）／ 再生回数 ' + countLabel + '回';
      },
      onEnded: function () {
        if (!countedThisPlay) {
          countedThisPlay = true;
          state.plays += 1;
        }
        state.listenedOnce = true;
        setPlayingUI(false);
        el.noteTrial.textContent = '再生回数 ' + state.plays + '回。もう一度聴くこともできます。';
        updateNextEnabled();
      },
      onStop: function () {
        // タブ非表示等で再生完了前に強制中断された場合は再生回数をロールバック
        // （1回聴了後に「次へ」を押して自発的に進んだ場合のみカウントを維持）
        if (!state.listenedOnce || !state.isAdvancingTrial) {
          rollbackThisPlay();
        }
      },
      onError: function (msg) {
        rollbackThisPlay();
        setPlayingUI(false);
        el.trialAudioProgress.style.width = '0%';
        el.noteTrial.textContent = state.plays > 0
          ? '再生回数 ' + state.plays + '回。もう一度聴くこともできます。'
          : 'まず音を聴いてください。何回でも聴き直せます。';
        el.errTrialAudio.textContent = msg;
        updateNextEnabled();
      }
    });
  }

  function handleTrialSubmit(ev) {
    ev.preventDefault();
    if (el.btnNext.disabled || state.isAdvancingTrial || state.screen !== 'trial') return;
    state.isAdvancingTrial = true;
    el.btnNext.disabled = true;

    audio.stop();
    if (state.phase === 'practice') {
      state.phase = 'main';
      state.trialIndex = 0;
      startTrial();
      return;
    }

    var main = checkedValue('main');
    var needSub = (main === 'front' || main === 'back');
    state.results.push({
      order: state.trialIndex + 1,
      condition: state.currentCond,
      main: main,
      sub: needSub ? checkedValue('sub') : null,
      weirdness: Data.WEIRDNESS_CONDITIONS[state.currentCond]
        ? parseInt(checkedValue('weirdness'), 10)
        : null,
      plays: state.plays
    });

    state.trialIndex += 1;
    if (state.trialIndex < state.trialOrder.length) {
      startTrial();
    } else {
      el.progressFill.style.width = '100%';
      showScreen('attrs');
    }
  }

  /* ---------- Attributes & result submission ---------- */
  function attrsComplete() {
    var names = ['age_group', 'music_experience', 'absolute_pitch'];
    for (var i = 0; i < names.length; i++) {
      if (!el.formAttrs.querySelector('input[name="' + names[i] + '"]:checked')) {
        return false;
      }
    }
    return true;
  }

  function buildResultPayload() {
    return {
      format: Data.FORMAT,
      session_id: state.sessionId,
      started_at: state.startedAt ? state.startedAt.toISOString() : null,
      finished_at: new Date().toISOString(),
      attributes: {
        age_group: el.formAttrs.querySelector('input[name="age_group"]:checked').value,
        music_experience: el.formAttrs.querySelector('input[name="music_experience"]:checked').value,
        absolute_pitch: el.formAttrs.querySelector('input[name="absolute_pitch"]:checked').value
      },
      trials: state.results,
      free_text: el.freeText.value || ''
    };
  }

  function postResultToForm(payload, allowKeepalive) {
    var params = new URLSearchParams();
    params.append(ENTRY_EXPERIMENT_ID, EXPERIMENT_ID);
    params.append(ENTRY_SESSION_ID, payload.session_id);
    params.append(ENTRY_RESULT_JSON, JSON.stringify(payload));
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

  function submitWithUiTimeout(payload, timeoutMs, onLateSuccess, allowKeepalive) {
    var settled = false;
    var fetchPromise;
    try {
      fetchPromise = postResultToForm(payload, allowKeepalive);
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

  function handleAttrsSubmit(ev) {
    ev.preventDefault();
    if (!attrsComplete() || state.isSubmitting || state.hasSubmitted) return;

    state.isSubmitting = true;
    el.btnFinish.disabled = true;
    el.btnFinish.textContent = '送信中…';
    el.submitStatusMsg.textContent = '結果を送信しています…';

    var payload = buildResultPayload();
    state.finalPayload = payload;
    try {
      state.resultCode = b64urlEncodeUtf8(JSON.stringify(payload));
    } catch (err) {
      state.resultCode = '';
    }

    submitWithUiTimeout(payload, 6000, function () {
      state.hasSubmitted = true;
      if (state.screen === 'done') {
        el.retryStatusMsg.textContent = '';
        el.retryStatusMsg.classList.remove('is-error');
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

  /* ---------- Complete screen ---------- */
  function updateCompleteBanner(status) {
    if (status === 'ok') {
      el.completeBanner.classList.remove('is-warn');
      el.completeBanner.classList.add('is-success');
      el.completeHeading.textContent = 'ご協力ありがとうございました';
      el.completeMessage.textContent =
        '結果は自動で送信されました。このままページを閉じて終了していただいて構いません。';
      el.retrySubmitBox.classList.add('hidden');
    } else if (status === 'timeout') {
      el.completeBanner.classList.remove('is-success');
      el.completeBanner.classList.add('is-warn');
      el.completeHeading.textContent = '実験は完了しました（送信の確認をお願いします）';
      el.completeMessage.textContent =
        '送信に時間がかかっています。念のため下の「結果を再送信する」を押すか、結果コードをコピーしてお送りください。';
      el.retrySubmitBox.classList.remove('hidden');
      el.btnRetrySubmit.disabled = false;
    } else {
      el.completeBanner.classList.remove('is-success');
      el.completeBanner.classList.add('is-warn');
      el.completeHeading.textContent = '実験は完了しました（送信の確認をお願いします）';
      el.completeMessage.textContent =
        '回答は完了していますが、自動送信時に通信エラーが発生しました。下のボタンから再送信するか、結果コードをお送りください。';
      el.retrySubmitBox.classList.remove('hidden');
      el.btnRetrySubmit.disabled = false;
    }
  }

  function renderCompleteScreen(status) {
    el.resultCode.value = state.resultCode || '（コード生成エラー：セッションIDをお伝えください）';
    el.btnCopy.disabled = !state.resultCode;
    el.sessionIdView.textContent = state.sessionId;

    var mailSubject = encodeURIComponent('ズレの知覚に関する実験の結果');
    var mailBody = encodeURIComponent(
      'ズレの知覚に関する実験の結果コードを送ります。\n' +
      'セッションID：' + state.sessionId + '\n\n' +
      '【コピーした結果コードを下に貼り付けてください】\n\n'
    );
    el.btnMailto.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + mailSubject + '&body=' + mailBody;

    updateCompleteBanner(status);
    showScreen('done');
  }

  function handleRetrySubmit() {
    if (!state.finalPayload || state.isSubmitting || state.hasSubmitted) return;
    state.isSubmitting = true;
    el.btnRetrySubmit.disabled = true;
    el.retryStatusMsg.classList.remove('is-error');
    el.retryStatusMsg.textContent = '再送信しています…';

    submitWithUiTimeout(state.finalPayload, 6000, function () {
      state.hasSubmitted = true;
      if (state.screen === 'done') {
        el.retryStatusMsg.textContent = '';
        updateCompleteBanner('ok');
      }
    }, false).then(function (status) {
      state.isSubmitting = false;
      if (state.hasSubmitted) {
        return;
      }
      if (status === 'ok') {
        state.hasSubmitted = true;
        el.retryStatusMsg.textContent = '';
        el.retryStatusMsg.classList.remove('is-error');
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
    var ta = el.resultCode;
    var msg = el.copiedMsg;
    if (!state.resultCode) return;

    function done() {
      msg.textContent = 'コピーしました。メールまたは告知の投稿へのリプライ・DMで送ってください。';
    }

    function fallback() {
      ta.focus();
      ta.select();
      try {
        if (document.execCommand('copy')) {
          done();
          return;
        }
      } catch (e) {}
      msg.textContent = 'コピーできませんでした。コード全体を選択してコピーしてください。';
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(ta.value).then(done, fallback);
    } else {
      fallback();
    }
  }

  /* ---------- Init ---------- */
  function init() {
    el.btnVolume.addEventListener('click', handleVolumeClick);

    el.btnStart.addEventListener('click', function () {
      audio.stop();
      state.startedAt = new Date();
      state.trialOrder = shuffle(Data.CONDITIONS);
      state.results = [];
      state.phase = 'practice';
      state.trialIndex = 0;
      startTrial();
    });

    el.btnPlay.addEventListener('click', handleTrialPlayClick);
    el.formTrial.addEventListener('change', updateNextEnabled);
    el.formTrial.addEventListener('submit', handleTrialSubmit);

    el.formAttrs.addEventListener('change', function () {
      el.btnFinish.disabled = !attrsComplete();
    });
    el.formAttrs.addEventListener('submit', handleAttrsSubmit);

    el.btnRetrySubmit.addEventListener('click', handleRetrySubmit);
    el.btnCopy.addEventListener('click', handleCopyCode);

    // ページ非表示時に再生が凍結しないよう安全停止
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && audio.isPlaying) {
        audio.stop();
        if (state.screen === 'intro') {
          resetIntroPlayUI();
          el.noteIntro.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
        } else if (state.screen === 'trial') {
          setPlayingUI(false);
          el.trialAudioProgress.style.width = '0%';
          el.noteTrial.textContent = '別画面へ切り替わったため再生を停止しました。もう一度再生してください。';
          updateNextEnabled();
        }
      }
    });
  }

  init();
})();
