import {
  createFormulaEngine,
  FormulaError,
  isFormula,
  isFormulaError,
  type FormulaValue,
} from "@prt-ts/advance-data-grid/formulas"
import { describe, expect, test } from "vitest"

test("arithmetic follows spreadsheet precedence", () => {
  const engine = createFormulaEngine()

  expect(engine.evaluate("=1+2*3")).toBe(7)
  expect(engine.evaluate("=(1+2)*3")).toBe(9)
  expect(engine.evaluate("=2^3^2")).toBe(64)
  expect(engine.evaluate("=-2^2")).toBe(4)
  expect(engine.evaluate("=10/4-1")).toBe(1.5)
  expect(engine.evaluate("=50%*8")).toBe(4)
  expect(engine.evaluate("=1.5e2+0.5")).toBe(150.5)
})

test("comparisons return TRUE or FALSE, comparing text without case", () => {
  const engine = createFormulaEngine()

  expect(engine.evaluate("=3>2")).toBe(true)
  expect(engine.evaluate("=3<=2")).toBe(false)
  expect(engine.evaluate("=2<>2")).toBe(false)
  expect(engine.evaluate('="apple"="APPLE"')).toBe(true)
  expect(engine.evaluate('="a"<"b"')).toBe(true)
  expect(engine.evaluate("=1+1=2")).toBe(true)
  expect(engine.evaluate('="Total: "&10*2')).toBe("Total: 20")
})

test("cell references read other cells, and formulas see the cells they use change", () => {
  const engine = createFormulaEngine()
  engine.setCells({ A2: 4, C2: 2.5, D2: "=A2*C2", E2: "=D2+$A$2" })

  expect(engine.getValue("D2")).toBe(10)
  expect(engine.getValue("E2")).toBe(14)
  expect(engine.getCell("D2")).toBe("=A2*C2")

  engine.setCell("A2", 10)

  expect(engine.getValue("D2")).toBe(25)
  expect(engine.getValue("E2")).toBe(35)
})

test("empty cells count as zero in arithmetic and as empty text when joined", () => {
  const engine = createFormulaEngine()
  engine.setCells({ A1: "=B1+1", A2: '="x"&B1&"y"' })

  expect(engine.getValue("B1")).toBeNull()
  expect(engine.getValue("A1")).toBe(1)
  expect(engine.getValue("A2")).toBe("xy")
})

test("range references pass a block of cells to a function", () => {
  const engine = createFormulaEngine()
  engine.setCells({
    B2: 1,
    B3: 2,
    B4: "=B2+B3",
    B5: "label",
    C2: 10,
    C3: 20,
    A1: "=SUM(B2:B10)",
    A2: "=SUM(B2:C3)",
    A3: "=SUM(c3:b2)",
  })

  expect(engine.getValue("A1")).toBe(6)
  expect(engine.getValue("A2")).toBe(33)
  expect(engine.getValue("A3")).toBe(33)

  engine.setCell("B10", 100)

  expect(engine.getValue("A1")).toBe(106)
})

describe("common functions", () => {
  const engine = createFormulaEngine()
  engine.setCells({
    A1: 3,
    A2: 5,
    A3: "seven",
    A4: true,
    A6: 9,
    B1: "North",
    B2: "south",
    B3: "North",
    B4: "East",
    B5: "",
    B6: "North",
  })

  test.each([
    ["=SUM(A1:A6)", 17],
    ['=SUM(1, "2", TRUE)', 4],
    ["=SUM(A3)", 0],
    ["=AVERAGE(A1:A6)", 17 / 3],
    ["=AVERAGE(2, 4)", 3],
    ["=MIN(A1:A6)", 3],
    ["=MAX(A1:A6, 20)", 20],
    ["=MIN(B1:B2)", 0],
    ["=COUNT(A1:A6)", 3],
    ['=COUNT(1, "2", "x")', 2],
    ["=COUNTA(A1:A6)", 5],
    ["=COUNTBLANK(B1:B6)", 1],
    ["=PRODUCT(A1:A2, 2)", 30],
    ['=IF(A1>2, "big", "small")', "big"],
    ['=IF(A1>5, "big", "small")', "small"],
    ["=IF(A1>5, 1)", false],
    ["=IF(TRUE, 1, 1/0)", 1],
    ['=IFERROR(1/0, "none")', "none"],
    ['=IFERROR(4, "none")', 4],
    ["=AND(A1>1, A2>1)", true],
    ["=OR(A1>4, A2>4)", true],
    ["=NOT(A1>1)", false],
    ["=ROUND(2.675, 2)", 2.68],
    ["=ROUND(-2.5, 0)", -3],
    ["=ROUND(1234, -2)", 1200],
    ["=ROUND(2.4)", 2],
    ["=ROUNDUP(1.21, 1)", 1.3],
    ["=ROUNDDOWN(-1.29, 1)", -1.2],
    ["=ABS(-4)", 4],
    ["=INT(-1.5)", -2],
    ["=MOD(-7, 3)", 2],
    ["=POWER(2, 10)", 1024],
    ["=SQRT(16)", 4],
    ['=CONCAT(B1, "-", A1, "-", A4)', "North-3-TRUE"],
    ["=CONCAT(B1:B3)", "NorthsouthNorth"],
    ['=CONCATENATE("a", 1.5)', "a1.5"],
    ["=CONCAT(0.1+0.2)", "0.3"],
    ['=LEN("hello")', 5],
    ["=UPPER(B2)", "SOUTH"],
    ["=LOWER(B1)", "north"],
    ['=TRIM("  a   b  ")', "a b"],
    ['=LEFT("spreadsheet", 6)', "spread"],
    ['=LEFT("abc")', "a"],
    ['=RIGHT("spreadsheet", 5)', "sheet"],
    ['=MID("spreadsheet", 3, 4)', "read"],
    ['=COUNTIF(B1:B6, "north")', 3],
    ['=COUNTIF(A1:A6, ">4")', 2],
    ['=COUNTIF(B1:B6, "<>North")', 3],
    ['=COUNTIF(B1:B6, "*th")', 4],
    ['=SUMIF(A1:A6, ">=5")', 14],
    ['=SUMIF(B1:B6, "North", A1:A6)', 12],
    ['=AVERAGEIF(B1:B6, "North", A1:A6)', 6],
    ["=ISBLANK(A5)", true],
    ["=ISNUMBER(A1)", true],
    ["=ISTEXT(A3)", true],
    ["=ISERROR(1/0)", true],
    ["=sum(a1, a2)", 8],
  ])("%s gives %s", (formula, expected) => {
    expect(engine.evaluate(formula)).toBe(expected)
  })
})

const errorCode = (value: FormulaValue) =>
  isFormulaError(value) ? value.code : `not an error: ${String(value)}`

describe("errors are spreadsheet-style error values", () => {
  const engine = createFormulaEngine()
  engine.setCells({ A1: "text", A2: "=1/0", A3: "=A2+1", A4: "=SUM(A1:A3)" })

  test.each([
    ["=1/0", "#DIV/0!"],
    ["=A1*2", "#VALUE!"],
    ["=SQRT(-1)", "#NUM!"],
    ["=NOSUCHFUNCTION(1)", "#NAME?"],
    ["=Revenue*2", "#NAME?"],
    ["=ROUND()", "#N/A"],
    ["=1+", "#ERROR!"],
    ["=SUM(1,2", "#ERROR!"],
    ["=(1+2))", "#ERROR!"],
    ['="unclosed', "#ERROR!"],
    ["=A1:A3", "#VALUE!"],
    ["=AVERAGE(A1)", "#DIV/0!"],
  ])("%s gives %s", (formula, code) => {
    expect(errorCode(engine.evaluate(formula))).toBe(code)
  })

  test("an error flows into the formulas that use it", () => {
    expect(errorCode(engine.getValue("A3"))).toBe("#DIV/0!")
    expect(errorCode(engine.getValue("A4"))).toBe("#DIV/0!")
  })

  test("an error value reads as its code and explains itself", () => {
    const value = engine.getValue("A2")

    expect(value).toBeInstanceOf(FormulaError)
    expect(String(value)).toBe("#DIV/0!")
    expect((value as FormulaError).message).toBeTruthy()
  })

  test("a formula that cannot be read is still stored as typed", () => {
    engine.setCell("B1", "=1+")

    expect(engine.getCell("B1")).toBe("=1+")
    expect(errorCode(engine.getValue("B1"))).toBe("#ERROR!")
  })
})

describe("circular references", () => {
  test("a formula that uses its own cell gives #CYCLE!", () => {
    const engine = createFormulaEngine()
    engine.setCell("A1", "=A1+1")

    expect(errorCode(engine.getValue("A1"))).toBe("#CYCLE!")
  })

  test("every cell in a loop gives #CYCLE!, and cells that use the loop get the error", () => {
    const engine = createFormulaEngine()
    engine.setCells({
      A1: "=B1+1",
      B1: "=C1+1",
      C1: "=A1+1",
      D1: "=C1*2",
      E1: 5,
    })

    expect(errorCode(engine.getValue("D1"))).toBe("#CYCLE!")
    expect(errorCode(engine.getValue("A1"))).toBe("#CYCLE!")
    expect(errorCode(engine.getValue("B1"))).toBe("#CYCLE!")
    expect(errorCode(engine.getValue("C1"))).toBe("#CYCLE!")
    expect(engine.getValue("E1")).toBe(5)
  })

  test("a range that includes the formula's own cell is circular", () => {
    const engine = createFormulaEngine()
    engine.setCells({ A1: 1, A2: 2, A3: "=SUM(A1:A3)" })

    expect(errorCode(engine.getValue("A3"))).toBe("#CYCLE!")
  })

  test("breaking the loop recalculates the cells", () => {
    const engine = createFormulaEngine()
    engine.setCells({ A1: "=B1+1", B1: "=A1+1" })
    expect(errorCode(engine.getValue("A1"))).toBe("#CYCLE!")

    engine.setCell("B1", 10)

    expect(engine.getValue("A1")).toBe(11)
  })

  test("two formulas using the same cell are not a loop", () => {
    const engine = createFormulaEngine()
    engine.setCells({ A1: 2, B1: "=A1*2", C1: "=A1+B1" })

    expect(engine.getValue("C1")).toBe(6)
  })
})

describe("custom functions", () => {
  test("functions given at creation are callable by name in any case", () => {
    const engine = createFormulaEngine({
      functions: {
        TAX: (amount) => (typeof amount === "number" ? amount * 0.2 : null),
      },
    })
    engine.setCells({ A1: 50, B1: "=tax(A1)+A1" })

    expect(engine.getValue("B1")).toBe(60)
  })

  test("a registered function receives ranges as rows of values", () => {
    const engine = createFormulaEngine()
    const received: unknown[] = []
    engine.registerFunction("SPREAD", (range) => {
      received.push(range)
      const numbers = (range as number[][]).flat()
      return Math.max(...numbers) - Math.min(...numbers)
    })
    engine.setCells({ A1: 4, A2: 9, B1: 1, B2: 6 })

    expect(engine.evaluate("=SPREAD(A1:B2)")).toBe(8)
    expect(received).toEqual([
      [
        [4, 1],
        [9, 6],
      ],
    ])
  })

  test("registering a function recalculates formulas that were waiting for it", () => {
    const engine = createFormulaEngine()
    engine.setCell("A1", "=DOUBLE(21)")
    expect(errorCode(engine.getValue("A1"))).toBe("#NAME?")

    engine.registerFunction("double", (n) => Number(n) * 2)

    expect(engine.getValue("A1")).toBe(42)
  })

  test("a custom function can replace a built-in one", () => {
    const engine = createFormulaEngine({ functions: { SUM: () => "custom" } })

    expect(engine.evaluate("=SUM(1, 2)")).toBe("custom")
  })

  test("errors in arguments reach the result without calling the function", () => {
    let calls = 0
    const engine = createFormulaEngine({
      functions: { COUNTME: () => ++calls },
    })

    expect(errorCode(engine.evaluate("=COUNTME(1/0)"))).toBe("#DIV/0!")
    expect(calls).toBe(0)
  })

  test("a function that throws gives #VALUE! with its message", () => {
    const engine = createFormulaEngine({
      functions: {
        STRICT: () => {
          throw new Error("STRICT needs a positive number")
        },
      },
    })
    const value = engine.evaluate("=STRICT(-1)")

    expect(errorCode(value)).toBe("#VALUE!")
    expect((value as FormulaError).message).toBe(
      "STRICT needs a positive number"
    )
  })

  test("a function can return an error value of its own", () => {
    const engine = createFormulaEngine({
      functions: {
        LOOKUPRATE: () => new FormulaError("#N/A", "No rate for that region"),
      },
    })

    expect(errorCode(engine.evaluate("=LOOKUPRATE(1)"))).toBe("#N/A")
  })
})

test("plain values are stored as given and are not formulas", () => {
  const engine = createFormulaEngine()
  engine.setCells({ A1: "1+1", A2: 7, A3: false })

  expect(engine.getValue("A1")).toBe("1+1")
  expect(engine.getValue("A2")).toBe(7)
  expect(engine.getValue("A3")).toBe(false)
  expect(isFormula("=A1")).toBe(true)
  expect(isFormula("A1")).toBe(false)
})

test("clearing a cell makes it empty again", () => {
  const engine = createFormulaEngine()
  engine.setCells({ A1: 5, B1: "=ISBLANK(A1)" })
  expect(engine.getValue("B1")).toBe(false)

  engine.setCell("A1", null)

  expect(engine.getCell("A1")).toBeNull()
  expect(engine.getValue("B1")).toBe(true)
})

test("an address that is not like A1 is refused", () => {
  const engine = createFormulaEngine()

  expect(() => engine.setCell("not a cell", 1)).toThrow(/A1/)
})
