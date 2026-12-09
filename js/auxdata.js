// Peso dos músculos auxiliares por tipo de movimento. Escrito à mão (não é gerado). Cada padrão diz os exercícios e, para cada
// auxiliar, duas contas de 0,1 a 1,0: c = crescimento (quanto a série faz o músculo crescer) e f = fadiga (quanto ela cansa), com a
// força da prova de cada uma: A = estudo que mediu o músculo crescendo; B = ativação elétrica (EMG); C = mecânica do movimento.
// Só vale para quem tem o músculo como auxiliar (ex.secondary); sem padrão, 0,5/0,5. Desenho:
// docs/superpowers/specs/2026-12-06-peso-dos-auxiliares-design.md. Regras e conferência: tests/auxiliares.test.mjs.
const ids = (s) => s.trim().split(/\s+/);
const w = (c, pc, f, pf) => ({ c, f, pc, pf });

/** Fontes citadas nos padrões (chave curta → citação). */
export const FONTES = {
  pelland2026: 'Pelland e colaboradores, Sports Medicine 2026;56:481-505 (meta-regressão de 67 estudos: série indireta contada como 0,5)',
  schoenfeld2019: 'Schoenfeld e colaboradores, Sports 2019;7:177 (como contar séries de exercícios compostos para os músculos dos membros)',
  mecanica: 'Mecânica do movimento: articulação que o músculo move e quanto ele trabalha nela (estimativa, sem estudo direto)',
  kubo2019: 'Kubo e colaboradores, Eur J Appl Physiol 2019 (agachamento completo × meio agachamento, ressonância: glúteo +6,7%, adutores +6,2%, posterior sem mudança)',
  plotkin2023: 'Plotkin e colaboradores, Front Physiol 2023;14:1279170 (agachamento × elevação pélvica, ressonância: glúteo cresceu igual; posterior e glúteo médio quase nada)',
  kinoshita2026: 'Kinoshita, Maeo e colaboradores, Med Sci Sports Exerc 2026 (cadeira extensora × leg press, ressonância de 17 músculos: leg press cresceu glúteo máximo e adutor magno)',
  contreras2015: 'Contreras e colaboradores, J Appl Biomech 2015 (agachamento × elevação pélvica, EMG: na elevação pélvica, glúteo 69% e posterior 41% do máximo)',
  ogasawara2012: 'Ogasawara e colaboradores, Interv Med Appl Sci 2012;4:217-220 (24 semanas só de supino, ultrassom: peitoral +43%, tríceps +17%, bíceps sem mudança)',
  rodriguez2020: 'Rodríguez-Ridao e colaboradores, Int J Environ Res Public Health 2020 (ângulo do banco no supino, EMG: no banco reto peitoral e deltoide anterior parecidos; acima de 45°, mais deltoide)',
  gentil2015: 'Gentil e colaboradores, Asian J Sports Med 2015;6:e24057 (puxada frontal × rosca, 10 semanas, ultrassom: bíceps +6,1% × +5,8%)',
  mannarino2021: 'Mannarino e colaboradores, J Strength Cond Res 2021;35:2677-2681 (remada com halter × rosca, 8 semanas, ultrassom: bíceps +5,2% × +11,1%)',
  youdas2010: 'Youdas e colaboradores, J Strength Cond Res 2010 (barra fixa, EMG: dorsais 117-130%, bíceps 78-96%, infraespinal 71-79%, trapézio inferior 45-56%, peitoral 44-57%, eretores 39-41%, oblíquo 31-35% do máximo)',
  terra2025: 'Front Bioeng Biotechnol 2025;13:1597209 (terra convencional × sumô, EMG em 30 levantadores: glúteo, posterior e eretores perto de 75-79%, vasto lateral 55-63%)',
};

export const PADROES_AUX = [
  /* ---------- pernas e quadril (06/12/2026) ---------- */
  { k: 'agachar', fonte: 'kubo2019 plotkin2023 schoenfeld2019 mecanica',
    w: { gluteos: w(1, 'A', 0.7, 'C'), adutores: w(1, 'A', 0.7, 'C'), abdutores: w(0.1, 'A', 0.3, 'C'),
         posterior: w(0.1, 'A', 0.5, 'B'), panturrilha: w(0.1, 'C', 0.2, 'C'), lombar: w(0.3, 'C', 0.6, 'C'),
         abdomen: w(0.1, 'C', 0.3, 'C'), ombros: w(0.1, 'C', 0.3, 'C'), trapezio: w(0.2, 'C', 0.4, 'C'),
         antebraco: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Barbell_Full_Squat Barbell_Squat Barbell_Squat_To_A_Bench Bodyweight_Squat Box_Squat Box_Squat_with_Bands
      Box_Squat_with_Chains Chair_Squat Dumbbell_Squat Dumbbell_Squat_To_A_Bench Front_Barbell_Squat
      Front_Barbell_Squat_To_A_Bench Front_Squat_Clean_Grip Front_Squats_With_Two_Kettlebells Goblet_Squat Hack_Squat
      Barbell_Hack_Squat Narrow_Stance_Hack_Squats Narrow_Stance_Squats Olympic_Squat Plie_Dumbbell_Squat
      Reverse_Band_Box_Squat Reverse_Band_Power_Squat Smith_Machine_Squat Speed_Box_Squat Speed_Squats Squat_with_Bands
      Squat_with_Chains Squat_with_Plate_Movers Squats_-_With_Bands Weighted_Squat Wide_Stance_Barbell_Squat Zercher_Squats
      Jefferson_Squats Frankenstein_Squat Lying_Machine_Squat`) },
  { k: 'sissy', fonte: 'mecanica',
    w: { gluteos: w(0.2, 'C', 0.3, 'C'), posterior: w(0.1, 'C', 0.2, 'C'), panturrilha: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Weighted_Sissy_Squat`) },
  { k: 'meio-agachamento', fonte: 'kubo2019 mecanica',
    w: { gluteos: w(0.5, 'A', 0.5, 'C'), adutores: w(0.5, 'A', 0.5, 'C'), abdutores: w(0.1, 'C', 0.2, 'C'),
         posterior: w(0.1, 'A', 0.3, 'C'), panturrilha: w(0.1, 'C', 0.2, 'C'), lombar: w(0.2, 'C', 0.4, 'C'),
         abdomen: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Sit_Squats Jerk_Dip_Squat`) },
  { k: 'leg-press', fonte: 'kinoshita2026 schoenfeld2019 mecanica',
    w: { gluteos: w(0.5, 'C', 0.6, 'C'), adutores: w(0.5, 'C', 0.5, 'C'), posterior: w(0.1, 'C', 0.3, 'B'),
         panturrilha: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Leg_Press Narrow_Stance_Leg_Press Smith_Machine_Leg_Press`) },
  { k: 'avancar', fonte: 'mecanica',
    w: { gluteos: w(0.9, 'C', 0.8, 'B'), adutores: w(0.6, 'C', 0.5, 'C'), abdutores: w(0.3, 'C', 0.5, 'C'),
         posterior: w(0.2, 'C', 0.6, 'B'), panturrilha: w(0.1, 'C', 0.3, 'C'), lombar: w(0.1, 'C', 0.3, 'C'),
         abdomen: w(0.1, 'C', 0.2, 'C'), quadriceps: w(0.9, 'C', 0.9, 'C'), ombros: w(0.1, 'C', 0.3, 'C'),
         // halteres na mão (07/12/2026): a pegada segura o peso e o trapézio segura os ombros; pouco para crescer, um pouco de cansaço
         antebraco: w(0.1, 'C', 0.3, 'C'), trapezio: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Barbell_Lunge Barbell_Walking_Lunge Bodyweight_Walking_Lunge Dumbbell_Lunges Dumbbell_Rear_Lunge Elevated_Back_Lunge
      Barbell_Side_Split_Squat Barbell_Step_Ups Dumbbell_Step_Ups Bench_Sprint Lunge_Sprint Kettlebell_Pistol_Squat
      One_Leg_Barbell_Squat Smith_Machine_Pistol_Squat Single-Leg_High_Box_Squat Smith_Single-Leg_Split_Squat
      Split_Squat_with_Dumbbells Suspended_Split_Squat Lunge_Pass_Through`) },
  { k: 'saltar', fonte: 'mecanica',
    w: { gluteos: w(0.4, 'C', 0.6, 'C'), posterior: w(0.2, 'C', 0.4, 'C'), panturrilha: w(0.3, 'C', 0.6, 'C'),
         adutores: w(0.2, 'C', 0.3, 'C'), abdutores: w(0.2, 'C', 0.4, 'C'), quadriceps: w(0.7, 'C', 0.8, 'C'),
         ombros: w(0.1, 'C', 0.2, 'C'), lombar: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Bench_Jump Depth_Jump_Leap Double_Leg_Butt_Kick Dumbbell_Seated_Box_Jump Freehand_Jump_Squat Frog_Hops
      Front_Cone_Hops_or_hurdle_hops Linear_Depth_Jump Quick_Leap Rocket_Jump Scissors_Jump Single-Leg_Hop_Progression
      Single-Leg_Stride_Jump Single_Leg_Butt_Kick Single_Leg_Push-off Split_Jump Standing_Long_Jump Star_Jump
      Weighted_Jump_Squat Box_Jump_Multiple_Response Front_Box_Jump Hurdle_Hops Knee_Tuck_Jump Box_Skip Kneeling_Jump_Squat`) },
  { k: 'saltar-de-lado', fonte: 'mecanica',
    w: { gluteos: w(0.5, 'C', 0.6, 'C'), abdutores: w(0.5, 'C', 0.7, 'C'), adutores: w(0.4, 'C', 0.6, 'C'),
         posterior: w(0.2, 'C', 0.4, 'C'), panturrilha: w(0.3, 'C', 0.6, 'C'), quadriceps: w(0.6, 'C', 0.7, 'C'),
         abdomen: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Alternate_Leg_Diagonal_Bound Side_Hop-Sprint Side_Standing_Long_Jump Side_to_Side_Box_Shuffle Single-Leg_Lateral_Hop
      Stride_Jump_Crossover Carioca_Quick_Step Lateral_Bound Lateral_Box_Jump Lateral_Cone_Hops`) },
  { k: 'equilibrio', fonte: 'mecanica',
    w: { posterior: w(0.1, 'C', 0.2, 'C'), quadriceps: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Balance_Board`) },
  { k: 'pular-corda', fonte: 'mecanica',
    w: { panturrilha: w(0.4, 'C', 0.8, 'C'), posterior: w(0.1, 'C', 0.2, 'C'), ombros: w(0.1, 'C', 0.3, 'C'), antebraco: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Rope_Jumping`) },
  // flexora: o gastrocnêmio também dobra o joelho (auxiliar que faltava no catálogo, 06/12/2026)
  { k: 'flexora', fonte: 'mecanica',
    w: { panturrilha: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Lying_Leg_Curls Seated_Leg_Curl Standing_Leg_Curl Seated_Band_Hamstring_Curl Prone_Manual_Hamstring`) },
  { k: 'correr', fonte: 'mecanica',
    w: { gluteos: w(0.3, 'C', 0.5, 'C'), posterior: w(0.3, 'C', 0.7, 'C'), panturrilha: w(0.3, 'C', 0.7, 'C'),
         quadriceps: w(0.5, 'C', 0.7, 'C'), adutores: w(0.1, 'C', 0.3, 'C'), abdutores: w(0.1, 'C', 0.3, 'C'),
         peito: w(0.1, 'C', 0.3, 'C'), ombros: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Running_Treadmill Jogging_Treadmill extra-corrida-rua Trail_Running_Walking Fast_Skipping Single-Cone_Sprint_Drill
      Linear_3-Part_Start_Technique Linear_Acceleration_Wall_Drill Moving_Claw_Series Prowler_Sprint`) },
  { k: 'pedalar', fonte: 'mecanica',
    w: { gluteos: w(0.3, 'C', 0.4, 'C'), posterior: w(0.2, 'C', 0.4, 'C'), panturrilha: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Bicycling Bicycling_Stationary Recumbent_Bike`) },
  { k: 'andar-e-subir', fonte: 'mecanica',
    w: { gluteos: w(0.4, 'C', 0.5, 'C'), posterior: w(0.1, 'C', 0.3, 'C'), panturrilha: w(0.2, 'C', 0.4, 'C'),
         adutores: w(0.2, 'C', 0.3, 'C'), abdutores: w(0.2, 'C', 0.3, 'C'), lombar: w(0.1, 'C', 0.3, 'C'),
         quadriceps: w(0.6, 'C', 0.7, 'C'), ombros: w(0.1, 'C', 0.3, 'C'), trapezio: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Walking_Treadmill Stairmaster Step_Mill Elliptical_Trainer Skating Power_Stairs`) },
  { k: 'remo-ergometrico', fonte: 'mecanica',
    w: { gluteos: w(0.4, 'C', 0.5, 'C'), posterior: w(0.3, 'C', 0.4, 'C'), lombar: w(0.3, 'C', 0.5, 'C'),
         costas: w(0.4, 'C', 0.5, 'C'), biceps: w(0.2, 'C', 0.3, 'C'), panturrilha: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Rowing_Stationary`) },
  { k: 'olimpico-puxar', fonte: 'mecanica',
    w: { quadriceps: w(0.6, 'C', 0.8, 'C'), posterior: w(0.4, 'C', 0.7, 'C'), gluteos: w(0.6, 'C', 0.8, 'C'),
         lombar: w(0.4, 'C', 0.7, 'C'), trapezio: w(0.5, 'C', 0.8, 'C'), ombros: w(0.3, 'C', 0.5, 'C'),
         antebraco: w(0.3, 'C', 0.6, 'C'), triceps: w(0.1, 'C', 0.3, 'C'), biceps: w(0.1, 'C', 0.2, 'C'),
         panturrilha: w(0.3, 'C', 0.6, 'C'), costas: w(0.2, 'C', 0.5, 'C'), abdomen: w(0.1, 'C', 0.4, 'C') },
    ids: ids(`Clean_Pull Clean_from_Blocks Hang_Clean Hang_Clean_-_Below_the_Knees extra-hang-power-clean Split_Clean
      Alternating_Hang_Clean Clean Clean_Deadlift Double_Kettlebell_Alternating_Hang_Clean Dumbbell_Clean
      Kettlebell_Dead_Clean Kettlebell_Hang_Clean One-Arm_Kettlebell_Clean One-Arm_Open_Palm_Kettlebell_Clean
      Open_Palm_Kettlebell_Clean Power_Clean Power_Clean_from_Blocks Smith_Machine_Hang_Power_Clean Snatch_Deadlift
      Snatch_Pull`) },
  { k: 'olimpico-arranco', fonte: 'mecanica',
    w: { quadriceps: w(0.6, 'C', 0.8, 'C'), posterior: w(0.4, 'C', 0.7, 'C'), gluteos: w(0.6, 'C', 0.8, 'C'),
         lombar: w(0.4, 'C', 0.7, 'C'), trapezio: w(0.5, 'C', 0.8, 'C'), ombros: w(0.4, 'C', 0.6, 'C'),
         antebraco: w(0.3, 'C', 0.6, 'C'), triceps: w(0.3, 'C', 0.5, 'C'), biceps: w(0.1, 'C', 0.2, 'C'),
         panturrilha: w(0.3, 'C', 0.6, 'C'), abdomen: w(0.1, 'C', 0.4, 'C') },
    ids: ids(`Snatch Snatch_from_Blocks Power_Snatch_from_Blocks Hang_Snatch Hang_Snatch_-_Below_Knees Muscle_Snatch Power_Snatch
      Split_Snatch extra-snatch-halter`) },
  { k: 'olimpico-arremesso', fonte: 'mecanica',
    w: { ombros: w(0.5, 'C', 0.7, 'C'), triceps: w(0.4, 'C', 0.6, 'C'), gluteos: w(0.5, 'C', 0.6, 'C'),
         posterior: w(0.2, 'C', 0.4, 'C'), panturrilha: w(0.3, 'C', 0.5, 'C'), abdomen: w(0.1, 'C', 0.4, 'C'),
         trapezio: w(0.2, 'C', 0.4, 'C'), lombar: w(0.2, 'C', 0.4, 'C'), antebraco: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Power_Jerk Split_Jerk Squat_Jerk Heaving_Snatch_Balance Snatch_Balance`) },
  { k: 'agachar-peso-acima-da-cabeca', fonte: 'kubo2019 mecanica',
    w: { gluteos: w(1, 'A', 0.7, 'C'), posterior: w(0.1, 'A', 0.5, 'B'), panturrilha: w(0.1, 'C', 0.2, 'C'),
         lombar: w(0.3, 'C', 0.6, 'C'), ombros: w(0.3, 'C', 0.6, 'C'), triceps: w(0.2, 'C', 0.4, 'C'),
         trapezio: w(0.3, 'C', 0.5, 'C'), abdomen: w(0.1, 'C', 0.4, 'C') },
    ids: ids(`Overhead_Squat One-Arm_Overhead_Kettlebell_Squats`) },
  { k: 'agachar-e-empurrar', fonte: 'kubo2019 mecanica',
    w: { gluteos: w(0.8, 'C', 0.7, 'C'), ombros: w(0.6, 'C', 0.7, 'C'), triceps: w(0.4, 'C', 0.5, 'C'),
         abdomen: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`extra-thruster-barra extra-thruster-halteres extra-wall-ball`) },
  { k: 'burpee', fonte: 'mecanica',
    w: { peito: w(0.3, 'C', 0.5, 'C'), ombros: w(0.2, 'C', 0.4, 'C'), triceps: w(0.3, 'C', 0.4, 'C'),
         abdomen: w(0.2, 'C', 0.4, 'C'), gluteos: w(0.3, 'C', 0.5, 'C'), posterior: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`extra-burpee Mountain_Climbers`) },
  { k: 'terra-pernas', fonte: 'terra2025 mecanica',
    w: { gluteos: w(0.8, 'C', 0.9, 'B'), posterior: w(0.4, 'C', 0.8, 'B'), lombar: w(0.5, 'C', 0.8, 'B'),
         antebraco: w(0.3, 'C', 0.7, 'C'), trapezio: w(0.4, 'C', 0.6, 'C'), panturrilha: w(0.1, 'C', 0.2, 'C'),
         abdomen: w(0.1, 'C', 0.4, 'C') },
    ids: ids(`Trap_Bar_Deadlift Cable_Deadlifts Leverage_Deadlift Car_Deadlift Rickshaw_Deadlift One-Arm_Side_Deadlift`) },
  { k: 'terra', fonte: 'terra2025 mecanica',
    w: { gluteos: w(0.8, 'C', 1, 'B'), posterior: w(0.5, 'C', 1, 'B'), quadriceps: w(0.4, 'C', 0.7, 'B'),
         trapezio: w(0.4, 'C', 0.6, 'C'), antebraco: w(0.3, 'C', 0.7, 'C'), costas: w(0.2, 'C', 0.5, 'C'),
         panturrilha: w(0.1, 'C', 0.2, 'C'), adutores: w(0.3, 'C', 0.4, 'C'), abdutores: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Barbell_Deadlift Axle_Deadlift Deficit_Deadlift Deadlift_with_Bands Deadlift_with_Chains Reverse_Band_Deadlift`) },
  { k: 'terra-parcial', fonte: 'mecanica',
    w: { gluteos: w(0.7, 'C', 0.9, 'C'), posterior: w(0.3, 'C', 0.7, 'C'), quadriceps: w(0.1, 'C', 0.3, 'C'),
         trapezio: w(0.5, 'C', 0.7, 'C'), antebraco: w(0.4, 'C', 0.8, 'C') },
    ids: ids(`Rack_Pulls Rack_Pull_with_Bands`) },
  { k: 'terra-sumo', fonte: 'terra2025 mecanica',
    w: { quadriceps: w(0.6, 'C', 0.8, 'B'), gluteos: w(0.8, 'C', 1, 'B'), adutores: w(0.7, 'C', 0.8, 'C'),
         abdutores: w(0.2, 'C', 0.3, 'C'), lombar: w(0.4, 'C', 0.9, 'B'), trapezio: w(0.4, 'C', 0.6, 'C'),
         antebraco: w(0.3, 'C', 0.7, 'C'), costas: w(0.2, 'C', 0.5, 'C'), panturrilha: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Sumo_Deadlift Sumo_Deadlift_with_Bands Sumo_Deadlift_with_Chains Reverse_Band_Sumo_Deadlift`) },
  { k: 'levantar-pedra-e-carga', fonte: 'mecanica',
    w: { gluteos: w(0.7, 'C', 0.9, 'C'), posterior: w(0.4, 'C', 0.8, 'C'), quadriceps: w(0.5, 'C', 0.7, 'C'),
         biceps: w(0.3, 'C', 0.5, 'C'), antebraco: w(0.3, 'C', 0.7, 'C'), trapezio: w(0.3, 'C', 0.6, 'C'),
         costas: w(0.3, 'C', 0.5, 'C'), ombros: w(0.3, 'C', 0.5, 'C'), peito: w(0.2, 'C', 0.4, 'C'),
         triceps: w(0.3, 'C', 0.5, 'C'), abdomen: w(0.2, 'C', 0.5, 'C'), adutores: w(0.3, 'C', 0.4, 'C'),
         panturrilha: w(0.2, 'C', 0.3, 'C'), lombar: w(0.5, 'C', 0.8, 'C') },
    ids: ids(`Atlas_Stone_Trainer Atlas_Stones Keg_Load Sandbag_Load Tire_Flip Conans_Wheel`) },
  { k: 'dobradica', fonte: 'mecanica',
    w: { gluteos: w(0.6, 'C', 0.8, 'B'), lombar: w(0.4, 'C', 0.8, 'C'), adutores: w(0.4, 'C', 0.5, 'C'),
         panturrilha: w(0.1, 'C', 0.2, 'C'), abdomen: w(0.1, 'C', 0.3, 'C'), antebraco: w(0.2, 'C', 0.5, 'C'),
         trapezio: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Romanian_Deadlift Romanian_Deadlift_from_Deficit Stiff-Legged_Barbell_Deadlift Stiff-Legged_Dumbbell_Deadlift
      Smith_Machine_Stiff-Legged_Deadlift Wide_Stance_Stiff_Legs Kettlebell_One-Legged_Deadlift Good_Morning
      Good_Morning_off_Pins Hanging_Bar_Good_Morning Band_Good_Morning Band_Good_Morning_Pull_Through`) },
  { k: 'balanco-kettlebell', fonte: 'mecanica',
    w: { gluteos: w(0.7, 'C', 0.8, 'C'), lombar: w(0.3, 'C', 0.6, 'C'), quadriceps: w(0.3, 'C', 0.4, 'C'),
         ombros: w(0.1, 'C', 0.3, 'C'), panturrilha: w(0.1, 'C', 0.2, 'C'), antebraco: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`One-Arm_Kettlebell_Swings extra-swing-kettlebell-duas-maos Vertical_Swing`) },
  { k: 'dobrar-o-joelho', fonte: 'mecanica',
    w: { panturrilha: w(0.3, 'C', 0.4, 'C'), gluteos: w(0.4, 'C', 0.6, 'C'), lombar: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Ball_Leg_Curl Floor_Glute-Ham_Raise Glute_Ham_Raise Natural_Glute_Ham_Raise Platform_Hamstring_Slides`) },
  { k: 'estender-o-quadril', fonte: 'mecanica',
    w: { gluteos: w(0.7, 'C', 0.8, 'C'), posterior: w(0.6, 'C', 0.8, 'C'), panturrilha: w(0.1, 'C', 0.2, 'C'),
         costas: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Reverse_Hyperextension Hyperextensions_Back_Extensions Hyperextensions_With_No_Hyperextension_Bench
      Weighted_Ball_Hyperextension Stiff_Leg_Barbell_Good_Morning Seated_Good_Mornings`) },
  { k: 'ponte-e-elevacao-pelvica', fonte: 'plotkin2023 contreras2015',
    w: { posterior: w(0.1, 'A', 0.6, 'B'), panturrilha: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Barbell_Glute_Bridge Barbell_Hip_Thrust Butt_Lift_Bridge Hip_Lift_with_Band Physioball_Hip_Bridge
      Single_Leg_Glute_Bridge`) },
  { k: 'coice-e-extensao-de-quadril', fonte: 'contreras2015 mecanica',
    w: { posterior: w(0.3, 'C', 0.6, 'C'), abdomen: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Glute_Kickback One-Legged_Cable_Kickback Hip_Extension_with_Bands Leg_Lift Flutter_Kicks Downward_Facing_Balance`) },
  { k: 'quadril-a-frente', fonte: 'mecanica',
    w: { posterior: w(0.2, 'C', 0.5, 'C'), lombar: w(0.3, 'C', 0.5, 'C'), abdomen: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Pull_Through Kneeling_Squat`) },
  { k: 'subida-com-joelho', fonte: 'mecanica',
    w: { quadriceps: w(0.8, 'C', 0.8, 'C'), posterior: w(0.2, 'C', 0.5, 'C') },
    ids: ids(`Step-up_with_Knee_Raise`) },
  { k: 'abrir-e-fechar-a-perna', fonte: 'mecanica',
    w: { gluteos: w(0.5, 'C', 0.6, 'C'), posterior: w(0.2, 'C', 0.3, 'C') },
    ids: ids(`Thigh_Abductor Thigh_Adductor extra-abducao-quadril-polia Band_Hip_Adductions`) },
  { k: 'arrastar-e-carregar', fonte: 'mecanica',
    w: { gluteos: w(0.5, 'C', 0.7, 'C'), posterior: w(0.3, 'C', 0.5, 'C'), panturrilha: w(0.3, 'C', 0.6, 'C'),
         peito: w(0.1, 'C', 0.4, 'C'), triceps: w(0.1, 'C', 0.4, 'C'), adutores: w(0.2, 'C', 0.4, 'C'),
         abdutores: w(0.2, 'C', 0.4, 'C'), lombar: w(0.3, 'C', 0.6, 'C'), abdomen: w(0.2, 'C', 0.5, 'C'),
         antebraco: w(0.2, 'C', 0.5, 'C') },
    ids: ids(`Backward_Drag Bear_Crawl_Sled_Drags Sled_Drag_-_Harness Sled_Push Yoke_Walk`) },
  /* ---------- empurrar e puxar (06/12/2026) ---------- */
  { k: 'supinar-e-flexao', fonte: 'ogasawara2012 schoenfeld2019 rodriguez2020',
    w: { triceps: w(0.4, 'A', 0.5, 'B'), ombros: w(0.5, 'C', 0.7, 'B'), abdomen: w(0.1, 'C', 0.3, 'C'),
         antebraco: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Alternating_Floor_Press Barbell_Bench_Press_-_Medium_Grip Barbell_Guillotine_Bench_Press Bench_Press_-_With_Bands
      Cable_Chest_Press Chain_Press Clock_Push-Up Dumbbell_Bench_Press Dumbbell_Bench_Press_with_Neutral_Grip
      Extended_Range_One-Arm_Kettlebell_Floor_Press Leg-Over_Floor_Press Leverage_Chest_Press Machine_Bench_Press
      One-Arm_Kettlebell_Floor_Press One_Arm_Dumbbell_Bench_Press Push-Up_Wide Push-Ups_With_Feet_On_An_Exercise_Ball
      Push_Up_to_Side_Plank Pushups Pushups_Close_and_Wide_Hand_Positions Single-Arm_Push-Up Smith_Machine_Bench_Press
      Standing_Cable_Chest_Press Suspended_Push-Up Svend_Press Wide-Grip_Barbell_Bench_Press Incline_Push-Up
      Incline_Push-Up_Medium Incline_Push-Up_Reverse_Grip Incline_Push-Up_Wide Neck_Press`) },
  { k: 'supinar-inclinado', fonte: 'ogasawara2012 rodriguez2020',
    w: { triceps: w(0.4, 'A', 0.5, 'B'), ombros: w(0.6, 'C', 0.8, 'B') },
    ids: ids(`Barbell_Incline_Bench_Press_-_Medium_Grip Hammer_Grip_Incline_DB_Bench_Press Incline_Cable_Chest_Press
      Incline_Dumbbell_Bench_With_Palms_Facing_In Incline_Dumbbell_Press Leverage_Incline_Chest_Press
      Smith_Machine_Incline_Bench_Press Push-Ups_With_Feet_Elevated`) },
  { k: 'supinar-declinado', fonte: 'ogasawara2012 mecanica',
    w: { triceps: w(0.4, 'A', 0.5, 'B'), ombros: w(0.4, 'C', 0.5, 'C') },
    ids: ids(`Decline_Barbell_Bench_Press Decline_Dumbbell_Bench_Press Decline_Push-Up Decline_Smith_Press
      Leverage_Decline_Chest_Press Smith_Machine_Decline_Press Wide-Grip_Decline_Barbell_Bench_Press`) },
  { k: 'crucifixo', fonte: 'mecanica',
    w: { ombros: w(0.3, 'C', 0.5, 'C'), biceps: w(0.1, 'C', 0.2, 'C'), abdomen: w(0.1, 'C', 0.3, 'C'),
         triceps: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Around_The_Worlds Cable_Crossover Cross_Over_-_With_Bands Incline_Cable_Flye Incline_Dumbbell_Flyes
      Incline_Dumbbell_Flyes_-_With_A_Twist Low_Cable_Crossover Bodyweight_Flyes`) },
  { k: 'pullover-peito', fonte: 'mecanica',
    w: { costas: w(0.5, 'C', 0.6, 'C'), ombros: w(0.3, 'C', 0.4, 'C'), triceps: w(0.3, 'C', 0.4, 'C') },
    ids: ids(`Bent-Arm_Dumbbell_Pullover Straight-Arm_Dumbbell_Pullover Wide-Grip_Decline_Barbell_Pullover Front_Raise_And_Pullover`) },
  { k: 'empurrar-explosivo', fonte: 'mecanica',
    w: { triceps: w(0.3, 'C', 0.5, 'C'), ombros: w(0.4, 'C', 0.6, 'C'), abdomen: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Chest_Push_from_3_point_stance Chest_Push_multiple_response Chest_Push_single_response Chest_Push_with_Run_Release
      Medicine_Ball_Chest_Pass Heavy_Bag_Thrust Drop_Push Plyo_Push-up Plyo_Kettlebell_Pushups Incline_Push-Up_Depth_Jump`) },
  { k: 'segurar-apertando', fonte: 'mecanica',
    w: { triceps: w(0.2, 'C', 0.3, 'C'), ombros: w(0.2, 'C', 0.4, 'C'), abdomen: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Isometric_Chest_Squeezes Isometric_Wipers`) },
  { k: 'mergulho-peito', fonte: 'mecanica',
    w: { triceps: w(0.6, 'C', 0.8, 'C'), ombros: w(0.5, 'C', 0.7, 'C') },
    ids: ids(`Dips_-_Chest_Version`) },
  { k: 'arrastar-e-empurrar', fonte: 'mecanica',
    w: { ombros: w(0.4, 'C', 0.5, 'C'), triceps: w(0.4, 'C', 0.5, 'C'), gluteos: w(0.4, 'C', 0.6, 'C'),
         quadriceps: w(0.5, 'C', 0.6, 'C'), posterior: w(0.2, 'C', 0.4, 'C'), panturrilha: w(0.2, 'C', 0.5, 'C') },
    ids: ids(`Forward_Drag_with_Press`) },
  { k: 'puxar-de-cima', fonte: 'gentil2015 mannarino2021 youdas2010',
    w: { biceps: w(0.7, 'A', 0.7, 'B'), ombros: w(0.4, 'C', 0.6, 'B'), antebraco: w(0.3, 'C', 0.6, 'C'),
         trapezio: w(0.3, 'C', 0.4, 'B'), abdomen: w(0.1, 'C', 0.3, 'B'), peito: w(0.2, 'C', 0.4, 'B'),
         triceps: w(0.4, 'C', 0.5, 'C'), quadriceps: w(0.2, 'C', 0.3, 'C') },
    ids: ids(`Band_Assisted_Pull-Up Close-Grip_Front_Lat_Pulldown Full_Range-Of-Motion_Lat_Pulldown Kneeling_High_Pulley_Row
      Kneeling_Single-Arm_High_Pulley_Row One_Arm_Lat_Pulldown Pullups Rocky_Pull-Ups_Pulldowns Side_To_Side_Chins
      V-Bar_Pulldown V-Bar_Pullup Weighted_Pull_Ups Wide-Grip_Lat_Pulldown Wide-Grip_Pulldown_Behind_The_Neck
      Wide-Grip_Rear_Pull-Up Kipping_Muscle_Up Muscle_Up extra-barra-fixa-com-salto`) },
  { k: 'puxar-de-cima-palma-para-cima', fonte: 'gentil2015 youdas2010',
    w: { biceps: w(0.8, 'A', 0.8, 'B'), ombros: w(0.4, 'C', 0.6, 'B'), antebraco: w(0.3, 'C', 0.6, 'C') },
    ids: ids(`Chin-Up Gironda_Sternum_Chins Mixed_Grip_Chin One_Arm_Chin-Up Underhand_Cable_Pulldowns`) },
  { k: 'remar', fonte: 'mannarino2021 mecanica',
    w: { biceps: w(0.5, 'A', 0.6, 'C'), ombros: w(0.5, 'C', 0.7, 'B'), trapezio: w(0.5, 'C', 0.7, 'B'),
         lombar: w(0.2, 'C', 0.5, 'C'), antebraco: w(0.2, 'C', 0.5, 'C'), peito: w(0.2, 'C', 0.4, 'C'),
         triceps: w(0.2, 'C', 0.4, 'C'), abdomen: w(0.2, 'C', 0.5, 'C') },
    ids: ids(`Alternating_Kettlebell_Row Alternating_Renegade_Row Bent_Over_Barbell_Row Bent_Over_One-Arm_Long_Bar_Row
      Bent_Over_Two-Arm_Long_Bar_Row Bent_Over_Two-Dumbbell_Row Bent_Over_Two-Dumbbell_Row_With_Palms_In Bodyweight_Mid_Row
      Dumbbell_Incline_Row Elevated_Cable_Rows Incline_Bench_Pull Inverted_Row_with_Straps Leverage_Iso_Row
      Lying_Cambered_Barbell_Row Lying_T-Bar_Row One-Arm_Dumbbell_Row One-Arm_Kettlebell_Row One-Arm_Long_Bar_Row
      Reverse_Grip_Bent-Over_Rows Seated_Cable_Rows Seated_One-arm_Cable_Pulley_Rows Shotgun_Row Sled_Row
      Smith_Machine_Bent_Over_Row Straight_Bar_Bench_Mid_Rows Suspended_Row T-Bar_Row_with_Handle Two-Arm_Kettlebell_Row`) },
  { k: 'pullover-costas', fonte: 'mecanica',
    w: { peito: w(0.4, 'C', 0.5, 'C'), triceps: w(0.3, 'C', 0.4, 'C'), ombros: w(0.3, 'C', 0.4, 'C') },
    ids: ids(`Bent-Arm_Barbell_Pullover extra-pullover-polia-barra`) },
  { k: 'subir-na-corda', fonte: 'mecanica',
    w: { biceps: w(0.8, 'C', 0.9, 'C'), antebraco: w(0.6, 'C', 0.9, 'C'), ombros: w(0.4, 'C', 0.6, 'C') },
    ids: ids(`Rope_Climb London_Bridges`) },
  { k: 'arremessar-acima-da-cabeca', fonte: 'mecanica',
    w: { abdomen: w(0.2, 'C', 0.4, 'C'), peito: w(0.2, 'C', 0.4, 'C'), ombros: w(0.4, 'C', 0.6, 'C') },
    ids: ids(`Catch_and_Overhead_Throw`) },
  { k: 'supino-pesado', fonte: 'mecanica',
    w: { peito: w(1, 'C', 1, 'B'), ombros: w(0.5, 'C', 0.7, 'B'), costas: w(0.1, 'C', 0.3, 'C'),
         antebraco: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Bench_Press_-_Powerlifting Bench_Press_with_Chains Reverse_Band_Bench_Press`) },
  { k: 'supino-fechado-e-mergulho', fonte: 'mecanica',
    w: { peito: w(0.6, 'C', 0.8, 'B'), ombros: w(0.4, 'C', 0.6, 'C'), costas: w(0.1, 'C', 0.3, 'C'),
         antebraco: w(0.1, 'C', 0.3, 'C'), abdomen: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Board_Press Pin_Presses Bench_Dips Close-Grip_Barbell_Bench_Press Close-Grip_Dumbbell_Press Close-Grip_EZ-Bar_Press
      Close-Grip_Push-Up_off_of_a_Dumbbell Dip_Machine Dips_-_Triceps_Version Dumbbell_Floor_Press Floor_Press
      Floor_Press_with_Chains Incline_Push-Up_Close-Grip One_Arm_Floor_Press Parallel_Bar_Dip
      Push-Ups_-_Close_Triceps_Position Reverse_Triceps_Bench_Press Ring_Dips Smith_Machine_Close-Grip_Bench_Press
      Weighted_Bench_Dip`) },
  { k: 'estender-o-cotovelo', fonte: 'mecanica',
    w: { peito: w(0.1, 'C', 0.2, 'C'), ombros: w(0.1, 'C', 0.3, 'C'), antebraco: w(0.1, 'C', 0.3, 'C'),
         abdomen: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`EZ-Bar_Skullcrusher Incline_Barbell_Triceps_Extension Kettlebell_Overhead_Triceps_Extension
      Lying_Dumbbell_Tricep_Extension Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension
      Standing_Low-Pulley_One-Arm_Triceps_Extension Standing_One-Arm_Dumbbell_Triceps_Extension
      Standing_Overhead_Barbell_Triceps_Extension`) },
  { k: 'estender-o-cotovelo-empurrando', fonte: 'mecanica',
    w: { peito: w(0.3, 'C', 0.4, 'C'), ombros: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Tate_Press JM_Press Decline_Close-Grip_Bench_To_Skull_Crusher`) },
  { k: 'arremessar-deitado', fonte: 'mecanica',
    w: { peito: w(0.4, 'C', 0.6, 'C'), ombros: w(0.3, 'C', 0.5, 'C') },
    ids: ids(`Supine_Chest_Throw`) },
  { k: 'subir-o-corpo-nos-bracos', fonte: 'mecanica',
    w: { abdomen: w(0.2, 'C', 0.5, 'C'), antebraco: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Body-Up`) },
  /* ---------- ombros, braços, trapézio, antebraço, abdômen e alongamentos (06/12/2026) ---------- */
  { k: 'desenvolver', fonte: 'mecanica',
    w: { triceps: w(0.5, 'C', 0.6, 'C'), peito: w(0.2, 'C', 0.4, 'C'), trapezio: w(0.3, 'C', 0.5, 'C'),
         costas: w(0.1, 'C', 0.3, 'C'), abdomen: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Alternating_Cable_Shoulder_Press Alternating_Kettlebell_Press Anti-Gravity_Press Arnold_Dumbbell_Press
      Barbell_Shoulder_Press Bradford_Rocky_Presses Cable_Shoulder_Press Dumbbell_One-Arm_Shoulder_Press
      Dumbbell_Shoulder_Press Kettlebell_Arnold_Press Kettlebell_Seated_Press Kettlebell_Seesaw_Press
      Leverage_Shoulder_Press Machine_Shoulder_Military_Press One-Arm_Kettlebell_Military_Press_To_The_Side
      One-Arm_Kettlebell_Para_Press Seated_Barbell_Military_Press Seated_Cable_Shoulder_Press Seated_Dumbbell_Press
      See-Saw_Press_Alternating_Side_Press Shoulder_Press_-_With_Bands Smith_Machine_Overhead_Shoulder_Press
      Standing_Alternating_Dumbbell_Press Standing_Barbell_Press_Behind_Neck Standing_Bradford_Press Standing_Dumbbell_Press
      Standing_Military_Press Standing_Palm-In_One-Arm_Dumbbell_Press Standing_Palms-In_Dumbbell_Press
      Two-Arm_Kettlebell_Military_Press`) },
  { k: 'empurrar-o-corpo-para-cima', fonte: 'mecanica',
    w: { triceps: w(0.5, 'C', 0.7, 'C'), peito: w(0.3, 'C', 0.4, 'C') },
    ids: ids(`Handstand_Push-Ups extra-flexao-pike`) },
  { k: 'empurrar-com-impulso', fonte: 'mecanica',
    w: { triceps: w(0.5, 'C', 0.7, 'C'), quadriceps: w(0.4, 'C', 0.6, 'C'), panturrilha: w(0.2, 'C', 0.4, 'C'),
         gluteos: w(0.3, 'C', 0.5, 'C'), posterior: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Double_Kettlebell_Jerk Double_Kettlebell_Push_Press One-Arm_Kettlebell_Jerk One-Arm_Kettlebell_Push_Press
      One-Arm_Kettlebell_Split_Jerk Push_Press Push_Press_-_Behind_the_Neck Two-Arm_Kettlebell_Jerk Jerk_Balance`) },
  { k: 'agachar-e-desenvolver', fonte: 'mecanica',
    w: { quadriceps: w(1, 'C', 1, 'C'), triceps: w(0.5, 'C', 0.6, 'C') },
    ids: ids(`Kettlebell_Thruster`) },
  { k: 'levantar-do-chao-e-empurrar', fonte: 'mecanica',
    w: { triceps: w(0.5, 'C', 0.7, 'C'), quadriceps: w(0.6, 'C', 0.8, 'C'), gluteos: w(0.6, 'C', 0.8, 'C'),
         posterior: w(0.4, 'C', 0.7, 'C'), lombar: w(0.4, 'C', 0.7, 'C'), trapezio: w(0.5, 'C', 0.8, 'C'),
         abdomen: w(0.1, 'C', 0.4, 'C'), panturrilha: w(0.3, 'C', 0.5, 'C'), costas: w(0.2, 'C', 0.4, 'C'),
         peito: w(0.2, 'C', 0.4, 'C'), antebraco: w(0.3, 'C', 0.6, 'C') },
    ids: ids(`Clean_and_Jerk Clean_and_Press Log_Lift Circus_Bell`) },
  { k: 'arranco-e-puxada-kettlebell', fonte: 'mecanica',
    w: { gluteos: w(0.6, 'C', 0.8, 'C'), posterior: w(0.4, 'C', 0.7, 'C'), quadriceps: w(0.4, 'C', 0.6, 'C'),
         lombar: w(0.3, 'C', 0.6, 'C'), trapezio: w(0.4, 'C', 0.6, 'C'), triceps: w(0.2, 'C', 0.4, 'C'),
         panturrilha: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`One-Arm_Kettlebell_Snatch Double_Kettlebell_Snatch One-Arm_Kettlebell_Split_Snatch Two-Arm_Kettlebell_Clean`) },
  { k: 'elevar-o-braco', fonte: 'mecanica',
    w: { trapezio: w(0.3, 'C', 0.5, 'C'), peito: w(0.2, 'C', 0.4, 'C'), costas: w(0.1, 'C', 0.2, 'C'),
         biceps: w(0.1, 'C', 0.2, 'C'), antebraco: w(0.1, 'C', 0.2, 'C'), lombar: w(0.1, 'C', 0.3, 'C'),
         triceps: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Barbell_Incline_Shoulder_Raise Bent_Over_Low-Pulley_Side_Lateral Cable_Seated_Lateral_Raise
      Dumbbell_Incline_Shoulder_Raise Dumbbell_Raise Dumbbell_Scaption Side_Laterals_to_Front_Raise Single_Dumbbell_Raise
      Smith_Incline_Shoulder_Raise Straight_Raises_on_Incline_Bench Standing_Low-Pulley_Deltoid_Raise`) },
  { k: 'abrir-os-bracos-para-tras', fonte: 'mecanica',
    w: { costas: w(0.5, 'C', 0.6, 'C'), trapezio: w(0.5, 'C', 0.6, 'C'), biceps: w(0.2, 'C', 0.3, 'C'),
         triceps: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Back_Flyes_-_With_Bands Band_Pull_Apart Barbell_Rear_Delt_Row Cable_Rope_Rear-Delt_Rows
      Dumbbell_Lying_One-Arm_Rear_Lateral_Raise Face_Pull`) },
  { k: 'remada-alta', fonte: 'mecanica',
    w: { trapezio: w(0.7, 'C', 0.8, 'C'), biceps: w(0.3, 'C', 0.4, 'C'), costas: w(0.1, 'C', 0.3, 'C'),
         ombros: w(0.8, 'C', 0.8, 'C') },
    ids: ids(`Dumbbell_One-Arm_Upright_Row Low_Pulley_Row_To_Neck Smith_Machine_One-Arm_Upright_Row Upright_Barbell_Row
      Smith_Machine_Upright_Row Standing_Dumbbell_Upright_Row Upright_Cable_Row Upright_Row_-_With_Bands`) },
  { k: 'girar-e-segurar-o-ombro', fonte: 'mecanica',
    w: { trapezio: w(0.3, 'C', 0.4, 'C'), antebraco: w(0.2, 'C', 0.4, 'C'), abdomen: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Cuban_Press Car_Drivers Crucifix Rack_Delivery Kneeling_Arm_Drill`) },
  { k: 'levantar-turco', fonte: 'mecanica',
    w: { abdomen: w(0.4, 'C', 0.6, 'C'), quadriceps: w(0.4, 'C', 0.5, 'C'), posterior: w(0.2, 'C', 0.3, 'C'),
         triceps: w(0.3, 'C', 0.5, 'C'), panturrilha: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Kettlebell_Turkish_Get-Up_Lunge_style Kettlebell_Turkish_Get-Up_Squat_style`) },
  { k: 'arremessar-e-empurrar-em-pe', fonte: 'mecanica',
    w: { peito: w(0.3, 'C', 0.5, 'C'), triceps: w(0.4, 'C', 0.5, 'C'), costas: w(0.2, 'C', 0.4, 'C'),
         abdomen: w(0.2, 'C', 0.4, 'C'), quadriceps: w(0.3, 'C', 0.5, 'C'), posterior: w(0.2, 'C', 0.4, 'C'),
         panturrilha: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Medicine_Ball_Scoop_Throw Standing_Two-Arm_Overhead_Throw Return_Push_from_Stance Landmine_Linear_Jammer
      Single-Arm_Linear_Jammer`) },
  { k: 'cordas-naval', fonte: 'mecanica',
    w: { peito: w(0.1, 'C', 0.3, 'C'), antebraco: w(0.3, 'C', 0.6, 'C') },
    ids: ids(`Battling_Ropes`) },
  { k: 'girar-o-peso-em-volta', fonte: 'mecanica',
    w: { trapezio: w(0.2, 'C', 0.4, 'C'), costas: w(0.1, 'C', 0.3, 'C'), abdomen: w(0.2, 'C', 0.4, 'C'),
         triceps: w(0.3, 'C', 0.4, 'C') },
    ids: ids(`Kettlebell_Halo Kettlebell_Halo_With_Overhead_Extension Kettlebell_Pirate_Ships`) },
  { k: 'elevar-e-agachar', fonte: 'mecanica',
    w: { peito: w(0.2, 'C', 0.4, 'C'), gluteos: w(0.4, 'C', 0.5, 'C'), posterior: w(0.1, 'C', 0.3, 'C'),
         lombar: w(0.2, 'C', 0.4, 'C'), quadriceps: w(0.5, 'C', 0.6, 'C'), trapezio: w(0.3, 'C', 0.5, 'C') },
    ids: ids(`Iron_Cross`) },
  { k: 'andar-com-peso-acima-da-cabeca', fonte: 'mecanica',
    w: { panturrilha: w(0.3, 'C', 0.6, 'C'), costas: w(0.2, 'C', 0.4, 'C'), quadriceps: w(0.5, 'C', 0.7, 'C') },
    ids: ids(`Sled_Overhead_Backward_Walk`) },
  { k: 'rosca', fonte: 'mecanica',
    w: { antebraco: w(0.3, 'C', 0.4, 'C') },
    ids: ids(`Alternate_Incline_Dumbbell_Curl Barbell_Curl Cable_Preacher_Curl Close-Grip_EZ-Bar_Curl_with_Band
      Close-Grip_EZ_Bar_Curl Close-Grip_Standing_Barbell_Curl Concentration_Curls Drag_Curl Dumbbell_Alternate_Bicep_Curl
      Dumbbell_Bicep_Curl Standing_Concentration_Curl`) },
  { k: 'rosca-martelo-e-inversa', fonte: 'mecanica',
    w: { antebraco: w(0.7, 'C', 0.8, 'C') },
    ids: ids(`Alternate_Hammer_Curl Cross_Body_Hammer_Curl Preacher_Hammer_Dumbbell_Curl Reverse_Barbell_Curl
      Reverse_Barbell_Preacher_Curls Reverse_Cable_Curl Reverse_Plate_Curls Standing_Dumbbell_Reverse_Curl Zottman_Curl
      Zottman_Preacher_Curl`) },
  { k: 'encolher', fonte: 'mecanica',
    w: { antebraco: w(0.3, 'C', 0.6, 'C'), costas: w(0.1, 'C', 0.2, 'C'), ombros: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Barbell_Shrug_Behind_The_Back Clean_Shrug Leverage_Shrug Smith_Machine_Behind_the_Back_Shrug Snatch_Shrug
      Barbell_Shrug Dumbbell_Shrug`) },
  { k: 'puxada-alta-sumo', fonte: 'mecanica',
    w: { quadriceps: w(0.5, 'C', 0.6, 'C'), gluteos: w(0.5, 'C', 0.6, 'C'), adutores: w(0.4, 'C', 0.5, 'C'),
         posterior: w(0.3, 'C', 0.5, 'C'), ombros: w(0.4, 'C', 0.6, 'C'), antebraco: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Kettlebell_Sumo_High_Pull`) },
  // Peso pendurado na mão em exercício sem outro padrão (07/12/2026, pergunta do André sobre o afundo com halteres): a pegada e o
  // trapézio seguram o peso; mesmos valores do avanço com halteres.
  { k: 'segurar-peso', fonte: 'mecanica',
    w: { antebraco: w(0.1, 'C', 0.3, 'C'), trapezio: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Standing_Dumbbell_Calf_Raise Dumbbell_Side_Bend`) },
  { k: 'descer-as-escapulas', fonte: 'mecanica',
    w: { costas: w(0.4, 'C', 0.6, 'C') },
    ids: ids(`Scapular_Pull-Up`) },
  { k: 'carregar', fonte: 'mecanica',
    w: { trapezio: w(0.5, 'C', 0.8, 'C'), abdomen: w(0.2, 'C', 0.5, 'C'), gluteos: w(0.2, 'C', 0.4, 'C'),
         posterior: w(0.1, 'C', 0.3, 'C'), lombar: w(0.3, 'C', 0.6, 'C'), quadriceps: w(0.2, 'C', 0.4, 'C'),
         panturrilha: w(0.2, 'C', 0.5, 'C') },
    ids: ids(`Farmers_Walk Rickshaw_Carry`) },
  { k: 'pegada-e-punho', fonte: 'mecanica',
    w: { biceps: w(0.2, 'C', 0.3, 'C'), ombros: w(0.2, 'C', 0.5, 'C') },
    ids: ids(`Bottoms-Up_Clean_From_The_Hang_Position Standing_Olympic_Plate_Hand_Squeeze Wrist_Roller`) },
  { k: 'rolar-a-frente', fonte: 'mecanica',
    w: { ombros: w(0.3, 'C', 0.5, 'C'), lombar: w(0.1, 'C', 0.3, 'C'), costas: w(0.3, 'C', 0.5, 'C'),
         gluteos: w(0.1, 'C', 0.3, 'C'), posterior: w(0.1, 'C', 0.2, 'C'), peito: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Ab_Roller Barbell_Ab_Rollout Barbell_Ab_Rollout_-_On_Knees Barbell_Rollout_from_Bench Suspended_Fallout`) },
  { k: 'moinho', fonte: 'mecanica',
    w: { ombros: w(0.3, 'C', 0.5, 'C'), gluteos: w(0.3, 'C', 0.5, 'C'), posterior: w(0.3, 'C', 0.5, 'C'),
         triceps: w(0.2, 'C', 0.4, 'C'), lombar: w(0.2, 'C', 0.4, 'C'), quadriceps: w(0.2, 'C', 0.3, 'C') },
    ids: ids(`Advanced_Kettlebell_Windmill Bent_Press Double_Kettlebell_Windmill Kettlebell_Windmill`) },
  { k: 'pendurado', fonte: 'mecanica',
    w: { antebraco: w(0.3, 'C', 0.6, 'C'), costas: w(0.2, 'C', 0.4, 'C'), biceps: w(0.5, 'C', 0.6, 'C') },
    ids: ids(`Hanging_Leg_Raise Hanging_Pike Wind_Sprints extra-pes-na-barra extra-joelhos-ao-cotovelo Gorilla_Chin_Crunch`) },
  { k: 'girar-com-os-bracos', fonte: 'mecanica',
    w: { ombros: w(0.3, 'C', 0.4, 'C'), gluteos: w(0.2, 'C', 0.3, 'C'), lombar: w(0.2, 'C', 0.4, 'C'),
         posterior: w(0.1, 'C', 0.3, 'C'), costas: w(0.2, 'C', 0.4, 'C'), peito: w(0.1, 'C', 0.3, 'C'),
         antebraco: w(0.2, 'C', 0.4, 'C'), panturrilha: w(0.1, 'C', 0.2, 'C') },
    ids: ids(`Landmine_180s Medicine_Ball_Full_Twist Standing_Cable_Lift Standing_Cable_Wood_Chop Spell_Caster Sledgehammer_Swings
      Kettlebell_Figure_8 Kettlebell_Pass_Between_The_Legs One-Arm_Medicine_Ball_Slam Supine_One-Arm_Overhead_Throw
      Supine_Two-Arm_Overhead_Throw`) },
  { k: 'girar-e-dobrar-de-lado', fonte: 'mecanica',
    w: { lombar: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Russian_Twist Barbell_Side_Bend`) },
  { k: 'abdominal-empurrando', fonte: 'mecanica',
    w: { peito: w(0.1, 'C', 0.3, 'C'), ombros: w(0.2, 'C', 0.4, 'C'), triceps: w(0.1, 'C', 0.3, 'C') },
    ids: ids(`Otis-Up Pallof_Press Pallof_Press_With_Rotation Press_Sit-Up`) },
  { k: 'engatinhar-em-prancha', fonte: 'mecanica',
    w: { peito: w(0.2, 'C', 0.4, 'C'), ombros: w(0.3, 'C', 0.5, 'C'), triceps: w(0.2, 'C', 0.4, 'C') },
    ids: ids(`Spider_Crawl`) },
  { k: 'prancha', fonte: 'mecanica',
    w: { ombros: w(0.2, 'C', 0.5, 'C'), triceps: w(0.1, 'C', 0.3, 'C'), gluteos: w(0.3, 'C', 0.5, 'C') },
    ids: ids(`extra-prancha-alta extra-prancha-joelhos extra-prancha-lateral extra-prancha-toque-ombro extra-prancha-elevacao-perna
      Side_Bridge`) },
  { k: 'alongamento', fonte: 'mecanica',
    w: { panturrilha: w(0.1, 'C', 0.1, 'C'), trapezio: w(0.1, 'C', 0.1, 'C'), ombros: w(0.1, 'C', 0.1, 'C'),
         costas: w(0.1, 'C', 0.1, 'C'), adutores: w(0.1, 'C', 0.1, 'C'), lombar: w(0.1, 'C', 0.1, 'C'),
         biceps: w(0.1, 'C', 0.1, 'C'), peito: w(0.1, 'C', 0.1, 'C'), gluteos: w(0.1, 'C', 0.1, 'C'),
         abdomen: w(0.1, 'C', 0.1, 'C'), abdutores: w(0.1, 'C', 0.1, 'C'), posterior: w(0.1, 'C', 0.1, 'C'),
         quadriceps: w(0.1, 'C', 0.1, 'C'), triceps: w(0.1, 'C', 0.1, 'C'), antebraco: w(0.1, 'C', 0.1, 'C'),
         pescoco: w(0.1, 'C', 0.1, 'C') },
    ids: ids(`90_90_Hamstring Arm_Circles Behind_Head_Chest_Stretch Cat_Stretch Chair_Leg_Extended_Stretch Chair_Lower_Back_Stretch
      Chair_Upper_Body_Stretch Chest_And_Front_Of_Shoulder_Stretch Childs_Pose Chin_To_Chest_Stretch Crossover_Reverse_Lunge
      Dancers_Stretch Dynamic_Chest_Stretch Elbow_Circles Elbows_Back Hip_Circles_prone Hug_A_Ball Hug_Knees_To_Chest
      Knee_Across_The_Body Knee_Circles Lying_Glute Lying_Hamstring Middle_Back_Stretch One_Half_Locust One_Handed_Hang
      One_Knee_To_Chest Overhead_Lat Overhead_Stretch Overhead_Triceps Pyramid Rhomboids-SMR
      Round_The_World_Shoulder_Stretch Runners_Stretch Seated_Biceps Seated_Calf_Stretch Seated_Floor_Hamstring_Stretch
      Seated_Front_Deltoid Seated_Glute Seated_Hamstring Seated_Hamstring_and_Calf_Stretch Shoulder_Circles Shoulder_Raise
      Side_Lying_Groin_Stretch Side_Wrist_Pull Spinal_Stretch Split_Squats Standing_Biceps_Stretch
      Standing_Gastrocnemius_Calf_Stretch Standing_Hip_Circles Standing_Pelvic_Tilt Standing_Toe_Touches Superman
      The_Straddle Tricep_Side_Stretch Triceps_Stretch Upper_Back-Leg_Grab Upward_Stretch Windmills Worlds_Greatest_Stretch`) },
];
