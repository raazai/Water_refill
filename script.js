const stationGrid = document.querySelector("#station-grid");
const searchInput = document.querySelector("#station-search");
const resultsCount = document.querySelector("#results-count");
const emptyState = document.querySelector("#empty-state");
const mapMarkers = document.querySelector("#map-markers");
const mapSelected = document.querySelector("#map-selected");
const stationDialog = document.querySelector("#station-dialog");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
const themeToggle = document.querySelector("#theme-toggle");
const themeColor = document.querySelector("#theme-color");
const savedCount = document.querySelector("#saved-count");
const emptyTitle = document.querySelector("#empty-title");
const emptyDescription = document.querySelector("#empty-description");
const toast = document.querySelector("#toast");
const profileToggle = document.querySelector("#profile-toggle");
const profilePanel = document.querySelector("#profile-panel");
const profileSavedCount = document.querySelector("#profile-saved-count");
let activeCategory = "all";
const favoriteStationIds = new Set(
  (localStorage.getItem("campus-refill-saved") || "")
    .split(",")
    .filter((stationId) => refillStations.some((station) => station.id === stationId))
);
let toastTimerId;

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  themeToggle.title = `Switch to ${isDark ? "light" : "dark"} mode`;
  themeColor.content = isDark ? "#0d171c" : "#f5fbff";
}

const savedTheme = localStorage.getItem("campus-refill-theme");
applyTheme(savedTheme === "dark" ? "dark" : "light");

const dropIcon = `
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2.8C9.2 7.1 4.5 10.8 4.5 15.4a7.5 7.5 0 0 0 15 0c0-4.6-4.7-8.3-7.5-12.6Z" fill="currentColor"/>
    <path d="M8.8 15.2c.2 1.8 1.4 3 3.2 3.3" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`;

const heartIcon = `
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M20.8 8.8c0 4.7-8.8 10-8.8 10s-8.8-5.3-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

function getStation(stationId) {
  return refillStations.find((station) => station.id === stationId);
}

function stationCard(station) {
  const isSaved = favoriteStationIds.has(station.id);

  return `
    <article class="station-card">
      <div class="card-topline">
        <span class="station-type">${station.categoryLabel}</span>
        <div class="card-tools">
          <button class="favorite-toggle${isSaved ? " is-saved" : ""}" type="button" data-toggle-favorite="${station.id}" aria-label="${isSaved ? "Remove" : "Save"} ${station.name} ${isSaved ? "from" : "to"} saved spots" aria-pressed="${isSaved}">${heartIcon}</button>
          <span class="card-drop" aria-hidden="true">${dropIcon}</span>
        </div>
      </div>
      <h3>${station.name}</h3>
      <p class="station-building">${station.building}</p>
      <div class="station-meta">
        <span><span aria-hidden="true">⌂</span> ${station.floor}</span>
        <span><span aria-hidden="true">⌖</span> ${station.landmark}</span>
      </div>
      <div class="station-card-footer">
        <span class="availability"><i aria-hidden="true"></i>${station.availability}</span>
        <button class="details-link" type="button" data-open-station="${station.id}" aria-label="View details for ${station.name}">Details <span aria-hidden="true">↗</span></button>
      </div>
    </article>`;
}

function renderStations() {
  const searchTerm = searchInput.value.trim().toLocaleLowerCase();
  const filteredStations = refillStations.filter((station) => {
    const matchesCategory = activeCategory === "all"
      || (activeCategory === "saved" ? favoriteStationIds.has(station.id) : station.category === activeCategory);
    const searchableText = [
      station.name,
      station.building,
      station.floor,
      station.landmark,
      station.categoryLabel
    ].join(" ").toLocaleLowerCase();

    return matchesCategory && searchableText.includes(searchTerm);
  });

  stationGrid.innerHTML = filteredStations.map(stationCard).join("");
  resultsCount.textContent = activeCategory === "saved"
    ? `${filteredStations.length} saved ${filteredStations.length === 1 ? "spot" : "spots"}`
    : `${filteredStations.length} ${filteredStations.length === 1 ? "sample location" : "sample locations"}`;
  emptyState.hidden = filteredStations.length !== 0;
  stationGrid.hidden = filteredStations.length === 0;
  emptyTitle.textContent = activeCategory === "saved" && favoriteStationIds.size === 0
    ? "No saved spots yet"
    : "No matching refill spots";
  emptyDescription.textContent = activeCategory === "saved" && favoriteStationIds.size === 0
    ? "Save a station with the heart button and it will appear here."
    : "Try a different search or choose another area.";
}

function renderSavedCount() {
  const count = String(favoriteStationIds.size);
  savedCount.textContent = count;
  profileSavedCount.textContent = count;
}

function setProfileOpen(isOpen) {
  profilePanel.hidden = !isOpen;
  profileToggle.setAttribute("aria-expanded", String(isOpen));
  profileToggle.setAttribute("aria-label", `${isOpen ? "Close" : "Open"} student profile`);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimerId);
  toastTimerId = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function toggleFavorite(stationId) {
  const station = getStation(stationId);
  if (!station) return;

  const isSaved = favoriteStationIds.has(stationId);
  if (isSaved) {
    favoriteStationIds.delete(stationId);
  } else {
    favoriteStationIds.add(stationId);
  }

  localStorage.setItem("campus-refill-saved", Array.from(favoriteStationIds).join(","));
  renderSavedCount();
  renderStations();
  showToast(isSaved ? "Removed from your saved spots." : "Added to your saved spots.");

  const updatedButton = stationGrid.querySelector(`[data-toggle-favorite="${stationId}"]`);
  (updatedButton || document.querySelector('[data-category="saved"]')).focus();
}

function renderMapMarkers() {
  mapMarkers.innerHTML = refillStations.map((station) => `
    <button class="map-marker" type="button" data-map-station="${station.id}"
      style="--marker-x:${station.mapPosition.x}%;--marker-y:${station.mapPosition.y}%"
      aria-label="Show ${station.name} on the illustrative map">
      ${dropIcon}<span class="marker-pulse" aria-hidden="true"></span>
    </button>`).join("");
}

function updateMapSelection(station) {
  mapMarkers.querySelectorAll(".map-marker").forEach((marker) => {
    const isSelected = marker.dataset.mapStation === station.id;
    marker.classList.toggle("is-selected", isSelected);
    marker.setAttribute("aria-pressed", String(isSelected));
  });

  mapSelected.innerHTML = `
    <span class="selected-indicator" aria-hidden="true">${dropIcon}</span>
    <div class="selected-copy">
      <span class="selected-label">SAMPLE REFILL POINT</span>
      <strong>${station.name}</strong>
      <span>${station.building} · ${station.landmark}</span>
    </div>
    <button class="selected-details" type="button" data-open-station="${station.id}" aria-label="View details for ${station.name}">↗</button>`;
}

function openStationDetails(stationId) {
  const station = getStation(stationId);
  if (!station) return;

  document.querySelector("#dialog-name").textContent = station.name;
  document.querySelector("#dialog-building").textContent = station.building;
  document.querySelector("#dialog-floor").textContent = station.floor;
  document.querySelector("#dialog-landmark").textContent = station.landmark;
  document.querySelector("#dialog-availability").textContent = station.availability;
  document.querySelector("#dialog-description").textContent = station.description;
  stationDialog.showModal();
}

document.querySelector(".filter-list").addEventListener("click", (event) => {
  const filterButton = event.target.closest("[data-category]");
  if (!filterButton) return;

  activeCategory = filterButton.dataset.category;
  document.querySelectorAll(".filter-chip").forEach((button) => {
    const isSelected = button === filterButton;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  renderStations();
});

searchInput.addEventListener("input", renderStations);

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  localStorage.setItem("campus-refill-theme", nextTheme);
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

document.querySelector("#clear-search").addEventListener("click", () => {
  searchInput.value = "";
  activeCategory = "all";
  document.querySelectorAll(".filter-chip").forEach((button) => {
    const isSelected = button.dataset.category === "all";
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  renderStations();
  searchInput.focus();
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".profile-wrap")) setProfileOpen(false);

  const favoriteButton = event.target.closest("[data-toggle-favorite]");
  if (favoriteButton) {
    toggleFavorite(favoriteButton.dataset.toggleFavorite);
    return;
  }

  const detailButton = event.target.closest("[data-open-station]");
  if (detailButton) openStationDetails(detailButton.dataset.openStation);

  const marker = event.target.closest("[data-map-station]");
  if (marker) {
    const station = getStation(marker.dataset.mapStation);
    if (station) updateMapSelection(station);
  }
});

profileToggle.addEventListener("click", () => {
  setProfileOpen(profilePanel.hidden);
});

document.querySelector("#profile-saved-link").addEventListener("click", () => {
  document.querySelector('[data-category="saved"]').click();
  setProfileOpen(false);
  document.querySelector("#stations").scrollIntoView({ behavior: "smooth" });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !profilePanel.hidden) {
    setProfileOpen(false);
    profileToggle.focus();
  }
});

document.querySelector(".dialog-close").addEventListener("click", () => stationDialog.close());
stationDialog.addEventListener("click", (event) => {
  if (event.target === stationDialog) stationDialog.close();
});

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation menu" : "Close navigation menu");
  navigation.classList.toggle("is-open", !isExpanded);
});

navigation.addEventListener("click", (event) => {
  if (!event.target.closest("a")) return;
  navigation.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation menu");
});

document.querySelector("#contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#form-feedback").textContent =
    "Thanks for your note! This demo does not send or store messages.";
  event.currentTarget.reset();
});

renderStations();
renderSavedCount();
renderMapMarkers();
updateMapSelection(refillStations[0]);
