import { BrowserWallet, deserializeAddress, type UTxO, type Wallet } from "@meshsdk/core";
import { useCallback, useEffect, useState } from "react";
import { NETWORK, scriptAddress } from "./lib/contrato";
import { formatAda, koiosUtxoFetcher, totalLovelace } from "./lib/koios";
import "./App.css";

// Koios público (sin API key) a través del proxy /koios: ver vite.config.ts.
// VITE_KOIOS_URL permite apuntar a otro endpoint al desplegar.
const KOIOS_URL: string = import.meta.env.VITE_KOIOS_URL ?? `${window.location.origin}/koios`;
const fetchUtxos = koiosUtxoFetcher(KOIOS_URL);

const explorer = (path: string): string => `https://${NETWORK}.cardanoscan.io/${path}`;
const short = (s: string, n = 8): string => (s.length > 2 * n ? `${s.slice(0, n)}…${s.slice(-n)}` : s);

/** Mensaje legible de un error de Mesh o de la wallet (CIP-30 rechaza con objetos). */
function errorText(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "info" in e) return String((e as { info: unknown }).info);
  return JSON.stringify(e);
}

type Lectura =
  | { estado: "cargando" }
  | { estado: "ok"; utxos: UTxO[] }
  | { estado: "error"; mensaje: string };

/** UTxOs de una dirección leídas por Koios, con carga, vacío, error y reintento. */
function useUtxos(address: string | null): { lectura: Lectura | null; recargar: () => void } {
  const [vuelta, setVuelta] = useState(0);
  const recargar = useCallback((): void => setVuelta((v) => v + 1), []);
  // Cada lectura se identifica por dirección + vuelta: mientras la última
  // respuesta no sea la del pedido vigente, se muestra "cargando".
  const pedido = address ? `${address}#${vuelta}` : null;
  const [respuesta, setRespuesta] = useState<{ pedido: string; lectura: Lectura } | null>(null);

  useEffect(() => {
    if (!address || !pedido) return;
    let vigente = true;
    fetchUtxos(address)
      .then((utxos) => vigente && setRespuesta({ pedido, lectura: { estado: "ok", utxos } }))
      .catch(
        (e: unknown) =>
          vigente && setRespuesta({ pedido, lectura: { estado: "error", mensaje: errorText(e) } }),
      );
    return () => {
      vigente = false;
    };
  }, [address, pedido]);

  if (!pedido) return { lectura: null, recargar };
  return {
    lectura: respuesta?.pedido === pedido ? respuesta.lectura : { estado: "cargando" },
    recargar,
  };
}

function ListaUtxos({ titulo, address, id }: { titulo: string; address: string; id: string }) {
  const { lectura, recargar } = useUtxos(address);
  return (
    <section className="card" aria-labelledby={id}>
      <div className="head">
        <h2 id={id}>{titulo}</h2>
        <button onClick={recargar} disabled={lectura?.estado === "cargando"}>
          Actualizar
        </button>
      </div>
      <p className="mono small break">
        <a href={explorer(`address/${address}`)} target="_blank" rel="noreferrer">
          {address}
        </a>
      </p>
      {lectura?.estado === "cargando" && (
        <p className="small" role="status">
          Leyendo UTxOs vía Koios…
        </p>
      )}
      {lectura?.estado === "error" && (
        <div className="alert" role="alert">
          No se pudieron leer las UTxOs: {lectura.mensaje}
        </div>
      )}
      {lectura?.estado === "ok" && lectura.utxos.length === 0 && (
        <p className="small">Sin UTxOs en esta dirección.</p>
      )}
      {lectura?.estado === "ok" && lectura.utxos.length > 0 && (
        <>
          <p className="small">
            {lectura.utxos.length} UTxO{lectura.utxos.length === 1 ? "" : "s"} ·{" "}
            <b>{formatAda(totalLovelace(lectura.utxos))}</b>
          </p>
          <ul className="list">
            {lectura.utxos.map((u) => {
              const lovelace = u.output.amount.find((a) => a.unit === "lovelace")?.quantity ?? "0";
              const tokens = u.output.amount.length - 1;
              return (
                <li key={`${u.input.txHash}#${u.input.outputIndex}`}>
                  <a
                    className="mono small"
                    href={explorer(`transaction/${u.input.txHash}`)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {short(u.input.txHash)}#{u.input.outputIndex}
                  </a>
                  <span className="small">
                    {formatAda(lovelace)}
                    {tokens > 0 && ` + ${tokens} token${tokens === 1 ? "" : "s"}`}
                    {u.output.plutusData && " · datum"}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

export default function App() {
  const [installed] = useState<Wallet[]>(() => BrowserWallet.getInstalledWallets());
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function connect(id: string): Promise<void> {
    setError("");
    try {
      const w = await BrowserWallet.enable(id);
      if ((await w.getNetworkId()) !== 0) {
        setError("La wallet está en mainnet: cambiala a Preprod.");
        return;
      }
      setAddress(await w.getChangeAddress());
    } catch (e) {
      setError(`No se pudo conectar: ${errorText(e)}`);
    }
  }

  const pkh = address ? deserializeAddress(address).pubKeyHash : "";

  return (
    <main>
      <header>
        <h1>cardano-starter</h1>
        <p className="sub">
          Aiken (Plutus V3) + Mesh + React · {NETWORK}. Conectá una wallet CIP-30 y leé UTxOs a través
          del proxy <code>/koios</code>.
        </p>
      </header>

      <section className="card" aria-labelledby="wallet-h">
        <h2 id="wallet-h">Wallet</h2>
        {address ? (
          <p className="small">
            Conectada. Tu pkh (para el datum <code>{"{ owner }"}</code>):{" "}
            <span className="mono break">{pkh}</span>
            <br />
            Abajo se listan solo las UTxOs de la dirección de cambio: si la wallet usa varias
            direcciones, el total puede ser parcial.
          </p>
        ) : installed.length ? (
          <div className="row">
            {installed.map((w) => (
              <button key={w.id} onClick={() => connect(w.id)}>
                <img src={w.icon} alt="" width={18} height={18} /> {w.name}
              </button>
            ))}
          </div>
        ) : (
          <p>
            No hay wallets CIP-30. Instalá <a href="https://www.lace.io/">Lace</a>, pasala a{" "}
            <b>Preprod</b> y cargá tADA del{" "}
            <a href="https://docs.cardano.org/cardano-testnets/tools/faucet">faucet</a>.
          </p>
        )}
        {error && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}
      </section>

      {address && <ListaUtxos id="wallet-utxos-h" titulo="UTxOs de tu dirección de cambio" address={address} />}
      <ListaUtxos id="script-utxos-h" titulo="UTxOs del contrato de ejemplo" address={scriptAddress} />
    </main>
  );
}
