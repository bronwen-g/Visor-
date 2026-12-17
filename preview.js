const previewForm = document.querySelector('#access form');
previewForm.addEventListener('submit', event => {
  event.preventDefault();
  previewForm.reset();
  document.querySelector('#join').hidden = true;
  const thanks = document.querySelector('#thanks');
  thanks.hidden = false;
  document.querySelector('#access').setAttribute('aria-labelledby','thanksTitle');
  thanks.focus();
});
