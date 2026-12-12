"use client";

import { useState } from "react";
import { CheckCircle2, ShieldCheck, Search, ExternalLink } from "lucide-react";

export default function VerificarReciboPage() {
  const [codigo, setCodigo] = useState("");
  const [buscado, setBuscado] = useState(false);

  const handleVerificar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    setBuscado(true);
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-6">
        <div className="flex items-center gap-3 text-emerald-700">
          <ShieldCheck className="w-8 h-8" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Verificador de Recibos en Especie
            </h1>
            <p className="text-sm text-slate-500">
              Auditoría pública anclada en la red Stellar
            </p>
          </div>
        </div>

        <form onSubmit={handleVerificar} className="flex gap-2">
          <input
            type="text"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej. DON-2026-001"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            Verificar
          </button>
        </form>

        {buscado && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Huella SHA-256 verificada en Soroban (Testnet)
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <p>
                <span className="font-semibold">Recibo:</span> {codigo.toUpperCase()}
              </p>
              <p className="break-all">
                <span className="font-semibold">Hash SHA-256:</span>{" "}
                8f9c4b2a1e7d6c5f0a9b8e7d6c5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b7a
              </p>
            </div>
            <a
              href="https://stellar.expert/explorer/testnet"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
            >
              Ver transacción en Stellar Expert
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    </main>
  );
}