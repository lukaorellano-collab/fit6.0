import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Download, Upload, Trash2, Moon, Sun, Database, ShieldCheck, Sparkles, CalendarPlus } from 'lucide-react'
import { db } from '@/db/database'
import { borrarTodosLosDatos } from '@/db/database'
import { cargarDatosDeEjemplo } from '@/db/seed'
import { useProfile, guardarPerfil } from '@/hooks/useProfile'
import { useDarkMode } from '@/hooks/useDarkMode'
import { useToast } from '@/hooks/useToast'
import { useConfirm } from '@/hooks/useConfirm'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Campo, Input, Select } from '@/components/ui/Input'
import { exportarBackupCompleto, importarBackup } from '@/services/exportImport'
import { exportarCSV } from '@/services/csv'
import { medidaACm, medidaDesdeCm, pesoAKg, pesoDesdeKg, unidadMedida, unidadPeso } from '@/utils/units'
import type { ColorAcento, DensidadUI, ModoImportacion, NivelActividad, ObjetivoPrincipal, Sexo, UnidadSistema } from '@/types'
import { descargarRecordatorioEntrenamiento } from '@/services/calendar'
import { caloriasDesdeMacros, estimarCalorias, sugerirMacros } from '@/utils/nutrition'

export default function Settings() {
  const { perfil, perfilCargado } = useProfile()
  const { modoOscuro, alternar } = useDarkMode()
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const inputImportar = useRef<HTMLInputElement>(null)
  const [modoImportacion, setModoImportacion] = useState<ModoImportacion>('combinar')
  const [almacenamiento, setAlmacenamiento] = useState<{ uso?: number; cuota?: number; persistente?: boolean }>({})
  const [ultimoBackup, setUltimoBackup] = useState(localStorage.getItem('fittrack-last-backup'))
  const [recordatorio, setRecordatorio] = useState({ nombre: 'Entrenamiento', dia: String(new Date().getDay()), hora: '19:00' })

  const [form, setForm] = useState({
    nombre: '', edad: '', sexo: '' as Sexo | '', alturaCm: '', pesoInicialKg: '', pesoCorporal: '', pesoObjetivoKg: '',
    nivelActividad: 'moderado' as NivelActividad, frecuenciaEntrenamiento: '3', modoObjetivosNutricion: 'manual' as 'manual' | 'calculado',
    objetivoPrincipal: 'mantener' as ObjetivoPrincipal, caloriasObjetivo: '', proteinaObjetivoG: '',
    carbohidratosObjetivoG: '', grasaObjetivoG: '', unidad: 'metrico' as UnidadSistema,
    incrementoPesoKg: '2.5', vibracionActiva: true, objetivoEntrenamientosSemana: '3', objetivoPesosSemana: '2'
    , aguaObjetivoMl: '2000', suenoObjetivoHoras: '8', pasosObjetivo: '8000', colorAcento: 'esmeralda' as ColorAcento, densidadUI: 'comoda' as DensidadUI,
    mostrarPesoInicio: true, mostrarEntrenamientoInicio: true, mostrarNutricionInicio: true, mostrarHabitosInicio: true,
    mostrarObjetivosInicio: true, mostrarResumenInicio: true, mostrarCalendarioInicio: true
  })

  useEffect(() => {
    if (perfil) {
      setForm({
        nombre: perfil.nombre ?? '', edad: perfil.edad != null ? String(perfil.edad) : '',
        sexo: perfil.sexo ?? '', alturaCm: perfil.alturaCm != null ? String(medidaDesdeCm(perfil.alturaCm, perfil.unidad)) : '',
        pesoInicialKg: perfil.pesoInicialKg != null ? String(pesoDesdeKg(perfil.pesoInicialKg, perfil.unidad)) : '',
        pesoCorporal: perfil.pesoCorporalKg != null ? String(pesoDesdeKg(perfil.pesoCorporalKg, perfil.unidad)) : (perfil.pesoInicialKg != null ? String(pesoDesdeKg(perfil.pesoInicialKg, perfil.unidad)) : ''),
        pesoObjetivoKg: perfil.pesoObjetivoKg != null ? String(pesoDesdeKg(perfil.pesoObjetivoKg, perfil.unidad)) : '',
        nivelActividad: perfil.nivelActividad ?? 'moderado', frecuenciaEntrenamiento: String(perfil.frecuenciaEntrenamiento ?? 3),
        modoObjetivosNutricion: perfil.modoObjetivosNutricion ?? 'manual',
        objetivoPrincipal: perfil.objetivoPrincipal, caloriasObjetivo: String(perfil.caloriasObjetivo),
        proteinaObjetivoG: String(perfil.proteinaObjetivoG), carbohidratosObjetivoG: String(perfil.carbohidratosObjetivoG),
        grasaObjetivoG: String(perfil.grasaObjetivoG), unidad: perfil.unidad,
        incrementoPesoKg: String(perfil.incrementoPesoKg ?? 2.5), vibracionActiva: perfil.vibracionActiva ?? true,
        objetivoEntrenamientosSemana: String(perfil.objetivoEntrenamientosSemana ?? 3), objetivoPesosSemana: String(perfil.objetivoPesosSemana ?? 2),
        aguaObjetivoMl: String(perfil.aguaObjetivoMl ?? 2000), suenoObjetivoHoras: String(perfil.suenoObjetivoHoras ?? 8), pasosObjetivo: String(perfil.pasosObjetivo ?? 8000),
        colorAcento: perfil.colorAcento ?? 'esmeralda', densidadUI: perfil.densidadUI ?? 'comoda',
        mostrarPesoInicio: perfil.mostrarPesoInicio ?? true, mostrarEntrenamientoInicio: perfil.mostrarEntrenamientoInicio ?? true,
        mostrarNutricionInicio: perfil.mostrarNutricionInicio ?? true, mostrarHabitosInicio: perfil.mostrarHabitosInicio ?? true,
        mostrarObjetivosInicio: perfil.mostrarObjetivosInicio ?? true, mostrarResumenInicio: perfil.mostrarResumenInicio ?? true, mostrarCalendarioInicio: perfil.mostrarCalendarioInicio ?? true
      })
    }
  }, [perfil])

  useEffect(() => { void actualizarAlmacenamiento() }, [])

  async function actualizarAlmacenamiento() {
    if (!navigator.storage) return
    const [estimado, persistente] = await Promise.all([navigator.storage.estimate(), navigator.storage.persisted?.()])
    setAlmacenamiento({ uso: estimado.usage, cuota: estimado.quota, persistente })
  }

  async function guardar() {
    await guardarPerfil({
      nombre: form.nombre.trim(),
      edad: form.edad ? Number(form.edad) : undefined,
      sexo: form.sexo || undefined,
      alturaCm: form.alturaCm ? medidaACm(Number(form.alturaCm), form.unidad) : undefined,
      pesoInicialKg: form.pesoInicialKg ? pesoAKg(Number(form.pesoInicialKg), form.unidad) : undefined,
      pesoCorporalKg: form.pesoCorporal ? pesoAKg(Number(form.pesoCorporal), form.unidad) : undefined,
      pesoObjetivoKg: form.pesoObjetivoKg ? pesoAKg(Number(form.pesoObjetivoKg), form.unidad) : undefined,
      objetivoPrincipal: form.objetivoPrincipal,
      nivelActividad: form.nivelActividad,
      frecuenciaEntrenamiento: Number(form.frecuenciaEntrenamiento) || 0,
      modoObjetivosNutricion: form.modoObjetivosNutricion,
      caloriasObjetivo: Math.max(0, Number(form.caloriasObjetivo) || 0),
      proteinaObjetivoG: Math.max(0, Number(form.proteinaObjetivoG) || 0),
      carbohidratosObjetivoG: Math.max(0, Number(form.carbohidratosObjetivoG) || 0),
      grasaObjetivoG: Math.max(0, Number(form.grasaObjetivoG) || 0),
      unidad: form.unidad
      , incrementoPesoKg: Number(form.incrementoPesoKg) || 2.5, vibracionActiva: form.vibracionActiva,
      objetivoEntrenamientosSemana: Math.max(0, Number(form.objetivoEntrenamientosSemana) || 0),
      objetivoPesosSemana: Math.max(0, Number(form.objetivoPesosSemana) || 0)
      , aguaObjetivoMl: Math.max(0, Number(form.aguaObjetivoMl) || 0), suenoObjetivoHoras: Math.max(0, Number(form.suenoObjetivoHoras) || 0), pasosObjetivo: Math.max(0, Number(form.pasosObjetivo) || 0),
      colorAcento: form.colorAcento, densidadUI: form.densidadUI,
      mostrarPesoInicio: form.mostrarPesoInicio, mostrarEntrenamientoInicio: form.mostrarEntrenamientoInicio, mostrarNutricionInicio: form.mostrarNutricionInicio,
      mostrarHabitosInicio: form.mostrarHabitosInicio, mostrarObjetivosInicio: form.mostrarObjetivosInicio, mostrarResumenInicio: form.mostrarResumenInicio, mostrarCalendarioInicio: form.mostrarCalendarioInicio
    })
    mostrar('Perfil guardado')
  }

  function cambiarUnidad(nueva: UnidadSistema) {
    if (nueva === form.unidad) return
    const peso = (valor: string) => valor ? String(pesoDesdeKg(pesoAKg(Number(valor), form.unidad), nueva)) : ''
    const medida = (valor: string) => valor ? String(medidaDesdeCm(medidaACm(Number(valor), form.unidad), nueva)) : ''
    setForm({ ...form, unidad: nueva, alturaCm: medida(form.alturaCm), pesoInicialKg: peso(form.pesoInicialKg), pesoCorporal: peso(form.pesoCorporal), pesoObjetivoKg: peso(form.pesoObjetivoKg) })
  }

  async function calcularObjetivos() {
    const pesoVista = Number(form.pesoCorporal || form.pesoInicialKg)
    const pesoKg = pesoVista ? pesoAKg(pesoVista, form.unidad) : 0
    const resultado = estimarCalorias({ pesoKg, alturaCm: form.alturaCm ? medidaACm(Number(form.alturaCm), form.unidad) : 0, edad: Number(form.edad), sexo: form.sexo || 'otro', actividad: form.nivelActividad, objetivo: form.objetivoPrincipal })
    if (!resultado) { mostrar('Completa edad, sexo masculino/femenino, altura y peso corporal', 'error'); return }
    const macros = sugerirMacros(resultado.objetivo, pesoKg, form.objetivoPrincipal)
    setForm({ ...form, modoObjetivosNutricion: 'calculado', caloriasObjetivo: String(resultado.objetivo), proteinaObjetivoG: String(macros.proteina), carbohidratosObjetivoG: String(macros.carbohidratos), grasaObjetivoG: String(macros.grasa) })
    const ultimo = await db.pesoMedidas.orderBy('fecha').last()
    if (!ultimo || ultimo.pesoKg !== pesoKg) mostrar(`Estimación aplicada: ${resultado.objetivo} kcal/día`)
  }

  function igualarCaloriasAMacros() {
    setForm({ ...form, modoObjetivosNutricion: 'manual', caloriasObjetivo: String(caloriasDesdeMacros(Number(form.proteinaObjetivoG) || 0, Number(form.carbohidratosObjetivoG) || 0, Number(form.grasaObjetivoG) || 0)) })
  }

  function ajustarCarbohidratos() {
    const disponibles = (Number(form.caloriasObjetivo) || 0) - (Number(form.proteinaObjetivoG) || 0) * 4 - (Number(form.grasaObjetivoG) || 0) * 9
    setForm({ ...form, modoObjetivosNutricion: 'manual', carbohidratosObjetivoG: String(Math.max(0, Math.round(disponibles / 4))) })
  }

  async function onExportarJSON() {
    await exportarBackupCompleto()
    setUltimoBackup(localStorage.getItem('fittrack-last-backup'))
    mostrar('Copia de seguridad descargada')
  }

  async function onImportarJSON(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    const ok = await confirmar({
      titulo: 'Importar datos',
      mensaje: modoImportacion === 'reemplazar' ? 'Se borrarán los datos actuales y se restaurará la copia. ¿Deseas continuar?' : 'Los registros se combinarán por ID con los actuales. ¿Deseas continuar?',
      textoConfirmar: 'Importar'
    })
    if (!ok) return
    const res = await importarBackup(archivo, modoImportacion)
    mostrar(res.mensaje, res.ok ? 'exito' : 'error')
  }

  async function onExportarCSV(tipo: 'entrenamientos' | 'comidas' | 'peso' | 'habitos') {
    if (tipo === 'entrenamientos') {
      const filas = await db.entrenamientos.toArray()
      const aplanado = filas.flatMap((e) =>
        e.ejercicios.flatMap((ej) => ej.series.map((s, i) => ({
          fecha: e.fecha, rutina: e.nombreRutina, ejercicio: ej.nombreEjercicio, serie: i + 1,
          reps: s.reps, pesoKg: s.pesoKg, completada: s.completada ? 'sí' : 'no'
        })))
      )
      exportarCSV(aplanado, [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'rutina', titulo: 'Rutina' }, { clave: 'ejercicio', titulo: 'Ejercicio' },
        { clave: 'serie', titulo: 'Serie' }, { clave: 'reps', titulo: 'Repeticiones' }, { clave: 'pesoKg', titulo: 'Peso (kg)' }, { clave: 'completada', titulo: 'Completada' }
      ], 'entrenamientos.csv')
    } else if (tipo === 'comidas') {
      const filas = await db.comidas.toArray()
      exportarCSV(filas, [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'tipo', titulo: 'Tipo' }, { clave: 'nombre', titulo: 'Alimento' },
        { clave: 'cantidad', titulo: 'Cantidad' }, { clave: 'calorias', titulo: 'Calorías' }, { clave: 'proteinaG', titulo: 'Proteína (g)' },
        { clave: 'carbohidratosG', titulo: 'Carbohidratos (g)' }, { clave: 'grasaG', titulo: 'Grasas (g)' }
      ], 'comidas.csv')
    } else if (tipo === 'peso') {
      const filas = await db.pesoMedidas.toArray()
      exportarCSV(filas, [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'pesoKg', titulo: 'Peso (kg)' }, { clave: 'cinturaCm', titulo: 'Cintura (cm)' },
        { clave: 'pechoCm', titulo: 'Pecho (cm)' }, { clave: 'brazoCm', titulo: 'Brazo (cm)' }, { clave: 'piernaCm', titulo: 'Pierna (cm)' },
        { clave: 'grasaCorporalPct', titulo: '% Grasa corporal' }
      ], 'peso-y-medidas.csv')
    } else {
      const filas = await db.habitos.toArray()
      exportarCSV(filas, [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'aguaMl', titulo: 'Agua (ml)' }, { clave: 'suenoHoras', titulo: 'Sueño (h)' },
        { clave: 'pasos', titulo: 'Pasos' }, { clave: 'estadoAnimo', titulo: 'Estado de ánimo' }, { clave: 'energia', titulo: 'Energía' }
      ], 'habitos.csv')
    }
    mostrar('Archivo CSV descargado')
  }

  async function onCargarEjemplo() {
    const ok = await confirmar({ titulo: 'Cargar datos de ejemplo', mensaje: 'Se añadirán registros de ejemplo a tu app para que puedas explorarla. Puedes borrarlos luego desde aquí.', textoConfirmar: 'Cargar' })
    if (!ok) return
    const cargados = await cargarDatosDeEjemplo()
    mostrar(cargados ? 'Datos de ejemplo cargados' : 'Los datos de ejemplo ya estaban cargados', cargados ? 'exito' : 'error')
  }

  async function onBorrarTodo() {
    const ok = await confirmar({
      titulo: 'Borrar todos los datos',
      mensaje: 'Se eliminarán permanentemente todos tus entrenamientos, comidas, pesos, hábitos, fotos y tu perfil de este dispositivo. Esta acción no se puede deshacer.',
      peligroso: true, textoConfirmar: 'Borrar todo'
    })
    if (!ok) return
    await borrarTodosLosDatos()
    mostrar('Todos los datos fueron borrados')
  }

  if (!perfilCargado) return <p className="text-sm text-base-400 py-10 text-center">Cargando…</p>

  return (
    <div className="pb-4">
      <h1 className="font-display text-2xl font-bold mb-4">Configuración</h1>

      <Card className="mb-4 flex items-center gap-3 text-sm text-base-600 dark:text-base-300">
        <ShieldCheck size={20} className="text-accent-600 shrink-0" />
        Todos tus datos se guardan únicamente en este dispositivo (IndexedDB). No se envían a ningún servidor.
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3">Perfil y objetivos</p>
        <div className="flex flex-col gap-3">
          <Campo id="nombre-perfil" etiqueta="Nombre">
            <Input id="nombre-perfil" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="edad-perfil" etiqueta="Edad"><Input id="edad-perfil" type="number" inputMode="numeric" value={form.edad} onChange={(e) => setForm({ ...form, edad: e.target.value })} /></Campo>
            <Campo id="sexo-perfil" etiqueta="Sexo (opcional)">
              <Select id="sexo-perfil" value={form.sexo} onChange={(e) => setForm({ ...form, sexo: e.target.value as Sexo })}>
                <option value="">Prefiero no decir</option>
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
                <option value="otro">Otro</option>
              </Select>
            </Campo>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="altura-perfil" etiqueta={`Altura (${unidadMedida(form.unidad)})`}><Input id="altura-perfil" type="number" inputMode="decimal" value={form.alturaCm} onChange={(e) => setForm({ ...form, alturaCm: e.target.value })} /></Campo>
            <Campo id="peso-corporal" etiqueta={`Peso actual (${unidadPeso(form.unidad)})`}><Input id="peso-corporal" type="number" inputMode="decimal" value={form.pesoCorporal} onChange={(e) => setForm({ ...form, pesoCorporal: e.target.value })} /></Campo>
            <Campo id="peso-inicial" etiqueta={`Peso inicial (${unidadPeso(form.unidad)})`}><Input id="peso-inicial" type="number" inputMode="decimal" value={form.pesoInicialKg} onChange={(e) => setForm({ ...form, pesoInicialKg: e.target.value })} /></Campo>
            <Campo id="peso-objetivo" etiqueta={`Peso objetivo (${unidadPeso(form.unidad)})`}><Input id="peso-objetivo" type="number" inputMode="decimal" value={form.pesoObjetivoKg} onChange={(e) => setForm({ ...form, pesoObjetivoKg: e.target.value })} /></Campo>
          </div>
          <Campo id="objetivo-principal" etiqueta="Objetivo principal">
            <Select id="objetivo-principal" value={form.objetivoPrincipal} onChange={(e) => setForm({ ...form, objetivoPrincipal: e.target.value as ObjetivoPrincipal })}>
              <option value="perder_grasa">Perder grasa</option>
              <option value="mantener">Mantener peso</option>
              <option value="ganar_masa">Ganar masa muscular</option>
            </Select>
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="nivel-actividad" etiqueta="Nivel de actividad">
              <Select id="nivel-actividad" value={form.nivelActividad} onChange={(e) => setForm({ ...form, nivelActividad: e.target.value as NivelActividad })}>
                <option value="sedentario">Sedentario</option><option value="ligero">Ligero</option><option value="moderado">Moderado</option><option value="alto">Alto</option><option value="muy_alto">Muy alto</option>
              </Select>
            </Campo>
            <Campo id="frecuencia-entreno" etiqueta="Entrenos por semana"><Input id="frecuencia-entreno" type="number" min={0} max={14} value={form.frecuenciaEntrenamiento} onChange={(e) => setForm({ ...form, frecuenciaEntrenamiento: e.target.value })} /></Campo>
          </div>
          <div className="rounded-xl bg-base-50 dark:bg-base-800 p-3">
            <div className="flex items-center justify-between gap-3 mb-2"><div><p className="text-sm font-semibold">Objetivos nutricionales</p><p className="text-xs text-base-400">Estimación Mifflin–St Jeor o ajuste manual</p></div><Button variante="secundario" tamano="sm" onClick={calcularObjetivos}>Calcular</Button></div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              {(['calculado', 'manual'] as const).map((modo) => <button key={modo} onClick={() => setForm({ ...form, modoObjetivosNutricion: modo })} className={`rounded-lg px-3 text-sm ${form.modoObjetivosNutricion === modo ? 'bg-accent-600 text-white' : 'bg-white dark:bg-base-700'}`}>{modo === 'calculado' ? 'Calculado' : 'Manual'}</button>)}
            </div>
            <p className="text-xs text-base-400">Es una orientación para adultos, no una indicación médica. Ajusta según tu evolución.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="calorias-obj" etiqueta="Calorías objetivo"><Input id="calorias-obj" type="number" inputMode="numeric" value={form.caloriasObjetivo} onChange={(e) => setForm({ ...form, caloriasObjetivo: e.target.value })} /></Campo>
            <Campo id="proteina-obj" etiqueta="Proteína objetivo (g)"><Input id="proteina-obj" type="number" inputMode="numeric" value={form.proteinaObjetivoG} onChange={(e) => setForm({ ...form, proteinaObjetivoG: e.target.value })} /></Campo>
            <Campo id="carbos-obj" etiqueta="Carbohidratos objetivo (g)"><Input id="carbos-obj" type="number" inputMode="numeric" value={form.carbohidratosObjetivoG} onChange={(e) => setForm({ ...form, carbohidratosObjetivoG: e.target.value })} /></Campo>
            <Campo id="grasa-obj" etiqueta="Grasas objetivo (g)"><Input id="grasa-obj" type="number" inputMode="numeric" value={form.grasaObjetivoG} onChange={(e) => setForm({ ...form, grasaObjetivoG: e.target.value })} /></Campo>
          </div>
          <div className="rounded-xl border border-base-100 dark:border-base-700 p-3"><p className="text-xs text-base-400 mb-2">Los macros actuales equivalen a {caloriasDesdeMacros(Number(form.proteinaObjetivoG) || 0, Number(form.carbohidratosObjetivoG) || 0, Number(form.grasaObjetivoG) || 0)} kcal.</p><div className="grid grid-cols-2 gap-2"><Button variante="secundario" tamano="sm" onClick={igualarCaloriasAMacros}>Usar esas kcal</Button><Button variante="secundario" tamano="sm" onClick={ajustarCarbohidratos}>Ajustar carbos</Button></div></div>
          <Campo id="unidad-perfil" etiqueta="Unidades">
            <Select id="unidad-perfil" value={form.unidad} onChange={(e) => cambiarUnidad(e.target.value as UnidadSistema)}>
              <option value="metrico">Métrico (kg, cm)</option>
              <option value="imperial">Imperial (lb, in)</option>
            </Select>
          </Campo>
          <Button onClick={guardar}>Guardar perfil</Button>
        </div>
      </Card>

      <Card className="mb-4">
        <button onClick={alternar} className="w-full flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium text-sm">
            {modoOscuro ? <Moon size={18} /> : <Sun size={18} />} Modo oscuro
          </span>
          <span className={`w-11 h-6 rounded-full flex items-center px-0.5 transition ${modoOscuro ? 'bg-accent-600 justify-end' : 'bg-base-200 dark:bg-base-600 justify-start'}`}>
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </span>
        </button>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-1">Apariencia e Inicio</p>
        <p className="text-xs text-base-400 mb-4">Adapta el color, la densidad y qué información quieres ver primero.</p>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Campo id="color-acento" etiqueta="Color principal"><Select id="color-acento" value={form.colorAcento} onChange={(e) => setForm({ ...form, colorAcento: e.target.value as ColorAcento })}><option value="esmeralda">Esmeralda</option><option value="azul">Azul</option><option value="violeta">Violeta</option><option value="coral">Coral</option></Select></Campo>
          <Campo id="densidad-ui" etiqueta="Tamaño de tarjetas"><Select id="densidad-ui" value={form.densidadUI} onChange={(e) => setForm({ ...form, densidadUI: e.target.value as DensidadUI })}><option value="comoda">Cómodo</option><option value="compacta">Compacto</option></Select></Campo>
        </div>
        <p className="text-sm font-medium mb-2">Secciones visibles</p>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {([
            ['mostrarPesoInicio','Peso'],['mostrarEntrenamientoInicio','Entrenamiento'],['mostrarNutricionInicio','Nutrición'],['mostrarHabitosInicio','Hábitos'],
            ['mostrarObjetivosInicio','Objetivos'],['mostrarResumenInicio','Resumen semanal'],['mostrarCalendarioInicio','Calendario']
          ] as const).map(([clave, etiqueta]) => <label key={clave} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${form[clave] ? 'border-accent-400 bg-accent-500/10' : 'border-base-100 dark:border-base-700'}`}><input type="checkbox" checked={form[clave]} onChange={(e) => setForm({ ...form, [clave]: e.target.checked })} className="accent-accent-600" />{etiqueta}</label>)}
        </div>
        <Button onClick={guardar} className="w-full">Guardar apariencia</Button>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3">Experiencia en el gimnasio</p>
        <div className="flex flex-col gap-4">
          <Campo id="incremento-peso" etiqueta="Incremento del stepper de peso">
            <Select id="incremento-peso" value={form.incrementoPesoKg} onChange={(e) => setForm({ ...form, incrementoPesoKg: e.target.value })}>
              {[1, 1.25, 2, 2.5, 5].map((v) => <option key={v} value={v}>{v} kg</option>)}
            </Select>
          </Campo>
          <button onClick={() => setForm({ ...form, vibracionActiva: !form.vibracionActiva })} className="w-full flex items-center justify-between">
            <span className="text-sm font-medium">Vibración al completar y terminar descanso</span>
            <span className={`w-11 h-6 rounded-full flex items-center px-0.5 ${form.vibracionActiva ? 'bg-accent-600 justify-end' : 'bg-base-200 dark:bg-base-600 justify-start'}`}><span className="w-5 h-5 rounded-full bg-white shadow" /></span>
          </button>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="objetivo-entrenos" etiqueta="Entrenos por semana"><Input id="objetivo-entrenos" type="number" min={1} max={14} value={form.objetivoEntrenamientosSemana} onChange={(e) => setForm({ ...form, objetivoEntrenamientosSemana: e.target.value })} /></Campo>
            <Campo id="objetivo-pesos" etiqueta="Registros de peso"><Input id="objetivo-pesos" type="number" min={1} max={7} value={form.objetivoPesosSemana} onChange={(e) => setForm({ ...form, objetivoPesosSemana: e.target.value })} /></Campo>
            <Campo id="objetivo-agua" etiqueta="Agua diaria (ml)"><Input id="objetivo-agua" type="number" min={0} step={100} value={form.aguaObjetivoMl} onChange={(e) => setForm({ ...form, aguaObjetivoMl: e.target.value })} /></Campo>
            <Campo id="objetivo-sueno" etiqueta="Sueño diario (h)"><Input id="objetivo-sueno" type="number" min={0} max={24} step={0.5} value={form.suenoObjetivoHoras} onChange={(e) => setForm({ ...form, suenoObjetivoHoras: e.target.value })} /></Campo>
            <Campo id="objetivo-pasos" etiqueta="Pasos diarios"><Input id="objetivo-pasos" type="number" min={0} step={500} value={form.pasosObjetivo} onChange={(e) => setForm({ ...form, pasosObjetivo: e.target.value })} /></Campo>
          </div>
          <Button onClick={guardar}>Guardar preferencias</Button>
        </div>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3 flex items-center gap-2"><Database size={18} /> Copia de seguridad</p>
        <div className="flex flex-col gap-2">
          <Button variante="secundario" onClick={onExportarJSON}><Download size={16} /> Crear backup completo (ZIP)</Button>
          <p className="text-xs text-base-400">Último backup: {ultimoBackup ? new Date(ultimoBackup).toLocaleString('es') : 'nunca'}</p>
          <Campo id="modo-importacion" etiqueta="Al importar">
            <Select id="modo-importacion" value={modoImportacion} onChange={(e) => setModoImportacion(e.target.value as ModoImportacion)}>
              <option value="combinar">Combinar con mis datos</option><option value="reemplazar">Reemplazar todo</option>
            </Select>
          </Campo>
          <input ref={inputImportar} type="file" accept=".zip,.json,application/zip,application/json" className="hidden" onChange={onImportarJSON} />
          <Button variante="secundario" onClick={() => inputImportar.current?.click()}><Upload size={16} /> Importar backup</Button>
        </div>
        <p className="font-display font-semibold mt-4 mb-2 text-sm">Exportar a CSV</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variante="secundario" tamano="sm" onClick={() => onExportarCSV('entrenamientos')}>Entrenamientos</Button>
          <Button variante="secundario" tamano="sm" onClick={() => onExportarCSV('comidas')}>Comidas</Button>
          <Button variante="secundario" tamano="sm" onClick={() => onExportarCSV('peso')}>Peso y medidas</Button>
          <Button variante="secundario" tamano="sm" onClick={() => onExportarCSV('habitos')}>Hábitos</Button>
        </div>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-2">Almacenamiento</p>
        <p className="text-sm text-base-500">Uso: {formatBytes(almacenamiento.uso)} de {formatBytes(almacenamiento.cuota)}</p>
        <p className="text-xs text-base-400 mb-3">Protección persistente: {almacenamiento.persistente ? 'activada' : 'no activada'}</p>
        {!almacenamiento.persistente && navigator.storage?.persist && <Button variante="secundario" onClick={async () => { await navigator.storage.persist(); await actualizarAlmacenamiento() }}>Proteger datos en este dispositivo</Button>}
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3 flex items-center gap-2"><CalendarPlus size={18} /> Recordatorio de entrenamiento</p>
        <p className="text-xs text-base-400 mb-3">Genera un evento semanal para tu calendario, sin servidor ni cuenta.</p>
        <div className="grid grid-cols-2 gap-3 mb-3"><Campo id="recordatorio-dia" etiqueta="Día"><Select id="recordatorio-dia" value={recordatorio.dia} onChange={(e) => setRecordatorio({ ...recordatorio, dia: e.target.value })}>{['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'].map((d, i) => <option key={d} value={i}>{d}</option>)}</Select></Campo><Campo id="recordatorio-hora" etiqueta="Hora"><Input id="recordatorio-hora" type="time" value={recordatorio.hora} onChange={(e) => setRecordatorio({ ...recordatorio, hora: e.target.value })} /></Campo></div>
        <Campo id="recordatorio-nombre" etiqueta="Nombre"><Input id="recordatorio-nombre" value={recordatorio.nombre} onChange={(e) => setRecordatorio({ ...recordatorio, nombre: e.target.value })} /></Campo>
        <Button variante="secundario" className="w-full mt-3" onClick={() => descargarRecordatorioEntrenamiento(recordatorio.nombre || 'Entrenamiento', Number(recordatorio.dia), recordatorio.hora)}><Download size={16} /> Descargar .ics</Button>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-2 flex items-center gap-2"><Sparkles size={18} /> Modo demo</p>
        <p className="text-sm text-base-500 dark:text-base-300 mb-3">Carga datos de ejemplo para explorar la app sin usar tus datos reales.</p>
        <Button variante="secundario" onClick={onCargarEjemplo}>Cargar datos de ejemplo</Button>
      </Card>

      <Card className="border-red-200 dark:border-red-900/50">
        <p className="font-display font-semibold mb-2 text-red-600">Zona de peligro</p>
        <p className="text-sm text-base-500 dark:text-base-300 mb-3">Borra permanentemente todos los datos guardados en este dispositivo.</p>
        <Button variante="peligro" onClick={onBorrarTodo}><Trash2 size={16} /> Borrar todos los datos</Button>
      </Card>
    </div>
  )
}

function formatBytes(value?: number) {
  if (value == null) return 'no disponible'
  if (value < 1024 ** 2) return `${Math.round(value / 1024)} KB`
  return `${(value / 1024 ** 2).toFixed(1)} MB`
}
