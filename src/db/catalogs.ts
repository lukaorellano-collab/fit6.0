import { ahoraISO, db } from './database'
import type { AlimentoFrecuente, Ejercicio, GrupoMuscular, MusculoDetallado, Rutina } from '@/types'
import { ALIMENTOS_ARGENTINA } from './argentinaFoods'

type Ex = [string, string, GrupoMuscular, string, MusculoDetallado[], MusculoDetallado[]?]
const EXERCISES: Ex[] = [
  ['press-banca','Press de banca','pecho','Barra',['pecho'],['triceps','hombros']], ['press-inclinado','Press inclinado','pecho','Mancuernas',['pecho'],['triceps','hombros']],
  ['aperturas','Aperturas con mancuernas','pecho','Mancuernas',['pecho']], ['flexiones','Flexiones','pecho','Peso corporal',['pecho'],['triceps','hombros']],
  ['dominadas','Dominadas','espalda','Peso corporal',['dorsales'],['biceps','espalda_alta']], ['jalon-pecho','Jalón al pecho','espalda','Polea',['dorsales'],['biceps']],
  ['remo-barra','Remo con barra','espalda','Barra',['espalda_alta','dorsales'],['biceps']], ['remo-polea','Remo sentado','espalda','Polea',['espalda_alta','dorsales'],['biceps']],
  ['peso-muerto','Peso muerto','espalda','Barra',['isquiotibiales','gluteos','espalda_alta']], ['sentadilla','Sentadilla','piernas','Barra',['cuadriceps','gluteos'],['isquiotibiales']],
  ['prensa','Prensa de piernas','piernas','Máquina',['cuadriceps','gluteos']], ['zancadas','Zancadas','piernas','Mancuernas',['cuadriceps','gluteos'],['isquiotibiales']],
  ['extension-cuadriceps','Extensión de cuádriceps','piernas','Máquina',['cuadriceps']], ['curl-femoral','Curl femoral','piernas','Máquina',['isquiotibiales']],
  ['hip-thrust','Hip thrust','gluteos','Barra',['gluteos'],['isquiotibiales']], ['gemelos-pie','Elevación de gemelos','piernas','Máquina',['pantorrillas']],
  ['press-militar','Press militar','hombros','Barra',['hombros'],['triceps']], ['elevaciones-laterales','Elevaciones laterales','hombros','Mancuernas',['hombros']],
  ['pajaros','Pájaros','hombros','Mancuernas',['hombros','espalda_alta']], ['face-pull','Face pull','hombros','Polea',['hombros','espalda_alta']],
  ['curl-barra','Curl de bíceps','biceps','Barra',['biceps']], ['curl-martillo','Curl martillo','biceps','Mancuernas',['biceps']],
  ['fondos','Fondos en paralelas','triceps','Peso corporal',['triceps'],['pecho','hombros']], ['extension-triceps','Extensión de tríceps','triceps','Polea',['triceps']],
  ['plancha','Plancha','abdomen','Peso corporal',['abdomen']], ['crunch','Crunch abdominal','abdomen','Peso corporal',['abdomen']],
  ['elevacion-piernas','Elevación de piernas','abdomen','Peso corporal',['abdomen']], ['burpees','Burpees','cuerpo_completo','Peso corporal',['cuadriceps','pecho','abdomen']],
  ['correr','Correr','cardio','Sin equipo',['cuadriceps','pantorrillas']], ['bicicleta','Bicicleta','cardio','Bicicleta',['cuadriceps','gluteos']]
]

const FOODS: Array<[string,string,string,number,number,number,number,number]> = [
  ['avena','Avena','Cereales',100,389,16.9,66.3,6.9], ['arroz','Arroz cocido','Cereales',100,130,2.7,28.2,0.3], ['pasta','Pasta cocida','Cereales',100,158,5.8,30.9,0.9],
  ['pan-integral','Pan integral','Cereales',60,148,7.4,24.6,2.5], ['pollo','Pechuga de pollo cocida','Proteínas',150,248,46.5,0,5.4], ['huevo','Huevo','Proteínas',60,86,7.6,0.4,5.7],
  ['atun','Atún al natural','Proteínas',120,139,31.2,0,1.2], ['salmon','Salmón','Proteínas',150,312,30,0,19.5], ['lentejas','Lentejas cocidas','Legumbres',150,174,13.5,30.2,0.6],
  ['garbanzos','Garbanzos cocidos','Legumbres',150,246,13.3,41.1,3.9], ['leche','Leche semidesnatada','Lácteos',250,115,8,12,4], ['yogur','Yogur natural','Lácteos',125,76,4.4,5.9,3.8],
  ['queso-fresco','Queso fresco','Lácteos',100,174,12.5,3,12.5], ['banana','Banana','Frutas',120,107,1.3,27.4,0.4], ['manzana','Manzana','Frutas',180,94,0.5,25,0.3],
  ['naranja','Naranja','Frutas',180,85,1.7,21.2,0.2], ['palta','Aguacate','Frutas',100,160,2,8.5,14.7], ['papa','Patata cocida','Verduras',200,174,3.8,40.2,0.2],
  ['brocoli','Brócoli','Verduras',150,51,4.2,10.5,0.6], ['aceite-oliva','Aceite de oliva','Grasas',10,88,0,0,10], ['almendras','Almendras','Frutos secos',30,174,6.4,6.5,15],
  ['mantequilla-mani','Crema de cacahuate','Frutos secos',30,177,7.5,6,15], ['proteina-suero','Proteína de suero','Suplementos',30,120,24,3,2],
  ['carne-magra','Carne vacuna magra cocida','Proteínas',150,326,39,0,18], ['pavo','Pechuga de pavo cocida','Proteínas',150,203,45,0,2.4], ['merluza','Merluza cocida','Proteínas',150,135,29,0,1.5],
  ['tofu','Tofu firme','Proteínas',150,216,25.5,4.2,13.5], ['claras','Claras de huevo','Proteínas',120,62,13.2,0.8,0.2], ['quinoa','Quinoa cocida','Cereales',150,180,6.6,31.9,2.9],
  ['cuscus','Cuscús cocido','Cereales',150,168,5.7,34.8,0.2], ['tortilla-trigo','Tortilla de trigo','Cereales',50,156,4.1,26.1,4.1], ['batata','Batata cocida','Verduras',200,180,4,41.4,0.3],
  ['tomate','Tomate','Verduras',150,27,1.3,5.8,0.3], ['zanahoria','Zanahoria','Verduras',100,41,0.9,9.6,0.2], ['espinaca','Espinaca','Verduras',100,23,2.9,3.6,0.4],
  ['frutilla','Fresas','Frutas',150,48,1,11.5,0.5], ['arandanos','Arándanos','Frutas',100,57,0.7,14.5,0.3], ['pera','Pera','Frutas',180,103,0.7,27.5,0.3],
  ['kiwi','Kiwi','Frutas',75,46,0.9,11,0.4], ['yogur-griego','Yogur griego natural','Lácteos',170,165,15,6.1,8.5], ['queso-cottage','Queso cottage','Lácteos',150,147,16.7,5.1,6.5],
  ['nueces','Nueces','Frutos secos',30,196,4.6,4.1,19.6], ['chia','Semillas de chía','Semillas',20,97,3.3,8.4,6.1], ['hummus','Hummus','Legumbres',50,83,4,7.1,4.8],
  ['porotos','Frijoles cocidos','Legumbres',150,191,13,34.2,0.8], ['maiz','Maíz cocido','Verduras',100,96,3.4,21,1.5], ['chocolate-negro','Chocolate negro 70%','Dulces',20,120,1.6,9.2,8.6]
]

const UNIT_NAMES: Record<string,string> = { huevo:'1 huevo', banana:'1 banana mediana', manzana:'1 manzana', naranja:'1 naranja', palta:'½ aguacate', leche:'1 vaso', yogur:'1 envase', 'yogur-griego':'1 envase', 'pan-integral':'2 rebanadas', 'tortilla-trigo':'1 tortilla', kiwi:'1 kiwi', pera:'1 pera', atun:'1 lata escurrida', 'proteina-suero':'1 medida', 'aceite-oliva':'1 cucharada' }
const LIQUID_IDS = new Set(['leche'])

export async function asegurarCatalogosIncorporados() {
  const ahora = ahoraISO()
  await db.transaction('rw', [db.ejercicios, db.alimentosFrecuentes, db.rutinas], async () => {
    const ejercicios: Ejercicio[] = EXERCISES.map(([id,nombre,grupo,equipamiento,primarios,secundarios]) => ({ id:`builtin-ex-${id}`, nombre, grupoMuscular:grupo, equipamiento, musculosPrimarios:primarios, musculosSecundarios:secundarios, incorporado:true, creadoEn:ahora }))
    const alimentosBase: AlimentoFrecuente[] = FOODS.map(([id,nombre,categoria,porcionG,calorias,proteinaG,carbohidratosG,grasaG]) => {
      const unidadBase = LIQUID_IDS.has(id) ? 'ml' as const : 'g' as const
      return ({
      id:`builtin-food-${id}`, nombre, categoria, porcionG, cantidad:`${porcionG} ${unidadBase}`, calorias, proteinaG, carbohidratosG, grasaG, incorporado:true, unidadBase,
      calorias100g: calorias * 100 / porcionG, proteina100g: proteinaG * 100 / porcionG, carbohidratos100g: carbohidratosG * 100 / porcionG, grasa100g: grasaG * 100 / porcionG,
      porciones:[{ id:'porcion', nombre:UNIT_NAMES[id] ?? '1 porción habitual', gramos:porcionG, unidad:unidadBase }, { id:'base-100', nombre:`100 ${unidadBase}`, gramos:100, unidad:unidadBase }], fuente:'USDA FoodData Central (valores orientativos)'
    })})
    const alimentos = [...alimentosBase, ...ALIMENTOS_ARGENTINA]
    for (const ejercicio of ejercicios) {
      const actual=await db.ejercicios.get(ejercicio.id)
      if (!actual) await db.ejercicios.add(ejercicio)
      else if (!actual.musculosPrimarios?.length) await db.ejercicios.put({ ...ejercicio, ...actual, musculosPrimarios:ejercicio.musculosPrimarios, musculosSecundarios:ejercicio.musculosSecundarios, incorporado:true })
    }
    for (const alimento of alimentos) {
      const actual=await db.alimentosFrecuentes.get(alimento.id)
      if (!actual) await db.alimentosFrecuentes.add(alimento)
      else if (actual.calorias100g == null || !actual.porciones?.length || actual.unidadBase !== alimento.unidadBase) await db.alimentosFrecuentes.put({ ...alimento, ...actual, calorias100g:alimento.calorias100g, proteina100g:alimento.proteina100g, carbohidratos100g:alimento.carbohidratos100g, grasa100g:alimento.grasa100g, porciones:alimento.porciones, fuente:alimento.fuente, unidadBase:alimento.unidadBase, estado:alimento.estado, incorporado:true })
    }
    const rutina = (id:string,nombre:string,grupo:GrupoMuscular,ids:string[]): Rutina => ({ id:`builtin-routine-${id}`, nombre, grupoMuscular:grupo, creadoEn:ahora, actualizadoEn:ahora, ejercicios:ids.map((exId) => { const ex=ejercicios.find((e)=>e.id===`builtin-ex-${exId}`)!; return { id:`${id}-${exId}`, ejercicioId:ex.id, nombreEjercicio:ex.nombre, grupoMuscular:ex.grupoMuscular, descansoSeg:90, seriesObjetivo:Array.from({length:3},()=>({reps:10,pesoKg:0})) } }) })
    const rutinas=[rutina('empuje','Empuje inicial','pecho',['press-banca','press-inclinado','press-militar','elevaciones-laterales','extension-triceps']),rutina('tiron','Tirón inicial','espalda',['dominadas','remo-barra','jalon-pecho','face-pull','curl-barra']),rutina('piernas','Piernas inicial','piernas',['sentadilla','prensa','curl-femoral','hip-thrust','gemelos-pie'])]
    for (const item of rutinas) if (!(await db.rutinas.get(item.id))) await db.rutinas.add(item)
  })
}
