"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { verificarIntegridadHashes } from "../../lib/hash";
import { consultarReciboEnSoroban, ReciboOnChain } from "../../lib/soroban";

function ContenidoVerificacion() {
  const searchParams = useSearchParams();

  const [reciboId, setReciboId] = useState("");
  const [hashEsperado, setHashEsperado] = useState("");
  const [categoria, setCategoria] = useState("Útiles escolares");
  const [fechaIso, setFechaIso] = useState("");
  const [resultadoChain, setResultadoChain] = useState<ReciboOnChain | null>(null);
  const [verificado, setVerificado] = useState<boolean | null>(null);
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const idParam = searchParams.get("id") || "";
    const hashParam = searchParams.get("hash") || "";
    const catParam = searchParams.get("cat") || "Útiles escolares";
    const fechaParam = searchParams.get("fecha") || "";

    if (idParam) setReciboId(idParam);
    if (hashParam) setHashEsperado(hashParam);
    if (catParam) setCategoria(catParam);
    if (fechaParam) setFechaIso(fechaParam);

    if (idParam.trim() && hashParam.trim()) {
      void ejecutarVerificacion(idParam.trim(), hashParam.trim(), catParam.trim(), fechaParam.trim());
    }
  }, [searchParams]);

  async function ejecutarVerificacion(
    idValor: string,
    hashValor: string,
    catValor: string,
    fechaValor: string
  ) {
    setCargando(true);
    setErrorMsg(null);
    setVerificado(null);

    try {
      const normalizado = hashValor.trim().replace(/^0x/i, "").toLowerCase();
      const onChain = await consultarReciboEnSoroban(idValor.trim(), normalizado);
      setResultadoChain(onChain);

      const ok =
        Boolean(onChain) &&
        verificarIntegridadHashes(normalizado, onChain?.huellaSha256Hex || "");
      setVerificado(ok);
      if (catValor) setCategoria(catValor);
      if (fechaValor) setFechaIso(fechaValor);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error al verificar el recibo.");
    } finally {
      setCargando(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reciboId.trim()) {
      setErrorMsg("Ingresa un código de recibo válido.");
      return;
    }
    await ejecutarVerificacion(reciboId, hashEsperado, categoria, fechaIso);
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6">
        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          Verificación Pública · Semillas de Amor
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">
          Verificar integridad de recibo
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Comprueba el código de recibo, su categoría y la huella SHA-256 asociada al comprobante.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="reciboId" className="block text-sm font-medium">
            Código de recibo
          </label>
          <input
            id="reciboId"
            type="text"
            value={reciboId}
            onChange={(e) => setReciboId(e.target.value)}
            placeholder="Ej. REC-2026-123456"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="hashEsperado" className="block text-sm font-medium">
            Huella SHA-256 del recibo (64 caracteres hexadecimales)
          </label>
          <input
            id="hashEsperado"
            type="text"
            value={hashEsperado}
            onChange={(e) => setHashEsperado(e.target.value)}
            placeholder="0x..."
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={cargando}
          className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
        >
          {cargando ? "Verificando..." : "Verificar recibo"}
        </button>
      </form>

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {verificado !== null && resultadoChain && (
        <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Resultado de la consulta</h2>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                verificado ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              {verificado ? "Huella coincidente" : "Revisar huella"}
            </span>
          </div>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4 border-b border-neutral-100 py-2">
              <dt className="text-neutral-500">Recibo</dt>
              <dd className="font-mono font-medium">{resultadoChain.reciboId}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-neutral-100 py-2">
              <dt className="text-neutral-500">Categoría</dt>
              <dd className="font-medium">{categoria}</dd>
            </div>
            {fechaIso && (
              <div className="flex justify-between gap-4 border-b border-neutral-100 py-2">
                <dt className="text-neutral-500">Fecha registrada</dt>
                <dd className="font-medium">{fechaIso}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-neutral-500">Huella SHA-256</dt>
              <dd className="max-w-xs truncate font-mono text-xs">{resultadoChain.huellaSha256Hex}</dd>
            </div>
          </dl>
        </section>
      )}
    </main>
  );
}

export default function VerificarReciboPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-10 text-sm text-neutral-500">Cargando verificador...</div>}>
      <ContenidoVerificacion />
    </Suspense>
  );
}
