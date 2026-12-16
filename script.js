(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var header = document.querySelector(".site-header");
  var navToggle = document.querySelector(".nav-toggle");
  var navLinks = document.querySelectorAll(".main-nav a");

  function closeNav() {
    if (!header || !navToggle) return;
    header.classList.remove("nav-open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle && header) {
    navToggle.addEventListener("click", function () {
      var isOpen = header.classList.toggle("nav-open");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    navLinks.forEach(function (link) {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });
  }

  var revealItems = document.querySelectorAll(".reveal");
  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );

    revealItems.forEach(function (item) {
      revealObserver.observe(item);
    });
  }

  var faqItems = document.querySelectorAll(".faq-list details");
  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  var hero = document.querySelector(".hero");
  var dashboard = document.querySelector(".dashboard-card");
  var glowOne = document.querySelector(".glow-one");
  var glowTwo = document.querySelector(".glow-two");

  if (hero && dashboard && !prefersReducedMotion) {
    var frame = null;
    var targetX = 0;
    var targetY = 0;

    function applyParallax() {
      frame = null;
      var ry = (-6 + targetX * 4).toFixed(2) + "deg";
      var rx = (2 - targetY * 4).toFixed(2) + "deg";
      var tx = (targetX * 10).toFixed(2) + "px";
      var ty = (targetY * 10).toFixed(2) + "px";

      dashboard.style.setProperty("--ry", ry);
      dashboard.style.setProperty("--rx", rx);
      dashboard.style.setProperty("--tx", tx);
      dashboard.style.setProperty("--ty", ty);

      if (glowOne) {
        glowOne.style.transform =
          "translate3d(" + (targetX * 26).toFixed(2) + "px, " + (targetY * 18).toFixed(2) + "px, 0)";
      }
      if (glowTwo) {
        glowTwo.style.transform =
          "translate3d(" + (targetX * -18).toFixed(2) + "px, " + (targetY * -14).toFixed(2) + "px, 0)";
      }
    }

    hero.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      var rect = hero.getBoundingClientRect();
      targetX = (event.clientX - rect.left) / rect.width - 0.5;
      targetY = (event.clientY - rect.top) / rect.height - 0.5;
      if (!frame) frame = window.requestAnimationFrame(applyParallax);
    });

    hero.addEventListener("pointerleave", function () {
      targetX = 0;
      targetY = 0;
      if (!frame) frame = window.requestAnimationFrame(applyParallax);
    });
  }
})();
