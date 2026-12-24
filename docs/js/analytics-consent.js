(() => {
  const banner = document.getElementById("analytics-consent");
  const settings = document.getElementById("analytics-settings");

  if (!banner || !settings) return;

  const storageKey = "selected-projects.analytics-consent.v1";
  const consentDuration = 180 * 24 * 60 * 60 * 1000;

  let consent = null;
  let trackerRequested = false;

  function parseConsent(value) {
    try {
      const data = JSON.parse(value);

      if (
        data &&
        ["accepted", "declined"].includes(data.choice) &&
        Number.isFinite(data.expiresAt) &&
        data.expiresAt > Date.now()
      ) {
        return data;
      }
    } catch {
      // Invalid or unavailable consent record.
    }

    return null;
  }

  function getChoice() {
    return consent && consent.expiresAt > Date.now()
      ? consent.choice
      : null;
  }

  try {
    consent = parseConsent(localStorage.getItem(storageKey));
  } catch {
    // Storage unavailable: ask for consent.
  }

  function loadAnalytics() {
    if (
      trackerRequested ||
      getChoice() !== "accepted" ||
      banner.dataset.production !== "true" ||
      window.location.hostname !== "bkubinszky.github.io" ||
      navigator.doNotTrack === "1"
    ) return;

    trackerRequested = true;

    window.portfolioAnalyticsBeforeSend = (type, payload) =>
      getChoice() === "accepted" ? payload : null;

    const script = document.createElement("script");

    script.defer = true;
    script.src = "https://cloud.umami.is/script.js";
    script.dataset.websiteId = "fcd53f19-328a-43f1-b153-eb74109998bf";
    script.dataset.domains = "bkubinszky.github.io";
    script.dataset.doNotTrack = "true";
    script.dataset.excludeSearch = "true";
    script.dataset.excludeHash = "true";
    script.dataset.beforeSend = "portfolioAnalyticsBeforeSend";

    document.head.appendChild(script);
  }

  function saveConsent(value) {
    consent = {
      choice: value,
      expiresAt: Date.now() + consentDuration
    };

    let saved = false;

    try {
      localStorage.setItem(storageKey, JSON.stringify(consent));
      saved = true;
    } catch {
      // Consent applies to the current page only.
    }

    banner.hidden = true;

    if (getChoice() === "accepted") {
      loadAnalytics();
    } else if (trackerRequested && saved) {
      window.location.reload();
    }
  }

  function applyConsent() {
    const choice = getChoice();

    banner.hidden = choice !== null;

    if (choice === "accepted") {
      loadAnalytics();
    } else if (trackerRequested) {
      window.location.reload();
    }
  }

  banner.querySelectorAll("[data-analytics-choice]").forEach(button => {
    button.addEventListener("click", () => {
      saveConsent(button.dataset.analyticsChoice);
    });
  });

  settings.addEventListener("click", () => {
    banner.hidden = false;
    banner.querySelector("[data-analytics-choice]").focus();
  });

  window.addEventListener("storage", event => {
    if (event.key !== storageKey && event.key !== null) return;

    consent = parseConsent(event.newValue);
    applyConsent();
  });

  settings.hidden = false;
  applyConsent();
})();