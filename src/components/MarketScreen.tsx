import { useState } from 'react';
import goodsData from '../data/goods.json';
import townsData from '../data/towns.json';
import tradeData from '../data/trade.json';
import type { GameState, Good, Terrain, TradeTier } from '../types/game';
import { hasOngoingPersonalTask } from '../state/gameState';

interface Props {
  state: GameState;
  sellLocal: (goodId: string, qty: number) => void;
  openTradeCompany: (tier: TradeTier) => void;
  hireTrader: (tier: TradeTier) => void;
  fireTrader: (tier: TradeTier, traderId: string) => void;
  sendTraderTrip: (args: {
    tier: TradeTier;
    traderId: string;
    destinationTownId: string;
    goodId: string;
    quantity: number;
  }) => void;
  sendSelfTrip: (args: {
    tier: TradeTier;
    destinationTownId: string;
    goodId: string;
    quantity: number;
  }) => void;
}

export function MarketScreen(props: Props) {
  const {
    state,
    sellLocal,
    openTradeCompany,
    hireTrader,
    fireTrader,
    sendTraderTrip,
    sendSelfTrip,
  } = props;
  const goods = goodsData as Record<string, Good>;
  const towns = townsData as Record<string, any>;
  const town = towns[state.currentTownId];
  const terrain = town.terrain as Terrain;
  const blocked = hasOngoingPersonalTask(state);
  const noActions = state.actionsRemaining < 1;

  const ownedTiers = state.character.tradeCompanies.map(c => c.tier);

  return (
    <div className="screen">
      <h2>Market — {town.name}</h2>

      <h3>Local Prices ({terrain})</h3>
      <table>
        <thead>
          <tr>
            <th>Good</th>
            <th>Local Price</th>
            <th>You have</th>
            <th>Sell here</th>
          </tr>
        </thead>
        <tbody>
          {town.availableGoods.map((g: string) => {
            const def = goods[g];
            if (!def) return null;
            const local = def.priceByTerrain[terrain] ?? def.basePrice;
            const have = state.character.inventory[g] || 0;
            return (
              <tr key={g}>
                <td>{def.name}</td>
                <td>${local}</td>
                <td>{have}</td>
                <td>
                  <button disabled={have <= 0} onClick={() => sellLocal(g, 1)}>
                    Sell 1
                  </button>
                  <button disabled={have <= 0} onClick={() => sellLocal(g, have)}>
                    Sell All
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3>Trade Companies</h3>
      {(['regional', 'national', 'international'] as TradeTier[]).map(tier => {
        const tierDef = (tradeData.tiers as Record<string, any>)[tier];
        const owned = ownedTiers.includes(tier);
        const requirementMet = !tierDef.requires || ownedTiers.includes(tierDef.requires);

        if (!owned) {
          return (
            <div key={tier} className="building-card">
              <h4>{tierDef.name}</h4>
              <p>{tierDef.description}</p>
              <p>
                Cost: ${tierDef.openCost} — Setup: {tierDef.openTurns} turn(s) — Trip:{' '}
                {tierDef.tripTurns} turns each way — Fee: {tierDef.transportFeePercent}%
              </p>
              {!requirementMet && (
                <p className="warning">Requires {tierDef.requires} company first.</p>
              )}
              <button
                disabled={
                  blocked ||
                  noActions ||
                  !requirementMet ||
                  state.character.money < tierDef.openCost
                }
                onClick={() => openTradeCompany(tier)}
              >
                Open ({tierDef.openTurns} turn{tierDef.openTurns > 1 ? 's' : ''})
              </button>
            </div>
          );
        }

        return (
          <TradeCompanyPanel
            key={tier}
            tier={tier}
            state={state}
            hireTrader={hireTrader}
            fireTrader={fireTrader}
            sendTraderTrip={sendTraderTrip}
            sendSelfTrip={sendSelfTrip}
          />
        );
      })}
    </div>
  );
}

interface PanelProps {
  tier: TradeTier;
  state: GameState;
  hireTrader: (tier: TradeTier) => void;
  fireTrader: (tier: TradeTier, traderId: string) => void;
  sendTraderTrip: (args: {
    tier: TradeTier;
    traderId: string;
    destinationTownId: string;
    goodId: string;
    quantity: number;
  }) => void;
  sendSelfTrip: (args: {
    tier: TradeTier;
    destinationTownId: string;
    goodId: string;
    quantity: number;
  }) => void;
}

function TradeCompanyPanel({
  tier,
  state,
  hireTrader,
  fireTrader,
  sendTraderTrip,
  sendSelfTrip,
}: PanelProps) {
  const tierDef = (tradeData.tiers as Record<string, any>)[tier];
  const company = state.character.tradeCompanies.find(c => c.tier === tier)!;
  const towns = townsData as Record<string, any>;
  const goods = goodsData as Record<string, Good>;
  const currentTown = towns[state.currentTownId];

  const reachable = Object.values(towns).filter((t: any) => {
    if (t.id === state.currentTownId) return false;
    if (tier === 'regional') return t.duchyId === currentTown.duchyId;
    if (tier === 'national') return t.kingdomId === currentTown.kingdomId;
    return true;
  });

  const inventoryGoods = Object.entries(state.character.inventory).filter(([, q]) => q > 0);

  const [selectedTrader, setSelectedTrader] = useState('');
  const [destId, setDestId] = useState((reachable[0] as any)?.id ?? '');
  const [goodId, setGoodId] = useState(inventoryGoods[0]?.[0] ?? '');
  const [qty, setQty] = useState(1);

  const blocked = hasOngoingPersonalTask(state);
  const noActions = state.actionsRemaining < 1;
  const idleTraders = company.traders.filter(t => !t.busy);

  const goodDef = goodId ? goods[goodId] : null;
  const destTown = destId ? towns[destId] : null;
  const destPrice =
    goodDef && destTown ? goodDef.priceByTerrain[destTown.terrain as Terrain] ?? goodDef.basePrice : 0;
  const fee = tierDef.transportFeePercent;
  const projectedNet = goodDef && destTown ? Math.floor(destPrice * qty * (1 - fee / 100)) : 0;
  const projectedSelfNet = goodDef && destTown ? destPrice * qty : 0;

  return (
    <div className="building-card">
      <h4>{tierDef.name}</h4>
      <p>
        Traders: {company.traders.length} (idle: {idleTraders.length}) — Wage: $
        {tradeData.traderWagePerTurn}/turn each
      </p>
      <button
        disabled={state.character.money < tradeData.traderHireCost}
        onClick={() => hireTrader(tier)}
      >
        Hire Trader (${tradeData.traderHireCost})
      </button>
      {company.traders.length > 0 && (
        <ul>
          {company.traders.map(t => (
            <li key={t.id}>
              {t.name} — {t.busy ? 'Traveling' : 'Idle'}{' '}
              {!t.busy && <button onClick={() => fireTrader(tier, t.id)}>Fire</button>}
            </li>
          ))}
        </ul>
      )}

      <h5>Dispatch a Trade Trip</h5>
      {inventoryGoods.length === 0 && <p>You have no goods to trade.</p>}
      {reachable.length === 0 && <p>No reachable destinations.</p>}
      {inventoryGoods.length > 0 && reachable.length > 0 && (
        <div>
          <label>
            Destination:&nbsp;
            <select value={destId} onChange={e => setDestId(e.target.value)}>
              {reachable.map((t: any) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.terrain})
                </option>
              ))}
            </select>
          </label>
          <br />
          <label>
            Good:&nbsp;
            <select value={goodId} onChange={e => setGoodId(e.target.value)}>
              {inventoryGoods.map(([g, q]) => (
                <option key={g} value={g}>
                  {g} (have {q})
                </option>
              ))}
            </select>
          </label>
          <br />
          <label>
            Quantity:&nbsp;
            <input
              type="number"
              min={1}
              max={state.character.inventory[goodId] || 1}
              value={qty}
              onChange={e => setQty(Math.max(1, parseInt(e.target.value) || 1))}
            />
          </label>
          <p>
            Local price at destination: ${destPrice} — Fee {fee}% — Trader net:{' '}
            <strong>${projectedNet}</strong> — Self net: <strong>${projectedSelfNet}</strong>
          </p>

          <label>
            Send trader:&nbsp;
            <select
              value={selectedTrader}
              onChange={e => setSelectedTrader(e.target.value)}
            >
              <option value="">— pick idle trader —</option>
              {idleTraders.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={!selectedTrader || !goodId || !destId || qty <= 0}
            onClick={() =>
              sendTraderTrip({
                tier,
                traderId: selectedTrader,
                destinationTownId: destId,
                goodId,
                quantity: qty,
              })
            }
          >
            Send Trader (no personal action cost)
          </button>

          <p>Or:</p>
          <button
            disabled={blocked || noActions || !goodId || !destId || qty <= 0}
            onClick={() =>
              sendSelfTrip({ tier, destinationTownId: destId, goodId, quantity: qty })
            }
          >
            Go Yourself ({tierDef.tripTurns * 2} turns locked, no fee)
          </button>
        </div>
      )}
    </div>
  );
}
