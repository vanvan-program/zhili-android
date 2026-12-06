// Observe the rendered surface after the production touch handlers run.
const reduced = S.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
let surface, navigation, offsets, landing, group, selectionStart, selectionShift;
const indicatorX = () => {
  const matrix = group && getComputedStyle(group, '::before').transform;
  return !matrix || matrix === 'none' ? 0 : new DOMMatrixReadOnly(matrix).m41;
};
document.addEventListener('touchstart', event => {
  navigation = !!event.target.closest('#bottomNav');
  surface = tab === 'course' && !navigation ? $('#agendaContent') : $('.view.active');
  group = event.target.closest('#bottomNav,#view-course .segmented');
  selectionStart = indicatorX();
  selectionShift = 0;
  offsets = [];
  landing = 0;
}, {passive:true});
document.addEventListener('touchmove', () => {
  const matrix = getComputedStyle(surface).transform;
  offsets.push(matrix === 'none' ? 0 : new DOMMatrixReadOnly(matrix).m41);
  selectionShift = indicatorX() - selectionStart;
}, {passive:true});
function readLanding() {
  const target = navigation ? $('.view.active') : surface;
  for (const animation of target.getAnimations()) {
    const from = animation.effect.getKeyframes()[0].transform;
    if (from && from !== 'none') landing = new DOMMatrixReadOnly(from).m41;
  }
}
document.addEventListener('touchend', readLanding);
document.addEventListener('touchcancel', readLanding);
window.checkSwipeMotion = (direction, completed) => {
  const dragged = offsets.some(x => x * direction < -2);
  if (group && (reduced || !completed ? Math.abs(selectionShift) > 1 : selectionShift * direction < 2)) {
    throw Error('Selection did not track swipe: ' + selectionShift);
  }
  if (!offsets.length || (reduced ? offsets.some(x => x !== 0) || landing !== 0 :
      !dragged || landing * direction * (completed ? 1 : -1) <= 0)) {
    throw Error(JSON.stringify({direction, completed, reduced, offsets, landing}));
  }
};

window.checkInterruptedSwipes = () => {
  const target = $('#todayFocus');
  const finger = x => new Touch({identifier:1, target, clientX:x, clientY:180});
  function send(type, x) {
    const point = finger(x);
    target.dispatchEvent(new TouchEvent(type, {bubbles:true, cancelable:true,
      touches:type === 'touchend' || type === 'touchcancel' ? [] : [point], changedTouches:[point]}));
  }
  for (const end of ['touchend', 'touchcancel']) {
    send('touchstart', 200);
    send('touchmove', 177);
    send(end, 177);
    window.checkSwipeMotion(1, false);
    if (boardDateKey || $('.swipe-dragging')) throw Error('short or cancelled drag changed the date');
  }
  // The next swipe begins while the previous arrival is still settling.
  for (const direction of [1, -1]) {
    send('touchstart', 200);
    send('touchmove', 200 - direction * 75);
    send('touchend', 200 - direction * 75);
  }
  if (boardDateKey || $('.swipe-dragging')) throw Error('quick reversal lost the current date');
};
