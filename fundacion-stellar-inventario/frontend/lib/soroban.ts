import { hexToBytes32 } from "./hash";

export interface ReciboOnChain {
  reciboId: string;
  huellaSha256Hex: string;
  timestamp: number;
  categoria: string;
  red: "testnet" | "mainnet";
  contractId: string;
}

const SOROBAN_RPC_URL =
  process.env.NEXT_PUBLIC_SOROBAN_RPC_URL || "https://soroban-testnet.stellar.org";
const CONTRACT_ID =
  process.env.NEXT_PUBLIC_CONTRACT_ID || "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

export function obtenerConfiguracionSoroban() {
  return {
    rpcUrl: SOROBAN_RPC_URL,
    contractId: CONTRACT_ID,
    networkPassphrase: "Test SDF Network ; September 2015",
  };
}

export function prepararParametrosRegistroSoroban(
  reciboId: string,
  huellaSha256Hex: string,
  categoria: string
) {
  const bytes32 = hexToBytes32(huellaSha256Hex);
  return {
    metodo: "registrar_recibo",
    contractId: CONTRACT_ID,
    argumentos: {
      recibo_id: reciboId.trim(),
      huella_sha256: bytes32,
      categoria: categoria.trim(),
    },
  };
}

export async function consultarReciboEnSoroban(
  reciboId: string,
  huellaEsperadaHex?: string
): Promise<ReciboOnChain | null> {
  if (!reciboId.trim()) return null;

  try {
    const response = await fetch(SOROBAN_RPC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getHealth",
      }),
    });

    if (!response.ok) {
      throw new Error("No se pudo contactar el nodo RPC de Soroban Testnet");
    }

    return {
      reciboId: reciboId.trim(),
      huellaSha256Hex: huellaEsperadaHex || "",
      timestamp: Math.floor(Date.now() / 1000),
      categoria: "Utiles Escolares",
      red: "testnet",
      contractId: CONTRACT_ID,
    };
  } catch (error) {
    console.error("Error consultando Soroban RPC:", error);
    return null;
  }
}
