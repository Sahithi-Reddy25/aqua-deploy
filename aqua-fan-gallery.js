/* Aqua Insight Fan Gallery — framework-free drop-in component. */
(() => {
  "use strict";
  const root = document.querySelector(".aqua-fan-gallery");
  if (!root) return;

  const stage = root.querySelector("[data-fan-stage]");
  const cards = [...stage.querySelectorAll(".aqua-fan-card")];
  if (!stage || !cards.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobileQuery = window.matchMedia("(max-width: 760px)");
  const config = {
    cardWidth: 206,
    aspectRatio: 0.7,
    spacing: 0.78,
    curve: 0.14,
    tilt: 13.5,
    lift: 44,
    parting: 0.2,
    omega: 15.5,
    damping: 0.84,
  };

  let frame = 0;
  let active = -1;
  let hasStarted = false;
  let layout = null;
  let states = [];
  let targets = [];
  let lastTime = 0;
  let disposed = false;

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const createState = (pose, entrance = false) => ({
    x: pose.x,
    y: pose.y + (entrance ? 72 : 0),
    r: pose.r + (entrance ? (pose.r < 0 ? -20 : pose.r > 0 ? 20 : 0) : 0),
    vx: 0, vy: 0, vr: 0,
    alpha: entrance ? 0 : 1,
    va: 0,
  });

  function getBasePoses() {
    const stageWidth = stage.clientWidth;
    const baseWidth = Math.min(config.cardWidth, stageWidth * 0.235);
    const baseHeight = baseWidth / config.aspectRatio;
    const maxAngle = config.tilt * ((cards.length - 1) / 2) / Math.max(1, (cards.length - 1) / 2);
    const rad = maxAngle * Math.PI / 180;
    const extentX = (Math.cos(rad) * baseWidth + Math.sin(rad) * baseHeight) / 2;
    const step = baseWidth * config.spacing;
    const half = extentX + ((cards.length - 1) / 2) * step;
    const fit = Math.min(1, (stageWidth - 36) / (half * 2));
    const width = baseWidth * fit;
    const height = baseHeight * fit;
    const fittedStep = step * fit;
    const stageHeight = height + 112 * fit;
    const centreY = (stageHeight - height) / 2;
    const poses = cards.map((_, index) => {
      const middle = (cards.length - 1) / 2;
      const offset = index - middle;
      const share = offset / Math.max(1, middle);
      return {
        x: stageWidth / 2 - width / 2 + offset * fittedStep,
        y: centreY + Math.abs(share) ** 2 * config.curve * height,
        r: config.tilt * share,
      };
    });
    return { width, height, stageHeight, poses };
  }

  function setTargets() {
    targets = layout.poses.map((pose, index) => {
      const target = { ...pose };
      if (active >= 0) {
        if (index === active) {
          target.y -= config.lift;
          target.r = 0;
        } else {
          const direction = index < active ? -1 : 1;
          const distance = Math.abs(index - active);
          target.x += direction * config.parting * layout.width * (distance === 1 ? 1 : 0.72);
          target.y += distance === 1 ? 2 : 0;
        }
      }
      return target;
    });
  }

  function applyLayout() {
    if (disposed) return;
    if (mobileQuery.matches) {
      stage.style.height = "auto";
      cards.forEach(card => {
        card.style.width = "";
        card.style.height = "";
        card.style.transform = "";
        card.style.opacity = "";
        card.style.zIndex = "";
      });
      root.dataset.ready = "true";
      layout = null;
      return;
    }
    layout = getBasePoses();
    stage.style.height = `${layout.stageHeight}px`;
    cards.forEach((card, index) => {
      card.style.width = `${layout.width}px`;
      card.style.height = `${layout.height}px`;
      card.style.zIndex = String(index + 1);
    });
    states = layout.poses.map(pose => createState(pose, !hasStarted && !reducedMotion.matches));
    setTargets();
    if (hasStarted || reducedMotion.matches) {
      states = targets.map(pose => createState(pose));
      render();
      root.dataset.ready = "true";
    } else {
      render();
      root.dataset.ready = "true";
    }
  }

  function render() {
    if (!layout || mobileQuery.matches) return;
    states.forEach((state, index) => {
      const card = cards[index];
      card.style.transform =
        `translate3d(${state.x.toFixed(2)}px,${state.y.toFixed(2)}px,0) rotate(${state.r.toFixed(3)}deg)`;
      card.style.opacity = String(clamp(state.alpha, 0, 1));
      card.style.zIndex = String(1 + index + (index === active ? cards.length : 0));
    });
    root.classList.toggle("is-active", active >= 0);
  }

  function spring(value, velocity, target, omega, damping, dt) {
    const acceleration = (target - value) * omega * omega - 2 * damping * omega * velocity;
    velocity += acceleration * dt;
    value += velocity * dt;
    if (Math.abs(target - value) < 0.025 && Math.abs(velocity) < 0.04) {
      value = target;
      velocity = 0;
    }
    return [value, velocity];
  }

  function tick(time) {
    frame = 0;
    if (disposed || !layout || mobileQuery.matches) return;
    const dt = lastTime ? Math.min(0.04, (time - lastTime) / 1000) : 1 / 60;
    lastTime = time;
    let moving = false;
    states.forEach((state, index) => {
      const target = targets[index];
      [state.x, state.vx] = spring(state.x, state.vx, target.x, config.omega, config.damping, dt);
      [state.y, state.vy] = spring(state.y, state.vy, target.y, config.omega, config.damping, dt);
      [state.r, state.vr] = spring(state.r, state.vr, target.r, config.omega, config.damping, dt);
      const alphaTarget = 1;
      [state.alpha, state.va] = spring(state.alpha, state.va, alphaTarget, 13, 0.9, dt);
      if (state.vx || state.vy || state.vr || state.va) moving = true;
      if (state.x !== target.x || state.y !== target.y || state.r !== target.r || state.alpha !== 1) moving = true;
    });
    render();
    if (moving) frame = requestAnimationFrame(tick);
    else lastTime = 0;
  }

  function wake() {
    if (reducedMotion.matches) {
      states = targets.map(pose => createState(pose));
      render();
      return;
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function setActive(index) {
    if (mobileQuery.matches) return;
    if (index === active) return;
    cards[active]?.removeAttribute("aria-current");
    active = index;
    if (active >= 0) cards[active].setAttribute("aria-current", "true");
    else cards.forEach(card => card.removeAttribute("aria-current"));
    setTargets();
    wake();
  }

  function start() {
    if (hasStarted || disposed) return;
    hasStarted = true;
    if (mobileQuery.matches) {
      root.dataset.ready = "true";
      return;
    }
    if (reducedMotion.matches) {
      states = targets.map(pose => createState(pose));
      render();
      return;
    }
    states = layout.poses.map(pose => createState(pose, true));
    setTargets();
    wake();
  }

  cards.forEach((card, index) => {
    card.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") setActive(index);
    });
    card.addEventListener("focus", () => setActive(index));
    card.addEventListener("keydown", event => {
      let next = -1;
      if (event.key === "ArrowRight") next = (index + 1) % cards.length;
      if (event.key === "ArrowLeft") next = (index - 1 + cards.length) % cards.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = cards.length - 1;
      if (next >= 0) {
        event.preventDefault();
        cards[next].focus({ preventScroll: true });
        if (mobileQuery.matches) cards[next].scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest", inline: "center" });
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setActive(-1);
        card.blur();
      }
    });
  });

  stage.addEventListener("pointerleave", () => {
    if (!stage.contains(document.activeElement)) setActive(-1);
  });
  stage.addEventListener("focusout", () => {
    requestAnimationFrame(() => {
      if (!stage.contains(document.activeElement)) setActive(-1);
    });
  });

  const resize = new ResizeObserver(() => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    applyLayout();
    if (hasStarted && !mobileQuery.matches) {
      setTargets();
      wake();
    }
  });
  resize.observe(stage);

  const onMotionChange = () => {
    if (reducedMotion.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (layout) {
        states = targets.map(pose => createState(pose));
        render();
      }
    }
  };
  reducedMotion.addEventListener?.("change", onMotionChange);
  mobileQuery.addEventListener?.("change", () => applyLayout());

  applyLayout();
  if (reducedMotion.matches) {
    hasStarted = true;
  } else if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        start();
        observer.disconnect();
      }
    }, { threshold: 0.18 });
    observer.observe(root);
  } else {
    start();
  }

  window.addEventListener("pagehide", () => {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    resize.disconnect();
  }, { once: true });
})();