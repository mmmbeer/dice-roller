import {
  Alpha, Color, Emitter, Force, GPURenderer, Life, Mass, Position,
  RadialVelocity, Radius, RandomDrift, Rate, Rotate, Scale, Span,
  SphereZone, System, Texture, Vector3D
} from "../vendor/nebula.js?v=eaec0a7a4e59";
import {THREE} from "../vendor/three.js?v=16c0398441ea";
import { particleProfile } from "./dice-particle-profiles.js?v=5add221b8ca5";

export function createDiceParticleSystem(box) {
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!box?.scene || reduced) return noParticleSystem();
  return new DiceParticleSystem(box);
}

class DiceParticleSystem {
  constructor(box) {
    this.box = box;
    this.desktop = box.renderer.capabilities.isWebGL2 || box.renderer.extensions.has("OES_texture_float");
    this.system = null;
    this.emitters = [];
    this.frame = null;
    this.stopTimer = null;
    this.lastFrame = 0;
  }

  begin(effectId, diceCount, selected) {
    this.clear();
    const spec = particleProfile(effectId);
    if (!spec) return;
    try {
      this.start(spec, diceCount, selected);
    } catch (error) {
      this.clear();
      console.error("GPU particle renderer could not initialize", error);
    }
  }

  start(spec, diceCount, selected) {
    const density = diceCount > 10 ? .42 : diceCount > 6 ? .58 : diceCount > 3 ? .76 : 1;
    const renderer = new GPURenderer(this.box.scene, THREE, {
      camera: this.box.camera,
      // Reuse the tray's capabilities instead of opening a probe context per throw.
      shouldForceDesktopRenderer: this.desktop,
      shouldForceMobileRenderer: !this.desktop,
      maxParticles: Math.max(96, Math.round(420 * density)),
      baseColor: 0xffffff,
      blending: spec.blend,
      depthTest: true,
      depthWrite: false,
      transparent: true
    });
    this.renderer = renderer;
    this.system = new System(180).addRenderer(renderer);
    const texture = this.texture = makeParticleTexture(spec.shape);
    this.emitters = (selected || this.box.diceList.slice(0, diceCount)).map(die => {
      const emitter = makeEmitter(spec, texture, density);
      emitter.followedDie = die;
      emitter.setPosition(die.position || die.body?.position).emit();
      this.system.addEmitter(emitter);
      return emitter;
    });
    this.stopTimer = setTimeout(() => this.emitters.forEach(emitter => emitter.stopEmit()), spec.duration * 1000);
    this.lastFrame = performance.now();
  }

  tick(time) {
    if (!this.system) return;
    const delta = Math.min(.05, Math.max(0, (time - this.lastFrame) / 1000));
    this.lastFrame = time;
    this.emitters.forEach(emitter => {
      const position = emitter.followedDie?.position;
      if (position) emitter.setPosition(position);
    });
    if (this.renderer) this.renderer.camera = this.box.camera;
    this.system.tick(delta);

    if (!this.system.getCount() && !this.emitters.some(emitter => emitter.isEmitting)) this.clear();
  }

  // Physics and settling own the frame loop until the dice stop moving.
  // Only particles that outlive the throw need independent frames.
  finish(render) {
    this.emitters.forEach(emitter => emitter.stopEmit());
    // Once the dice are still, a few fading sparks need not redraw a
    // high-density tray at the phone's full 90 or 120 Hz refresh rate.
    const mobile = globalThis.matchMedia?.("(pointer: coarse), (max-width: 600px)").matches;
    const drain = time => {
      if (mobile && time - this.lastFrame < 32) {
        this.frame = requestAnimationFrame(drain);
        return;
      }
      if (time - this.lastFrame > 1000 || document.hidden) this.clear();
      else this.tick(time);
      render();
      if (this.system) this.frame = requestAnimationFrame(drain);
    };
    if (this.system) this.frame = requestAnimationFrame(drain);
  }

  clear() {
    if (this.frame) cancelAnimationFrame(this.frame);
    if (this.stopTimer) clearTimeout(this.stopTimer);
    this.frame = null;
    this.stopTimer = null;
    this.emitters = [];
    // Nebula releases the atlas and removes Points, but leaves the GPU
    // geometry, material and input canvas texture to the caller.
    this.system?.destroy();
    this.renderer?.geometry.dispose();
    this.renderer?.material.dispose();
    this.texture?.dispose();
    this.texture = null;
    this.system = null;
    this.renderer = null;
  }

  destroy() { this.clear(); }
}

function makeEmitter(spec, texture, density) {
  const amount = [
    Math.max(1, Math.round(spec.rate[0] * density)),
    Math.max(1, Math.round(spec.rate[1] * density))
  ];
  const emitter = new Emitter().setRate(new Rate(new Span(...amount), new Span(...spec.interval)));
  emitter.damping = .012;
  emitter.setInitializers([
    new Position(new SphereZone(0, 0, 0, 10)),
    new Mass(1),
    new Radius(spec.radius[0] * 4.5, spec.radius[1] * 4.5),
    new Life(...spec.life),
    new RadialVelocity(new Span(...spec.speed), new Vector3D(0, 0, 1), spec.spread),
    new Texture(THREE, texture, { transparent: true, depthWrite: false })
  ]);
  const behaviours = [
    new Alpha(...spec.alpha),
    new Scale(...spec.scale),
    new Color(...spec.color)
  ];
  if (spec.drift) behaviours.push(new RandomDrift(...spec.drift));
  if (spec.force) behaviours.push(new Force(...spec.force));
  if (spec.rotate) behaviours.push(new Rotate(spec.rotate[0], spec.rotate[1], spec.rotate[1]));
  return emitter.setBehaviours(behaviours);
}

function makeParticleTexture(shape) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.translate(64, 64);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 58);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(.16, "rgba(255,255,255,.9)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  if (shape === "star") drawStar(ctx);
  else if (shape === "ember" || shape === "electric") drawStreak(ctx, shape === "electric");
  else if (shape === "crystal") drawCrystal(ctx);
  else if (shape === "glyph") drawGlyph(ctx);
  else { ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function drawStar(ctx) {
  ctx.beginPath();
  for (let index = 0; index < 16; index += 1) {
    const radius = index % 2 ? 13 : index % 4 ? 33 : 58;
    const angle = index * Math.PI / 8 - Math.PI / 2;
    ctx[index ? "lineTo" : "moveTo"](Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath(); ctx.fill();
}

function drawStreak(ctx, electric) {
  ctx.rotate(-.58);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "white";
  ctx.lineWidth = electric ? 9 : 15;
  ctx.shadowColor = "white";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(-54, electric ? 18 : 0);
  if (electric) { ctx.lineTo(-18, -10); ctx.lineTo(5, 8); ctx.lineTo(52, -16); }
  else ctx.lineTo(52, 0);
  ctx.stroke();
}

function drawCrystal(ctx) {
  ctx.strokeStyle = "white"; ctx.lineWidth = 6; ctx.lineCap = "round";
  for (let arm = 0; arm < 3; arm += 1) {
    ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(42, 0); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
}

function drawGlyph(ctx) {
  ctx.strokeStyle = "white"; ctx.lineWidth = 6; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(38, 0); ctx.lineTo(0, 48); ctx.lineTo(-38, 0); ctx.closePath();
  ctx.moveTo(-23, 0); ctx.lineTo(23, 0); ctx.moveTo(0, -27); ctx.lineTo(0, 27); ctx.stroke();
}

function noParticleSystem() {
  return { begin() {}, tick() {}, finish() {}, destroy() {} };
}
