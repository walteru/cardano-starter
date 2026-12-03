import { deserializeAddress, resolveScriptHash } from "@meshsdk/core";
import { describe, expect, it } from "vitest";
import blueprint from "../plutus.json";
import onchainBlueprint from "../../../onchain/plutus.json";
import { VALIDATOR_TITLE, datumEjemplo, script, scriptAddress, scriptHash } from "./contrato";

describe("contrato de ejemplo", () => {
  it("la copia de la app del blueprint es igual a la de onchain (sync-contract)", () => {
    expect(blueprint).toEqual(onchainBlueprint);
  });

  it("el hash del blueprint coincide con el del script compilado", () => {
    expect(resolveScriptHash(script.code, "V3")).toBe(scriptHash);
    expect(blueprint.validators.find((v) => v.title === VALIDATOR_TITLE)?.hash).toBe(scriptHash);
  });

  it("la dirección es de testnet y corresponde al script", () => {
    expect(scriptAddress.startsWith("addr_test1")).toBe(true);
    expect(deserializeAddress(scriptAddress).scriptHash).toBe(scriptHash);
  });

  it("arma el datum { owner } como constructor 0 con un campo", () => {
    const pkh = "00".repeat(27) + "01";
    expect(datumEjemplo(pkh)).toEqual({ alternative: 0, fields: [pkh] });
  });
});
