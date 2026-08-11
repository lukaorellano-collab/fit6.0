import { useLiveQuery } from 'dexie-react-hooks'
import { db, ahoraISO } from '@/db/database'
import type { Perfil } from '@/types'

const PERFIL_POR_DEFECTO: Perfil = {
  id: 1,
  nombre: '',
  objetivoPrincipal: 'mantener',
  caloriasObjetivo: 2000,
  proteinaObjetivoG: 120,
  carbohidratosObjetivoG: 200,
  grasaObjetivoG: 60,
  unidad: 'metrico',
  modoOscuro: false,
  incrementoPesoKg: 2.5,
  vibracionActiva: true,
  objetivoEntrenamientosSemana: 3,
  objetivoPesosSemana: 2,
  aguaObjetivoMl: 2000,
  suenoObjetivoHoras: 8,
  pasosObjetivo: 8000,
  colorAcento: 'esmeralda',
  densidadUI: 'comoda',
  mostrarPesoInicio: true,
  mostrarEntrenamientoInicio: true,
  mostrarNutricionInicio: true,
  mostrarHabitosInicio: true,
  mostrarObjetivosInicio: true,
  mostrarResumenInicio: true,
  mostrarCalendarioInicio: true,
  creadoEn: ahoraISO()
}

export function useProfile() {
  const resultado = useLiveQuery(async () => ({ perfil: await db.perfil.get(1) }), [])
  return { perfil: resultado?.perfil, perfilCargado: resultado !== undefined, PERFIL_POR_DEFECTO }
}

export async function guardarPerfil(datos: Partial<Perfil>) {
  const actual = await db.perfil.get(1)
  const nuevo: Perfil = { ...(actual ?? PERFIL_POR_DEFECTO), ...datos, id: 1 }
  await db.perfil.put(nuevo)
  return nuevo
}
