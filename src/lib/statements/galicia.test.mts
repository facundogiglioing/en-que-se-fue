import assert from "node:assert/strict";
import { test } from "node:test";
import { galiciaVisaParser } from "./galicia";

test("includes consolidated refunds but ignores previous payments", () => {
  const statement = [
    "CONSOLIDADO",
    "SALDO ANTERIOR 483.214,94 63,04",
    "11-11-26 SU PAGO EN PESOS -483.214,94",
    "11-11-26 SU PAGO EN USD -63,04",
    "13-11-26 DEV.IMP. RG 5617 30%( 52007,44) -15.602,23",
    "11-11-26 TRANSFERENCIA DEUDA 63,04 TC1.000,00 63.040,00 -63,04",
    "DETALLE DEL CONSUMO",
    "20-11-26 SUSHI RECOLETA 238.500,00",
    "TOTAL A PAGAR 380.820,74",
  ].join("\n");

  const parsed = galiciaVisaParser.parse(statement);

  assert.deepEqual(
    parsed.movements.map(({ description, amountArs }) => ({
      description,
      amountArs,
    })),
    [
      {
        description: "Transferencia de deuda (saldo en USD convertido a pesos)",
        amountArs: 63040,
      },
      {
        description: "DEV.IMP. RG 5617 30%( 52007,44)",
        amountArs: -15602.23,
      },
      { description: "SUSHI RECOLETA", amountArs: 238500 },
    ],
  );
});
