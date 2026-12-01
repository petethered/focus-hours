import { test } from 'node:test';
import assert from 'node:assert/strict';
import { holdAutoplay } from '../src/autoplay.js';

function fakeMedia({ playing = false } = {}) {
  return {
    paused: !playing,
    pause() {
      this.paused = true;
    },
  };
}

function fakeDocument(media = []) {
  const listeners = new Map();
  return {
    querySelectorAll: () => media,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type, event) {
      for (const fn of [...(listeners.get(type) ?? [])]) fn(event);
    },
  };
}

function play(doc, media) {
  media.paused = false;
  doc.dispatch('play', { target: media });
}

test('pauses media already playing when injected', () => {
  const video = fakeMedia({ playing: true });
  holdAutoplay(fakeDocument([video]));
  assert.equal(video.paused, true);
});

test('pauses media that starts before any gesture', () => {
  const doc = fakeDocument();
  const video = fakeMedia();
  holdAutoplay(doc);
  play(doc, video);
  assert.equal(video.paused, true);
});

test('lets media play after a real click or key press', () => {
  for (const gesture of ['pointerdown', 'keydown']) {
    const doc = fakeDocument();
    const video = fakeMedia();
    holdAutoplay(doc);
    doc.dispatch(gesture, { isTrusted: true });
    play(doc, video);
    assert.equal(video.paused, false, gesture);
  }
});

test('ignores synthetic gestures from page scripts', () => {
  const doc = fakeDocument();
  const video = fakeMedia();
  holdAutoplay(doc);
  doc.dispatch('pointerdown', { isTrusted: false });
  play(doc, video);
  assert.equal(video.paused, true);
});

test('leaves non-media play targets alone', () => {
  const doc = fakeDocument();
  holdAutoplay(doc);
  assert.doesNotThrow(() => doc.dispatch('play', { target: {} }));
});
