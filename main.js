(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const setText = (element, value) => {
    if (element.textContent !== value) element.textContent = value;
  };
  const rupees = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0
  });

  /* Navigation */
  const menu = $('#mobile-nav');
  const menuButton = $('.menu-toggle');
  const mobileNav = matchMedia('(max-width: 600px)');

  function showMenu(open) {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  function fitNavigation() {
    const focusInMenu = menu.contains(document.activeElement) || document.activeElement === menuButton;
    showMenu(false);
    menuButton.hidden = !mobileNav.matches;
    if (focusInMenu && !mobileNav.matches) $('.nav a').focus();
  }
  document.body.classList.add('nav-ready');
  fitNavigation();
  mobileNav.addEventListener('change', fitNavigation);
  menuButton.addEventListener('click', () => {
    showMenu(menu.hidden);
    if (!menu.hidden) menu.querySelector('a').focus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || menu.hidden) return;
    showMenu(false);
    menuButton.focus();
  });
  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    showMenu(false);
    const target = $(link.hash);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  });

  /* Capability gap */
  const experiment = $('#spam-experiment');
  const inbox = $('#spam-inbox');
  const decision = $('#spam-decision');
  const outcome = $('#spam-outcome');
  const modelButtons = [...decision.querySelectorAll('[data-model]')];
  const revealSpam = $('#spam-reveal');
  const compareModels = $('#spam-compare');
  const missed = [16, 39, 52, 67, 94];
  const grid = $('#spam-messages');
  const envelope = $('#spam-envelope').content.firstElementChild;
  const messages = document.createDocumentFragment();

  for (let index = 0; index < 100; index++) {
    const email = envelope.cloneNode(true);
    const missedIndex = missed.indexOf(index);
    if (missedIndex !== -1) {
      email.classList.add('gap-missed');
      email.style.setProperty('--mark-order', missedIndex);
    }
    messages.append(email);
  }
  grid.append(messages);

  function showSpamStage(stage, heading) {
    const intro = stage === 'intro';
    const comparing = stage === 'decision';
    experiment.dataset.stage = stage;
    inbox.inert = comparing;
    decision.inert = !comparing;
    $('#spam-intro').inert = !intro;
    $('#spam-evidence').inert = intro;
    revealSpam.hidden = !intro;
    compareModels.hidden = intro;
    setText($('#spam-caption'), intro ? '100 test emails' : '95 genuine emails · 5 missed spam emails with heavier outlines');
    grid.setAttribute('aria-label', intro ? '100 test emails' : 'Of 100 test emails, 95 are genuine. The five with heavier outlines are missed spam.');
    heading.focus();
  }

  revealSpam.addEventListener('click', () => showSpamStage('evidence', $('#spam-result')));
  compareModels.addEventListener('click', () => showSpamStage('decision', $('#spam-decision-title')));
  modelButtons.forEach(button => button.addEventListener('click', () => {
    modelButtons.forEach(model => model.setAttribute('aria-pressed', String(model === button)));
    outcome.inert = false;
    const feedback = button.dataset.model === 'a'
      ? "Higher accuracy doesn't help if the system fails at the job you need it to do."
      : 'You looked beyond the number. This AI catches more spam, but it also flags some genuine emails.';
    setText($('#spam-feedback'), feedback);
    setText($('#spam-live'), feedback + ' Which mistake matters more depends on your goal. Getting an answer is easy. Knowing what to do with it is capability.');
  }));
  $('#spam-replay').addEventListener('click', () => {
    outcome.inert = true;
    setText($('#spam-feedback'), '');
    setText($('#spam-live'), '');
    modelButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    showSpamStage('intro', $('#spam-question'));
  });
  experiment.querySelector('details').open = false;
  $('#spam-stages').hidden = false;

  /* Food-ordering challenge */
  const rows = [...document.querySelectorAll('[data-item]')];
  const stockControls = [...document.querySelectorAll('[data-stock]')];
  const cartItems = $('#cart-items');
  const stages = [...document.querySelectorAll('[data-project-step]')];
  const panels = [$('#project-build'), $('#project-adapt'), $('#project-verify')];
  const prices = { pizza: 299, bread: 149, coffee: 129 };
  const names = { pizza: 'Margherita pizza', bread: 'Garlic bread', coffee: 'Cold coffee' };
  const newCart = () => ({ phase: 0, decision: '', quantities: { pizza: 1, bread: 1, coffee: 1 }, unavailable: new Set() });
  let cart = newCart();
  const changeRequirement = $('#change-requirement');
  const confirmCart = $('#confirm-cart');
  const checkout = $('#test-checkout');
  const checkoutResult = $('#checkout-result');
  const decisions = $('#cart-decisions');
  const projectFeedback = $('#project-feedback');
  const reset = $('#reset-cart');

  function total() {
    return Object.entries(cart.quantities).reduce((sum, [item, quantity]) => sum + prices[item] * quantity, 0);
  }
  // Use the challenge's starting cart for the product preview.
  const productPreview = $('#learn');
  productPreview.querySelectorAll('[data-preview-name]').forEach((label) => {
    setText(label, names[label.dataset.previewName]);
  });
  productPreview.querySelectorAll('[data-preview-price]').forEach((label) => {
    setText(label, rupees.format(prices[label.dataset.previewPrice]));
  });
  setText($('#product-preview-total'), rupees.format(total()));

  function drawCart() {
    const cancelled = cart.phase === 1 && cart.decision === 'cancel';
    rows.forEach((row) => {
      const { item } = row.dataset;
      const quantity = cart.quantities[item];
      const unavailable = cart.unavailable.has(item);
      row.toggleAttribute('data-unavailable', unavailable);
      row.querySelector('.item-status').hidden = !unavailable;
      setText(row.querySelector('output'), String(quantity));
      const locked = cart.phase === 1 || unavailable;
      row.querySelector('[data-quantity="-1"]').disabled = locked || quantity === 0;
      row.querySelector('[data-quantity="1"]').disabled = locked || quantity === 9;
    });
    stockControls.forEach((button) => {
      const item = button.dataset.stock;
      const unavailable = cart.unavailable.has(item);
      button.setAttribute('aria-pressed', String(unavailable));
      setText(button, names[item] + (unavailable ? ' · Unavailable' : ' · Available'));
    });
    stages.forEach((stage, index) => {
      if (index === cart.phase) stage.setAttribute('aria-current', 'step');
      else stage.removeAttribute('aria-current');
    });
    panels.forEach((panel, index) => { panel.hidden = index !== cart.phase; });
    confirmCart.hidden = cart.phase !== 1 || cart.decision !== 'adapt';
    setText($('#cart-total-label'), cancelled ? 'Cancelled order' : cart.phase === 1 ? 'Original total' : 'Order total');
    setText($('#cart-total'), cancelled ? rupees.format(0) : rupees.format(total()));
    setText(checkoutResult, '');
  }
  function setProjectFeedback(message, positive = false) {
    projectFeedback.toggleAttribute('data-success', positive);
    setText(projectFeedback, message);
  }

  cartItems.addEventListener('click', (event) => {
    const button = event.target.closest('[data-quantity]');
    if (!button || button.disabled) return;
    const item = button.closest('[data-item]').dataset.item;
    cart.quantities[item] += Number(button.dataset.quantity);
    drawCart();
    if (button.disabled) button.parentElement.querySelector('button:not(:disabled)').focus();
  });
  changeRequirement.addEventListener('click', () => {
    const addedForTest = cart.quantities.bread === 0;
    if (addedForTest) cart.quantities.bread = 1;
    cart.unavailable.add('bread');
    cart.phase = 1;
    drawCart();
    setProjectFeedback(addedForTest
      ? 'Garlic bread was added to this test cart before availability changed.'
      : 'The total still includes an item the kitchen cannot provide.');
    decisions.querySelector('input').focus({ preventScroll: true });
  });
  decisions.addEventListener('change', (event) => {
    cart.decision = event.target.value;
    drawCart();
    const consequences = {
      cancel: 'Checkout stops. The customer also loses the items that the kitchen can still provide. Try another decision to preserve the rest of the order.',
      adapt: 'Tell the customer that garlic bread is unavailable. Confirm the removal to keep the available items and calculate the new total.',
      ignore: 'The original total still charges for an unavailable item. The test checkout rejects the order and the customer needs to try again.'
    };
    setProjectFeedback(consequences[cart.decision]);
  });
  confirmCart.addEventListener('click', () => {
    for (const item of cart.unavailable) cart.quantities[item] = 0;
    cart.phase = 2;
    drawCart();
    setProjectFeedback('Garlic bread was removed with confirmation. The updated total is ' + rupees.format(total()) + '.', true);
    stockControls[0].focus({ preventScroll: true });
  });
  stockControls.forEach((button) => {
    button.addEventListener('click', () => {
      const item = button.dataset.stock;
      const restored = cart.unavailable.delete(item);
      if (!restored) {
        cart.unavailable.add(item);
        cart.quantities[item] = 0;
      }
      drawCart();
      setProjectFeedback(names[item] + (restored ? ' is available to add again.' : ' is unavailable and has been removed.')
        + ' The current total is ' + rupees.format(total()) + '.', true);
    });
  });
  checkout.addEventListener('click', () => {
    let result;
    if (cart.phase === 1) {
      result = cart.decision === 'cancel'
        ? 'Checkout stopped because the entire order was cancelled.'
        : 'Checkout stopped because the cart still contains unavailable garlic bread.';
    } else if (total() === 0) {
      result = 'The cart is empty. Add an available item before checkout.';
    } else {
      result = 'Simulation passed. The amount due is ' + rupees.format(total()) + '.';
    }
    setText(checkoutResult, result);
  });
  reset.addEventListener('click', () => {
    cart = newCart();
    decisions.querySelectorAll('input').forEach((input) => { input.checked = false; });
    drawCart();
    setProjectFeedback('The test cart was reset.');
  });
  [changeRequirement, checkout, reset].forEach((button) => { button.disabled = false; });
  drawCart();

})();
