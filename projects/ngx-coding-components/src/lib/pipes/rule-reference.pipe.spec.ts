import { RuleReferencePipe } from './rule-reference.pipe';

describe('RuleReferencePipe', () => {
  let pipe: RuleReferencePipe;

  beforeEach(() => {
    pipe = new RuleReferencePipe();
  });

  it('should return 1-based index for non-negative numbers', () => {
    expect(pipe.transform(0)).toBe('1');
    expect(pipe.transform(4)).toBe('5');
  });

  it('should return "-" for negative numbers', () => {
    expect(pipe.transform(-1)).toBe('-');
  });

  it('should return special letters for SUM, LENGTH and ANY_OPEN', () => {
    expect(pipe.transform('SUM', 'array')).toBe('S');
    expect(pipe.transform('LENGTH', 'array')).toBe('L');
    expect(pipe.transform('ANY_OPEN', 'array')).toBe('O');
  });

  it('distinguishes all array values from an unrestricted fragment', () => {
    expect(pipe.transform('ANY', 'array')).toBe('A');
    expect(pipe.transform('ANY_OPEN', 'array')).toBe('O');
    expect(pipe.transform(undefined)).toBe('-');
    expect(pipe.transform(-1)).toBe('-');
    (['ANY', 'SUM', 'LENGTH', 'ANY_OPEN', -2, 0.5] as const).forEach(value => {
      expect(pipe.transform(value)).toBe('!');
    });
  });
});
