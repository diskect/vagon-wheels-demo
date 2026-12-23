"use strict";
(() => {
  const money = (n) => (n < 10000 ? n.toString() : n.toString().replace(/\B(?=(\d{3})+$)/g, "\u202f")) + "\u00a0₽";

  // A link may point inside a closed block, for example from the footer to one of the services.
  const reveal = () => {
    const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) return;
    for (let box = target.closest("details"); box; box = box.parentElement.closest("details")) box.open = true;
    target.scrollIntoView();
  };
  addEventListener("hashchange", reveal);
  // The address stays the same when the same link is pressed again, and the block may be closed by then.
  addEventListener("click", (e) => { if (location.hash && e.target.closest("a")?.href === location.href) reveal(); });
  reveal();

  // In a list where one block closes another, the opened one can end up above the screen or under the header.
  document.addEventListener("toggle", (e) => {
    const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if (e.target.matches("details[name][open]") && e.target.getBoundingClientRect().top < top) e.target.scrollIntoView();
  }, true);

  document.getElementById("menu")?.addEventListener("click", (e) => {
    if (e.target.closest("a") && e.currentTarget.matches(":popover-open")) e.currentTarget.hidePopover();
  });

  const order = document.querySelector("[data-order]");
  if (!order) return;
  const params = new URLSearchParams(location.search);
  const boxes = [...order.querySelectorAll("[type=checkbox]")], radios = [...order.elements.program];
  const chosen = radios.find((r) => r.value === params.get("program"));
  if (chosen) chosen.checked = true;
  boxes.forEach((b) => { if (params.get(b.name) === "1") b.checked = true; });
  // Stage 2 of a diesel needs two more works. They come and go with the program, the visitor's own marks stay.
  const needs = () => boxes.filter((b) => (radios.find((r) => r.checked).dataset.needs || "").split(" ").includes(b.name.slice(4)));
  let added = [];
  const follow = () => {
    added.forEach((b) => { b.checked = false; });
    added = needs().filter((b) => !b.checked);
    added.forEach((b) => { b.checked = true; });
  };
  const show = () => boxes.forEach((b) => { if (b.checked) b.closest("details").open = true; });
  const buttons = [...order.elements].filter((x) => x.type === "submit");
  const update = () => {
    const program = radios.find((r) => r.checked), alone = program.value === "only";
    const works = boxes.filter((b) => b.checked);
    const prices = works.map((b) => alone ? b.dataset.only : b.dataset.price).concat(program.dataset.price);
    const known = prices.every(Boolean);
    const empty = alone && !works.length;
    // A work without a price must not hide what is known: the sum becomes the lowest one.
    const sum = prices.reduce((a, b) => a + +b, 0), least = !known && program.dataset.price && sum > 0;
    const total = known ? money(sum) : least ? `от ${money(sum)}` : "уточним";
    const n = works.length;
    const label = n % 10 === 1 && n % 100 !== 11 ? "опция" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "опции" : "опций";
    order.querySelector("[data-sum-name]").textContent = empty ? "Отметьте нужную работу"
      : alone ? (n > 1 ? `Отдельных работ: ${n}` : works[0].closest("label").querySelector("b").textContent)
      : program.dataset.name + (n ? ` и ${n} ${label}` : " без опций");
    order.querySelector("[data-sum]").textContent = empty ? "" : total;
    // Three buttons lead to the same request: in the bar of a phone, in the header and beside the sum.
    buttons.forEach((b) => {
      b.textContent = empty ? "Выбрать работу" : !b.matches("[data-book]") ? "Записаться" : known || least ? `Записаться, ${total}` : "Узнать цену";
    });
    return empty;
  };
  order.addEventListener("submit", (e) => {
    if (!update()) return;
    e.preventDefault();
    const works = order.querySelector(".extras");
    works.scrollIntoView();
    works.querySelector("summary").focus({ preventScroll: true });
  });
  order.addEventListener("change", (e) => {
    if (e.target.name === "program") follow();
    update();
  });
  // The browser may restore marks after «Назад» without a change event.
  addEventListener("pageshow", () => { added = needs().filter((b) => b.checked); show(); update(); });
  show();
  update();
})();
