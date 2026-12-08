import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, CalendarDays, ChartNoAxesCombined, Check, ChevronLeft, ChevronRight,
  CircleUserRound, ClipboardList, Dumbbell, Footprints, LayoutDashboard, LogOut,
  Menu, NotebookPen, Plus, Settings, ShieldCheck, Trash2, X
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from './supabase';
import { buildInitialPlan, buildWorkoutsForWeeks, gymPlans } from './program';

const nav = [
  ['dashboard','Dashboard',LayoutDashboard],['calendar','Calendario',CalendarDays],
  ['running','Corsa',Footprints],['gym','Palestra',Dumbbell],
  ['stats','Statistiche',ChartNoAxesCombined],['diary','Diario',NotebookPen],
  ['settings','Impostazioni',Settings]
];
const categoryLabel = {run:'Corsa',long:'Lungo',gym:'Palestra',rest:'Recupero'};
const fmtDate = d => new Date(`${d}T12:00:00`).toLocaleDateString('it-IT',{day:'2-digit',month:'short',year:'numeric'});
const shortDate = d => new Date(`${d}T12:00:00`).toLocaleDateString('it-IT',{weekday:'short',day:'2-digit',month:'short'});
const today = () => new Date().toISOString().slice(0,10);

function Auth({onAuth}) {
  const [mode,setMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');
    const result = mode==='login'
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password});
    setBusy(false);
    if(result.error)setError(result.error.message);
    else if(mode==='signup'&&!result.data.session)setError('Registrazione avviata: controlla la tua email per confermare l’account.');
    else onAuth(result.data.session);
  }
  return <div className="auth-wrap"><div className="auth-card">
    <div className="brand-mark">B<span>·</span>L</div><div className="eyebrow">PERSONAL TRAINING HUB</div>
    <h1>BEYOND<br/><em>LIMITS</em></h1><p className="muted">Il tuo percorso, i tuoi dati, i tuoi progressi.</p>
    <form onSubmit={submit} className="auth-form">
      <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="nome@email.it"/></label>
      <label>Password<input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Almeno 8 caratteri"/></label>
      {error&&<div className="notice">{error}</div>}
      <button className="btn primary full" disabled={busy}>{busy?'Attendi…':mode==='login'?'Accedi':'Crea account'}</button>
    </form>
    <button className="text-button" onClick={()=>{setMode(mode==='login'?'signup':'login');setError('')}}>{mode==='login'?'Non hai un account? Registrati':'Hai già un account? Accedi'}</button>
  </div></div>
}

function App(){
  const [session,setSession]=useState(null),[authLoading,setAuthLoading]=useState(true);
  const [page,setPage]=useState('dashboard'),[mobileNav,setMobileNav]=useState(false);
  const [plan,setPlan]=useState(null),[weeks,setWeeks]=useState([]),[workouts,setWorkouts]=useState([]),[logs,setLogs]=useState([]),[entries,setEntries]=useState([]);
  const [intake,setIntake]=useState(null),[intakeLoading,setIntakeLoading]=useState(true),[intakeError,setIntakeError]=useState('');
  const [loading,setLoading]=useState(true),[error,setError]=useState(''),[selectedWeek,setSelectedWeek]=useState(1);
  const [modal,setModal]=useState(null),[saving,setSaving]=useState(false),[toast,setToast]=useState('');
  const [diaryText,setDiaryText]=useState(''),[diaryDate,setDiaryDate]=useState(today());
  const user=session?.user;

  useEffect(()=>{
    if(!supabase){setAuthLoading(false);return}
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthLoading(false)});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);

  async function loadData(){
    if(!user)return;
    setLoading(true);setError('');setIntakeLoading(true);setIntakeError('');
    const {data:assessmentRow,error:assessmentErr}=await supabase.from('athlete_intake').select('answers').eq('user_id',user.id).maybeSingle();
    if(assessmentErr){setIntakeError(assessmentErr.message);setIntake(null)}else{setIntake(assessmentRow?.answers||null)}
    setIntakeLoading(false);
    const {data:p,error:pe}=await supabase.from('training_plans').select('*').eq('user_id',user.id).eq('status','active').order('created_at',{ascending:false}).limit(1).maybeSingle();
    if(pe){setError(pe.message);setLoading(false);return}
    setPlan(p);
    if(!p){setWeeks([]);setWorkouts([]);setLogs([]);setEntries([]);setLoading(false);return}
    const [wr,wo,lr,er]=await Promise.all([
      supabase.from('training_weeks').select('*').eq('plan_id',p.id).order('week_number'),
      supabase.from('workouts').select('*').eq('plan_id',p.id).order('workout_date'),
      supabase.from('training_logs').select('*').eq('user_id',user.id).order('created_at',{ascending:false}),
      supabase.from('training_diary').select('*').eq('user_id',user.id).order('entry_date',{ascending:false})
    ]);
    const firstError=wr.error||wo.error||lr.error||er.error;
    if(firstError)setError(firstError.message);
    setWeeks(wr.data||[]);const logByWorkout=new Map((lr.data||[]).map(log=>[log.workout_id,log]));setWorkouts((wo.data||[]).map(workout=>({...workout,log:logByWorkout.get(workout.id)||null})));setLogs(lr.data||[]);setEntries(er.data||[]);
    setLoading(false);
  }
  useEffect(()=>{if(user)loadData();},[user?.id]);

  const currentWeek=useMemo(()=>weeks.find(w=>today()>=w.start_date && today()<=new Date(new Date(`${w.start_date}T12:00:00`).getTime()+6*86400000).toISOString().slice(0,10))?.week_number || 1,[weeks]);
  const weekWorkouts=workouts.filter(w=>w.week_id===weeks.find(x=>x.week_number===selectedWeek)?.id);
  const completed=workouts.filter(w=>w.status==='completed').length;
  const totalKm=logs.reduce((s,l)=>s+Number(l.actual_km||0),0);
  const totalDplus=logs.reduce((s,l)=>s+Number(l.elevation_m||0),0);
  const doneLogs=logs.length;
  const showToast=t=>{setToast(t);setTimeout(()=>setToast(''),2600)};

  async function saveIntake(answers){
    setSaving(true);setIntakeError('');
    const {error:e}=await supabase.from('athlete_intake').upsert({user_id:user.id,answers,updated_at:new Date().toISOString()},{onConflict:'user_id'});
    setSaving(false);
    if(e){setIntakeError(e.message);return}
    setIntake(answers);showToast('Questionario salvato');
  }
  async function recoverMissingWorkouts(){
    if(!user || !plan || !weeks.length) return;
    setSaving(true);setError('');
    try {
      // Legge le sedute eventualmente già inserite: in caso di tentativo parziale
      // crea soltanto i giorni mancanti, senza duplicare o cancellare dati.
      const {data:existing,error:readError}=await supabase.from('workouts').select('week_id,day_name').eq('plan_id',plan.id);
      if(readError) throw readError;
      const existingKeys=new Set((existing||[]).map(row=>`${row.week_id}:${row.day_name}`));
      const generated=buildWorkoutsForWeeks(user.id,plan.id,weeks);
      const missing=generated.filter(row=>!existingKeys.has(`${row.week_id}:${row.day_name}`));
      if(!missing.length){
        await loadData();
        showToast('Le sedute risultano già presenti');
        setSaving(false);
        return;
      }
      for(let i=0;i<missing.length;i+=40){
        const {error:insertError}=await supabase.from('workouts').insert(missing.slice(i,i+40));
        if(insertError) throw insertError;
      }
      await loadData();
      showToast(`${missing.length} sedute aggiunte al programma`);
    } catch(err) {
      setError(`Non è stato possibile completare il programma: ${err.message || 'errore sconosciuto'}`);
    } finally {
      setSaving(false);
    }
  }

  async function createPlan(){
    if(!user)return;
    setSaving(true);
    const {plan:p,weeks:w,workouts:wo}=buildInitialPlan(user.id,intake);
    const pr=await supabase.from('training_plans').insert(p);
    if(pr.error){setError(pr.error.message);setSaving(false);return}
    const wr=await supabase.from('training_weeks').insert(w);
    if(wr.error){await supabase.from('training_plans').delete().eq('id',p.id);setError(wr.error.message);setSaving(false);return}
    const batch=wo.map(({id,...rest})=>({
      ...rest,
      sport: rest.sport || (rest.category==='gym' ? 'strength' : rest.category==='rest' ? 'recovery' : 'running')
    }));
    const or=await supabase.from('workouts').insert(batch);
    if(or.error){setError(or.error.message);setSaving(false);return}
    setSaving(false);showToast('Piano creato e salvato su Supabase');await loadData();
  }
  async function updateWorkout(id,patch){
    const {error:e}=await supabase.from('workouts').update(patch).eq('id',id).eq('user_id',user.id);
    if(e){setError(e.message);return}
    setWorkouts(old=>old.map(w=>w.id===id?{...w,...patch}:w));showToast('Allenamento aggiornato');
  }
  async function saveLog(workout,form){
    setSaving(true);
    const payload={user_id:user.id,workout_id:workout.id,actual_km:Number(form.actual_km)||0,duration_minutes:Number(form.duration_minutes)||null,elevation_m:Number(form.elevation_m)||0,rpe:Number(form.rpe)||null,pain_level:Number(form.pain_level)||0,notes:form.notes||''};
    const {error:e}=await supabase.from('training_logs').upsert(payload,{onConflict:'workout_id'});
    if(!e)await updateWorkout(workout.id,{status:'completed'});
    setSaving(false);if(e)setError(e.message);else{setModal(null);await loadData();showToast('Allenamento registrato')}
  }
  async function saveDiary(e){
    e.preventDefault();setSaving(true);
    const {error:e2}=await supabase.from('training_diary').upsert({user_id:user.id,entry_date:diaryDate,notes:diaryText},{onConflict:'user_id,entry_date'});
    setSaving(false);if(e2)setError(e2.message);else{setDiaryText('');await loadData();showToast('Nota salvata')}
  }
  async function updatePlan(patch){
    const {error:e}=await supabase.from('training_plans').update(patch).eq('id',plan.id).eq('user_id',user.id);
    if(e)setError(e.message);else{setPlan({...plan,...patch});showToast('Impostazioni salvate')}
  }
  async function signOut(){await supabase.auth.signOut();setSession(null)}
  if(!isSupabaseConfigured)return <div className="setup-screen"><div className="setup-box"><div className="brand-mark">B<span>·</span>L</div><h1>Configuriamo il database</h1><p>Per collegare questa app al tuo nuovo progetto Supabase, crea il progetto e inserisci URL e chiave pubblica nel file <code>.env</code>.</p><ol><li>Crea un nuovo progetto su Supabase.</li><li>Esegui lo script <code>supabase/migrations/001_initial_schema.sql</code> nell’SQL Editor.</li><li>Copia <code>.env.example</code> in <code>.env</code> e inserisci i due valori richiesti.</li><li>Riavvia l’app con <code>npm run dev</code>.</li></ol><p className="muted small">Non inserire mai la service_role key nel browser. Usa esclusivamente la chiave anon/publishable.</p></div></div>;
  if(authLoading)return <div className="center">Caricamento…</div>;
  if(!session)return <Auth onAuth={setSession}/>;
  if(intakeLoading||loading)return <div className="center">Caricamento dei tuoi dati…</div>;
  if(!intake)return <AthleteIntakeForm initial={null} onSave={saveIntake} saving={saving} error={intakeError}/>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'open':''}`}>
      <div className="brand"><div className="brand-icon">B<span>·</span>L</div><div><b>BEYOND</b><strong>LIMITS</strong></div></div>
      <div className="side-label">IL TUO PERCORSO</div>
      <nav>{nav.map(([id,label,Icon])=><button key={id} className={page===id?'active':''} onClick={()=>{setPage(id);setMobileNav(false)}}><Icon size={18}/>{label}</button>)}</nav>
      <div className="sidebar-bottom"><div className="profile-chip"><CircleUserRound size={20}/><span>{user.email}</span></div><button className="logout" onClick={signOut}><LogOut size={17}/> Esci</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="icon-btn mobile-only" onClick={()=>setMobileNav(!mobileNav)}><Menu/></button><div><div className="eyebrow">TRAINING DASHBOARD</div><h1>{nav.find(n=>n[0]===page)?.[1]||'Dashboard'}</h1></div><div className="top-right"><span className="sync"><ShieldCheck size={16}/> Dati su Supabase</span><span className="date">{new Date().toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'})}</span></div></header>
      {error&&<div className="error-banner"><span>{error}</span><button onClick={()=>setError('')}><X size={16}/></button></div>}
      {!plan?<section className="empty-state card"><div className="big-icon"><Activity size={34}/></div><div className="eyebrow">PRONTO A PARTIRE?</div><h2>Crea il tuo piano di preparazione</h2><p>Genera la struttura iniziale di 27 settimane. Potrai modificare ogni seduta e i dati resteranno salvati nel tuo database personale.</p><button className="btn primary" onClick={createPlan} disabled={saving}><Plus size={17}/>{saving?'Creazione…':'Crea piano BEYOND LIMITS'}</button><p className="small muted">La data obiettivo iniziale è 13 giugno 2027 ed è modificabile nelle impostazioni.</p></section>:<>
        {weeks.length>0&&workouts.length===0&&<section className="notice recovery-notice"><div><b>Il piano settimanale è presente, ma mancano le singole sedute.</b><p className="small">Puoi completare il programma usando le 27 settimane già salvate. Non verranno cancellati né ricreati il piano o il questionario.</p></div><button className="btn primary" onClick={recoverMissingWorkouts} disabled={saving}>{saving?'Generazione…':'Genera le sedute mancanti'}</button></section>}
        {page==='dashboard'&&<Dashboard plan={plan} weeks={weeks} workouts={workouts} completed={completed} totalKm={totalKm} totalDplus={totalDplus} logs={logs} onNavigate={setPage} currentWeek={currentWeek}/>}
        {page==='calendar'&&<CalendarPage weeks={weeks} workouts={workouts} selectedWeek={selectedWeek} setSelectedWeek={setSelectedWeek} onEdit={w=>setModal({type:'edit',workout:w})} onLog={w=>setModal({type:'log',workout:w})}/>}
        {page==='running'&&<WorkoutList workouts={workouts.filter(w=>['run','long'].includes(w.category))} onEdit={w=>setModal({type:'edit',workout:w})} onLog={w=>setModal({type:'log',workout:w})}/>}
        {page==='gym'&&<GymPage workouts={workouts.filter(w=>w.category==='gym')} onEdit={w=>setModal({type:'edit',workout:w})} onLog={w=>setModal({type:'log',workout:w})}/>}
        {page==='stats'&&<StatsPage workouts={workouts} logs={logs} weeks={weeks} totalKm={totalKm} totalDplus={totalDplus}/>}
        {page==='diary'&&<DiaryPage entries={entries} date={diaryDate} setDate={setDiaryDate} text={diaryText} setText={setDiaryText} onSave={saveDiary} saving={saving}/>}
        {page==='settings'&&<SettingsPage plan={plan} onSave={updatePlan}/>}
      </>}
    </main>
    {modal&&<WorkoutModal modal={modal} onClose={()=>setModal(null)} onSaveEdit={updateWorkout} onSaveLog={saveLog} saving={saving}/>}
    {toast&&<div className="toast"><Check size={17}/>{toast}</div>}
  </div>
}

function AthleteIntakeForm({initial,onSave,saving,error}){
  const [form,setForm]=useState(initial||{
    age:'',weekly_km:'',runs_per_week:'4',long_run_km:'',years_running:'',
    pb_10k:'',pb_half:'',pb_marathon:'',gym_level:'intermedio',
    available_days:['martedi','giovedi','sabato','domenica'],
    race_name:'Obiettivo endurance',race_date:'2027-06-13',target_distance_km:'43',
    target_elevation_m:'3000',limitations:''
  });
  const set=(key,value)=>setForm(old=>({...old,[key]:value}));
  const toggleDay=day=>set('available_days',form.available_days.includes(day)?form.available_days.filter(x=>x!==day):[...form.available_days,day]);
  function submit(e){e.preventDefault();onSave({...form,age:Number(form.age),weekly_km:Number(form.weekly_km),runs_per_week:Number(form.runs_per_week),long_run_km:Number(form.long_run_km),years_running:Number(form.years_running),target_distance_km:Number(form.target_distance_km),target_elevation_m:Number(form.target_elevation_m)});}
  return <div className="intake-wrap"><section className="card intake-card">
    <div className="brand-mark">B<span>·</span>L</div><div className="eyebrow">BEYOND LIMITS · VALUTAZIONE INIZIALE</div>
    <h1>Prima conosciamo il tuo punto di partenza.</h1><p className="muted">Compila il questionario: ci serve per inquadrare esperienza, carichi attuali, disponibilità e obiettivo. Non è una diagnosi medica.</p>
    {error&&<div className="error-banner intake-error">{error.includes('athlete_intake')||error.includes('schema cache')?'Prima di continuare, applica la migrazione SQL 002_athlete_intake.sql inclusa nella cartella del progetto, poi ricarica questa pagina.':error}</div>}
    <form className="stack-form" onSubmit={submit}>
      <h3>1. Esperienza e carico attuale</h3>
      <div className="form-row"><label>Età<input type="number" min="16" max="100" required value={form.age} onChange={e=>set('age',e.target.value)} placeholder="Es. 28"/></label><label>Anni di corsa<input type="number" min="0" max="80" step="0.5" required value={form.years_running} onChange={e=>set('years_running',e.target.value)} placeholder="Es. 5"/></label></div>
      <div className="form-row"><label>Km medi a settimana<input type="number" min="0" max="250" required value={form.weekly_km} onChange={e=>set('weekly_km',e.target.value)} placeholder="Es. 40"/></label><label>Uscite di corsa a settimana<input type="number" min="1" max="14" required value={form.runs_per_week} onChange={e=>set('runs_per_week',e.target.value)}/></label></div>
      <label>Distanza del tuo ultimo lungo (km)<input type="number" min="0" max="150" step="0.5" required value={form.long_run_km} onChange={e=>set('long_run_km',e.target.value)} placeholder="Es. 22"/></label>
      <h3>2. Riferimenti cronometrici <span className="muted">(facoltativi)</span></h3>
      <div className="form-row"><label>Personal best 10 km<input value={form.pb_10k} onChange={e=>set('pb_10k',e.target.value)} placeholder="Es. 00:45:00"/></label><label>Personal best mezza<input value={form.pb_half} onChange={e=>set('pb_half',e.target.value)} placeholder="Es. 01:46:00"/></label></div>
      <label>Personal best maratona<input value={form.pb_marathon} onChange={e=>set('pb_marathon',e.target.value)} placeholder="Se disponibile"/></label>
      <h3>3. Disponibilità e palestra</h3>
      <label>Giorni disponibili per allenarti</label><div className="day-options">{[['lunedi','Lun'],['martedi','Mar'],['mercoledi','Mer'],['giovedi','Gio'],['venerdi','Ven'],['sabato','Sab'],['domenica','Dom']].map(([v,l])=><button type="button" key={v} className={form.available_days.includes(v)?'day-option selected':'day-option'} onClick={()=>toggleDay(v)}>{l}</button>)}</div>
      <label>Livello in palestra<select value={form.gym_level} onChange={e=>set('gym_level',e.target.value)}><option value="nessuno">Nessuna esperienza</option><option value="principiante">Principiante</option><option value="intermedio">Intermedio</option><option value="avanzato">Avanzato</option></select></label>
      <h3>4. Obiettivo</h3>
      <label>Nome gara / obiettivo<input required value={form.race_name} onChange={e=>set('race_name',e.target.value)}/></label>
      <div className="form-row"><label>Data obiettivo<input type="date" required value={form.race_date} onChange={e=>set('race_date',e.target.value)}/></label><label>Distanza (km)<input type="number" min="1" max="500" required value={form.target_distance_km} onChange={e=>set('target_distance_km',e.target.value)}/></label></div>
      <label>Dislivello positivo (m)<input type="number" min="0" max="20000" required value={form.target_elevation_m} onChange={e=>set('target_elevation_m',e.target.value)}/></label>
      <h3>5. Infortuni, dolori o limitazioni</h3>
      <label>Segnala eventuali problemi attuali o recenti<textarea rows="3" value={form.limitations} onChange={e=>set('limitations',e.target.value)} placeholder="Descrivi eventuali fastidi, infortuni o indicazioni ricevute da un professionista. Scrivi 'nessuno' se non ne hai."/></label>
      <p className="small muted">Le informazioni vengono salvate nel tuo profilo privato e non sono pubblicate nella community.</p>
      <button className="btn primary full" disabled={saving||!!(error&&error.includes('athlete_intake'))}>{saving?'Salvataggio…':'Salva questionario e continua'}</button>
    </form>
  </section></div>
}

function Dashboard({plan,weeks,workouts,completed,totalKm,totalDplus,logs,onNavigate,currentWeek}){
  const upcoming=workouts.filter(w=>w.status!=='completed'&&w.workout_date>=today()).slice(0,5);
  const progress=workouts.length?Math.round(completed/workouts.length*100):0;
  const daysLeft=Math.max(0,Math.ceil((new Date(`${plan.race_date}T12:00:00`)-new Date())/86400000));
  return <><section className="hero"><div><div className="eyebrow">OBIETTIVO · {fmtDate(plan.race_date)}</div><h2>Ogni settimana<br/><em>un passo più in alto.</em></h2><p>43 km · 3.000 m D+ · Etna</p></div><div className="hero-count"><strong>{daysLeft}</strong><span>giorni alla gara</span></div></section>
    <div className="metric-grid">
      <Metric label="Settimana attuale" value={`${currentWeek} / 27`} note={weeks.find(w=>w.week_number===currentWeek)?.phase||'Preparazione'}/>
      <Metric label="Allenamenti completati" value={`${completed}`} note={`${progress}% del programma`}/>
      <Metric label="Km registrati" value={totalKm.toFixed(1)} unit="km" note="Distanza effettiva"/>
      <Metric label="Dislivello registrato" value={totalDplus.toLocaleString('it-IT')} unit="m" note="D+ effettivo"/>
    </div>
    <div className="content-grid"><section className="card"><div className="section-head"><div><div className="eyebrow">AGENDA</div><h3>Prossimi allenamenti</h3></div><button className="link-btn" onClick={()=>onNavigate('calendar')}>Calendario completo →</button></div>
      {upcoming.map(w=><WorkoutRow key={w.id} workout={w} compact/>)}{!upcoming.length&&<p className="muted">Nessun allenamento in programma.</p>}
    </section><section className="card phase-card"><div className="eyebrow">FASE ATTUALE</div><h3>{weeks.find(w=>w.week_number===currentWeek)?.phase||'Preparazione'}</h3><p>{weeks.find(w=>w.week_number===currentWeek)?.focus}</p><div className="progress-label"><span>Avanzamento piano</span><b>{progress}%</b></div><div className="progress"><i style={{width:`${progress}%`}}/></div><div className="phase-numbers"><div><b>{weeks.find(w=>w.week_number===currentWeek)?.target_km||0} km</b><span>Target settimanale</span></div><div><b>{weeks.find(w=>w.week_number===currentWeek)?.target_elevation_m||0} m</b><span>D+ indicativo</span></div></div></section></div>
    <section className="card note-banner"><ShieldCheck size={22}/><div><b>La costanza prima del carico.</b><p>Adatta il programma al recupero e ai segnali del corpo. Non recuperare sedute perse accumulandole.</p></div></section>
  </>
}
function Metric({label,value,unit,note}){return <div className="metric-card"><span>{label}</span><strong>{value}<small>{unit}</small></strong><em>{note}</em></div>}
function WorkoutRow({workout,onEdit,onLog,compact=false}){
  return <div className="workout-row"><div className={`workout-icon ${workout.category}`}><CategoryIcon category={workout.category}/></div><div className="workout-info"><b>{workout.title}</b><span>{shortDate(workout.workout_date)} · {categoryLabel[workout.category]}</span>{!compact&&<small>{workout.description}</small>}</div><div className="workout-meta">{workout.planned_km?`${workout.planned_km} km`:''}{workout.status==='completed'?<span className="status done">Completato</span>:<span className="status">Programmato</span>}</div>{onEdit&&<button className="icon-btn" title="Modifica" onClick={()=>onEdit(workout)}><Settings size={16}/></button>}{onLog&&<button className="btn tiny" onClick={()=>onLog(workout)}>{workout.status==='completed'?'Aggiorna':'Registra'}</button>}</div>
}
function CategoryIcon({category}){const I=category==='gym'?Dumbbell:category==='rest'?ShieldCheck:Footprints;return <I size={18}/>}
function WorkoutList({workouts,onEdit,onLog}){return <section className="card"><div className="section-head"><div><div className="eyebrow">RUNNING LOG</div><h3>Corsa e lunghi</h3></div><span className="muted">{workouts.length} sedute</span></div>{workouts.map(w=><WorkoutRow key={w.id} workout={w} onEdit={onEdit} onLog={onLog}/>)}</section>}
function GymPage({workouts,onEdit,onLog}){return <><div className="two-cards">{[['Sessione A · Upper + core',gymPlans.upper],['Sessione B · Forza gambe',gymPlans.legs]].map(([title,items])=><section className="card" key={title}><div className="eyebrow">SCHEDA DI RIFERIMENTO</div><h3>{title}</h3>{items.map(([n,s,tag])=><div className="exercise-line" key={n}><div><b>{n}</b><span>{tag}</span></div><strong>{s}</strong></div>)}</section>)}</div><section className="card"><div className="section-head"><h3>Sedute palestra in calendario</h3><span className="muted">{workouts.length} sedute</span></div>{workouts.map(w=><WorkoutRow key={w.id} workout={w} onEdit={onEdit} onLog={onLog}/>)}</section></>}
function CalendarPage({weeks,workouts,selectedWeek,setSelectedWeek,onEdit,onLog}){
 const week=weeks.find(w=>w.week_number===selectedWeek);const list=workouts.filter(w=>w.week_id===week?.id);
 return <><section className="card week-picker"><button className="icon-btn" onClick={()=>setSelectedWeek(Math.max(1,selectedWeek-1))}><ChevronLeft/></button><div><div className="eyebrow">PROGRAMMA SETTIMANALE</div><h3>Settimana {selectedWeek} · {week?.phase}</h3><p>{week?`${fmtDate(week.start_date)} – ${fmtDate(new Date(new Date(`${week.start_date}T12:00:00`).getTime()+6*86400000).toISOString().slice(0,10))}`:''}</p></div><button className="icon-btn" onClick={()=>setSelectedWeek(Math.min(27,selectedWeek+1))}><ChevronRight/></button></section>
 <div className="week-targets"><Metric label="Km pianificati" value={week?.target_km||0} unit="km"/><Metric label="D+ indicativo" value={week?.target_elevation_m||0} unit="m"/><Metric label="Lungo" value={week?.target_long_km||0} unit="km"/></div>
 <section className="card">{list.map(w=><WorkoutRow key={w.id} workout={w} onEdit={onEdit} onLog={onLog}/>)}</section></>
}
function StatsPage({workouts,logs,weeks,totalKm,totalDplus}){
 const weekly=weeks.map(w=>{const ids=workouts.filter(x=>x.week_id===w.id).map(x=>x.id);const ls=logs.filter(l=>ids.includes(l.workout_id));return {week:w.week_number,km:ls.reduce((s,l)=>s+Number(l.actual_km||0),0),d:ls.reduce((s,l)=>s+Number(l.elevation_m||0),0)}});
 const max=Math.max(1,...weekly.map(w=>w.km));
 return <><div className="metric-grid"><Metric label="Distanza totale" value={totalKm.toFixed(1)} unit="km"/><Metric label="Dislivello totale" value={totalDplus.toLocaleString('it-IT')} unit="m"/><Metric label="Allenamenti registrati" value={logs.length}/><Metric label="Settimane pianificate" value={weeks.length}/></div><section className="card"><div className="eyebrow">VOLUME EFFETTIVO</div><h3>Chilometri per settimana</h3><div className="bars">{weekly.map(w=><div className="bar-col" key={w.week}><div className="bar-value">{w.km?Number(w.km.toFixed(1)):''}</div><div className="bar-track"><i style={{height:`${w.km/max*100}%`}}/></div><span>{w.week}</span></div>)}</div><p className="small muted">Le statistiche mostrano solo gli allenamenti effettivamente registrati, non i target pianificati.</p></section></>
}
function DiaryPage({entries,date,setDate,text,setText,onSave,saving}){
 return <div className="content-grid"><section className="card"><div className="eyebrow">CHECK-IN</div><h3>Come stai oggi?</h3><form className="stack-form" onSubmit={onSave}><label>Data<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Note<textarea rows="6" value={text} onChange={e=>setText(e.target.value)} placeholder="Sensazioni, sonno, stanchezza, eventuali fastidi…"/></label><button className="btn primary" disabled={saving}>Salva nel diario</button></form></section><section className="card"><div className="eyebrow">STORICO</div><h3>Ultime annotazioni</h3>{entries.map(e=><div className="diary-entry" key={e.id}><b>{fmtDate(e.entry_date)}</b><p>{e.notes}</p></div>)}{!entries.length&&<p className="muted">Ancora nessuna nota.</p>}</section></div>
}
function SettingsPage({plan,onSave}){
 const [date,setDate]=useState(plan.race_date),[title,setTitle]=useState(plan.title);
 return <section className="card settings-card"><div className="eyebrow">CONFIGURAZIONE</div><h3>Il tuo obiettivo</h3><form className="stack-form" onSubmit={e=>{e.preventDefault();onSave({race_date:date,title})}}><label>Nome progetto<input value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Data gara<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><div className="read-only-grid"><div><span>Distanza obiettivo</span><b>{plan.target_distance_km} km</b></div><div><span>Dislivello obiettivo</span><b>{plan.target_elevation_m} m D+</b></div></div><button className="btn primary">Salva impostazioni</button></form><div className="notice">Modificare il programma non elimina i registri degli allenamenti. Le modifiche strutturali al database vanno applicate tramite nuove migrazioni SQL, senza ricreare le tabelle esistenti.</div></section>
}
function WorkoutModal({modal,onClose,onSaveEdit,onSaveLog,saving}){
 const w=modal.workout;const [title,setTitle]=useState(w.title),[description,setDescription]=useState(w.description||''),[km,setKm]=useState(w.planned_km??''),[dplus,setDplus]=useState(w.planned_elevation_m??'');
 const [actual,setActual]=useState(w.log?.actual_km??w.planned_km??''),[duration,setDuration]=useState(w.log?.duration_minutes??''),[elev,setElev]=useState(w.log?.elevation_m??''),[rpe,setRpe]=useState(w.log?.rpe??''),[pain,setPain]=useState(w.log?.pain_level??0),[notes,setNotes]=useState(w.log?.notes??'');
 if(modal.type==='log'&&!w.log){/* empty defaults are intentional */}
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-head"><div><div className="eyebrow">{modal.type==='edit'?'MODIFICA PROGRAMMA':'REGISTRA RISULTATO'}</div><h3>{w.title}</h3></div><button className="icon-btn" onClick={onClose}><X/></button></div>
 {modal.type==='edit'?<form className="stack-form" onSubmit={e=>{e.preventDefault();onSaveEdit(w.id,{title,description,planned_km:km===''?null:Number(km),planned_elevation_m:dplus===''?null:Number(dplus)});onClose()}}><label>Titolo<input value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Descrizione<textarea rows="3" value={description} onChange={e=>setDescription(e.target.value)}/></label><div className="form-row"><label>Km previsti<input type="number" step=".1" value={km} onChange={e=>setKm(e.target.value)}/></label><label>D+ previsto (m)<input type="number" value={dplus} onChange={e=>setDplus(e.target.value)}/></label></div><button className="btn primary" disabled={saving}>Salva modifica</button></form>:<form className="stack-form" onSubmit={e=>{e.preventDefault();onSaveLog(w,{actual_km:actual,duration_minutes:duration,elevation_m:elev,rpe,pain_level:pain,notes})}}><div className="form-row"><label>Km effettivi<input type="number" step=".01" value={actual} onChange={e=>setActual(e.target.value)}/></label><label>Durata (minuti)<input type="number" value={duration} onChange={e=>setDuration(e.target.value)}/></label></div><div className="form-row"><label>Dislivello D+ (m)<input type="number" value={elev} onChange={e=>setElev(e.target.value)}/></label><label>RPE (1–10)<input type="number" min="1" max="10" value={rpe} onChange={e=>setRpe(e.target.value)}/></label></div><label>Fastidio/dolore (0–10)<input type="number" min="0" max="10" value={pain} onChange={e=>setPain(e.target.value)}/></label><label>Note<textarea rows="3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Sensazioni, terreno, meteo…"/></label><button className="btn primary" disabled={saving}>{saving?'Salvataggio…':'Salva allenamento completato'}</button></form>}
 </div></div>
}
export default App;
