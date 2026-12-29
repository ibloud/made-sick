'use strict';
// The inert template creates no external connection until a reader requests the official player.
const artistVideoButton = document.getElementById('load-artist-video');
const artistVideoGate = document.getElementById('artist-video-gate');
const artistVideoTemplate = document.getElementById('artist-video-template');
if (artistVideoButton && artistVideoGate && artistVideoTemplate) {
  artistVideoButton.hidden = false;
  artistVideoButton.addEventListener('click', () => {
    const video = artistVideoTemplate.content.cloneNode(true);
    artistVideoGate.replaceChildren(video);
    const iframe = artistVideoGate.querySelector('iframe');
    if (iframe) iframe.focus();
  }, { once: true });
}
