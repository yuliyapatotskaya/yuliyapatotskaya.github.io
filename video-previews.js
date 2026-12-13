// The same player is reused across hovers, avoiding repeated YouTube startup.
export function previewController({ prepare, show, hint, start, duration = 8000, schedule = setTimeout, cancel = clearTimeout }) {
  let player, wanted = false, ready = false, playing = false, hoverTimer, endTimer, loadTimer;
  const clear = () => { cancel(hoverTimer); cancel(endTimer); cancel(loadTimer); };
  const stop = () => {
    wanted = false; playing = false; clear(); player?.pauseVideo(); show(false); hint('idle');
  };
  const fail = () => { stop(); hint('unavailable'); };
  const play = () => {
    if (!wanted || !ready) return;
    player.mute();
    player.seekTo(start, true);
    player.playVideo();
    cancel(loadTimer); loadTimer = schedule(fail, 15000);
  };
  return {
    enter() {
      if (wanted) return;
      wanted = true;
      hoverTimer = schedule(() => { if (!wanted) return; hint('loading'); loadTimer = schedule(fail, 15000); prepare(); play(); }, 250);
    },
    ready(value) { player = value; ready = true; player.mute(); if (wanted) play(); },
    state(value) {
      if (value === 1) {
        if (!wanted) { player?.pauseVideo(); return; }
        cancel(loadTimer); show(true); hint('playing');
        if (!playing) { playing = true; endTimer = schedule(stop, duration); }
      }
      if (value === 0 && wanted) stop();
    },
    stop, fail,
  };
}

let apiPromise;
function youtubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { previous?.(); resolve(window.YT); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api'; script.async = true;
    script.onerror = () => reject(new Error('YouTube unavailable'));
    document.head.append(script);
  });
  return apiPromise;
}

function iframe(videoId, { preview = false, start = 0, title = '' } = {}) {
  const frame = document.createElement('iframe');
  const params = new URLSearchParams({ autoplay: preview ? '0' : '1', playsinline: '1', rel: '0', mute: preview ? '1' : '0', controls: preview ? '0' : '1' });
  if (preview) {
    params.set('enablejsapi', '1'); params.set('origin', location.origin);
    params.set('start', String(start)); params.set('end', String(start + 8)); params.set('disablekb', '1');
    frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true');
  }
  frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params}`;
  frame.title = preview ? 'Muted short video preview' : title;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = !preview; frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.className = preview ? 'preview-frame' : 'full-video-frame';
  return frame;
}

if (typeof document !== 'undefined') {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(any-hover: hover)');
  const controllers = new Set();
  const stopAll = () => controllers.forEach(controller => controller.stop());
  const allowed = () => !motion.matches && !navigator.connection?.saveData;
  document.querySelectorAll('[data-video-card]').forEach(card => {
    const trigger = card.querySelector('[data-youtube]');
    if (!trigger) return;
    const target = card.closest('.featured-project, .research-note, .industry-feature') || card;
    const label = trigger.querySelector('.preview-hint');
    let preparing = false, fullPlayer;
    const start = Number(card.dataset.previewStart) || 0;
    const controller = previewController({
      start,
      prepare,
      show(visible) { card.classList.toggle('is-previewing', visible); },
      hint(state) {
        card.dataset.previewState = state;
        if (label) label.textContent = ({ idle: 'Hover for an 8-second preview', loading: 'Loading muted preview…', playing: 'Muted preview · 8 seconds', unavailable: 'Preview unavailable · Watch full demo' })[state];
      },
    });
    controllers.add(controller);
    function prepare() {
      if (preparing || !allowed()) return;
      preparing = true;
      youtubeApi().then(YT => {
        const frame = iframe(card.dataset.videoId, { preview: true, start });
        trigger.append(frame);
        new YT.Player(frame, { events: {
          onReady: event => controller.ready(event.target),
          onStateChange: event => controller.state(event.data),
          onError: () => controller.fail(),
        } });
      }).catch(() => { preparing = false; controller.fail(); });
    }
    const enter = () => {
      if (!allowed() || fullPlayer) return;
      controllers.forEach(other => { if (other !== controller) other.stop(); });
      controller.enter();
    };
    target.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') enter(); });
    target.addEventListener('pointerleave', () => controller.stop());
    trigger.addEventListener('focus', enter);
    trigger.addEventListener('blur', () => controller.stop());
    // Warm only nearby players; reduced-motion and data-saving visitors opt out.
    if (hover.matches && allowed() && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { prepare(); observer.disconnect(); }
      }, { rootMargin: '250px' });
      observer.observe(card);
    }
    function closeVideo() {
      if (!fullPlayer) return;
      fullPlayer.remove(); trigger.hidden = false; card.classList.remove('is-playing');
      trigger.focus(); controller.stop(); fullPlayer = null;
    }
    trigger.addEventListener('click', event => {
      event.preventDefault(); stopAll();
      fullPlayer = document.createElement('div'); fullPlayer.className = 'full-video';
      const player = iframe(trigger.dataset.youtube, { title: trigger.dataset.videoTitle });
      const close = document.createElement('button');
      close.type = 'button'; close.className = 'video-close'; close.textContent = 'Close video';
      close.addEventListener('click', closeVideo); fullPlayer.append(player, close);
      trigger.hidden = true; card.append(fullPlayer); card.classList.add('is-playing'); player.focus();
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') closeVideo(); });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
  motion.addEventListener('change', () => { if (motion.matches) stopAll(); });
}
