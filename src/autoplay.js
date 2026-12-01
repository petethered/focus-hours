// A page handed back when a block lifts shouldn't start playing on its own: the
// video you were stopped from watching would otherwise pick up mid-sentence, and
// at the end of a window every freed tab would start at once. Media stays paused
// until the first real click or key press in the page.
//
// This runs inside the page through chrome.scripting, which sends only the
// function's source, so it must stand alone: no imports, nothing from module scope.
export function holdAutoplay(doc = document) {
  const GESTURES = ['pointerdown', 'keydown'];
  const isMedia = (node) => typeof node?.pause === 'function' && 'paused' in node;
  const pause = (event) => {
    if (isMedia(event.target)) event.target.pause();
  };
  const release = (event) => {
    if (!event.isTrusted) return;
    doc.removeEventListener('play', pause, true);
    for (const type of GESTURES) doc.removeEventListener(type, release, true);
  };

  // The injection can land after the player has already started.
  for (const media of doc.querySelectorAll('video, audio')) media.pause();
  // 'play' doesn't bubble, so it's caught on the way down instead.
  doc.addEventListener('play', pause, true);
  // Capture runs before the page's own handlers, so the click that means "play"
  // releases the hold before the player acts on it.
  for (const type of GESTURES) doc.addEventListener(type, release, true);
}
