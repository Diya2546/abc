(function () {
  "use strict";

  const cache = new Map();

  const CSS = `
    .nfb {
        position: relative;
        width: 100%;
        border-radius: 10px;
        overflow: hidden;
        padding: 14px 0 16px;
        box-sizing: border-box;
        user-select: none;
        background: radial-gradient(
            ellipse at 50% 45%,
            #f1efea 0%,
            #d4d6db 70%,
            #bfc3ca 100%
        );
        font-family: Inter, system-ui, sans-serif;
    }

    .nfb * {
        box-sizing: border-box;
    }

    .nfb-stage {
        position: relative;
        width: 100%;
        outline: none;
        cursor: pointer;
        touch-action: pan-y;
        overflow: hidden;
    }

    .nfb-stage:focus-visible {
        outline: 2px solid #facc15;
        outline-offset: -3px;
    }

    .nfb-canvas {
        display: block;
        width: 100%;
        height: 100%;
        pointer-events: none;
    }

    .nfb-start-cover {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        object-fit: contain;
        height: auto;
        max-height: 85%;
        max-width: 75%;
        box-shadow: 0 7px 20px #0004;
        pointer-events: none;
    }

    .nfb [hidden] {
        display: none !important;
    }

    .nfb-status {
        margin: 0;
        padding: 8px 15px;
        text-align: center;
        font-size: 13px;
        color: #a11b1b;
    }

    .nfb-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        flex-wrap: wrap;
        padding: 8px 10px 0;
    }

    .nfb-btn {
        background: #0d1550;
        color: #ffffff;
        border: 0;
        border-radius: 999px;
        padding: 10px 16px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: background .18s, color .18s;
    }

    .nfb-btn:hover:not(:disabled) {
        background: #facc15;
        color: #0d1550;
    }

    .nfb-btn:disabled {
        opacity: .45;
        cursor: default;
    }

    .nfb-label {
        min-width: 92px;
        text-align: center;
        font-size: 12px;
        font-weight: 600;
        color: #0d1550;
    }

    .nfb:fullscreen {
        display: flex;
        flex-direction: column;
        justify-content: center;
        border-radius: 0;
        padding: 0;
    }

    @media (max-width: 500px) {

        .nfb {
            padding: 8px 0 12px;
        }

        .nfb-bar {
            gap: 6px;
        }

        .nfb-btn {
            padding: 9px 11px;
            font-size: 11px;
        }

        .nfb-label {
            min-width: 76px;
            font-size: 11px;
        }
    }
    `;

  // =====================================
  // INSERT CSS AUTOMATICALLY
  // =====================================

  function installCSS() {
    let style = document.getElementById("nfb-css");

    if (!style) {
      style = document.createElement("style");

      style.id = "nfb-css";

      document.head.appendChild(style);
    }

    style.textContent = CSS;
  }

  // =====================================
  // PRELOAD AND CACHE IMAGES
  // =====================================

  function loadImage(path) {
    if (!cache.has(path)) {
      const promise = new Promise((resolve, reject) => {
        const img = new Image();

        img.decoding = "async";

        img.onload = () => {
          if (img.decode) {
            img
              .decode()
              .catch(() => {})
              .then(() => resolve(img));
          } else {
            resolve(img);
          }
        };

        img.onerror = () => {
          reject(new Error("Could not load: " + path));
        };

        img.src = path;
      });

      cache.set(path, promise);

      promise.catch(() => {
        if (cache.get(path) === promise) {
          cache.delete(path);
        }
      });
    }

    return cache.get(path);
  }

  function warm(paths) {
    paths.forEach((path) => {
      loadImage(path).catch(() => {});
    });
  }

  const ease = (t) => t * t * (3 - 2 * t);

  const clamp = (value, min, max) => {
    return Math.max(min, Math.min(max, value));
  };

  // =====================================
  // MAIN FLIPBOOK CLASS
  // =====================================

  class NCITFlipbook {
    constructor(host, pagePaths, options = {}) {
      installCSS();

      this.host = host;

      this.pages = pagePaths.slice();

      this.N = Math.ceil(this.pages.length / 2);

      this.cur = options.initialOpen && this.pages.length >= 3 ? 1 : 0;

      this.duration = clamp(Number(options.duration) || 720, 350, 1500);

      // PAGE 3 ALIGNMENT CORRECTION

      this.page3CropTop =
        options.page3CropTop === undefined
          ? 29 / 2048
          : clamp(Number(options.page3CropTop) || 0, 0, 0.1);

      this.aspect = 0.7076;

      this.reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      this.images = [];

      this.textures = new Map();

      this.animation = null;

      this.raf = 0;

      this.loaded = false;

      this.busy = false;

      this.destroyed = false;

      this.build();

      this.resize();

      this.warmAndShow();
    }

    // =====================================
    // CREATE HTML ELEMENTS
    // =====================================

    el(tag, cls) {
      const element = document.createElement(tag);

      if (cls) {
        element.className = cls;
      }

      return element;
    }

    btn(text, label, action) {
      const button = this.el("button", "nfb-btn");

      button.type = "button";

      button.textContent = text;

      button.setAttribute("aria-label", label);

      button.addEventListener("click", action);

      return button;
    }

    // =====================================
    // BUILD FLIPBOOK INTERFACE
    // =====================================

    build() {
      const root = (this.root = this.el("section", "nfb"));

      root.setAttribute("aria-label", "NCIT catalogue");

      this.stage = this.el("div", "nfb-stage");

      this.stage.tabIndex = 0;

      this.stage.setAttribute(
        "aria-label",
        "Catalogue. Click right for next page or left for previous page.",
      );

      this.canvas = this.el("canvas", "nfb-canvas");

      this.canvas.setAttribute("aria-hidden", "true");

      this.ctx = this.canvas.getContext("2d", {
        alpha: true,
      });

      // SHOW COVER IMMEDIATELY

      this.preview = this.el("img", "nfb-start-cover");

      this.preview.alt = "NCIT catalogue front cover";

      this.preview.draggable = false;

      this.preview.decoding = "async";

      if (this.pages[0]) {
        this.preview.src = this.pages[0];
      }

      this.preview.addEventListener("error", () => {
        this.preview.hidden = true;
      });

      this.stage.append(this.canvas, this.preview);

      // NO LOADING MESSAGE

      this.status = this.el("p", "nfb-status");

      this.status.setAttribute("role", "status");

      this.status.hidden = true;

      // NAVIGATION BUTTONS

      const bar = (this.bar = this.el("div", "nfb-bar"));

      this.btnPrev = this.btn("‹ Previous", "Previous page", () => this.prev());

      this.label = this.el("span", "nfb-label");

      this.label.setAttribute("aria-live", "polite");

      this.btnNext = this.btn("Next ›", "Next page", () => this.next());

      this.btnFs = this.btn("⛶ Fullscreen", "View fullscreen", () =>
        this.toggleFullscreen(),
      );

      bar.append(this.btnPrev, this.label, this.btnNext, this.btnFs);

      root.append(this.stage, this.status, bar);

      this.host.replaceChildren(root);

      // WINDOW RESIZE

      this.onResize = () => this.resize();

      // FULLSCREEN

      this.onFs = () => {
        const on = this.isFullscreen();

        this.btnFs.textContent = on ? "⤢ Exit Fullscreen" : "⛶ Fullscreen";

        this.btnFs.setAttribute(
          "aria-label",
          on ? "Exit fullscreen" : "View fullscreen",
        );

        this.resize();
      };

      // KEYBOARD CONTROLS

      this.onKey = (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();

          if (event.key === "ArrowRight") {
            this.next();
          } else {
            this.prev();
          }
        }
      };

      // CLICK TO FLIP

      this.onClick = (event) => {
        if (this.skipClick || this.busy) {
          return;
        }

        this.stage.focus({
          preventScroll: true,
        });

        const rect = this.stage.getBoundingClientRect();

        if (this.cur === 0) {
          this.next();
        } else if (event.clientX < rect.left + rect.width / 2) {
          this.prev();
        } else {
          this.next();
        }
      };

      this.stage.addEventListener("click", this.onClick);

      // MOBILE SWIPE

      let down = null;

      this.stage.addEventListener("pointerdown", (event) => {
        down = {
          x: event.clientX,
          y: event.clientY,
        };

        this.skipClick = false;
      });

      this.stage.addEventListener("pointercancel", () => {
        down = null;
      });

      this.stage.addEventListener("pointerup", (event) => {
        if (
          down &&
          Math.abs(event.clientX - down.x) > 45 &&
          Math.abs(event.clientX - down.x) > Math.abs(event.clientY - down.y)
        ) {
          this.skipClick = true;

          if (event.clientX < down.x) {
            this.next();
          } else {
            this.prev();
          }
        }

        down = null;
      });

      root.addEventListener("keydown", this.onKey);

      window.addEventListener("resize", this.onResize, { passive: true });

      document.addEventListener("fullscreenchange", this.onFs);

      if (window.ResizeObserver) {
        this.observer = new ResizeObserver(this.onResize);

        this.observer.observe(root);
      }

      this.updateUI();
    }

    // =====================================
    // PRELOAD IMAGES
    // =====================================

    async warmAndShow() {
      if (!this.pages.length) {
        return this.showError("No catalogue images found.");
      }

      this.jobs = this.pages.map((path, i) => {
        return loadImage(path).then((img) => {
          if (!this.destroyed) {
            this.images[i] = img;

            this.textures.delete(i);
          }

          return img;
        });
      });

      this.jobs.forEach((job) => {
        job.catch(() => {});
      });

      try {
        const cover = await this.jobs[0];

        if (this.destroyed) return;

        this.aspect = cover.naturalWidth / cover.naturalHeight;

        await this.ensure(this.visible(this.cur));

        if (this.destroyed) return;

        this.loaded = true;

        this.resize();

        this.render();

        this.preview.hidden = true;

        this.updateUI();
      } catch (error) {
        this.showError("Catalogue image could not load. Check image paths.");

        console.error(error);
      }
    }

    showError(text) {
      if (this.destroyed) return;

      this.status.textContent = text;

      this.status.hidden = false;
    }

    // =====================================
    // PAGE ORDER
    // =====================================

    visible(state) {
      const left = state > 0 ? state * 2 - 1 : null;

      const right = state * 2 < this.pages.length ? state * 2 : null;

      return [left !== null && left < this.pages.length ? left : null, right];
    }

    async ensure(indices) {
      await Promise.all(
        [...new Set(indices)]

          .filter((i) => {
            return i !== null && this.pages[i];
          })

          .map((i) => this.jobs[i]),
      );
    }

    isFullscreen() {
      return document.fullscreenElement === this.root;
    }

    // =====================================
    // RESPONSIVE BOOK SIZE
    // =====================================

    resize() {
      if (this.destroyed || !this.ctx) return;

      const w = Math.max(
        1,

        Math.floor(this.root.clientWidth || this.host.clientWidth || 320),
      );

      const fs = this.isFullscreen();

      const pad = w < 480 ? 12 : 30;

      const h = Math.max(
        50,

        Math.min(
          fs
            ? window.innerHeight - 130
            : Math.min(650, window.innerHeight * 0.7),

          (w - pad * 2) / (2 * this.aspect),
        ),
      );

      const ph = Math.floor(h);

      const pw = Math.floor(ph * this.aspect);

      const stageH = Math.ceil(ph + (w < 480 ? 42 : 72));

      const dpr = Math.min(
        window.devicePixelRatio || 1,

        1.75,
      );

      if (
        this.W === w &&
        this.H === stageH &&
        this.pw === pw &&
        this.dpr === dpr
      ) {
        return;
      }

      this.W = w;

      this.H = stageH;

      this.ph = ph;

      this.pw = pw;

      this.dpr = dpr;

      this.stage.style.height = stageH + "px";

      this.canvas.width = Math.round(w * dpr);

      this.canvas.height = Math.round(stageH * dpr);

      this.preview.style.width = pw + "px";

      this.textures.clear();

      this.render();
    }

    // =====================================
    // IMAGE TEXTURE AND ALIGNMENT
    // =====================================

    texture(i) {
      if (i === null || !this.images[i]) {
        return null;
      }

      if (this.textures.has(i)) {
        return this.textures.get(i);
      }

      const img = this.images[i];

      const canvas = document.createElement("canvas");

      canvas.width = Math.max(1, Math.round(this.pw * this.dpr));

      canvas.height = Math.max(1, Math.round(this.ph * this.dpr));

      const context = canvas.getContext("2d");

      // PAGE 2 AND PAGE 3 ALIGNMENT FIX
      // 10000+ TEXT CORRECTION

      const crop =
        i === 2 ? Math.round(img.naturalHeight * this.page3CropTop) : 0;

      // DRAW ORIGINAL PAGE

      context.drawImage(
        img,

        0,
        crop,

        img.naturalWidth,
        img.naturalHeight - crop,

        0,
        0,

        canvas.width,
        canvas.height,
      );

      // PAGE 5 AND PAGE 6 ALIGNMENT FIX
      // WE BELIEVE IN QUALITY EDUCATION

      if (i === 5) {
        const sourceScaleX = img.naturalWidth / 1451;

        const sourceScaleY = img.naturalHeight / 2048;

        const displayScaleX = canvas.width / 1451;

        const displayScaleY = canvas.height / 2048;

        // Original text region

        const sourceX = 0;

        const sourceY = 1160;

        const regionWidth = 160;

        const regionHeight = 310;

        // Move text down by 11 pixels

        const correctionY = 11;

        context.drawImage(
          img,

          sourceX * sourceScaleX,

          sourceY * sourceScaleY,

          regionWidth * sourceScaleX,

          regionHeight * sourceScaleY,

          sourceX * displayScaleX,

          (sourceY + correctionY) * displayScaleY,

          regionWidth * displayScaleX,

          regionHeight * displayScaleY,
        );
      }

      // SAVE CORRECTED PAGE

      this.textures.set(i, canvas);

      return canvas;
    }

    // =====================================
    // BOOK CENTER POSITION
    // =====================================

    spine(state) {
      const [left, right] = this.visible(state);

      return (
        this.W / 2 +
        (left === null ? -this.pw / 2 : right === null ? this.pw / 2 : 0)
      );
    }

    // =====================================
    // DRAW FLAT PAGE
    // =====================================

    flat(i, x, y, side) {
      const context = this.ctx;

      const tex = this.texture(i);

      if (!tex) return;

      context.fillStyle = "#0d1550";

      context.fillRect(
        x - (side === "left" ? 2 : 0),

        y - 2,

        this.pw + 2,

        this.ph + 4,
      );

      context.drawImage(
        tex,

        x,

        y,

        this.pw,

        this.ph,
      );
    }

    // =====================================
    // CENTER BOOK SHADOW
    // =====================================

    gutter(spine, y) {
      const context = this.ctx;

      const n = Math.max(4, this.pw * 0.025);

      const gradient = context.createLinearGradient(
        spine - n,

        0,

        spine + n,

        0,
      );

      gradient.addColorStop(
        0,

        "rgba(0,0,0,0)",
      );

      gradient.addColorStop(
        0.5,

        "rgba(0,0,0,.10)",
      );

      gradient.addColorStop(
        1,

        "rgba(0,0,0,0)",
      );

      context.fillStyle = gradient;

      context.fillRect(
        spine - n,

        y,

        n * 2,

        this.ph,
      );
    }

    // =====================================
    // DRAW COMPLETE BOOK
    // =====================================

    render() {
      if (!this.ctx || !this.W) return;

      const context = this.ctx;

      context.setTransform(
        this.dpr,
        0,
        0,

        this.dpr,
        0,
        0,
      );

      context.clearRect(
        0,
        0,

        this.W,

        this.H,
      );

      const y = Math.round((this.H - this.ph) / 2);

      const animation = this.animation;

      const [oldLeft, oldRight] = this.visible(this.cur);

      const [newLeft, newRight] = animation
        ? this.visible(animation.target)
        : [oldLeft, oldRight];

      const t = animation ? ease(animation.progress) : 0;

      const spine = animation
        ? this.spine(this.cur) +
          (this.spine(animation.target) - this.spine(this.cur)) * t
        : this.spine(this.cur);

      const left = animation
        ? animation.forward
          ? oldLeft
          : newLeft
        : oldLeft;

      const right = animation
        ? animation.forward
          ? newRight
          : oldRight
        : oldRight;

      const leftEdge =
        left !== null || (animation && (oldLeft !== null || newLeft !== null))
          ? spine - this.pw
          : spine;

      const rightEdge =
        right !== null ||
        (animation && (oldRight !== null || newRight !== null))
          ? spine + this.pw
          : spine;

      // BOOK SHADOW

      context.save();

      context.shadowColor = "rgba(15,22,45,.32)";

      context.shadowBlur = 19;

      context.shadowOffsetY = 9;

      context.fillStyle = "rgba(15,22,45,.20)";

      context.fillRect(
        leftEdge,

        y + this.ph - 4,

        Math.max(1, rightEdge - leftEdge),

        4,
      );

      context.restore();

      // BOTH PAGES EXACTLY SAME HEIGHT

      this.flat(
        left,

        spine - this.pw,

        y,

        "left",
      );

      this.flat(
        right,

        spine,

        y,

        "right",
      );

      if (left !== null && right !== null) {
        this.gutter(spine, y);
      }

      if (animation) {
        this.turning(
          animation,

          spine,

          y,

          t,
        );
      }
    }

    // =====================================
    // REALISTIC SMOOTH PAGE CURL
    // =====================================

    turning(animation, spine, y, t) {
      const context = this.ctx;

      const width = this.pw;

      const height = this.ph;

      const front = this.texture(animation.front);

      const back = this.texture(animation.back);

      const theta = animation.forward ? Math.PI * t : Math.PI * (1 - t);

      // Lightweight animation strips

      const count = 36;

      const segment = width / count;

      const bend = 0.64 * Math.sin(theta);

      let x = spine;

      let depth = 0;

      for (let k = 0; k < count; k++) {
        const fraction = (k + 0.5) / count;

        const angle = theta + bend * Math.sin(Math.PI * fraction);

        const dx = segment * Math.cos(angle);

        depth += segment * Math.sin(angle);

        const x2 = x + dx;

        const startX = Math.min(x, x2);

        const drawWidth = Math.abs(dx);

        const lift = Math.min(
          16,

          depth * 0.055,
        );

        const extraHeight = 2 * lift;

        const tex = dx >= 0 ? front : back;

        if (drawWidth > 0.12) {
          const overlap = 0.7 / this.dpr;

          const destinationWidth = drawWidth + overlap;

          if (tex) {
            const sourceX = ((dx >= 0 ? k : count - k - 1) * tex.width) / count;

            context.drawImage(
              tex,

              sourceX,

              0,

              tex.width / count,

              tex.height,

              startX,

              y - lift,

              destinationWidth,

              height + extraHeight,
            );
          } else {
            context.fillStyle = "#f4f1e8";

            context.fillRect(
              startX,

              y - lift,

              destinationWidth,

              height + extraHeight,
            );
          }

          // REALISTIC DYNAMIC LIGHTING

          const shade = 0.18 * Math.sin(theta) * (0.35 + 0.65 * fraction);

          context.fillStyle = "rgba(13,21,40," + shade.toFixed(3) + ")";

          context.fillRect(
            startX,

            y - lift,

            destinationWidth,

            height + extraHeight,
          );
        }

        x = x2;
      }
    }

    // =====================================
    // SINGLE CLICK PAGE FLIP
    // =====================================

    async go(target) {
      if (!this.loaded || this.busy || this.destroyed || target === this.cur) {
        return;
      }

      target = clamp(target, 0, this.N);

      this.busy = true;

      this.updateUI();

      const from = this.cur;

      const [oldLeft, oldRight] = this.visible(from);

      const [newLeft, newRight] = this.visible(target);

      const forward = target > from;

      const front = forward ? oldRight : newRight;

      const back = forward ? newLeft : oldLeft;

      try {
        await this.ensure([oldLeft, oldRight, newLeft, newRight, front, back]);

        if (this.destroyed) return;

        // Prepare images before animation starts

        [oldLeft, oldRight, newLeft, newRight, front, back].forEach((i) =>
          this.texture(i),
        );

        this.status.hidden = true;

        if (this.reduced) {
          this.cur = target;

          this.render();

          return;
        }

        this.animation = {
          target,

          front,

          back,

          forward,

          progress: 0,
        };

        // SINGLE FRAME ANIMATION CYCLE

        await new Promise((resolve) => {
          this.finishAnimation = resolve;

          let startTime = null;

          const frame = (now) => {
            if (this.destroyed) {
              resolve();

              return;
            }

            if (startTime === null) {
              startTime = now;
            }

            this.animation.progress = clamp(
              (now - startTime) / this.duration,

              0,

              1,
            );

            this.render();

            if (this.animation.progress < 1) {
              this.raf = requestAnimationFrame(frame);
            } else {
              this.cur = target;

              this.animation = null;

              this.render();

              this.finishAnimation = null;

              resolve();
            }
          };

          this.raf = requestAnimationFrame(frame);
        });
      } catch (error) {
        this.showError("Unable to load this page. Check its image file.");

        console.error(error);
      } finally {
        if (!this.destroyed) {
          this.busy = false;

          this.updateUI();
        }
      }
    }

    // =====================================
    // NEXT PAGE
    // =====================================

    next() {
      return this.go(this.cur === this.N ? 0 : this.cur + 1);
    }

    // =====================================
    // PREVIOUS PAGE
    // =====================================

    prev() {
      if (this.cur > 0) {
        return this.go(this.cur - 1);
      }
    }

    previous() {
      return this.prev();
    }

    // =====================================
    // UPDATE BUTTONS
    // =====================================

    updateUI() {
      const [left, right] = this.visible(this.cur);

      this.btnPrev.disabled = !this.loaded || this.busy || this.cur === 0;

      this.btnNext.disabled = !this.loaded || this.busy;

      this.btnFs.disabled = this.destroyed;

      this.btnNext.textContent = this.cur === this.N ? "↺ Close" : "Next ›";

      this.btnNext.setAttribute(
        "aria-label",

        this.cur === this.N ? "Close catalogue" : "Next page",
      );

      if (this.cur === 0) {
        this.label.textContent = "Cover";
      } else if (right === null) {
        this.label.textContent = "Page " + (left + 1);
      } else {
        this.label.textContent = "Pages " + (left + 1) + " & " + (right + 1);
      }
    }

    // =====================================
    // FULLSCREEN
    // =====================================

    async toggleFullscreen() {
      try {
        if (this.isFullscreen()) {
          await document.exitFullscreen();
        } else if (this.root.requestFullscreen) {
          await this.root.requestFullscreen();
        }
      } catch (error) {
        console.warn(
          "Fullscreen unavailable",

          error,
        );
      }
    }

    // =====================================
    // REMOVE OLD FLIPBOOK INSTANCE
    // =====================================

    destroy() {
      this.destroyed = true;

      cancelAnimationFrame(this.raf);

      if (this.finishAnimation) {
        this.finishAnimation();
      }

      if (this.observer) {
        this.observer.disconnect();
      }

      window.removeEventListener(
        "resize",

        this.onResize,
      );

      document.removeEventListener(
        "fullscreenchange",

        this.onFs,
      );

      this.root.removeEventListener(
        "keydown",

        this.onKey,
      );

      if (this.isFullscreen()) {
        document
          .exitFullscreen()

          .catch(() => {});
      }

      this.root.remove();

      this.textures.clear();
    }
  }

  // =====================================
  // REGISTER FLIPBOOK
  // =====================================

  window.NCITFlipbook = NCITFlipbook;

  // =====================================
  // PRELOAD CATALOGUE BEFORE SELECTING
  // =====================================

  const categories = window.portfolioCategories || {};

  Object.values(categories)

    .flat()

    .forEach((item) => {
      if (item && item.type === "flipbook" && Array.isArray(item.pages)) {
        warm(item.pages);
      }
    });
})();
