import { useState } from 'react';
import jobsData from '../data/jobs.json';
import townsData from '../data/towns.json';
import type { GameState, JobDef, StatName } from '../types/game';
import { ClickWindow } from './ClickWindow';
import { hasOngoingPersonalTask } from '../state/gameState';

interface Props {
  state: GameState;
  earnMoney: (amount: number) => void;
  spendActionWithRisk: (msg: string | undefined, deathRisk: number, jobId?: string) => void;
}

export function JobsScreen({ state, earnMoney, spendActionWithRisk }: Props) {
  const [activeJob, setActiveJob] = useState<{ id: string; def: JobDef } | null>(null);
  const town = (townsData as Record<string, any>)[state.currentTownId];

  const blocked = hasOngoingPersonalTask(state) || state.character.inRegency;
  const noActions = state.actionsRemaining < 1;

  const availableJobs = Object.entries(jobsData as Record<string, JobDef>).filter(
    ([, def]) =>
      def.requiredTerrains.includes(town.terrain) &&
      def.requiredTownTypes.includes(town.type)
  );

  if (activeJob) {
    const stat = state.character.stats[activeJob.def.primaryStat as StatName];
    return (
      <ClickWindow
        statValue={stat}
        onComplete={earned => {
          earnMoney(earned);
          const risk = activeJob.def.deathRiskPercent ?? 0;
          spendActionWithRisk(
            `Worked as ${activeJob.def.name} and earned $${earned}.`,
            risk,
            activeJob.id
          );
          setActiveJob(null);
        }}
        onCancel={() => setActiveJob(null)}
      />
    );
  }

  return (
    <div className="screen">
      <h2>Jobs in {town.name}</h2>
      {state.character.inRegency && (
        <p className="warning">You're in regency; you can't take jobs until you come of age.</p>
      )}
      {!state.character.inRegency && hasOngoingPersonalTask(state) && (
        <p className="warning">
          You're occupied with a personal task. You can't take a job until it finishes.
        </p>
      )}
      {noActions && !blocked && (
        <p className="warning">No personal actions remaining. End the year to continue.</p>
      )}
      <p>Pick a job. You'll click for 30s. Pay = clicks × your stat. 4× same job → Expert.</p>
      <div className="job-list">
        {availableJobs.map(([id, def]) => {
          const statVal = state.character.stats[def.primaryStat as StatName];
          const xp = state.character.jobExperience[id] || 0;
          const threshold = def.expertThreshold ?? 4;
          const isExpert = xp >= threshold;
          const risk = def.deathRiskPercent ?? 0;
          return (
            <div key={id} className="job-card">
              <h3>
                {def.name} {isExpert && <span className="expert-badge">EXPERT</span>}
              </h3>
              <p>{def.description}</p>
              <p>
                <strong>Stat:</strong> {def.primaryStat} ({statVal}){' '}
                {risk > 0 && <span className="warning">· Death risk: {risk}%</span>}
              </p>
              <p>
                <strong>Experience:</strong> {xp}/{threshold} {isExpert ? '(Expert)' : ''}
              </p>
              <button
                disabled={blocked || noActions}
                onClick={() => setActiveJob({ id, def })}
              >
                Take Job
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
