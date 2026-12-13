# Semillas de Amor · Gestión de Inventario y Comprobantes con Huella SHA-256 y Soroban

Aplicación web para gestionar el inventario de donaciones en especie de **Semillas de Amor**, registrar entradas y salidas de artículos, generar comprobantes con código QR y verificar su huella SHA-256 junto con un contrato inteligente Soroban en Stellar Testnet.

## Características principales

- **Inventario en tiempo real**: consulta de existencias por categoría (`Útiles escolares`, `Mercados`, `Kits de aseo`, `Juguetes`), búsqueda por artículo, alertas de reposición por stock mínimo y registro de salidas.
- **Registro de donaciones**: soporte para donante identificado o anónimo, múltiples artículos por donación con unidad de medida y vista previa del impacto en el inventario.
- **Huella SHA-256 y código QR**: generación de huella canónica del recibo y enlace directo a `/verificar` con parámetros (`id`, `hash`, `cat`, `fecha`) para escanear o consultar el comprobante.
- **Auditabilidad con Soroban**: registro y consulta de recibos (`registrar_recibo` y `verificar_recibo`) vinculados a Stellar Testnet.

## Estructura del repositorio

- `fundacion-stellar-inventario/frontend/app/`: páginas de la aplicación (`page.tsx` y `verificar/page.tsx`).
- `fundacion-stellar-inventario/frontend/components/`: interfaz principal (`inventory-app.tsx`) y componentes UI base en `components/ui/`.
- `fundacion-stellar-inventario/frontend/lib/`: lógica de huella (`hash.ts`), enlaces/resumen QR (`qr.ts`) e integración Soroban (`soroban.ts`).
- `fundacion-stellar-inventario/frontend/prisma/schema.prisma`: modelos de base de datos en PostgreSQL (`Producto`, `Donacion`, `ItemDonacion`, `SalidaInventario`).
- `fundacion-stellar-inventario/contracts/`: contrato inteligente en Rust (`recibo-donacion`) y pruebas unitarias.

## Ejecución local

```powershell
cd fundacion-stellar-inventario\frontend
npm install
npm run dev



