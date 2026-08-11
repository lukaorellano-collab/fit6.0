import { useMemo, useState } from 'react'
import { Activity, Info, RotateCcw } from 'lucide-react'
import type { Ejercicio, Entrenamiento, GrupoMuscular, MusculoDetallado } from '@/types'

const LABELS: Record<MusculoDetallado,string> = { pecho:'Pecho', espalda_alta:'Espalda alta', dorsales:'Dorsales', hombros:'Hombros', biceps:'Bíceps', triceps:'Tríceps', abdomen:'Abdomen', gluteos:'Glúteos', cuadriceps:'Cuádriceps', isquiotibiales:'Isquiotibiales', pantorrillas:'Pantorrillas' }
const FALLBACK: Partial<Record<GrupoMuscular,MusculoDetallado[]>> = { pecho:['pecho'], espalda:['espalda_alta','dorsales'], piernas:['cuadriceps','isquiotibiales','pantorrillas'], hombros:['hombros'], biceps:['biceps'], triceps:['triceps'], abdomen:['abdomen'], gluteos:['gluteos'], cuerpo_completo:['pecho','espalda_alta','cuadriceps','gluteos'] }
const LEVELS = [
  { max:0, label:'Sin carga', color:'#dfe9e7', dark:'#233f3d' },
  { max:5, label:'Estímulo leve', color:'#a7f3d0', dark:'#065f46' },
  { max:10, label:'Carga efectiva', color:'#34d399', dark:'#059669' },
  { max:16, label:'Carga alta', color:'#f59e0b', dark:'#d97706' },
  { max:Infinity, label:'Revisar recuperación', color:'#9f1239', dark:'#be123c' }
]

export function MuscleMap({ entrenamientos, ejercicios }: { entrenamientos: Entrenamiento[]; ejercicios: Ejercicio[] }) {
  const [vista, setVista] = useState<'frente'|'espalda'>('frente')
  const [seleccionado, setSeleccionado] = useState<MusculoDetallado | null>(null)
  const volumen = useMemo(() => calcularCarga(entrenamientos, ejercicios), [entrenamientos, ejercicios])
  const ranking = ([...volumen.entries()] as Array<[MusculoDetallado,number]>).sort((a,b)=>b[1]-a[1])
  const total = Math.round([...volumen.values()].reduce((a,b)=>a+b,0)*10)/10
  const activos = ranking.filter(([,v])=>v>0).length
  const destacado = seleccionado ?? ranking[0]?.[0] ?? null
  const cargaDestacada = destacado ? volumen.get(destacado) ?? 0 : 0
  const nivelDestacado = level(cargaDestacada)
  const color = (m:MusculoDetallado) => level(volumen.get(m) ?? 0).color

  return <section aria-labelledby="mapa-muscular-titulo" className="overflow-hidden rounded-3xl border border-base-100 dark:border-base-700 bg-gradient-to-b from-white to-base-50 dark:from-base-800 dark:to-base-900 shadow-lg shadow-base-900/5">
    <div className="relative overflow-hidden px-4 pt-4 pb-3 bg-gradient-to-br from-base-900 via-base-800 to-accent-700 text-white">
      <div className="absolute -right-10 -top-14 w-40 h-40 rounded-full bg-accent-400/20 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3"><div><p className="flex items-center gap-2 text-[11px] uppercase tracking-[.18em] text-accent-300"><Activity size={14}/> Anatomía de entrenamiento</p><h2 id="mapa-muscular-titulo" className="font-display text-lg font-bold mt-1">Carga muscular semanal</h2><p className="text-xs text-white/65 mt-1">Solo series completadas · secundarios al 50%</p></div><span className="rounded-2xl bg-white/10 px-3 py-2 text-center backdrop-blur"><strong className="block text-xl">{total}</strong><small className="text-[10px] text-white/60">series efectivas</small></span></div>
      <div className="relative grid grid-cols-3 gap-2 mt-4"><Metric value={entrenamientos.filter(e=>e.finalizado).length} label="sesiones"/><Metric value={activos} label="zonas activas"/><Metric value={ranking[0]?.[1] ? Math.round(ranking[0][1]*10)/10 : 0} label="máxima carga"/></div>
    </div>

    <div className="p-4">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-base-100 dark:bg-base-950 p-1 mb-3">
        {(['frente','espalda'] as const).map(v=><button key={v} onClick={()=>setVista(v)} className={`rounded-xl text-sm capitalize transition ${vista===v?'bg-white dark:bg-base-700 shadow-sm font-semibold text-accent-700 dark:text-accent-300':'text-base-400'}`}>{v}</button>)}
      </div>

      <div className="relative rounded-3xl border border-base-100 dark:border-base-700 bg-[radial-gradient(circle_at_50%_38%,rgba(16,185,129,.11),transparent_58%)] dark:bg-[radial-gradient(circle_at_50%_38%,rgba(16,185,129,.13),transparent_58%)] min-h-[440px] overflow-hidden">
        <div className="absolute left-3 top-3 rounded-full border border-base-200 dark:border-base-600 bg-white/80 dark:bg-base-800/80 backdrop-blur px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-base-400">{vista}</div>
        <Body view={vista} color={color} onSelect={setSeleccionado} selected={destacado}/>
      </div>

      <div className="mt-3 rounded-2xl border border-base-100 dark:border-base-700 bg-white dark:bg-base-800 p-3">
        {destacado ? <><div className="flex items-center justify-between"><div><p className="text-xs text-base-400">Zona seleccionada</p><p className="font-semibold">{LABELS[destacado]}</p></div><div className="text-right"><strong className="text-xl" style={{color:nivelDestacado.dark}}>{cargaDestacada.toFixed(cargaDestacada%1?1:0)}</strong><small className="block text-[10px] text-base-400">series efectivas</small></div></div><div className="flex items-center gap-2 mt-2 text-xs"><span className="w-2.5 h-2.5 rounded-full" style={{background:nivelDestacado.color}}/><span>{nivelDestacado.label}</span></div></> : <p className="text-sm text-base-400 text-center">Completa un entrenamiento para ver la distribución.</p>}
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-2"><p className="text-sm font-semibold">Distribución</p>{seleccionado&&<button onClick={()=>setSeleccionado(null)} className="text-xs text-base-400 flex items-center gap-1"><RotateCcw size={13}/> Ver principal</button>}</div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">{Object.entries(LABELS).map(([m,label])=>{const value=volumen.get(m as MusculoDetallado)??0; return <button key={m} onClick={()=>setSeleccionado(m as MusculoDetallado)} className="text-left"><div className="flex justify-between text-[11px] mb-1"><span className={destacado===m?'font-semibold text-accent-700 dark:text-accent-300':'text-base-500'}>{label}</span><span>{value.toFixed(value%1?1:0)}</span></div><div className="h-1.5 rounded-full bg-base-100 dark:bg-base-700 overflow-hidden"><div className="h-full rounded-full transition-all" style={{width:`${Math.min(100,value/17*100)}%`,background:color(m as MusculoDetallado)}}/></div></button>})}</div>
      </div>

      <div className="flex items-start gap-2 mt-4 rounded-xl bg-base-100/70 dark:bg-base-950/60 p-3 text-[11px] text-base-500 dark:text-base-300"><Info size={15} className="shrink-0 mt-0.5"/><p>El bordo señala carga semanal elevada. No diagnostica sobreentrenamiento: considera descanso, esfuerzo, técnica y recuperación antes de modificar tu rutina.</p></div>
    </div>
  </section>
}

function calcularCarga(entrenamientos:Entrenamiento[], ejercicios:Ejercicio[]) {
  const porId=new Map(ejercicios.map(e=>[e.id,e])); const carga=new Map<MusculoDetallado,number>()
  entrenamientos.filter(e=>e.finalizado).forEach(s=>s.ejercicios.forEach(item=>{const sets=item.series.filter(x=>x.completada).length;if(!sets)return;const cat=porId.get(item.ejercicioId);const prim=cat?.musculosPrimarios?.length?cat.musculosPrimarios:(FALLBACK[item.grupoMuscular]??[]);prim.forEach(m=>carga.set(m,(carga.get(m)??0)+sets));cat?.musculosSecundarios?.forEach(m=>carga.set(m,(carga.get(m)??0)+sets*.5))}))
  return carga
}
function level(value:number){return LEVELS.find(x=>value<=x.max)??LEVELS[LEVELS.length-1]}
function Metric({value,label}:{value:number;label:string}){return <div className="rounded-xl bg-white/10 px-2 py-2 text-center"><strong className="block text-base">{value}</strong><small className="text-[9px] text-white/60">{label}</small></div>}

function Muscle({m,d,color,onSelect,selected}:{m:MusculoDetallado;d:string;color:(m:MusculoDetallado)=>string;onSelect:(m:MusculoDetallado)=>void;selected:MusculoDetallado|null}){return <path d={d} onClick={()=>onSelect(m)} tabIndex={0} role="button" aria-label={`${LABELS[m]}`} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')onSelect(m)}} style={{fill:color(m)}} className={`cursor-pointer transition-all duration-200 hover:brightness-95 ${selected===m?'stroke-accent-700 stroke-[3]':'stroke-white/80 dark:stroke-base-900/70 stroke-[1.2]'}`}><title>{LABELS[m]}</title></path>}

function Body({view,color,onSelect,selected}:{view:'frente'|'espalda';color:(m:MusculoDetallado)=>string;onSelect:(m:MusculoDetallado)=>void;selected:MusculoDetallado|null}){
  return <svg viewBox="0 0 260 520" className="w-full h-[440px] drop-shadow-[0_18px_20px_rgba(16,24,24,.14)]" aria-label={`Mapa muscular, vista ${view}`}>
    <defs><linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#eef4f2"/><stop offset="1" stopColor="#cbd9d6"/></linearGradient><filter id="soft"><feGaussianBlur stdDeviation="7"/></filter></defs>
    <ellipse cx="130" cy="275" rx="78" ry="190" fill="rgb(var(--accent-500) / .08)" filter="url(#soft)"/>
    <g fill="url(#skin)" stroke="#8baba6" strokeWidth="1.5"><ellipse cx="130" cy="42" rx="27" ry="33"/><path d="M116 71L112 91Q86 98 73 119L58 210 73 216 93 151 98 250 105 302 91 473 118 473 130 312 142 473 169 473 155 302 162 250 167 151 187 216 202 210 187 119Q174 98 148 91L144 71Z"/></g>
    {view==='frente'?<g>
      <Muscle m="hombros" d="M111 92Q91 95 82 113L92 137 108 126Z M149 92Q169 95 178 113L168 137 152 126Z" {...{color,onSelect,selected}}/>
      <Muscle m="pecho" d="M109 101Q91 109 96 137 111 148 128 137L128 104Z M151 101Q169 109 164 137 149 148 132 137L132 104Z" {...{color,onSelect,selected}}/>
      <Muscle m="biceps" d="M84 120Q72 142 67 177L79 183 94 139Z M176 120Q188 142 193 177L181 183 166 139Z" {...{color,onSelect,selected}}/>
      <Muscle m="abdomen" d="M113 145L127 143 126 233 109 225Z M147 145L133 143 134 233 151 225Z M108 153L96 145 99 220 108 225Z M152 153L164 145 161 220 152 225Z" {...{color,onSelect,selected}}/>
      <Muscle m="cuadriceps" d="M106 249Q91 281 99 365L117 366 127 268Z M154 249Q169 281 161 365L143 366 133 268Z M118 260L121 365 130 318 127 274Z M142 260L139 365 130 318 133 274Z" {...{color,onSelect,selected}}/>
      <Muscle m="pantorrillas" d="M98 371Q91 409 99 458L115 458 119 379Z M162 371Q169 409 161 458L145 458 141 379Z" {...{color,onSelect,selected}}/>
    </g>:<g>
      <Muscle m="hombros" d="M111 92Q91 95 82 113L93 137 108 125Z M149 92Q169 95 178 113L167 137 152 125Z" {...{color,onSelect,selected}}/>
      <Muscle m="espalda_alta" d="M113 91L128 103 112 142 94 133Z M147 91L132 103 148 142 166 133Z M116 92L130 82 144 92 130 120Z" {...{color,onSelect,selected}}/>
      <Muscle m="dorsales" d="M111 137L127 125 125 213 101 226 96 151Z M149 137L133 125 135 213 159 226 164 151Z" {...{color,onSelect,selected}}/>
      <Muscle m="triceps" d="M84 120Q72 143 67 177L79 184 94 139Z M176 120Q188 143 193 177L181 184 166 139Z" {...{color,onSelect,selected}}/>
      <Muscle m="gluteos" d="M101 224Q105 247 128 254L128 294Q101 294 98 264Z M159 224Q155 247 132 254L132 294Q159 294 162 264Z" {...{color,onSelect,selected}}/>
      <Muscle m="isquiotibiales" d="M103 294Q94 326 99 371L119 371 127 300Z M157 294Q166 326 161 371L141 371 133 300Z" {...{color,onSelect,selected}}/>
      <Muscle m="pantorrillas" d="M99 373Q90 414 100 458L115 458 120 380Z M161 373Q170 414 160 458L145 458 140 380Z" {...{color,onSelect,selected}}/>
    </g>}
    <g stroke="#6b8f88" strokeWidth="1" opacity=".45" fill="none"><path d="M130 79V238M90 240H170M130 297V468"/><path d="M104 477L91 495H119M156 477L169 495H141"/></g>
  </svg>
}
