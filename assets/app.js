const searchInput = document.querySelector("#search");
const resultCount = document.querySelector("#result-count");
const entriesRoot = document.querySelector("#entries");
const cards = Array.from(document.querySelectorAll(".card"));
const groups = Array.from(document.querySelectorAll(".group"));
const filters = Array.from(document.querySelectorAll(".filter"));

for (const printButton of document.querySelectorAll("[data-print]")) {
  printButton.addEventListener("click", () => window.print());
}

if (entriesRoot) {
  const emptyState = document.createElement("p");
  emptyState.className = "empty";
  emptyState.textContent =
    "No listings match that search. Try a broader word, clear the search, or call 211 for local help.";

  let activeCategory = "all";

  const applyFilters = () => {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    let visible = 0;

    for (const filter of filters) {
      const active = filter.dataset.filter === activeCategory;
      filter.classList.toggle("is-active", active);
      filter.setAttribute("aria-pressed", String(active));
    }

    for (const card of cards) {
      const matchesCategory =
        activeCategory === "all" || card.dataset.category === activeCategory;
      const matchesQuery = query === "" || card.dataset.search.includes(query);
      const show = matchesCategory && matchesQuery;
      card.hidden = !show;
      if (show) {
        visible += 1;
      }
    }

    for (const group of groups) {
      const hasVisibleCard = Array.from(group.querySelectorAll(".card")).some(
        (card) => !card.hidden
      );
      group.hidden = !hasVisibleCard;
    }

    if (resultCount) {
      resultCount.textContent = `Showing ${visible} ${visible === 1 ? "listing" : "listings"}.`;
    }

    if (visible === 0) {
      if (!emptyState.isConnected) {
        entriesRoot.appendChild(emptyState);
      }
    } else if (emptyState.isConnected) {
      emptyState.remove();
    }
  };

  for (const filter of filters) {
    filter.addEventListener("click", () => {
      activeCategory = filter.dataset.filter;
      applyFilters();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", applyFilters);
  }

  applyFilters();
}
