'use strict';
// Historical source image remains inert until a reader opts in.
const programArtButton = document.getElementById('load-program-art');
const programArtGate = document.getElementById('program-art-gate');
const programArtTemplate = document.getElementById('program-art-template');
if (programArtButton && programArtGate && programArtTemplate) {
  programArtButton.hidden = false;
  programArtButton.addEventListener('click', () => {
    const image = programArtTemplate.content.cloneNode(true);
    programArtGate.replaceChildren(image);
    programArtGate.tabIndex = -1;
    programArtGate.focus();
  }, {once: true});
}
