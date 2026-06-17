import { useState } from 'react';
import familyData from '../data/family.json';
import type { GameState, StatName } from '../types/game';
import { hasOngoingPersonalTask } from '../state/gameState';

const family = familyData as any;

interface Props {
  state: GameState;
  trainStat: (stat: StatName, useTutor: boolean) => void;
  tutorCost: (currentStat: number) => number;
}

const STATS: { id: StatName; label: string }[] = [
  { id: 'strength', label: 'Strength' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'craftsmanship', label: 'Craftsmanship' },
  { id: 'combat', label: 'Combat' },
  { id: 'leadership', label: 'Leadership' },
];

export function TrainingScreen({ state, trainStat, tutorCost }: Props) {
  const [pending, setPending] = useState<StatName | null>(null);
  const blocked = hasOngoingPersonalTask(state) || state.character.inRegency;
  const noActions = state.actionsRemaining < 1;

  if (pending) {
    const current = state.character.stats[pending];
    const cost = tutorCost(current);
    const tutorLabel = family.training.tutor.tutorNames[pending];
    return (
      <div className="screen">
        <h2>Train {pending}</h2>
        <p>Current level: {current}</p>
        <p>Choose your training method:</p>

        <div className="building-card">
          <h4>Train on your own</h4>
          <p>Free. {family.training.self.successChancePercent}% chance to gain +1 {pending}.</p>
          <button
            disabled={blocked || noActions}
            onClick={() => {
              trainStat(pending, false);
              setPending(null);
            }}
          >
            Self-train (1 action)
          </button>
        </div>

        <div className="building-card">
          <h4>Hire a {tutorLabel}</h4>
          <p>Cost: ${cost}. {family.training.tutor.successChancePercent}% chance to gain +1 {pending}.</p>
          <button
            disabled={blocked || noActions || state.character.money < cost}
            onClick={() => {
              trainStat(pending, true);
              setPending(null);
            }}
          >
            Hire tutor (1 action, ${cost})
          </button>
        </div>

        <button onClick={() => setPending(null)}>Back</button>
      </div>
    );
  }

  return (
    <div className="screen">
      <h2>Training</h2>
      {state.character.inRegency && (
        <p className="warning">In regency; you cannot train until you come of age.</p>
      )}
      {!state.character.inRegency && hasOngoingPersonalTask(state) && (
        <p className="warning">You're occupied with a personal task.</p>
      )}
      <p>Pick a stat to train. Each attempt costs 1 personal action.</p>
      <div>
        {STATS.map(s => {
          const current = state.character.stats[s.id];
          const maxed = current >= family.training.maxStat;
          return (
            <div key={s.id} className="building-card">
              <h4>{s.label} — Level {current}{maxed && ' (max)'}</h4>
              <p>
                Self-train: {family.training.self.successChancePercent}% success ·{' '}
                Tutor: ${tutorCost(current)}, {family.training.tutor.successChancePercent}% success
              </p>
              <button
                disabled={blocked || noActions || maxed}
                onClick={() => setPending(s.id)}
              >
                Train {s.label}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
