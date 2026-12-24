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
  const bill = $('#bill-lab');
  const fewer = $('#bill-fewer');
  const more = $('#bill-more');
  const empty = $('#bill-empty');
  const billChoices = $('#bill-choices');
  const billBasic = $('#bill-basic');
  const billReasoned = $('#bill-reasoned');
  const billBasicDetail = $('#bill-basic-detail');
  const billReasonDetail = $('#bill-reasoned-detail');
  const billCode = $('#bill-code');
  const billLive = $('#bill-live');
  let people = 3;
  let rule = '';
  let sawEmpty = false;

  function drawBill(announce = true) {
    const valid = people > 0;
    const share = valid ? rupees.format(900 / people) + ' per person' : 'No valid share';
    setText($('#bill-people'), String(people));
    fewer.disabled = !valid;
    more.disabled = people === 9;
    empty.disabled = !valid;
    billChoices.hidden = !sawEmpty;
    bill.toggleAttribute('data-empty', !valid);
    bill.toggleAttribute('data-guarded', rule === 'guard');

    setText(billBasic, share);
    setText(billBasicDetail, valid
      ? 'The total divided by the number of people.'
      : 'Dividing ₹900 by zero cannot produce a valid amount.');
    let result = share;
    let explanation = valid
      ? 'Both approaches give the same result for this group size.'
      : 'Choose how the application should handle the empty group.';
    let code = 'share = total / people';
    if (rule === 'guard') {
      if (!valid) result = 'Add at least one person';
      explanation = 'The application checks the group size before it divides.';
      code = 'if people == 0:\n    show("Add at least one person")\nelse:\n    share = total / people';
    } else if (rule === 'divide') {
      explanation = valid ? 'This calculation works for a group with at least one person.'
        : 'Continuing the same calculation still divides by zero.';
    } else if (rule === 'zero') {
      if (!valid) result = '₹0 displayed';
      explanation = 'A zero amount for an empty group can look like a completed split. The ₹900 bill still needs to be shared.';
      code = 'share = total / people if people else 0';
    }
    setText(billReasoned, result);
    setText(billReasonDetail, explanation);
    setText(billCode, code);
    if (announce) setText(billLive, people + ' people. Getting an answer: ' + share + '. Understanding the answer: ' + result + '. ' + explanation);
  }

  function setPeople(value) {
    people = value;
    sawEmpty ||= people === 0;
    drawBill();
    if (people === 0) billChoices.querySelector('input').focus({ preventScroll: true });
    if (people === 9 && document.activeElement === more) fewer.focus();
  }
  fewer.addEventListener('click', () => setPeople(people - 1));
  more.addEventListener('click', () => setPeople(people + 1));
  empty.addEventListener('click', () => setPeople(0));
  billChoices.addEventListener('change', (event) => {
    rule = event.target.value;
    drawBill();
  });
  bill.querySelector('.bill-inputs').disabled = false;
  drawBill(false);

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
