import { MatDialog } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import { of, Subject } from 'rxjs';
import { CodeData, VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { DEFAULT_RESIDUAL_MANUAL_INSTRUCTION } from '../services/schemer-code-ops';
import { SchemerService } from '../services/schemer.service';
import { SingleCodeComponent } from './single-code.component';

describe('SingleCodeComponent', () => {
  let component: SingleCodeComponent;
  let open: jasmine.Spy;

  beforeEach(() => {
    open = jasmine.createSpy('open').and.returnValue({ afterClosed: () => of(true) });
    const service = {
      userRole: 'RW_MAXIMAL',
      orderOfCodeTypes: ['FULL_CREDIT', 'PARTIAL_CREDIT', 'TO_CHECK', 'NO_CREDIT', 'UNSET'],
      copySingleCode: jasmine.createSpy('copySingleCode'),
      deleteCode: jasmine.createSpy('deleteCode')
    } as unknown as SchemerService;
    component = new SingleCodeComponent(
      service,
      { open } as unknown as MatDialog,
      { instant: (key: string) => key } as unknown as TranslateService
    );
  });

  it('protects hidden rules, including a pending change when the view changes', () => {
    const code: CodeData = {
      id: 19,
      type: 'NO_CREDIT',
      score: 0,
      ruleSets: [{ rules: [] }, { rules: [{ method: 'MATCH', parameters: ['C'] }] }]
    };
    component.code = code;
    component.allCodes = [code];
    const emit = spyOn(component.codeDataChanged, 'emit');
    const reply = new Subject<boolean>();
    open.and.returnValue({ afterClosed: () => reply });
    component.codeModel = 'MANUAL_AND_RULES';
    component.setCodeType('FULL_CREDIT');
    component.codeModel = 'MANUAL_ONLY';
    reply.next(true);
    expect(component.canEditScoring).toBeFalse();
    component.setCodeType('FULL_CREDIT');
    component.setCodeInvalid();
    component.deleteCode(0);
    expect(open).toHaveBeenCalledTimes(1);
    expect(component.schemerService.deleteCode).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
    expect([code.id, code.score, code.type]).toEqual([19, 0, 'NO_CREDIT']);
    code.ruleSets = [{ rules: [] }];
    expect(component.canEditScoring).toBeTrue();
  });

  it('rechecks the code list and the consumers of a new fallback before applying a preview', () => {
    const code: CodeData = { id: 2, type: 'FULL_CREDIT', score: 1 };
    component.code = code;
    component.allCodes = [code];
    component.variableCoding = { id: 'a', sourceType: 'BASE', codes: component.allCodes };
    const variableCodings = [component.variableCoding, {
      id: 'total',
      sourceType: 'SUM_CODE',
      deriveSources: ['a'],
      codes: [{ id: 0, type: 'RESIDUAL_AUTO', score: 0 }]
    }];
    Object.assign(component.schemerService, { codingScheme: { variableCodings } });
    const emit = spyOn(component.codeDataChanged, 'emit');
    const reply = new Subject<boolean>();
    open.and.returnValue({ afterClosed: () => reply });
    component.setCodeType('RESIDUAL_AUTO');
    expect(open.calls.mostRecent().args[1].data.content).toContain('code.change-type.dependents');
    component.allCodes.push({ id: 3, type: 'NO_CREDIT' });
    reply.next(true);
    component.setCodeType('RESIDUAL_AUTO');
    variableCodings.pop();
    reply.next(true);
    expect(code.type).toBe('FULL_CREDIT');
    expect(emit).not.toHaveBeenCalled();
  });

  it('blocks a stale fallback preview if another source gains a scoring combination', () => {
    const code: CodeData = { id: 2, type: 'FULL_CREDIT', score: 1 };
    component.code = code;
    component.allCodes = [code];
    component.variableCoding = { id: 'a', sourceType: 'BASE', codes: component.allCodes };
    const other = { id: 2 };
    const variableCodings: VariableCodingData[] = [
      component.variableCoding,
      { id: 'b', sourceType: 'BASE', codes: [other] },
      {
        id: 'd',
        sourceType: 'SUM_CODE',
        deriveSources: ['a', 'b'],
        codes: [
          { id: 9, score: 4, ruleSets: [{ rules: [{ method: 'MATCH', parameters: ['4'] }] }] },
          { id: 0, type: 'RESIDUAL_AUTO', score: 0 }
        ]
      }
    ];
    Object.assign(component.schemerService, { codingScheme: { variableCodings } });
    const emit = spyOn(component.codeDataChanged, 'emit');
    const reply = new Subject<boolean>();
    open.and.returnValue({ afterClosed: () => reply });
    component.setCodeType('RESIDUAL_AUTO');
    expect(open.calls.mostRecent().args[1].data.content).toContain('code.change-type.dependents');
    other.id = 1;
    reply.next(true);
    expect(open.calls.mostRecent().args[1].data.content).toBe('code.change-type.unsafe-fallback');
    expect(code).toEqual({ id: 2, type: 'FULL_CREDIT', score: 1 });
    code.type = 'RESIDUAL_AUTO';
    code.id = 'INVALID';
    other.id = 4;
    component.setCodeValid();
    expect(code.id).toBe('INVALID');
    expect(emit).not.toHaveBeenCalled();
  });

  it('keeps the original and emits nothing on cancel or a stale confirmation', () => {
    const code: CodeData = {
      id: 2, type: 'FULL_CREDIT', score: 2, ruleSets: [{ rules: [{ method: 'MATCH', parameters: ['A'] }] }]
    };
    component.code = code;
    component.allCodes = [code];
    const original = JSON.stringify(code);
    const emit = spyOn(component.codeDataChanged, 'emit');
    const reply = new Subject<boolean>();
    open.and.returnValue({ afterClosed: () => reply });
    component.setCodeType('RESIDUAL');
    reply.next(false);
    component.setCodeType('NO_CREDIT');
    Object.assign(component.schemerService, { userRole: 'RO' });
    reply.next(true);
    component.setCodeType('RESIDUAL_AUTO');
    expect(open).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(code)).toBe(original);
    expect(emit).not.toHaveBeenCalled();
  });

  it('confirms removal of the standard instruction even when the score is unchanged', () => {
    component.code = {
      id: 0, type: 'RESIDUAL', score: 0, manualInstruction: DEFAULT_RESIDUAL_MANUAL_INSTRUCTION
    };
    component.allCodes = [component.code];
    const emit = spyOn(component.codeDataChanged, 'emit');
    open.and.returnValues({ afterClosed: () => of(false) }, { afterClosed: () => of(true) });
    component.setCodeType('NO_CREDIT');
    expect(open.calls.mostRecent().args[1].data.content).toBe('code.change-type.instruction');
    expect(component.code.manualInstruction).toBe(DEFAULT_RESIDUAL_MANUAL_INSTRUCTION);
    expect(emit).not.toHaveBeenCalled();
    component.setCodeType('NO_CREDIT');
    expect(component.code.manualInstruction).toBe('');
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it('rejects edits and change notifications after losing write access', () => {
    component.code = { id: 5, type: 'RESIDUAL_AUTO' };
    component.allCodes = [component.code];
    const emit = spyOn(component.codeDataChanged, 'emit');
    Object.assign(component.schemerService, { userRole: 'RO' });
    component.setCodeInvalid();
    component.setCodeValid();
    component.deleteCode(0);
    component.setCodeChanged();
    expect(component.code.id).toBe(5);
    expect(component.schemerService.deleteCode).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
  });

  it('does not apply the preview to the next selection', () => {
    const first: CodeData = { id: 1, type: 'FULL_CREDIT', score: 2 };
    component.code = first;
    const emit = spyOn(component.codeDataChanged, 'emit');
    const reply = new Subject<boolean>();
    open.and.returnValue({ afterClosed: () => reply });
    component.setCodeType('NO_CREDIT');
    component.code = { id: 2, type: 'FULL_CREDIT', score: 1 };
    reply.next(true);
    expect(first.score).toBe(2);
    expect(component.code.score).toBe(1);
    expect(emit).not.toHaveBeenCalled();
  });

  it('allows a single closing code to change type and rejects a conflicting replacement', () => {
    const first: CodeData = { id: 1, type: 'FULL_CREDIT', score: 2 };
    const closing: CodeData = { id: 0, type: 'RESIDUAL', score: 0 };
    component.allCodes = [first, closing];
    component.code = first;
    component.setCodeType('RESIDUAL_AUTO');
    expect(first.type).toBe('FULL_CREDIT');
    component.code = closing;
    component.setCodeType('RESIDUAL_AUTO');
    expect(closing.type).toBe('RESIDUAL_AUTO');
    expect(open).not.toHaveBeenCalled();
  });

  it('setCodeType should add default manualInstruction for RESIDUAL_AUTO', () => {
    component.code = {
      id: 1,
      type: 'FULL_CREDIT',
      label: '',
      score: 1,
      manualInstruction: ''
    } as unknown as CodeData;
    const emitSpy = spyOn(component.codeDataChanged, 'emit');

    component.setCodeType('RESIDUAL_AUTO');

    expect(component.code.type).toBe('RESIDUAL_AUTO');
    expect(component.code.manualInstruction).toBe(DEFAULT_RESIDUAL_MANUAL_INSTRUCTION);
    expect(emitSpy).toHaveBeenCalledWith(component.code);
  });

  it('setCodeType should not overwrite existing manualInstruction', () => {
    component.code = {
      id: 1,
      type: 'FULL_CREDIT',
      label: '',
      score: 1,
      manualInstruction: '<p>custom</p>'
    } as unknown as CodeData;

    component.setCodeType('RESIDUAL_AUTO');

    expect(component.code.manualInstruction).toBe('<p>custom</p>');
  });

  it('should show RESIDUAL_AUTO manual instructions only for SOLVER codings', () => {
    component.code = {
      id: 0,
      type: 'RESIDUAL_AUTO',
      label: '',
      score: 0,
      manualInstruction: DEFAULT_RESIDUAL_MANUAL_INSTRUCTION
    } as unknown as CodeData;

    component.sourceType = 'BASE';
    expect(component.showManualOnlyInstruction()).toBeFalse();
    expect(component.showSideInstruction()).toBeFalse();
    expect(component.suppressResidualAutoWarning()).toBeFalse();

    component.sourceType = 'SOLVER';
    expect(component.showManualOnlyInstruction()).toBeTrue();
    expect(component.showSideInstruction()).toBeTrue();
    expect(component.suppressResidualAutoWarning()).toBeTrue();
  });

  it('should suppress the RESIDUAL_AUTO warning for all codes in SOLVER codings', () => {
    component.code = {
      id: 1,
      type: 'FULL_CREDIT',
      label: '',
      score: 1,
      manualInstruction: '<p>instruction</p>'
    } as unknown as CodeData;

    component.sourceType = 'BASE';
    expect(component.suppressResidualAutoWarning()).toBeFalse();

    component.sourceType = 'SOLVER';
    expect(component.suppressResidualAutoWarning()).toBeTrue();
  });

  describe('invalid toggle', () => {
    const residual = (id: number | string) => ({
      id,
      type: 'RESIDUAL',
      label: '',
      score: 0,
      manualInstruction: ''
    } as unknown as CodeData);

    it('marks a residual code invalid and back for a writing role', () => {
      const emitSpy = spyOn(component.codeDataChanged, 'emit');
      component.code = residual(1);
      component.allCodes = [component.code];

      component.setCodeInvalid();
      expect(component.code.id).toBe('INVALID');

      component.setCodeValid();
      expect(component.code.id).toBe(0);
      expect(emitSpy).toHaveBeenCalledTimes(2);
    });

    it('leaves the code id alone for a read-only role (#308)', () => {
      Object.assign(component.schemerService, { userRole: 'RO' });
      const emitSpy = spyOn(component.codeDataChanged, 'emit');
      component.code = residual(1);
      component.allCodes = [component.code];

      component.setCodeInvalid();
      expect(component.code.id).toBe(1);

      component.code.id = 'INVALID';
      component.setCodeValid();
      expect(component.code.id).toBe('INVALID');
      expect(emitSpy).not.toHaveBeenCalled();
    });
  });
});
