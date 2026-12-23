((serviceWorker) => {
  if (!serviceWorker) {
    return;
  }

  var bootsKey = "mypreflight:recent-boots";
  var reloadWindowMs = 10000;
  var reloadLimit = 4;
  var reloading = false;

  var countRecentBoots = () => {
    try {
      var now = Date.now();
      var boots = JSON.parse(sessionStorage.getItem(bootsKey) || "[]").filter((at) => now - at < reloadWindowMs);
      boots.push(now);
      sessionStorage.setItem(bootsKey, JSON.stringify(boots));
      return boots.length;
    } catch {
      return 0;
    }
  };

  var reloadWithoutServiceWorker = () => {
    if (reloading) {
      return;
    }
    reloading = true;
    serviceWorker.getRegistration().then((registration) => {
      if (registration && serviceWorker.controller) {
        registration.unregister().then(() => window.location.reload());
      }
    });
  };

  var failedBuildAsset = (element) => {
    if (!element || (element.tagName !== "SCRIPT" && element.tagName !== "LINK")) {
      return null;
    }
    var address = element.src || element.href;
    if (!address) {
      return null;
    }
    var url = new URL(address, window.location.href);
    return url.origin === window.location.origin && url.pathname.indexOf("/assets/") === 0 ? url.href : null;
  };

  var reloadIfDeployedAway = (event) => {
    var url = failedBuildAsset(event.target);
    if (!url || reloading || !serviceWorker.controller) {
      return;
    }
    fetch(url, { cache: "no-store" }).then(
      (response) => {
        if (response.status === 404) {
          reloadWithoutServiceWorker();
        }
      },
      () => {},
    );
  };

  if (countRecentBoots() >= reloadLimit) {
    reloadWithoutServiceWorker();
    return;
  }

  window.addEventListener("error", reloadIfDeployedAway, true);
})(navigator.serviceWorker);
