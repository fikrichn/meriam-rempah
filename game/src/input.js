// Meriam & Rempah — keyboard and mouse.
// One file, one job: read the helm and the guns, nothing else.

export function makeInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false,
    sailUp: false, sailDown: false,
    mouseX: 0, mouseY: 0, mouseDown: false, clicked: false,
    keys: {},
  };

  const keymap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  window.addEventListener('keydown', (e) => {
    if (keymap[e.code]) {
      input[keymap[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'KeyW' && !e.repeat) input.sailUp = true;
    if (e.code === 'KeyS' && !e.repeat) input.sailDown = true;
    if (e.code === 'Space') { input.clicked = true; e.preventDefault(); }
    input.keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => {
    if (keymap[e.code]) input[keymap[e.code]] = false;
    input.keys[e.code] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    input.clicked = true;
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  return input;
}
