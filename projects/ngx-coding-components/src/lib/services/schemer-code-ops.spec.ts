import { CodeData, CodeType, VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import {
  DEFAULT_RESIDUAL_MANUAL_INSTRUCTION,
  addCode,
  canEdit,
  canPasteSingleCodeInto,
  copySingleCode,
  deleteCode,
  duplicateCode,
  freeCodeNumber,
  getCodeListConflicts,
  getPasteSingleCodeWarningKeys,
  isSafeFallbackSum,
  pasteSingleCode,
  previewCodeTypeChange,
  sortCodes
} from './schemer-code-ops';

describe('schemer-code-ops', () => {
  const orderOfCodeTypes: CodeType[] = [
    'FULL_CREDIT',
    'PARTIAL_CREDIT',
    'TO_CHECK',
    'NO_CREDIT',
    'UNSET',
    'INTENDED_INCOMPLETE',
    'RESIDUAL',
    'RESIDUAL_AUTO'
  ];

  describe('isSafeFallbackSum', () => {
    const source: VariableCodingData = { id: 'a', alias: 'item', sourceType: 'BASE' };
    const total = (): VariableCodingData => ({
      id: 'd',
      sourceType: 'SUM_CODE',
      deriveSources: ['item', 'b'],
      codes: [{
        id: 9, score: 4, ruleSets: [{ rules: [{ method: 'NUMERIC_MATCH', parameters: ['4'] }] }]
      }, { id: 0, type: 'RESIDUAL_AUTO', score: 0 }]
    });
    const check = (d: VariableCodingData, codes: CodeData[], id = 3) => isSafeFallbackSum(
      d, source, id, [source, { id: 'b', sourceType: 'BASE', codes }, d]
    );

    it('checks all other IDs, even for an alias, repeated sources and range rules', () => {
      const d = total();
      expect(check(d, [{ id: 2 }, { id: 3 }])).toBeTrue();
      expect(check(d, [{ id: 2 }, { id: 1 }])).toBeFalse();
      d.deriveSources = ['a', 'b', 'a'];
      expect(check(d, [{ id: 1 }, { id: 2 }])).toBeTrue();
      d.codes![0].ruleSets![0].rules = [{ method: 'NUMERIC_MIN', parameters: ['8'] }];
      expect(check(d, [{ id: 1 }, { id: 2 }])).toBeFalse();
    });

    it('includes implicit and partial zero and treats a scored residual as a collision', () => {
      const d = total();
      expect(check(d, [{ id: 2 }], 4)).toBeTrue();
      expect(check(d, [{ id: 2 }, { id: 'INTENDED_INCOMPLETE' }], 4)).toBeFalse();
      d.sourceParameters = { processing: ['TAKE_EMPTY_AS_ZERO_IF_PARTIAL'] };
      expect(check(d, [{ id: 2 }], 4)).toBeFalse();
      d.codes![1].score = -1;
      expect(check(d, [{ id: 2 }])).toBeFalse();
    });

    it('rejects unknown, ambiguous, incomplete or excessively large combinations', () => {
      const d = total();
      expect(check(d, [])).toBeFalse();
      expect(check(d, [{ id: Number.MAX_SAFE_INTEGER }])).toBeFalse();
      expect(check(d, Array.from({ length: 300 }, (_, i) => ({ id: i + 10 })))).toBeFalse();
      expect(isSafeFallbackSum(d, source, 3, [source, d, { id: 'b', sourceType: 'BASE', codes: [{ id: 2 }] },
        { id: 'other', alias: 'item', sourceType: 'BASE' }])).toBeFalse();
      d.codes!.pop();
      expect(check(d, [{ id: 2 }])).toBeFalse();
    });
  });

  describe('previewCodeTypeChange', () => {
    const preview = (code: CodeData, type: CodeType, others: CodeData[] = []) => previewCodeTypeChange(
      code, [code, ...others], type, 'RW_MAXIMAL', orderOfCodeTypes, true
    );

    it('keeps numeric IDs and author instructions but removes scores and rules from closing codes', () => {
      const code: CodeData = {
        id: 17,
        type: 'FULL_CREDIT',
        score: 3,
        ruleSets: [{ rules: [{ method: 'IS_TRUE' }] }],
        manualInstruction: '<p>custom</p>'
      };
      (['RESIDUAL', 'RESIDUAL_AUTO', 'INTENDED_INCOMPLETE'] as const).forEach(type => {
        expect(preview(code, type)).toEqual(jasmine.objectContaining({
          type, id: 17, score: 0, ruleSets: [], manualInstruction: code.manualInstruction
        }));
      });
      expect(code.score).toBe(3);
      expect(code.ruleSets?.length).toBe(1);
    });

    it('keeps the rules for a no-credit code, and leaves editable scores alone', () => {
      const code: CodeData = {
        id: 3, type: 'FULL_CREDIT', score: 3, ruleSets: [{ rules: [{ method: 'IS_FALSE' }] }]
      };
      const wrong = preview(code, 'NO_CREDIT')!;
      expect(wrong.score).toBe(0);
      expect(wrong.ruleSets).toBe(code.ruleSets);
      expect(preview(wrong, 'FULL_CREDIT')?.score).toBe(1);
      expect(preview(code, 'PARTIAL_CREDIT')?.score).toBe(3);
      expect(preview(code, 'FULL_CREDIT')).toBeNull();
      expect(preview({ ...wrong, score: 2 }, 'NO_CREDIT')?.score).toBe(0);
    });

    it('preserves both status IDs on regular changes and score cleanup', () => {
      (['INVALID', 'INTENDED_INCOMPLETE'] as const).forEach(id => {
        const code: CodeData = {
          id, type: 'FULL_CREDIT', score: 2, ruleSets: [{ rules: [{ method: 'IS_TRUE' }] }]
        };
        expect(preview(code, 'PARTIAL_CREDIT')).toEqual({ ...code, type: 'PARTIAL_CREDIT' });
        const wrong: CodeData = { ...code, type: 'NO_CREDIT' };
        expect(preview(wrong, 'NO_CREDIT')).toEqual({ ...wrong, score: 0 });
      });
    });

    it('keeps intended scores on reselect, even when removing obsolete rules', () => {
      const code: CodeData = { id: 11, type: 'INTENDED_INCOMPLETE', score: 2 };
      expect(preview(code, 'INTENDED_INCOMPLETE')).toBeNull();
      const stale = { ...code, ruleSets: [{ rules: [{ method: 'IS_TRUE' as const }] }] };
      expect(preview(stale, 'INTENDED_INCOMPLETE')).toEqual(jasmine.objectContaining({ ...code, ruleSets: [] }));
    });

    it('never promotes a status rule into a fallback using its old zero or the literal status as a code', () => {
      const rule: CodeData = { id: 'INTENDED_INCOMPLETE', type: 'FULL_CREDIT' };
      (['RESIDUAL', 'RESIDUAL_AUTO', 'INTENDED_INCOMPLETE'] as const).forEach(type => {
        expect(preview(rule, type)?.id).toBe(1);
        expect(preview(rule, type, [{ id: 1 }])?.id).toBe(2);
      });
      const legacy: CodeData = { id: 'INTENDED_INCOMPLETE', type: 'INTENDED_INCOMPLETE' };
      expect(preview(legacy, 'INTENDED_INCOMPLETE')).toBeNull();
    });

    it('rechecks a legacy zero when activating a manual fallback, without rewriting the original', () => {
      const manual: CodeData = { id: 0, type: 'RESIDUAL' };
      const status: CodeData = { id: 'INTENDED_INCOMPLETE', type: 'NO_CREDIT' };
      expect(preview(manual, 'RESIDUAL_AUTO', [status])?.id).toBe(1);
      expect(preview(manual, 'INTENDED_INCOMPLETE', [status, { id: 1 }])?.id).toBe(2);
      expect(preview(manual, 'RESIDUAL_AUTO')?.id).toBe(0);
      expect(manual.id).toBe(0);
    });

    it('never restores a matching placeholder for a previously closing code', () => {
      (['RESIDUAL', 'RESIDUAL_AUTO', 'INTENDED_INCOMPLETE'] as const).forEach(type => {
        const code: CodeData = { id: 8, type, manualInstruction: '<p>custom</p>' };
        const next = preview(code, 'FULL_CREDIT')!;
        expect(next.ruleSets).toEqual([{ valueArrayPos: 'ANY', ruleOperatorAnd: false, rules: [] }]);
        expect(next.manualInstruction).toBe(code.manualInstruction);
      });
    });

    it('replaces special IDs and restores editable defaults for ordinary codes', () => {
      (['INVALID', 'INTENDED_INCOMPLETE'] as const).forEach(id => {
        const code: CodeData = {
          id, type: 'RESIDUAL_AUTO', score: 0, manualInstruction: DEFAULT_RESIDUAL_MANUAL_INSTRUCTION
        };
        const next = preview(code, 'FULL_CREDIT', [{ id: 1 }, { id: 2 }])!;
        expect(next.id).toBe(3);
        expect(next.score).toBe(1);
        expect(next.manualInstruction).toBe('');
        expect(next.ruleSets?.[0].valueArrayPos).toBe('ANY');
      });
      const invalid: CodeData = { id: 'INVALID', type: 'RESIDUAL_AUTO' };
      expect(preview(invalid, 'INTENDED_INCOMPLETE', [{ id: 0 }])?.id).toBe(1);
      expect(preview({ id: 'INVALID', type: 'RESIDUAL' }, 'RESIDUAL_AUTO')?.id).toBe('INVALID');
    });
  });

  describe('implicit status codes', () => {
    const intended: CodeData = {
      id: 'INTENDED_INCOMPLETE', type: 'FULL_CREDIT', ruleSets: [{ rules: [{ method: 'IS_TRUE' }] }]
    };

    it('reserves zero only when a rule contributes it, without treating repeated status rules as duplicates', () => {
      const invalid: CodeData = { id: 'INVALID', type: 'NO_CREDIT' };
      expect(freeCodeNumber([invalid], 0)).toBe(0);
      expect(freeCodeNumber([intended, invalid], 0)).toBe(1);
      expect(freeCodeNumber([intended, { id: -1 }], 0)).toBe(1);
      expect(freeCodeNumber([intended, { id: 1 }, { id: Number.MAX_SAFE_INTEGER }], 0)).toBe(2);
      expect(getCodeListConflicts([intended, { ...intended }, invalid]).hasConflict).toBeFalse();
      expect(getCodeListConflicts([intended, { id: 0 }]).zeroConflict).toBeTrue();
      expect(getCodeListConflicts([{ id: 0 }, intended]).duplicates).toEqual(new Set([0]));
      expect(getCodeListConflicts([{ id: 0 }, invalid]).hasConflict).toBeFalse();
      expect(getCodeListConflicts([{ id: 0 }, { ...intended, type: 'INTENDED_INCOMPLETE' }]).hasConflict).toBeFalse();
      expect((duplicateCode([intended], 0, 'RW_MAXIMAL') as CodeData).id).toBe(1);
    });

    (['RESIDUAL', 'RESIDUAL_AUTO', 'INTENDED_INCOMPLETE'] as const).forEach(type => {
      it(`keeps zero available only to the status rule when adding, pasting and sorting ${type}`, () => {
        const added: CodeData[] = [intended];
        const pasted: CodeData[] = [intended];
        addCode(added, type, 'RW_MAXIMAL', orderOfCodeTypes);
        pasteSingleCode({ id: 0, type }, pasted, 'RW_MAXIMAL', orderOfCodeTypes);
        [added, pasted].forEach(codes => {
          expect(codes[1].id).toBe(1);
          codes.push({ id: 3, type: 'FULL_CREDIT' });
          sortCodes(codes, orderOfCodeTypes, true);
          expect(codes.find(c => c.type === type)?.id).toBe(1);
          expect(codes.map(c => c.id)).not.toContain(0);
          expect(getCodeListConflicts(codes).hasConflict).toBeFalse();
        });
      });
    });
  });

  describe('canEdit', () => {
    it('should allow RW_MINIMAL and RW_MAXIMAL only', () => {
      expect(canEdit('RO')).toBeFalse();
      expect(canEdit('RW_MINIMAL')).toBeTrue();
      expect(canEdit('RW_MAXIMAL')).toBeTrue();
    });
  });

  describe('copySingleCode', () => {
    it('should return null for null input and deep-clone otherwise', () => {
      expect(copySingleCode(null)).toBeNull();

      const src: CodeData = {
        id: 1,
        type: 'FULL_CREDIT',
        label: 'L',
        score: 1,
        ruleSetOperatorAnd: true,
        ruleSets: [],
        manualInstruction: ''
      } as unknown as CodeData;

      const copied = copySingleCode(src) as CodeData;
      expect(copied).not.toBe(src);
      expect(copied.label).toBe('L');

      (src as unknown as { label: string }).label = 'mutated';
      expect(copied.label).toBe('L');
    });
  });

  describe('canPasteSingleCodeInto', () => {
    it('should return false when nothing copied or RO', () => {
      expect(canPasteSingleCodeInto(null, [], 'RW_MAXIMAL')).toBeFalse();
      expect(
        canPasteSingleCodeInto(
          {
            id: 1, type: 'FULL_CREDIT', label: '', score: 1
          } as unknown as CodeData,
          [],
          'RO'
        )
      ).toBeFalse();
    });

    it('should block residual types if list already contains a residual/intended incomplete', () => {
      const copied: CodeData = {
        id: 99, type: 'RESIDUAL_AUTO', label: '', score: 0
      } as unknown as CodeData;
      const existing: CodeData[] = [
        {
          id: 0, type: 'RESIDUAL', label: '', score: 0
        } as unknown as CodeData
      ];

      expect(canPasteSingleCodeInto(copied, existing, 'RW_MAXIMAL')).toBeFalse();
    });

    it('should allow non-residual types', () => {
      const copied: CodeData = {
        id: 99, type: 'FULL_CREDIT', label: '', score: 1
      } as unknown as CodeData;
      expect(canPasteSingleCodeInto(copied, [], 'RW_MAXIMAL')).toBeTrue();
    });
  });

  describe('getPasteSingleCodeWarningKeys', () => {
    ['integer', 'INTEGER', 'number', 'NUMBER', 'boolean', 'BOOLEAN', 'string', 'STRING', 'CUSTOM'].forEach(type => {
      it(`checks numeric and boolean paste compatibility for ${type}`, () => {
        const variable = JSON.parse(JSON.stringify({ id: 'target', type }));
        const numeric: CodeData = {
          id: 1, ruleSets: [{ rules: [{ method: 'NUMERIC_MATCH', parameters: ['2'] }] }]
        };
        const boolean: CodeData = { id: 2, ruleSets: [{ rules: [{ method: 'IS_TRUE' }] }] };
        expect(getPasteSingleCodeWarningKeys(numeric, undefined, variable)).toEqual(
          ['integer', 'INTEGER', 'number', 'NUMBER'].includes(type) ? [] : ['code.paste-warning.numeric-rule']
        );
        expect(getPasteSingleCodeWarningKeys(boolean, undefined, variable)).toEqual(
          ['boolean', 'BOOLEAN'].includes(type) ? [] : ['code.paste-warning.boolean-rule']
        );
      });
    });

    it('should warn when copied rules reference incompatible target structures', () => {
      const copied: CodeData = {
        id: 1,
        type: 'FULL_CREDIT',
        label: '',
        score: 1,
        ruleSets: [
          {
            valueArrayPos: 1,
            ruleOperatorAnd: true,
            rules: [
              { method: 'MATCH', parameters: ['A'], fragment: 0 },
              { method: 'NUMERIC_MATCH', parameters: ['1'] },
              { method: 'IS_TRUE' }
            ]
          }
        ]
      } as unknown as CodeData;

      expect(
        getPasteSingleCodeWarningKeys(
          copied,
          { id: 'v1', sourceType: 'BASE', codes: [] } as unknown as never,
          {
            id: 'v1',
            type: 'string',
            multiple: false
          } as unknown as never
        )
      ).toEqual([
        'code.paste-warning.array-reference',
        'code.paste-warning.fragment-reference',
        'code.paste-warning.numeric-rule',
        'code.paste-warning.boolean-rule'
      ]);
    });

    it('should not warn when target supports copied rule references', () => {
      const copied: CodeData = {
        id: 1,
        type: 'FULL_CREDIT',
        label: '',
        score: 1,
        ruleSets: [
          {
            valueArrayPos: 0,
            ruleOperatorAnd: true,
            rules: [
              { method: 'NUMERIC_MATCH', parameters: ['1'], fragment: 0 }
            ]
          }
        ]
      } as unknown as CodeData;

      expect(
        getPasteSingleCodeWarningKeys(
          copied,
          {
            id: 'v1',
            sourceType: 'BASE',
            fragmenting: '(\\d+)',
            codes: []
          } as unknown as never,
          {
            id: 'v1',
            type: 'integer',
            multiple: true
          } as unknown as never
        )
      ).toEqual([]);
    });

    it('should warn for NUMERIC_RANGE rules copied into non-numeric targets', () => {
      const copied: CodeData = {
        id: 1,
        type: 'FULL_CREDIT',
        label: '',
        score: 1,
        ruleSets: [
          {
            ruleOperatorAnd: true,
            rules: [
              { method: 'NUMERIC_RANGE', parameters: ['1', '3'] }
            ]
          }
        ]
      } as unknown as CodeData;

      expect(
        getPasteSingleCodeWarningKeys(
          copied,
          { id: 'v1', sourceType: 'BASE', codes: [] } as unknown as never,
          {
            id: 'v1',
            type: 'string',
            multiple: false
          } as unknown as never
        )
      ).toEqual(['code.paste-warning.numeric-rule']);
    });
  });

  describe('addCode', () => {
    it('should return no-access for RO', () => {
      expect(addCode([], 'FULL_CREDIT', 'RO', orderOfCodeTypes)).toBe('code.error-message.no-access');
    });

    it('should create FULL_CREDIT with score 1 and insert before follower types', () => {
      const list: CodeData[] = [
        {
          id: 4, type: 'NO_CREDIT', label: '', score: 0
        } as unknown as CodeData
      ];

      const created = addCode(list, 'FULL_CREDIT', 'RW_MAXIMAL', orderOfCodeTypes) as CodeData;
      expect(typeof created).not.toBe('string');
      expect(created.type).toBe('FULL_CREDIT');
      expect(created.score).toBe(1);
      expect(list[0].type).toBe('FULL_CREDIT');
    });

    it('should block adding RESIDUAL_AUTO if any residual/intended incomplete exists', () => {
      const list: CodeData[] = [
        {
          id: 0, type: 'INTENDED_INCOMPLETE', label: '', score: 0
        } as unknown as CodeData
      ];

      expect(addCode(list, 'RESIDUAL_AUTO', 'RW_MAXIMAL', orderOfCodeTypes)).toBe(
        'code.error-message.residual-exists'
      );
    });

    it('should set id 0 for first residual when no 0 id exists', () => {
      const list: CodeData[] = [];
      const created = addCode(list, 'RESIDUAL', 'RW_MAXIMAL', orderOfCodeTypes) as CodeData;
      expect(created.id).toBe(0);
      expect(created.manualInstruction).toBe(DEFAULT_RESIDUAL_MANUAL_INSTRUCTION);
      expect(list.length).toBe(1);
    });

    it('should create RESIDUAL_AUTO with default manualInstruction', () => {
      const list: CodeData[] = [];
      const created = addCode(list, 'RESIDUAL_AUTO', 'RW_MAXIMAL', orderOfCodeTypes) as CodeData;

      expect(created.type).toBe('RESIDUAL_AUTO');
      expect(created.manualInstruction).toBe(DEFAULT_RESIDUAL_MANUAL_INSTRUCTION);
    });

    it('should create INTENDED_INCOMPLETE with id 0 and empty manualInstruction', () => {
      const list: CodeData[] = [];
      const created = addCode(list, 'INTENDED_INCOMPLETE', 'RW_MAXIMAL', orderOfCodeTypes) as CodeData;
      expect(created.id).toBe(0);
      expect(created.manualInstruction).toBe('');
    });

    it('should return type-not-supported for unknown type', () => {
      expect(addCode([], 'INVALID' as unknown as CodeType, 'RW_MAXIMAL', orderOfCodeTypes)).toBe(
        'code.error-message.type-not-supported'
      );
    });
  });

  describe('pasteSingleCode', () => {
    it('should return errors for common failure modes', () => {
      expect(pasteSingleCode(null, [], 'RW_MAXIMAL', orderOfCodeTypes)).toBe('code.error-message.nothing-to-paste');
      expect(
        pasteSingleCode(
          {
            id: 1, type: 'FULL_CREDIT', label: '', score: 1
          } as unknown as CodeData,
          [],
          'RO',
          orderOfCodeTypes
        )
      ).toBe('code.error-message.no-access');
      expect(
        pasteSingleCode(
          {
            id: 1, type: 'FULL_CREDIT', label: '', score: 1
          } as unknown as CodeData,
          null as unknown as CodeData[],
          'RW_MAXIMAL',
          orderOfCodeTypes
        )
      ).toBe('code.error-message.fatal-error');
    });

    it('should keep generated id/type and copy payload properties', () => {
      const list: CodeData[] = [];
      const copied: CodeData = {
        id: 99, type: 'FULL_CREDIT', label: 'copied', score: 1
      } as unknown as CodeData;

      const created = pasteSingleCode(copied, list, 'RW_MAXIMAL', orderOfCodeTypes) as CodeData;
      expect(typeof created).not.toBe('string');
      expect(created.label).toBe('copied');
      expect(created.type).toBe('FULL_CREDIT');
      expect(created.id).not.toBe(99);
      expect(list.length).toBe(1);
    });

    it('should reject residual payloads when list already contains residual type', () => {
      const list: CodeData[] = [
        {
          id: 0, type: 'RESIDUAL', label: '', score: 0
        } as unknown as CodeData
      ];
      const copied: CodeData = {
        id: 99, type: 'RESIDUAL_AUTO', label: 'x', score: 0
      } as unknown as CodeData;

      expect(pasteSingleCode(copied, list, 'RW_MAXIMAL', orderOfCodeTypes)).toBe('code.error-message.residual-exists');
      expect(list.length).toBe(1);
    });
  });

  describe('deleteCode', () => {
    it('should enforce role and bounds', () => {
      const list: CodeData[] = [
        {
          id: 1, type: 'FULL_CREDIT', label: '', score: 1
        } as unknown as CodeData
      ];

      expect(deleteCode(list, 0, 'RO')).toBeFalse();
      expect(list.length).toBe(1);

      expect(deleteCode(list, 99, 'RW_MAXIMAL')).toBeFalse();
      expect(deleteCode(list, 0, 'RW_MAXIMAL')).toBeTrue();
      expect(list.length).toBe(0);
    });
  });

  describe('duplicateCode', () => {
    it('should return errors on RO or invalid index', () => {
      expect(duplicateCode([], 0, 'RO')).toBe('code.error-message.no-access');
      expect(duplicateCode([], 0, 'RW_MAXIMAL')).toBe('code.error-message.invalid-index');
      expect(
        duplicateCode([
          {
            id: 1, type: 'FULL_CREDIT', label: '', score: 1
          } as unknown as CodeData
        ], -1, 'RW_MAXIMAL')
      ).toBe('code.error-message.invalid-index');
    });

    it('should reject residual types', () => {
      const list: CodeData[] = [
        {
          id: 0, type: 'RESIDUAL', label: '', score: 0
        } as unknown as CodeData
      ];
      expect(duplicateCode(list, 0, 'RW_MAXIMAL')).toBe('code.error-message.type-not-supported');
    });

    it('should duplicate non-residual and set id to max + 1', () => {
      const list: CodeData[] = [
        {
          id: 2, type: 'FULL_CREDIT', label: 'a', score: 1
        } as unknown as CodeData,
        {
          id: 7, type: 'NO_CREDIT', label: 'b', score: 0
        } as unknown as CodeData
      ];

      const duplicated = duplicateCode(list, 0, 'RW_MAXIMAL') as CodeData;
      expect(typeof duplicated).not.toBe('string');
      expect(duplicated.id).toBe(8);
      expect(list.length).toBe(3);
    });
  });

  describe('sortCodes', () => {
    it('should sort by type order then id (null ids first within same type)', () => {
      const list: CodeData[] = [
        {
          id: 3, type: 'NO_CREDIT', label: '', score: 0
        } as unknown as CodeData,
        {
          id: null, type: 'NO_CREDIT', label: '', score: 0
        } as unknown as CodeData,
        {
          id: 2, type: 'FULL_CREDIT', label: '', score: 1
        } as unknown as CodeData,
        {
          id: 1, type: 'FULL_CREDIT', label: '', score: 1
        } as unknown as CodeData
      ];

      sortCodes(list, orderOfCodeTypes);

      expect(list.map(c => `${c.type}:${c.id}`)).toEqual([
        'FULL_CREDIT:1',
        'FULL_CREDIT:2',
        'NO_CREDIT:null',
        'NO_CREDIT:3'
      ]);
    });

    it('reserves unique IDs after adding, pasting or converting an intended fallback', () => {
      const fallback: CodeData = { id: 1, type: 'INTENDED_INCOMPLETE' };
      const regular: CodeData = { id: 0, type: 'FULL_CREDIT' };
      const added = [{ ...regular }];
      addCode(added, 'INTENDED_INCOMPLETE', 'RW_MAXIMAL', orderOfCodeTypes);
      const pasted = [{ ...regular }];
      pasteSingleCode(fallback, pasted, 'RW_MAXIMAL', orderOfCodeTypes);
      const converted = previewCodeTypeChange(
        { id: 1, type: 'NO_CREDIT' }, [regular], 'INTENDED_INCOMPLETE', 'RW_MAXIMAL', orderOfCodeTypes
      )!;
      [added, pasted, [{ ...regular }, converted]].forEach(list => {
        expect(list.map(code => code.id)).toEqual([0, 1]);
        sortCodes(list, orderOfCodeTypes, true);
        // The configured intended fallback must keep 1. Renumber the regular code around it.
        expect(list.map(code => code.id)).toEqual([2, 1]);
      });
    });

    it('keeps status IDs, untyped legacy codes and non-conflicting intended IDs', () => {
      const list: CodeData[] = [
        { id: 1 }, { id: 7, type: 'FULL_CREDIT' }, { id: 'INVALID', type: 'NO_CREDIT' },
        { id: 'INTENDED_INCOMPLETE', type: 'FULL_CREDIT' }, { id: 11, type: 'INTENDED_INCOMPLETE' }
      ];
      sortCodes(list, orderOfCodeTypes, true);
      expect(list.map(code => code.id)).toEqual([1, 2, 'INTENDED_INCOMPLETE', 'INVALID', 11]);
    });

    (['RESIDUAL', 'RESIDUAL_AUTO'] as const).forEach(type => {
      it(`keeps both INVALID and an explicit numeric ID on a ${type} (#320)`, () => {
        (['INVALID', 27] as const).forEach(id => {
          const codes: CodeData[] = [{ id, type, score: 0 }, { id: 9, type: 'FULL_CREDIT', score: 1 }];
          sortCodes(codes, orderOfCodeTypes, true);
          expect(codes.map(code => code.id)).toEqual([1, id]);
        });
      });
    });

    it('does not partially renumber conflicting imports', () => {
      const multiple: CodeData[] = [{ id: 'INVALID', type: 'RESIDUAL_AUTO' }, { id: 2, type: 'RESIDUAL_AUTO' }];
      const duplicate: CodeData[] = [{ id: 4, type: 'NO_CREDIT' }, { id: 4, type: 'FULL_CREDIT' }];
      const implicit: CodeData[] = [{ id: 0, type: 'RESIDUAL_AUTO' }, { id: 'INTENDED_INCOMPLETE', type: 'NO_CREDIT' }];
      const manual: CodeData[] = [{ id: 1, type: 'RESIDUAL' }, { id: 'INVALID', type: 'RESIDUAL' }];
      [multiple, manual, duplicate, implicit].forEach(list => {
        const before = JSON.stringify(list);
        sortCodes(list, orderOfCodeTypes, true);
        expect(JSON.stringify(list)).toBe(before);
      });
    });

    it('should normalise ids when requested', () => {
      const list: CodeData[] = [
        {
          id: 5, type: 'FULL_CREDIT', label: '', score: 1
        } as unknown as CodeData,
        {
          id: 9, type: 'FULL_CREDIT', label: '', score: 1
        } as unknown as CodeData,
        {
          id: 22, type: 'NO_CREDIT', label: '', score: 0
        } as unknown as CodeData,
        {
          id: 0, type: 'RESIDUAL', label: '', score: 0
        } as unknown as CodeData
      ];

      sortCodes(list, orderOfCodeTypes, true);

      const full = list.filter(c => c.type === 'FULL_CREDIT').map(c => c.id);
      expect(full).toEqual([11, 12]);
      expect(list.find(c => c.type === 'RESIDUAL')?.id).toBe(0);
    });
  });
});
