import { useState } from 'react';
import familyData from '../data/family.json';
import type { GameState, StatName, CourtedWoman, Child } from '../types/game';
import { hasOngoingPersonalTask } from '../state/gameState';

const family = familyData as any;

interface Props {
  state: GameState;
  courtLocal: () => void;
  giftWoman: (id: string) => void;
  dinnerWoman: (id: string) => void;
  proposeMarriage: (id: string) => void;
  tryForChild: () => void;
  educateChild: (childId: string, stat: StatName, useTutor: boolean) => void;
  childTutorCost: (currentStat: number) => number;
}

const STATS: { id: StatName; label: string }[] = [
  { id: 'strength', label: 'STR' },
  { id: 'intelligence', label: 'INT' },
  { id: 'craftsmanship', label: 'CRA' },
  { id: 'combat', label: 'COM' },
  { id: 'leadership', label: 'LEA' },
];

export function FamilyScreen(props: Props) {
  const {
    state,
    courtLocal,
    giftWoman,
    dinnerWoman,
    proposeMarriage,
    tryForChild,
    educateChild,
    childTutorCost,
  } = props;
  const c = state.character;
  const blocked = hasOngoingPersonalTask(state) || c.inRegency;
  const noActions = state.actionsRemaining < 1;

  return (
    <div className="screen">
      <h2>Family</h2>

      {c.inRegency && (
        <p className="warning">You are in regency. No personal actions until you come of age.</p>
      )}

      <h3>Spouse</h3>
      {c.spouse ? (
        <div className="building-card">
          <h4>
            {c.spouse.name} ({family.courting.rankProfiles[c.spouse.rank].label}){' '}
            {!c.spouse.alive && <span className="warning">(widow)</span>}
          </h4>
          <p>
            Brought stats — STR {c.spouse.stats.strength}, INT {c.spouse.stats.intelligence}, CRA{' '}
            {c.spouse.stats.craftsmanship}, COM {c.spouse.stats.combat}, LEA{' '}
            {c.spouse.stats.leadership}
          </p>
          {c.spouse.alive && (
            <button
              disabled={blocked || noActions}
              onClick={tryForChild}
            >
              Try for a Child (1 action)
            </button>
          )}
        </div>
      ) : (
        <p>Unmarried.</p>
      )}

      {!c.spouse && (
        <>
          <h3>Courting</h3>
          <p>
            Court a local to add a potential bride to your pool. Then court her with gifts and dinners. Two interactions and a relationship of at least {family.courting.marriageRelationshipThreshold}/100 unlocks marriage.
          </p>
          <button
            disabled={blocked || noActions || c.courtingPool.length >= family.courting.poolMax}
            onClick={courtLocal}
          >
            Court a Local (1 action)
          </button>
          {c.courtingPool.length === 0 ? (
            <p>No women in your pool yet.</p>
          ) : (
            c.courtingPool.map(w => (
              <WomanCard
                key={w.id}
                woman={w}
                blocked={blocked}
                noActions={noActions}
                money={c.money}
                giftWoman={giftWoman}
                dinnerWoman={dinnerWoman}
                proposeMarriage={proposeMarriage}
              />
            ))
          )}
        </>
      )}

      <h3>Children ({c.children.length})</h3>
      {c.children.length === 0 ? (
        <p>No children yet.</p>
      ) : (
        c.children.map(ch => (
          <ChildCard
            key={ch.id}
            child={ch}
            blocked={blocked}
            noActions={noActions}
            money={c.money}
            educateChild={educateChild}
            childTutorCost={childTutorCost}
          />
        ))
      )}
    </div>
  );
}

function WomanCard({
  woman,
  blocked,
  noActions,
  money,
  giftWoman,
  dinnerWoman,
  proposeMarriage,
}: {
  woman: CourtedWoman;
  blocked: boolean;
  noActions: boolean;
  money: number;
  giftWoman: (id: string) => void;
  dinnerWoman: (id: string) => void;
  proposeMarriage: (id: string) => void;
}) {
  const profile = family.courting.rankProfiles[woman.rank];
  const canPropose =
    woman.interactions >= family.courting.marriageInteractionThreshold &&
    woman.relationship >= family.courting.marriageRelationshipThreshold;
  const totalStats =
    woman.stats.strength +
    woman.stats.intelligence +
    woman.stats.craftsmanship +
    woman.stats.combat +
    woman.stats.leadership;
  return (
    <div className="building-card">
      <h4>{woman.name} — {profile.label}</h4>
      <p>
        Dowry: ${woman.dowry} · Stats total: {totalStats} (STR {woman.stats.strength}, INT{' '}
        {woman.stats.intelligence}, CRA {woman.stats.craftsmanship}, COM {woman.stats.combat}, LEA{' '}
        {woman.stats.leadership})
      </p>
      <p>
        Relationship: {woman.relationship}/100 · Interactions: {woman.interactions}
      </p>
      <button
        disabled={blocked || noActions || money < profile.giftCost}
        onClick={() => giftWoman(woman.id)}
      >
        Give Gift (${profile.giftCost}, 1 action)
      </button>
      <button
        disabled={blocked || noActions || money < profile.dinnerCost}
        onClick={() => dinnerWoman(woman.id)}
      >
        Take to Dinner (${profile.dinnerCost}, 1 action)
      </button>
      <button
        disabled={blocked || noActions || !canPropose}
        onClick={() => proposeMarriage(woman.id)}
      >
        Propose Marriage (1 action){!canPropose && ` — need ≥2 interactions & ≥${family.courting.marriageRelationshipThreshold} relationship`}
      </button>
    </div>
  );
}

function ChildCard({
  child,
  blocked,
  noActions,
  money,
  educateChild,
  childTutorCost,
}: {
  child: Child;
  blocked: boolean;
  noActions: boolean;
  money: number;
  educateChild: (childId: string, stat: StatName, useTutor: boolean) => void;
  childTutorCost: (currentStat: number) => number;
}) {
  const [pending, setPending] = useState<StatName | null>(null);
  const adult = child.age >= family.children.comeOfAge;

  if (pending && !adult) {
    const current = child.stats[pending];
    const cost = childTutorCost(current);
    return (
      <div className="building-card">
        <h4>Educate {child.name} — {pending}</h4>
        <p>Current: {current}</p>
        <button
          disabled={blocked || noActions}
          onClick={() => {
            educateChild(child.id, pending, false);
            setPending(null);
          }}
        >
          Teach yourself (free, {family.children.childEducationSelfSuccessPercent}%)
        </button>
        <button
          disabled={blocked || noActions || money < cost}
          onClick={() => {
            educateChild(child.id, pending, true);
            setPending(null);
          }}
        >
          Hire tutor (${cost}, {family.children.childEducationTutorSuccessPercent}%)
        </button>
        <button onClick={() => setPending(null)}>Back</button>
      </div>
    );
  }

  return (
    <div className="building-card">
      <h4>
        {child.name} ({child.gender}, age {child.age}){adult && ' — Of Age'}
      </h4>
      <p>
        STR {child.stats.strength}, INT {child.stats.intelligence}, CRA {child.stats.craftsmanship},
        COM {child.stats.combat}, LEA {child.stats.leadership}
      </p>
      <p>Times educated: {child.educationCount}</p>
      {!adult && (
        <div>
          <p>Educate in:</p>
          {STATS.map(s => (
            <button
              key={s.id}
              disabled={
                blocked ||
                noActions ||
                child.stats[s.id] >= family.children.maxChildStat
              }
              onClick={() => setPending(s.id)}
            >
              {s.label} ({child.stats[s.id]})
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
