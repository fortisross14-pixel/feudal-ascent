import { useState } from 'react';
import { useGame } from './state/gameState';
import { PersonalScreen } from './components/PersonalScreen';
import { JobsScreen } from './components/JobsScreen';
import { BuildingsScreen } from './components/BuildingsScreen';
import { MarketScreen } from './components/MarketScreen';
import { TrainingScreen } from './components/TrainingScreen';
import { FamilyScreen } from './components/FamilyScreen';
import townsData from './data/towns.json';
import './styles.css';

type Tab = 'personal' | 'jobs' | 'training' | 'family' | 'buildings' | 'market';

export default function App() {
  const game = useGame();
  const [tab, setTab] = useState<Tab>('personal');
  const town = (townsData as Record<string, any>)[game.state.currentTownId];

  return (
    <div className="app">
      <header>
        <h1>Feudal Ascent</h1>
        <div className="status">
          Year {game.state.year} · Gen {game.state.character.generation} ·{' '}
          {game.state.character.name} (age {game.state.character.age}) · $
          {game.state.character.money} · Actions: {game.state.actionsRemaining}/6 · {town.name}
          {game.state.character.inRegency && ' · REGENCY'}
          {game.state.gameOver && ' · GAME OVER'}
        </div>
      </header>
      <nav>
        <button className={tab === 'personal' ? 'active' : ''} onClick={() => setTab('personal')}>
          Personal
        </button>
        <button className={tab === 'jobs' ? 'active' : ''} onClick={() => setTab('jobs')}>
          Jobs
        </button>
        <button className={tab === 'training' ? 'active' : ''} onClick={() => setTab('training')}>
          Training
        </button>
        <button className={tab === 'family' ? 'active' : ''} onClick={() => setTab('family')}>
          Family
        </button>
        <button className={tab === 'buildings' ? 'active' : ''} onClick={() => setTab('buildings')}>
          Buildings
        </button>
        <button className={tab === 'market' ? 'active' : ''} onClick={() => setTab('market')}>
          Market
        </button>
      </nav>
      <main>
        {tab === 'personal' && (
          <PersonalScreen
            state={game.state}
            endYear={game.endYear}
            resetGame={game.resetGame}
          />
        )}
        {tab === 'jobs' && (
          <JobsScreen
            state={game.state}
            earnMoney={game.earnMoney}
            spendActionWithRisk={game.spendActionWithRisk}
          />
        )}
        {tab === 'training' && (
          <TrainingScreen
            state={game.state}
            trainStat={game.trainStat}
            tutorCost={game.helpers.tutorCost}
          />
        )}
        {tab === 'family' && (
          <FamilyScreen
            state={game.state}
            courtLocal={game.courtLocal}
            giftWoman={game.giftWoman}
            dinnerWoman={game.dinnerWoman}
            proposeMarriage={game.proposeMarriage}
            tryForChild={game.tryForChild}
            educateChild={game.educateChild}
            childTutorCost={game.helpers.childTutorCost}
          />
        )}
        {tab === 'buildings' && (
          <BuildingsScreen
            state={game.state}
            startBuild={game.startBuild}
            startExpand={game.startExpand}
            hireWorker={game.hireWorker}
            fireWorker={game.fireWorker}
          />
        )}
        {tab === 'market' && (
          <MarketScreen
            state={game.state}
            sellLocal={game.sellLocal}
            openTradeCompany={game.openTradeCompany}
            hireTrader={game.hireTrader}
            fireTrader={game.fireTrader}
            sendTraderTrip={game.sendTraderTrip}
            sendSelfTrip={game.sendSelfTrip}
          />
        )}
      </main>
    </div>
  );
}
