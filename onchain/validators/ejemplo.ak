//// Validador de ejemplo: un "candado" que solo abre el dueño.
////
//// Se bloquean fondos en la dirección del script con el datum `{ owner }` y
//// solo una tx firmada por `owner` puede gastarlos. Es el punto de partida para
//// reemplazar por el contrato real: mantené el nombre del archivo y del
//// validador, o actualizá `VALIDATOR_TITLE` en `app/src/lib/contrato.ts`.

use aiken/collection/list
use aiken/crypto.{VerificationKeyHash}
use aiken/fuzz
use cardano/transaction.{OutputReference, Transaction}

pub type Datum {
  owner: VerificationKeyHash,
}

validator ejemplo {
  spend(
    datum: Option<Datum>,
    _redeemer: Data,
    _own_ref: OutputReference,
    self: Transaction,
  ) {
    expect Some(d) = datum
    list.has(self.extra_signatories, d.owner)
  }

  else(_) {
    fail @"solo se admite el propósito spend"
  }
}

// ---------------------------------------------------------------- Tests ----

const owner_pkh: VerificationKeyHash =
  #"00000000000000000000000000000000000000000000000000000001"

const stranger_pkh: VerificationKeyHash =
  #"00000000000000000000000000000000000000000000000000000002"

const ref =
  OutputReference {
    transaction_id: #"0000000000000000000000000000000000000000000000000000000000000000",
    output_index: 0,
  }

fn tx(signers: List<VerificationKeyHash>) -> Transaction {
  Transaction { ..transaction.placeholder, extra_signatories: signers }
}

test dueno_puede_gastar() {
  ejemplo.spend(Some(Datum { owner: owner_pkh }), Void, ref, tx([owner_pkh]))
}

test dueno_entre_otros_firmantes_puede_gastar() {
  ejemplo.spend(
    Some(Datum { owner: owner_pkh }),
    Void,
    ref,
    tx([stranger_pkh, owner_pkh]),
  )
}

test tercero_no_puede_gastar() fail {
  ejemplo.spend(Some(Datum { owner: owner_pkh }), Void, ref, tx([stranger_pkh]))
}

test sin_firmas_falla() fail {
  ejemplo.spend(Some(Datum { owner: owner_pkh }), Void, ref, tx([]))
}

test sin_datum_falla() fail {
  ejemplo.spend(None, Void, ref, tx([owner_pkh]))
}

/// Property test: cualquier firmante que no sea el dueño es rechazado.
test prop_solo_el_dueno(signer via fuzz_pkh()) fail {
  ejemplo.spend(Some(Datum { owner: owner_pkh }), Void, ref, tx([signer]))
}

fn fuzz_pkh() -> Fuzzer<VerificationKeyHash> {
  fuzz.map(
    fuzz.bytearray_fixed(28),
    fn(b) {
      if b == owner_pkh {
        #"ff"
      } else {
        b
      }
    },
  )
}
