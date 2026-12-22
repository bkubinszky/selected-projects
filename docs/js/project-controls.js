(() => {
  const grid = document.getElementById("project-grid");
  const sortButton = document.getElementById("project-sort");
  const placeholder = document.getElementById("project-placeholder");
  const summary = document.getElementById("project-filter-summary");
  const resultCount = document.getElementById("project-count");
  const resetButton = document.getElementById("project-filter-reset");

  if (!grid || !sortButton) return;

  const cards = Array.from(grid.querySelectorAll("[data-project]"));
  const filters = Array.from(
    document.querySelectorAll("[data-project-filter]")
  );

  let direction = "desc";

  function filterProjects() {
    const selections = filters.map(filter => {
      const values = Array.from(
        filter.querySelectorAll("input[type='checkbox']:checked")
      ).map(input => input.value);

      const count = filter.querySelector("[data-filter-count]");

      count.textContent = values.length;
      count.hidden = values.length === 0;

      return {
        key: filter.dataset.projectFilter,
        values: values
      };
    });

    const statusSelections = selections.filter(
      selection => selection.key === "status" && selection.values.length > 0
    );

    const topicSelections = selections.filter(
      selection => selection.key !== "status" && selection.values.length > 0
    );

    function matchesSelection(card, selection) {
      const cardValues = (card.dataset[selection.key] || "")
        .split(/\s+/);

      return selection.values.some(
        value => cardValues.includes(value)
      );
    }

    cards.forEach(card => {
      const matchesStatus = statusSelections.every(
        selection => matchesSelection(card, selection)
      );

      const matchesTopic = topicSelections.length === 0 ||
        topicSelections.some(
          selection => matchesSelection(card, selection)
        );

      card.hidden = !(matchesStatus && matchesTopic);
    });

        const hasActiveFilters = selections.some(
      selection => selection.values.length > 0
    );

    if (placeholder) {
      placeholder.hidden = hasActiveFilters;
    }

    const visibleCount = cards.filter(card => !card.hidden).length;

    resultCount.textContent = resultCount.dataset.template
      .replace("{visible}", visibleCount)
      .replace("{total}", cards.length);

    summary.hidden = !hasActiveFilters;
  }

  function sortProjects() {
    cards.sort((a, b) => {
      // Keep preview projects at the end.
      const previewDifference =
        Number(a.dataset.preview === "true") -
        Number(b.dataset.preview === "true");

      if (previewDifference !== 0) return previewDifference;

      // Sort by date.
      const dateDifference =
        a.dataset.date.localeCompare(b.dataset.date);

      if (dateDifference !== 0) {
        return direction === "asc"
          ? dateDifference
          : -dateDifference;
      }

      // Resolve identical dates using the original order.
      return Number(a.dataset.order) - Number(b.dataset.order);
    });

    cards.forEach(card => grid.insertBefore(card, placeholder));

    sortButton.dataset.direction = direction;

    const label = direction === "asc"
      ? sortButton.dataset.labelAsc
      : sortButton.dataset.labelDesc;

    sortButton.title = label;
    sortButton.setAttribute("aria-label", label);
  }

  sortButton.addEventListener("click", () => {
    direction = direction === "desc" ? "asc" : "desc";
    sortProjects();
  });

  filters.forEach(filter => {
    filter.addEventListener("change", filterProjects);
  });

  resetButton.addEventListener("click", () => {
    filters.forEach(filter => {
      filter.querySelectorAll("input[type='checkbox']").forEach(input => {
        input.checked = false;
      });

      filter.open = false;
    });

    filterProjects();
  });

  document.addEventListener("click", event => {
    filters.forEach(filter => {
      if (filter.open && !filter.contains(event.target)) {
        filter.open = false;
      }
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;

    filters.forEach(filter => {
      if (filter.open) {
        filter.open = false;
        filter.querySelector("summary").focus();
      }
    });
  });

  filterProjects();
  sortProjects();
})();