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
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 md:px-10">
          <a href="#inicio" className="flex items-center gap-3" aria-label="Semillas de Amor, inicio">
            <span className="brand-mark"><Leaf aria-hidden="true" /></span>
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight">Semillas de Amor</span>
              <span className="mt-1 block text-[11px] tracking-[.13em] text-muted-foreground">GESTIÓN SOLIDARIA</span>
            </span>
          </a>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:block">
              {new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}
            </span>
            <span className="avatar-mark" aria-label="Perfil de voluntaria">LM</span>
          </div>
        </div>
      </header>

      <main id="inicio" className="mx-auto max-w-[1440px] px-5 pb-14 pt-8 md:px-10 md:pt-12">
        <section className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">CENTRO DE DONACIONES <span className="eyebrow-dot" /></p>
            <h1 className="mt-3 max-w-2xl text-balance text-3xl font-semibold tracking-[-.045em] md:text-[40px]">
              Cada aporte encuentra<br className="hidden sm:block" /> su lugar.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
              Organiza los recursos que hacen posible acompañar a más familias.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-xs text-muted-foreground ring-1 ring-border">
            <span className="status-dot" /> Centro comunitario · Bogotá
          </div>
        </section>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(String(value))} className="flex flex-col gap-6">
          <TabsList variant="line" className="w-full justify-start gap-2 overflow-x-auto border-b border-border pb-2">
            <TabsTrigger value="inventory" className="tab-trigger"><Boxes aria-hidden="true" />Inventario actual</TabsTrigger>
            <TabsTrigger value="donation" className="tab-trigger"><HeartHandshake aria-hidden="true" />Nueva donación</TabsTrigger>
            <TabsTrigger value="receipt" className="tab-trigger"><BadgeCheck aria-hidden="true" />Comprobante y QR</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="flex flex-col gap-7">
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen del inventario">
              <MetricCard label="Artículos disponibles" value={formatNumber(totalItems)} detail="en todas las categorías" icon={Boxes} tone="sage" />
              <MetricCard label="Categorías activas" value="04" detail="con existencias registradas" icon={PackageCheck} tone="gold" />
              <MetricCard label="Stock por reponer" value={String(lowStock).padStart(2, '0')} detail="productos bajo el mínimo" icon={TrendingUp} tone="rose" />
              <MetricCard label="Aportes recibidos" value="128" detail="durante este mes" icon={HeartHandshake} tone="blue" />
            </section>

            <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
              <Card className="overflow-hidden rounded-2xl border-0 bg-card shadow-sm ring-1 ring-border">
                <div className="flex flex-col gap-4 border-b border-border px-5 py-5 md:flex-row md:items-center md:justify-between md:px-6">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight">Existencias actuales</h2>
                    <p className="mt-1 text-xs text-muted-foreground">Revisa y actualiza los artículos de Semillas de Amor.</p>
                  </div>
                  <Button onClick={() => setActiveTab('donation')} className="action-primary">
                    <Plus data-icon="inline-start" />Registrar donación
                  </Button>
                </div>
                <div className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between md:px-6">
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
                        <th><span className="sr-only">Acciones</span></th>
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
                                <span className={`product-icon ${categoryTone[product.category]}`}><Icon aria-hidden="true" /></span>
                                <span>
                                  <span className="block font-medium text-foreground">{product.name}</span>
                                  <span className="mt-1 block text-xs text-muted-foreground">Mínimo: {product.minimum} {product.unit}</span>
                                </span>
                              </span>
                            </td>
                            <td><Badge variant="secondary" className="category-badge">{product.category}</Badge></td>
                            <td><span className="font-semibold">{formatNumber(product.quantity)}</span><span className="ml-1 text-xs text-muted-foreground">{product.unit}</span></td>
                            <td><span className={`stock-state ${low ? 'stock-low' : 'stock-ok'}`}><span />{low ? 'Por reponer' : 'Disponible'}</span></td>
                            <td>
                              <Button variant="ghost" size="sm" className="exit-button" onClick={() => registerExit(product)}>
                                <ArrowDownToLine data-icon="inline-start" />Registrar salida
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                      {filteredProducts.length === 0 && (
                        <tr><td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">No encontramos artículos con esos filtros.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between border-t border-border px-6 py-4 text-xs text-muted-foreground">
                  <span>Mostrando {filteredProducts.length} artículos</span>
                  <span>Actualizado hace unos minutos</span>
                </div>
              </Card>

              <aside className="flex flex-col gap-4">
                <Card className="rounded-2xl border-0 bg-[#24483D] text-white shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-white/70">EN TU INVENTARIO</span>
                      <span className="rounded-full bg-white/10 p-2"><Sparkles aria-hidden="true" /></span>
                    </div>
                    <p className="mt-5 text-4xl font-semibold tracking-tight">{formatNumber(totalItems)}</p>
                    <p className="mt-1 text-sm text-white/75">artículos listos para compartir</p>
                    <div className="mt-6 flex items-center gap-2 border-t border-white/15 pt-4 text-xs text-white/75">
                      <TrendingUp aria-hidden="true" /> Tu comunidad sigue sumando
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl border-0 bg-card shadow-sm ring-1 ring-border">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Por categoría</h3>
                      <Button variant="ghost" size="icon-sm" aria-label="Ver categorías"><ArrowUpRight aria-hidden="true" /></Button>
                    </div>
                    <div className="mt-4 flex flex-col gap-4">
                      {categorySummary.map(({ category, quantity }) => {
                        const Icon = categoryIcon[category]
                        return (
                          <div key={category} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className={`mini-icon ${categoryTone[category]}`}><Icon aria-hidden="true" /></span>
                              <span className="text-xs font-medium">{category}</span>
                            </div>
                            <span className="text-sm font-semibold">{formatNumber(quantity)}</span>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>

                <div className="flex items-start gap-3 rounded-2xl bg-[#F1F3EB] p-4">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 text-primary" />
                  <p className="text-xs leading-5 text-muted-foreground">Cada movimiento queda registrado para que tu equipo pueda hacer seguimiento.</p>
                </div>
              </aside>
            </section>
          </TabsContent>

          <TabsContent value="donation" className="flex flex-col gap-6">
            <div className="max-w-3xl">
              <h2 className="text-xl font-semibold tracking-tight">Registrar una nueva donación</h2>
              <p className="mt-1 text-sm text-muted-foreground">Un gesto sencillo, un impacto que sigue creciendo.</p>
            </div>
            <form onSubmit={registerDonation} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
              <div className="flex flex-col gap-5">
                <Card className="rounded-2xl border-0 bg-card shadow-sm ring-1 ring-border">
                  <div className="border-b border-border px-6 py-5">
                    <p className="text-xs font-semibold tracking-[.12em] text-muted-foreground">01 <span className="ml-2 tracking-normal">Quién realiza el aporte</span></p>
                  </div>
                  <CardContent className="p-6">
                    <label className="field-label" htmlFor="donor-name">
                      Nombre del donante <span className="font-normal text-muted-foreground">(opcional)</span>
                    </label>
                    <Input id="donor-name" className="mt-2 h-11 rounded-xl" value={donor} disabled={anonymous} onChange={(event) => setDonor(event.target.value)} placeholder="Ej. María Fernanda López" />
                    <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm">
                      <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} className="size-4 accent-[#24483D]" />
                      Registrar como donante anónimo
                    </label>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl border-0 bg-card shadow-sm ring-1 ring-border">
                  <div className="flex items-center justify-between border-b border-border px-6 py-5">
                    <p className="text-xs font-semibold tracking-[.12em] text-muted-foreground">02 <span className="ml-2 tracking-normal">Artículos recibidos</span></p>
                    <Badge variant="secondary" className="rounded-full">{lines.length} {lines.length === 1 ? 'artículo' : 'artículos'}</Badge>
                  </div>
                  <CardContent className="flex flex-col gap-4 p-6">
                    {lines.map((line, index) => (
                      <div key={line.id} className="donation-row">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-muted-foreground">ARTÍCULO {String(index + 1).padStart(2, '0')}</span>
                          {lines.length > 1 && (
                            <Button type="button" variant="ghost" size="icon-sm" aria-label="Quitar artículo" onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))}>
                              <Trash2 aria-hidden="true" />
                            </Button>
                          )}
                        </div>
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          <label>
                            <span className="field-label">Nombre del artículo</span>
                            <Input required value={line.name} onChange={(event) => changeLine(line.id, 'name', event.target.value)} placeholder="Ej. Cuaderno cuadriculado" className="mt-2 h-10 rounded-xl" />
                          </label>
                          <label>
                            <span className="field-label">Categoría</span>
                            <select className="field-select mt-2" value={line.category} onChange={(event) => changeLine(line.id, 'category', event.target.value)}>
                              {categories.map((category) => (
                                <option key={category}>{category}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            <span className="field-label">Cantidad</span>
                            <Input required type="number" min="1" step="1" value={line.quantity} onChange={(event) => changeLine(line.id, 'quantity', Number(event.target.value))} className="mt-2 h-10 rounded-xl" />
                          </label>
                          <label>
                            <span className="field-label">Unidad de medida</span>
                            <select className="field-select mt-2" value={line.unit} onChange={(event) => changeLine(line.id, 'unit', event.target.value)}>
                              {['unidades', 'kits', 'cajas', 'mercados', 'paquetes', 'pares'].map((unit) => (
                                <option key={unit}>{unit}</option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    ))}
                    <Button type="button" variant="outline" onClick={addLine} className="mt-1 h-10 w-fit rounded-xl">
                      <Plus data-icon="inline-start" />Agregar otro artículo
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <aside className="xl:sticky xl:top-6">
                <Card className="rounded-2xl border-0 bg-card shadow-sm ring-1 ring-border">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <span className="summary-icon"><TrendingUp aria-hidden="true" /></span>
                      <div>
                        <h3 className="text-sm font-semibold">Así crecerá el inventario</h3>
                        <p className="mt-1 text-xs text-muted-foreground">Vista previa en tiempo real</p>
                      </div>
                    </div>
                    <div className="mt-6 flex flex-col gap-4">
                      {categories.filter((category) => projected[category]).map((category) => {
                        const current = categorySummary.find((item) => item.category === category)?.quantity || 0
                        return (
                          <div key={category} className="flex items-start justify-between gap-3 border-b border-border pb-3">
                            <div>
                              <p className="text-xs font-medium">{category}</p>
                              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                <span>{formatNumber(current)}</span>
                                <ArrowRight aria-hidden="true" className="size-3" />
                                <span>{formatNumber(current + projected[category])}</span>
                                <span>unidades</span>
                              </p>
                            </div>
                            <span className="rounded-full bg-[#E9F1E9] px-2.5 py-1 text-xs font-semibold text-primary">+{formatNumber(projected[category])}</span>
                          </div>
                        )
                      })}
                      {!Object.keys(projected).length && (
                        <p className="py-3 text-xs text-muted-foreground">Agrega artículos para ver el cambio estimado.</p>
                      )}
                    </div>
                    <div className="mt-5 rounded-xl bg-[#F5F4EF] p-4">
                      <p className="text-xs text-muted-foreground">Total a recibir</p>
                      <p className="mt-1 text-2xl font-semibold tracking-tight">
                        {formatNumber(Object.values(projected).reduce((sum, amount) => sum + amount, 0))}{' '}
                        <span className="text-sm font-normal text-muted-foreground">artículos</span>
                      </p>
                    </div>
                    <Button type="submit" disabled={submitting} className="action-primary mt-5 h-12 w-full">
                      <HeartHandshake data-icon="inline-start" />
                      {submitting ? 'Calculando huella SHA-256...' : 'Generar recibo con huella'}
                    </Button>
                    <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
                      Calcula una huella SHA-256 canónica del recibo y genera un QR con enlace a /verificar.
                    </p>
                  </CardContent>
                </Card>
              </aside>
            </form>
          </TabsContent>

          <TabsContent value="receipt" className="flex flex-col gap-6">
            {!receipt ? (
              <div className="receipt-empty">
                <span className="receipt-empty-icon"><Printer aria-hidden="true" /></span>
                <h2 className="mt-5 text-lg font-semibold">Tu comprobante aparecerá aquí</h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  Registra una donación para crear un recibo con el detalle de los artículos, huella SHA-256 y código QR.
                </p>
                <Button className="action-primary mt-5" onClick={() => setActiveTab('donation')}>
                  <Plus data-icon="inline-start" />Registrar una donación
                </Button>
              </div>
            ) : (
              <div className="receipt-layout">
                <Card className="receipt-paper rounded-2xl border-0 shadow-sm ring-1 ring-border">
                  <CardContent className="p-6 md:p-9">
                    <div className="flex flex-col justify-between gap-5 border-b border-dashed border-border pb-6 sm:flex-row">
                      <div className="flex items-center gap-3">
                        <span className="brand-mark"><Leaf aria-hidden="true" /></span>
                        <div>
                          <p className="font-semibold">Semillas de Amor</p>
                          <p className="mt-1 text-xs text-muted-foreground">Recibo de donación en especie</p>
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <Badge variant="secondary" className="rounded-full bg-[#F6F0DE] text-[#795C21]">HUELLA SHA-256</Badge>
                        <p className="mt-2 font-mono text-xs text-muted-foreground">{receipt.code}</p>
                      </div>
                    </div>

                    <div className="grid gap-4 border-b border-dashed border-border py-6 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Donante</p>
                        <p className="mt-1 text-sm font-medium">{receipt.donor}</p>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xs text-muted-foreground">Fecha de recepción</p>
                        <p className="mt-1 text-sm font-medium">{receipt.date}</p>
                      </div>
                    </div>

                    <div className="py-6">
                      <h2 className="text-lg font-semibold">Detalle de los artículos</h2>
                      <div className="mt-4 flex flex-col">
                        {receipt.lines.map((line, index) => (
                          <div key={`${line.id}-${index}`} className="flex items-center justify-between border-b border-border py-3 text-sm">
                            <div>
                              <p className="font-medium">{line.name}</p>
                              <p className="mt-1 text-xs text-muted-foreground">{line.category}</p>
                            </div>
                            <span className="font-semibold">
                              {formatNumber(line.quantity)} <span className="font-normal text-muted-foreground">{line.unit}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F5F4EF] p-4">
                        <span className="text-sm font-medium">Total recibido</span>
                        <span className="text-lg font-semibold">
                          {formatNumber(receipt.lines.reduce((sum, line) => sum + line.quantity, 0))} artículos
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-dashed border-border p-4">
                      <p className="text-xs text-muted-foreground">HUELLA SHA-256 CANÓNICA</p>
                      <div className="mt-2 flex items-center gap-2">
                        <code className="min-w-0 flex-1 truncate font-mono text-xs">{receipt.hash}</code>
                        <Button variant="outline" size="sm" onClick={copyHash} aria-label="Copiar hash SHA-256">
                          {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
                          {copied ? 'Copiado' : 'Copiar'}
                        </Button>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-3 rounded-xl bg-[#F1F3EB] p-4">
                      <ShieldCheck aria-hidden="true" className="text-primary" />
                      <p className="text-xs leading-5 text-muted-foreground">
                        El código QR enlaza a <span className="break-all font-mono">{receipt.verifyUrl}</span> para consultar y contrastar la huella.
                      </p>
                    </div>

                    <Button variant="outline" className="mt-5 rounded-xl" onClick={() => window.print()}>
                      <Printer data-icon="inline-start" />Imprimir comprobante
                    </Button>
                  </CardContent>
                </Card>

                <aside className="flex flex-col gap-4">
                  <Card className="rounded-2xl border-0 bg-card shadow-sm ring-1 ring-border">
                    <CardContent className="flex flex-col items-center p-6 text-center">
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-semibold tracking-[.11em] text-muted-foreground">VERIFICACIÓN QR</span>
                        <Badge variant="secondary" className="rounded-full">SHA-256</Badge>
                      </div>
                      <div className="qr-frame mt-6">
                        <QRCodeSVG value={receipt.verifyUrl} size={180} level="H" includeMargin />
                      </div>
                      <p className="mt-5 text-sm font-semibold">Escanea para verificar</p>
                      <p className="mt-2 font-mono text-xs leading-5 text-muted-foreground">
                        {receipt.code} · {resumirHuellaHex(receipt.hash)}
                      </p>
                      <div className="mt-5 w-full rounded-xl bg-[#F5F4EF] px-4 py-3 text-left">
                        <p className="flex items-center gap-2 text-xs font-medium">
                          <BadgeCheck aria-hidden="true" className="text-primary" />Huella lista para Soroban Testnet
                        </p>
                        <p className="mt-1 pl-6 text-[11px] text-muted-foreground">
                          Categoría principal: {receipt.category}
                        </p>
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

        <footer className="mt-10 flex flex-col justify-between gap-2 border-t border-border pt-5 text-xs text-muted-foreground sm:flex-row">
          <span>Semillas de Amor · Gestión de donaciones</span>
          <span>Un inventario claro, una ayuda que llega más lejos.</span>
        </footer>
      </main>
    </div>
  )
}

function MetricCard({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: typeof Boxes; tone: string }) {
  return (
    <Card className="rounded-2xl border-0 bg-card shadow-sm ring-1 ring-border">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-3 text-[30px] font-semibold tracking-[-.04em]">{value}</p>
          </div>
          <span className={`metric-icon ${tone}`}><Icon aria-hidden="true" /></span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  )
}

