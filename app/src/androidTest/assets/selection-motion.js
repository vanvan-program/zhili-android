(async () => {
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const frame = () => new Promise(requestAnimationFrame);
  const check = (ok, label) => { if (!ok) throw Error(label); };
  const bar = $('#bottomNav');
  const reduced = S.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const highlight = group => getComputedStyle(group, '::before');
  const press = (group, id) => group.querySelector('[data-id="' + id + '"]').click();

  async function settled(group, id) {
    await frame();
    await frame();
    await pause(240);
    await frame();
    const selected = group.querySelector('.active');
    check(selected?.dataset.id === id, 'selection ' + id);
    const style = highlight(group);
    const first = group.firstElementChild.getBoundingClientRect();
    const target = selected.getBoundingClientRect();
    const offset = new DOMMatrixReadOnly(style.transform).m41;
    check(Math.abs(first.left + offset - target.left) < 1,
      'position ' + id + ' (first=' + first.left + ', offset=' + offset +
      ', target=' + target.left + ', width=' + style.width + ', selection=' +
      style.getPropertyValue('--selection-x') + ')');
    check(Math.abs(parseFloat(style.width) - target.width) < 1, 'width ' + id);
    check(Math.abs(parseFloat(style.height) - target.height) < 1, 'height ' + id);
    check((parseFloat(style.transitionDuration) === 0) === reduced, 'motion preference ' + id);
    check(selected.contains(document.elementFromPoint(target.x + target.width / 2,
      target.y + target.height / 2)), 'hit target ' + id);
  }

  try {
    S.options = {...S.options, navSchedule: true};
    nav('today');
    await settled(bar, 'today');
    let slides = 0;
    bar.addEventListener('transitionrun', event => {
      if (event.pseudoElement === '::before' && event.propertyName === 'transform') slides++;
    });
    press(bar, 'settings');
    void highlight(bar).transform;
    check(bar.querySelector('[aria-current=page]').dataset.id === 'settings', 'immediate selection');
    await pause(40);
    press(bar, 'course');
    await settled(bar, 'course');
    check(reduced ? slides === 0 : slides > 0, 'navigation slide events: ' + slides);
    const modes = $('#view-course .segmented');
    press(modes, 'day');
    await settled(modes, 'day');
    press(modes, 'tasks');
    await settled(modes, 'tasks');
    press(bar, 'archive');
    const search = $('.archive-modes');
    press(search, 'ai');
    await settled(search, 'ai');
    press(search, 'search');
    await settled(search, 'search');

    S.options = {...S.options, navSchedule: false, theme: 'dark'};
    draw();
    await settled(bar, 'archive');
    nav('course');
    check(!bar.querySelector('.active') && highlight(bar).content === 'none', 'hidden schedule tab');
    press(bar, 'settings');
    await settled(bar, 'settings');
    modal('动效检查', '', '');
    await pause(200);
    closeSheet();
    check(!sheet.open && sheet.inert, 'immediate dismissal');
    modal('再次打开', '', '');
    await pause(240);
    check(sheet.open && !sheet.inert && getComputedStyle(sheet).opacity === '1', 'interrupted close');
    closeSheet();
    await pause(200);
    check(getComputedStyle(sheet).display === 'none', 'finished close');
    window.selectionMotionResult = {ok: true, reduced, slides, tabs: [5, 4]};
  } catch (error) {
    window.selectionMotionResult = {error: String(error)};
  }
})();
