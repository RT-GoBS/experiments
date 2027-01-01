(function (root) {
  'use strict';

  /**
   * E1 音声再生エンジン（凍結対策3点実装、D2検証済み実装からの移植）
   * 1. ユーザー操作を起点に AudioContext を生成・再開（resume タイムアウト付き待機）
   * 2. ウォッチドッグ（currentTime の進行停滞監視 + 最大再生時間監視）で再生停止・凍結を検知し自動復帰
   * 3. Web Audio 失敗・凍結・file:// 制約時に HTML5 <audio> 要素へ自動フォールバック
   */
  function AudioEngine() {
    this.ctx = null;
    this.gainNode = null;
    this.bufferCache = {};
    this.volume = 0.8;
    this.preferHtmlAudio = (typeof location !== 'undefined' && location.protocol === 'file:');

    this.activePlayId = 0;
    this.currentSource = null;
    this.currentAudioEl = null;
    this.watchdogInterval = null;
    this.hardTimeout = null;
    this.progressRaf = null;
    this.isPlaying = false;
    this.currentCallbacks = null;
    this.fallbackCount = 0;
  }

  AudioEngine.prototype.setVolume = function (val) {
    var v = Math.max(0.05, Math.min(1.0, Number(val)));
    if (!isNaN(v)) {
      this.volume = Math.round(v * 100) / 100;
    }
    if (this.gainNode && this.ctx) {
      try {
        this.gainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      } catch (e) {
        this.gainNode.gain.value = this.volume;
      }
    }
    if (this.currentAudioEl) {
      try {
        this.currentAudioEl.volume = this.volume;
      } catch (e) {
        // iOS Safari 等では audio.volume は読み取り専用のため無視
      }
    }
  };

  AudioEngine.prototype.getVolume = function () {
    return this.volume;
  };

  AudioEngine.prototype._clearTimers = function () {
    if (this.watchdogInterval !== null) {
      clearInterval(this.watchdogInterval);
      this.watchdogInterval = null;
    }
    if (this.hardTimeout !== null) {
      clearTimeout(this.hardTimeout);
      this.hardTimeout = null;
    }
    if (this.progressRaf !== null) {
      cancelAnimationFrame(this.progressRaf);
      this.progressRaf = null;
    }
  };

  AudioEngine.prototype.stop = function () {
    this.activePlayId += 1;
    this._clearTimers();
    this.isPlaying = false;

    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop(0);
      } catch (e) {
        // 既に終了している場合は無視
      }
      try {
        this.currentSource.disconnect();
      } catch (e) {}
      this.currentSource = null;
    }

    if (this.currentAudioEl) {
      try {
        this.currentAudioEl.onended = null;
        this.currentAudioEl.onerror = null;
        this.currentAudioEl.pause();
        this.currentAudioEl.currentTime = 0;
      } catch (e) {}
      this.currentAudioEl = null;
    }

    var cb = this.currentCallbacks;
    this.currentCallbacks = null;
    if (cb && typeof cb.onStop === 'function') {
      cb.onStop();
    }
  };

  /**
   * 対策①：ユーザー操作を起点に AudioContext を初期化・再開する
   * WebKit のユーザー操作有効期限（約1000ms）内にフォールバックできるよう 350ms でタイムアウトする。
   */
  AudioEngine.prototype._ensureContextReady = function () {
    var self = this;
    var AudioCtx = root.AudioContext || root.webkitAudioContext;
    if (!AudioCtx) {
      return Promise.reject(new Error('Web Audio API 非対応'));
    }

    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this.volume;
      this.gainNode.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'running') {
      return Promise.resolve(this.ctx);
    }

    // suspended または interrupted 状態からの再開をタイムアウト付きで待機
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) {
          settled = true;
          reject(new Error('AudioContext resume timeout'));
        }
      }, 350);

      try {
        var p = self.ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(function () {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              if (self.ctx && self.ctx.state === 'running') {
                resolve(self.ctx);
              } else {
                reject(new Error('AudioContext not running: ' + (self.ctx ? self.ctx.state : 'null')));
              }
            }
          }).catch(function (err) {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              reject(err);
            }
          });
        } else {
          settled = true;
          clearTimeout(timer);
          resolve(self.ctx);
        }
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      }
    });
  };

  AudioEngine.prototype._resetContext = function () {
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch (e) {}
    }
    this.ctx = null;
    this.gainNode = null;
    this.bufferCache = {};
  };

  AudioEngine.prototype._loadBuffer = function (url) {
    var self = this;
    if (this.bufferCache[url]) {
      return Promise.resolve(this.bufferCache[url]);
    }

    var controller = (typeof AbortController === 'function') ? new AbortController() : null;
    var fetchOpts = controller ? { signal: controller.signal } : undefined;
    var fetchTimedOut = false;

    var fetchWithTimeout = new Promise(function (resolve, reject) {
      var timer = setTimeout(function () {
        fetchTimedOut = true;
        if (controller) {
          try {
            controller.abort();
          } catch (e) {}
        }
        reject(new Error('Audio fetch timeout: ' + url));
      }, 10000);

      fetch(url, fetchOpts).then(
        function (res) {
          clearTimeout(timer);
          if (!fetchTimedOut) {
            resolve(res);
          }
        },
        function (err) {
          clearTimeout(timer);
          if (!fetchTimedOut) {
            reject(err);
          }
        }
      );
    });

    return fetchWithTimeout
      .then(function (res) {
        if (!res.ok) {
          throw new Error('HTTP ' + res.status + ': ' + url);
        }
        return res.arrayBuffer();
      })
      .then(function (arrayBuf) {
        return new Promise(function (resolve, reject) {
          if (!self.ctx) {
            reject(new Error('AudioContext lost'));
            return;
          }
          var settled = false;
          function done(decoded) {
            if (!settled) {
              settled = true;
              resolve(decoded);
            }
          }
          function fail(err) {
            if (!settled) {
              settled = true;
              reject(err || new Error('decodeAudioData failed'));
            }
          }
          var p = self.ctx.decodeAudioData(arrayBuf, done, fail);
          if (p && typeof p.then === 'function') {
            p.then(done, fail);
          }
        });
      })
      .then(function (decoded) {
        self.bufferCache[url] = decoded;
        return decoded;
      });
  };

  /**
   * 事前読み込み（Web Audio のバッファキャッシュを温める・失敗しても無視）
   */
  AudioEngine.prototype.preload = function (urls) {
    var self = this;
    if (this.preferHtmlAudio || !this.ctx || this.ctx.state !== 'running') {
      return;
    }
    (urls || []).forEach(function (url) {
      if (url && !self.bufferCache[url]) {
        self._loadBuffer(url).catch(function () {});
      }
    });
  };

  AudioEngine.prototype._recordFallback = function () {
    this.fallbackCount += 1;
    // 複数回フォールバックが発生した環境では以後の遅延を避けるため <audio> 優先へ切り替える
    if (this.fallbackCount >= 2) {
      this.preferHtmlAudio = true;
    }
  };

  /**
   * ユーザー操作ハンドラから呼び出すこと。
   * options: { url, durationSec, onStart, onProgress, onEnded, onError, onFallback, onStop }
   */
  AudioEngine.prototype.play = function (options) {
    var self = this;
    this.stop();

    var playId = this.activePlayId;
    var url = options.url;
    var expectedDur = options.durationSec || 13.1;
    this.currentCallbacks = options;
    // 非同期準備中（resume / fetch / decode）から再生中状態とし、停止操作・visibilitychange と整合させる
    this.isPlaying = true;

    if (this.preferHtmlAudio) {
      this._playWithHtmlAudio(playId, url, expectedDur, options, false);
      return;
    }

    // 対策①：ユーザー操作起点で AudioContext を再開し、失敗時は AudioContext を作り直すか <audio> へフォールバック
    this._ensureContextReady()
      .catch(function () {
        if (playId !== self.activePlayId) return Promise.reject(new Error('cancelled'));
        self._resetContext();
        return self._ensureContextReady();
      })
      .then(function () {
        if (playId !== self.activePlayId) return null;
        return self._loadBuffer(url);
      })
      .then(function (buffer) {
        if (!buffer || playId !== self.activePlayId) return;
        self._playWithWebAudio(playId, url, buffer, expectedDur, options);
      })
      .catch(function () {
        if (playId !== self.activePlayId) return;
        // 対策③：<audio> 要素への自動フォールバック
        self._recordFallback();
        if (typeof options.onFallback === 'function') {
          options.onFallback('html-audio');
        }
        self._playWithHtmlAudio(playId, url, expectedDur, options, true);
      });
  };

  AudioEngine.prototype._playWithWebAudio = function (playId, url, buffer, expectedDur, options) {
    var self = this;
    if (!this.ctx || !this.gainNode || playId !== this.activePlayId) {
      return;
    }

    var source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.gainNode);
    this.gainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime);

    var duration = buffer.duration || expectedDur;
    var startCtxTime = this.ctx.currentTime;
    var lastCtxTime = startCtxTime;
    var stallTicks = 0;
    var finished = false;

    this.currentSource = source;
    this.isPlaying = true;

    function cleanupSource() {
      try {
        source.onended = null;
        source.stop(0);
      } catch (e) {}
      try {
        source.disconnect();
      } catch (e) {}
      if (self.currentSource === source) {
        self.currentSource = null;
      }
    }

    function finishNormally() {
      if (finished || playId !== self.activePlayId) return;
      finished = true;
      self._clearTimers();
      cleanupSource();
      self.isPlaying = false;
      self.currentCallbacks = null;
      if (typeof options.onProgress === 'function') {
        options.onProgress(1);
      }
      if (typeof options.onEnded === 'function') {
        options.onEnded('webaudio');
      }
    }

    function handleFreezeAndRecover() {
      if (finished || playId !== self.activePlayId) return;
      finished = true;
      self._clearTimers();
      cleanupSource();

      // 対策②＋③：凍結を検知したら AudioContext をリセットし <audio> フォールバックで復帰再生
      self._resetContext();
      self._recordFallback();
      if (typeof options.onFallback === 'function') {
        options.onFallback('watchdog-recover');
      }
      self._playWithHtmlAudio(playId, url, expectedDur, options, true);
    }

    source.onended = function () {
      finishNormally();
    };

    try {
      source.start(0);
    } catch (err) {
      handleFreezeAndRecover();
      return;
    }

    if (typeof options.onStart === 'function') {
      options.onStart('webaudio');
    }

    // 進捗更新ループ
    function tickProgress() {
      if (finished || playId !== self.activePlayId || !self.ctx) return;
      var elapsed = self.ctx.currentTime - startCtxTime;
      var ratio = Math.max(0, Math.min(1, elapsed / duration));
      if (typeof options.onProgress === 'function') {
        options.onProgress(ratio);
      }
      self.progressRaf = requestAnimationFrame(tickProgress);
    }
    this.progressRaf = requestAnimationFrame(tickProgress);

    // 対策②：ウォッチドッグ（AudioContext.currentTime が停滞していないか350msごとに監視）
    this.watchdogInterval = setInterval(function () {
      if (finished || playId !== self.activePlayId) return;
      if (!self.ctx || self.ctx.state !== 'running') {
        stallTicks += 1;
      } else {
        var now = self.ctx.currentTime;
        if (now <= lastCtxTime + 0.005) {
          stallTicks += 1;
        } else {
          stallTicks = 0;
          lastCtxTime = now;
        }
        // onended が発火しないまま終了時刻を過ぎた場合の安全終了
        if (now - startCtxTime >= duration + 0.25) {
          finishNormally();
          return;
        }
      }
      if (stallTicks >= 2) {
        handleFreezeAndRecover();
      }
    }, 350);

    // 対策②：絶対タイムアウト（期待秒数 + 1.5秒で必ず復帰または完了）
    this.hardTimeout = setTimeout(function () {
      if (finished || playId !== self.activePlayId) return;
      var elapsed = self.ctx ? (self.ctx.currentTime - startCtxTime) : 0;
      if (elapsed >= duration * 0.95) {
        finishNormally();
      } else {
        handleFreezeAndRecover();
      }
    }, Math.round((duration + 1.5) * 1000));
  };

  /**
   * 対策③：HTML5 <audio> 要素によるフォールバック再生（ウォッチドッグ付き）
   */
  AudioEngine.prototype._playWithHtmlAudio = function (playId, url, expectedDur, options, isFallback) {
    var self = this;
    if (playId !== this.activePlayId) return;

    var audio = new Audio();
    audio.preload = 'auto';
    audio.setAttribute('playsinline', '');
    audio.src = url;
    try {
      audio.volume = this.volume;
    } catch (e) {}

    this.currentAudioEl = audio;
    this.isPlaying = true;

    var finished = false;
    var startNotified = false;
    var requestBeganWall = Date.now();
    var playBeganWall = null;
    var hasProgressed = false;
    var lastPos = 0;
    var stallTicks = 0;

    function notifyStartOnce() {
      if (startNotified || finished || playId !== self.activePlayId) return;
      startNotified = true;
      if (typeof options.onStart === 'function') {
        options.onStart(isFallback ? 'html-audio-fallback' : 'html-audio');
      }
    }

    function cleanupAudio() {
      try {
        audio.onended = null;
        audio.onerror = null;
        if (!audio.paused && !audio.ended) {
          audio.pause();
        }
      } catch (e) {}
      if (self.currentAudioEl === audio) {
        self.currentAudioEl = null;
      }
    }

    function finishNormally() {
      if (finished || playId !== self.activePlayId) return;
      finished = true;
      self._clearTimers();
      cleanupAudio();
      self.isPlaying = false;
      self.currentCallbacks = null;
      if (typeof options.onProgress === 'function') {
        options.onProgress(1);
      }
      if (typeof options.onEnded === 'function') {
        options.onEnded('html-audio');
      }
    }

    function failAudio(errMsg) {
      if (finished || playId !== self.activePlayId) return;
      finished = true;
      self._clearTimers();
      cleanupAudio();
      self.isPlaying = false;
      self.currentCallbacks = null;
      if (typeof options.onError === 'function') {
        options.onError(errMsg || '音声を再生できませんでした。もう一度再生ボタンを押してください。');
      }
    }

    audio.onended = function () {
      finishNormally();
    };

    audio.onerror = function () {
      failAudio('音声ファイルの読み込みまたは再生に失敗しました。もう一度お試しください。');
    };

    function tickProgress() {
      if (finished || playId !== self.activePlayId) return;
      var dur = (audio.duration && isFinite(audio.duration) && audio.duration > 0) ? audio.duration : expectedDur;
      var ratio = Math.max(0, Math.min(1, (audio.currentTime || 0) / dur));
      if (typeof options.onProgress === 'function') {
        options.onProgress(ratio);
      }
      self.progressRaf = requestAnimationFrame(tickProgress);
    }
    this.progressRaf = requestAnimationFrame(tickProgress);

    // <audio> 側のウォッチドッグ（初期バッファリング猶予付き停滞検知・終了漏れ防止）
    this.watchdogInterval = setInterval(function () {
      if (finished || playId !== self.activePlayId) return;
      var dur = (audio.duration && isFinite(audio.duration) && audio.duration > 0) ? audio.duration : expectedDur;
      var pos = audio.currentTime || 0;
      if (audio.ended || pos >= dur - 0.03) {
        finishNormally();
        return;
      }

      if (pos > 0.005) {
        if (!hasProgressed) {
          hasProgressed = true;
          playBeganWall = Date.now();
          lastPos = pos;
          stallTicks = 0;
          notifyStartOnce();
          return;
        }
        if (pos <= lastPos + 0.005) {
          stallTicks += 1;
        } else {
          stallTicks = 0;
          lastPos = pos;
        }
      } else {
        // 初期ネットワーク読み込み中（pos === 0）は 3.2 秒で切らず最大 12 秒まで待つ
        var waitSec = (Date.now() - requestBeganWall) / 1000;
        if (waitSec >= 12.0) {
          failAudio('音声の読み込みに時間がかかっています。通信環境を確認してもう一度再生ボタンを押してください。');
        }
        return;
      }

      // 再生開始後の停滞検知時、1回だけ再生復帰を試みる
      if (stallTicks === 4) {
        try {
          var retryP = audio.play();
          if (retryP && typeof retryP.catch === 'function') {
            retryP.catch(function () {});
          }
        } catch (e) {}
      }
      if (stallTicks >= 7) {
        failAudio('音声の再生が途中で止まりました。もう一度再生ボタンを押してください。');
        return;
      }
      // 再生開始から期待秒数 + 2.5秒以上経っても終了していない場合の最終処理
      if (playBeganWall !== null) {
        var elapsedSincePlay = (Date.now() - playBeganWall) / 1000;
        if (elapsedSincePlay >= dur + 2.5) {
          if (pos >= dur * 0.92) {
            finishNormally();
          } else if (stallTicks > 0 || audio.paused) {
            failAudio('音声の再生が完了しませんでした。もう一度再生ボタンを押してください。');
          }
        }
      }
    }, 400);

    // ネットワーク遅延で再生自体が始まらない場合の全体ガード（初期ロード12秒 + 再生長）
    this.hardTimeout = setTimeout(function () {
      if (finished || playId !== self.activePlayId) return;
      var dur = (audio.duration && isFinite(audio.duration) && audio.duration > 0) ? audio.duration : expectedDur;
      var pos = audio.currentTime || 0;
      if (pos >= dur * 0.92) {
        finishNormally();
      } else if (stallTicks > 0 || audio.paused || !hasProgressed) {
        failAudio('音声の読み込みまたは再生が完了しませんでした。もう一度再生ボタンを押してください。');
      }
    }, Math.round((expectedDur + 12.0) * 1000));

    try {
      var playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(
          function () {
            notifyStartOnce();
          },
          function () {
            // 次回タップで同期的に <audio> 再生できるようフォールバック優先にする
            self.preferHtmlAudio = true;
            failAudio('ブラウザの制限で再生できませんでした。もう一度再生ボタンをタップしてください。');
          }
        );
      } else {
        notifyStartOnce();
      }
    } catch (err) {
      this.preferHtmlAudio = true;
      failAudio('音声を再生できませんでした。もう一度再生ボタンを押してください。');
    }
  };

  root.E1AudioEngine = AudioEngine;
})(typeof self !== 'undefined' ? self : this);
