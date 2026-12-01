export class CodebookGenerationError extends Error {
  override name = 'CodebookGenerationError';
  readonly unitKey?: string;

  constructor(message?: string, options?: ErrorOptions & { unitKey?: string }) {
    super(message, options);
    this.unitKey = options?.unitKey;
  }
}
