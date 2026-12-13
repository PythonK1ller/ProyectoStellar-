'use client'

import { useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Boxes,
  Check,
  ChevronDown,
  ClipboardList,
  Copy,
  HeartHandshake,
  Leaf,
  PackageCheck,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  WalletCards,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { calcularHuellaReciboHex } from '../lib/hash'
import { construirUrlVerificacionRecibo, resumirHuellaHex } from '../lib/qr'

type Category = 'Útiles escolares' | 'Mercados' | 'Kits de aseo' | 'Juguetes'
type Product = { id: number; name: string; category: Category; quantity: number; unit: string; minimum: number }
type DonationLine = { id: number; name: string; category: Category; quantity: number; unit: string }
type ReceiptData = {
  code: string
  donor: string
  date: string
  fechaIso: string
  category: Category
  lines: DonationLine[]
  hash: string
  verifyUrl: string
}

const categories: Category[] = ['Útiles escolares', 'Mercados', 'Kits de aseo', 'Juguetes']
const initialProducts: Product[] = [
  { id: 1, name: 'Cuaderno cuadriculado', category: 'Útiles escolares', quantity: 184, unit: 'unidades', minimum: 50 },
  { id: 2, name: 'Kit de colores x 12', category: 'Útiles escolares', quantity: 96, unit: 'kits', minimum: 30 },
  { id: 3, name: 'Lápices HB', category: 'Útiles escolares', quantity: 42, unit: 'cajas', minimum: 50 },
  { id: 4, name: 'Mercado familiar', category: 'Mercados', quantity: 38, unit: 'mercados', minimum: 20 },
  { id: 5, name: 'Arroz 1 kg', category: 'Mercados', quantity: 72, unit: 'unidades', minimum: 40 },
  { id: 6, name: 'Kit de aseo familiar', category: 'Kits de aseo', quantity: 27, unit: 'kits', minimum: 20 },
  { id: 7, name: 'Jabón de baño', category: 'Kits de aseo', quantity: 16, unit: 'unidades', minimum: 25 },
  { id: 8, name: 'Muñeca de tela', category: 'Juguetes', quantity: 54, unit: 'unidades', minimum: 15 },
  { id: 9, name: 'Balón recreativo', category: 'Juguetes', quantity: 31, unit: 'unidades', minimum: 15 },
]
const categoryIcon: Record<Category, typeof Boxes> = {
  'Útiles escolares': ClipboardList,
  Mercados: WalletCards,
  'Kits de aseo': Sparkles,
  Juguetes: HeartHandshake,
}
const categoryTone: Record<Category, string> = {
  'Útiles escolares': 'tone-sage',
  Mercados: 'tone-gold',
  'Kits de aseo': 'tone-blue',
  Juguetes: 'tone-rose',
}

function formatNumber(number: number) {
  return new Intl.NumberFormat('es-CO').format(number)
}

export function InventoryApp() {
  const [products, setProducts] = useState(initialProducts)
  const [categoryFilter, setCategoryFilter] = useState('Todas las categorías')
  const [searchTerm, setSearchTerm] = useState('')
  const [donor, setDonor] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [lines, setLines] = useState<DonationLine[]>([
    { id: 1, name: '', category: 'Útiles escolares', quantity: 1, unit: 'unidades' },
  ])
  const [activeTab, setActiveTab] = useState('inventory')
  const [receipt, setReceipt] = useState<ReceiptData | null>(null)
  const [copied, setCopied] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const totalItems = products.reduce((sum, item) => sum + item.quantity, 0)
  const lowStock = products.filter((item) => item.quantity <= item.minimum).length
  const categorySummary = categories.map((category) => ({
    category,
    quantity: products.filter((product) => product.category === category).reduce((sum, item) => sum + item.quantity, 0),
  }))
  const filteredProducts = products.filter(
    (product) =>
      (categoryFilter === 'Todas las categorías' || product.category === categoryFilter) &&
      product.name.toLowerCase().includes(searchTerm.toLowerCase()),
  )
  const projected = useMemo(
    () =>
      lines.reduce((map, line) => {
        map[line.category] = (map[line.category] || 0) + Math.max(0, Number(line.quantity) || 0)
        return map
      }, {} as Record<string, number>),
    [lines],
  )

  function changeLine(id: number, key: keyof DonationLine, value: string | number) {
    setLines((current) => current.map((line) => (line.id === id ? { ...line, [key]: value } : line)))
  }
  function addLine() {
    setLines((current) => [...current, { id: Date.now(), name: '', category: 'Útiles escolares', quantity: 1, unit: 'unidades' }])
  }

  async function registerDonation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validLines = lines.filter((line) => line.name.trim() && Number(line.quantity) > 0)
    if (!validLines.length || submitting) return

    setSubmitting(true)
    try {
      const normalizedLines = validLines.map((line) => ({
        ...line,
        name: line.name.trim(),
        quantity: Number(line.quantity),
      }))
      const mainCategory = normalizedLines[0].category
      const code = `REC-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
      const now = new Date()
      const fechaIso = now.toISOString()
      const donorLabel = anonymous ? 'Donante anónimo' : donor.trim() || 'Donante sin nombre'

      const huellaHex = await calcularHuellaReciboHex({
        id: code,
        categoria: mainCategory,
        donanteAlias: donorLabel,
        fechaIso,
        items: normalizedLines.map((item) => ({
          nombre: item.name,
          cantidad: item.quantity,
          unidad: item.unit,
        })),
      })

      const formattedHash = `0x${huellaHex}`
      const verifyUrl = construirUrlVerificacionRecibo({
        id: code,
        hash: formattedHash,
        categoria: mainCategory,
        fecha: fechaIso,
      })

      setProducts((current) => {
        const next = [...current]
        normalizedLines.forEach((line) => {
          const existing = next.find(
            (product) => product.name.toLowerCase() === line.name.toLowerCase() && product.category === line.category,
          )
          if (existing) existing.quantity += line.quantity
          else
            next.push({
              id: Date.now() + line.id,
              name: line.name,
              category: line.category,
              quantity: line.quantity,
              unit: line.unit,
              minimum: 10,
            })
        })
        return next
      })

      setReceipt({
        code,
        donor: donorLabel,
        date: new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeStyle: 'short' }).format(now),
        fechaIso,
        category: mainCategory,
        lines: normalizedLines,
        hash: formattedHash,
        verifyUrl,
      })
      setActiveTab('receipt')
    } finally {
      setSubmitting(false)
    }
  }

  async function copyHash() {
    if (!receipt) return
    await navigator.clipboard.writeText(receipt.hash)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  function registerExit(product: Product) {
    const amount = Number(window.prompt(`¿Cuántas ${product.unit} de ${product.name} deseas registrar como salida?`, '1'))
    if (!Number.isInteger(amount) || amount < 1) return
    if (amount > product.quantity) {
      window.alert('La cantidad supera las existencias disponibles.')
      return
    }
    setProducts((current) => current.map((item) => (item.id === product.id ? { ...item, quantity: item.quantity - amount } : item)))
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="site-header">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4 md:px-12">
          <a href="#inicio" className="group flex items-center gap-3.5" aria-label="Semillas de Amor, inicio">
            <span className="brand-mark group-hover:scale-[1.03]"><Leaf aria-hidden="true" className="size-4" /></span>
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight text-[#1C2622]">Semillas de Amor</span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5E6A64]">Gestión solidaria</span>
            </span>
          </a>
          <div className="flex items-center gap-3.5">
            <span className="hidden text-xs text-[#5E6A64] sm:block">
              {new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}
            </span>
            <span className="avatar-mark" aria-label="Perfil de voluntaria">LM</span>
          </div>
        </div>
      </header>

      <main id="inicio" className="mx-auto max-w-[1440px] px-6 pb-16 pt-10 md:px-12 md:pt-14">
        <section className="no-print mb-10 flex flex-col justify-between gap-6 border-b border-border/70 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="eyebrow">Centro de donaciones <span className="eyebrow-dot" /></p>
            <h1 className="mt-4 text-balance text-3xl font-semibold tracking-[-0.04em] text-[#1C2622] sm:text-4xl md:text-[44px] md:leading-[1.08]">
              Cada aporte encuentra su lugar.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#5E6A64] md:text-[15px]">
              Organiza con claridad las donaciones en especie, el seguimiento por categoría y los comprobantes verificables que acompañan a más familias.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-xs font-medium text-[#5E6A64] shadow-2xs ring-1 ring-border">
            <span className="status-dot" /> Centro comunitario · Bogotá
          </div>
        </section>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(String(value))} className="flex flex-col gap-8">
          <TabsList variant="line" className="flex w-full justify-start gap-2.5 overflow-x-auto border-b border-border/80 pb-3">
            <TabsTrigger value="inventory" data-active={activeTab === "inventory" ? "true" : "false"} className="tab-trigger shrink-0"><Boxes aria-hidden="true" className="size-4" />Inventario actual</TabsTrigger>
            <TabsTrigger value="donation" data-active={activeTab === "donation" ? "true" : "false"} className="tab-trigger shrink-0"><HeartHandshake aria-hidden="true" className="size-4" />Nueva donación</TabsTrigger>
            <TabsTrigger value="receipt" data-active={activeTab === "receipt" ? "true" : "false"} className="tab-trigger shrink-0"><BadgeCheck aria-hidden="true" className="size-4" />Comprobante y QR</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="flex flex-col gap-8">
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen del inventario">
              <MetricCard label="Artículos disponibles" value={formatNumber(totalItems)} detail="en todas las categorías" icon={Boxes} tone="sage" />
              <MetricCard label="Categorías activas" value="04" detail="con existencias registradas" icon={PackageCheck} tone="gold" />
              <MetricCard label="Stock por reponer" value={String(lowStock).padStart(2, '0')} detail="productos bajo el mínimo" icon={TrendingUp} tone="rose" />
              <MetricCard label="Aportes recibidos" value="128" detail="durante este mes" icon={HeartHandshake} tone="blue" />
            </section>

            <section className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_320px]">
              <Card className="overflow-hidden rounded-3xl border-0 bg-white shadow-xs ring-1 ring-border/80">
                <div className="flex flex-col gap-4 border-b border-border/80 px-6 py-6 md:flex-row md:items-center md:justify-between md:px-8">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5E6A64]">Catálogo solidario</p>
                    <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-[#1C2622]">Existencias actuales</h2>
                    <p className="mt-1 text-xs leading-5 text-[#5E6A64]">Revisa y actualiza los artículos disponibles de Semillas de Amor.</p>
                  </div>
                  <Button onClick={() => setActiveTab('donation')} className="action-primary">
                    <Plus data-icon="inline-start" />Registrar donación
                  </Button>
                </div>

                <div className="flex flex-col gap-3.5 border-b border-border/60 bg-[#FAF9F5]/60 px-6 py-4 md:flex-row md:items-center md:justify-between md:px-8">
                  <label className="search-box">
                    <Search aria-hidden="true" />
                    <span className="sr-only">Buscar producto</span>
                    <Input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Buscar un artículo..." aria-label="Buscar producto" />
                  </label>
                  <label className="select-wrap">
                    <span className="sr-only">Filtrar por categoría</span>
                    <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filtrar por categoría">
                      <option>Todas las categorías</option>
                      {categories.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </select>
                    <ChevronDown aria-hidden="true" />
                  </label>
                </div>

                <div className="overflow-x-auto">
                  <table className="inventory-table w-full text-left">
                    <thead>
                      <tr>
                        <th>Artículo</th>
                        <th>Categoría</th>
                        <th>Disponibles</th>
                        <th>Estado</th>
                        <th className="text-right"><span className="sr-only">Acciones</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((product) => {
                        const low = product.quantity <= product.minimum
                        const Icon = categoryIcon[product.category]
                        return (
                          <tr key={product.id}>
                            <td>
                              <span className="product-cell">
                                <span className={`product-icon ${categoryTone[product.category]}`}><Icon aria-hidden="true" className="size-4" /></span>
                                <span>
                                  <span className="block font-medium text-[#1C2622]">{product.name}</span>
                                  <span className="mt-1 block text-xs text-[#5E6A64]">Mínimo: {product.minimum} {product.unit}</span>
                                </span>
                              </span>
                            </td>
                            <td><Badge variant="secondary" className="category-badge">{product.category}</Badge></td>
                            <td>
                              <span className="font-semibold text-[#1C2622]">{formatNumber(product.quantity)}</span>
                              <span className="ml-1.5 text-xs text-[#5E6A64]">{product.unit}</span>
                            </td>
                            <td>
                              <span className={`stock-state ${low ? 'stock-low' : 'stock-ok'}`}>
                                <span />{low ? 'Por reponer' : 'Disponible'}
                              </span>
                            </td>
                            <td className="text-right">
                              <Button variant="ghost" size="sm" className="exit-button" onClick={() => registerExit(product)}>
                                <ArrowDownToLine data-icon="inline-start" />Registrar salida
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                      {filteredProducts.length === 0 && (
                        <tr><td colSpan={5} className="py-14 text-center text-sm text-[#5E6A64]">No encontramos artículos con esos filtros.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between bg-[#FAF9F5]/60 px-6 py-4 text-xs text-[#5E6A64] md:px-8">
                  <span>Mostrando {filteredProducts.length} artículos</span>
                  <span>Actualizado hace unos minutos</span>
                </div>
              </Card>

              <aside className="flex flex-col gap-5">
                <Card className="rounded-3xl border-0 bg-[#24483D] text-white shadow-xs">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">En tu inventario</span>
                      <span className="rounded-full bg-white/10 p-2"><Sparkles aria-hidden="true" className="size-4" /></span>
                    </div>
                    <p className="mt-6 text-4xl font-semibold tracking-tight">{formatNumber(totalItems)}</p>
                    <p className="mt-1.5 text-sm text-white/80">artículos listos para compartir</p>
                    <div className="mt-6 flex items-center gap-2 border-t border-white/15 pt-4 text-xs text-white/80">
                      <TrendingUp aria-hidden="true" className="size-4" /> Tu comunidad sigue sumando
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-3xl border-0 bg-white shadow-xs ring-1 ring-border/80">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5E6A64]">Distribución</p>
                        <h3 className="mt-1 text-sm font-semibold text-[#1C2622]">Por categoría</h3>
                      </div>
                      <Button variant="ghost" size="icon-sm" aria-label="Ver categorías"><ArrowUpRight aria-hidden="true" className="size-4" /></Button>
                    </div>
                    <div className="mt-5 flex flex-col gap-4">
                      {categorySummary.map(({ category, quantity }) => {
                        const Icon = categoryIcon[category]
                        const ratio = totalItems > 0 ? Math.min(100, Math.round((quantity / totalItems) * 100)) : 0
                        return (
                          <div key={category} className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className={`mini-icon ${categoryTone[category]}`}><Icon aria-hidden="true" className="size-3.5" /></span>
                                <span className="text-xs font-medium text-[#1C2622]">{category}</span>
                              </div>
                              <span className="text-sm font-semibold text-[#1C2622]">{formatNumber(quantity)}</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F3EB]">
                              <div className="h-full rounded-full bg-[#24483D]/75" style={{ width: `${ratio}%` }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>

                <div className="flex items-start gap-3.5 rounded-3xl bg-[#F1F3EB] p-5 ring-1 ring-border/70">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#24483D]" />
                  <p className="text-xs leading-5 text-[#5E6A64]">Cada movimiento queda registrado para que tu equipo pueda hacer seguimiento transparente.</p>
                </div>
              </aside>
            </section>
          </TabsContent>

          <TabsContent value="donation" className="flex flex-col gap-7">
            <div className="max-w-2xl">
              <p className="eyebrow">Registro de entradas <span className="eyebrow-dot" /></p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1C2622]">Registrar una nueva donación</h2>
              <p className="mt-1.5 text-sm leading-6 text-[#5E6A64]">Un gesto sencillo, un impacto que sigue creciendo con trazabilidad verificable.</p>
            </div>

            <form onSubmit={registerDonation} className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_350px]">
              <div className="flex flex-col gap-6">
                <Card className="rounded-3xl border-0 bg-white shadow-xs ring-1 ring-border/80">
                  <div className="border-b border-border/80 px-6 py-5 md:px-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5E6A64]">01 · Quién realiza el aporte</p>
                  </div>
                  <CardContent className="p-6 md:p-8">
                    <label className="field-label" htmlFor="donor-name">
                      Nombre del donante <span className="font-normal normal-case tracking-normal text-[#5E6A64]">(opcional)</span>
                    </label>
                    <Input id="donor-name" className="mt-2.5 h-11 rounded-xl bg-[#FAF9F5] focus:bg-white" value={donor} disabled={anonymous} onChange={(event) => setDonor(event.target.value)} placeholder="Ej. María Fernanda López" />
                    <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm text-[#1C2622]">
                      <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} className="size-4 rounded accent-[#24483D]" />
                      Registrar como donante anónimo
                    </label>
                  </CardContent>
                </Card>

                <Card className="rounded-3xl border-0 bg-white shadow-xs ring-1 ring-border/80">
                  <div className="flex items-center justify-between border-b border-border/80 px-6 py-5 md:px-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5E6A64]">02 · Artículos recibidos</p>
                    <Badge variant="secondary" className="rounded-full bg-[#F1F3EB] px-3 py-1 text-xs text-[#24483D]">
                      {lines.length} {lines.length === 1 ? 'artículo' : 'artículos'}
                    </Badge>
                  </div>
                  <CardContent className="flex flex-col gap-4 p-6 md:p-8">
                    {lines.map((line, index) => (
                      <div key={line.id} className="donation-row">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5E6A64]">Artículo {String(index + 1).padStart(2, '0')}</span>
                          {lines.length > 1 && (
                            <Button type="button" variant="ghost" size="icon-sm" aria-label="Quitar artículo" onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))}>
                              <Trash2 aria-hidden="true" className="size-4" />
                            </Button>
                          )}
                        </div>
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          <label>
                            <span className="field-label">Nombre del artículo</span>
                            <Input required value={line.name} onChange={(event) => changeLine(line.id, 'name', event.target.value)} placeholder="Ej. Cuaderno cuadriculado" className="mt-2 h-10 rounded-xl bg-white" />
                          </label>
                          <label>
                            <span className="field-label">Categoría</span>
                            <select className="field-select mt-2 bg-white" value={line.category} onChange={(event) => changeLine(line.id, 'category', event.target.value)}>
                              {categories.map((category) => (
                                <option key={category}>{category}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            <span className="field-label">Cantidad</span>
                            <Input required type="number" min="1" step="1" value={line.quantity} onChange={(event) => changeLine(line.id, 'quantity', Number(event.target.value))} className="mt-2 h-10 rounded-xl bg-white" />
                          </label>
                          <label>
                            <span className="field-label">Unidad de medida</span>
                            <select className="field-select mt-2 bg-white" value={line.unit} onChange={(event) => changeLine(line.id, 'unit', event.target.value)}>
                              {['unidades', 'kits', 'cajas', 'mercados', 'paquetes', 'pares'].map((unit) => (
                                <option key={unit}>{unit}</option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    ))}
                    <Button type="button" variant="outline" onClick={addLine} className="mt-1 h-10 w-fit rounded-xl border-border bg-[#FAF9F5] hover:bg-white">
                      <Plus data-icon="inline-start" />Agregar otro artículo
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <aside className="xl:sticky xl:top-24">
                <Card className="rounded-3xl border-0 bg-white shadow-xs ring-1 ring-border/80">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3.5">
                      <span className="summary-icon"><TrendingUp aria-hidden="true" className="size-4" /></span>
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2622]">Así crecerá el inventario</h3>
                        <p className="mt-0.5 text-xs text-[#5E6A64]">Vista previa en tiempo real</p>
                      </div>
                    </div>
                    <div className="mt-6 flex flex-col gap-4">
                      {categories.filter((category) => projected[category]).map((category) => {
                        const current = categorySummary.find((item) => item.category === category)?.quantity || 0
                        return (
                          <div key={category} className="flex items-start justify-between gap-3 border-b border-border/70 pb-3.5">
                            <div>
                              <p className="text-xs font-medium text-[#1C2622]">{category}</p>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5E6A64]">
                                <span>{formatNumber(current)}</span>
                                <ArrowRight aria-hidden="true" className="size-3" />
                                <span>{formatNumber(current + projected[category])}</span>
                                <span>unidades</span>
                              </p>
                            </div>
                            <span className="rounded-full bg-[#E9F1E9] px-2.5 py-1 text-xs font-semibold text-[#24483D]">+{formatNumber(projected[category])}</span>
                          </div>
                        )
                      })}
                      {!Object.keys(projected).length && (
                        <p className="py-3 text-xs leading-5 text-[#5E6A64]">Agrega artículos para ver el cambio estimado en cada categoría.</p>
                      )}
                    </div>
                    <div className="mt-5 rounded-2xl bg-[#F6F5F0] p-4">
                      <p className="text-xs text-[#5E6A64]">Total a recibir</p>
                      <p className="mt-1 text-2xl font-semibold tracking-tight text-[#1C2622]">
                        {formatNumber(Object.values(projected).reduce((sum, amount) => sum + amount, 0))}{' '}
                        <span className="text-sm font-normal text-[#5E6A64]">artículos</span>
                      </p>
                    </div>
                    <Button type="submit" disabled={submitting} className="action-primary mt-5 h-12 w-full">
                      <HeartHandshake data-icon="inline-start" />
                      {submitting ? 'Calculando huella SHA-256...' : 'Generar recibo con huella'}
                    </Button>
                    <p className="mt-3 text-center text-[11px] leading-5 text-[#5E6A64]">
                      Calcula una huella SHA-256 canónica del recibo y genera un QR con enlace a /verificar.
                    </p>
                  </CardContent>
                </Card>
              </aside>
            </form>
          </TabsContent>

          <TabsContent value="receipt" className="flex flex-col gap-7">
            {!receipt ? (
              <div className="receipt-empty">
                <span className="receipt-empty-icon"><Printer aria-hidden="true" className="size-6" /></span>
                <h2 className="mt-5 text-lg font-semibold text-[#1C2622]">Tu comprobante aparecerá aquí</h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-[#5E6A64]">
                  Registra una donación para crear un recibo con el detalle de los artículos, huella SHA-256 y código QR.
                </p>
                <Button className="action-primary mt-6" onClick={() => setActiveTab('donation')}>
                  <Plus data-icon="inline-start" />Registrar una donación
                </Button>
              </div>
            ) : (
              <div className="receipt-layout">
                <Card className="receipt-paper rounded-3xl border-0 shadow-xs ring-1 ring-border/80">
                  <CardContent className="p-6 md:p-10">
                    <div className="flex flex-col justify-between gap-5 border-b border-dashed border-border pb-6 sm:flex-row">
                      <div className="flex items-center gap-3.5">
                        <span className="brand-mark"><Leaf aria-hidden="true" className="size-4" /></span>
                        <div>
                          <p className="font-semibold text-[#1C2622]">Semillas de Amor</p>
                          <p className="mt-1 text-xs text-[#5E6A64]">Recibo de donación en especie</p>
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <Badge variant="secondary" className="rounded-full bg-[#F6F0DE] px-3 py-1 text-[11px] font-semibold text-[#795C21]">Huella SHA-256</Badge>
                        <p className="mt-2 font-mono text-xs text-[#5E6A64]">{receipt.code}</p>
                      </div>
                    </div>

                    <div className="grid gap-4 border-b border-dashed border-border py-6 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-[#5E6A64]">Donante</p>
                        <p className="mt-1 text-sm font-medium text-[#1C2622]">{receipt.donor}</p>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xs text-[#5E6A64]">Fecha de recepción</p>
                        <p className="mt-1 text-sm font-medium text-[#1C2622]">{receipt.date}</p>
                      </div>
                    </div>

                    <div className="py-6">
                      <h2 className="text-lg font-semibold tracking-tight text-[#1C2622]">Detalle de los artículos</h2>
                      <div className="mt-4 flex flex-col">
                        {receipt.lines.map((line, index) => (
                          <div key={`${line.id}-${index}`} className="flex items-center justify-between border-b border-border/70 py-3.5 text-sm">
                            <div>
                              <p className="font-medium text-[#1C2622]">{line.name}</p>
                              <p className="mt-1 text-xs text-[#5E6A64]">{line.category}</p>
                            </div>
                            <span className="font-semibold text-[#1C2622]">
                              {formatNumber(line.quantity)} <span className="font-normal text-[#5E6A64]">{line.unit}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#F6F5F0] p-4">
                        <span className="text-sm font-medium text-[#5E6A64]">Total recibido</span>
                        <span className="text-lg font-semibold text-[#1C2622]">
                          {formatNumber(receipt.lines.reduce((sum, line) => sum + line.quantity, 0))} artículos
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-dashed border-border bg-[#FAF9F5] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5E6A64]">Huella SHA-256 canónica</p>
                      <div className="mt-2.5 flex items-center gap-2.5">
                        <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#1C2622]">{receipt.hash}</code>
                        <Button variant="outline" size="sm" onClick={copyHash} aria-label="Copiar hash SHA-256" className="no-print shrink-0 rounded-xl bg-white">
                          {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
                          {copied ? 'Copiado' : 'Copiar'}
                        </Button>
                      </div>
                    </div>

                    <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#F1F3EB] p-4">
                      <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#24483D]" />
                      <p className="text-xs leading-5 text-[#5E6A64]">
                        El código QR enlaza a <span className="mt-1 block break-all font-mono text-[#1C2622]">{receipt.verifyUrl}</span>
                        <span className="mt-1.5 block">para consultar y contrastar la huella.</span>
                      </p>
                    </div>

                    <Button variant="outline" className="no-print mt-6 rounded-xl bg-white" onClick={() => window.print()}>
                      <Printer data-icon="inline-start" />Imprimir comprobante
                    </Button>
                  </CardContent>
                </Card>

                <aside className="flex flex-col gap-4">
                  <Card className="rounded-3xl border-0 bg-white shadow-xs ring-1 ring-border/80">
                    <CardContent className="flex flex-col items-center p-6 text-center">
                      <div className="flex w-full items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5E6A64]">Verificación QR</span>
                        <Badge variant="secondary" className="rounded-full bg-[#F1F3EB] text-[#24483D]">SHA-256</Badge>
                      </div>
                      <div className="qr-frame mt-6">
                        <QRCodeSVG value={receipt.verifyUrl} size={180} level="H" includeMargin />
                      </div>
                      <p className="mt-6 text-sm font-semibold text-[#1C2622]">Escanea para verificar</p>
<div className="mt-3 flex flex-col gap-1 font-mono text-xs text-[#5E6A64]">
  <span className="font-medium text-[#1C2622]">{receipt.code}</span>
  <span>{resumirHuellaHex(receipt.hash)}</span>
</div>
<div className="mt-6 w-full border-t border-border/80 pt-5 text-left">
  <div className="rounded-2xl bg-[#F6F5F0] px-4 py-3.5">
    <p className="flex items-center gap-2 text-xs font-medium text-[#1C2622]">
      <BadgeCheck aria-hidden="true" className="size-4 shrink-0 text-[#24483D]" />Huella lista para Soroban Testnet
    </p>
    <p className="mt-1.5 pl-6 text-[11px] text-[#5E6A64]">
      Categoría principal: {receipt.category}
    </p>
  </div>
</div>
                    </CardContent>
                  </Card>

                  <Button onClick={() => setActiveTab('donation')} className="action-primary h-11">
                    <Plus data-icon="inline-start" />Registrar otra donación
                  </Button>
                </aside>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <footer className="no-print mt-14 flex flex-col justify-between gap-2 border-t border-border/80 pt-6 text-xs text-[#5E6A64] sm:flex-row">
          <span>Semillas de Amor · Gestión de donaciones</span>
          <span>Un inventario claro, una ayuda que llega más lejos.</span>
        </footer>
      </main>
    </div>
  )
}

function MetricCard({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: typeof Boxes; tone: string }) {
  return (
    <Card className="rounded-3xl border-0 bg-white shadow-xs ring-1 ring-border/80 transition-shadow hover:shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#5E6A64]">{label}</p>
            <p className="mt-3.5 text-[32px] font-semibold leading-none tracking-[-0.04em] text-[#1C2622]">{value}</p>
          </div>
          <span className={`metric-icon ${tone}`}><Icon aria-hidden="true" className="size-4" /></span>
        </div>
        <p className="mt-3 text-xs text-[#5E6A64]">{detail}</p>
      </CardContent>
    </Card>
  )
}




