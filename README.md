# cardano-starter

Plantilla de arranque para una dApp de Cardano (Preprod): contrato en **Aiken**
(Plutus V3) y app **React + Vite + Mesh** que conecta una wallet CIP-30 y lee
UTxOs a través de un proxy `/koios`, con tests, lint y CI de dos jobs.
Un script crea un proyecto nuevo con el nombre elegido.

Sale de la configuración ya probada en
[`cardano-vesting`](https://github.com/walteru/cardano-vesting) y
[`aiken-oneshot-nft`](https://github.com/walteru/aiken-oneshot-nft): resuelve de
antemano las trabas de arranque que costaron horas allí (polyfills de Node para
Mesh, CORS de Koios, `aiken-lang/fuzz`, CI y sincronización del blueprint).

## Crear un proyecto

Requisitos: Node 22 (`nvm use`), `git`, `rsync` y `bash`. (El repo todavía no
está publicado en GitHub: por ahora se usa la copia local.)

```bash
git clone https://github.com/walteru/cardano-starter
cardano-starter/scripts/nuevo-proyecto.sh mi-dapp      # crea ./mi-dapp al lado de la plantilla
cd mi-dapp/onchain && npm i && npm run check           # tests del contrato
cd ../app && npm i && npm test && npm run dev          # http://localhost:5180
```

`scripts/nuevo-proyecto.sh <nombre> [directorio-padre]`:

- `<nombre>`: de 1 a 50 caracteres entre minúsculas, dígitos y guiones; empieza
  con letra y no termina en guion (`mi-dapp`, `x`).
- Copia la plantilla sin `.git`, `node_modules`, `dist`, `build` ni `scripts/`;
  renombra paquetes, proyecto Aiken, título de la página y preámbulo de los dos
  `plutus.json` (el hash del script no cambia); escribe un README y un
  `FRICCION.md` propios e inicializa un repo git vacío en `main` (sin commits ni
  remoto).
- Nunca pisa nada: reserva el destino con `mkdir` (falla si existe, incluso con
  dos ejecuciones simultáneas), arma el proyecto en un directorio temporal y lo
  mueve al final; un fallo no deja archivos a medias. Antes de mover, verifica
  el nombre esperado en cada archivo renombrado.

## Tiempo de arranque (objetivo: menos de 5 minutos)

Medido el 2/12/2026 en la VDI (Linux, 12 CPU, Node 22.17.0, npm 11.21.1), desde
una copia limpia de los archivos versionados, con
`generador → npm i (onchain) → aiken check → npm i (app) → npm test → npm run dev`
hasta que `/koios/tip` responde 200:

| Caché de npm | Total |
|---|---|
| Vacía (`npm_config_cache` nuevo; descarga ~59 MB) | **20,8 s** y **21,6 s** (dos corridas) |
| Con caché | **14,0 s** |

En ambos casos el `build/` de Aiken arranca vacío, así que `aiken check`
descarga stdlib y fuzz desde GitHub (~6 s). No incluye clonar desde GitHub ni
instalar Node. Con una red lenta los `npm i` son lo que más crece.

## Qué trae

| Ruta | Qué es |
|---|---|
| `onchain/validators/ejemplo.ak` | Validador de ejemplo (solo el dueño del datum `{ owner }` puede gastar) con 6 tests, uno de ellos property test. |
| `onchain/aiken.toml` | Aiken v1.1.24 (npm `@aiken-lang/aiken`), Plutus V3, stdlib v4.0.0 y `aiken-lang/fuzz` v3.0.0. |
| `onchain/plutus.json`, `app/src/plutus.json` | Blueprint CIP-57; `npm run sync-contract` regenera y copia. |
| `app/src/lib/contrato.ts` | Script, hash, dirección y datum leídos del blueprint. |
| `app/src/lib/koios.ts` | Lectura de UTxOs vía Koios que **propaga errores** (el `KoiosProvider` de Mesh 1.9 los convierte en lista vacía) y rechaza respuestas con campos inválidos, más `totalLovelace` y `formatAda`. |
| `app/src/App.tsx` | Conectar wallet CIP-30 (rechaza mainnet) y listar UTxOs de la dirección de cambio de la wallet y del contrato, con carga, vacío, error y "Actualizar". Mobile first. |
| `app/vite.config.ts` | Polyfills de Node para Mesh y proxy `/koios` → `https://preprod.koios.rest/api/v1`. |
| `.github/workflows/ci.yml` | `onchain`: `aiken fmt --check`, `aiken check -D`, `aiken build` y blueprint al día. `app`: `npm ci`, blueprints iguales, lint, test y build. |

Tests: Aiken 6; Vitest 19 en 2 archivos (`koios.test.ts` 15, `contrato.test.ts` 4).

## Trabajar sobre la plantilla

```bash
cd onchain && npm i && npm run check && npm run build
cd ../app && npm i && npm run sync-contract && npm run lint && npm test && npm run build
scripts/nuevo-proyecto.sh prueba /tmp     # probar el generador
```

Las plantillas del README y del registro de fricción del proyecto generado
están en `scripts/README.proyecto.md` y `scripts/FRICCION.proyecto.md`.

## Fuera de alcance

Varios templates o frameworks, publicar en npm y redes distintas de Preprod.

## Licencia

MIT.
