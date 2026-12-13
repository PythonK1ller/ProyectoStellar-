export interface DatosQrRecibo {
  id: string;
  hash: string;
  categoria?: string;
  fecha?: string;
}

export function construirUrlVerificacionRecibo(
  datos: DatosQrRecibo,
  baseUrl?: string
): string {
  const origen =
    baseUrl?.trim() ||
    (typeof window !== "undefined" ? window.location.origin : "");

  const params = new URLSearchParams();
  params.set("id", datos.id.trim());
  params.set("hash", datos.hash.trim());

  if (datos.categoria?.trim()) {
    params.set("cat", datos.categoria.trim());
  }

  if (datos.fecha?.trim()) {
    params.set("fecha", datos.fecha.trim());
  }

  return `${origen}/verificar?${params.toString()}`;
}

export function resumirHuellaHex(hash: string, visibles = 10): string {
  const limpio = hash.trim();
  if (limpio.length <= visibles * 2 + 2) return limpio;
  return `${limpio.slice(0, visibles + 2)}...${limpio.slice(-visibles)}`;
}
