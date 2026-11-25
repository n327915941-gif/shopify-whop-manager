
(function () {
  'use strict';
  const VERSION = '12.1.0';

  async function initialize() {
    for (const element of document.querySelectorAll('[data-storefront-manager]')) {
      if (element.dataset.initialized === 'true') continue;

      element.dataset.initialized = 'true';

      const config = {
        version: VERSION,
        shop: element.dataset.shop || '',
        debug: element.dataset.debug === 'true',
        enabled: true,
        initialized: true,
        connection: 'checking'
      };

      window.StorefrontManager = Object.freeze({...config});

      try {
        const response = await fetch('/a/checkouts/proxy/diagnostic', {
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(10000)
        });

        const result = await response.json();

        if (
          !response.ok ||
          result.proxy_verified !== true ||
          result.shop !== config.shop
        ) {
          throw new Error('Proxy verification failed');
        }

        Object.assign(config, {
          connection: 'verified',
          workerVersion: result.version,
          bindingEnabled: result.whop_binding_enabled === true,
          paymentEnabled: false
        });

      } catch (error) {
        config.connection = 'failed';
        config.error = error.message;
      }

      window.StorefrontManager = Object.freeze({...config});

      if (config.debug) {
        console.info('[Storefront Manager]', window.StorefrontManager);
      }

      document.dispatchEvent(
        new CustomEvent('storefront-manager:ready', {
          detail: window.StorefrontManager
        })
      );
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, {
      once: true
    });
  } else {
    initialize();
  }

  document.addEventListener('shopify:section:load', initialize);
})();
