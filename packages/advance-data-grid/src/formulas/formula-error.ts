export type FormulaErrorCode =
  | "#DIV/0!"
  | "#VALUE!"
  | "#REF!"
  | "#NAME?"
  | "#NUM!"
  | "#N/A"
  | "#ERROR!"
  | "#CYCLE!"

export class FormulaError {
  constructor(
    readonly code: FormulaErrorCode,
    readonly message?: string
  ) {}

  toString() {
    return this.code
  }
}

export function isFormulaError(value: unknown): value is FormulaError {
  return value instanceof FormulaError
}
