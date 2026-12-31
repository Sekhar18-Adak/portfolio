"use strict";

const filters = [...document.querySelectorAll("[data-filter]")];
const cards = [...document.querySelectorAll(".project-card")];
const count = document.querySelector(".project-count");

filters.forEach((filter) => {
  filter.addEventListener("click", () => {
    const category = filter.dataset.filter;
    filters.forEach((item) => {
      const selected = item === filter;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    let visible = 0;
    cards.forEach((card) => {
      card.hidden = category !== "all" && card.dataset.category !== category;
      if (!card.hidden) visible += 1;
    });
    count.textContent = `${String(visible).padStart(2, "0")} ${visible === 1 ? "PROJECT" : "PROJECTS"}`;
  });
});

const dialog = document.querySelector("#project-dialog");
document.querySelectorAll("[data-project]").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".project-card");
    dialog.querySelector("[data-project-category]").textContent = card.querySelector(".card-category").textContent;
    dialog.querySelector("[data-project-title]").textContent = card.querySelector("h2").textContent;
    dialog.querySelector("[data-project-description]").textContent = card.querySelector("p").textContent;
    dialog.querySelector("[data-project-link]").href = card.querySelector("a").href;
    dialog.querySelector("[data-project-tags]").replaceChildren(
      ...[...card.querySelectorAll(".tags span")].map((tag) => tag.cloneNode(true))
    );
    dialog.showModal();
  });
});

dialog.querySelectorAll(".dialog-close, .dialog-dismiss").forEach((button) => {
  button.addEventListener("click", () => dialog.close());
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
