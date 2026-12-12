export interface DatosQrRecibo {
  reciboId: string;
  huellaSha256: string;
  categoria: string;
  fechaIso: string;
  baseUrl?: string;
  
}
export function construirUrlVerificacionRecibo(datos: DatosQrRecibo): string {
  const origen =
    datos.baseUrl ||
    (typeof window !== "undefined" ? window.location.origin : "https://fundacion-stellar.vercel.app");
  const params = new URLSearchParams({
    id: datos.reciboId.trim(),
    hash: datos.huellaSha256.trim(),
    cat: datos.categoria.trim(),
    fecha: datos.fechaIso.trim(),
  });
  return `${origen}/verificar?${params.toString()}`;
}

export function generarUrlImagenQr(contenidoUrl: string, tamanoPx = 220): string {
  const encoded = encodeURIComponent(contenidoUrl);
  return `https://api.qrserver.com/v1/create-qr-code/?size=${tamanoPx}x${tamanoPx}&data=${encoded}`;
}

export function resumirHuellaVisual(huellaSha256: string): string {
  const limpia = huellaSha256.trim();
  if (limpia.length <= 16) return limpia;
  return `${limpia.slice(0, 8)}...${limpia.slice(-8)}`;
}
