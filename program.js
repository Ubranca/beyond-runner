export const RACE_DATE = '2027-06-13';
export const START_DATE = '2026-12-07';

// Valori ammessi dal vincolo workouts_sport_check del database Supabase.
export const ALLOWED_WORKOUT_SPORTS = new Set([
  'running', 'trail', 'cycling', 'swimming', 'triathlon', 'trekking', 'gym', 'strength', 'other'
]);

const km = [42,44,40,45,46,48,42,49,50,45,52,46,50,54,46,56,48,58,50,54,46,56,48,42,34,25,15];
const dplus = [300,400,300,500,600,700,450,800,900,650,1000,700,1100,1250,850,1400,1500,1700,1200,1800,1200,2000,1600,1200,800,400,150];
const long = [20,22,18,23,24,25,20,26,27,22,28,23,28,30,24,30,32,28,32,34,28,32,30,24,18,12,8];

function plusDays(date, n) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate()+n);
  return d.toISOString().slice(0,10);
}
function phaseFor(w) {
  if(w<=4) return ['Base aerobica','Consolidare la routine e introdurre salite brevi'];
  if(w<=12) return ['Forza e dislivello','Sviluppare forza resistente e salite progressivamente più lunghe'];
  if(w<=20) return ['Specificità trail','Terreno irregolare, hiking in salita e discese controllate'];
  if(w<=24) return ['Picco specifico','Sedute specifiche e prove di strategia, senza forzare'];
  return ['Scarico','Ridurre la fatica e arrivare freschi alla partenza'];
}
export function buildInitialPlan(userId, assessment = {}) {
  const planId = crypto.randomUUID();
  const currentWeeklyKm = Number(assessment.weekly_km) || 42;
  // Riduce o aumenta in modo prudente il volume di riferimento in base al carico dichiarato.
  const loadFactor = Math.min(1.15, Math.max(0.45, currentWeeklyKm / 42));
  const raceDate = assessment.race_date || RACE_DATE;
  const targetDistance = Number(assessment.target_distance_km) || 43;
  const targetElevation = Number(assessment.target_elevation_m) || 3000;
  const plan = {
    id: planId, user_id: userId, title: assessment.race_name || 'BEYOND LIMITS',
    race_date:raceDate, start_date:START_DATE, target_distance_km:targetDistance,
    target_elevation_m:targetElevation, status:'active'
  };
  const weeks=[], workouts=[];
  for(let w=1;w<=27;w++){
    const [phase,focus]=phaseFor(w);
    const weekKm=Math.round(km[w-1]*loadFactor);
    const weekDplus=Math.round(dplus[w-1]*loadFactor);
    const weekLong=Math.round(long[w-1]*loadFactor);
    const weekStart=plusDays(START_DATE,(w-1)*7);
    const weekId=crypto.randomUUID();
    weeks.push({
      id:weekId,plan_id:planId,user_id:userId,week_number:w,
      start_date:weekStart,phase,focus,target_km:weekKm,target_elevation_m:weekDplus,
      target_long_km:weekLong
    });
    const schedule=[
      {offset:0,day:'Lunedì',category:'rest',title:'Riposo e mobilità',description:'Riposo. Mobilità leggera facoltativa.'},
      {offset:1,day:'Martedì',category:'run',title:'Corsa · salite',description:w<=4?'Riscaldamento, salite brevi controllate e defaticamento.':'Riscaldamento, ripetute in salita secondo fase, recupero completo e defaticamento.',planned_km:Math.round(weekKm*.20)},
      {offset:2,day:'Mercoledì',category:'gym',title:'Palestra · upper + core',description:'Forza parte superiore e stabilità del core.'},
      {offset:3,day:'Giovedì',category:'run',title:'Corsa · fondo facile',description:'Corsa a intensità conversazionale, RPE 3–4/10.',planned_km:Math.round(weekKm*.20)},
      {offset:4,day:'Venerdì',category:'gym',title:'Palestra · forza gambe',description:'Forza controllata, senza cedimento. Ridurre le serie nelle settimane specifiche.'},
      {offset:5,day:'Sabato',category:'run',title:'Corsa · facile / trail',description:'Corsa facile o collinare; discese controllate e tecnica.',planned_km:Math.round(weekKm*.14)},
      {offset:6,day:'Domenica',category:'long',title:'Lungo',description:'Lungo facile. Alternare corsa e camminata sulle rampe ripide; provare gradualmente rifornimento.',planned_km:weekLong,planned_elevation_m:weekDplus}
    ];
    for(const s of schedule){
      workouts.push({
        id:crypto.randomUUID(),plan_id:planId,week_id:weekId,user_id:userId,
        workout_date:plusDays(weekStart,s.offset),day_name:s.day,category:s.category,
        sport: s.category === 'gym' ? 'strength' : s.category === 'rest' ? 'other' : 'running',
        title:s.title,description:s.description,planned_km:s.planned_km??null,
        planned_elevation_m:s.planned_elevation_m??null,status:'planned'
      });
    }
  }
  return {plan,weeks,workouts};
}

// Ricostruisce le sedute a partire dalle settimane già presenti in Supabase.
// È usata anche dalla procedura di recupero se il primo inserimento era fallito.
export function buildWorkoutsForWeeks(userId, planId, weeks) {
  const rows = [];
  const now = new Date().toISOString();
  for (const week of weeks) {
    const weekKm = Number(week.target_km) || 0;
    const weekDplus = Number(week.target_elevation_m) || 0;
    const longKm = Number(week.target_long_km) || Math.round(weekKm * 0.46);
    const w = Number(week.week_number) || 1;
    const schedule = [
      { offset: 0, day: 'Lunedì', category: 'rest', title: 'Riposo e mobilità', description: 'Riposo. Mobilità leggera facoltativa.', sport: 'other', workout_type: 'recovery', intensity: 'recovery' },
      { offset: 1, day: 'Martedì', category: 'run', title: 'Corsa · salite', description: w <= 4 ? 'Riscaldamento, salite brevi controllate e defaticamento.' : 'Riscaldamento, ripetute in salita secondo la fase, recupero completo e defaticamento.', sport: 'running', workout_type: 'hill_repeats', intensity: 'quality', planned_km: Math.round(weekKm * 0.20), planned_elevation_m: Math.round(weekDplus * 0.25) },
      { offset: 2, day: 'Mercoledì', category: 'gym', title: 'Palestra · upper + core', description: 'Forza parte superiore e stabilità del core.', sport: 'strength', workout_type: 'gym_upper', intensity: 'moderate' },
      { offset: 3, day: 'Giovedì', category: 'run', title: 'Corsa · fondo facile', description: 'Corsa a intensità conversazionale, RPE 3–4/10.', sport: 'running', workout_type: 'easy_run', intensity: 'easy', planned_km: Math.round(weekKm * 0.20), planned_elevation_m: Math.round(weekDplus * 0.15) },
      { offset: 4, day: 'Venerdì', category: 'gym', title: 'Palestra · forza gambe', description: 'Forza controllata, senza cedimento. Ridurre le serie nelle settimane specifiche.', sport: 'strength', workout_type: 'gym_lower', intensity: 'moderate' },
      { offset: 5, day: 'Sabato', category: 'run', title: 'Corsa · facile / trail', description: 'Corsa facile o collinare; discese controllate e tecnica.', sport: 'running', workout_type: 'trail_run', intensity: 'easy', planned_km: Math.round(weekKm * 0.14), planned_elevation_m: Math.round(weekDplus * 0.20) },
      { offset: 6, day: 'Domenica', category: 'long', title: 'Lungo', description: 'Lungo facile. Alternare corsa e camminata sulle rampe ripide; curare gradualmente la strategia di rifornimento.', sport: 'running', workout_type: 'long_run', intensity: 'endurance', planned_km: longKm, planned_elevation_m: Math.max(0, weekDplus - Math.round(weekDplus * 0.60)) }
    ];
    for (const item of schedule) {
      const d = new Date(`${week.start_date}T12:00:00`);
      d.setDate(d.getDate() + item.offset);
      const workoutDate = d.toISOString().slice(0, 10);
      const plannedKm = item.planned_km ?? null;
      const plannedElevation = item.planned_elevation_m ?? null;
      rows.push({
        plan_id: planId, week_id: week.id, user_id: userId,
        workout_date: workoutDate, day_name: item.day, category: item.category,
        title: item.title, description: item.description, sport: ALLOWED_WORKOUT_SPORTS.has(item.sport) ? item.sport : 'other',
        workout_type: item.workout_type, scheduled_at: null, duration_minutes: null,
        distance_km: plannedKm, elevation_m: plannedElevation, intensity: item.intensity,
        instructions: item.description, planned_km: plannedKm,
        planned_elevation_m: plannedElevation, status: 'planned',
        created_at: now, updated_at: now
      });
    }
  }
  return rows;
}

export const gymPlans = {
  upper:[
    ['Panca piana','3 × 6–8','Parte superiore'],
    ['Rematore o pulley','3 × 8–10','Schiena'],
    ['Lat machine / trazioni','3 × 8–10','Schiena'],
    ['Military press','2–3 × 8','Spalle'],
    ['Pallof press','3 × 10 per lato','Core'],
    ['Plank','3 × 30–45″','Core']
  ],
  legs:[
    ['Squat o leg press','3 × 5–6','Forza'],
    ['Romanian deadlift','3 × 6–8','Catena posteriore'],
    ['Step-up','3 × 8 per gamba','Specifico salita'],
    ['Calf raise','3 × 12','Polpacci'],
    ['Tibialis raise','2 × 15','Tibiale'],
    ['Split squat','2 × 8 per gamba','Stabilità']
  ]
};
