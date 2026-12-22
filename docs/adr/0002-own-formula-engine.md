# Our own formula engine, not HyperFormula

HyperFormula is the obvious ready-made engine for spreadsheet formulas. Its licence is GPLv3 or paid, and either one would bind every consumer of an MIT-licensed library. So formulas use our own engine, which covers the common spreadsheet functions and cell references, and lives behind the `/formulas` entry point.
