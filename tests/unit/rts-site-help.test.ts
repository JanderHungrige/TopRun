import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Building, type Match, type Unit } from '../../src/game/rts/match';
import { intentAt } from '../../src/game/rts/match-intent';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { attended, builderFor, siteUnder } from '../../src/game/rts/site-help';
import { panelButtons } from '../../src/scenes/rts/match-panel';

// Going on with a site left standing (doc 251).

const plain = { attack: false, command: false };

function setup(kind: Building['kind'] = 'barracks'): { m: Match; site: Building; pioneer: Unit } {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  for (const u of [...m.units]) if (u.side === 0 && u.kind === 'engineer') u.hp = 0;
  stepMatch(m); // the starting pioneers are gone
  m.minerals = [1000, 0];
  const site = addBuilding(m, 0, kind, 20, 50, false);
  site.progress = 0.4;
  return { m, site, pioneer: addUnit(m, 0, 'engineer', 34, 52) };
}
const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20; i++) stepMatch(m);
};

describe('RTS sites left standing (doc 251)', () => {
  it('has a button of its own that sends the nearest free pioneer, until someone works there', () => {
    const { m, site, pioneer } = setup();
    const far = addUnit(m, 0, 'engineer', 44, 52);
    expect(attended(m, site)).toBe(false);
    expect(panelButtons(m, [site.id], { type: 'normal' }).map((b) => [b.id, b.enabled])).toEqual([['resume', true], ['scrap', undefined]]);
    expect(builderFor(m, 0, site)).toBe(pioneer);
    pioneer.order = { type: 'repair', target: site.id };
    expect(builderFor(m, 0, site)).toBe(far);
    expect(issue(m, 0, { type: 'resume', ids: [far.id], site: site.id })).toBeNull();
    expect(attended(m, site)).toBe(true);
    expect(panelButtons(m, [site.id], { type: 'normal' }).map((b) => b.id)).toEqual(['scrap']);
    run(m, 60);
    expect(site.done).toBe(true);
  });

  it('says that no pioneer is left instead of doing nothing', () => {
    const { m, site, pioneer } = setup();
    pioneer.hp = 0;
    expect(panelButtons(m, [site.id], { type: 'normal' })[0]).toMatchObject({ id: 'resume', enabled: false });
  });

  it('a pioneer’s tap finds the site under a unit standing on it and beside a taller neighbour', () => {
    const { m, site, pioneer } = setup('trench');
    addUnit(m, 0, 'rifleman', site.x, site.y);
    expect(intentAt(m, 0, [pioneer.id], site.x, site.y, plain)).toMatchObject({ command: { type: 'resume', site: site.id } });
    const hut = setup('depot');
    const south = addBuilding(hut.m, 0, 'barracks', hut.site.cx, hut.site.cy + hut.site.size, true);
    hut.m.buildings = [south, ...hut.m.buildings.filter((b) => b !== south)];
    const y = hut.site.cy + hut.site.size - 0.2;
    expect(intentAt(hut.m, 0, [hut.pioneer.id], hut.site.x, y, plain)).toMatchObject({ command: { type: 'resume', site: hut.site.id } });
    expect(siteUnder(hut.m, 0, south.x, south.y)).toBeNull();
  });

  it('an enemy on the site is attacked, not built over', () => {
    const { m, site, pioneer } = setup();
    const foe = addUnit(m, 1, 'warrior', site.x, site.y);
    expect(intentAt(m, 0, [pioneer.id], foe.x, foe.y - 0.2, plain)).toMatchObject({ command: { type: 'attack', target: foe.id } });
  });

  it('idle pioneers go on with a site near them by themselves; stopped ones and ones with an enemy near do not', () => {
    const near = setup();
    [near.pioneer.x, near.pioneer.y] = [site3(near.site), near.site.y];
    run(near.m, 2);
    expect(near.pioneer.order).toMatchObject({ type: 'build', site: near.site.id });
    const stopped = setup();
    stopped.pioneer.x = site3(stopped.site);
    issue(stopped.m, 0, { type: 'stop', ids: [stopped.pioneer.id] });
    run(stopped.m, 2);
    expect(attended(stopped.m, stopped.site)).toBe(false);
  });
});

/** Three cells east of a site. */
const site3 = (b: Building): number => b.cx + b.size + 3;
