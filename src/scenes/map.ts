import { formatMoney } from '../core/math';
import type { Scene } from '../core/scene';
import { campaignMissions, missionById } from '../data/missions';
import { PLANES } from '../data/planes';
import { THEATERS } from '../data/theaters';
import { enemyName, missionBriefing, missionName, objectiveText, theaterName } from '../i18n/content';
import { t } from '../i18n/i18n';
import type { CampaignId, MissionDef } from '../data/types';
import { SECONDARIES } from '../data/weapons';
import { doubleFirepower, jetGunLevel } from '../game/firepower';
import { fieldNo, isFieldWorld, type WorldId } from '../game/field-worlds';
import { introDue } from '../game/intro';
import { kitOf } from '../game/kit';
import { shipStats } from '../game/ship';
import { payScale } from '../game/map-two';
import { campaignComplete, campaignStars, isCleared, isUnlocked, nextMission, nextMissionOn } from '../game/progress';
import type { GameContext } from '../game/state';
import { COLORS, paragraph, text } from '../render/text';
import { drawButton, drawPanel, hit, type Button } from '../ui/widgets';
import type { UiKey } from '../i18n/ui-en';
import { GLOBE } from './map-globe';
import { drawMapBase, drawNode, drawRoute } from './map-render';
import { drawMapTop, MENU_BTN, WorldPicker } from './map-top';

const PANEL = { x: 882, y: 76, w: 378, h: 628 };
/** Threat triangles: red on map 1, violet on map 2 (doc 35), orange on map 3 (doc 48). */
const THREAT_COLOR: Readonly<Record<CampaignId, string>> = { 1: COLORS.red, 2: '#c27bff', 3: '#ff8a3d', 4: '#5ff0e0', 5: '#7fb4ff', 6: '#c8ff6a', 7: '#ffcf5a' };
/** The briefing's craft line by map (docs 49, 66); map 5 shows the ship instead (doc 74). */
const YOUR: Readonly<Record<CampaignId, UiKey>> = {
  1: 'map.yourJet', 2: 'map.yourJet', 3: 'map.yourHeli', 4: 'map.yourSub', 5: 'map.yourShip', 6: 'map.yourMech', 7: 'map.yourTank',
};

export class MapScene implements Scene {
  private t = 0;
  private selected: MissionDef;
  private buttons: Button[] = [];
  private readonly picker: WorldPicker;

  constructor(private readonly game: GameContext, select?: string) {
    this.picker = new WorldPicker(game);
    this.selected = (select ? missionById(select) : undefined) ?? nextMission(game.save);
    game.setKit(kitOf(this.campaign)); // map 3 shows the helicopters' kit (doc 49)
    game.setHome(this.campaign); // the base wears this map's look (doc 73)
  }

  /** The map on screen: the selected mission's (doc 35). */
  private get campaign(): CampaignId {
    return this.selected.campaign;
  }

  private get missions(): readonly MissionDef[] {
    return campaignMissions(this.campaign);
  }

  /** Switches to an open world: another flown one here, the Ground Command's on their own map (doc 253). */
  private showWorld(w: WorldId): void {
    if (isFieldWorld(w)) return this.game.go({ to: 'command', world: fieldNo(w) });
    if (w !== this.campaign) this.selected = nextMissionOn(this.game.save, w);
    this.game.setKit(kitOf(w));
    this.game.setHome(w);
  }

  enter(): void {
    this.game.music.play('menu');
  }

  private layoutButtons(): void {
    const open = isUnlocked(this.game.save, this.selected);
    const y = PANEL.y + PANEL.h - 64;
    this.buttons = [
      { id: 'launch', label: t('map.launch'), x: PANEL.x + 16, y, w: 118, h: 48, primary: true, enabled: open, hint: 'ENTER' },
      { id: 'hangar', label: t('map.hangar'), x: PANEL.x + 142, y, w: 130, h: 48, hint: 'L' },
      { id: 'base', label: t('map.base'), x: PANEL.x + 280, y, w: 82, h: 48, hint: 'B' },
    ];
  }

  /** The first time the map shows a world, its welcome film plays — the first world's only for a new pilot (doc 97). */
  private welcome(): boolean {
    if (!introDue(this.game.save, this.campaign)) return false;
    this.game.go({ to: 'intro', world: this.campaign, then: { to: 'map', select: this.selected.id } });
    return true;
  }

  update(dt: number): void {
    if (this.welcome()) return;
    this.t += dt;
    this.picker.step(dt);
    const input = this.game.input;
    this.layoutButtons();
    if (this.picker.open) {
      const w = this.picker.input(this.campaign);
      return w === null ? undefined : this.showWorld(w);
    }
    if (input.pressed('left') || input.pressed('up')) this.step(-1);
    if (input.pressed('right') || input.pressed('down')) this.step(1);
    for (const tap of input.taps) {
      const b = this.buttons.find((x) => x.enabled !== false && hit(tap, x));
      if (b) return this.activate(b.id);
      if (hit(tap, MENU_BTN)) return this.activate('title');
      if (hit(tap, GLOBE)) return this.picker.toggle(this.campaign);
      const node = this.missions.find((m) => Math.hypot(tap.x - m.map.x, tap.y - m.map.y) < 22);
      if (node) this.select(node);
    }
    if (input.pressed('confirm')) this.activate('launch');
    if (input.pressed('hangar')) this.activate('hangar');
    if (input.pressed('base')) this.activate('base');
    if (input.pressed('globe')) this.picker.toggle(this.campaign);
    if (input.pressed('back')) this.activate('title');
  }

  private step(d: number): void {
    const list = this.missions;
    const m = list[list.indexOf(this.selected) + d];
    if (m && isUnlocked(this.game.save, m)) this.select(m);
  }

  private select(m: MissionDef): void {
    if (m.id === this.selected.id) return;
    this.selected = m;
    this.game.audio.play('uiMove');
  }

  private activate(id: string): void {
    if (id === 'launch') {
      if (!isUnlocked(this.game.save, this.selected)) {
        this.game.audio.play('denied');
        return;
      }
      this.game.audio.play('uiSelect');
      this.game.go({ to: 'takeoff', mission: this.selected });
    } else if (id === 'hangar') {
      this.game.audio.play('uiSelect');
      this.game.go({ to: 'hangar' });
    } else if (id === 'base') {
      this.game.audio.play('uiSelect');
      this.game.go({ to: 'base' });
    } else if (id === 'title') {
      this.game.audio.play('uiBack');
      this.game.go({ to: 'title' });
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#071019';
    ctx.fillRect(0, 0, 1280, 720);
    drawMapBase(ctx, this.campaign);
    drawRoute(ctx, this.game.save, this.t, this.campaign);
    for (const m of this.missions) drawNode(ctx, m, this.game.save, m.id === this.selected.id, this.t);
    this.renderTopBar(ctx);
    this.renderBriefing(ctx);
    this.picker.drawChips(ctx, this.campaign);
  }

  private renderTopBar(ctx: CanvasRenderingContext2D): void {
    const [s, c] = [this.game.save, this.campaign];
    const done = this.missions.filter((m) => isCleared(s, m)).length;
    const progress = t('map.progress', { done, of: 30, stars: campaignStars(s, c), max: 90 });
    drawMapTop(ctx, this.game, { world: c, progress, won: campaignComplete(s, c) }, this.picker, this.t);
  }

  private renderBriefing(ctx: CanvasRenderingContext2D): void {
    const m = this.selected;
    const s = this.game.save;
    const th = THEATERS[m.theater];
    const x = PANEL.x + 20;
    drawPanel(ctx, PANEL);
    text(ctx, t('map.missionHeader', { n: String(m.number).padStart(2, '0'), theater: theaterName(m.theater).toUpperCase() }), x, PANEL.y + 32, { size: 12, color: th.palette.accent, letterSpacing: 1.5 });
    text(ctx, missionName(m).toUpperCase(), x, PANEL.y + 66, { size: 26, display: true, italic: true, maxWidth: PANEL.w - 40 });
    text(ctx, objectiveText(m.objective), x, PANEL.y + 96, { size: 15, color: COLORS.gold, maxWidth: PANEL.w - 40 });
    const threat = Math.ceil((((m.number - 1) % 30) + 1) / 6); // 1–5 on each map (docs 35, 48)
    text(ctx, t('map.threat'), x, PANEL.y + 128, { size: 11, color: COLORS.dim, letterSpacing: 1.5 });
    text(ctx, '▲'.repeat(threat) + '△'.repeat(5 - threat), x + 70, PANEL.y + 129, { size: 14, color: THREAT_COLOR[m.campaign] });
    const cleared = isCleared(s, m);
    text(ctx, t('map.reward'), x + 180, PANEL.y + 128, { size: 11, color: COLORS.dim, letterSpacing: 1.5 });
    const reward = Math.round(m.reward * payScale(m.number)); // what the mission pays, map scale included (docs 43, 48)
    text(ctx, formatMoney(cleared ? reward * 0.5 : reward) + (cleared ? `  ${t('map.replay')}` : ''), x + 244, PANEL.y + 129, { size: 14, color: COLORS.green, maxWidth: PANEL.w - 264 });
    const h = paragraph(ctx, missionBriefing(m), x, PANEL.y + 164, PANEL.w - 40, { size: 15, color: COLORS.ink, type: true });
    let y = PANEL.y + 182 + h;
    text(ctx, t('map.contacts'), x, y, { size: 11, color: COLORS.dim, letterSpacing: 1.5 });
    paragraph(ctx, m.pool.map((k) => enemyName(k)).join('  ·  '), x, y + 22, PANEL.w - 40, { size: 13, color: COLORS.cyan });
    y += 76;
    this.renderLoadout(ctx, x, y);
    if (!isUnlocked(s, m)) text(ctx, t('map.locked'), x, PANEL.y + PANEL.h - 82, { size: 13, color: COLORS.red });
    else if (cleared) text(ctx, `${t('map.best')}  ${'★'.repeat(s.progress[m.id]?.stars ?? 0)}`, x, PANEL.y + PANEL.h - 82, { size: 14, color: COLORS.gold });
    for (const b of this.buttons) drawButton(ctx, b, b.id === 'launch' && b.enabled !== false, this.t);
  }

  private renderLoadout(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const s = this.game.save;
    if (this.campaign === 5) return this.renderShip(ctx, x, y);
    const weapons = s.loadout[s.selectedPlane].map((id) => (id ? SECONDARIES[id].short : '—')).join(' / ');
    text(ctx, t(YOUR[this.campaign]), x, y, { size: 11, color: COLORS.dim, letterSpacing: 1.5 });
    const level = s.gun2Level > 0 && doubleFirepower(s.selectedPlane) ? `${jetGunLevel(s.selectedPlane, s.gunLevel)} + ${s.gun2Level}` : String(jetGunLevel(s.selectedPlane, s.gunLevel));
    text(ctx, t('map.gunLevel', { plane: PLANES[s.selectedPlane].name, level }), x, y + 22, { size: 15, color: COLORS.ink, maxWidth: PANEL.w - 40 });
    text(ctx, weapons, x, y + 44, { size: 13, color: COLORS.dim, maxWidth: PANEL.w - 40 });
    this.renderTag(ctx, x, y);
  }

  /** Map 5 (docs 56, 74): the spacecraft — modules, hull, laser level. */
  private renderShip(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const s = this.game.save;
    const st = shipStats(s.ship);
    text(ctx, t('map.yourShip'), x, y, { size: 11, color: COLORS.dim, letterSpacing: 1.5 });
    text(ctx, t('map.shipLine', { modules: st.cells.length, hull: st.hull, level: s.ship.laserLevel }), x, y + 22, { size: 15, color: COLORS.ink, maxWidth: PANEL.w - 40 });
    this.renderTag(ctx, x, y);
  }

  private renderTag(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const s = this.game.save;
    // Challenge level / Rookie (doc 38), small under the jet.
    const tag = s.rookie ? t('pilots.rookie') : s.challenge.level > 0 ? t('map.challenge', { level: s.challenge.level }) : '';
    if (tag) text(ctx, tag, x, y + 70, { size: 13, display: true, color: s.rookie ? COLORS.green : COLORS.gold });
  }
}
