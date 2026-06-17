import buildingsData from '../data/buildings.json';
import jobsData from '../data/jobs.json';
import townsData from '../data/towns.json';
import type { GameState, BuildingDef, JobDef } from '../types/game';
import { hasOngoingPersonalTask } from '../state/gameState';

interface Props {
  state: GameState;
  startBuild: (type: string) => void;
  startExpand: (id: string) => void;
  hireWorker: (id: string) => void;
  fireWorker: (id: string) => void;
}

export function BuildingsScreen({
  state,
  startBuild,
  startExpand,
  hireWorker,
  fireWorker,
}: Props) {
  const allBuildings = buildingsData as Record<string, BuildingDef>;
  const allJobs = jobsData as Record<string, JobDef>;
  const town = (townsData as Record<string, any>)[state.currentTownId];
  const blocked = hasOngoingPersonalTask(state) || state.character.inRegency;
  const noActions = state.actionsRemaining < 1;

  const availableToBuild = Object.entries(allBuildings).filter(
    ([, def]) =>
      def.townTypes.includes(town.type) && def.terrains.includes(town.terrain)
  );

  return (
    <div className="screen">
      <h2>Buildings</h2>
      {state.character.inRegency && (
        <p className="warning">In regency. Hiring/firing workers still allowed; no new construction.</p>
      )}
      {!state.character.inRegency && hasOngoingPersonalTask(state) && (
        <p className="warning">You're occupied. Hiring/firing workers still allowed.</p>
      )}

      <h3>Owned</h3>
      {state.character.buildings.length === 0 && <p>You own no buildings yet.</p>}
      {state.character.buildings.map(b => {
        const def = allBuildings[b.buildingType];
        const lvl = def.levels.find(l => l.level === b.level)!;
        const nextLvl = def.levels.find(l => l.level === b.level + 1);
        const projectedOutput = b.workers * lvl.outputPerWorker;
        return (
          <div key={b.id} className="building-card">
            <h4>{def.name} (Lv {b.level})</h4>
            {b.underConstruction && (
              <p><em>Expanding to Lv {b.underConstruction.targetLevel}…</em></p>
            )}
            <p>
              Produces: {def.produces} ({projectedOutput}/turn) — Workers: {b.workers}/
              {lvl.maxHires} — Upkeep: ${lvl.upkeepPerTurn}/turn
            </p>
            <button
              disabled={b.workers >= lvl.maxHires || !!b.underConstruction}
              onClick={() => hireWorker(b.id)}
            >
              Hire
            </button>
            <button disabled={b.workers <= 0} onClick={() => fireWorker(b.id)}>
              Fire
            </button>
            {nextLvl && (
              <button
                disabled={
                  blocked ||
                  noActions ||
                  state.character.money < (nextLvl.expandCost ?? 0) ||
                  !!b.underConstruction
                }
                onClick={() => startExpand(b.id)}
              >
                Expand → Lv {nextLvl.level} (${nextLvl.expandCost}, {nextLvl.expandTurns ?? 2} turns)
              </button>
            )}
          </div>
        );
      })}

      <h3>Available to Build Here</h3>
      {availableToBuild.length === 0 && (
        <p>No buildings can be built in this town's terrain.</p>
      )}
      {availableToBuild.map(([id, def]) => {
        const cost = def.levels[0].buildCost ?? 0;
        const expertJob = def.requiredExpertJob;
        const xp = expertJob ? (state.character.jobExperience[expertJob] || 0) : 0;
        const threshold = expertJob ? (allJobs[expertJob]?.expertThreshold ?? 4) : 0;
        const expertMet = !expertJob || xp >= threshold;
        return (
          <div key={id} className="building-card">
            <h4>{def.name}</h4>
            <p>
              Produces: {def.produces} — Cost: ${cost} — Build time: {def.buildTurns} turns
            </p>
            {expertJob && (
              <p>
                <strong>Requires Expert {allJobs[expertJob]?.name}:</strong>{' '}
                {expertMet ? (
                  <span className="expert-badge">✓ Met</span>
                ) : (
                  <span className="warning">{xp}/{threshold} — work this job more</span>
                )}
              </p>
            )}
            <button
              disabled={blocked || noActions || state.character.money < cost || !expertMet}
              onClick={() => startBuild(id)}
            >
              Start Building
            </button>
          </div>
        );
      })}
    </div>
  );
}
