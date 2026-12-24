import {
  CHARACTER_BY_ID, DIFFICULTY_BY_ID, SPELLS, SPELL_IDS, STARTER_SPELLS, STATS, STAT_IDS,
  ELEMENTS, COUNTERS, COUNTER_BONUS, FUSIONS, ENEMIES, ENEMY_IDS, BOSSES, REGIONS, REGION_SECONDS,
  regionIndexAt, realmIndexForLevel, REALMS, xpForLevel, TIER_NAMES, pairKey, TIME_PHASE_SECONDS, formatTime,
} from './data.js';
import { phaseNameAt } from './art/scene.js';
import { clamp, lerp, easeOut, TAU, rgba, boltPoints } from './art/util.js';
import { renderGame } from './render.js';
import { PixelFxLayer } from './pixelFx.js';

const STICK_RADIUS = 46;

export class Game {
  constructor(canvas, audio, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.audio = audio;
    this.callbacks = callbacks;
    this.mode = 'attract';
    this.runState = 'idle';
    this.last = 0;
    this.attractTime = 468;
    this.dpr = 1;
    this.w = 1; this.h = 1; this.horizon = 200; this.focusY = 300;
    this.maxParticles = 360;
    this.maxEnemies = 122;
    this.keys = new Set();
    this.stick = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
    this.player = null;
    this.resetArrays();
    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', this._onResize);
    this.bindInput();
  }

  resetArrays() {
    this.enemies = []; this.pProj = []; this.eProj = []; this.gems = []; this.particles = [];
    this.effects = []; this.texts = []; this.timed = []; this.hazards = [];
  }

  resize() {
    this.w = Math.max(300, window.innerWidth || 390);
    this.h = Math.max(420, window.innerHeight || 760);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    if (this.mode === 'attract') {
      this.horizon = this.h * 0.44;
      this.focusY = this.h * 0.56;
    } else {
      this.horizon = Math.max(112, Math.min(this.h * 0.29, 255));
      this.focusY = this.h * 0.57;
    }
    this.maxParticles = (this.w * this.h > 520000) ? 400 : 350;
  }

  bindInput() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'run' || this.runState !== 'playing') return;
      if (this.stick.id !== null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.stick.id = e.pointerId;
      this.stick.ox = e.clientX; this.stick.oy = e.clientY;
      this.stick.dx = 0; this.stick.dy = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ }
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stick.id) return;
      let dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy;
      const len = Math.hypot(dx, dy);
      if (len > STICK_RADIUS) { dx = dx / len * STICK_RADIUS; dy = dy / len * STICK_RADIUS; }
      this.stick.dx = dx; this.stick.dy = dy;
      e.preventDefault();
    });
    const end = (e) => {
      if (e.pointerId === this.stick.id) { this.stick.id = null; this.stick.dx = 0; this.stick.dy = 0; }
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('lostpointercapture', end);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  resetInput() {
    this.stick.id = null; this.stick.dx = 0; this.stick.dy = 0;
    if (this.keys) this.keys.clear();
    if (this.player) { this.player.mvx = 0; this.player.mvy = 0; }
  }

  setKey(code, down) {
    if (down) this.keys.add(code); else this.keys.delete(code);
  }

  enterAttract() {
    this.mode = 'attract';
    this.runState = 'idle';
    this.resetInput();
    this.resetArrays();
    this.player = null;
    this.boss = null;
    if (this.pixelFx) this.pixelFx.clear();
    this.resize();
  }

  leaveRun() {
    this.enterAttract();
    if (this.audio) { this.audio.setPaused(false); this.audio.setIntensity(0); this.audio.stopMusic(); }
  }

  start(charId, diffId) {
    const char = CHARACTER_BY_ID[charId] || Object.values(CHARACTER_BY_ID)[0];
    const diff = DIFFICULTY_BY_ID[diffId] || DIFFICULTY_BY_ID.thuong;
    this.mode = 'run';
    this.runState = 'playing';
    this.charId = char.id; this.char = char; this.diff = diff;
    this.resize();
    this.resetArrays();
    this.resetInput();
    if (this.pixelFx) this.pixelFx.clear();
    this.uid = 1; this.particleRing = 0; this.flash = 0; this.hurtFlash = 0; this.shake = 0;
    this.elapsed = 0; this.kills = 0; this.bossKills = 0; this.bonusScore = 0; this.totalDamage = 0;
    this.boss = null; this.bossIdx = 0; this.bossKickDash = false; this.finalStorm = 0; this.stormFlash = 0;
    this.bossKillsDone = {};
    this.regionIdx = 0; this.prevRegionIdx = 0; this.regionBlend = 1; this.lastRegionIdx = -1;
    this.spawnAcc = 0; this.spawnLast = '';
    this.clock = 0; this.timeName = phaseNameAt(0); this.lastPhaseName = this.timeName;
    this.memFired = new Set(); this.memFired.add('__init');
    this.pendingRealmBanner = null; this.deathT = 0; this.finishingT = 0; this.cards = null;
    this.camera = { x: 0, y: 0 };
    const base = { id: char.id, char, x: 0, y: 0, r: 15, facing: 1, walkPhase: 0, moveAmt: 0, mvx: 0, mvy: 0, attackT: 0, attackAngle: 0, kx: 0, ky: 0 };
    this.player = {
      ...base, hp: 100, maxHp: 100, level: 1, xp: 0, xpNext: xpForLevel(1), realmIdx: 0, pending: 0,
      spells: {}, spellOrder: [], stats: Object.fromEntries(STAT_IDS.map((id) => [id, 0])),
      invuln: 0, ultimate: false, ultTimer: 0, orbitAngle: 0, fusions: {},
      damageMul: 1, speed: 182, cdrMul: 1, dmgTakenMul: 1, regen: 0.3, pickupR: 80, xpMul: 1, critChance: 0, critMul: 1.65,
      dpsWindow: 0, dpsTime: 0, dps: 30, dead: false, healPulseT: 0, killCombo: 0, lastKillT: -99,
    };
    this.recalcStats(false);
    this.player.hp = this.player.maxHp;
    const sig = STARTER_SPELLS[char.id];
    this.player.spells[sig] = { id: sig, lv: 1, cd: 0.3 };
    this.player.spellOrder.push(sig);
    // Vài yêu thú đầu tiên để vào trận là có việc ngay.
    this.spawnEnemy('sinhsinh');
    this.spawnEnemy('phiphi');
    if (this.audio) {
      this.audio.unlock();
      this.audio.setIntensity(0);
      this.audio.setPaused(false);
      this.audio.startMusic();
    }
    this.callbacks.onAnnounce?.({
      kicker: 'KIẾP MỚI', title: REGIONS[0].name,
      subtitle: `${char.name} · ${diff.name} (${diff.tier}) · Sống sót 15 phút`,
      tone: 'region', duration: 2.8,
    });
  }

  pause(on) {
    if (this.mode !== 'run') return;
    if (on && this.runState === 'playing') {
      this.runState = 'paused';
      this.resetInput();
      if (this.audio) this.audio.setPaused(true);
    } else if (!on && this.runState === 'paused') {
      this.runState = 'playing';
      if (this.audio) this.audio.setPaused(false);
    }
  }

  frame(now) {
    const dt = this.last ? Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)) : 0.016;
    this.last = now;
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.mode === 'attract') {
      this.attractTime += dt;
      renderGame(this, ctx, dt);
      return;
    }
    if (this.runState === 'playing' || this.runState === 'finishing' || this.runState === 'dying') this.updateRun(dt);
    if (this.runState === 'paused' || this.runState === 'upgrade') this.clock += dt * 0.25;
    renderGame(this, ctx, dt);
  }

  recalcStats(healDelta = false) {
    const p = this.player, b = p.char, s = p.stats;
    const oldMax = p.maxHp;
    p.maxHp = Math.round(b.hp * (1 + 0.12 * s.thePhach));
    if (healDelta && p.maxHp > oldMax) p.hp += p.maxHp - oldMax;
    p.hp = Math.min(p.hp, p.maxHp);
    p.damageMul = b.might * (1 + 0.13 * s.linhLuc + 0.03 * s.satY);
    p.speed = b.speed * (1 + 0.07 * s.thanPhap);
    p.cdrMul = 1 / (1 + 0.09 * s.huyenCong);
    p.dmgTakenMul = 1 - Math.min(0.45, 0.06 * s.hoThe);
    p.regen = b.regen + 0.7 * s.hoiNguyen;
    p.pickupR = 80 + 18 * s.thuLinh;
    p.xpMul = 1 + 0.10 * s.thuLinh;
    p.critChance = 0.05 * s.satY;
    p.critMul = 1.65;
  }

  statText(id, n) {
    const num = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
    switch (id) {
      case 'thePhach': return `+${n * 12}% HP tối đa`;
      case 'linhLuc': return `+${n * 13}% sát thương pháp thuật`;
      case 'thanPhap': return `+${n * 7}% tốc độ di chuyển`;
      case 'huyenCong': return `+${n * 9}% tốc độ niệm chú`;
      case 'hoThe': return `-${n * 6}% sát thương nhận vào`;
      case 'hoiNguyen': return `+${num(n * 0.7)} HP hồi mỗi giây`;
      case 'thuLinh': return `+${n * 18}% tầm hút, +${n * 10}% linh khí nhận`;
      case 'satY': return `+${n * 5}% tỉ lệ bạo kích, +${n * 3}% sát thương`;
      default: return '';
    }
  }

  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  buildCards() {
    const p = this.player, char = p.char;
    const chosen = [], used = new Set();
    const sig = p.spells[char.signature];
    const sigDef = SPELLS[char.signature];
    const makeUpgrade = (sp) => {
      const S = SPELLS[sp.id], next = Math.min(S.maxLv, sp.lv + 1);
      const isUlt = next === S.maxLv && S.sig;
      return {
        type: 'upgrade', id: sp.id, key: 'up-' + sp.id, name: S.name, element: S.element, icon: S.icon,
        catLabel: isUlt ? 'Đại Chiêu · Giác Tỉnh' : 'Nâng cấp công pháp',
        tier: isUlt ? 'Cấp 5 · Giác Tỉnh Đại Chiêu' : `Cấp ${next} · ${TIER_NAMES[next - 1] || 'Tinh Tiến'}`,
        desc: S.levels[next - 1], lvAfter: next, maxLv: S.maxLv, isUlt, rarity: isUlt ? 'ult' : 'gold',
      };
    };
    const news = SPELL_IDS.filter((id) => !p.spells[id] && !SPELLS[id].sig).map((id) => {
      const S = SPELLS[id];
      return {
        type: 'new', id, key: 'new-' + id, name: S.name, element: S.element, icon: S.icon,
        catLabel: 'Công pháp mới', tier: `Cấp 1 · ${TIER_NAMES[0]}`, desc: S.levels[0], lvAfter: 1, maxLv: S.maxLv, rarity: 'jade',
      };
    });
    const ups = Object.values(p.spells).filter((sp) => sp.lv < SPELLS[sp.id].maxLv).map(makeUpgrade);
    const stats = STAT_IDS.filter((id) => p.stats[id] < STATS[id].max).map((id) => {
      const S = STATS[id], cur = p.stats[id], next = cur + 1;
      return {
        type: 'stat', id, key: 'stat-' + id, name: S.name, element: id === 'hoThe' || id === 'huyenCong' ? 'kim' : id === 'thePhach' || id === 'satY' ? 'hoa' : id === 'thanPhap' || id === 'thuLinh' ? 'thuy' : id === 'hoiNguyen' ? 'moc' : 'tho',
        icon: S.icon, catLabel: 'Tâm pháp', tier: `Cấp ${next}/${S.max} · Tâm pháp`,
        desc: `Hiện tại: ${cur > 0 ? this.statText(id, cur) : 'chưa cộng'}. Sau khi chọn: ${this.statText(id, next)}.`,
        lvAfter: next, maxLv: S.max, rarity: 'jade',
      };
    });
    let forced = null;
    if (sig && sig.lv < sigDef.maxLv) { forced = makeUpgrade(sig); chosen.push(forced); used.add(forced.key); }
    const cands = { new: news, upgrade: ups, stat: stats };
    for (const cat of this.shuffle(['new', 'upgrade', 'stat'])) {
      if (chosen.length >= 3) break;
      if (cat === 'upgrade' && forced) continue;
      const arr = cands[cat].filter((c) => !used.has(c.key));
      if (!arr.length) continue;
      const c = arr[Math.floor(Math.random() * arr.length)];
      chosen.push(c); used.add(c.key);
    }
    while (chosen.length < 3) {
      const rest = [...news, ...ups, ...stats].filter((c) => !used.has(c.key));
      if (!rest.length) break;
      const c = rest[Math.floor(Math.random() * rest.length)];
      chosen.push(c); used.add(c.key);
    }
    while (chosen.length < 3) {
      chosen.push({
        type: 'heal', id: 'heal', key: 'heal-' + chosen.length, name: 'Linh Lộc Đan', element: 'moc', icon: 'heal',
        catLabel: 'Cơ duyên', tier: 'Linh khí hồi phục', desc: 'Hồi 30% HP tối đa và nhận thêm 500 điểm.', rarity: 'jade',
      });
    }
    // Đưa thẻ Đại Chiêu lên đầu để người chơi thấy ngay.
    chosen.sort((a, b) => (b.isUlt ? 1 : 0) - (a.isUlt ? 1 : 0));
    this.cards = chosen;
    return chosen;
  }

  openUpgrade(force = false) {
    if (!force && this.runState !== 'playing') return;
    const p = this.player;
    this.runState = 'upgrade';
    this.resetInput();
    const cards = this.buildCards();
    if (this.audio) this.audio.sfx('levelup');
    this.callbacks.onUpgrade?.({
      cards, level: p.level, realm: REALMS[p.realmIdx].name, realmDesc: REALMS[p.realmIdx].desc,
      xpFrac: clamp(p.xp / p.xpNext, 0, 1), charName: p.char.name, ultReady: p.ultimate,
    });
  }

  selectUpgrade(index) {
    if (this.runState !== 'upgrade' || !this.cards) return;
    const c = this.cards[index];
    if (!c) return;
    const p = this.player;
    if (c.type === 'new') {
      p.spells[c.id] = { id: c.id, lv: 1, cd: 0.25 + Math.random() * 0.25 };
      p.spellOrder.push(c.id);
      this.audio.sfx('select');
      this.checkFusions();
      this.addText(p.x, p.y - 84, `Công pháp mới: ${c.name}`, ELEMENTS[c.element].bright, 15, 1.1);
    } else if (c.type === 'upgrade') {
      const sp = p.spells[c.id];
      if (sp && sp.lv < SPELLS[c.id].maxLv) sp.lv++;
      this.audio.sfx('select');
      if (SPELLS[c.id].sig && sp.lv >= 5 && !p.ultimate) this.unlockUltimate();
      this.addText(p.x, p.y - 84, `${SPELLS[c.id].name} · Cấp ${sp.lv}`, ELEMENTS[c.element].bright, 16, 1.05);
    } else if (c.type === 'stat') {
      p.stats[c.id] = Math.min(STATS[c.id].max, p.stats[c.id] + 1);
      this.recalcStats(true);
      if (c.id === 'thePhach') p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.12);
      this.audio.sfx('select');
      this.addText(p.x, p.y - 84, c.name, ELEMENTS[c.element].bright, 15, 1.05);
      this.burst(p.x, p.y - 34, ELEMENTS[c.element].color, 9, 110, 'mote', { life: 0.6 });
    } else if (c.type === 'heal') {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
      this.bonusScore += 500;
      this.audio.sfx('select');
      this.addText(p.x, p.y - 84, '+30% HP', '#a6ee9e', 17, 1.1);
    }
    p.pending = Math.max(0, p.pending - 1);
    if (p.pending > 0) {
      this.openUpgrade(true);
    } else {
      this.runState = 'playing';
      this.last = 0;
      this.callbacks.onUpgradeClosed?.();
      const list = this.deferred || [];
      this.deferred = [];
      for (const a of list) this.callbacks.onAnnounce?.(a);
    }
  }

  checkFusions() {
    const p = this.player;
    const owned = new Set(Object.keys(p.spells).map((id) => SPELLS[id].element));
    this.deferred = this.deferred || [];
    const added = [];
    for (const f of FUSIONS) {
      if (p.fusions[f.key]) continue;
      if (owned.has(f.a) && owned.has(f.b)) {
        p.fusions[f.key] = { timer: 1.0 };
        added.push(f);
        this.deferred.push({
          kicker: 'HỢP KÍCH TƯƠNG SINH', title: f.name, subtitle: f.desc, tone: 'fusion', duration: 3.0,
        });
      }
    }
    if (added.length) this.audio.sfx('fusion');
    return added;
  }

  unlockUltimate() {
    const p = this.player;
    if (p.ultimate) return;
    p.ultimate = true;
    p.ultTimer = 0.55;
    this.flash = Math.max(this.flash, 0.8);
    this.shake = Math.max(this.shake, 6);
    this.audio.sfx('ult');
    this.deferred = this.deferred || [];
    this.deferred.push({
      kicker: 'ĐẠI CHIÊU GIÁC TỈNH', title: p.char.ult.name,
      subtitle: `${p.char.ult.avatar} · ${p.char.ult.desc}`, tone: 'ult', duration: 3.8,
    });
    this.addEffect({ kind: 'ring', x: p.x, y: p.y - 28, r0: 12, r1: 190, life: 0.7, color: p.char.ult.color, width: 7 });
    this.addEffect({ kind: 'ring', x: p.x, y: p.y - 28, r0: 6, r1: 120, life: 0.55, color: '#fff0bd', width: 3 });
    this.burst(p.x, p.y - 44, p.char.ult.color, 22, 300, 'ember', { life: 0.9, size: 4 });
    this.pixel('nguHanhAn', p.x, p.y - 8, { scale: 1.25 });
    this.unlockMemory('m3');
  }

  gainXp(amount) {
    const p = this.player;
    if (!p) return;
    p.xp += amount;
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext;
      p.level++;
      p.xpNext = xpForLevel(p.level);
      p.pending++;
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.05);
      const ri = realmIndexForLevel(p.level);
      if (ri > p.realmIdx) { p.realmIdx = ri; this.pendingRealmBanner = REALMS[ri]; }
    }
  }

  unlockMemory(id) {
    if (!id || this.memFired.has(id)) return;
    this.memFired.add(id);
    this.callbacks.onUnlockMemory?.(id);
  }

  updateRun(dt) {
    const p = this.player;
    if (!p) return;
    this.clock += dt;
    this.flash = Math.max(0, this.flash - dt * 3.6);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.7);
    this.stormFlash = Math.max(0, this.stormFlash - dt * 2.8);
    this.shake *= Math.exp(-8 * dt); if (this.shake < 0.04) this.shake = 0;
    if (this.runState === 'finishing' || this.runState === 'dying') {
      this.finishingT -= dt;
      this.updateParticles(dt); this.updateEffects(dt); this.updateTexts(dt); this.updateCamera(dt);
      if (this.finishingT <= 0) this.finalize(this.runState === 'finishing');
      return;
    }
    if (this.runState !== 'playing') return;

    if (this.elapsed < 900) this.elapsed = Math.min(900, this.elapsed + dt);
    // Vùng đất đổi mỗi 3 phút.
    const rIdx = regionIndexAt(this.elapsed);
    if (rIdx !== this.regionIdx) {
      this.prevRegionIdx = this.regionIdx; this.regionIdx = rIdx; this.regionBlend = 0;
      const R = REGIONS[rIdx];
      this.callbacks.onAnnounce?.({ kicker: `VÙNG ĐẤT ${rIdx + 1}/5`, title: R.name, subtitle: `${R.sub} · ${R.flora}`, tone: 'region', duration: 2.7 });
      this.audio.sfx('bell', { vol: 0.6 });
    }
    this.regionBlend = Math.min(1, this.regionBlend + dt / 2.4);
    const tn = phaseNameAt(this.elapsed);
    if (tn !== this.lastPhaseName) { this.lastPhaseName = tn; this.timeName = tn; }
    if (this.elapsed >= 180) this.unlockMemory('m1');
    if (this.elapsed >= 540) this.unlockMemory('m4');
    if (this.elapsed >= 720) this.unlockMemory('m5');

    const stormTarget = this.boss && this.boss.final ? 1 : 0;
    this.finalStorm += (stormTarget - this.finalStorm) * Math.min(1, dt * 1.3);

    this.updatePlayer(dt);
    this.updateSpells(dt);
    this.updateFusions(dt);
    this.updateEnemies(dt);
    if (this.runState !== 'playing') { this.cleanup(); return; }
    this.updatePProj(dt);
    if (this.runState !== 'playing') { this.cleanup(); return; }
    this.updateEProj(dt);
    this.updateTimed(dt);
    if (this.runState !== 'playing') { this.cleanup(); return; }
    this.updateHazards(dt);
    this.updateGems(dt);
    this.updateParticles(dt); this.updateEffects(dt); this.updateTexts(dt);
    this.cleanup();
    this.updateCamera(dt);
    if (this.runState !== 'playing') return;
    this.updateDirector(dt);
    if (this.runState !== 'playing') return;
    if (this.player.pending > 0) this.openUpgrade();
  }

  updatePlayer(dt) {
    const p = this.player;
    if (!p || p.dead) return;
    let ix = 0, iy = 0;
    const k = this.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) iy -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) iy += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
    const kl = Math.hypot(ix, iy);
    if (kl > 0) { ix /= kl; iy /= kl; }
    if (this.stick.id !== null) {
      const dx = this.stick.dx, dy = this.stick.dy, sl = Math.hypot(dx, dy);
      if (sl > 5) { const st = clamp((sl - 5) / (STICK_RADIUS - 5), 0, 1); ix = dx / sl * st; iy = dy / sl * st; }
      else { ix = 0; iy = 0; }
    }
    const ease = Math.min(1, dt * 16);
    p.mvx += (ix - p.mvx) * ease; p.mvy += (iy - p.mvy) * ease;
    let mv = Math.hypot(p.mvx, p.mvy);
    if (mv > 1) { p.mvx /= mv; p.mvy /= mv; mv = 1; }
    if (mv < 0.03) { p.mvx = 0; p.mvy = 0; mv = 0; }
    p.x += p.mvx * p.speed * dt + p.kx * dt;
    p.y += p.mvy * p.speed * dt + p.ky * dt;
    p.kx *= Math.exp(-7 * dt); p.ky *= Math.exp(-7 * dt);
    if (mv > 0.08) {
      p.walkPhase += dt * (7 + p.speed * 0.03) * clamp(mv, 0.4, 1);
      p.moveAmt += (clamp(mv * 1.4, 0, 1) - p.moveAmt) * Math.min(1, dt * 12);
      if (Math.abs(p.mvx) > 0.12) p.facing = p.mvx >= 0 ? 1 : -1;
    } else {
      p.moveAmt += (0 - p.moveAmt) * Math.min(1, dt * 10);
    }
    p.attackT = Math.max(0, p.attackT - dt * 3.9);
    p.invuln = Math.max(0, p.invuln - dt);
    if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
    p.dpsTime += dt;
    if (p.dpsTime > 6) { p.dpsWindow *= 0.72; p.dpsTime *= 0.72; }
    p.dps = Math.max(12, p.dpsWindow / Math.max(1, p.dpsTime));
  }

  updateCamera(dt) {
    const p = this.player, c = this.camera;
    const k = 1 - Math.exp(-7.5 * dt);
    c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k;
  }

  pickEnemyType() {
    const pool = ENEMY_IDS.filter((id) => ENEMIES[id].minT <= this.elapsed);
    let total = 0;
    for (const id of pool) total += ENEMIES[id].weight;
    let r = Math.random() * total;
    let pick = pool[0];
    for (const id of pool) { r -= ENEMIES[id].weight; if (r <= 0) { pick = id; break; } }
    if (pick === this.spawnLast && pool.length > 1 && Math.random() < 0.6) {
      r = Math.random() * total; for (const id of pool) { r -= ENEMIES[id].weight; if (r <= 0) { pick = id; break; } }
    }
    this.spawnLast = pick;
    return pick;
  }

  spawnEnemy(forcedId = null, opts = {}) {
    if (!this.player) return null;
    const id = forcedId || this.pickEnemyType();
    const def = ENEMIES[id];
    const p = this.player;
    let x, y;
    if (opts.x != null) { x = opts.x; y = opts.y; }
    else {
      const ang = Math.random() * TAU;
      const rx = this.w * 0.52 + 55 + Math.random() * 34, ry = this.h * 0.52 + 55 + Math.random() * 34;
      x = p.x + Math.cos(ang) * rx; y = (p.y - 16) + Math.sin(ang) * ry;
    }
    const minute = this.elapsed / 60;
    const hpScale = this.diff.hpMul * (1 + 0.25 * minute + 0.0045 * minute * minute);
    const dmgScale = this.diff.dmgMul * (1 + 0.055 * minute);
    const spScale = 1 + 0.012 * minute;
    const progress = clamp(this.elapsed / 900, 0, 1);
    const elite = !opts.add && !opts.noElite && this.elapsed > 75 && Math.random() < clamp(0.025 + progress * 0.075, 0, 0.095);
    const eliteHp = elite ? 2.6 : 1;
    const hp = def.hp * hpScale * eliteHp;
    const e = {
      uid: this.uid++, id, name: def.name, element: def.element, x, y,
      r: def.r * (elite ? 1.24 : 1), hp, maxHp: hp,
      speed: def.speed * spScale * (elite ? 0.95 : 1), dmg: def.dmg * dmgScale * (elite ? 1.25 : 1),
      xp: def.xp * (elite ? 2.7 : 1) * (opts.add ? 0.7 : 1),
      elite, boss: false, spawnT: opts.add ? 0.15 : 0.5, hitFlash: 0, slowT: 0, slowMul: 1, stunT: 0, orbitCd: 0,
      kx: 0, ky: 0, phase: Math.random() * TAU, atkCd: 0.8 + Math.random() * 1.5, hitCd: 0,
      facing: x < p.x ? 1 : -1, walkPhase: Math.random() * TAU, frame: 0, animT: 0, dead: false,
      ranged: def.range || 0, preferRange: def.range || 0, chargeT: 0, chargeAng: 0,
      windup: 0, windupKind: '', jumpT: 0, jumpDur: 0, jumpSx: 0, jumpSy: 0, jumpTx: 0, jumpTy: 0,
      specialT: 0.5 + Math.random() * 1.8, strafe: Math.random() < 0.5 ? -1 : 1, burnT: 0, burnDps: 0, burnTick: 0, burnElem: null,
      add: !!opts.add,
    };
    this.enemies.push(e);
    return e;
  }

  spawnBoss(bd) {
    const p = this.player;
    const dps = clamp(p.dps || 30, 12, 900);
    const hp = Math.max(bd.minHp, dps * bd.fightSeconds) * this.diff.hpMul;
    const side = bd.final ? 0 : (Math.random() < 0.5 ? -1 : 1);
    const x = p.x + side * Math.min(this.w * 0.2, 150);
    const y = p.y - Math.min(this.h * 0.22, 180) - 24;
    const e = {
      uid: this.uid++, id: bd.id, bossId: bd.id, boss: true, name: bd.name, title: bd.title, element: bd.element,
      x, y, r: bd.r, hp, maxHp: hp, dmg: bd.dmg * this.diff.dmgMul, speed: bd.speed, xp: bd.xp,
      elite: false, spawnT: 0.75, hitFlash: 0, slowT: 0, slowMul: 1, stunT: 0, orbitCd: 0, kx: 0, ky: 0, dead: false,
      final: !!bd.final, facing: -1, atkCd: 1.4, atk2Cd: 3.0, atk3Cd: 5.2, windup: 0, diveT: 0, diveAng: 0,
      headGlow: 0, fanWind: 0, enraged: 0, adds1: false, adds2: false, moveT: Math.random() * TAU, phase: 0, walkPhase: 0, frame: 0,
      burnT: 0, burnDps: 0, burnTick: 0, burnElem: null, kx: 0, ky: 0, hpPhaseShown: 0,
    };
    this.enemies.push(e);
    this.boss = e;
    if (this.bossIdx < BOSSES.length && BOSSES[this.bossIdx].id === bd.id) this.bossIdx++;
    this.audio.sfx('boss');
    this.audio.setIntensity(bd.final ? 2 : 1);
    this.flash = Math.max(this.flash, bd.final ? 0.5 : 0.3);
    this.shake = Math.max(this.shake, bd.final ? 12 : 9);
    this.burst(x, y - 40, bd.color, 22, 220, 'mote', { life: 0.8, size: 4 });
    this.addEffect({ kind: 'ring', x, y: y - 30, r0: 20, r1: 170, life: 0.6, color: bd.color, width: 5 });
    this.callbacks.onAnnounce?.({
      kicker: bd.final ? 'KIẾP CUỐI · THIÊN KIẾP GIÁNG THẾ' : 'ĐẠI YÊU XUẤT THẾ',
      title: bd.name, subtitle: `${bd.title} · ${bd.intro}`, tone: bd.final ? 'final' : 'boss', duration: 3.3,
    });
  }

  updateDirector(dt) {
    if (!this.boss && this.bossIdx < BOSSES.length) {
      const bd = BOSSES[this.bossIdx];
      if (this.elapsed + 1e-7 >= bd.time) this.spawnBoss(bd);
    }
    const progress = clamp(this.elapsed / 900, 0, 1);
    let rate = (0.62 + progress * 2.85) * this.diff.spawnMul;
    if (this.boss) rate *= 0.42;
    if (this.elapsed >= 900) rate *= 0.3;
    this.spawnAcc += rate * dt;
    const cap = this.boss ? 96 : this.maxEnemies;
    let guard = 0;
    while (this.spawnAcc >= 1 && guard++ < 3) {
      this.spawnAcc -= 1;
      const group = Math.random() < (0.1 + progress * 0.2) ? 2 : 1;
      for (let i = 0; i < group; i++) {
        if (this.enemies.length >= cap) { this.spawnAcc = Math.min(this.spawnAcc, 0.6); break; }
        this.spawnEnemy();
      }
    }
  }

  bossDefeated(e) {
    const p = this.player;
    this.bossKills++;
    this.boss = null;
    this.eProj = [];
    this.timed = this.timed.filter((t) => t.owner === 'player');
    this.hazards = this.hazards.filter((h) => h.owner === 'player');
    this.flash = Math.max(this.flash, 0.72);
    this.shake = Math.max(this.shake, 14);
    this.audio.sfx('bossDie');
    this.audio.setIntensity(0);
    const bx = e.x, by = e.y - 70;
    this.addEffect({ kind: 'ring', x: bx, y: by, r0: 20, r1: 260, life: 0.8, color: ELEMENTS[e.element].bright, width: 8 });
    this.addEffect({ kind: 'ring', x: bx, y: by, r0: 10, r1: 170, life: 0.6, color: '#fff3cf', width: 4 });
    this.burst(bx, by, ELEMENTS[e.element].color, 30, 340, 'ember', { life: 1.1, size: 4.4 });
    this.burst(bx, by, '#d8c6a8', 22, 220, 'ash', { life: 1.0, size: 5.5 });
    if (e.final) this.pixel('thienKiepTram', e.x, e.y + 6, { scale: 1.05 });
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.15);
    if (e.final) { this.triggerVictory(); return; }
    this.unlockMemory(e.bossId === 'ungquan' ? 'm2' : e.bossId === 'tuonglieu' ? 'm6' : null);
    this.callbacks.onAnnounce?.({ kicker: 'ĐẠI YÊU BỊ DIỆT', title: e.name, subtitle: `+${e.xp} linh khí · Hồi 15% HP`, tone: 'victory', duration: 2.6 });
    this.gainXp(e.xp);
  }

  triggerVictory() {
    const p = this.player;
    this.runState = 'finishing';
    this.finishingT = 2.15;
    this.flash = 1;
    this.shake = 16;
    this.audio.setIntensity(0);
    for (const en of this.enemies) {
      if (!en.dead) {
        en.dead = true;
        if (Math.random() < 0.35 && this.particles.length < this.maxParticles - 6) this.burst(en.x, en.y, '#d8c6a8', 3, 90, 'ash', { life: 0.5, size: 4 });
        en.hideCorpse = true;
      }
    }
    this.enemies.length = 0; this.eProj = []; this.timed = []; this.hazards = []; this.pProj = [];
    p.invuln = 99;
    this.addEffect({ kind: 'ring', x: p.x, y: p.y - 24, r0: 20, r1: 320, life: 1.0, color: '#ffe8a8', width: 8 });
    this.addEffect({ kind: 'ring', x: p.x, y: p.y - 24, r0: 10, r1: 220, life: 0.8, color: '#9fe8ff', width: 5 });
    this.burst(p.x, p.y - 40, '#ffe8a8', 28, 360, 'ember', { life: 1.2, size: 4.5 });
    this.pixel('nguHanhAn', p.x, p.y - 8, { scale: 1.3, seed: 9 });
    this.pixel('thienKiepTram', p.x, p.y + 8, { scale: 1.1, seed: 17 });
    this.callbacks.onAnnounce?.({ kicker: 'THIÊN KIẾP ĐÃ TAN', title: 'Kiếp trọn vẹn', subtitle: 'Một kiếp khép lại, đạo tâm vẹn tròn.', tone: 'victory', duration: 3.0 });
  }

  hurtPlayer(amount) {
    const p = this.player;
    if (!p || p.dead || this.runState !== 'playing' || p.invuln > 0) return;
    const dmg = Math.max(1, amount * p.dmgTakenMul);
    p.hp -= dmg; p.invuln = 0.68; this.hurtFlash = 1; this.shake = Math.max(this.shake, 7);
    this.audio.sfx('hurt', { vol: 0.8 });
    this.addText(p.x, p.y - 74, `-${Math.round(dmg)}`, '#ff9a8a', 16, 0.8);
    this.burst(p.x, p.y - 32, '#ff7b6a', 5, 120, 'spark', { life: 0.35, size: 3 });
    if (p.hp <= 0) { p.hp = 0; this.playerDied(); }
  }

  playerDied() {
    const p = this.player;
    p.dead = true;
    this.runState = 'dying';
    this.finishingT = 1.25;
    this.deathT = 0;
    this.shake = 15; this.flash = Math.max(this.flash, 0.25);
    this.audio.setIntensity(0);
    this.audio.sfx('lose');
    this.audio.stopMusic();
    this.resetInput();
    this.burst(p.x, p.y - 30, '#ffe0b8', 30, 260, 'ash', { life: 1.0, size: 5 });
    this.addEffect({ kind: 'ring', x: p.x, y: p.y - 24, r0: 10, r1: 150, life: 0.75, color: '#ffb38f', width: 5 });
    this.addEffect({ kind: 'corpse', charId: p.charId, x: p.x, y: p.y, gy: p.y, vx: 0, vy: 0, rot: p.facing * 0.2, vr: 0, life: 3, maxLife: 3, alpha: 1 });
  }

  currentBaseScore(victoryBonus = false) {
    const p = this.player;
    if (!p) return 0;
    return Math.floor(Math.min(900, this.elapsed) * 3 + this.kills * 10 + (p.level - 1) * 120 + this.bossKills * 6000 + Math.floor(this.totalDamage * 0.04) + this.bonusScore + (victoryBonus ? 30000 : 0));
  }

  finalize(victory) {
    if (this.runState === 'over') return;
    const p = this.player;
    this.runState = 'over';
    this.resetInput();
    this.audio.setIntensity(0);
    if (victory) this.audio.sfx('win');
    const upgrades = Object.values(p.spells).reduce((n, sp) => n + sp.lv - 1, 0) + (p.spellOrder.length - 1) + STAT_IDS.reduce((n, id) => n + p.stats[id], 0);
    const result = {
      victory, time: this.elapsed, kills: this.kills, level: p.level, realm: REALMS[p.realmIdx].name, realmIdx: p.realmIdx,
      charId: this.char.id, charName: this.char.name, charEpithet: this.char.epithet, element: this.char.element,
      diffId: this.diff.id, diffName: this.diff.name, diffTier: this.diff.tier, scoreMul: this.diff.scoreMul,
      baseScore: this.currentBaseScore(victory), bossKills: this.bossKills, damage: Math.floor(this.totalDamage),
      upgrades, timeName: phaseNameAt(this.elapsed), regionName: REGIONS[this.regionIdx].name, spawnedBosses: this.bossIdx,
    };
    this.result = result;
    this.callbacks.onFinish?.(result);
  }

  getTargets(n = 1, x = this.player.x, y = this.player.y - 28) {
    const arr = [];
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - x, dy = this.hitY(e) - y;
      arr.push({ e, d2: dx * dx + dy * dy });
    }
    arr.sort((a, b) => a.d2 - b.d2);
    return arr.slice(0, n).map((o) => o.e);
  }

  hitY(e) { return e.boss ? e.y - 62 : e.y; }
  hitR(e) { return e.boss ? e.r * 1.12 : e.r; }

  setAttack(ang) {
    const p = this.player;
    p.attackT = 1; p.attackAngle = ang;
    if (Math.abs(Math.cos(ang)) > 0.15) p.facing = Math.cos(ang) >= 0 ? 1 : -1;
  }

  spawnProj(o) {
    const pr = {
      uid: this.uid++, kind: 'wave', x: 0, y: 0, vx: 0, vy: 0, r: 8, life: 1.2, dmg: 10, element: 'kim', pierce: 1,
      rot: 0, homing: 0, target: null, aoe: 0, knock: 0, slowT: 0, slowMul: 0.65, leaveBurn: false, burnTime: 0, burnDps: 0,
      shatter: false, hits: new Set(), dead: false, life0: 1.2, seed: Math.random() * 100, trailT: 0,
      ...o,
    };
    pr.life0 = pr.life;
    if (!pr.rot && (pr.vx || pr.vy)) pr.rot = Math.atan2(pr.vy, pr.vx);
    this.pProj.push(pr);
    return pr;
  }

  updateSpells(dt) {
    const p = this.player;
    for (const id of p.spellOrder) {
      const sp = p.spells[id];
      if (!sp) continue;
      if (id === 'kimLuan') { this.updateOrbit(sp, dt); continue; }
      sp.cd -= dt;
      if (sp.cd <= 0) {
        const ok = this.castSpell(sp);
        const S = SPELLS[id];
        sp.cd = ok ? S.cd[sp.lv] * p.cdrMul : 0.12;
      }
    }
    if (p.ultimate) {
      p.ultTimer -= dt;
      if (p.ultTimer <= 0) {
        if (this.castUltimate()) p.ultTimer = p.char.ult.cooldown;
        else p.ultTimer = 0.18;
      }
    }
  }

  castSpell(sp) {
    const p = this.player, id = sp.id, S = SPELLS[id], lv = sp.lv;
    const px = p.x, py = p.y - 30;
    const ts = this.getTargets(8, px, py);
    if (!ts.length) return false;
    const t0 = ts[0];
    const aim = Math.atan2(this.hitY(t0) - py, t0.x - px);
    switch (id) {
      case 'luuThuy': {
        this.setAttack(aim);
        const n = S.count[lv], r = [0, 15, 17, 22, 24, 27][lv], pierce = [0, 1, 2, 3, 4, 99][lv];
        for (let i = 0; i < n; i++) {
          const t = ts[i % ts.length];
          let a = i === 0 ? aim : Math.atan2(this.hitY(t) - py, t.x - px);
          if (i >= ts.length) a += (i % 2 ? 1 : -1) * 0.14;
          const s = 560;
          this.spawnProj({ kind: 'wave', x: px + Math.cos(a) * 22, y: py + Math.sin(a) * 22, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r, life: 1.05, dmg: S.dmg[lv], element: 'thuy', pierce, knock: 80, rot: a });
          this.burst(px + Math.cos(a) * 24, py + Math.sin(a) * 24, '#a8ecff', 2, 70, 'ice', { life: 0.3, size: 2.2 });
        }
        this.audio.sfx('wave', { vol: 0.8 });
        break;
      }
      case 'xichViem': {
        this.setAttack(aim);
        const n = S.count[lv], aoe = [0, 48, 56, 62, 70, 78][lv];
        for (let i = 0; i < n; i++) {
          const t = ts[i % ts.length];
          let a = Math.atan2(this.hitY(t) - py, t.x - px);
          if (i > 0 && ts.length === 1) a += (i % 2 ? 1 : -1) * 0.14 * Math.ceil(i / 2);
          const s = 400;
          this.spawnProj({ kind: 'fireball', x: px + Math.cos(a) * 20, y: py + Math.sin(a) * 20, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 9, life: 2.0, dmg: S.dmg[lv], element: 'hoa', target: t, homing: 5.2, aoe, leaveBurn: lv >= 3, burnTime: lv >= 5 ? 3.0 : 2.0, burnDps: 11 + lv * 3, knock: 90, rot: a });
        }
        this.burst(px + Math.cos(aim) * 22, py + Math.sin(aim) * 22, '#ffb35c', 4, 90, 'ember', { life: 0.35, size: 2.6 });
        this.audio.sfx('fire', { vol: 0.8 });
        break;
      }
      case 'thanhDang': {
        this.setAttack(aim);
        const n = S.count[lv], range = [0, 94, 102, 110, 118, 124][lv], arc = [0, 1.95, 2.2, 2.35, 2.5, 2.65][lv];
        for (let i = 0; i < n; i++) {
          this.timed.push({ kind: 'lash', owner: 'player', x: px, y: p.y - 24, angle: aim + (i - (n - 1) / 2) * 1.15, range, arc, dmg: S.dmg[lv], element: 'moc', lv, delay: 0.05 + i * 0.13, maxDelay: 0.05 + i * 0.13, r: range, quiet: true, dead: false });
        }
        this.burst(px + Math.cos(aim) * 20, py + Math.sin(aim) * 20, '#9ce38f', 3, 80, 'leaf', { life: 0.45, size: 3 });
        this.audio.sfx('wood', { vol: 0.7 });
        break;
      }
      case 'phiKiem': {
        this.setAttack(aim);
        const n = S.count[lv], pierce = [0, 2, 2, 3, 4][lv];
        for (let i = 0; i < n; i++) {
          const t = ts[i % ts.length];
          let a = Math.atan2(this.hitY(t) - py, t.x - px);
          if (i >= ts.length) a += (i % 2 ? 1 : -1) * 0.16;
          const s = 760;
          this.spawnProj({ kind: 'sword', x: px + Math.cos(a) * 20, y: py + Math.sin(a) * 20, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 10, life: 1.1, dmg: S.dmg[lv], element: 'kim', pierce, knock: 55, rot: a });
        }
        this.audio.sfx('sword', { vol: 0.85, pitch: 1.08 });
        break;
      }
      case 'phiepDiep': {
        this.setAttack(aim);
        const n = S.count[lv], pierce = lv >= 3 ? 2 : 1, spread = 0.95;
        for (let i = 0; i < n; i++) {
          const a = aim + (i - (n - 1) / 2) * (spread / Math.max(1, n - 1)) + (Math.random() - 0.5) * 0.05;
          const s = 600 + (i % 2) * 35;
          this.spawnProj({ kind: 'leaf', x: px + Math.cos(a) * 18, y: py + Math.sin(a) * 18, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 8, life: 0.95, dmg: S.dmg[lv], element: 'moc', pierce, knock: 35, rot: a, spin: (i % 2 ? 1 : -1) * 8 });
        }
        this.audio.sfx('wood', { vol: 0.55, pitch: 1.2 });
        break;
      }
      case 'hanBang': {
        this.setAttack(aim);
        const n = S.count[lv], slowT = [0, 1.6, 1.8, 2.0, 2.3][lv], slowMul = [0, 0.65, 0.65, 0.6, 0.55][lv];
        for (let i = 0; i < n; i++) {
          const t = ts[i % ts.length];
          let a = Math.atan2(this.hitY(t) - py, t.x - px);
          if (i >= ts.length) a += (i % 2 ? 1 : -1) * 0.15;
          const s = 640;
          this.spawnProj({ kind: 'ice', x: px + Math.cos(a) * 18, y: py + Math.sin(a) * 18, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 8, life: 1.15, dmg: S.dmg[lv], element: 'thuy', pierce: 1, slowT, slowMul, shatter: lv >= 3, knock: 35, rot: a });
        }
        this.audio.sfx('ice', { vol: 0.8 });
        break;
      }
      case 'lietHoaPhu': {
        this.setAttack(aim);
        const n = S.count[lv];
        for (let i = 0; i < n; i++) {
          const t = ts[i % ts.length];
          const ox = i >= ts.length ? (Math.random() - 0.5) * 70 : 0, oy = i >= ts.length ? (Math.random() - 0.5) * 70 : 0;
          this.timed.push({ kind: 'talisman', owner: 'player', x: t.x + ox, y: this.hitY(t) + oy, r: 52, dmg: S.dmg[lv], element: 'hoa', lv, delay: 0.46 + i * 0.035, maxDelay: 0.46 + i * 0.035, burn: lv >= 3, burnDps: 10 + lv * 2.5, burnTime: lv >= 4 ? 2.6 : 1.8, dead: false });
        }
        this.audio.sfx('fire', { vol: 0.55, pitch: 1.2 });
        break;
      }
      case 'diaThu': {
        this.setAttack(aim);
        const n = S.count[lv], r = [0, 46, 50, 56, 62][lv];
        for (let i = 0; i < n; i++) {
          const t = ts[i % ts.length];
          this.timed.push({ kind: 'spike', owner: 'player', x: t.x, y: this.hitY(t), r, dmg: S.dmg[lv], element: 'tho', lv, delay: 0.28 + i * 0.045, maxDelay: 0.28 + i * 0.045, dead: false });
        }
        this.audio.sfx('earth', { vol: 0.6 });
        break;
      }
      case 'huyenThach': {
        this.setAttack(aim);
        const n = S.count[lv], r = [0, 62, 66, 72, 78][lv];
        for (let i = 0; i < n; i++) {
          const t = ts[i % ts.length];
          this.timed.push({ kind: 'boulder', owner: 'player', x: t.x, y: this.hitY(t), r, dmg: S.dmg[lv], element: 'tho', lv, stun: 0.4 + lv * 0.08, delay: 0.58 + i * 0.06 - (lv >= 4 ? 0.1 : 0), maxDelay: 0.58 + i * 0.06, dead: false });
        }
        this.audio.sfx('metal', { vol: 0.4, pitch: 0.6 });
        break;
      }
      default: return false;
    }
    return true;
  }

  updateOrbit(sp, dt) {
    const p = this.player, S = SPELLS.kimLuan, lv = sp.lv;
    const n = S.count[lv], R = 72 + lv * 4, bladeR = 9 + lv * 1.4;
    p.orbitAngle += dt * (2.15 + lv * 0.32);
    for (let i = 0; i < n; i++) {
      const a = p.orbitAngle + (i / n) * TAU;
      const bx = p.x + Math.cos(a) * R, by = p.y - 22 + Math.sin(a) * R;
      for (const e of this.enemies) {
        if (e.dead || e.orbitCd > 0) continue;
        const dx = e.x - bx, dy = this.hitY(e) - by, rr = bladeR + this.hitR(e);
        if (dx * dx + dy * dy < rr * rr) {
          e.orbitCd = 0.48;
          this.applyDamage(e, S.dmg[lv], 'kim', { knock: 60, kdx: Math.cos(a + 0.9), kdy: Math.sin(a + 0.9) });
          this.burst(bx, by, '#ffe7a0', 2, 100, 'spark', { life: 0.25, size: 2.2 });
          this.audio.sfx('metal', { vol: 0.35 });
        }
      }
    }
  }

  addHazard(kind, x, y, r, life, dpsRaw, element, owner = 'player') {
    if (this.hazards.length > 28) this.hazards.shift();
    this.hazards.push({ kind, owner, x, y, r, life, maxLife: life, dpsRaw, element, tick: 0.12, tickRate: 0.4, seed: Math.random() * 10, dead: false });
  }

  castUltimate() {
    const p = this.player, ts = this.getTargets(6, p.x, p.y - 28);
    if (!ts.length) return false;
    const px = p.x, py = p.y - 30;
    const t0 = ts[0];
    const aim = Math.atan2(this.hitY(t0) - py, t0.x - px);
    this.setAttack(aim);
    if (p.charId === 'linhNguyet') {
      const perp = aim + Math.PI / 2, dmg = 36 + p.level * 1.7, s = 465;
      for (let i = -1; i <= 1; i++) {
        const off = i * 52, a = aim + i * 0.07;
        this.spawnProj({
          kind: 'tidal', x: px + Math.cos(a) * 26 + Math.cos(perp) * off, y: py + Math.sin(a) * 26 + Math.sin(perp) * off,
          vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 34, life: 1.5, dmg, element: 'thuy', pierce: 9999, knock: 190, rot: a, tidal: true,
        });
      }
      this.addEffect({ kind: 'ring', x: px + Math.cos(aim) * 30, y: py + Math.sin(aim) * 30, r0: 16, r1: 130, life: 0.5, color: '#9fe8ff', width: 5 });
      this.burst(px + Math.cos(aim) * 34, py + Math.sin(aim) * 34, '#bff3ff', 14, 230, 'ice', { life: 0.6, size: 3.6 });
      this.burst(px + Math.cos(aim) * 34, py + Math.sin(aim) * 34, '#e6fbff', 8, 150, 'smoke', { life: 0.7, size: 10, color: '#5c9ab5' });
      this.pixel('huyenVuHaiTrieu', p.x + Math.cos(aim) * 44, p.y + 10, { flip: Math.cos(aim) < 0, scale: 1.15 });
      this.pixel('nguHanhAn', p.x, p.y - 6, { scale: 0.9, seed: Math.floor(this.clock * 10) + 3 });
      this.shake = Math.max(this.shake, 5);
      this.audio.sfx('wave', { vol: 0.95, pitch: 0.72 });
      this.audio.sfx('ice', { vol: 0.5 });
    } else if (p.charId === 'xichVu') {
      const n = 4, dmg = 42 + p.level * 2.0;
      for (let i = 0; i < n; i++) {
        const t = ts[i % ts.length];
        const ox = i >= ts.length ? (Math.random() - 0.5) * 90 : 0, oy = i >= ts.length ? (Math.random() - 0.5) * 70 : 0;
        this.timed.push({
          kind: 'meteor', owner: 'player', x: t.x + ox, y: this.hitY(t) + oy, r: 86, dmg, element: 'hoa', lv: 5, delay: 0.55 + i * 0.08, maxDelay: 0.55 + i * 0.08,
          burn: true, burnDps: 16 + p.level * 0.6, burnTime: 3.0, dead: false,
        });
      }
      this.burst(px, py - 20, '#ffb347', 12, 170, 'ember', { life: 0.7, size: 3.8 });
      this.pixel('hoaVanPhung', p.x, p.y - 6, { scale: 1.2 });
      this.pixel('fireRing', p.x, p.y + 6, { scale: 1.05 });
      this.audio.sfx('fire', { vol: 0.95, pitch: 0.7 });
    } else {
      const n = Math.min(ts.length, p.level >= 20 ? 6 : 5), dmg = 30 + p.level * 1.6;
      for (let i = 0; i < n; i++) {
        const t = ts[i % ts.length];
        this.timed.push({
          kind: 'root', owner: 'player', x: t.x, y: this.hitY(t), r: 78, dmg, element: 'moc', delay: 0.3 + i * 0.045, maxDelay: 0.3 + i * 0.045,
          slowT: 1.2, slowMul: 0.5, dead: false,
        });
      }
      const heal = Math.min(p.maxHp - p.hp, p.maxHp * 0.025);
      if (heal > 0.5) { p.hp += heal; this.addText(p.x, p.y - 80, `+${Math.round(heal)}`, '#a6ee9e', 14, 0.85); }
                this.addEffect({ kind: 'ring', x: px, y: p.y - 24, r0: 14, r1: 150, life: 0.55, color: '#9ce38f', width: 5 });
      this.burst(px, py, '#a8e59f', 12, 190, 'leaf', { life: 0.8, size: 3.6 });
      this.pixel('nguHanhAn', p.x, p.y - 10, { scale: 1.05 });
      this.audio.sfx('wood', { vol: 0.95, pitch: 0.72 });
    }
    return true;
  }

  updateFusions(dt) {
    const p = this.player;
    for (const f of FUSIONS) {
      const st = p.fusions[f.key];
      if (!st) continue;
      st.timer -= dt;
      if (st.timer > 0) continue;
      const ts = this.getTargets(4, p.x, p.y - 28);
      switch (f.key) {
        case 'kim-thuy': {
          const R = 146; let hitAny = false;
          for (const e of this.enemies) {
            if (e.dead) continue;
            const dx = e.x - p.x, dy = this.hitY(e) - (p.y - 26), rr = R + this.hitR(e) * 0.5;
            if (dx * dx + dy * dy < rr * rr) {
              const d = Math.hypot(dx, dy) || 1;
              this.applyDamage(e, 16 + p.level * 1.6, 'thuy', { slowT: 1.8, slowMul: 0.55, knock: 70, kdx: dx / d, kdy: dy / d });
              hitAny = true;
            }
          }
          if (!hitAny) { st.timer = 0.35; break; }
          this.addEffect({ kind: 'ring', x: p.x, y: p.y - 24, r0: 16, r1: R, life: 0.45, color: '#a8e9ff', width: 5 });
          this.burst(p.x, p.y - 26, '#bff2ff', 10, 240, 'ice', { life: 0.55, size: 3.2 });
          this.pixel('frostNova', p.x, p.y + 4, { scale: 0.8 });
          this.audio.sfx('ice', { vol: 0.7 });
          st.timer = f.interval; break;
        }
        case 'thuy-moc': {
          const heal = Math.min(p.maxHp - p.hp, p.maxHp * 0.018);
          if (heal > 0.5) {
            p.hp += heal;
            this.addText(p.x, p.y - 80, `+${Math.round(heal)}`, '#a6ee9e', 14, 0.85);
            this.addEffect({ kind: 'ring', x: p.x, y: p.y - 24, r0: 14, r1: 96, life: 0.55, color: '#9ce8c4', width: 3.5 });
            this.burst(p.x, p.y - 36, '#b9f3d2', 8, 110, 'leaf', { life: 0.8, size: 3.2 });
            this.pixel('healingBloom', p.x, p.y + 4, { scale: 1.25 });
          }
          st.timer = f.interval; break;
        }
        case 'moc-hoa': {
          if (!ts.length) { st.timer = 0.3; break; }
          const t = ts[0];
          this.timed.push({ kind: 'vineBurst', owner: 'player', x: t.x, y: this.hitY(t), r: 80, dmg: 22 + p.level * 1.8, element: 'hoa', delay: 0.24, maxDelay: 0.24, burn: true, burnDps: 10 + p.level * 0.8, burnTime: 2.2, dead: false });
          st.timer = f.interval; break;
        }
        case 'hoa-tho': {
          if (!ts.length) { st.timer = 0.3; break; }
          const t = ts[0];
          const x1 = t.x, y1 = this.hitY(t);
          let x2, y2;
          if (ts[1]) { x2 = ts[1].x; y2 = this.hitY(ts[1]); }
          else { const a = Math.random() * TAU; x2 = x1 + Math.cos(a) * 78; y2 = y1 + Math.sin(a) * 78; }
          const dmg = 20 + p.level * 1.5, dps = 14 + p.level * 0.7;
          this.timed.push({ kind: 'lavaBurst', owner: 'player', x: x1, y: y1, r: 66, dmg, element: 'hoa', delay: 0.32, maxDelay: 0.32, burn: true, burnDps: dps, burnTime: 3.0, dead: false });
          this.timed.push({ kind: 'lavaBurst', owner: 'player', x: x2, y: y2, r: 66, dmg, element: 'hoa', delay: 0.42, maxDelay: 0.42, burn: true, burnDps: dps, burnTime: 3.0, dead: false });
          st.timer = f.interval; break;
        }
        case 'tho-kim': {
          if (!ts.length) { st.timer = 0.35; break; }
          const n = 10, dmg = 13 + p.level * 1.1;
          for (let i = 0; i < n; i++) {
            const a = this.clock * 0.7 + (i / n) * TAU, s = 520;
            this.spawnProj({ kind: 'shard', x: p.x + Math.cos(a) * 22, y: p.y - 24 + Math.sin(a) * 22, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 9, life: 0.95, dmg, element: 'kim', pierce: 2, knock: 55, rot: a, spin: 9 });
          }
          this.addEffect({ kind: 'ring', x: p.x, y: p.y - 24, r0: 10, r1: 64, life: 0.32, color: '#f6dd98', width: 3.5 });
          this.audio.sfx('metal', { vol: 0.6 });
          st.timer = f.interval; break;
        }
        default: st.timer = f.interval; break;
      }
    }
  }

  updatePProj(dt) {
    const arr = this.pProj;
    for (let i = 0; i < arr.length; i++) {
      const pr = arr[i];
      if (pr.dead) continue;
      if (pr.kind === 'fireball') {
        const spd = Math.hypot(pr.vx, pr.vy) || 1;
        if (pr.target && !pr.target.dead) {
          const desired = Math.atan2(this.hitY(pr.target) - pr.y, pr.target.x - pr.x);
          const cur = Math.atan2(pr.vy, pr.vx);
          const diff = ((desired - cur + Math.PI) % TAU + TAU) % TAU - Math.PI;
          const na = cur + clamp(diff, -pr.homing * dt, pr.homing * dt);
          pr.vx = Math.cos(na) * spd; pr.vy = Math.sin(na) * spd; pr.rot = na;
        }
        pr.trailT -= dt;
        if (pr.trailT <= 0) {
          pr.trailT = 0.03;
          this.addParticle({ type: 'ember', x: pr.x + (Math.random() - 0.5) * 5, y: pr.y + (Math.random() - 0.5) * 5, vx: -pr.vx * 0.12 + (Math.random() - 0.5) * 28, vy: -pr.vy * 0.12 - 18 + (Math.random() - 0.5) * 28, life: 0.32 + Math.random() * 0.18, size: 3 + Math.random() * 2.2, color: Math.random() < 0.5 ? '#ffb347' : '#ff7a3d', add: true, drag: 2.2 });
          if (Math.random() < 0.22) this.addParticle({ type: 'smoke', x: pr.x, y: pr.y, vx: -pr.vx * 0.05, vy: -12 + Math.random() * 8, life: 0.5, size: 7 + Math.random() * 4, color: '#4a3830', drag: 1.2, alpha: 0.4 });
        }
      }
      if (pr.kind === 'leaf' || pr.kind === 'shard') pr.rot += (pr.spin || 0) * dt;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      if (pr.kind === 'fireball') {
        let hit = null;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = e.x - pr.x, dy = this.hitY(e) - pr.y, rr = pr.r + 5 + this.hitR(e);
          if (dx * dx + dy * dy < rr * rr) { hit = e; break; }
        }
        if (hit) { this.explodeFireball(pr, hit); continue; }
      } else {
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = e.x - pr.x, dy = this.hitY(e) - pr.y, rr = pr.r + this.hitR(e);
          if (dx * dx + dy * dy < rr * rr && !pr.hits.has(e.uid)) {
            pr.hits.add(e.uid);
            this.hitProjectile(pr, e);
            if (pr.dead) break;
          }
        }
      }
      if (!pr.dead && pr.life <= 0) {
        if (pr.kind === 'fireball') this.explodeFireball(pr, null);
        else pr.dead = true;
      }
    }
  }

  hitProjectile(pr, e) {
    const spd = Math.hypot(pr.vx, pr.vy) || 1;
    const kdx = pr.vx / spd, kdy = pr.vy / spd;
    switch (pr.kind) {
      case 'wave':
      case 'tidal': {
        const big = pr.kind === 'tidal';
        this.applyDamage(e, pr.dmg, 'thuy', { knock: pr.knock || 80, kdx, kdy });
        this.burst(pr.x, pr.y, '#a8ecff', big ? 5 : 3, 150, 'ice', { life: 0.42, size: big ? 3.6 : 2.6 });
        if (big) {
          this.addEffect({ kind: 'ring', x: pr.x, y: pr.y, r0: 8, r1: 62, life: 0.3, color: '#bff2ff', width: 3.5 });
          this.burst(pr.x, pr.y, '#5f9cb5', 2, 55, 'smoke', { life: 0.55, size: 8, color: '#5c9ab5', alpha: 0.45 });
        }
        this.audio.sfx('wave', { vol: big ? 0.55 : 0.4, pitch: big ? 0.8 : 1.05 });
        break;
      }
      case 'sword': {
        this.applyDamage(e, pr.dmg, 'kim', { knock: pr.knock || 55, kdx, kdy });
        this.burst(pr.x, pr.y, '#ffe9a8', 3, 140, 'spark', { life: 0.3, size: 2.6 });
        this.audio.sfx('metal', { vol: 0.42 });
        break;
      }
      case 'shard': {
        this.applyDamage(e, pr.dmg, 'kim', { knock: pr.knock || 50, kdx, kdy });
        this.burst(pr.x, pr.y, '#f6dd98', 2, 120, 'rock', { life: 0.3, size: 2.2 });
        this.audio.sfx('metal', { vol: 0.35 });
        break;
      }
      case 'leaf': {
        this.applyDamage(e, pr.dmg, 'moc', { knock: pr.knock || 35, kdx, kdy });
        this.burst(pr.x, pr.y, '#a6e598', 2, 100, 'leaf', { life: 0.45, size: 3 });
        this.audio.sfx('wood', { vol: 0.3, pitch: 1.25 });
        break;
      }
      case 'ice': {
        this.applyDamage(e, pr.dmg, 'thuy', { knock: pr.knock || 35, kdx, kdy, slowT: pr.slowT, slowMul: pr.slowMul });
        this.burst(pr.x, pr.y, '#c9f5ff', 4, 140, 'ice', { life: 0.42, size: 2.8 });
        if (pr.shatter) {
          for (const o of this.enemies) {
            if (o === e || o.dead) continue;
            const dx = o.x - e.x, dy = this.hitY(o) - this.hitY(e), rr = 46 + this.hitR(o);
            if (dx * dx + dy * dy < rr * rr) {
              const d = Math.hypot(dx, dy) || 1;
              this.applyDamage(o, pr.dmg * 0.4, 'thuy', { knock: 25, kdx: dx / d, kdy: dy / d, noCrit: true });
            }
          }
          this.addEffect({ kind: 'ring', x: e.x, y: this.hitY(e), r0: 8, r1: 46, life: 0.25, color: '#bff2ff', width: 3 });
        }
        this.audio.sfx('ice', { vol: 0.5 });
        break;
      }
      default: break;
    }
    pr.pierce = (pr.pierce || 1) - 1;
    if (pr.pierce <= 0) pr.dead = true;
  }

  explodeFireball(pr, primary) {
    if (pr.dead) return;
    pr.dead = true;
    const x = pr.x, y = pr.y, r = pr.aoe || 52;
    const hitOne = (e) => {
      const dx = e.x - x, dy = this.hitY(e) - y, d = Math.hypot(dx, dy) || 1;
      this.applyDamage(e, pr.dmg, 'hoa', { knock: pr.knock || 85, kdx: dx / d, kdy: dy / d });
    };
    for (const e of this.enemies) {
      if (e.dead || e === primary) continue;
      const dx = e.x - x, dy = this.hitY(e) - y, rr = r + this.hitR(e) * 0.55;
      if (dx * dx + dy * dy < rr * rr) hitOne(e);
    }
    if (primary && !primary.dead) hitOne(primary);
    this.addEffect({ kind: 'ring', x, y, r0: 10, r1: r * 1.15, life: 0.32, color: '#ffb05c', width: 4.5 });
    this.addEffect({ kind: 'ring', x, y, r0: 4, r1: r * 0.7, life: 0.24, color: '#fff0c2', width: 2.6 });
    this.burst(x, y, '#ffb347', 6, 180, 'ember', { life: 0.45, size: 3.2 });
    this.burst(x, y, '#4a3830', 3, 55, 'smoke', { life: 0.65, size: 9, alpha: 0.42 });
    this.audio.sfx('explode', { vol: 0.5 });
    this.shake = Math.max(this.shake, 2.4);
    if (pr.leaveBurn) this.addHazard('burn', x, y, Math.max(28, r * 0.66), pr.burnTime || 2, pr.burnDps || 14, 'hoa', 'player');
  }

  updateEnemies(dt) {
    const arr = this.enemies;
    for (let i = 0; i < arr.length; i++) {
      const e = arr[i];
      if (e.dead) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6.5);
      if (e.orbitCd > 0) e.orbitCd -= dt;
      if (e.spawnT > 0) e.spawnT = Math.max(0, e.spawnT - dt);
      if (e.burnT > 0) {
        e.burnT -= dt; e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.5;
          this.applyDamage(e, e.burnDps * 0.5, e.burnElem || 'hoa', { isDot: true, noText: true, noCrit: true });
          if (e.dead) continue;
        }
      }
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowMul = 1; }
      if (e.stunT > 0) {
        e.stunT -= dt; e.kx *= Math.exp(-8 * dt); e.ky *= Math.exp(-8 * dt);
        e.x += e.kx * dt; e.y += e.ky * dt; e.frame = 0; continue;
      }
      if (e.boss) this.updateBoss(e, dt); else this.updateEnemy(e, dt);
    }
  }

  updateEnemy(e, dt) {
    const p = this.player;
    const dx = p.x - e.x, dy = (p.y - 18) - e.y, dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist, ny = dy / dist;
    if (e.hitCd > 0) e.hitCd -= dt;
    if (Math.abs(e.kx) + Math.abs(e.ky) > 2) {
      e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.exp(-7 * dt); e.ky *= Math.exp(-7 * dt);
    } else { e.kx = 0; e.ky = 0; }
    const slow = e.slowT > 0 ? e.slowMul : 1;
    const sp = e.speed * slow;
    let mx = 0, my = 0;
    if (e.jumpT > 0) {
      e.jumpT -= dt;
      const k = clamp(1 - e.jumpT / Math.max(0.01, e.jumpDur), 0, 1);
      e.x = lerp(e.jumpSx, e.jumpTx, k); e.y = lerp(e.jumpSy, e.jumpTy, k);
      e.frame = Math.floor(k * 4) % 4; e.animT = k * Math.PI;
      if (e.jumpT <= 0) this.burst(e.x, e.y + 16, '#cdbfa8', 4, 70, 'smoke', { life: 0.35, size: 7, alpha: 0.3 });
    } else if (e.chargeT > 0) {
      e.chargeT -= dt;
      mx = Math.cos(e.chargeAng) * sp * 2.7; my = Math.sin(e.chargeAng) * sp * 2.7;
      e.animT += dt;
      if (Math.random() < dt * 14) this.addParticle({ type: 'smoke', x: e.x, y: e.y + 18, vx: (Math.random() - 0.5) * 20, vy: -8, life: 0.4, size: 8, color: '#b9a78c', alpha: 0.32 });
    } else if (e.windup > 0) {
      e.windup -= dt; mx = -nx * sp * 0.25; my = -ny * sp * 0.25;
      if (e.windup <= 0) this.enemyRelease(e);
    } else {
      if (e.ranged > 0) {
        const pref = e.preferRange, tx = -ny * e.strafe, ty = nx * e.strafe;
        if (dist > pref + 36) { mx = nx * sp; my = ny * sp; }
        else if (dist < pref - 44) { mx = -nx * sp * 0.9; my = -ny * sp * 0.9; }
        else { mx = tx * sp * 0.55 - nx * sp * 0.1; my = ty * sp * 0.55 - ny * sp * 0.1; }
        if (Math.random() < dt * 0.5) e.strafe *= -1;
      } else {
        mx = nx * sp; my = ny * sp;
        if (e.id === 'luc') { const s = Math.sin(e.walkPhase * 0.6 + e.phase) * 0.75; mx += -ny * s * sp; my += nx * s * sp; }
      }
      e.specialT -= dt;
      if (e.specialT <= 0) this.enemyStartSpecial(e, dist);
    }
    e.x += mx * dt; e.y += my * dt;
    if (mx > 15) e.facing = 1; else if (mx < -15) e.facing = -1;
    const spNow = Math.hypot(mx, my);
    e.walkPhase += dt * (3 + Math.min(160, spNow) * 0.08);
    e.frame = Math.floor(e.walkPhase * 1.4) % 4;
    if (e.windup > 0 && e.windupKind === 'quake' && e.spawnT <= 0) e.facing = nx >= 0 ? 1 : -1;
    // Va chạm với người chơi.
    if (e.hitCd <= 0 && p.invuln <= 0 && !p.dead) {
      const cdx = p.x - e.x, cdy = (p.y - 16) - e.y, cd = Math.hypot(cdx, cdy);
      if (cd < e.r + p.r - 2) {
        e.hitCd = 0.85;
        this.hurtPlayer(e.dmg);
        p.kx += cdx / (cd || 1) * 95; p.ky += cdy / (cd || 1) * 95;
      }
    }
  }

  enemyStartSpecial(e, dist) {
    const p = this.player;
    switch (e.id) {
      case 'sinhsinh':
        if (dist < 310) { e.windup = 0.4; e.windupKind = 'charge'; e.specialT = 2.4 + Math.random() * 1.5; } else e.specialT = 0.6;
        break;
      case 'locthuc':
        if (dist < 430) { e.windup = 0.42; e.windupKind = 'gallop'; e.specialT = 3.0 + Math.random() * 1.5; } else e.specialT = 0.6;
        break;
      case 'phiphi':
        if (dist > 70 && dist < 280) {
          e.jumpDur = 0.42; e.jumpT = 0.42; e.windup = 0; e.animT = 0;
          e.jumpSx = e.x; e.jumpSy = e.y; e.jumpTx = p.x + (Math.random() - 0.5) * 54; e.jumpTy = (p.y - 14) + (Math.random() - 0.5) * 36;
          e.specialT = 2.2 + Math.random() * 1.4;
          this.burst(e.x, e.y + 14, '#d8cdb8', 3, 60, 'smoke', { life: 0.3, size: 6, alpha: 0.28 });
        } else e.specialT = 0.5;
        break;
      case 'quy':
        if (dist < 215) { e.windup = 0.58; e.windupKind = 'quake'; e.specialT = 3.4 + Math.random() * 1.2; } else e.specialT = 0.7;
        break;
      default:
        if (dist < 400) { e.windup = 0.36; e.windupKind = 'shoot'; e.specialT = 2.1 + Math.random() * 1.5; } else e.specialT = 0.55;
        break;
    }
  }

  enemyRelease(e) {
    const p = this.player;
    const kind = e.windupKind;
    if (kind === 'charge' || kind === 'gallop') {
      e.chargeAng = Math.atan2((p.y - 16) - e.y, p.x - e.x);
      e.chargeT = kind === 'charge' ? 0.36 : 0.64;
      if (kind === 'gallop') this.audio.sfx('earth', { vol: 0.32, pitch: 1.3 });
    } else if (kind === 'quake') {
      const R = 120;
      this.addEffect({ kind: 'ring', x: e.x, y: e.y + 16, r0: 16, r1: R, life: 0.42, color: '#e5b968', width: 5 });
      this.burst(e.x, e.y + 12, '#c7a477', 9, 130, 'rock', { life: 0.5, size: 3.6 });
      this.shake = Math.max(this.shake, 5);
      this.audio.sfx('earth', { vol: 0.6, pitch: 0.85 });
      const d = Math.hypot(p.x - e.x, (p.y - 14) - e.y);
      if (d < R + 4) { this.hurtPlayer(e.dmg * 1.3); p.kx += (p.x - e.x) / (d || 1) * 160; p.ky += (p.y - e.y) / (d || 1) * 160; }
    } else if (kind === 'shoot') {
      this.enemyShoot(e);
    }
  }

  spawnEProj(o) {
    const pr = { x: 0, y: 0, vx: 0, vy: 0, r: 7, dmg: 8, element: 'kim', kind: 'orb', life: 3, homing: 0, turn: 0, color: '#f2d98b', dead: false, seed: Math.random() * 10, trailT: 0, ...o };
    pr.maxLife = pr.life;
    pr.rot = Math.atan2(pr.vy, pr.vx);
    this.eProj.push(pr);
    return pr;
  }

  enemyShoot(e) {
    const p = this.player, sy = e.y - 4;
    const aim = Math.atan2((p.y - 18) - sy, p.x - e.x);
    const shots = (n, spread, speed, r, dmg, element, kind, color) => {
      for (let i = 0; i < n; i++) {
        const a = aim + (n > 1 ? (i - (n - 1) / 2) * spread : 0);
        this.spawnEProj({ x: e.x + Math.cos(a) * 12, y: sy + Math.sin(a) * 10, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, dmg, element, kind, life: 3.2, color });
      }
    };
    switch (e.id) {
      case 'maman': shots(1, 0, 168, 7, e.dmg * 0.62, 'thuy', 'orb', '#6fd6fb'); this.audio.sfx('ice', { vol: 0.25, pitch: 0.8 }); break;
      case 'cuvihu': shots(3, 0.28, 176, 7, e.dmg * 0.58, 'hoa', 'fire', '#ff8a4a'); this.audio.sfx('fire', { vol: 0.25, pitch: 1.2 }); break;
      case 'tatphuong': shots(2, 0.32, 222, 6, e.dmg * 0.58, 'hoa', 'feather', '#ffb35c'); this.audio.sfx('fire', { vol: 0.25, pitch: 1.3 }); break;
      case 'degiang': shots(4, 0.2, 238, 6, e.dmg * 0.52, 'kim', 'feather', '#f2d98b'); this.audio.sfx('metal', { vol: 0.3, pitch: 0.9 }); break;
      default: break;
    }
  }

  bossSummon(e, which) {
    const sets = { ungquan: ['sinhsinh', 'maman'], tuonglieu: ['phiphi', 'cuvihu'], thienkiep: ['tatphuong', 'degiang'] };
    const ids = sets[e.bossId] || ['phiphi'];
    const n = 3;
    for (let i = 0; i < n; i++) {
      if (this.enemies.length > 112) break;
      const a = Math.random() * TAU, rr = 80 + Math.random() * 54;
      this.spawnEnemy(ids[(i + which) % ids.length], { x: e.x + Math.cos(a) * rr, y: e.y - 50 + Math.sin(a) * rr * 0.7, add: true, noElite: true });
    }
    this.addEffect({ kind: 'ring', x: e.x, y: e.y, r0: 30, r1: 170, life: 0.55, color: ELEMENTS[e.element].color, width: 4.5 });
    this.addText(e.x, e.y - 180, 'Triệu hồi yêu thú!', '#ffe0a0', 16, 1.2);
    this.audio.sfx('boss', { vol: 0.45 });
  }

  updateBoss(e, dt) {
    const p = this.player;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6.5);
    if (e.orbitCd > 0) e.orbitCd -= dt;
    if (e.burnT > 0) {
      e.burnT -= dt; e.burnTick -= dt;
      if (e.burnTick <= 0) { e.burnTick = 0.5; this.applyDamage(e, e.burnDps * 0.5, e.burnElem || 'hoa', { isDot: true, noText: true, noCrit: true }); if (e.dead) return; }
    }
    if (e.slowT > 0) e.slowT -= dt;
    if (e.spawnT > 0) { e.spawnT -= dt; return; }
    const dx = p.x - e.x, dy = (p.y - 14) - e.y, dist = Math.hypot(dx, dy) || 1;
    e.facing = dx >= 0 ? 1 : -1;
    e.walkPhase += dt * 2.4;
    const ratio = e.hp / e.maxHp;
    if (!e.adds1 && ratio <= 0.66) { e.adds1 = true; this.bossSummon(e, 0); }
    if (!e.adds2 && ratio <= 0.33) { e.adds2 = true; this.bossSummon(e, 1); }
    if (!e.enraged && ratio <= 0.5) {
      e.enraged = 1; this.flash = Math.max(this.flash, 0.35); this.shake = Math.max(this.shake, 7);
      this.addEffect({ kind: 'ring', x: e.x, y: this.hitY(e), r0: 20, r1: 190, life: 0.6, color: '#ffcf7a', width: 6 });
      this.addText(e.x, e.y - 190, 'Nổi giận!', '#ffb347', 20, 1.3); this.audio.sfx('boss', { vol: 0.6, pitch: 1.15 });
    }
    if (e.bossId === 'ungquan') this.updateUngQuan(e, dt, p, dx, dy, dist);
    else if (e.bossId === 'tuonglieu') this.updateTuongLieu(e, dt, p, dx, dy, dist);
    else this.updateThienKiep(e, dt, p, dx, dy, dist);
    if (!e.dead && this.runState === 'playing' && p.invuln <= 0) {
      const gd = Math.hypot(p.x - e.x, p.y - e.y);
      if (gd < e.r * 0.92 + p.r) {
        const a = Math.atan2(p.y - e.y, p.x - e.x) || 0;
        this.hurtPlayer(e.dmg * 0.85);
        p.kx += Math.cos(a) * 190; p.ky += Math.sin(a) * 190;
      }
    }
  }

  moveBossToward(e, tx, ty, speed, dt) {
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
    e.x += dx / d * speed * dt; e.y += dy / d * speed * dt;
  }

  updateUngQuan(e, dt, p, dx, dy, dist) {
    const enr = e.enraged;
    if (e.fanWind > 0) {
      e.fanWind -= dt; e.windup = 0.85 * (1 - e.fanWind / 0.36);
      if (e.fanWind <= 0) { e.windup = 0; this.ungQuanFan(e, p); }
      return;
    }
    if (e.diveT > 0) {
      e.diveT -= dt;
      e.x += Math.cos(e.diveAng) * 610 * dt; e.y += Math.sin(e.diveAng) * 610 * dt; e.windup = 0;
      if (Math.random() < dt * 30) this.burst(e.x, e.y - 60, '#f2d98b', 2, 90, 'spark', { life: 0.35, size: 2.8 });
      if (e.diveT <= 0) { e.atkCd = Math.max(e.atkCd, 1.8 - enr * 0.4); e.diveAng = 0; }
      return;
    }
    if (e.diveWind > 0) {
      e.diveWind -= dt; e.windup = 1 - e.diveWind / 0.62;
      if (e.diveWind <= 0) {
        e.windup = 0; e.diveT = 0.52; e.diveAng = Math.atan2((p.y - 12) - e.y, p.x - e.x);
        this.audio.sfx('sword', { vol: 0.7, pitch: 0.55 });
      }
      return;
    }
    e.atkCd -= dt; e.atk2Cd -= dt;
    const want = 195, a = Math.atan2(dy, dx);
    let mx = 0, my = 0;
    if (dist > want + 45) { mx = Math.cos(a) * e.speed; my = Math.sin(a) * e.speed; }
    else if (dist < want - 55) { mx = -Math.cos(a) * e.speed * 0.7; my = -Math.sin(a) * e.speed * 0.7; }
    else { mx = Math.cos(a + Math.PI / 2) * e.speed * 0.55 * e.strafe; my = Math.sin(a + Math.PI / 2) * e.speed * 0.55 * e.strafe; }
    e.x += mx * dt; e.y += my * dt + Math.sin(this.clock * 1.3) * 16 * dt;
    if (Math.random() < dt * 0.35) e.strafe *= -1;
    if (e.atkCd <= 0 && dist < 560) { e.diveWind = 0.62; e.windup = 0; e.atkCd = (enr ? 3.1 : 3.9); return; }
    if (e.atk2Cd <= 0) { e.fanWind = 0.36; e.windup = 0; e.atk2Cd = enr ? 4.3 : 5.4; }
  }

  ungQuanFan(e, p) {
    const n = e.enraged ? 11 : 7, aim = Math.atan2((p.y - 18) - (e.y - 70), p.x - e.x);
    for (let i = 0; i < n; i++) {
      const a = aim + (i - (n - 1) / 2) * 0.145;
      this.spawnEProj({ x: e.x + Math.cos(a) * 34, y: e.y - 72 + Math.sin(a) * 22, vx: Math.cos(a) * 218, vy: Math.sin(a) * 218, r: 7, dmg: e.dmg * 0.52, element: 'kim', kind: 'feather', life: 3.2, color: '#f2d98b' });
    }
    this.addEffect({ kind: 'ring', x: e.x, y: e.y - 40, r0: 16, r1: 86, life: 0.4, color: '#f2d98b', width: 4 });
    this.audio.sfx('sword', { vol: 0.75, pitch: 1.25 });
  }

  updateTuongLieu(e, dt, p, dx, dy, dist) {
    const enr = e.enraged;
    // Hồi phục hiển thị đầu rắn.
    if (e.headGlowFade > 0) { e.headGlowFade -= dt; if (e.headGlowFade <= 0 && e.volleyWind <= 0) e.headGlow = 0; }
    if (e.volleyWind > 0) {
      e.volleyWind -= dt; e.headGlow = 1 - e.volleyWind / 0.45;
      if (e.volleyWind <= 0) {
        e.headGlow = 1; e.headGlowFade = 0.4;
        const n = enr ? 9 : 5, aim = Math.atan2((p.y - 18) - (e.y - 72), p.x - e.x);
        for (let i = 0; i < n; i++) {
          const a = aim + (i - (n - 1) / 2) * (enr ? 0.19 : 0.16);
          this.spawnEProj({ x: e.x + Math.cos(a) * 36, y: e.y - 72 + Math.sin(a) * 28, vx: Math.cos(a) * 182, vy: Math.sin(a) * 182, r: 9, dmg: e.dmg * 0.5, element: 'moc', kind: 'venom', life: 3.6, color: '#8fe3a0' });
        }
        this.audio.sfx('fire', { vol: 0.4, pitch: 0.65 });
        e.atkCd = enr ? 1.75 : 2.45;
      }
      return;
    }
    if (e.poolWind > 0) {
      e.poolWind -= dt; e.headGlow = Math.max(e.headGlow, 0.7);
      if (e.poolWind <= 0) {
        const n = enr ? 4 : 3;
        for (let i = 0; i < n; i++) {
          const a = i * 2.1 + this.clock;
          const x = p.x + (i === 0 ? 0 : Math.cos(a) * 92) + p.mvx * 36, y = (p.y - 16) + (i === 0 ? 0 : Math.sin(a) * 76) + p.mvy * 26;
          this.timed.push({ kind: 'poison', owner: 'enemy', x, y, r: 62, dmg: e.dmg * 0.82, element: 'moc', delay: 0.85, maxDelay: 0.85, dead: false });
        }
        e.atk2Cd = enr ? 5.8 : 7.6;
      }
      return;
    }
    e.atkCd -= dt; e.atk2Cd -= dt;
    const want = 215, a = Math.atan2(dy, dx);
    const w = e.speed * (enr ? 1.2 : 1);
    if (dist > want + 50) { e.x += Math.cos(a) * w * dt; e.y += Math.sin(a) * w * dt; }
    else if (dist < want - 60) { e.x -= Math.cos(a) * w * dt; e.y -= Math.sin(a) * w * dt; }
    else { e.x += Math.cos(a + Math.PI / 2) * w * 0.6 * e.strafe * dt; e.y += Math.sin(a + Math.PI / 2) * w * 0.6 * e.strafe * dt; }
    if (Math.random() < dt * 0.3) e.strafe *= -1;
    if (e.atkCd <= 0 && dist < 560) { e.volleyWind = 0.45; return; }
    if (e.atk2Cd <= 0) e.poolWind = 0.4;
  }

  updateThienKiep(e, dt, p, dx, dy, dist) {
    const enr = e.enraged;
    e.atkCd -= dt; e.atk2Cd -= dt; e.atk3Cd -= dt;
    const want = 225, a = Math.atan2(dy, dx), w = e.speed * (enr ? 1.25 : 1);
    if (dist > want + 46) { e.x += Math.cos(a) * w * dt; e.y += Math.sin(a) * w * dt; }
    else if (dist < want - 54) { e.x -= Math.cos(a) * w * dt; e.y -= Math.sin(a) * w * dt; }
    else { e.x += Math.cos(a + Math.PI / 2) * w * 0.65 * e.strafe * dt; e.y += Math.sin(a + Math.PI / 2) * w * 0.65 * e.strafe * dt; }
    if (Math.random() < dt * 0.35) e.strafe *= -1;
    // Sét giáng có báo trước.
    if (e.atkCd <= 0) {
      const n = enr ? 5 : 3;
      for (let i = 0; i < n; i++) {
        let x, y;
        if (i === 0) { x = p.x + p.mvx * 42; y = (p.y - 16) + p.mvy * 32; }
        else { const an = this.clock * 1.4 + i * 2.3, rr = 74 + (i % 2) * 44; x = p.x + Math.cos(an) * rr + p.mvx * 26; y = (p.y - 16) + Math.sin(an) * rr * 0.8 + p.mvy * 20; }
        this.timed.push({ kind: 'lightning', owner: 'enemy', x, y, r: 58, dmg: e.dmg * 0.76, element: 'moc', delay: 0.84, maxDelay: 0.84, dead: false });
      }
      e.atkCd = enr ? 1.4 : 1.95;
    }
    // Chùm lôi cầu.
    if (e.atk2Cd <= 0) {
      const n = enr ? 8 : 5, aim = Math.atan2((p.y - 18) - (e.y - 150), p.x - e.x);
      for (let i = 0; i < n; i++) {
        const an = aim + (i - (n - 1) / 2) * 0.27;
        this.spawnEProj({ x: e.x + Math.cos(an) * 30, y: e.y - 150 + Math.sin(an) * 24, vx: Math.cos(an) * (150 + (i % 2) * 34), vy: Math.sin(an) * (150 + (i % 2) * 34), r: 10, dmg: e.dmg * 0.46, element: 'moc', kind: 'thunder', life: 4.4, color: '#8fdcff', homing: 0.95, turn: 1.3 });
      }
      e.atk2Cd = enr ? 3.1 : 4.3;
      this.audio.sfx('ice', { vol: 0.32, pitch: 0.55 });
    }
    // Vòng lôi trận khi nổi giận.
    if (enr && e.atk3Cd <= 0) {
      for (let i = 0; i < 6; i++) {
        const an = (i / 6) * TAU + this.clock * 0.5;
        this.timed.push({ kind: 'lightning', owner: 'enemy', x: p.x + Math.cos(an) * 112, y: (p.y - 16) + Math.sin(an) * 90, r: 52, dmg: e.dmg * 0.58, element: 'moc', delay: 1.0, maxDelay: 1.0, dead: false });
      }
      e.atk3Cd = 6.8;
    }
    e.stormPulse = 0.7 + 0.3 * Math.sin(this.clock * 3);
  }

  applyDamage(e, raw, element, opts = {}) {
    if (!e || e.dead) return 0;
    const p = this.player;
    let dmg = raw * (opts.scaled ? 1 : p.damageMul);
    let crit = false, countered = false;
    if (!opts.noCrit && p.critChance > 0 && Math.random() < p.critChance) { crit = true; dmg *= p.critMul; }
    if (element && COUNTERS[element] === e.element) { dmg *= COUNTER_BONUS; countered = true; }
    dmg = Math.max(1, dmg);
    e.hp -= dmg; e.hitFlash = 1;
    if (!e.boss) {
      if (opts.knock) { e.kx += (opts.kdx || 0) * opts.knock; e.ky += (opts.kdy || 0) * opts.knock; }
      if (opts.stun) e.stunT = Math.max(e.stunT, opts.stun);
      if (opts.slowT) { if (e.slowT <= 0) e.slowMul = opts.slowMul || 0.65; else e.slowMul = Math.min(e.slowMul, opts.slowMul || 0.65); e.slowT = Math.max(e.slowT, opts.slowT); }
      if (opts.burnT) { e.burnT = Math.max(e.burnT, opts.burnT); e.burnDps = Math.max(e.burnDps || 0, opts.burnDps || 0); e.burnElem = opts.burnElem || element; if (!e.burnTick || e.burnTick > 0.3) e.burnTick = 0.28; }
    }
    this.totalDamage += dmg; p.dpsWindow += dmg;
    if (!opts.noText) this.addDamageText(e, dmg, crit, countered, opts.isDot);
    if (e.hp <= 0 && !e.dead) this.killEnemy(e, element);
    return dmg;
  }

  addDamageText(e, dmg, crit, countered, isDot = false) {
    if (isDot && Math.random() < 0.7) return;
    const x = e.x + (Math.random() - 0.5) * 18;
    const y = this.hitY(e) - this.hitR(e) * 0.75 - 4 - Math.random() * 6;
    if (crit) this.addText(x, y, Math.round(dmg) + '!', '#ffe27a', 21, 0.95, -60, true);
    else if (countered) this.addText(x, y, String(Math.round(dmg)), '#ffb347', 16.5, 0.8, -50, false);
    else this.addText(x, y, String(Math.round(dmg)), '#fff5e2', 13.5, 0.72, -44, false);
    if (countered && !isDot && Math.random() < 0.45) this.addText(x, y - 14, 'Khắc!', '#ffd27a', 12.5, 0.7, -40, false);
  }

  addText(x, y, text, color = '#fff5e2', size = 15, life = 0.85, vy = -46, big = false) {
    if (this.texts.length >= 46) {
      const idx = this.texts.findIndex((t) => !t.big);
      if (idx >= 0) this.texts.splice(idx, 1); else if (!big) return; else this.texts.shift();
    }
    this.texts.push({ x, y, text, color, size, life, maxLife: life, vy, vx: (Math.random() - 0.5) * 16, big });
  }

  killEnemy(e, element) {
    if (e.dead) return;
    e.dead = true;
    if (e.boss) { this.bossDefeated(e); return; }
    const p = this.player;
    this.kills++;
    if (this.elapsed - p.lastKillT < 0.9) p.killCombo++; else p.killCombo = 1;
    p.lastKillT = this.elapsed;
    const E = ELEMENTS[e.element] || ELEMENTS.kim;
    this.addEffect({ kind: 'corpse', monsterId: e.id, frame: e.frame, facing: e.facing, x: e.x, y: e.y, scale: (e.r / 22) * 0.95, elite: e.elite, life: 0.46, maxLife: 0.46, vx: e.kx * 0.22 + (Math.random() - 0.5) * 46, vy: -54 - Math.random() * 34, rot: 0, vr: (Math.random() - 0.5) * 2.6 });
    this.burst(e.x, e.y, '#d9c9b0', e.elite ? 7 : 4, 80, 'ash', { life: 0.55, size: 3.2 });
    this.burst(e.x, e.y, E.color, e.elite ? 6 : 3, 115, 'mote', { life: 0.45, size: 2.6 });
    const words = ['Trảm!', 'Diệt!', 'Phá!', 'Tru!'];
    if (e.elite || p.killCombo === 6 || p.killCombo === 12 || (p.killCombo > 12 && p.killCombo % 10 === 0)) {
      this.addText(e.x, e.y - 30, e.elite ? 'Tinh Anh · Diệt!' : words[p.killCombo % words.length], '#ffe6a3', e.elite ? 18 : 16, 0.8, -58, true);
    }
    this.audio.sfx('die', { vol: 0.45, pitch: 0.9 + Math.random() * 0.25 });
    this.spawnGem(e.x, e.y, e.xp);
  }

  spawnGem(x, y, value) {
    if (this.gems.length >= 140) {
      let near = null, best = 190 * 190;
      for (const g of this.gems) {
        const dx = g.x - x, dy = g.y - y, d2 = dx * dx + dy * dy;
        if (d2 < best) { best = d2; near = g; }
      }
      if (near) { near.value += value; near.big = near.value >= 8; return; }
    }
    if (this.gems.length > 165) return;
    this.gems.push({ x: x + (Math.random() - 0.5) * 12, y: y + 6 + (Math.random() - 0.5) * 10, value, age: 0, phase: Math.random() * TAU, pull: false, big: value >= 8, dead: false });
  }

  updateGems(dt) {
    const p = this.player;
    for (const g of this.gems) {
      if (g.dead) continue;
      g.age += dt;
      const dx = p.x - g.x, dy = (p.y - 12) - g.y, d = Math.hypot(dx, dy) || 1;
      if (g.age > 26) g.pull = true;
      if (g.pull || d < p.pickupR) {
        g.pull = true;
        const sp = 160 + Math.min(520, Math.max(0, p.pickupR - Math.min(d, p.pickupR)) * 4.2) + Math.min(180, g.age * 6);
        g.x += dx / d * sp * dt; g.y += dy / d * sp * dt;
      }
      if (d < 20) {
        g.dead = true;
        this.gainXp(g.value * p.xpMul);
        this.audio.sfx('pickup', { vol: 0.42 });
        if (Math.random() < 0.3) this.burst(g.x, g.y, '#9be8d2', 1, 40, 'mote', { life: 0.25, size: 1.8 });
      }
      if (g.age > 36) g.dead = true;
    }
  }

  updateEProj(dt) {
    const p = this.player;
    for (const pr of this.eProj) {
      if (pr.dead) continue;
      if (pr.homing > 0 && pr.life > pr.maxLife - pr.turn) {
        const sp = Math.hypot(pr.vx, pr.vy) || 1;
        const des = Math.atan2((p.y - 18) - pr.y, p.x - pr.x), cur = Math.atan2(pr.vy, pr.vx);
        const diff = ((des - cur + Math.PI) % TAU + TAU) % TAU - Math.PI;
        const na = cur + clamp(diff, -pr.homing * dt, pr.homing * dt);
        pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp;
      }
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt; pr.rot = Math.atan2(pr.vy, pr.vx);
      if (pr.kind === 'venom' || pr.kind === 'thunder' || pr.kind === 'fire') {
        pr.trailT -= dt;
        if (pr.trailT <= 0) {
          pr.trailT = 0.06;
          this.addParticle({ type: pr.kind === 'fire' ? 'ember' : 'mote', x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 22, vy: (Math.random() - 0.5) * 22, life: 0.3, size: 2.4, color: pr.color, add: pr.kind === 'fire' });
        }
      }
      const dx = p.x - pr.x, dy = (p.y - 18) - pr.y, rr = pr.r + p.r - 2;
      if (dx * dx + dy * dy < rr * rr) {
        pr.dead = true;
        if (p.invuln <= 0 && this.runState === 'playing') this.hurtPlayer(pr.dmg);
        this.burst(pr.x, pr.y, pr.color, 4, 100, 'spark', { life: 0.3, size: 2.4 });
        continue;
      }
      if (pr.life <= 0) pr.dead = true;
    }
  }

  updateTimed(dt) {
    for (const t of this.timed) {
      if (t.dead) continue;
      t.delay -= dt;
      if (t.delay <= 0) { t.dead = true; this.triggerTimed(t); if (this.runState !== 'playing') return; }
    }
  }

  enemiesInRadius(x, y, r) {
    const out = [];
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - x, dy = this.hitY(e) - y, rr = r + this.hitR(e) * 0.55;
      if (dx * dx + dy * dy < rr * rr) out.push(e);
    }
    return out;
  }

  triggerTimed(t) {
    const p = this.player;
    if (t.owner === 'player') {
      const E = ELEMENTS[t.element] || ELEMENTS.hoa;
      if (t.kind === 'lash') {
        let hits = 0;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = e.x - t.x, dy = this.hitY(e) - (t.y - 4), d = Math.hypot(dx, dy);
          if (d > t.range + this.hitR(e) * 0.45) continue;
          let da = Math.atan2(dy, dx) - t.angle; da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) <= t.arc / 2) {
            const d0 = d || 1;
            this.applyDamage(e, t.dmg, 'moc', { knock: 100, kdx: dx / d0, kdy: dy / d0 });
            hits++;
          }
        }
        this.addEffect({ kind: 'whip', x: t.x, y: t.y, angle: t.angle, range: t.range, arc: t.arc, color: '#a6e598', life: 0.27 });
        this.pixel('vineWhip', t.x + Math.cos(t.angle) * 18, t.y + 14 + Math.sin(t.angle) * 8, { scale: 0.66, flip: Math.cos(t.angle) < 0 });
        if (t.lv >= 3) {
          const ex = t.x + Math.cos(t.angle) * t.range * 0.82, ey = t.y + Math.sin(t.angle) * t.range * 0.82;
          for (const e of this.enemiesInRadius(ex, ey, 52)) {
            const dx = e.x - ex, dy = this.hitY(e) - ey, d = Math.hypot(dx, dy) || 1;
            this.applyDamage(e, t.dmg * 0.42, 'moc', { knock: 30, kdx: dx / d, kdy: dy / d, slowT: 1.0, slowMul: 0.55, noCrit: true });
          }
          this.burst(ex, ey, '#9ce38f', 5, 120, 'leaf', { life: 0.5, size: 3.2 });
        }
        this.audio.sfx('wood', { vol: 0.55 });
        if (hits > 0) this.shake = Math.max(this.shake, 1.4);
        return;
      }
      const hits = this.enemiesInRadius(t.x, t.y, t.r);
      if (t.kind === 'talisman') {
        for (const e of hits) { const dx = e.x - t.x, dy = this.hitY(e) - t.y, d = Math.hypot(dx, dy) || 1; this.applyDamage(e, t.dmg, 'hoa', { knock: 85, kdx: dx / d, kdy: dy / d }); }
        this.addEffect({ kind: 'ring', x: t.x, y: t.y, r0: 8, r1: t.r * 1.15, life: 0.34, color: '#ffb05c', width: 4.5 });
        this.burst(t.x, t.y, '#ffb347', 8, 170, 'ember', { life: 0.5, size: 3.2 });
        if (t.burn) this.addHazard('burn', t.x, t.y, t.r * 0.72, t.burnTime || 1.8, t.burnDps || 12, 'hoa', 'player');
        this.pixel('fireRing', t.x, t.y + 20, { scale: 0.72 });
        this.audio.sfx('explode', { vol: 0.45 }); this.shake = Math.max(this.shake, 2.5);
      } else if (t.kind === 'spike') {
        for (const e of hits) { const dx = e.x - t.x, dy = this.hitY(e) - t.y, d = Math.hypot(dx, dy) || 1; this.applyDamage(e, t.dmg, 'tho', { knock: 210, kdx: dx / d, kdy: dy / d }); }
        this.addEffect({ kind: 'spikes', x: t.x, y: t.y + 22, r: t.r * 0.95, life: 0.38, color: '#e5b968' });
        this.addEffect({ kind: 'ring', x: t.x, y: t.y + 20, r0: 8, r1: t.r * 1.05, life: 0.3, color: '#e5b968', width: 3.5 });
        this.burst(t.x, t.y + 16, '#c7a477', 6, 150, 'rock', { life: 0.45, size: 3.4 });
        this.pixel('earthSpike', t.x, t.y + 24, { scale: 0.7 });
        this.audio.sfx('earth', { vol: 0.5 }); this.shake = Math.max(this.shake, 3);
      } else if (t.kind === 'boulder') {
        for (const e of hits) { const dx = e.x - t.x, dy = this.hitY(e) - t.y, d = Math.hypot(dx, dy) || 1; this.applyDamage(e, t.dmg, 'tho', { knock: 110, kdx: dx / d, kdy: dy / d, stun: t.stun || 0.5 }); }
        this.addEffect({ kind: 'ring', x: t.x, y: t.y + 10, r0: 10, r1: t.r * 1.12, life: 0.38, color: '#f0d18a', width: 5 });
        this.addEffect({ kind: 'ring', x: t.x, y: t.y + 10, r0: 4, r1: t.r * 0.7, life: 0.26, color: '#fff3cf', width: 2.6 });
        this.burst(t.x, t.y + 8, '#e0c08a', 10, 190, 'rock', { life: 0.55, size: 4.4 });
        this.burst(t.x, t.y + 8, '#b9a78c', 5, 80, 'smoke', { life: 0.7, size: 11, alpha: 0.42 });
        this.pixel('earthSpike', t.x, t.y + 28, { scale: 1.02 });
        this.audio.sfx('earth', { vol: 0.72, pitch: 0.86 }); this.shake = Math.max(this.shake, 5);
      } else if (t.kind === 'meteor' || t.kind === 'vineBurst' || t.kind === 'lavaBurst') {
        const isVine = t.kind === 'vineBurst';
        for (const e of hits) { const dx = e.x - t.x, dy = this.hitY(e) - t.y, d = Math.hypot(dx, dy) || 1; this.applyDamage(e, t.dmg, t.element, { knock: t.kind === 'meteor' ? 140 : 65, kdx: dx / d, kdy: dy / d, burnT: t.burn ? (t.burnTime || 2) : 0, burnDps: t.burnDps || 0, burnElem: t.element }); }
        this.addEffect({ kind: 'ring', x: t.x, y: t.y, r0: 10, r1: t.r * 1.15, life: 0.36, color: isVine ? '#b6f09c' : '#ffb05c', width: 5 });
        this.addEffect({ kind: 'ring', x: t.x, y: t.y, r0: 4, r1: t.r * 0.72, life: 0.26, color: '#fff2c4', width: 2.8 });
        this.burst(t.x, t.y, isVine ? '#b6f09c' : '#ffb347', 10, 190, isVine ? 'leaf' : 'ember', { life: 0.6, size: 3.6 });
        if (isVine) this.burst(t.x, t.y, '#6bc47d', 6, 90, 'spark', { life: 0.5, size: 2.8 });
        this.burst(t.x, t.y, '#4a3830', 4, 65, 'smoke', { life: 0.75, size: 11, alpha: 0.4 });
        if (t.burn) this.addHazard('lava', t.x, t.y, t.r * 0.8, t.burnTime || 2.6, t.burnDps || 14, 'hoa', 'player');
        this.pixel('fireRing', t.x, t.y + 22, { scale: t.kind === 'meteor' ? 1.05 : 0.82 });
        if (t.kind === 'meteor') this.pixel('meteor', t.x, t.y + 28, { scale: 0.85 });
        this.audio.sfx('explode', { vol: 0.62 }); this.shake = Math.max(this.shake, t.kind === 'meteor' ? 5.5 : 3);
      } else if (t.kind === 'root') {
        for (const e of hits) { const dx = e.x - t.x, dy = this.hitY(e) - t.y, d = Math.hypot(dx, dy) || 1; this.applyDamage(e, t.dmg, 'moc', { knock: 60, kdx: dx / d, kdy: dy / d, slowT: t.slowT || 1.2, slowMul: t.slowMul || 0.5 }); }
        this.addEffect({ kind: 'roots', x: t.x, y: t.y + 20, r: t.r * 0.9, life: 0.48, color: '#9ce38f' });
        this.addEffect({ kind: 'ring', x: t.x, y: t.y + 18, r0: 8, r1: t.r * 1.05, life: 0.36, color: '#a6e598', width: 4 });
        this.burst(t.x, t.y + 14, '#a8e59f', 8, 150, 'leaf', { life: 0.65, size: 3.4 });
        this.burst(t.x, t.y + 14, '#6bc47d', 5, 90, 'smoke', { life: 0.55, size: 9, alpha: 0.34 });
        this.audio.sfx('wood', { vol: 0.55 }); this.shake = Math.max(this.shake, 2.6);
      }
      return;
    }
    // Đòn của yêu thú / boss.
    if (t.kind === 'lightning') {
      const tx = t.x, ty = t.y;
      const dx = p.x - tx, dy = (p.y - 16) - ty;
      if (dx * dx + dy * dy < (t.r + 6) * (t.r + 6)) this.hurtPlayer(t.dmg);
      this.addEffect({ kind: 'ring', x: tx, y: ty, r0: 8, r1: t.r * 1.15, life: 0.36, color: '#a8ecff', width: 4.5 });
      this.burst(tx, ty, '#bff2ff', 8, 190, 'spark', { life: 0.4, size: 3 });
      this.pixel('lightningStrike', tx, ty + 20, { scale: 0.86 });
      this.flash = Math.max(this.flash, 0.58); this.stormFlash = 1; this.shake = Math.max(this.shake, 7);
      this.audio.sfx('thunder', { vol: 0.85 });
    } else if (t.kind === 'poison') {
      const dx = p.x - t.x, dy = (p.y - 16) - t.y;
      if (dx * dx + dy * dy < (t.r + 4) * (t.r + 4)) this.hurtPlayer(t.dmg);
      this.addEffect({ kind: 'ring', x: t.x, y: t.y, r0: 8, r1: t.r * 1.1, life: 0.36, color: '#9be58f', width: 4 });
      this.burst(t.x, t.y, '#9be58f', 8, 130, 'mote', { life: 0.6, size: 3 });
      if (this.hazards.length > 30) this.hazards.shift();
      this.hazards.push({ kind: 'poison', owner: 'enemy', x: t.x, y: t.y, r: t.r * 0.88, life: 4.0, maxLife: 4.0, dpsRaw: 0, dmgTick: t.dmg * 0.34, element: 'moc', tick: 0.45, tickRate: 0.55, seed: Math.random() * 10, dead: false });
      this.pixel('healingBloom', t.x, t.y + 18, { scale: 1.25, palette: ['#101b16', '#1d3a2a', '#2f6040', '#4b8a4e', '#7fbf5a', '#b6e06a', '#e6f58e', '#fbffd8'] });
      this.audio.sfx('earth', { vol: 0.35, pitch: 1.4 });
    }
  }

  updateHazards(dt) {
    const p = this.player;
    for (const h of this.hazards) {
      if (h.dead) continue;
      h.life -= dt; h.tick -= dt;
      if (h.life <= 0) { h.dead = true; continue; }
      if (h.tick <= 0) {
        h.tick = h.tickRate;
        if (h.owner === 'player') {
          for (const e of this.enemies) {
            if (e.dead) continue;
            const dx = e.x - h.x, dy = this.hitY(e) - h.y, rr = h.r + this.hitR(e) * 0.5;
            if (dx * dx + dy * dy < rr * rr) this.applyDamage(e, h.dpsRaw * h.tickRate, h.element, { isDot: true, noText: true, noCrit: true });
          }
        } else if (p.invuln <= 0) {
          const dx = p.x - h.x, dy = (p.y - 16) - h.y;
          if (dx * dx + dy * dy < h.r * h.r) this.hurtPlayer(h.dmgTick);
        }
      }
    }
  }

  pixel(name, x, y, opts = {}) {
    try {
      if (!this.pixelFx) this.pixelFx = new PixelFxLayer(this);
      this.pixelFx.play(name, x, y, opts);
    } catch (err) { /* hiệu ứng pixelfx không được phép làm hỏng trận đấu */ }
  }

  addParticle(p) {
    if (!p) return;
    p.life = p.life == null ? 0.5 : p.life;
    p.maxLife = p.life;
    p.size = p.size == null ? 3 : p.size;
    p.type = p.type || 'dot';
    p.color = p.color || '#ffffff';
    p.vx = p.vx || 0; p.vy = p.vy || 0;
    p.grav = p.grav || 0; p.drag = p.drag == null ? 1.6 : p.drag;
    p.rot = p.rot || 0; p.vr = p.vr || 0;
    p.alpha = p.alpha == null ? 1 : p.alpha;
    p.add = !!p.add;
    p.dead = false;
    if (this.particles.length >= this.maxParticles) {
      this.particles[this.particleRing++ % this.maxParticles] = p;
    } else {
      this.particles.push(p);
    }
  }

  burst(x, y, color, count, speed, type = 'dot', opts = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, s = speed * (0.35 + Math.random() * 0.8);
      const life = (opts.life != null ? opts.life : 0.5) * (0.7 + Math.random() * 0.55);
      const size = (opts.size != null ? opts.size : 3) * (0.7 + Math.random() * 0.6);
      const p = {
        x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * s * (type === 'smoke' ? 0.35 : 1) + (opts.vx || 0), vy: Math.sin(a) * s * (type === 'smoke' ? 0.35 : 1) + (opts.vy || 0),
        life, size, color, type: opts.type || type, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8,
      };
      if (type === 'ember') { p.type = 'ember'; p.add = true; p.grav = -75; p.drag = 1.7; p.vr = 0; }
      else if (type === 'spark') { p.add = true; p.grav = 120; p.drag = 2.6; p.vr = 0; }
      else if (type === 'ice') { p.type = 'ice'; p.grav = 300; p.drag = 1.2; p.vr = (Math.random() - 0.5) * 10; }
      else if (type === 'leaf') { p.type = 'leaf'; p.grav = 85; p.drag = 2.0; p.vr = (Math.random() - 0.5) * 7; }
      else if (type === 'rock') { p.type = 'rock'; p.grav = 460; p.drag = 0.65; p.vr = (Math.random() - 0.5) * 11; }
      else if (type === 'ash') { p.type = 'ash'; p.grav = 190; p.drag = 1.1; p.vx += (Math.random() - 0.5) * 30; p.vy = -30 - Math.random() * 45; }
      else if (type === 'mote') { p.type = 'mote'; p.add = true; p.grav = -28; p.drag = 2.2; p.vr = 0; }
      else if (type === 'smoke') { p.type = 'smoke'; p.grav = -12; p.drag = 2.4; p.vx = (Math.random() - 0.5) * 25; p.vy = -12 - Math.random() * 16; p.alpha = opts.alpha != null ? opts.alpha : 0.38; p.grow = 12; p.vr = 0; }
      else { p.grav = 0; p.drag = 1.6; p.add = false; }
      if (opts.add && type !== 'smoke') p.add = true;
      if (opts.grav != null) p.grav = opts.grav;
      if (opts.alpha != null) p.alpha = opts.alpha;
      this.addParticle(p);
    }
  }

  addEffect(e) {
    e.life = e.life == null ? 0.4 : e.life;
    e.maxLife = e.life;
    e.age = 0; e.dead = false;
    if (this.effects.length >= 86) {
      const idx = this.effects.findIndex((x) => x.kind !== 'corpse' && x.kind !== 'ring');
      if (idx >= 0) this.effects.splice(idx, 1); else this.effects.shift();
    }
    this.effects.push(e);
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      if (p.dead) continue;
      p.life -= dt;
      if (p.life <= 0) { p.dead = true; continue; }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy = p.vy * d + p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.type === 'smoke') p.size += (p.grow || 10) * dt;
    }
  }

  updateEffects(dt) {
    if (this.pixelFx) this.pixelFx.update(dt);
    for (const e of this.effects) {
      if (e.dead) continue;
      e.age += dt; e.life -= dt;
      if (e.life <= 0) { e.dead = true; continue; }
      if (e.kind === 'corpse') {
        e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 280 * dt; e.vx *= Math.exp(-2.2 * dt); e.rot += e.vr * dt;
      }
    }
  }

  updateTexts(dt) {
    for (const t of this.texts) {
      if (t.dead) continue;
      t.life -= dt;
      if (t.life <= 0) { t.dead = true; continue; }
      t.x += t.vx * dt; t.y += t.vy * dt; t.vy *= Math.exp(-1.5 * dt); t.vx *= Math.exp(-2.4 * dt);
    }
  }

  cleanup() {
    const compact = (arr) => {
      let w = 0;
      for (let i = 0; i < arr.length; i++) { const o = arr[i]; if (!o.dead) arr[w++] = o; }
      arr.length = w;
    };
    compact(this.enemies); compact(this.pProj); compact(this.eProj); compact(this.gems);
    compact(this.particles); compact(this.effects); compact(this.texts); compact(this.timed); compact(this.hazards);
    if (this.boss && this.boss.dead) this.boss = null;
  }
}
