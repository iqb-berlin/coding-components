import { map, Subject } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import { VariableInfo } from 'variable-info-v1/variable-info.interface';
import { CodingFactory, CodingSchemeFactory } from '@iqb/responses';
import { resolveOrphanCodings } from '@ngx-coding-components/services/orphan-coding-resolution';
import { removeSource } from '@ngx-coding-components/services/source-references';
import { AppComponent } from './app.component';
import { prepareStartCommand, VeronaAPIService, VosStartCommand } from './verona-api.service';

describe('AppComponent Verona start commands', () => {
  const createVariable = (id: string, type: VariableInfo['type']): VariableInfo => ({
    id, type, format: '', multiple: false, nullable: false, values: [], valuePositionLabels: []
  });
  let starts: Subject<VosStartCommand>;
  let component: AppComponent;
  let schemeChanged: jasmine.Spy<VeronaAPIService['sendVosSchemeChangedNotification']>;

  beforeEach(() => {
    starts = new Subject<VosStartCommand>();
    schemeChanged = jasmine.createSpy('changed');
    const api = {
      metadata: {},
      vosStartCommand: starts.pipe(map(prepareStartCommand)),
      sendVosReadyNotification: jasmine.createSpy('ready'),
      sendVosSchemeChangedNotification: schemeChanged
    };
    component = new AppComponent(
      api as unknown as VeronaAPIService,
      jasmine.createSpyObj<MatDialog>('dialog', ['open']),
      jasmine.createSpyObj<TranslateService>('translate', ['instant'])
    );
    component.ngOnInit();
  });

  afterEach(() => component.ngOnDestroy());

  ['no-value', 'NO_VALUE'].forEach(type => {
    it(`classifies ${type} and minimal input identically without rewriting host variables`, () => {
      const payload = [
        {
          id: 'state', type, page: 'old-page', visualAnchor: 'old-anchor', extension: { keep: true }
        },
        { id: 'answer', type: 'INTEGER' }
      ];
      const variables: VariableInfo[] = JSON.parse(JSON.stringify(payload));
      starts.next({ type: 'vosStartCommand', sessionId: 'spelling', variables });
      expect(component.codings()?.variableCodings.map(variable => ({
        id: variable.id, sourceType: variable.sourceType
      }))).toEqual([
        { id: 'state', sourceType: 'BASE_NO_VALUE' },
        { id: 'answer', sourceType: 'BASE' }
      ]);
      expect(component.varList()).toBe(variables);
      expect(variables).toEqual(JSON.parse(JSON.stringify(payload)));
    });
  });

  it('classifies state variables and retains aliases in standalone imports', () => {
    component.setNewVarlist([{ id: 's', type: 'NO_VALUE' }, { id: 'a', alias: 'A', type: 'string' }]);
    expect(component.codings()?.variableCodings.map(c => c.sourceType)).toEqual(['BASE_NO_VALUE', 'BASE']);
    expect(component.codings()?.variableCodings[1].alias).toBe('A');
  });

  it('accepts a start command containing only the required session', () => {
    starts.next({ type: 'vosStartCommand', sessionId: 'minimal-session' });

    expect(component.varList()).toEqual([]);
    expect(component.codings()?.variableCodings).toEqual([]);
  });

  it('clears a previous variable list and preserves the supplied scheme when variables are omitted', () => {
    starts.next({
      type: 'vosStartCommand',
      sessionId: 'first-unit',
      variables: [createVariable('previous', 'string')]
    });
    expect(component.varList().map(variable => variable.id)).toEqual(['previous']);

    starts.next({
      type: 'vosStartCommand',
      sessionId: 'next-unit',
      codingScheme: JSON.stringify({
        version: '3.5',
        variableCodings: [{ id: 'saved', sourceType: 'BASE', label: 'Preserved coding' }]
      })
    });

    expect(component.varList()).toEqual([]);
    expect(component.codings()?.variableCodings.map(variable => variable.id)).toEqual(['saved']);
    expect(component.codings()?.variableCodings[0].label).toBe('Preserved coding');
  });

  it('retains Variable Info 1.x no-value semantics and accepts configuration without a role', () => {
    starts.next({
      type: 'vosStartCommand',
      sessionId: 'studio-unit',
      variables: [createVariable('caption', 'no-value'), createVariable('answer', 'integer')],
      schemerConfig: { directDownloadUrl: '/api/workspace/1/download/' }
    });

    expect(component.codings()?.variableCodings.map(variable => ({
      id: variable.id, sourceType: variable.sourceType
    }))).toEqual([
      { id: 'caption', sourceType: 'BASE_NO_VALUE' },
      { id: 'answer', sourceType: 'BASE' }
    ]);
    expect(component.userRole()).toBe('RW_MAXIMAL');
  });

  describe('pending source choices', () => {
    const start: VosStartCommand = {
      type: 'vosStartCommand',
      sessionId: 'source-review',
      variables: [
        { id: 'a', alias: 'New', type: 'INTEGER' },
        { id: 'b', type: 'INTEGER' }
      ],
      codingScheme: JSON.stringify({
        version: '3.5',
        variableCodings: [
          CodingFactory.createCodingVariable('a'),
          CodingFactory.createCodingVariable('b'),
          {
            ...CodingFactory.createCodingVariable('part'), sourceType: 'SUM_SCORE', deriveSources: ['a', 'New']
          },
          { ...CodingFactory.createCodingVariable('child'), sourceType: 'SUM_SCORE', deriveSources: ['part'] }
        ]
      })
    };

    it('defers version conversion while an identifier conflict blocks a pending source choice', () => {
      const scheme = JSON.parse(start.codingScheme!);
      scheme.version = '4.0';
      scheme.variableCodings.push({ ...CodingFactory.createCodingVariable('old'), alias: 'Radio', label: 'Keep' });
      starts.next({
        ...start,
        codingScheme: JSON.stringify(scheme),
        variables: [...start.variables!, { id: 'current', alias: 'Radio', type: 'INTEGER' }]
      });
      expect(component.pending()).toBeNull();
      expect(schemeChanged.calls.mostRecent().args[1]).toBe('load');
      expect(schemeChanged.calls.mostRecent().args[2]?.blockedIds.has('part')).toBeTrue();
    });

    it('sends a load notification and saves only after the pending reference is resolved', () => {
      starts.next(start);
      const { review } = component.pending()!;
      const { choices } = review.plan;
      expect(choices.map(({ coding, reference }) => [coding.id, reference])).toEqual([['part', 'New']]);
      expect(schemeChanged).toHaveBeenCalledOnceWith(component.codings(), 'load', {
        codings: component.codings()!.variableCodings, blockedIds: new Set(['part'])
      });

      review.choose(choices[0], 'part');
      expect(review.canApply()).toBeFalse();
      component.emitCodingSchemeChanged();
      component.applyChoices(review.resolve());
      expect(schemeChanged).toHaveBeenCalledTimes(1);

      review.choose(choices[0], 'b');
      expect(review.canApply()).toBeTrue();
      component.applyChoices(review.resolve());
      expect(component.pending()).toBeNull();
      expect(component.codings()?.variableCodings.find(c => c.id === 'part')?.deriveSources).toEqual(['a', 'b']);
      expect(schemeChanged).toHaveBeenCalledTimes(2);
      expect(schemeChanged.calls.mostRecent().args).toEqual([component.codings()]);
    });

    it('keeps the original sources after a cyclic choice and allows removing the reference', () => {
      starts.next(start);
      const { review } = component.pending()!;
      const [choice] = review.plan.choices;
      review.choose(choice, 'child');
      component.applyChoices(review.resolve());

      expect(review.error).toContain('zyklischen');
      expect(component.pending()?.review.plan.choices[0]).toBe(choice);
      expect(component.codings()?.variableCodings.find(c => c.id === 'part')?.deriveSources).toEqual(['a', 'New']);
      expect(schemeChanged).toHaveBeenCalledTimes(1);

      review.choose(choice, removeSource);
      expect(review.error).toBe('');
      component.applyChoices(review.resolve());
      expect(component.pending()).toBeNull();
      expect(component.codings()?.variableCodings.find(c => c.id === 'part')?.deriveSources).toEqual(['a']);
      expect(schemeChanged).toHaveBeenCalledTimes(2);
    });

    it('allows repairing a reference on an existing cycle but rejects a new edge within that cycle', () => {
      const scheme = JSON.parse(start.codingScheme!);
      scheme.variableCodings.find((c: { id: string }) => c.id === 'part').deriveSources = ['child', 'New'];
      scheme.variableCodings.find((c: { id: string }) => c.id === 'child').deriveSources = ['tail'];
      scheme.variableCodings.push({
        ...CodingFactory.createCodingVariable('tail'), sourceType: 'SUM_SCORE', deriveSources: ['part']
      });
      const command = { ...start, codingScheme: JSON.stringify(scheme) };
      [removeSource, 'child', 'a'].forEach(target => {
        starts.next(command);
        const { review } = component.pending()!;
        const [choice] = review.plan.choices;
        review.choose(choice, 'tail');
        component.applyChoices(review.resolve());
        expect(review.error).toContain('zyklischen');
        expect(component.pending()).toBeTruthy();

        review.choose(choice, target);
        component.applyChoices(review.resolve());
        expect(component.pending()).toBeNull();
        expect(component.codings()?.variableCodings.find(c => c.id === 'part')?.deriveSources)
          .toEqual(target === 'a' ? ['child', 'a'] : ['child']);
      });
    });

    it('keeps pending changes read-only on a roleless refresh and clears choices on the next start', () => {
      starts.next({ ...start, schemerConfig: { role: 'guest' } });
      starts.next(start);
      const { review } = component.pending()!;
      const [choice] = review.plan.choices;
      review.choose(choice, 'b');

      expect(component.userRole()).toBe('RO');
      expect(review.canApply()).toBeFalse();
      component.applyChoices(review.resolve());
      expect(schemeChanged).toHaveBeenCalledTimes(2);

      starts.next({ ...start, schemerConfig: { role: 'developer' } });
      expect(component.userRole()).toBe('RW_MINIMAL');
      expect(component.pending()?.review.plan.choices[0].targetId).toBe('');
      expect(component.pending()!.review.canApply()).toBeFalse();
      expect(schemeChanged).toHaveBeenCalledTimes(3);
    });
  });

  (['TRANSFER', 'START_EMPTY'] as const).forEach(decision => {
    it(`preserves the original source namespace through a Verona orphan recovery with ${decision}`, () => {
      const source = { ...CodingFactory.createCodingVariable('response'), alias: 'Other' };
      const orphan = {
        ...CodingFactory.createCodingVariable('old'), alias: 'Response', codes: [{ id: 1, score: 2 }]
      };
      const calculation = {
        ...CodingFactory.createCodingVariable('derived'),
        alias: 'Result',
        sourceType: 'SOLVER' as const,
        deriveSources: ['old', 'response'],
        sourceParameters: {
          processing: [],
          // eslint-disable-next-line no-template-curly-in-string
          solverExpression: '${Response} + 10 * ${response}'
        }
      };
      const unrelated = {
        ...calculation,
        id: 'unrelated',
        alias: 'Unrelated',
        deriveSources: ['response'],
        // eslint-disable-next-line no-template-curly-in-string
        sourceParameters: { processing: [], solverExpression: '${response} + 1' }
      };
      const original = [orphan, source, calculation, unrelated];
      starts.next({
        type: 'vosStartCommand',
        sessionId: 'orphan-with-shadowed-source',
        variables: [
          { ...createVariable('current', 'number'), alias: 'response' },
          { ...createVariable('response', 'number'), alias: 'Other' },
          { ...createVariable('caption', 'no-value'), alias: 'Caption' }
        ],
        codingScheme: JSON.stringify({ version: '3.5', variableCodings: original })
      });

      const loaded = component.codings()!.variableCodings;
      expect(loaded).toEqual(original);
      const resolved = resolveOrphanCodings(component.varList(), loaded, [decision])!;
      expect(resolved.find(coding => coding.id === 'caption')?.sourceType).toBe('BASE_NO_VALUE');
      const unaffected = resolved.find(coding => coding.id === 'unrelated')!;
      expect(CodingSchemeFactory.deriveValue(resolved, unaffected, [
        { id: 'response', value: 5, status: 'VALUE_CHANGED' }
      ])).toEqual(jasmine.objectContaining({ value: 6, status: 'VALUE_CHANGED' }));
      if (decision === 'TRANSFER') {
        expect(CodingSchemeFactory.deriveValue(resolved, resolved.find(coding => coding.id === 'derived')!, [
          { id: 'current', value: 2, status: 'VALUE_CHANGED' },
          { id: 'response', value: 5, status: 'VALUE_CHANGED' }
        ])).toEqual(jasmine.objectContaining({ value: 52, status: 'VALUE_CHANGED' }));
      } else {
        expect(resolved.find(coding => coding.id === 'derived')?.deriveSources).toEqual(['old', 'response']);
      }
      expect(loaded).toEqual(original);
    });
  });
});
