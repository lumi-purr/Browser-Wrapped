'use strict';
const tabs = Array.from(document.querySelectorAll('.feature-tab'));
const preview = document.getElementById('feature-image');
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    for (const other of tabs) other.setAttribute('aria-pressed', String(other === tab));
    preview.src = 'assets/' + tab.dataset.image;
    preview.alt = 'Sample extension: ' + tab.dataset.title;
    document.getElementById('feature-title').textContent = tab.dataset.title;
    document.getElementById('feature-caption').textContent = tab.dataset.caption;
  });
}
