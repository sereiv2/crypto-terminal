import { describe, expect, it } from 'vitest';
import { parseCommand } from '../src/commands/parser';

const known = new Set(['BTC', 'ETH', 'SOL', 'AVAX']);

describe('parseCommand', () => {
  it('switches views from aliases', () => {
    expect(parseCommand('defi')).toEqual({ type: 'view', view: 'DEFI' });
    expect(parseCommand('WH <GO>')).toEqual({ type: 'view', view: 'WHALE' });
    expect(parseCommand('help')).toEqual({ type: 'view', view: 'HELP' });
    expect(parseCommand('gas')).toEqual({ type: 'view', view: 'ETH' });
  });

  it('maps chain suffixes to network views', () => {
    expect(parseCommand('ETH GAS')).toEqual({ type: 'view', view: 'ETH' });
    expect(parseCommand('btc net go')).toEqual({ type: 'view', view: 'BTC' });
    expect(parseCommand('BTC MEMPOOL')).toEqual({ type: 'view', view: 'BTC' });
  });

  it('charts a bare symbol, optionally with timeframe', () => {
    expect(parseCommand('sol', known)).toEqual({ type: 'chart', symbol: 'SOL' });
    expect(parseCommand('eth 5m', known)).toEqual({ type: 'chart', symbol: 'ETH', timeframe: '5m' });
    expect(parseCommand('BTC 1d', known)).toEqual({ type: 'chart', symbol: 'BTC', timeframe: '1D' });
  });

  it('rejects unknown symbols when the market list is loaded', () => {
    expect(parseCommand('FOO', known)).toMatchObject({ type: 'error' });
    expect(parseCommand('FOO')).toEqual({ type: 'chart', symbol: 'FOO' });
  });

  it('handles watchlist edits', () => {
    expect(parseCommand('W ADD avax', known)).toEqual({ type: 'watchAdd', symbol: 'AVAX' });
    expect(parseCommand('w rm sol')).toEqual({ type: 'watchRemove', symbol: 'SOL' });
    expect(parseCommand('W ADD')).toMatchObject({ type: 'error' });
    expect(parseCommand('W')).toEqual({ type: 'view', view: 'WATCH' });
  });

  it('sets timeframe and reports errors', () => {
    expect(parseCommand('TF 15m')).toEqual({ type: 'timeframe', timeframe: '15m' });
    expect(parseCommand('TF 3h')).toMatchObject({ type: 'error' });
    expect(parseCommand('   ')).toMatchObject({ type: 'error' });
    expect(parseCommand('SOL BANANA', known)).toMatchObject({ type: 'error' });
    expect(parseCommand('$$$')).toMatchObject({ type: 'error' });
  });
});
