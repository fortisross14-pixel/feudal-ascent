import type { GameState } from '../types/game';
import townsData from '../data/towns.json';
import { deathChanceForAge } from '../state/gameState';

interface Props {
  state: GameState;
  endYear: () => void;
  resetGame: () => void;
}

export function PersonalScreen({ state, endYear, resetGame }: Props) {
  const c = state.character;
  const town = (townsData as Record<string, any>)[state.currentTownId];
  const inventoryEntries = Object.entries(c.inventory).filter(([, q]) => q > 0);
  const deathPct = deathChanceForAge(c.age);

  if (state.gameOver) {
    return (
      <div className="screen game-over">
        <h2>Dynasty Ended</h2>
        <p>{state.gameOverReason}</p>
        <p>Your line survived {c.generation} generation{c.generation === 1 ? '' : 's'} and reached year {state.year}.</p>
        <button onClick={() => { if (confirm('Start a new dynasty?')) resetGame(); }}>New Dynasty</button>
      </div>
    );
  }

  return (
    <div className="screen">
      <h2>{c.name} {c.inRegency && <span className="warning">(in regency)</span>}</h2>
      <p>
        <strong>Generation:</strong> {c.generation} · <strong>Age:</strong> {c.age} ·{' '}
        <strong>Gender:</strong> {c.gender} · <strong>Year:</strong> {state.year} ·{' '}
        <strong>Actions left:</strong> {state.actionsRemaining}/6
      </p>
      <p><strong>Money:</strong> ${c.money}</p>
      <p><strong>Location:</strong> {town.name} ({town.type}, {town.terrain})</p>
      {deathPct > 0 && (
        <p className="warning">Death-of-old-age risk this year-end: {deathPct}%</p>
      )}
      {c.inRegency && (
        <p className="warning">
          You're under {16} and ruling through a regent. Personal actions are disabled until you come of age. Income, upkeep, and trader trips continue.
        </p>
      )}

      <h3>Stats</h3>
      <ul>
        <li>Strength: {c.stats.strength}</li>
        <li>Intelligence: {c.stats.intelligence}</li>
        <li>Craftsmanship: {c.stats.craftsmanship}</li>
        <li>Combat: {c.stats.combat}</li>
        <li>Leadership: {c.stats.leadership}</li>
      </ul>

      <h3>Family</h3>
      <p>
        <strong>Spouse:</strong>{' '}
        {c.spouse ? `${c.spouse.name} (${c.spouse.rank}${!c.spouse.alive ? ', widowed' : ''})` : 'Unmarried'}
      </p>
      <p><strong>Children:</strong> {c.children.length}</p>
      {c.children.length > 0 && (
        <ul>
          {c.children.map(child => (
            <li key={child.id}>
              {child.name} ({child.gender}, age {child.age}) — STR {child.stats.strength}, INT {child.stats.intelligence}, CRA {child.stats.craftsmanship}, COM {child.stats.combat}, LEA {child.stats.leadership}
            </li>
          ))}
        </ul>
      )}

      <h3>Inventory</h3>
      {inventoryEntries.length === 0 ? (
        <p>Empty.</p>
      ) : (
        <ul>
          {inventoryEntries.map(([g, q]) => (
            <li key={g}>{g}: {q}</li>
          ))}
        </ul>
      )}

      <h3>Ongoing Tasks</h3>
      {state.pendingTasks.length === 0 ? (
        <p>None.</p>
      ) : (
        <ul>
          {state.pendingTasks.map(t => (
            <li key={t.id}>
              {t.description} — {t.turnsLeft} turn{t.turnsLeft !== 1 ? 's' : ''} left
            </li>
          ))}
        </ul>
      )}

      <h3>Log</h3>
      <div className="log">
        {state.log.slice(0, 30).map((entry, i) => (
          <div key={i}>{entry}</div>
        ))}
      </div>

      <hr />
      <button onClick={endYear}>End Year (advance)</button>
      &nbsp;
      <button
        onClick={() => {
          if (confirm('Reset all progress?')) resetGame();
        }}
      >
        Reset Game
      </button>
    </div>
  );
}
