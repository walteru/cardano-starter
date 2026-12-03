# __NOMBRE__

dApp de Cardano (Preprod) creada con la plantilla `cardano-starter`:
contrato en Aiken (Plutus V3) y app React + Vite + Mesh que conecta una wallet
CIP-30 y lee UTxOs a través del proxy `/koios`.

## Requisitos

- Node 22 (`nvm use`).
- Una wallet CIP-30 (Lace) en **Preprod** con tADA del
  [faucet](https://docs.cardano.org/cardano-testnets/tools/faucet).

## Arranque

```bash
cd onchain && npm i && npm run check      # tests del contrato
cd ../app && npm i && npm test            # tests off-chain
npm run dev                               # http://localhost:5180
```

## Estructura

| Ruta | Qué es |
|---|---|
| `onchain/validators/ejemplo.ak` | Validador de ejemplo (solo el dueño del datum puede gastar) y sus tests. |
| `onchain/plutus.json` | Blueprint CIP-57 generado por `aiken build`. |
| `app/src/lib/contrato.ts` | Lee el blueprint: script, hash, dirección y datum. |
| `app/src/lib/koios.ts` | Lectura de UTxOs vía Koios que propaga errores. |
| `app/src/App.tsx` | Conexión de wallet y listado de UTxOs (dirección de cambio y contrato). |
| `app/vite.config.ts` | Polyfills de Node para Mesh y proxy `/koios` → Koios Preprod. |
| `.github/workflows/ci.yml` | CI: `onchain` (fmt, check, build, blueprint al día) y `app` (blueprint igual, lint, test, build). |

## Comandos

| Dónde | Comando | Qué hace |
|---|---|---|
| `onchain` | `npm run check` | `aiken check`: tests del contrato. |
| `onchain` | `npm run build` | `aiken build`: regenera `plutus.json`. |
| `onchain` | `npm run fmt` | `aiken fmt`. |
| `app` | `npm run sync-contract` | `aiken build` y copia `plutus.json` a `app/src/`. |
| `app` | `npm test` / `npm run lint` / `npm run build` | Vitest / oxlint / `tsc -b && vite build`. |
| `app` | `npm run dev` | Servidor local con el proxy `/koios`. |

Si cambiás el contrato, corré `npm run sync-contract` y commiteá los dos
`plutus.json`: el CI verifica que estén al día y que sean iguales. Si renombrás
el validador, actualizá `VALIDATOR_TITLE` en `app/src/lib/contrato.ts`.

## Despliegue

`npm run build` genera `app/dist/`, un sitio estático. En el servidor hace falta
el mismo proxy que da Vite en desarrollo, por ejemplo con nginx:

```nginx
location /koios/ {
    proxy_pass https://preprod.koios.rest/api/v1/;
    proxy_set_header Host preprod.koios.rest;
    proxy_ssl_server_name on;
    proxy_set_header Authorization "";
}
```

O compilá con `VITE_KOIOS_URL=https://preprod.koios.rest/api/v1` si el navegador
recibe bien los headers CORS de Koios.

## Fricción

Cada traba se anota en [`FRICCION.md`](FRICCION.md).
