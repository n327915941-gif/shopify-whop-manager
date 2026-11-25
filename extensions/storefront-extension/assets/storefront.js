
(function () {
  "use strict";

  const VERSION = "12.0.0";

  function initialize() {
    const elements = document.querySelectorAll(
      "[data-storefront-manager]"
    );

    elements.forEach(function (element) {
      if (element.dataset.initialized === "true") {
        return;
      }

      const config = {
        version: VERSION,
        shop: element.dataset.shop || "",
        debug: element.dataset.debug === "true",
        enabled: true,
        initialized: true
      };

      element.dataset.initialized = "true";

      window.StorefrontManager = Object.freeze(config);

      if (config.debug) {
        console.info(
          "[Storefront Manager] Initialized",
          config
        );
      }

      document.dispatchEvent(
        new CustomEvent("storefront-manager:ready", {
          detail: config
        })
      );
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialize,
      { once: true }
    );
  } else {
    initialize();
  }

  document.addEventListener(
    "shopify:section:load",
    initialize
  );
})();
