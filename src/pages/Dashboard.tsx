import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Utensils, Scale, Dumbbell, Droplets, StickyNote, Moon, Footprints, Plus, CalendarDays } from 'lucide-react'
import { db, nuevoId, ahoraISO, hoyISO } from '@/db/database'
import { useProfile } from '@/hooks/useProfile'
import { useToast } from '@/hooks/useToast'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Modal } from '@/components/ui/Modal'
import { Input, Campo, TextArea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { totalesComidasDelDia } from '@/utils/calc'
import { formatoLargo } from '@/utils/date'
import { pesoDesdeKg, unidadPeso } from '@/utils/units'
import type { HabitoDiario } from '@/types'

export default function Dashboard() {
  const { perfil } = useProfile()
  const { mostrar } = useToast()
  const hoy = hoyISO()
  const inicioSemana = lunesDeSemana(hoy)
  const inicioSemanaAnterior = sumarDiasLocal(inicioSemana, -7)
  const finSemanaAnterior = sumarDiasLocal(inicioSemana, -1)
  const inicioMes = hoy.slice(0, 8) + '01'

  const desdePeso = new Date(Date.now() - 31 * 86400000).toISOString().slice(0, 10)
  const pesos = useLiveQuery(() => db.pesoMedidas.where('fecha').aboveOrEqual(desdePeso).sortBy('fecha'), [desdePeso]) ?? []
  const comidasHoy = useLiveQuery(() => db.comidas.where('fecha').equals(hoy).toArray(), [hoy]) ?? []
  const habitoHoy = useLiveQuery(() => db.habitos.where('fecha').equals(hoy).first(), [hoy])
  const entrenamientoHoy = useLiveQuery(() => db.entrenamientos.where('fecha').equals(hoy).first(), [hoy])
  const entrenosRecientes = useLiveQuery(() => db.entrenamientos.where('fecha').aboveOrEqual(inicioSemanaAnterior).toArray(), [inicioSemanaAnterior]) ?? []
  const comidasRecientes = useLiveQuery(() => db.comidas.where('fecha').aboveOrEqual(inicioSemanaAnterior).toArray(), [inicioSemanaAnterior]) ?? []
  const pesosMes = useLiveQuery(() => db.pesoMedidas.where('fecha').aboveOrEqual(inicioMes).toArray(), [inicioMes]) ?? []
  const habitosMes = useLiveQuery(() => db.habitos.where('fecha').aboveOrEqual(inicioMes).toArray(), [inicioMes]) ?? []
  const comidasMes = useLiveQuery(() => db.comidas.where('fecha').aboveOrEqual(inicioMes).toArray(), [inicioMes]) ?? []
  const entrenosMes = useLiveQuery(() => db.entrenamientos.where('fecha').aboveOrEqual(inicioMes).toArray(), [inicioMes]) ?? []

  const [modalAgua, setModalAgua] = useState(false)
  const [modalNota, setModalNota] = useState(false)
  const [modalBienestar, setModalBienestar] = useState(false)
  const [aguaExtra, setAguaExtra] = useState(250)
  const [nota, setNota] = useState('')
  const [suenoRapido, setSuenoRapido] = useState(0)
  const [pasosRapidos, setPasosRapidos] = useState(0)

  const pesoActual = pesos.length > 0 ? pesos[pesos.length - 1].pesoKg : null
  const pesoHace7 = pesoEnOAntesDe(pesos, 7)
  const pesoHace30 = pesoEnOAntesDe(pesos, 30)
  const cambio7 = pesoActual != null && pesoHace7 != null ? Math.round((pesoActual - pesoHace7) * 10) / 10 : null
  const cambio30 = pesoActual != null && pesoHace30 != null ? Math.round((pesoActual - pesoHace30) * 10) / 10 : null

  const totales = totalesComidasDelDia(comidasHoy)
  const caloriasObjetivo = perfil?.caloriasObjetivo ?? 2000
  const proteinaObjetivo = perfil?.proteinaObjetivoG ?? 120
  const carbohidratosObjetivo = perfil?.carbohidratosObjetivoG ?? 200
  const grasaObjetivo = perfil?.grasaObjetivoG ?? 60
  const unidad = perfil?.unidad ?? 'metrico'
  const pesoVista = (kg: number) => pesoDesdeKg(kg, unidad)
  const entrenosEstaSemana = entrenosRecientes.filter((e) => e.fecha >= inicioSemana && e.finalizado).length
  const pesosEstaSemana = pesos.filter((p) => p.fecha >= inicioSemana).length
  const entrenosSemanaAnterior = entrenosRecientes.filter((e) => e.fecha >= inicioSemanaAnterior && e.fecha <= finSemanaAnterior && e.finalizado)
  const seriesSemanaAnterior = entrenosSemanaAnterior.reduce((n, e) => n + e.ejercicios.flatMap((ej) => ej.series).filter((s) => s.completada).length, 0)
  const proteinaPorDia = comidasRecientes.filter((c) => c.fecha >= inicioSemanaAnterior && c.fecha <= finSemanaAnterior).reduce((mapa, c) => mapa.set(c.fecha, (mapa.get(c.fecha) ?? 0) + c.proteinaG), new Map<string, number>())
  const diasProteina = [...proteinaPorDia.values()].filter((v) => v >= proteinaObjetivo).length
  const pesosSemanaAnterior = pesos.filter((p) => p.fecha >= inicioSemanaAnterior && p.fecha <= finSemanaAnterior).map((p) => p.pesoKg)
  const inicioDosSemanas = sumarDiasLocal(inicioSemanaAnterior, -7)
  const finDosSemanas = sumarDiasLocal(inicioSemanaAnterior, -1)
  const pesosDosSemanas = pesos.filter((p) => p.fecha >= inicioDosSemanas && p.fecha <= finDosSemanas).map((p) => p.pesoKg)
  const promedioPeso = (valores: number[]) => valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null
  const cambioPesoSemanal = promedioPeso(pesosSemanaAnterior) != null && promedioPeso(pesosDosSemanas) != null ? promedioPeso(pesosSemanaAnterior)! - promedioPeso(pesosDosSemanas)! : null

  async function upsertHabitoHoy(cambios: Partial<HabitoDiario>) {
    const existente = await db.habitos.where('fecha').equals(hoy).first()
    if (existente) {
      await db.habitos.update(existente.id, cambios)
    } else {
      await db.habitos.add({
        id: nuevoId(), fecha: hoy, aguaMl: 0, suenoHoras: 0, pasos: 0,
        ...cambios, creadoEn: ahoraISO()
      } as HabitoDiario)
    }
  }

  async function registrarAgua() {
    const actual = habitoHoy?.aguaMl ?? 0
    await upsertHabitoHoy({ aguaMl: actual + aguaExtra })
    mostrar(`Agua registrada: +${aguaExtra} ml`)
    setModalAgua(false)
  }

  async function guardarNota() {
    if (!nota.trim()) return
    const existente = habitoHoy?.notas ? `${habitoHoy.notas}\n${nota}` : nota
    await upsertHabitoHoy({ notas: existente })
    mostrar('Nota guardada')
    setNota('')
    setModalNota(false)
  }

  function abrirBienestar() {
    setSuenoRapido(habitoHoy?.suenoHoras ?? 0)
    setPasosRapidos(habitoHoy?.pasos ?? 0)
    setModalBienestar(true)
  }

  async function guardarBienestar() {
    if (suenoRapido < 0 || suenoRapido > 24 || pasosRapidos < 0) { mostrar('Revisa las horas de sueño y los pasos', 'error'); return }
    await upsertHabitoHoy({ suenoHoras: suenoRapido, pasos: Math.round(pasosRapidos) })
    mostrar('Sueño y pasos guardados')
    setModalBienestar(false)
  }

  return (
    <div className="pb-4">
      <header className="relative overflow-hidden mb-5 rounded-3xl bg-gradient-to-br from-accent-700 to-accent-500 text-white px-5 py-5 shadow-lg shadow-accent-600/20">
        <div className="absolute -right-8 -top-12 w-36 h-36 rounded-full bg-white/10"/><div className="absolute right-12 -bottom-16 w-28 h-28 rounded-full bg-white/10"/>
        <p className="relative text-sm text-white/75 capitalize">{formatoLargo(hoy)}</p>
        <h1 className="relative font-display text-2xl font-bold">
          {perfil?.nombre ? `Hola, ${perfil.nombre.split(' ')[0]}` : 'Hola'}
        </h1>
        <p className="relative text-xs text-white/80 mt-1">Tu progreso de hoy, en un solo lugar.</p>
      </header>

      {((perfil?.mostrarPesoInicio ?? true) || (perfil?.mostrarEntrenamientoInicio ?? true)) && <div className="grid grid-cols-2 gap-3 mb-3">
        {(perfil?.mostrarPesoInicio ?? true) && <Card>
          <p className="text-xs text-base-400 mb-1">Peso actual</p>
          {pesoActual != null ? (
            <>
              <p className="font-display text-2xl font-bold">{pesoVista(pesoActual)} {unidadPeso(unidad)}</p>
              <p className="text-xs text-base-400 mt-1">
                {cambio7 != null ? `${cambio7 > 0 ? '+' : ''}${pesoVista(cambio7)} ${unidadPeso(unidad)} (7 días)` : 'Sin datos de 7 días'}
              </p>
              <p className="text-xs text-base-400">
                {cambio30 != null ? `${cambio30 > 0 ? '+' : ''}${pesoVista(cambio30)} ${unidadPeso(unidad)} (30 días)` : 'Sin datos de 30 días'}
              </p>
            </>
          ) : (
            <p className="text-sm text-base-400">Sin registros aún</p>
          )}
        </Card>}

        {(perfil?.mostrarEntrenamientoInicio ?? true) && <Card>
          <p className="text-xs text-base-400 mb-1">Entrenamiento de hoy</p>
          {entrenamientoHoy ? (
            <>
              <p className="font-display font-semibold">{entrenamientoHoy.nombreRutina}</p>
              <p className="text-xs text-base-400 mt-1">{entrenamientoHoy.finalizado ? 'Completado' : 'En curso'}</p>
              <Link to={`/entrenamientos/${entrenamientoHoy.id}`} className="text-xs font-medium text-accent-600 mt-1 inline-block">Ver →</Link>
            </>
          ) : (
            <>
              <p className="text-sm text-base-400 mb-2">Aún no registraste nada</p>
              <Link to="/entrenamientos" className="text-xs font-medium text-accent-600">Iniciar entrenamiento →</Link>
            </>
          )}
        </Card>}
      </div>}

      {(perfil?.mostrarNutricionInicio ?? true) && <Card className="mb-3">
        <p className="text-xs text-base-400 mb-2">Alimentación de hoy</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ProgressBar valor={totales.calorias} objetivo={caloriasObjetivo} color="bg-energy-500" etiqueta="Calorías" />
          <ProgressBar valor={totales.proteinaG} objetivo={proteinaObjetivo} color="bg-accent-500" etiqueta="Proteína (g)" />
          <ProgressBar valor={totales.carbohidratosG} objetivo={carbohidratosObjetivo} color="bg-sky-500" etiqueta="Carbohidratos (g)" />
          <ProgressBar valor={totales.grasaG} objetivo={grasaObjetivo} color="bg-amber-500" etiqueta="Grasas (g)" />
        </div>
      </Card>}

      {(perfil?.mostrarHabitosInicio ?? true) && <div className="grid grid-cols-2 gap-3 mb-5">
        <Card>
          <div className="flex items-center gap-2 text-base-400 mb-1">
            <Droplets size={16} />
            <p className="text-xs">Agua</p>
          </div>
          <p className="font-display font-semibold">{habitoHoy?.aguaMl ?? 0} / {perfil?.aguaObjetivoMl ?? 2000} ml</p>
        </Card>
        <Card className="p-0 overflow-hidden">
          <button
            type="button"
            onClick={abrirBienestar}
            aria-label="Registrar sueño y pasos"
            className="w-full min-h-24 p-4 text-left active:bg-base-50 dark:active:bg-base-700 transition-colors"
          >
            <div className="flex items-center gap-2 text-base-400 mb-1">
              <Moon size={16} />
              <p className="text-xs">Sueño / Pasos</p>
            </div>
            <p className="font-display font-semibold text-sm">{habitoHoy?.suenoHoras ?? 0}/{perfil?.suenoObjetivoHoras ?? 8} h · <Footprints size={14} className="inline" /> {habitoHoy?.pasos ?? 0}/{perfil?.pasosObjetivo ?? 8000}</p>
            <p className="mt-2 text-xs font-semibold text-accent-600">Registrar →</p>
          </button>
        </Card>
      </div>}

      {(perfil?.mostrarObjetivosInicio ?? true) && <Card className="mb-4">
        <p className="font-display font-semibold mb-3">Objetivos de esta semana</p>
        <MetaSemanal etiqueta="Entrenamientos" actual={entrenosEstaSemana} objetivo={perfil?.objetivoEntrenamientosSemana ?? 3} />
        <MetaSemanal etiqueta="Registros de peso" actual={pesosEstaSemana} objetivo={perfil?.objetivoPesosSemana ?? 2} />
      </Card>}

      {(perfil?.mostrarResumenInicio ?? true) && <Card className="mb-4">
        <p className="font-display font-semibold mb-2">Tu semana anterior</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center"><div><strong className="block text-lg">{entrenosSemanaAnterior.length}</strong><small className="text-base-400">entrenos</small></div><div><strong className="block text-lg">{seriesSemanaAnterior}</strong><small className="text-base-400">series efectivas</small></div><div><strong className="block text-lg">{diasProteina}/7</strong><small className="text-base-400">proteína</small></div><div><strong className="block text-lg">{cambioPesoSemanal == null ? '—' : `${cambioPesoSemanal > 0 ? '+' : ''}${pesoVista(cambioPesoSemanal)}`}</strong><small className="text-base-400">{unidadPeso(unidad)} promedio</small></div></div>
      </Card>}

      {(perfil?.mostrarCalendarioInicio ?? true) && <CalendarioActividad mesISO={inicioMes} entrenos={entrenosMes.map((x) => x.fecha)} comidas={comidasMes.map((x) => x.fecha)} habitos={habitosMes.map((x) => x.fecha)} pesos={pesosMes.map((x) => x.fecha)} />}

      <p className="text-sm font-semibold text-base-500 dark:text-base-300 mb-2">Accesos rápidos</p>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        <AccesoRapido icono={Utensils} etiqueta="Comida" to="/comidas" />
        <AccesoRapido icono={Scale} etiqueta="Peso" to="/peso" />
        <AccesoRapido icono={Dumbbell} etiqueta="Entrenar" to="/entrenamientos" />
        <AccesoRapido icono={Droplets} etiqueta="Agua" onClick={() => setModalAgua(true)} />
        <AccesoRapido icono={Moon} etiqueta="Sueño/Pasos" onClick={abrirBienestar} />
        <AccesoRapido icono={StickyNote} etiqueta="Nota" onClick={() => setModalNota(true)} />
      </div>

      <Modal abierto={modalAgua} onCerrar={() => setModalAgua(false)} titulo="Registrar agua">
        <div className="flex flex-col gap-4">
          <Campo id="agua" etiqueta="Cantidad (ml)">
            <Input id="agua" type="number" inputMode="numeric" min={0} step={50} value={aguaExtra} onChange={(e) => setAguaExtra(Number(e.target.value))} />
          </Campo>
          <div className="flex gap-2">
            {[100, 250, 500].map((v) => (
              <button key={v} onClick={() => setAguaExtra(v)} className="flex-1 rounded-xl border border-base-200 dark:border-base-600 py-2 text-sm font-medium">{v} ml</button>
            ))}
          </div>
          <Button onClick={registrarAgua}><Plus size={16} /> Añadir</Button>
        </div>
      </Modal>

      <Modal abierto={modalBienestar} onCerrar={() => setModalBienestar(false)} titulo="Sueño y pasos de hoy">
        <div className="flex flex-col gap-5">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-50 dark:from-indigo-950/40 dark:to-sky-950/30 p-4">
            <p className="font-display font-semibold flex items-center gap-2"><Moon size={18} className="text-indigo-500" /> Recuperación diaria</p>
            <p className="mt-1 text-xs text-base-500 dark:text-base-300">Registrá el descanso y la actividad del día. Podés corregir estos valores cuando quieras.</p>
          </div>
          <Campo id="sueno-rapido" etiqueta="Horas de sueño">
            <Input id="sueno-rapido" type="number" inputMode="decimal" min={0} max={24} step={0.25} value={suenoRapido} onChange={(e) => setSuenoRapido(Number(e.target.value))} />
          </Campo>
          <div className="grid grid-cols-4 gap-2" aria-label="Valores rápidos de sueño">
            {[6, 7, 8, 9].map((v) => (
              <button key={v} type="button" onClick={() => setSuenoRapido(v)} className={`min-h-11 rounded-xl border text-sm font-semibold transition ${suenoRapido === v ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200' : 'border-base-200 dark:border-base-600'}`}>{v} h</button>
            ))}
          </div>
          <Campo id="pasos-rapidos" etiqueta="Pasos del día">
            <Input id="pasos-rapidos" type="number" inputMode="numeric" min={0} step={100} value={pasosRapidos} onChange={(e) => setPasosRapidos(Number(e.target.value))} />
          </Campo>
          <div className="grid grid-cols-3 gap-2" aria-label="Valores rápidos de pasos">
            {[5000, 8000, 10000].map((v) => (
              <button key={v} type="button" onClick={() => setPasosRapidos(v)} className={`min-h-11 rounded-xl border text-xs font-semibold transition ${pasosRapidos === v ? 'border-accent-500 bg-accent-50 text-accent-700 dark:bg-accent-950/50 dark:text-accent-200' : 'border-base-200 dark:border-base-600'}`}>{v.toLocaleString('es-AR')}</button>
            ))}
          </div>
          <Button onClick={guardarBienestar}><Moon size={16} /> Guardar sueño y pasos</Button>
        </div>
      </Modal>

      <Modal abierto={modalNota} onCerrar={() => setModalNota(false)} titulo="Añadir nota">
        <div className="flex flex-col gap-4">
          <Campo id="nota" etiqueta="Nota del día">
            <TextArea id="nota" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="¿Cómo te sentiste hoy?" />
          </Campo>
          <Button onClick={guardarNota}>Guardar nota</Button>
        </div>
      </Modal>
    </div>
  )
}

function MetaSemanal({ etiqueta, actual, objetivo }: { etiqueta: string; actual: number; objetivo: number }) {
  return <div className="mb-3 last:mb-0"><div className="flex justify-between text-sm mb-1"><span>{etiqueta}</span><strong>{Math.min(actual, objetivo)} de {objetivo}</strong></div><div className="flex gap-1">{Array.from({ length: objetivo }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < actual ? 'bg-accent-500' : 'bg-base-100 dark:bg-base-700'}`} />)}</div></div>
}

function CalendarioActividad({ mesISO, entrenos, comidas, habitos, pesos }: { mesISO: string; entrenos: string[]; comidas: string[]; habitos: string[]; pesos: string[] }) {
  const fecha = new Date(`${mesISO}T12:00:00`); const dias = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate(); const offset = (new Date(fecha.getFullYear(), fecha.getMonth(), 1).getDay() + 6) % 7
  const activos = new Set([...entrenos, ...comidas, ...habitos, ...pesos])
  return <Card className="mb-5"><p className="font-display font-semibold mb-3 flex items-center gap-2"><CalendarDays size={17} /> Actividad del mes</p><div className="grid grid-cols-7 gap-1 text-center text-[11px]">{['L','M','X','J','V','S','D'].map((d) => <span key={d} className="text-base-400">{d}</span>)}{Array.from({ length: offset }, (_, i) => <span key={`v${i}`} />)}{Array.from({ length: dias }, (_, i) => { const dia = i + 1; const iso = `${mesISO.slice(0, 8)}${String(dia).padStart(2, '0')}`; return <span key={dia} title={iso} className={`aspect-square rounded-lg flex items-center justify-center ${activos.has(iso) ? 'bg-accent-500 text-white font-semibold' : 'bg-base-50 dark:bg-base-800 text-base-400'}`}>{dia}</span> })}</div><p className="text-xs text-base-400 mt-2">Marcado cuando registraste entrenamiento, comida, hábito o peso.</p></Card>
}

function lunesDeSemana(iso: string) { const d = new Date(`${iso}T12:00:00`); const delta = (d.getDay() + 6) % 7; d.setDate(d.getDate() - delta); return d.toISOString().slice(0, 10) }
function sumarDiasLocal(iso: string, dias: number) { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10) }

function pesoEnOAntesDe(pesos: { fecha: string; pesoKg: number }[], dias: number): number | null {
  if (pesos.length === 0) return null
  const limite = new Date()
  limite.setDate(limite.getDate() - dias)
  const limiteISO = limite.toISOString().slice(0, 10)
  const candidatos = pesos.filter((p) => p.fecha <= limiteISO)
  if (candidatos.length === 0) return pesos[0].pesoKg
  return candidatos[candidatos.length - 1].pesoKg
}

function AccesoRapido({
  icono: Icono, etiqueta, to, onClick
}: { icono: any; etiqueta: string; to?: string; onClick?: () => void }) {
  const contenido = (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-base-100 dark:border-base-700 bg-white dark:bg-base-800 py-3.5 hover:border-accent-300 dark:hover:border-accent-600 transition">
      <Icono size={20} className="text-accent-600" />
      <span className="text-xs font-medium text-base-600 dark:text-base-300">{etiqueta}</span>
    </div>
  )
  if (to) return <Link to={to}>{contenido}</Link>
  return <button onClick={onClick} className="w-full">{contenido}</button>
}
