{
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const NS = 'http://www.w3.org/2000/svg';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const toggleMotion = $('#motion-toggle');
let paused = false;
const still = () => motion.matches || paused;
function showMotionControl() {
  toggleMotion.hidden = motion.matches;
}
showMotionControl();
motion.addEventListener('change', showMotionControl);

function watchVisibility(element, callback) {
  if (!('IntersectionObserver' in window)) {
    callback(true);
    return;
  }
  const observer = new IntersectionObserver(([entry]) => callback(entry.isIntersecting));
  observer.observe(element);
}

$$('[data-motion]').forEach((element) => {
  watchVisibility(element, (visible) => element.toggleAttribute('data-visible', visible));
});

const menuButton = $('.menu-toggle');
const menu = $('#mobile-nav');
const mobileNav = matchMedia('(max-width: 600px)');
function closeMenu(restoreFocus = false) {
  menu.hidden = true;
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open menu');
  if (restoreFocus) menuButton.focus();
}
function fitNav() {
  const focusInMenu = menu.contains(document.activeElement) || document.activeElement === menuButton;
  closeMenu();
  menuButton.hidden = !mobileNav.matches;
  if (focusInMenu && !mobileNav.matches) $('.nav a').focus();
}
menuButton.addEventListener('click', () => {
  if (!menu.hidden) {
    closeMenu();
    return;
  }
  menu.hidden = false;
  menuButton.setAttribute('aria-expanded', 'true');
  menuButton.setAttribute('aria-label', 'Close menu');
  menu.querySelector('a').focus();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !menu.hidden) closeMenu(true);
});
menu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    closeMenu();
    const destination = $(link.hash);
    destination.tabIndex = -1;
    destination.focus({ preventScroll: true });
  });
});
mobileNav.addEventListener('change', fitNav);
document.body.classList.add('nav-ready');
fitNav();

/* Systems under pressure */
const systems = $('#systems');
const traffic = $('#traffic');
const addServer = $('#add-server');
const removeServer = $('#remove-server');
const challenge = $('#challenge');
const serverUnits = $$('[data-server]');
const serverPaths = $$('[data-server-line]');
const perServer = 800;
const initialSystem = { traffic: 650, servers: 1, challenge: 'ready', outage: false };
const system = { ...initialSystem };

function updateSystem() {
  const wasOverloaded = systems.dataset.state === 'over';
  const capacity = system.servers * perServer;
  const utilization = system.traffic / capacity;
  const overloaded = utilization > 1;
  const busy = utilization > .9;
  const latency = Math.round(30 + 90 * utilization ** 3 + Math.max(0, utilization - 1) * 1000);
  systems.dataset.state = overloaded ? 'over' : busy ? 'busy' : 'steady';
  systems.style.setProperty('--dash-gap', Math.round(36 - system.traffic / 90));
  systems.style.setProperty('--flow-speed', (1.38 - system.traffic / 3000) + 's');
  $('#capacity').textContent = capacity + ' req/s';
  $('#latency').textContent = latency + ' ms';
  $('#load').textContent = Math.round(utilization * 100) + '%';
  $('#traffic-value').textContent = system.traffic + ' req/s';
  traffic.setAttribute('aria-valuetext', system.traffic + ' requests per second');
  $('#server-value').textContent = system.servers;
  serverUnits.forEach((unit, i) => unit.toggleAttribute('data-offline', i >= system.servers));
  serverPaths.forEach((path, i) => path.toggleAttribute('data-offline', i >= system.servers));

  if (system.challenge === 'active' && !overloaded) system.challenge = 'solved';
  traffic.disabled = system.challenge === 'active';
  addServer.disabled = system.servers >= serverUnits.length;
  removeServer.disabled = system.servers <= 1;
  challenge.disabled = system.challenge === 'active' || overloaded;
  $('#system-hint').hidden = !overloaded;

  let message = 'Your system is handling the traffic.';
  if (overloaded) message = 'Demand is exceeding available capacity.';
  else if (busy) message = 'The system is nearing capacity. Response time is rising.';
  if (system.challenge === 'active') {
    const event = system.outage ? 'A server went offline during the spike.' : 'Traffic spiked to 2,200 requests per second.';
    message = event + ' Add capacity to handle the higher demand.';
  } else if (system.challenge === 'solved' && busy && !overloaded) {
    message = 'Extra capacity brought response time down. The system can handle the spike.';
  } else if (wasOverloaded && !overloaded) {
    message = 'The system recovered. Test a traffic spike to see how it handles a sudden change.';
  }

  const feedback = $('#system-status');
  if (feedback.textContent !== message) feedback.textContent = message;
}

traffic.addEventListener('input', () => {
  system.traffic = traffic.valueAsNumber;
  updateSystem();
});
function changeServers(amount) {
  system.servers += amount;
  updateSystem();
  const control = amount > 0 ? addServer : removeServer;
  if (control.disabled) (amount > 0 ? removeServer : addServer).focus();
}
addServer.addEventListener('click', () => changeServers(1));
removeServer.addEventListener('click', () => changeServers(-1));
challenge.addEventListener('click', () => {
  system.outage = system.servers === serverUnits.length;
  if (system.outage) system.servers -= 1;
  system.challenge = 'active';
  system.traffic = 2200;
  traffic.value = system.traffic;
  updateSystem();
  addServer.focus();
});
systems.addEventListener('reset', (event) => {
  event.preventDefault();
  Object.assign(system, initialSystem);
  traffic.value = system.traffic;
  updateSystem();
});
$('.system-controls').disabled = false;
$('#system-reset').disabled = false;
updateSystem();

/* Prepared lessons */
const SCENES = {
  money: {
    q: 'Why does money grow faster the longer I leave it invested?',
    steps: ['Each year, interest is added to your money.', 'The next year you also earn interest on that interest.', 'So the curve bends upward. Drag the sliders to see it.']
  },
  circuit: {
    q: 'What happens to the current if I double the resistance?',
    steps: ['Voltage pushes charge around the loop.', 'Resistance holds it back.', 'Current is voltage divided by resistance. Double the resistance and watch.']
  },
  code: {
    q: 'How do I split a bill equally in Python?',
    steps: ['Store the bill and the number of people.', 'Two slashes divide and drop the remainder.', 'Your turn. Change a value and press Run.']
  }
};
const picks = $$('.ask-pick [role="tab"]');
const askQ = $('#askQ'), askSteps = $('#askSteps');
let current = null, lessonVisible = false;
const money = (number) => Math.round(number).toLocaleString();

/* money */
const chart = $('#chart'), rate = $('#rate'), years = $('#years');
function drawMoney(animate) {
  const r = Number(rate.value) / 100, n = Number(years.value), P = 10000;
  const end = P * (1 + r) ** n, simple = P * (1 + r * n);
  $('#rateOut').textContent = rate.value + '%';
  $('#yearsOut').textContent = years.value;
  const bars = [];
  for (let t = 0; t <= n; t++) {
    const s = P * (1 + r * t), c = P * (1 + r) ** t;
    bars.push(`<div class="bar"><i class="top" style="height:${(((c - s) / end) * 100).toFixed(2)}%"></i><i class="base" style="height:${((s / end) * 100).toFixed(2)}%"></i></div>`);
  }
  chart.innerHTML = bars.join('');
  $('#moneyRead').innerHTML = `Put in ${money(P)} of any currency. It grows to <b>${money(end)}</b> in ${n} years, and <b>${money(end - simple)}</b> of that is interest earned on interest.`;
  if (animate && !still()) {
    [...chart.children].forEach((b, i) => {
      b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: i * 26, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
      b.style.transformOrigin = 'bottom';
    });
  }
}
rate.addEventListener('input', () => drawMoney(false));
years.addEventListener('input', () => drawMoney(false));

/* circuit */
const wire = $('#wire'), charges = $('#charges'), volts = $('#volts'), ohms = $('#ohms');
const DOTS = 12;
let wireLen = 0, offset = 0, amps = 2, circuitRaf = 0, lastTs = 0;
function placeCharges() {
  [...charges.children].forEach((dot, i) => {
    const p = wire.getPointAtLength((offset + (i / DOTS) * wireLen) % wireLen);
    dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
  });
}
function drawCircuit() {
  amps = Number(volts.value) / Number(ohms.value);
  $('#voltsOut').textContent = volts.value + ' V';
  $('#ohmsOut').textContent = ohms.value + ' Ω';
  if (still()) {
    charges.querySelectorAll('circle').forEach((dot, i) => {
    dot.style.display = i < Math.max(1, Math.min(DOTS, Math.ceil(amps * 2))) ? '' : 'none';
    });
  }
  $('#circuitRead').innerHTML = `Current = ${volts.value} V ÷ ${ohms.value} Ω = <b>${amps.toFixed(amps < 10 ? 2 : 1)} A</b>. More current means more charge passes a point each second.`;
}
function spin(ts) {
  if (current !== 'circuit' || !lessonVisible || still()) return;
  const dt = lastTs ? Math.min(60, ts - lastTs) : 16;
  lastTs = ts;
  offset = (offset + amps * dt * 0.035) % wireLen;
  placeCharges();
  circuitRaf = requestAnimationFrame(spin);
}
if (wire && wire.getTotalLength) {
  wireLen = wire.getTotalLength();
  for (let i = 0; i < DOTS; i++) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', 5.5); c.setAttribute('fill', 'var(--amber)');
    charges.append(c);
  }
  placeCharges();
}
volts.addEventListener('input', drawCircuit);
ohms.addEventListener('input', drawCircuit);


function syncCircuit() {
  cancelAnimationFrame(circuitRaf);
  lastTs = 0;
  if (current !== 'circuit') return;
  drawCircuit();
  if (still()) return;
  charges.querySelectorAll('circle').forEach((dot) => { dot.style.display = ''; });
  if (lessonVisible) circuitRaf = requestAnimationFrame(spin);
}
watchVisibility($('#ask'), (visible) => {
  lessonVisible = visible;
  syncCircuit();
});
motion.addEventListener('change', syncCircuit);

/* Load the existing Python subset on first use. */
const HELP = {
  ZeroDivisionError: 'You divided by zero. A program should check before it divides. Press Add a check to see one way.',
  NameError: 'Python does not know that name yet. Check the spelling, or give it a value on an earlier line.',
  SyntaxError: 'Python could not read that line. Check the quotes, the brackets and the colon after if or else.',
  IndentationError: 'The spaces at the start of a line are off. Lines inside if or else need the same extra indent.',
  TypeError: 'Two kinds of value got mixed. In print, separate text and numbers with a comma.',
  ValueError: 'That value cannot be converted. Check what is inside int().',
  NotSupported: 'This short demo runs a small part of Python. Try using the statements in the example.'
};


const TEACHER = 'total = 1250\npeople = 4\nshare = total // people\nprint("Each person pays", share)\n';
const code = $('#code'), out = $('#out'), gutter = $('#gutter');
let interpreter, interpreterRequest;
const drawGutter = () => {
  gutter.textContent = code.value.split('\n').map((line, index) => index + 1).join('\n');
  gutter.scrollTop = code.scrollTop;
};

function run() {
  if (!interpreter) {
    teach();
    return;
  }
  const res = interpreter(code.value);
  out.className = res.err ? 'err' : '';
  const error = res.err;
  const output = res.out.slice();
  if (error) output.push(error.type + ': ' + error.msg + (error.line ? ' (line ' + error.line + ')' : ''));
  out.textContent = output.join('\n') || '(the program printed nothing)';
  $('#loopSays').hidden = !error;
  if (error) $('#loopText').textContent = HELP[error.type] || 'Read the line number, then look at what happened on that line.';
}
function teach() {
  if (interpreter || interpreterRequest) return;
  code.value = TEACHER;
  drawGutter();
  out.textContent = 'Loading the Python demo…';
  $('#run').disabled = true;
  interpreterRequest = import('./python.js?v=frontier-3')
    .then(({ runPy }) => {
      interpreter = runPy;
      code.readOnly = false;
      $$('#scene-code button').forEach((button) => { button.disabled = false; });
      run();
    })
    .catch(() => {
      out.textContent = 'The Python demo could not load. Press Run to try again.';
      $('#run').disabled = false;
    })
    .finally(() => { interpreterRequest = null; });
}
code.addEventListener('input', drawGutter);
code.addEventListener('scroll', () => { gutter.scrollTop = code.scrollTop; });
code.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
$('#run').addEventListener('click', run);
$('#reset').addEventListener('click', () => { code.value = TEACHER; drawGutter(); run(); });
$('#breakBtn').addEventListener('click', (e) => {
  const line = e.currentTarget.dataset.line;
  code.value = /^people\s*=.*$/m.test(code.value) ? code.value.replace(/^people\s*=.*$/m, line) : `${line}\n${code.value}`;
  drawGutter(); run();
});

const peopleNow = () => { const m = code.value.match(/^people\s*=\s*(.+)$/m); return m ? m[1].trim() : '0'; };
$('#fixBtn').addEventListener('click', () => {
  code.value = `total = 1250\npeople = ${peopleNow()}\nif people == 0:\n    print("Add at least one person")\nelse:\n    share = total // people\n    print("Each person pays", share)\n`;
  drawGutter(); run();
});


function choose(name, focus = false) {
  current = name;
  $('#ask').dataset.lesson = name;
  picks.forEach((pick) => {
    const selected = pick.dataset.scene === name;
    pick.setAttribute('aria-selected', String(selected));
    pick.tabIndex = selected ? 0 : -1;
    document.getElementById(pick.getAttribute('aria-controls')).hidden = !selected;
    if (selected && focus) pick.focus();
  });
  const scene = SCENES[name];
  askQ.textContent = scene.q;
  askSteps.replaceChildren(...scene.steps.map((step) => {
    const item = document.createElement('li');
    item.textContent = step;
    return item;
  }));
  syncCircuit();
  if (name === 'money') drawMoney(lessonVisible);
  if (name === 'code') teach();
}

picks.forEach((pick, index) => {
  pick.addEventListener('click', () => choose(pick.dataset.scene));
  pick.addEventListener('keydown', (event) => {
    const destinations = {
      ArrowRight: (index + 1) % picks.length,
      ArrowLeft: (index + picks.length - 1) % picks.length,
      Home: 0,
      End: picks.length - 1
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    choose(picks[destinations[event.key]].dataset.scene, true);
  });
});
choose('money');

/* Place learning stages and move one signal around the figure-eight. */
const track = $('#track'), token = $('#token');
const length = track.getTotalLength();
const stages = [
  ['Ask', .125, -17], ['Try', .30, 27], ['Build', .625, -17], ['Prove', .80, 27], ['Share', 0, 30]
];
stages.forEach(([name, fraction, dy]) => {
  const point = track.getPointAtLength(length * fraction);
  const node = document.createElementNS(NS, 'circle');
  node.setAttribute('cx', point.x);
  node.setAttribute('cy', point.y);
  node.setAttribute('r', 4);
  const label = document.createElementNS(NS, 'text');
  label.setAttribute('x', point.x);
  label.setAttribute('y', point.y + dy);
  label.setAttribute('text-anchor', 'middle');
  label.textContent = name;
  $('#stations').append(node, label);
});
let loopVisible = false;
let frame = 0;
let elapsed = 0;
let lastFrame;
function advanceSignal(timestamp) {
  if (lastFrame !== undefined) elapsed += Math.min(50, timestamp - lastFrame);
  lastFrame = timestamp;
  const point = track.getPointAtLength(length * ((elapsed % 16000) / 16000));
  token.setAttribute('cx', point.x);
  token.setAttribute('cy', point.y);
  frame = requestAnimationFrame(advanceSignal);
}
function syncSignal() {
  cancelAnimationFrame(frame);
  lastFrame = undefined;
  if (loopVisible && !still()) frame = requestAnimationFrame(advanceSignal);
}
watchVisibility($('#ribbon'), (visible) => {
  loopVisible = visible;
  syncSignal();
});
motion.addEventListener('change', syncSignal);

toggleMotion.addEventListener('click', () => {
  paused = !paused;
  toggleMotion.setAttribute('aria-pressed', String(paused));
  document.body.toggleAttribute('data-motion-paused', paused);
  syncCircuit();
  syncSignal();
});
}
