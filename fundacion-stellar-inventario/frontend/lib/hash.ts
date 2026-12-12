export interface ItemDonacion {
  nombre: string;
  cantidad: number;
  unidad: string;
}

export interface ReciboDonacionPayload {
  id: string;
  categoria: string;
  donanteAlias: string;
  fechaIso: string;
  items: ItemDonacion[];
}

export async function calcularHuellaReciboHex(payload: ReciboDonacionPayload): Promise<string> {
  const itemsOrdenados = [...payload.items]
    .map((item) => ({
      cantidad: Number(item.cantidad),
      nombre: item.nombre.trim(),
      unidad: item.unidad.trim(),
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  const canonico = JSON.stringify({
    categoria: payload.categoria.trim(),
    donanteAlias: payload.donanteAlias.trim() || "Anonimo",
    fechaIso: payload.fechaIso,
    id: payload.id.trim(),
    items: itemsOrdenados,
  });

  const encoder = new TextEncoder();
  const data = encoder.encode(canonico);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes32(hex: string): Uint8Array {
  if (hex.length !== 64) {
    throw new Error("El hash SHA-256 debe tener 64 caracteres hexadecimales (32 bytes)");
  }
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function verificarIntegridadHashes(hashLocalHex: string, hashOnChainHex: string): boolean {
  if (!hashLocalHex || !hashOnChainHex) return false;
  return hashLocalHex.trim().toLowerCase() === hashOnChainHex.trim().toLowerCase();
}
