/**
 * Background Music Engine — "Muzhumathi (Instrumental)" by A. R. Rahman
 * --------------------------------------------------------------------------
 * Streams the official YouTube track via the YouTube IFrame Player API
 * (no downloaded copyrighted files needed) and loops cleanly at gentle volume.
 * Starts ONLY after visitor interaction (clicking "Open Invitation" or toggle).
 *
 * Alternative: to use your own local MP3 file instead, place it at
 *   `public/music.mp3`
 * and set:
 *   const CUSTOM_AUDIO_URL = './music.mp3';
 */

const CUSTOM_AUDIO_URL = './music.mp3';
const YOUTUBE_VIDEO_ID = 'isOZo5ONtdg'; // Optional fallback ID
const START_AT_SECONDS = 0; // Start right from the beginning (0:00)
const DEFAULT_VOLUME = 45;

class WeddingAudio {
  constructor() {
    this.isPlaying = false;
    this.customAudio = null;

    // YouTube IFrame API state
    this.ytPlayer = null;
    this.ytReady = false;
    this.ytFailed = false;
    this.pendingPlay = false;

    // Gentle Web Audio API fallback (only used if offline / YouTube blocked)
    this.ctx = null;
    this.masterGain = null;
    this.loopTimer = null;
    this.stepIndex = 0;
    this.droneNodes = [];
    this.notes = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
    this.melody = [
      0, 2, 3, 5, null, 4, 3, 2,
      0, 1, 2, 3, null, 2, 1, null,
      3, 4, 5, 6, null, 5, 4, 3,
      2, 3, 5, null, 3, 2, 0, null,
    ];

    if (CUSTOM_AUDIO_URL) {
      this.customAudio = new Audio(CUSTOM_AUDIO_URL);
      this.customAudio.loop = true;
      this.customAudio.preload = 'auto';
      this.customAudio.volume = 0.55;
    } else {
      this.initYouTube();
    }
  }

  initYouTube() {
    if (typeof window === 'undefined') return;

    // Create a valid on-screen small container so mobile Chrome/Safari & YouTube
    // do not throttle or block playback as a hidden/offscreen iframe
    let holder = document.getElementById('yt-bg-music');
    if (!holder) {
      holder = document.createElement('div');
      holder.id = 'yt-bg-music';
      holder.setAttribute('aria-hidden', 'true');
      holder.style.cssText =
        'position:fixed;width:200px;height:112px;left:12px;bottom:12px;opacity:0.01;pointer-events:none;z-index:1;overflow:hidden;border-radius:8px;';
      document.body.appendChild(holder);
    }

    const createPlayer = () => {
      if (this.ytPlayer || !window.YT || !window.YT.Player) return;
      try {
        this.ytPlayer = new window.YT.Player('yt-bg-music', {
          height: '112',
          width: '200',
          videoId: YOUTUBE_VIDEO_ID,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            loop: 1,
            playlist: YOUTUBE_VIDEO_ID,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            start: START_AT_SECONDS,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              this.ytReady = true;
              try {
                event.target.setVolume(DEFAULT_VOLUME);
              } catch {
                // Ignore volume error on iOS where hardware controls volume
              }
              if (this.pendingPlay && this.isPlaying) {
                this.pendingPlay = false;
                try {
                  event.target.seekTo(START_AT_SECONDS, true);
                  event.target.playVideo();
                } catch {
                  this.startFallback();
                }
              }
            },
            onStateChange: (event) => {
              // Ensure seamless loop restarting right at 0:20
              if (event.data === window.YT.PlayerState.ENDED && this.isPlaying) {
                try {
                  event.target.seekTo(START_AT_SECONDS, true);
                  event.target.playVideo();
                } catch {
                  // No-op
                }
              }
            },
            onError: (event) => {
              // Error 101/150/153 = embed restricted on this origin (common on HTTP LAN IPs)
              console.warn('YouTube embed error code:', event?.data);
              this.ytFailed = true;
              if (this.isPlaying) {
                this.startFallback();
              }
            },
          },
        });
      } catch {
        this.ytFailed = true;
      }
    };

    if (window.YT && window.YT.Player) {
      createPlayer();
      return;
    }

    const existingCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof existingCallback === 'function') existingCallback();
      createPlayer();
    };

    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        this.ytFailed = true;
        if (this.isPlaying) this.startFallback();
      };
      document.head.appendChild(script);
    }
  }

  // Fallback gentle ambient synth if offline or YouTube is blocked
  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  startDrone() {
    if (this.droneNodes.length > 0 || !this.ctx) return;
    [146.83, 220.0].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      gain.gain.value = idx === 0 ? 0.045 : 0.025;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      this.droneNodes.push({ osc, gain });
    });
  }

  pluckNote(freq) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 2.4);
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(0.08, now + 0.08);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    osc.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 3);
  }

  startFallback() {
    if (this.loopTimer || !this.ensureContext()) return;
    this.startDrone();
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.6, now + 1.2);
    const tick = () => {
      if (!this.isPlaying) return;
      const noteIdx = this.melody[this.stepIndex % this.melody.length];
      if (noteIdx !== null) this.pluckNote(this.notes[noteIdx]);
      this.stepIndex += 1;
    };
    tick();
    this.loopTimer = window.setInterval(tick, 980);
  }

  stopFallback() {
    if (this.loopTimer) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
    }
  }

  start() {
    if (this.isPlaying) return true;
    this.isPlaying = true;

    if (this.customAudio) {
      if (this.customAudio.currentTime < START_AT_SECONDS) {
        this.customAudio.currentTime = START_AT_SECONDS;
      }
      this.customAudio.play().catch(() => {});
      return true;
    }

    if (this.ytFailed) {
      this.startFallback();
      return true;
    }

    if (this.ytReady && this.ytPlayer) {
      try {
        this.ytPlayer.unMute?.();
        this.ytPlayer.setVolume(DEFAULT_VOLUME);
        this.ytPlayer.seekTo(START_AT_SECONDS, true);
        this.ytPlayer.playVideo();
      } catch {
        this.startFallback();
      }
    } else {
      // Player is still loading; auto-start as soon as onReady fires
      this.pendingPlay = true;
    }

    return true;
  }

  pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.pendingPlay = false;

    if (this.customAudio) {
      this.customAudio.pause();
      return;
    }

    if (this.ytReady && this.ytPlayer) {
      try {
        this.ytPlayer.pauseVideo();
      } catch {
        // No-op
      }
    }

    this.stopFallback();
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    return this.start();
  }
}

export const weddingAudio = new WeddingAudio();
