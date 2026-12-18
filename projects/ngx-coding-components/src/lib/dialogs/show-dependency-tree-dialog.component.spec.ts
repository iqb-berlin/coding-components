import type { VariableCodingData } from '@iqbspecs/coding-scheme';
import { ShowDependencyTreeDialogComponent } from './show-dependency-tree-dialog.component';

const base = (id: string, alias?: string): VariableCodingData => ({ id, alias, sourceType: 'BASE' });
const derived = (id: string, ...deriveSources: string[]): VariableCodingData => ({
  id, sourceType: 'SUM_SCORE', deriveSources
});

describe('ShowDependencyTreeDialogComponent', () => {
  it('preserves source order and distinguishes missing and ambiguous references from real IDs', () => {
    const codings = [
      base('a', 'shared'), base('b', 'shared'), base('c', 'a'), base('d', 'unique'),
      derived('total', 'unique', 'a', 'shared', 'gone', 'a'), derived('none')
    ];
    const before = JSON.stringify(codings);
    const { rows } = new ShowDependencyTreeDialogComponent({ codings, variables: [] });
    expect(rows).toEqual([
      { name: 'none', sources: [], cycle: false },
      {
        name: 'total',
        sources: [
          { name: 'unique (d)', note: 'alias' }, { name: 'shared (a)', note: '' },
          { name: 'shared', note: 'ambiguous' }, { name: 'gone', note: 'missing' },
          { name: 'shared (a)', note: '' }
        ],
        cycle: false
      }
    ]);
    expect(JSON.stringify(codings)).toBe(before);
  });

  it('uses the host type to distinguish a deactivated source from a state variable', () => {
    const codings: VariableCodingData[] = [
      { id: 'a', sourceType: 'BASE_NO_VALUE' }, { id: 'b', sourceType: 'BASE_NO_VALUE' },
      base('absent'), derived('total', 'a', 'b', 'absent')
    ];
    const { rows } = new ShowDependencyTreeDialogComponent({
      codings, variables: [{ id: 'a', type: 'STRING' }, { id: 'b', type: 'NO_VALUE' }]
    });
    expect(rows[0].sources.map(s => s.note)).toEqual(['disabled', 'state', 'missing']);
    expect(rows[0].cycle).toBeFalse();
    const standalone = new ShowDependencyTreeDialogComponent({ codings, variables: [] });
    expect(standalone.rows[0].sources.map(s => s.note)).toEqual(['state', 'state', '']);
  });

  it('propagates unavailable values and alias-only references without changing the displayed host mapping', () => {
    const codings: VariableCodingData[] = [
      derived('nested', 'mixed'), derived('mixed', 'ok', 'state'), derived('viaAlias', 'shown'),
      derived('indirect', 'viaAlias'), base('ok', 'shown'), { id: 'state', sourceType: 'BASE_NO_VALUE' }
    ];
    const rows = () => new ShowDependencyTreeDialogComponent({ codings, variables: [] }).rows;
    const initial = rows();
    expect(initial.find(r => r.name === 'nested')?.sources[0].note).toBe('unresolved');
    expect(initial.find(r => r.name === 'mixed')?.sources.map(s => s.note)).toEqual(['', 'state']);
    expect(initial.find(r => r.name === 'viaAlias')?.sources[0].note).toBe('alias');
    expect(initial.find(r => r.name === 'indirect')?.sources[0].note).toBe('unresolved');
    codings[5].sourceType = 'BASE';
    codings[2].deriveSources = ['ok'];
    expect(rows().every(r => !r.cycle && r.sources.every(s => !s.note))).toBeTrue();
  });

  it('marks only actual cycle members and keeps unresolved and independent branches visible', () => {
    const { rows } = new ShowDependencyTreeDialogComponent({
      codings: [
        derived('a', 'b', 'missing'), derived('b', 'a'), derived('c', 'c'), derived('d', 'a'),
        derived('e', 'base'), base('base')
      ],
      variables: []
    });
    expect(rows.filter(row => row.cycle).map(row => row.name)).toEqual(['a', 'b', 'c']);
    expect(rows[0].sources[1].note).toBe('missing');
    expect(rows[3].sources[0].note).toBe('unresolved');
    expect(rows[4].sources[0].note).toBe('');
  });

  it('does not throw on malformed imports or report them as a cycle', () => {
    const malformed = JSON.parse('{"id":"bad","sourceType":"COPY_VALUE","deriveSources":[null]}');
    const { rows } = new ShowDependencyTreeDialogComponent({
      codings: [malformed, derived('next', 'bad'), base('base'), derived('ok', 'base')], variables: []
    });
    expect(rows.map(row => row.cycle)).toEqual([false, false, false]);
    expect(rows[0].sources).toEqual([]);
    expect(rows[1].sources[0].note).toBe('unresolved');
    expect(rows[2].sources[0].note).toBe('');
  });
});
