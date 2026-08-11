import type { NivelActividad, ObjetivoPrincipal, Sexo } from '@/types'

export const FACTORES_ACTIVIDAD: Record<NivelActividad, number> = {
  sedentario: 1.2, ligero: 1.375, moderado: 1.55, alto: 1.725, muy_alto: 1.9
}

export function estimarCalorias({ pesoKg, alturaCm, edad, sexo, actividad, objetivo }: {
  pesoKg: number; alturaCm: number; edad: number; sexo: Sexo; actividad: NivelActividad; objetivo: ObjetivoPrincipal
}) {
  if (![pesoKg, alturaCm, edad].every((n) => Number.isFinite(n) && n > 0) || sexo === 'otro') return null
  const metabolismoBasal = 10 * pesoKg + 6.25 * alturaCm - 5 * edad + (sexo === 'masculino' ? 5 : -161)
  const mantenimiento = metabolismoBasal * FACTORES_ACTIVIDAD[actividad]
  const ajusteObjetivo = objetivo === 'perder_grasa' ? -300 : objetivo === 'ganar_masa' ? 250 : 0
  return { metabolismoBasal: Math.round(metabolismoBasal), mantenimiento: Math.round(mantenimiento), objetivo: Math.max(1200, Math.round((mantenimiento + ajusteObjetivo) / 10) * 10) }
}

export function sugerirMacros(calorias: number, pesoKg: number, objetivo: ObjetivoPrincipal) {
  const proteina = Math.round(pesoKg * (objetivo === 'ganar_masa' ? 1.8 : 1.6))
  const grasa = Math.round(pesoKg * 0.8)
  return { proteina, grasa, carbohidratos: Math.max(0, Math.round((calorias - proteina * 4 - grasa * 9) / 4)) }
}

export function caloriasDesdeMacros(proteina: number, carbohidratos: number, grasa: number) {
  return proteina * 4 + carbohidratos * 4 + grasa * 9
}
