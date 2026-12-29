/*================================  */
/*================================  */
/* ====== HEADER COMPONENT ======== */
/*================================  */
/*================================ */

class Header {
  constructor() {
    this.navbar = document.querySelector(".nav-bar");
    if (!this.navbar) return;

    this.toggle = this.navbar.querySelector(".menu-toggle");
    this.navLinks = this.navbar.querySelector(".nav-links");
    this.menuItems = this.navLinks.querySelectorAll(".nav-menu-items > a, .nav-mobile-extras");
    this.menuCycle = 0;
    this.desktop = window.matchMedia("(min-width: 992px)");
    this.background = document.querySelectorAll(
      ".nav-bar .logo, main, .site-footer, .floating-btn-container"
    );

    const updateBar = () => this.navbar.classList.toggle("scrolled", window.scrollY > 50);
    updateBar();
    window.addEventListener("scroll", updateBar, { passive: true });

    this.toggle.addEventListener("click", () => this.setOpen(!this.isOpen));
    this.navbar.addEventListener("click", (event) => {
      // O fundo escurecido é o pseudoelemento da barra.
      if (this.isOpen && (event.target === this.navbar || event.target.closest("a"))) {
        this.setOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!this.isOpen) return;
      if (event.key === "Escape") {
        this.setOpen(false);
      } else if (event.key === "Tab") {
        const lastLink = this.navLinks.querySelector(".nav-mobile-extras a");
        if (event.shiftKey && document.activeElement === this.toggle) {
          event.preventDefault();
          lastLink.focus();
        } else if (!event.shiftKey && document.activeElement === lastLink) {
          event.preventDefault();
          this.toggle.focus();
        }
      }
    });

    this.desktop.addEventListener("change", () => {
      this.setOpen(false);
      // A troca de layout não deve animar o menu fechado.
      this.navLinks.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    });
    this.setOpen(false);
  }

  waitForEntrance(element) {
    const transitions = element.getAnimations().filter(({ transitionProperty }) =>
      transitionProperty === "transform" || transitionProperty === "opacity"
    );
    return Promise.allSettled(transitions.map((transition) => transition.finished));
  }

  async setOpen(open) {
    const cycle = ++this.menuCycle;
    const wasOpen = this.isOpen;
    this.isOpen = open;
    this.menuItems.forEach((item) => item.classList.remove("menu-item-visible"));
    document.documentElement.classList.toggle("menu-open", open);
    this.toggle.setAttribute("aria-expanded", String(open));
    this.toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    this.navLinks.inert = !open && !this.desktop.matches;
    this.background.forEach((item) => { item.inert = open; });

    if (open) this.navLinks.scrollTop = 0;
    if ((open || wasOpen) && !this.desktop.matches) {
      this.toggle.focus({ preventScroll: true });
    }

    if (!open) return;

    // Cada etapa aguarda a anterior. Fechar ou reabrir cancela a cascata.
    let previous = this.navLinks;
    for (const item of this.menuItems) {
      await this.waitForEntrance(previous);
      if (cycle !== this.menuCycle) return;
      item.classList.add("menu-item-visible");
      previous = item;
    }
  }
}

/*================================  */
/*================================  */
/* ====== SMOOTH SCROLL =========== */
/*================================  */
/*================================ */

class SmoothScroll {
  constructor() {
    this.init();
  }

  init() {
    const anchors = document.querySelectorAll('a[href^="#"]');
    anchors.forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        if (href === "#") return;

        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          const navbarHeight = 72;
          const targetPos = target.getBoundingClientRect().top + window.scrollY - navbarHeight;
          window.scrollTo({ top: targetPos, behavior: "smooth" });
        }
      });
    });
  }
}

/*================================  */
/*================================  */
/* ====== FAQ ACCORDION =========== */
/*================================  */
/*================================ */

class FaqAccordion {
  constructor() {
    this.items = document.querySelectorAll(".faq-item, .service-faq-item");
    if (this.items.length === 0) return;
    this.init();
  }

  init() {
    this.instances = [];
    this.items.forEach((item) => {
      this.instances.push(new FaqAccordionItem(item, this));
    });
  }

  closeOthers(currentItem) {
    const parent = currentItem.el.parentElement;
    this.instances.forEach((instance) => {
      if (
        instance !== currentItem &&
        instance.el.parentElement === parent &&
        instance.el.open &&
        !instance.isClosing
      ) {
        instance.shrink();
      }
    });
  }
}

class FaqAccordionItem {
  constructor(el, manager) {
    this.el = el;
    this.manager = manager;
    this.summary = el.querySelector("summary");
    this.content = el.querySelector(".faq-answer, .service-faq-answer");
    if (!this.summary || !this.content) return;

    this.animation = null;
    this.contentAnimation = null;
    this.isClosing = false;
    this.isExpanding = false;

    this.summary.addEventListener("click", (e) => this.onClick(e));
  }

  onClick(e) {
    e.preventDefault();

    if (this.isClosing || !this.el.open) {
      this.open();
    } else if (this.isExpanding || this.el.open) {
      this.shrink();
    }
  }

  open() {
    if (this.manager) {
      this.manager.closeOthers(this);
    }

    this.isClosing = false;
    this.el.classList.remove("is-closing");

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const duration = prefersReducedMotion ? 0 : 320;

    const startHeight = this.el.offsetHeight;

    this.el.style.height = "auto";
    this.el.open = true;

    const endHeight = this.el.offsetHeight;

    this.isExpanding = true;
    this.el.style.overflow = "hidden";

    if (this.animation) this.animation.cancel();
    if (this.contentAnimation) this.contentAnimation.cancel();

    if (duration === 0 || !this.el.animate) {
      this.onAnimationFinish(true);
      return;
    }

    this.animation = this.el.animate(
      {
        height: [`${startHeight}px`, `${endHeight}px`],
      },
      {
        duration: duration,
        easing: "cubic-bezier(0.25, 1, 0.5, 1)",
      }
    );

    this.contentAnimation = this.content.animate(
      {
        opacity: [0, 1],
        transform: ["translateY(-8px)", "translateY(0)"],
      },
      {
        duration: duration,
        easing: "cubic-bezier(0.25, 1, 0.5, 1)",
      }
    );

    this.animation.onfinish = () => this.onAnimationFinish(true);
    this.animation.oncancel = () => {
      this.isExpanding = false;
    };
  }

  shrink() {
    this.isExpanding = false;
    this.isClosing = true;
    this.el.classList.add("is-closing");

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const duration = prefersReducedMotion ? 0 : 280;

    const startHeight = this.el.offsetHeight;
    const computedStyle = window.getComputedStyle(this.el);
    const paddingBorder =
      (parseFloat(computedStyle.paddingTop) || 0) +
      (parseFloat(computedStyle.paddingBottom) || 0) +
      (parseFloat(computedStyle.borderTopWidth) || 0) +
      (parseFloat(computedStyle.borderBottomWidth) || 0);
    const endHeight = this.summary.offsetHeight + paddingBorder;

    this.el.style.overflow = "hidden";

    if (this.animation) this.animation.cancel();
    if (this.contentAnimation) this.contentAnimation.cancel();

    if (duration === 0 || !this.el.animate) {
      this.onAnimationFinish(false);
      return;
    }

    this.animation = this.el.animate(
      {
        height: [`${startHeight}px`, `${endHeight}px`],
      },
      {
        duration: duration,
        easing: "cubic-bezier(0.25, 1, 0.5, 1)",
      }
    );

    this.contentAnimation = this.content.animate(
      {
        opacity: [1, 0],
        transform: ["translateY(0)", "translateY(-6px)"],
      },
      {
        duration: Math.max(120, duration - 60),
        easing: "ease-in",
      }
    );

    this.animation.onfinish = () => this.onAnimationFinish(false);
    this.animation.oncancel = () => {
      this.isClosing = false;
      this.el.classList.remove("is-closing");
    };
  }

  onAnimationFinish(isOpen) {
    this.el.open = isOpen;
    this.animation = null;
    this.contentAnimation = null;
    this.isClosing = false;
    this.isExpanding = false;
    this.el.classList.remove("is-closing");
    this.el.style.height = "";
    this.el.style.overflow = "";
  }
}

/*================================  */
/* ====== FLOATING BUTTONS ======== */
/*================================  */

class FloatingButtons {
  constructor() {
    this.scrollToTopBtn = document.getElementById("scroll-to-top");
    this.lastScrollTop = 0;
    this.init();
  }

  init() {
    if (!this.scrollToTopBtn) return;

    let ticking = false;
    window.addEventListener("scroll", () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          this.handleScroll(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    // Clique no botão: rola suavemente até o topo
    this.scrollToTopBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    });

    this.handleScroll(window.scrollY);
  }

  handleScroll(scrollY) {
    // Mostra o botão só quando: passou de 200px E está rolando pra CIMA
    if (scrollY > 200 && scrollY < this.lastScrollTop) {
      this.scrollToTopBtn.classList.add("show");
    } else if (scrollY <= 200 || scrollY > this.lastScrollTop) {
      this.scrollToTopBtn.classList.remove("show");
    }

    // Guarda a posição atual pra comparar na próxima rolagem
    this.lastScrollTop = scrollY <= 0 ? 0 : scrollY;
  }
}


/*================================  */
/*================================  */
/* ====== INIT ==================== */
/*================================  */
/*================================ */

document.addEventListener("DOMContentLoaded", () => {
  new Header();
  new SmoothScroll();
  new FaqAccordion();
  new FloatingButtons();

  const popular = document.querySelector(".popular-swiper");
  if (popular && !popular.swiper && typeof Swiper !== "undefined") {
    new Swiper(popular, {
      slidesPerView: "auto",
      spaceBetween: 12,
      watchOverflow: true,
      watchSlidesProgress: true,
      navigation: {
        nextEl: "#popular-next",
        prevEl: "#popular-prev",
        disabledClass: "swiper-button-disabled",
      },
      pagination: {
        el: ".popular-swiper-pagination",
        clickable: true,
      },
      breakpoints: {
        900: { spaceBetween: 16 },
      },
    });
  }
});
