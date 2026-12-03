# Registro de fricción · cardano-starter

Trabas encontradas al armar la plantilla y cómo se resolvieron. Las fricciones
de arranque que la plantilla resuelve de antemano están en el `FRICCION.md` de
`cardano-vesting` (#1, #2, #10, #13, #14).

## Fácil

- Extraer la configuración de dos proyectos ya probados: casi todo se copió sin cambios.
- El hash del script no depende del nombre del proyecto Aiken: renombrar solo cambia el título del preámbulo de `plutus.json`, y el generador puede hacerlo con `sed` sin correr `aiken build`.

## Fricción

| # | Dónde | Qué pasó | Cómo lo resolví |
|---|---|---|---|
| 1 | oxlint | La regla `react(set-state-in-effect)` avisa al poner "cargando" con `setState` dentro del `useEffect` que dispara la lectura. | El estado de carga se deriva en el render: cada lectura tiene un id (dirección + vuelta) y, mientras la última respuesta no sea la del pedido vigente, se muestra "cargando". |
| 2 | Generador | El chequeo de "no quedan referencias a la plantilla" saltaba por el README nuevo, que la menciona a propósito. | Chequear solo los archivos que se renombran. El fallo sirvió para comprobar que el generador no deja archivos a medias. |
| 3 | Bash | `printf '%.1f'` falla con el locale de la VDI (coma decimal) en el script de medición. | `LC_ALL=C`. |
| 4 | Koios | El script de ejemplo es tan simple que su hash coincide con el de otros contratos publicados: la dirección ya tiene UTxOs ajenas en Preprod. | Ninguna: sirve como dato real para ver la lista. Al cambiar el contrato, la dirección cambia. |
| 5 | Generador | La revisión de testing encontró que el nombre `x` (válido según el README) era rechazado y que un nombre que contiene `cardano-starter` disparaba el chequeo de restos. | Regex alineada con la regla documentada y verificación positiva del valor esperado en cada archivo. |
| 6 | Koios | Una respuesta 200 con `value: "bad"` pasaba como dato y rompía el render al sumar con `BigInt`. | Validar los campos que usa la app y devolver `ChainReadError`, como cualquier fallo de Koios. |
