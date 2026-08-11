import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, ChevronLeft, ChevronRight, Pencil, Trash2, Star, Utensils, Copy, ChevronDown, Search } from 'lucide-react'
import { db, nuevoId, ahoraISO, hoyISO } from '@/db/database'
import { useToast } from '@/hooks/useToast'
import { useConfirm } from '@/hooks/useConfirm'
import { useProfile } from '@/hooks/useProfile'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Campo, Input, Select, TextArea } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatoLargo, esHoy, sumarDias } from '@/utils/date'
import { totalesComidasDelDia } from '@/utils/calc'
import { caloriasDesdeMacros } from '@/utils/nutrition'
import type { Comida, TipoComida, AlimentoFrecuente } from '@/types'

const TIPOS: { value: TipoComida; label: string }[] = [
  { value: 'desayuno', label: 'Desayuno' }, { value: 'almuerzo', label: 'Almuerzo' },
  { value: 'cena', label: 'Cena' }, { value: 'snack', label: 'Snack' }
]

const vacio = { nombre: '', cantidad: '', calorias: '', proteinaG: '', carbohidratosG: '', grasaG: '', notas: '' }

export default function Meals() {
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const { perfil } = useProfile()
  const [fecha, setFecha] = useState(hoyISO())
  const [modal, setModal] = useState<{ abierto: boolean; tipo: TipoComida; editar?: Comida }>({ abierto: false, tipo: 'desayuno' })
  const [form, setForm] = useState(vacio)
  const [guardarFrecuente, setGuardarFrecuente] = useState(false)
  const [caloriasManuales, setCaloriasManuales] = useState(false)
  const [mostrarFrecuentes, setMostrarFrecuentes] = useState(false)
  const [mostrarDetalles, setMostrarDetalles] = useState(false)
  const [busquedaAlimento, setBusquedaAlimento] = useState('')
  const [categoriaAlimento, setCategoriaAlimento] = useState('Todos')
  const [alimentoSeleccionado, setAlimentoSeleccionado] = useState<AlimentoFrecuente | null>(null)
  const [cantidadGramos, setCantidadGramos] = useState(100)
  const [porcionSeleccionada, setPorcionSeleccionada] = useState<{ id: string; nombre: string; gramos: number; unidad?: 'g'|'ml' } | null>(null)
  const [cantidadUnidades, setCantidadUnidades] = useState(1)

  const comidas = useLiveQuery(() => db.comidas.where('fecha').equals(fecha).toArray(), [fecha]) ?? []
  const frecuentes = useLiveQuery(() => db.alimentosFrecuentes.orderBy('nombre').toArray(), []) ?? []
  const totales = totalesComidasDelDia(comidas)

  function abrirNueva(tipo: TipoComida) {
    setForm(vacio); setGuardarFrecuente(false); setAlimentoSeleccionado(null); setPorcionSeleccionada(null); setCantidadUnidades(1); setBusquedaAlimento(''); setCategoriaAlimento('Todos')
    setCaloriasManuales(false); setMostrarDetalles(false)
    setModal({ abierto: true, tipo })
  }
  function abrirEditar(c: Comida) {
    setForm({ nombre: c.nombre, cantidad: c.cantidad ?? '', calorias: String(c.calorias), proteinaG: String(c.proteinaG), carbohidratosG: String(c.carbohidratosG), grasaG: String(c.grasaG), notas: c.notas ?? '' })
    setGuardarFrecuente(false)
    setCaloriasManuales(Math.abs(c.calorias - caloriasDesdeMacros(c.proteinaG, c.carbohidratosG, c.grasaG)) > 1)
    setMostrarDetalles(Boolean(c.notas))
    setModal({ abierto: true, tipo: c.tipo, editar: c })
  }

  function usarFrecuente(af: AlimentoFrecuente, gramos = af.porcionG ?? 100) {
    const factor = gramos / 100
    const unidad = af.unidadBase ?? 'g'
    setAlimentoSeleccionado(af); setCantidadGramos(gramos); setCaloriasManuales(true)
    setForm({ nombre: af.nombre, cantidad: `${redondear(gramos)} ${unidad}`, calorias: String(redondear(nutriente100(af, 'calorias') * factor)), proteinaG: String(redondear(nutriente100(af, 'proteinaG') * factor)), carbohidratosG: String(redondear(nutriente100(af, 'carbohidratosG') * factor)), grasaG: String(redondear(nutriente100(af, 'grasaG') * factor)), notas: '' })
  }

  function actualizarMacro(campo: 'proteinaG' | 'carbohidratosG' | 'grasaG', valor: string) {
    const siguiente = { ...form, [campo]: valor }
    if (!caloriasManuales) siguiente.calorias = String(Math.round(caloriasDesdeMacros(Number(siguiente.proteinaG) || 0, Number(siguiente.carbohidratosG) || 0, Number(siguiente.grasaG) || 0)))
    setForm(siguiente)
  }

  function cambiarModoCalorias(automaticas: boolean) {
    setCaloriasManuales(!automaticas)
    if (automaticas) setForm((actual) => ({ ...actual, calorias: String(Math.round(caloriasDesdeMacros(Number(actual.proteinaG) || 0, Number(actual.carbohidratosG) || 0, Number(actual.grasaG) || 0))) }))
  }

  function seleccionarAlimento(af: AlimentoFrecuente) {
    const porcion = af.porciones?.[0] ?? null
    setPorcionSeleccionada(porcion); setCantidadUnidades(1)
    usarFrecuente(af, porcion?.gramos ?? af.porcionG ?? 100)
  }

  function usarPorcion(af: AlimentoFrecuente, porcion: { id: string; nombre: string; gramos: number; unidad?: 'g'|'ml' }, unidades = 1) {
    const cantidad = Math.max(0, unidades)
    setPorcionSeleccionada(porcion); setCantidadUnidades(cantidad)
    usarFrecuente(af, porcion.gramos * cantidad)
  }

  const categorias = ['Todos', ...Array.from(new Set(frecuentes.map((a) => a.categoria).filter(Boolean) as string[])).sort()]
  const frecuentesFiltrados = frecuentes.filter((a) => (categoriaAlimento === 'Todos' || a.categoria === categoriaAlimento) && a.nombre.toLocaleLowerCase().includes(busquedaAlimento.trim().toLocaleLowerCase()))

  async function guardar() {
    if (!form.nombre.trim()) { mostrar('Ponle un nombre al alimento', 'error'); return }
    const calorias = Number(form.calorias) || 0
    const proteinaG = Number(form.proteinaG) || 0
    const carbohidratosG = Number(form.carbohidratosG) || 0
    const grasaG = Number(form.grasaG) || 0

    if (modal.editar) {
      await db.comidas.update(modal.editar.id, { nombre: form.nombre.trim(), cantidad: form.cantidad, calorias, proteinaG, carbohidratosG, grasaG, notas: form.notas })
      mostrar('Comida actualizada')
    } else {
      await db.comidas.add({
        id: nuevoId(), fecha, tipo: modal.tipo, nombre: form.nombre.trim(), cantidad: form.cantidad,
        calorias, proteinaG, carbohidratosG, grasaG, notas: form.notas, creadoEn: ahoraISO()
      })
      mostrar('Comida registrada')
    }
    if (guardarFrecuente) {
      const gramos = Number(form.cantidad.match(/[\d.,]+/)?.[0]?.replace(',', '.')) || 100
      const unidadBase = /ml/i.test(form.cantidad) ? 'ml' as const : 'g' as const
      await db.alimentosFrecuentes.add({ id: nuevoId(), nombre: form.nombre.trim(), cantidad: form.cantidad, porcionG: gramos, unidadBase, calorias, proteinaG, carbohidratosG, grasaG, calorias100g: calorias * 100 / gramos, proteina100g: proteinaG * 100 / gramos, carbohidratos100g: carbohidratosG * 100 / gramos, grasa100g: grasaG * 100 / gramos, porciones:[{ id:'porcion', nombre:'1 porción', gramos, unidad:unidadBase }] })
    }
    setModal({ abierto: false, tipo: modal.tipo })
  }

  async function eliminar(c: Comida) {
    const ok = await confirmar({ titulo: 'Eliminar comida', mensaje: `Se eliminará "${c.nombre}".`, peligroso: true, textoConfirmar: 'Eliminar' })
    if (!ok) return
    await db.comidas.delete(c.id)
    mostrar('Comida eliminada')
  }

  async function copiarDeAyer(soloDesayuno = false) {
    const ayer = sumarDias(fecha, -1)
    const origen = await db.comidas.where('fecha').equals(ayer).toArray()
    const seleccion = soloDesayuno ? origen.filter((c) => c.tipo === 'desayuno') : origen
    if (!seleccion.length) { mostrar(soloDesayuno ? 'Ayer no registraste desayuno' : 'Ayer no registraste comidas', 'error'); return }
    await db.comidas.bulkAdd(seleccion.map((c) => ({ ...c, id: nuevoId(), fecha, creadoEn: ahoraISO() })))
    mostrar(soloDesayuno ? 'Desayuno copiado' : 'Comidas de ayer copiadas')
  }

  return (
    <div className="pb-4">
      <header className="mb-4">
        <h1 className="font-display text-2xl font-bold mb-3">Comidas</h1>
        <div className="flex items-center justify-between">
          <button onClick={() => setFecha(sumarDias(fecha, -1))} className="p-2 rounded-full hover:bg-base-100 dark:hover:bg-base-800" aria-label="Día anterior">
            <ChevronLeft size={20} />
          </button>
          <span className="text-sm font-medium capitalize">{esHoy(fecha) ? 'Hoy' : formatoLargo(fecha)}</span>
          <button
            onClick={() => setFecha(sumarDias(fecha, 1))}
            disabled={fecha >= hoyISO()}
            className="p-2 rounded-full hover:bg-base-100 dark:hover:bg-base-800 disabled:opacity-30"
            aria-label="Día siguiente"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2 mb-4">
        <Button variante="secundario" tamano="sm" onClick={() => copiarDeAyer(false)}><Copy size={15} /> Duplicar ayer</Button>
        <Button variante="secundario" tamano="sm" onClick={() => copiarDeAyer(true)}><Copy size={15} /> Copiar desayuno</Button>
      </div>

      <Card className="mb-4">
        <div className="flex flex-col gap-2.5">
          <ProgressBar valor={totales.calorias} objetivo={perfil?.caloriasObjetivo ?? 2000} color="bg-energy-500" etiqueta="Calorías" />
          <ProgressBar valor={totales.proteinaG} objetivo={perfil?.proteinaObjetivoG ?? 120} color="bg-accent-500" etiqueta="Proteína (g)" />
          <ProgressBar valor={totales.carbohidratosG} objetivo={perfil?.carbohidratosObjetivoG ?? 200} color="bg-amber-400" etiqueta="Carbohidratos (g)" />
          <ProgressBar valor={totales.grasaG} objetivo={perfil?.grasaObjetivoG ?? 60} color="bg-sky-400" etiqueta="Grasas (g)" />
        </div>
      </Card>

      {TIPOS.map((t) => {
        const items = comidas.filter((c) => c.tipo === t.value)
        return (
          <div key={t.value} className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-base-600 dark:text-base-300">{t.label}</p>
              <button onClick={() => abrirNueva(t.value)} className="text-xs font-medium text-accent-600 flex items-center gap-1">
                <Plus size={14} /> Añadir
              </button>
            </div>
            {items.length === 0 ? (
              <p className="text-xs text-base-400 px-1">Sin registros</p>
            ) : (
              <div className="flex flex-col gap-2">
                {items.map((c) => (
                  <Card key={c.id} className="flex items-center justify-between gap-3 !py-3">
                    <div className="min-w-0">
                      <p className="font-medium truncate text-sm">{c.nombre}{c.cantidad ? ` · ${c.cantidad}` : ''}</p>
                      <p className="text-xs text-base-400">{c.calorias} kcal · P {c.proteinaG}g · C {c.carbohidratosG}g · G {c.grasaG}g</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button aria-label={`Editar ${c.nombre}`} onClick={() => abrirEditar(c)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-base-400"><Pencil size={15} /></button>
                      <button aria-label={`Eliminar ${c.nombre}`} onClick={() => eliminar(c)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-red-500"><Trash2 size={15} /></button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )
      })}

      {comidas.length === 0 && (
        <EmptyState icono={<Utensils size={36} />} titulo="Sin comidas este día" descripcion="Usa los botones “Añadir” de cada categoría para registrar lo que comiste." />
      )}

      <Modal abierto={modal.abierto} onCerrar={() => setModal({ ...modal, abierto: false })} titulo={modal.editar ? 'Editar comida' : `Añadir a ${TIPOS.find((t) => t.value === modal.tipo)?.label.toLowerCase()}`}>
        <div className="flex flex-col gap-4">
          {frecuentes.length > 0 && !modal.editar && (
            <div>
              <button onClick={() => setMostrarFrecuentes((v) => !v)} className="w-full rounded-xl border border-accent-500/30 bg-accent-500/10 px-3 text-sm font-medium text-accent-700 dark:text-accent-400 flex items-center justify-between">
                <span className="flex items-center gap-2"><Star size={15} /> Buscar en alimentos</span><ChevronDown size={16} className={mostrarFrecuentes ? 'rotate-180' : ''} />
              </button>
              {mostrarFrecuentes && (
                <div className="mt-3 rounded-2xl bg-base-50 dark:bg-base-900/40 p-3">
                  <div className="relative mb-2"><Search size={16} className="absolute left-3 top-3.5 text-base-400"/><Input aria-label="Buscar alimento" value={busquedaAlimento} onChange={(e) => setBusquedaAlimento(e.target.value)} placeholder="Buscar alimento…" className="pl-9" /></div>
                  <div className="flex gap-1.5 overflow-x-auto pb-2 mb-1">{categorias.map((categoria) => <button key={categoria} onClick={() => setCategoriaAlimento(categoria)} className={`shrink-0 rounded-full px-3 text-xs ${categoriaAlimento === categoria ? 'bg-accent-600 text-white' : 'bg-white dark:bg-base-700 text-base-500'}`}>{categoria}</button>)}</div>
                  <div className="flex flex-col gap-1.5 max-h-52 overflow-y-auto">
                  {frecuentesFiltrados.map((af) => (
                    <button key={af.id} onClick={() => seleccionarAlimento(af)} className={`text-left px-3 py-2.5 rounded-xl border text-sm ${alimentoSeleccionado?.id === af.id ? 'border-accent-500 bg-accent-500/10' : 'border-base-100 dark:border-base-700 bg-white dark:bg-base-800'}`}>
                      <strong className="block">{af.nombre}</strong><span className="text-xs text-base-400">{af.categoria ?? 'Personalizado'}{af.estado ? ` · ${af.estado}` : ''} · {redondear(nutriente100(af, 'calorias'))} kcal/100 {af.unidadBase ?? 'g'}</span>
                    </button>
                  ))}
                  {!frecuentesFiltrados.length && <p className="text-sm text-base-400 text-center py-5">No encontramos ese alimento.</p>}
                  </div>
                </div>
              )}
            </div>
          )}

          {alimentoSeleccionado && !modal.editar && <div className="rounded-2xl border border-accent-500/30 bg-accent-500/5 p-3">
            <p className="text-sm font-semibold mb-2">Cantidad de {alimentoSeleccionado.nombre}</p>
            <div className="flex gap-2 overflow-x-auto mb-3">{alimentoSeleccionado.porciones?.map((p) => <button key={p.id} onClick={() => usarPorcion(alimentoSeleccionado, p)} className={`shrink-0 rounded-xl border px-3 text-xs ${porcionSeleccionada?.id === p.id ? 'border-accent-500 bg-accent-500 text-white' : 'border-base-200 dark:border-base-700'}`}>{p.nombre}</button>)}</div>
            <div className="grid grid-cols-2 gap-2">{porcionSeleccionada && <Campo id="cantidad-unidades" etiqueta="Unidades"><Input id="cantidad-unidades" type="number" inputMode="decimal" min={0} step={0.5} value={cantidadUnidades} onChange={(e) => usarPorcion(alimentoSeleccionado, porcionSeleccionada, Number(e.target.value))} /></Campo>}<Campo id="cantidad-base" etiqueta={alimentoSeleccionado.unidadBase === 'ml' ? 'Mililitros' : 'Gramos'}><Input id="cantidad-base" type="number" inputMode="decimal" min={0} value={cantidadGramos} onChange={(e) => { setPorcionSeleccionada(null); usarFrecuente(alimentoSeleccionado, Math.max(0, Number(e.target.value))) }} /></Campo></div>
            <p className="text-xs text-base-400 mt-2">{form.calorias} kcal · P {form.proteinaG} g · C {form.carbohidratosG} g · G {form.grasaG} g</p>
            {alimentoSeleccionado.fuente && <p className="text-[11px] text-base-400 mt-1">Fuente: {alimentoSeleccionado.fuente}. Los valores pueden variar según marca y preparación.</p>}
          </div>}

          <Campo id="nombre-comida" etiqueta="Alimento o comida">
            <Input id="nombre-comida" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Pechuga de pollo" />
          </Campo>
          <Campo id="cantidad-comida" etiqueta="Porción o cantidad">
            <Input id="cantidad-comida" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })} placeholder="Ej: 200 g, 250 ml o 1 unidad" />
          </Campo>
          <div className="grid grid-cols-3 gap-2">
            <Campo id="proteina-comida" etiqueta="Proteína (g)">
              <Input id="proteina-comida" type="number" inputMode="decimal" min={0} step={0.1} value={form.proteinaG} onChange={(e) => actualizarMacro('proteinaG', e.target.value)} />
            </Campo>
            <Campo id="carbos-comida" etiqueta="Carbos (g)">
              <Input id="carbos-comida" type="number" inputMode="decimal" min={0} step={0.1} value={form.carbohidratosG} onChange={(e) => actualizarMacro('carbohidratosG', e.target.value)} />
            </Campo>
            <Campo id="grasa-comida" etiqueta="Grasas (g)">
              <Input id="grasa-comida" type="number" inputMode="decimal" min={0} step={0.1} value={form.grasaG} onChange={(e) => actualizarMacro('grasaG', e.target.value)} />
            </Campo>
          </div>
          <div className="rounded-2xl border border-energy-500/25 bg-energy-500/5 p-3">
            <div className="flex items-end gap-3">
              <div className="flex-1"><Campo id="calorias-comida" etiqueta={caloriasManuales ? 'Calorías manuales' : 'Calorías calculadas'}><Input id="calorias-comida" type="number" inputMode="numeric" min={0} value={form.calorias} readOnly={!caloriasManuales} onChange={(e) => setForm({ ...form, calorias: e.target.value })} className={!caloriasManuales ? 'bg-transparent font-bold text-energy-700 dark:text-energy-300' : ''} /></Campo></div>
              <label className="min-h-11 pb-2 flex items-center gap-2 text-xs font-semibold text-base-600 dark:text-base-300"><input type="checkbox" checked={!caloriasManuales} onChange={(e) => cambiarModoCalorias(e.target.checked)} className="w-5 h-5 accent-accent-600" /> Automáticas</label>
            </div>
            <p className="mt-1 text-[11px] text-base-400">Proteína y carbohidratos × 4 · grasas × 9. Desactiva “Automáticas” para sobrescribir el resultado.</p>
          </div>
          <button type="button" onClick={() => setMostrarDetalles((v) => !v)} className="min-h-11 flex items-center justify-between text-sm font-medium text-accent-600">Notas opcionales <ChevronDown size={16} className={`transition-transform ${mostrarDetalles ? 'rotate-180' : ''}`} /></button>
          {mostrarDetalles && <div className="rounded-xl bg-base-50 dark:bg-base-800 p-3"><Campo id="notas-comida" etiqueta="Notas"><TextArea id="notas-comida" value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} /></Campo></div>}
          {!modal.editar && (
            <label className="flex items-center gap-2 text-sm text-base-600 dark:text-base-300">
              <input type="checkbox" checked={guardarFrecuente} onChange={(e) => setGuardarFrecuente(e.target.checked)} className="w-4 h-4 accent-accent-600" />
              Guardar como alimento frecuente
            </label>
          )}
          <Button onClick={guardar}>Guardar</Button>
        </div>
      </Modal>
    </div>
  )
}

function redondear(valor: number) { return Math.round(valor * 10) / 10 }
function nutriente100(af: AlimentoFrecuente, campo: 'calorias'|'proteinaG'|'carbohidratosG'|'grasaG') {
  const directo = campo === 'calorias' ? af.calorias100g : campo === 'proteinaG' ? af.proteina100g : campo === 'carbohidratosG' ? af.carbohidratos100g : af.grasa100g
  if (directo != null) return directo
  const gramosBase = af.porcionG ?? (Number(af.cantidad?.match(/[\d.,]+/)?.[0]?.replace(',', '.')) || 100)
  return af[campo] * 100 / gramosBase
}
