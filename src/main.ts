import { AudioEngine } from './core/audio';
import type { CampaignId } from './data/types';
import { Screen, type Viewport } from './core/canvas';
import { Input } from './core/input';
import { CloudSync, type CloudUpload } from './core/cloud-sync';
import { deletePilot } from './core/ladder-api';
import { LadderSync } from './core/ladder-sync';
import { requestPersistence } from './core/persist';
import { startLoop } from './core/loop';
import { Music } from './core/music';
import { SceneManager } from './core/scene';
import { createScene } from './scenes/routes';
import {
  activeProfile, createProfile, deleteProfile, importProfile, loadStore, newProfileId, persistStore, selectProfile, setProfileRookie,
  sortedProfiles, updateActiveSave, updateSettings, type AvatarId, type CreateResult, type ImportResult, type Profile,
  type ProfileStore,
} from './game/profiles';
import { adminStored, adminView, isAdminPilot } from './game/admin';
import { fromKitView, kitView, routeKit, type Kit } from './game/kit';
import { randomLight, type BaseLight } from './game/base-light';
import { cloudProfile } from './game/cloud-pilot';
import { cloudCopy } from './game/command-save';
import type { Submission } from './game/ladder';
import type { PilotMatch } from './game/ladder-cloud';
import { deviceCountry, withLadderCountry } from './game/ladder-country';
import { ladderAvatar, withLadderLink } from './game/ladder-stats';
import { defaultSave, type SaveData } from './game/save';
import { toggleAllSound, type Settings } from './game/settings';
import type { GameContext, Route } from './game/state';
import { setLang } from './i18n/i18n';
import { pilotStats } from './scenes/pilot-rating';
import { preloadPortraits } from './render/portraits';

class Game implements GameContext {
  private store: ProfileStore = loadStore();
  /** Progress shown before any pilot is chosen (never persisted). */
  private scratch: SaveData = defaultSave();
  time = 0;
  readonly audio: AudioEngine;
  readonly music: Music;
  readonly ladder = new LadderSync(() => this.ladderSubmission());
  /** The active pilot's cloud save (doc 34), uploaded after the ladder post. */
  private readonly cloud = new CloudSync(() => this.cloudUpload(), () => this.ladder.flush());

  constructor(readonly input: Input, private readonly scenes: SceneManager, readonly dom: { host: HTMLElement; viewport: () => Viewport }) {
    const st = this.store.settings;
    this.audio = new AudioEngine(st, navigator.maxTouchPoints); // tablets start on a lighter sound budget (doc 01, B1)
    setLang(st.lang);
    input.joystick = st.joystick;
    this.music = new Music(this.audio);
  }

  /** The kit the scenes see (doc 49). */
  private kit: Kit = 'jet';

  get save(): SaveData {
    const p = activeProfile(this.store);
    if (!p) return kitView(this.scratch, this.kit);
    return kitView(isAdminPilot(p) ? adminView(p.save) : p.save, this.kit); // the admin's labs first, so the kits see their inventions
  }

  setKit(kit: Kit): void {
    this.kit = kit;
  }

  /** The map the pilot last looked at (doc 73). */
  home: CampaignId = 1;

  setHome(c: CampaignId): void {
    this.home = c;
  }

  /** The carrier base's light (doc 91), at random from the start. */
  baseLight: BaseLight = randomLight(Math.random());

  setBaseLight(light: BaseLight): void {
    this.baseLight = light;
  }

  get settings(): Settings {
    return this.store.settings;
  }

  get profile(): Profile | null {
    return activeProfile(this.store);
  }

  get profiles(): readonly Profile[] {
    return sortedProfiles(this.store);
  }

  private commit(store: ProfileStore): void {
    this.store = store;
    persistStore(store);
  }

  setSave(next: SaveData): void {
    const p = activeProfile(this.store);
    if (!this.store.activeId || !p) {
      this.scratch = fromKitView(this.scratch, next);
      return;
    }
    const linked = withLadderLink(fromKitView(p.save, next), () => crypto.getRandomValues(new Uint8Array(48)));
    const save = withLadderCountry(linked, this.localCountry());
    if (!isAdminPilot(p)) this.commit(updateActiveSave(this.store, save));
    else {
      // The admin never shows on the ladder or in the cloud (doc 47); a pilot that was shared leaves the ladder.
      const was = p.save.ladder;
      if (was?.share) void deletePilot(was.id, was.secret);
      this.commit(updateActiveSave(this.store, adminStored(save)));
    }
    this.sync();
  }

  /** The device's country for the ladder flag (doc 28): its time zone, else its language region. */
  private localCountry(): string | null {
    return deviceCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages ?? [navigator.language]);
  }

  /** The ladder entry and the cloud save may have changed (docs 28, 34). */
  private sync(): void {
    this.ladder.poke();
    this.cloud.poke();
  }

  /** The active pilot's whole save for the cloud, while it is shown on the ladder (doc 34). */
  private cloudUpload(): CloudUpload | null {
    const p = activeProfile(this.store);
    const link = p?.save.ladder;
    return p && link?.share && !isAdminPilot(p) ? { id: link.id, secret: link.secret, save: cloudCopy(p.save) } : null;
  }

  /** What the active pilot reports to the online ladder; null while not shared (doc 28). */
  private ladderSubmission(): Submission | null {
    const p = activeProfile(this.store);
    const link = p?.save.ladder;
    if (!p || !link?.share || isAdminPilot(p)) return null;
    const avatar = ladderAvatar(p.avatar, p.save.look);
    return { id: link.id, secret: link.secret, callsign: p.callsign, avatar, country: link.country, stats: pilotStats(p.save) };
  }

  setSettings(next: Settings): void {
    this.audio.setLevels(next);
    setLang(next.lang);
    this.input.joystick = next.joystick;
    this.commit(updateSettings(this.store, next));
  }

  createProfile(callsign: string, avatar: AvatarId): CreateResult {
    const r = createProfile(this.store, callsign, avatar, Date.now(), newProfileId());
    if (r.ok) {
      this.commit(r.store);
      requestPersistence();
      if (this.profile && isAdminPilot(this.profile)) this.setSave(this.save); // stores the admin's full purse
    }
    return r;
  }

  importProfile(profile: Profile): ImportResult {
    const r = importProfile(this.store, profile, Date.now());
    if (r.ok) {
      this.commit(r.store);
      requestPersistence();
      this.sync();
    }
    return r;
  }

  /** A pilot loaded from the cloud (doc 34): replaces the one with the same ladder entry, else joins; becomes active. */
  loadCloudPilot(match: PilotMatch, save: SaveData): ImportResult {
    return this.importProfile(cloudProfile(match, save, this.store.profiles, newProfileId(), Date.now()));
  }

  selectProfile(id: string): void {
    this.commit(selectProfile(this.store, id, Date.now()));
    const save = activeProfile(this.store)?.save;
    // An entry catches up as soon as its pilot is picked: its avatar, and a flag it has none of yet (doc 28).
    if (save?.ladder?.country === null) this.setSave(save); // setSave pokes the ladder too
    else this.sync();
  }

  deleteProfile(id: string): void {
    this.commit(deleteProfile(this.store, id));
  }

  setRookie(profileId: string, on: boolean): void {
    this.commit(setProfileRookie(this.store, profileId, on));
  }

  go(route: Route): void {
    this.kit = routeKit(route, this.kit, this.home);
    this.scenes.go(createScene(this, route));
  }

  toggleMute(): void {
    this.setSettings(toggleAllSound(this.settings));
  }
}


function boot(): void {
  const canvas = document.getElementById('game');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('missing #game canvas');
  const screen = new Screen(canvas);
  const input = new Input(canvas, () => screen.vp);
  const scenes = new SceneManager(() => input.clearPressed());
  const game = new Game(input, scenes, { host: document.body, viewport: () => screen.vp });
  input.onGesture(() => game.audio.wake()); // every press: start, resume or rebuild the sound (doc 01, B1)
  window.addEventListener('resize', () => screen.resize());
  window.addEventListener('blur', () => scenes.blur());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) scenes.blur();
  });
  canvas.focus();
  preloadPortraits(); // the owner's portrait images (doc 33)
  game.go({ to: 'title' });
  const lab = import.meta.env.DEV ? new URLSearchParams(location.search).get('lab') : null;
  if (lab === 'rts') {
    // The Ground Command look test (doc 122): dev only, its scene and art load in a chunk of their own.
    void import('./scenes/rts/look-test').then((m) => scenes.go(new m.LookTestScene(game), true));
  }
  if (lab === 'rts-match') {
    // The Ground Command skirmish (docs 127, 154, 165): dev only until the campaign goes live; `&map=saltpan` plays the
    // Stewards' salt pan, else the dunes and its Warpacks; `&family=swarm|warpack|steward|hewer` sets the enemy family.
    void import('./scenes/rts/match-scene').then((m) => scenes.go(m.matchFromQuery(game, location.search), true));
  }
  if (lab === 'rts-mission') {
    // A COMMAND mission straight away (doc 176): `&mission=c1m3`, mission 1 when none or unknown.
    const id = new URLSearchParams(location.search).get('mission');
    void import('./data/rts/missions').then((m) => game.go({ to: 'commandMission', mission: m.MISSION_IDS.find((x) => x === id) ?? 'c1m1' }));
  }
  const update = (dt: number): void => {
    input.tick();
    game.time += dt;
    if (input.pressed('mute')) game.toggleMute();
    scenes.update(dt);
  };
  const render = (): void => {
    const ctx = screen.begin();
    scenes.render(ctx);
    screen.end();
    game.audio.tick(performance.now() / 1000, !document.hidden);
    game.music.tick();
  };
  startLoop({ update, render });
  if (import.meta.env.DEV) installDebugHook(game, scenes, update, render);
}

/** Dev-only test hook (stripped from production builds): step frames and jump between scenes. */
function installDebugHook(game: Game, scenes: SceneManager, update: (dt: number) => void, render: () => void): void {
  Object.assign(window, {
    __toprun: {
      game,
      scene: () => scenes.scene,
      step(frames = 1): void {
        for (let i = 0; i < frames; i++) update(1 / 60);
        render();
      },
      go(route: Route): void {
        game.go(route);
      },
    },
  });
}

boot();
