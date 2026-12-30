// The thin HTML layer: loading bar, prompts, messages.
const $ = (id) => document.getElementById(id);

export function createUI() {
  let toastTimer, promptHtml = null;

  $('help-toggle').addEventListener('click', (e) => {
    const list = $('help-list');
    list.hidden = !list.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!list.hidden));
    e.currentTarget.blur();                                    // so Space keeps meaning "jump"
  });

  return {
    touch: matchMedia('(pointer: coarse)').matches,
    progress(fraction) { $('loading-bar').style.width = `${Math.round(fraction * 100)}%`; },
    ready() { $('loading').classList.add('done'); },
    fail(message) { $('loading').classList.remove('done'); $('loading-text').textContent = message; },
    toast(message, seconds = 3.5) {
      $('toast').textContent = message;
      $('toast').classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => $('toast').classList.remove('show'), seconds * 1000);
    },
    // `html` must be a string written in this project, never player input.
    prompt(html) {
      if (html === promptHtml) return;
      promptHtml = html;
      $('prompt').hidden = !html;
      if (html) $('prompt').innerHTML = html;
    },
  };
}
