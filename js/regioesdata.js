// Regiões que cada exercício trabalha, por padrão de movimento. Escrito à mão (não é gerado): cada padrão diz o grupo,
// as regiões (1 = alvo, 0,5 = ajuda; null = o grupo inteiro, de propósito), a frase de por quê e os exercícios.
// Regras e conferência: tests/regioes.test.mjs. Tabela para conferir: scripts/regioes_conferencia.mjs.
const ids = (s) => s.trim().split(/\s+/);

export const PADROES = [
  /* ---------- peito ---------- */
  { k: 'peito-reto', g: 'peito', r: { 'peito-med': 1, 'peito-sup': 0.5, 'peito-inf': 0.5 },
    pq: 'Empurrar com o tronco reto concentra o esforço no meio do peito, com ajuda das partes de cima e de baixo.',
    ids: ids(`Alternating_Floor_Press Barbell_Bench_Press_-_Medium_Grip Bench_Press_-_With_Bands Cable_Chest_Press Chain_Press
      Dumbbell_Bench_Press Dumbbell_Bench_Press_with_Neutral_Grip Extended_Range_One-Arm_Kettlebell_Floor_Press Leg-Over_Floor_Press
      Leverage_Chest_Press Machine_Bench_Press One-Arm_Kettlebell_Floor_Press One_Arm_Dumbbell_Bench_Press Smith_Machine_Bench_Press
      Standing_Cable_Chest_Press Wide-Grip_Barbell_Bench_Press Pushups Push-Up_Wide Plyo_Push-up Plyo_Kettlebell_Pushups Clock_Push-Up
      Push_Up_to_Side_Plank Pushups_Close_and_Wide_Hand_Positions Single-Arm_Push-Up Suspended_Push-Up Drop_Push Isometric_Wipers
      Chest_Push_from_3_point_stance Chest_Push_multiple_response Chest_Push_single_response Chest_Push_with_Run_Release
      Medicine_Ball_Chest_Pass Heavy_Bag_Thrust Forward_Drag_with_Press Svend_Press Isometric_Chest_Squeezes`) },
  { k: 'peito-inclinado', g: 'peito', r: { 'peito-sup': 1, 'peito-med': 0.5 },
    pq: 'O banco inclinado leva o esforço para a parte de cima do peito.',
    ids: ids(`Barbell_Incline_Bench_Press_-_Medium_Grip Hammer_Grip_Incline_DB_Bench_Press Incline_Cable_Chest_Press
      Incline_Dumbbell_Bench_With_Palms_Facing_In Incline_Dumbbell_Press Leverage_Incline_Chest_Press Smith_Machine_Incline_Bench_Press
      Incline_Cable_Flye Incline_Dumbbell_Flyes Incline_Dumbbell_Flyes_-_With_A_Twist`) },
  { k: 'peito-barra-no-pescoco', g: 'peito', r: { 'peito-sup': 1, 'peito-med': 0.5 },
    pq: 'Descer a barra na direção do pescoço, com os cotovelos abertos, puxa o esforço para a parte de cima do peito.',
    ids: ids('Barbell_Guillotine_Bench_Press Neck_Press') },
  { k: 'peito-pes-elevados', g: 'peito', r: { 'peito-sup': 1, 'peito-med': 0.5 },
    pq: 'Com os pés mais altos que as mãos, o corpo fica como num supino inclinado e trabalha mais a parte de cima do peito.',
    ids: ids('Decline_Push-Up Push-Ups_With_Feet_Elevated Push-Ups_With_Feet_On_An_Exercise_Ball') },
  { k: 'peito-crossover-de-baixo', g: 'peito', r: { 'peito-sup': 1, 'peito-med': 0.5 },
    pq: 'Puxar os cabos de baixo para cima leva os braços até a frente do rosto e trabalha a parte de cima do peito.',
    ids: ids('Low_Cable_Crossover') },
  { k: 'peito-declinado', g: 'peito', r: { 'peito-inf': 1, 'peito-med': 0.5 },
    pq: 'O banco declinado leva o esforço para a parte de baixo do peito.',
    ids: ids(`Decline_Barbell_Bench_Press Decline_Dumbbell_Bench_Press Decline_Dumbbell_Flyes Decline_Smith_Press
      Leverage_Decline_Chest_Press Smith_Machine_Decline_Press Wide-Grip_Decline_Barbell_Bench_Press`) },
  { k: 'peito-maos-elevadas', g: 'peito', r: { 'peito-inf': 1, 'peito-med': 0.5 },
    pq: 'Com as mãos mais altas que os pés, o corpo fica como num supino declinado e trabalha mais a parte de baixo do peito.',
    ids: ids('Incline_Push-Up Incline_Push-Up_Depth_Jump Incline_Push-Up_Medium Incline_Push-Up_Reverse_Grip Incline_Push-Up_Wide') },
  { k: 'peito-paralelas', g: 'peito', r: { 'peito-inf': 1, 'peito-med': 0.5 },
    pq: 'Nas paralelas, com o tronco inclinado à frente, o braço empurra para baixo: parte de baixo do peito.',
    ids: ids('Dips_-_Chest_Version') },
  { k: 'peito-crossover-de-cima', g: 'peito', r: { 'peito-inf': 1, 'peito-med': 0.5 },
    pq: 'Puxar os cabos de cima para baixo leva as mãos para a altura da cintura: parte de baixo do peito.',
    ids: ids('Cable_Crossover Single-Arm_Cable_Crossover Cable_Iron_Cross') },
  { k: 'peito-pullover', g: 'peito', r: { 'peito-inf': 1, 'peito-med': 0.5 },
    pq: 'No pullover o braço vem de trás da cabeça até a frente do corpo: trabalham as fibras de baixo e do meio do peito, junto com as dorsais.',
    ids: ids('Bent-Arm_Dumbbell_Pullover Straight-Arm_Dumbbell_Pullover Front_Raise_And_Pullover Wide-Grip_Decline_Barbell_Pullover') },
  { k: 'peito-crucifixo', g: 'peito', r: { 'peito-med': 1, 'peito-sup': 0.5, 'peito-inf': 0.5 },
    pq: 'Abrir e fechar os braços na altura do peito concentra o esforço no meio do peito.',
    ids: ids(`Dumbbell_Flyes Flat_Bench_Cable_Flyes One-Arm_Flat_Bench_Dumbbell_Flye Butterfly Bodyweight_Flyes Around_The_Worlds
      Cross_Over_-_With_Bands`) },
  { k: 'peito-geral', g: 'peito', r: null,
    ids: ids('Behind_Head_Chest_Stretch Chest_And_Front_Of_Shoulder_Stretch Chest_Stretch_on_Stability_Ball Dynamic_Chest_Stretch Elbows_Back') },

  /* ---------- costas ---------- */
  { k: 'costas-puxada', g: 'costas', r: { 'costas-dorsal': 1, 'costas-meio': 0.5 },
    pq: 'Puxar de cima para baixo é o movimento das dorsais: é o que dá largura às costas.',
    ids: ids(`Band_Assisted_Pull-Up Chin-Up Close-Grip_Front_Lat_Pulldown Full_Range-Of-Motion_Lat_Pulldown Mixed_Grip_Chin
      One_Arm_Chin-Up One_Arm_Lat_Pulldown Pullups Rocky_Pull-Ups_Pulldowns Rope_Climb Side_To_Side_Chins Underhand_Cable_Pulldowns
      V-Bar_Pulldown V-Bar_Pullup Weighted_Pull_Ups Wide-Grip_Lat_Pulldown Wide-Grip_Pulldown_Behind_The_Neck Wide-Grip_Rear_Pull-Up
      Kipping_Muscle_Up Muscle_Up London_Bridges extra-barra-fixa-com-salto`) },
  { k: 'costas-puxada-para-tras', g: 'costas', r: { 'costas-dorsal': 1, 'costas-meio': 1 },
    pq: 'Puxar de cima e levar os cotovelos para trás divide o esforço entre as dorsais e o meio das costas.',
    ids: ids('Gironda_Sternum_Chins Kneeling_High_Pulley_Row Kneeling_Single-Arm_High_Pulley_Row Leverage_High_Row') },
  { k: 'costas-bracos-retos', g: 'costas', r: { 'costas-dorsal': 1 },
    pq: 'O cotovelo fica parado e o braço desce inteiro, como uma alavanca: quem puxa são só as dorsais.',
    ids: ids(`Rope_Straight-Arm_Pulldown Straight-Arm_Pulldown Bent-Arm_Barbell_Pullover extra-pullover-polia-barra
      Cable_Incline_Pushdown`) },
  { k: 'costas-arremesso', g: 'costas', r: { 'costas-dorsal': 1 },
    pq: 'Trazer a bola de cima da cabeça para baixo, com força, usa as dorsais, os músculos largos das costas.',
    ids: ids('Overhead_Slam Catch_and_Overhead_Throw') },
  { k: 'costas-remada', g: 'costas', r: { 'costas-meio': 1, 'costas-dorsal': 0.5 },
    pq: 'Puxar na horizontal juntando as escápulas trabalha o meio das costas e dá espessura.',
    ids: ids(`Bent_Over_Barbell_Row Bent_Over_Two-Arm_Long_Bar_Row Bent_Over_Two-Dumbbell_Row Bodyweight_Mid_Row Elevated_Cable_Rows
      Incline_Bench_Pull Inverted_Row Inverted_Row_with_Straps Leverage_Iso_Row Lying_Cambered_Barbell_Row Lying_T-Bar_Row
      Seated_Cable_Rows Sled_Row Smith_Machine_Bent_Over_Row Straight_Bar_Bench_Mid_Rows Suspended_Row T-Bar_Row_with_Handle`) },
  { k: 'costas-remada-cotovelo-junto', g: 'costas', r: { 'costas-dorsal': 1, 'costas-meio': 1 },
    pq: 'Com o cotovelo passando rente ao corpo, a remada divide o esforço entre as dorsais e o meio das costas.',
    ids: ids(`One-Arm_Dumbbell_Row One-Arm_Kettlebell_Row Alternating_Kettlebell_Row Two-Arm_Kettlebell_Row Alternating_Renegade_Row
      One-Arm_Long_Bar_Row Bent_Over_One-Arm_Long_Bar_Row Bent_Over_Two-Dumbbell_Row_With_Palms_In Seated_One-arm_Cable_Pulley_Rows
      Shotgun_Row Reverse_Grip_Bent-Over_Rows Dumbbell_Incline_Row`) },
  { k: 'costas-escapulas', g: 'costas', r: { 'costas-meio': 1 },
    pq: 'Só as escápulas se movem, uma na direção da outra: trabalho direto do meio das costas.',
    ids: ids('Middle_Back_Shrug') },
  { k: 'costas-soltar-meio', g: 'costas', r: { 'costas-meio': 1 },
    pq: 'Alonga ou solta o meio das costas, a região entre as escápulas.',
    ids: ids('Middle_Back_Stretch Rhomboids-SMR Upper_Back_Stretch') },
  { k: 'costas-soltar-dorsais', g: 'costas', r: { 'costas-dorsal': 1 },
    pq: 'Alonga ou solta as dorsais, os músculos largos que descem da axila até a cintura.',
    ids: ids('Latissimus_Dorsi-SMR One_Arm_Against_Wall Overhead_Lat Side-Lying_Floor_Stretch One_Handed_Hang') },
  { k: 'costas-geral', g: 'costas', r: null, ids: ids('Chair_Lower_Back_Stretch Dynamic_Back_Stretch Spinal_Stretch') },

  /* ---------- trapézio ---------- */
  { k: 'trap-encolhimento', g: 'trapezio', r: { 'trap-sup': 1 },
    pq: 'Encolher os ombros para cima é trabalho da parte de cima do trapézio.',
    ids: ids(`Barbell_Shrug Barbell_Shrug_Behind_The_Back Cable_Shrugs Calf-Machine_Shoulder_Shrug Clean_Shrug Dumbbell_Shrug
      Leverage_Shrug Smith_Machine_Behind_the_Back_Shrug Snatch_Shrug`) },
  { k: 'trap-remada-alta', g: 'trapezio', r: { 'trap-sup': 1, 'trap-med': 0.5 },
    pq: 'Na remada alta os ombros sobem junto com os cotovelos: parte de cima do trapézio, com ajuda do meio.',
    ids: ids('Kettlebell_Sumo_High_Pull Smith_Machine_Upright_Row Standing_Dumbbell_Upright_Row Upright_Cable_Row Upright_Row_-_With_Bands') },
  { k: 'trap-escapular', g: 'trapezio', r: { 'trap-inf': 1, 'trap-med': 0.5 },
    pq: 'Descer as escápulas com os braços retos, pendurado na barra, é trabalho da parte de baixo do trapézio.',
    ids: ids('Scapular_Pull-Up') },
  { k: 'trap-de-brucos', g: 'trapezio', r: { 'trap-inf': 1, 'trap-med': 0.5 },
    pq: 'De bruços, levar o peso à frente da cabeça faz as escápulas girarem para cima: parte de baixo do trapézio.',
    ids: ids('Straight_Raises_on_Incline_Bench Anti-Gravity_Press') },

  /* ---------- ombros ---------- */
  { k: 'ombro-desenvolvimento', g: 'ombros', r: { 'ombro-ant': 1, 'ombro-lat': 0.5 },
    pq: 'Empurrar o peso acima da cabeça trabalha principalmente a parte da frente do ombro, com ajuda da lateral.',
    ids: ids(`Alternating_Cable_Shoulder_Press Alternating_Kettlebell_Press Arnold_Dumbbell_Press Barbell_Shoulder_Press
      Bradford_Rocky_Presses Cable_Shoulder_Press Dumbbell_One-Arm_Shoulder_Press Dumbbell_Shoulder_Press Handstand_Push-Ups
      Kettlebell_Arnold_Press Kettlebell_Seated_Press Kettlebell_Seesaw_Press Kettlebell_Thruster Leverage_Shoulder_Press
      Machine_Shoulder_Military_Press One-Arm_Kettlebell_Military_Press_To_The_Side One-Arm_Kettlebell_Para_Press
      Seated_Barbell_Military_Press Seated_Cable_Shoulder_Press Seated_Dumbbell_Press See-Saw_Press_Alternating_Side_Press
      Shoulder_Press_-_With_Bands Smith_Machine_Overhead_Shoulder_Press Standing_Alternating_Dumbbell_Press Standing_Bradford_Press
      Standing_Dumbbell_Press Standing_Military_Press Standing_Palm-In_One-Arm_Dumbbell_Press Standing_Palms-In_Dumbbell_Press
      Two-Arm_Kettlebell_Military_Press Push_Press Double_Kettlebell_Push_Press One-Arm_Kettlebell_Push_Press Clean_and_Jerk
      Double_Kettlebell_Jerk Jerk_Balance One-Arm_Kettlebell_Clean_and_Jerk One-Arm_Kettlebell_Jerk One-Arm_Kettlebell_Split_Jerk
      Two-Arm_Kettlebell_Jerk Clean_and_Press Circus_Bell Log_Lift Landmine_Linear_Jammer Single-Arm_Linear_Jammer
      Return_Push_from_Stance extra-flexao-pike`) },
  { k: 'ombro-desenvolvimento-nuca', g: 'ombros', r: { 'ombro-ant': 1, 'ombro-lat': 1 },
    pq: 'Com a barra atrás da nuca os cotovelos abrem para os lados: a lateral do ombro trabalha tanto quanto a frente.',
    ids: ids('Standing_Barbell_Press_Behind_Neck Push_Press_-_Behind_the_Neck') },
  { k: 'ombro-elevacao-frontal', g: 'ombros', r: { 'ombro-ant': 1 },
    pq: 'Levantar o braço à frente do corpo isola a parte da frente do ombro.',
    ids: ids(`Front_Cable_Raise Front_Dumbbell_Raise Front_Incline_Dumbbell_Raise Front_Plate_Raise Front_Two-Dumbbell_Raise
      Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head Standing_Front_Barbell_Raise_Over_Head Single_Dumbbell_Raise`) },
  { k: 'ombro-bracos-a-frente', g: 'ombros', r: { 'ombro-ant': 1 },
    pq: 'Os braços trabalham à frente do corpo, e quem mais segura o movimento é a parte da frente do ombro.',
    ids: ids('Car_Drivers Battling_Ropes') },
  { k: 'ombro-protracao', g: 'ombros', r: { 'ombro-ant': 1 },
    pq: 'Deitado, empurrar os ombros para a frente com os braços retos trabalha a parte da frente do ombro.',
    ids: ids('Barbell_Incline_Shoulder_Raise Dumbbell_Incline_Shoulder_Raise Smith_Incline_Shoulder_Raise') },
  { k: 'ombro-elevacao-lateral', g: 'ombros', r: { 'ombro-lat': 1 },
    pq: 'Levantar o braço para o lado isola a parte lateral do ombro, a que dá largura.',
    ids: ids(`Cable_Seated_Lateral_Raise Lateral_Raise_-_With_Bands Lying_One-Arm_Lateral_Raise One-Arm_Incline_Lateral_Raise
      One-Arm_Side_Laterals Seated_Side_Lateral_Raise Side_Lateral_Raise Standing_Low-Pulley_Deltoid_Raise Power_Partials
      Dumbbell_Raise Crucifix Iron_Cross`) },
  { k: 'ombro-frontal-e-lateral', g: 'ombros', r: { 'ombro-ant': 1, 'ombro-lat': 1 },
    pq: 'Junta elevação à frente e para o lado: frente e lateral do ombro trabalham por igual.',
    ids: ids('Alternating_Deltoid_Raise Side_Laterals_to_Front_Raise') },
  { k: 'ombro-scaption', g: 'ombros', r: { 'ombro-lat': 1, 'ombro-ant': 0.5 },
    pq: 'Levantar o braço na diagonal, entre a frente e o lado, trabalha a lateral do ombro com ajuda da frente.',
    ids: ids('Dumbbell_Scaption') },
  { k: 'ombro-remada-alta', g: 'ombros', r: { 'ombro-lat': 1, 'ombro-ant': 0.5 },
    pq: 'Na remada alta os cotovelos sobem abertos, acima das mãos: parte lateral do ombro.',
    ids: ids('Upright_Barbell_Row Dumbbell_One-Arm_Upright_Row Smith_Machine_One-Arm_Upright_Row') },
  { k: 'ombro-posterior', g: 'ombros', r: { 'ombro-post': 1 },
    pq: 'Abrir os braços para trás, com o tronco inclinado ou puxando contra a resistência, isola a parte de trás do ombro.',
    ids: ids(`Back_Flyes_-_With_Bands Band_Pull_Apart Barbell_Rear_Delt_Row Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench
      Bent_Over_Low-Pulley_Side_Lateral Cable_Rear_Delt_Fly Cable_Rope_Rear-Delt_Rows Dumbbell_Lying_One-Arm_Rear_Lateral_Raise
      Dumbbell_Lying_Rear_Lateral_Raise Lying_Rear_Delt_Raise Reverse_Flyes Reverse_Machine_Flyes Seated_Bent-Over_Rear_Delt_Raise
      Sled_Reverse_Flye Low_Pulley_Row_To_Neck`) },
  { k: 'ombro-posterior-e-manguito', g: 'ombros', r: { 'ombro-post': 1, 'ombro-mang': 0.5 },
    pq: 'Puxar para trás girando o braço para fora trabalha a parte de trás do ombro e o manguito rotador.',
    ids: ids('Face_Pull Reverse_Flyes_With_External_Rotation') },
  { k: 'ombro-de-brucos', g: 'ombros', r: { 'ombro-ant': 1, 'ombro-lat': 0.5 },
    pq: 'De bruços no banco inclinado, levar o peso à frente da cabeça trabalha a parte da frente do ombro, com ajuda da lateral.',
    ids: ids('Anti-Gravity_Press Straight_Raises_on_Incline_Bench') },
  { k: 'ombro-rotacao', g: 'ombros', r: { 'ombro-mang': 1 },
    pq: 'Girar o braço com o cotovelo parado é trabalho do manguito rotador, os músculos pequenos que firmam o ombro.',
    ids: ids('External_Rotation External_Rotation_with_Band External_Rotation_with_Cable Cable_Internal_Rotation Internal_Rotation_with_Band') },
  { k: 'ombro-cuban', g: 'ombros', r: { 'ombro-lat': 1, 'ombro-mang': 1 },
    pq: 'Junta remada alta, giro do braço para fora e desenvolvimento: lateral do ombro e manguito rotador.',
    ids: ids('Cuban_Press') },
  { k: 'ombro-geral', g: 'ombros', r: null,
    ids: ids(`Arm_Circles Backward_Medicine_Ball_Throw Chair_Upper_Body_Stretch Double_Kettlebell_Snatch Elbow_Circles Kettlebell_Halo
      Kettlebell_Halo_With_Overhead_Extension Kettlebell_Pirate_Ships Kettlebell_Turkish_Get-Up_Lunge_style
      Kettlebell_Turkish_Get-Up_Squat_style Kneeling_Arm_Drill Medicine_Ball_Scoop_Throw One-Arm_Kettlebell_Snatch
      One-Arm_Kettlebell_Split_Snatch Rack_Delivery Round_The_World_Shoulder_Stretch Seated_Front_Deltoid Shoulder_Circles
      Shoulder_Raise Shoulder_Stretch Side_Wrist_Pull Sled_Overhead_Backward_Walk Standing_Two-Arm_Overhead_Throw
      Two-Arm_Kettlebell_Clean Upward_Stretch`) },

  /* ---------- bíceps (fase B, 05/12/2026) ---------- */
  { k: 'biceps-rosca', g: 'biceps', r: { 'biceps-longa': 1, 'biceps-curta': 1, braquial: 0.5 },
    pq: 'Na rosca com a palma para cima e o braço ao lado do corpo, as duas cabeças do bíceps trabalham por igual, com ajuda do braquial.',
    ids: ids(`Barbell_Curl Dumbbell_Bicep_Curl Dumbbell_Alternate_Bicep_Curl EZ-Bar_Curl Machine_Bicep_Curl Seated_Dumbbell_Curl
      Standing_Biceps_Cable_Curl Standing_One-Arm_Cable_Curl Lying_Cable_Curl`) },
  { k: 'biceps-braco-atras', g: 'biceps', r: { 'biceps-longa': 1, 'biceps-curta': 0.5 },
    pq: 'Com o braço atrás do corpo (banco inclinado, rosca drag), a cabeça longa do bíceps fica esticada e faz mais força.',
    ids: ids('Alternate_Incline_Dumbbell_Curl Incline_Dumbbell_Curl Flexor_Incline_Dumbbell_Curls Drag_Curl Lying_Supine_Dumbbell_Curl') },
  { k: 'biceps-pegada-fechada', g: 'biceps', r: { 'biceps-longa': 1, 'biceps-curta': 0.5 },
    pq: 'Com as mãos mais juntas que os ombros, o esforço vai para a cabeça longa, a parte de fora do bíceps.',
    ids: ids('Close-Grip_EZ_Bar_Curl Close-Grip_Standing_Barbell_Curl Close-Grip_EZ-Bar_Curl_with_Band Lying_Close-Grip_Bar_Curl_On_High_Pulley') },
  { k: 'biceps-braco-a-frente', g: 'biceps', r: { 'biceps-curta': 1, 'biceps-longa': 0.5 },
    pq: 'Com o braço apoiado à frente do corpo (Scott, aranha, concentrada), a cabeça longa fica frouxa e a cabeça curta, a parte de dentro do bíceps, faz mais força.',
    ids: ids(`Preacher_Curl Cable_Preacher_Curl Machine_Preacher_Curls One_Arm_Dumbbell_Preacher_Curl Two-Arm_Dumbbell_Preacher_Curl
      Spider_Curl Concentration_Curls Standing_Concentration_Curl Seated_Close-Grip_Concentration_Barbell_Curl Dumbbell_Prone_Incline_Curl
      Barbell_Curls_Lying_Against_An_Incline Lying_High_Bench_Barbell_Curl Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench`) },
  { k: 'biceps-pegada-aberta', g: 'biceps', r: { 'biceps-curta': 1, 'biceps-longa': 0.5 },
    pq: 'Com as mãos mais abertas que os ombros ou os braços abertos para o lado, o esforço vai para a cabeça curta, a parte de dentro do bíceps.',
    ids: ids(`Wide-Grip_Standing_Barbell_Curl Seated_Dumbbell_Inner_Biceps_Curl Standing_Inner-Biceps_Curl Incline_Inner_Biceps_Curl
      High_Cable_Curls Overhead_Cable_Curl`) },
  { k: 'biceps-martelo', g: 'biceps', r: { braquial: 1, 'biceps-longa': 0.5 },
    pq: 'Com a pegada neutra (palmas uma para a outra), o braquial, músculo que fica sob o bíceps, faz mais força; a cabeça longa ajuda.',
    ids: ids(`Hammer_Curls Alternate_Hammer_Curl Cable_Hammer_Curls_-_Rope_Attachment Cross_Body_Hammer_Curl Incline_Hammer_Curls
      Preacher_Hammer_Dumbbell_Curl`) },
  { k: 'biceps-inversa', g: 'biceps', r: { braquial: 1, 'biceps-longa': 0.5, 'biceps-curta': 0.5 },
    pq: 'Com as palmas para baixo, o bíceps fica em desvantagem e o braquial faz a maior parte do esforço.',
    ids: ids('Reverse_Barbell_Curl Reverse_Barbell_Preacher_Curls Reverse_Cable_Curl Reverse_Plate_Curls Standing_Dumbbell_Reverse_Curl') },
  { k: 'biceps-zottman', g: 'biceps', r: { 'biceps-longa': 1, 'biceps-curta': 1, braquial: 1 },
    pq: 'Sobe com a palma para cima (bíceps) e desce com a palma para baixo (braquial): trabalha as três partes.',
    ids: ids('Zottman_Curl Zottman_Preacher_Curl') },
  { k: 'biceps-geral', g: 'biceps', r: null, ids: ids('Brachialis-SMR Seated_Biceps Standing_Biceps_Stretch') },

  /* ---------- tríceps (fase B, 05/12/2026) ---------- */
  { k: 'tri-acima-da-cabeca', g: 'triceps', r: { 'tri-longa': 1, 'tri-lateral': 0.5, 'tri-medial': 0.5 },
    pq: 'Com o braço acima da cabeça, a cabeça longa do tríceps fica esticada e faz mais força; as outras ajudam.',
    ids: ids(`Cable_Rope_Overhead_Triceps_Extension Triceps_Overhead_Extension_with_Rope Dumbbell_One-Arm_Triceps_Extension
      Kettlebell_Overhead_Triceps_Extension Kettlebell_Halo_With_Overhead_Extension Seated_Triceps_Press Standing_Dumbbell_Triceps_Extension
      Standing_One-Arm_Dumbbell_Triceps_Extension Standing_Overhead_Barbell_Triceps_Extension Standing_Towel_Triceps_Extension
      Sled_Overhead_Triceps_Extension Speed_Band_Overhead_Triceps Kneeling_Cable_Triceps_Extension Standing_Low-Pulley_One-Arm_Triceps_Extension`) },
  { k: 'tri-braco-a-frente', g: 'triceps', r: { 'tri-longa': 1, 'tri-lateral': 0.5, 'tri-medial': 0.5 },
    pq: 'Com o braço à frente do corpo, apontando para cima (deitado) ou apoiado (máquina), a cabeça longa trabalha esticada; as outras ajudam.',
    ids: ids(`EZ-Bar_Skullcrusher Band_Skull_Crusher Lying_Triceps_Press Cable_Lying_Triceps_Extension Lying_Dumbbell_Tricep_Extension
      Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head Decline_Dumbbell_Triceps_Extension Decline_EZ_Bar_Triceps_Extension
      Incline_Barbell_Triceps_Extension Cable_Incline_Triceps_Extension Low_Cable_Triceps_Extension Dumbbell_Tricep_Extension_-Pronated_Grip
      One_Arm_Pronated_Dumbbell_Triceps_Extension One_Arm_Supinated_Dumbbell_Triceps_Extension Chain_Handle_Extension Body_Tricep_Press
      Machine_Triceps_Extension`) },
  { k: 'tri-pushdown', g: 'triceps', r: { 'tri-lateral': 1, 'tri-medial': 1, 'tri-longa': 0.5 },
    pq: 'Com o braço colado ao corpo, empurrar para baixo trabalha mais as cabeças lateral e medial, a parte de fora e a de baixo do tríceps.',
    ids: ids('Triceps_Pushdown Triceps_Pushdown_-_Rope_Attachment Triceps_Pushdown_-_V-Bar_Attachment') },
  { k: 'tri-pegada-invertida', g: 'triceps', r: { 'tri-medial': 1, 'tri-lateral': 0.5 },
    pq: 'Com a palma para cima, a cabeça medial, a mais funda e mais perto do cotovelo, faz mais força.',
    ids: ids('Reverse_Grip_Triceps_Pushdown Cable_One_Arm_Tricep_Extension') },
  { k: 'tri-coice', g: 'triceps', r: { 'tri-lateral': 1, 'tri-medial': 0.5, 'tri-longa': 0.5 },
    pq: 'No coice, com o tronco inclinado e o braço para trás, a cabeça lateral, a parte de fora do tríceps, faz mais força.',
    ids: ids(`Tricep_Dumbbell_Kickback extra-kickback-triceps-cabo Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension
      Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension
      Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension`) },
  { k: 'tri-cotovelos-abertos', g: 'triceps', r: { 'tri-lateral': 1, 'tri-medial': 0.5 },
    pq: 'Com os cotovelos abertos para fora, a cabeça lateral, a parte de fora do tríceps, faz mais força.',
    ids: ids('Tate_Press') },
  { k: 'tri-empurrar', g: 'triceps', r: { 'tri-lateral': 1, 'tri-medial': 1, 'tri-longa': 0.5 },
    pq: 'Ao empurrar (supino fechado, paralelas, flexão), o braço fica junto ao tronco e as cabeças lateral e medial fazem mais força; a longa ajuda.',
    ids: ids(`Close-Grip_Barbell_Bench_Press Close-Grip_Dumbbell_Press Close-Grip_EZ-Bar_Press Close-Grip_Push-Up_off_of_a_Dumbbell
      Smith_Machine_Close-Grip_Bench_Press Incline_Push-Up_Close-Grip Push-Ups_-_Close_Triceps_Position Dip_Machine Dips_-_Triceps_Version
      Parallel_Bar_Dip Ring_Dips Bench_Dips Weighted_Bench_Dip Bench_Press_-_Powerlifting Bench_Press_with_Chains Board_Press Floor_Press
      Floor_Press_with_Chains Dumbbell_Floor_Press One_Arm_Floor_Press Pin_Presses Reverse_Band_Bench_Press Reverse_Triceps_Bench_Press
      JM_Press Lying_Close-Grip_Barbell_Triceps_Press_To_Chin Decline_Close-Grip_Bench_To_Skull_Crusher Supine_Chest_Throw Body-Up`) },
  { k: 'tri-geral', g: 'triceps', r: null, ids: ids('Overhead_Triceps Tricep_Side_Stretch Triceps_Stretch') },

  /* ---------- antebraço (fase B, 05/12/2026) ---------- */
  { k: 'ante-flexao-punho', g: 'antebraco', r: { 'ante-flex': 1 },
    pq: 'Dobrar o punho com a palma para cima trabalha os flexores, os músculos da parte de dentro do antebraço.',
    ids: ids(`Cable_Wrist_Curl Palms-Up_Barbell_Wrist_Curl_Over_A_Bench Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench
      Seated_Dumbbell_Palms-Up_Wrist_Curl Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl Seated_Palm-Up_Barbell_Wrist_Curl
      Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl Finger_Curls`) },
  { k: 'ante-extensao-punho', g: 'antebraco', r: { 'ante-ext': 1 },
    pq: 'Levantar o punho com a palma para baixo trabalha os extensores, os músculos da parte de fora do antebraço.',
    ids: ids(`Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench Palms-Down_Wrist_Curl_Over_A_Bench Seated_Dumbbell_Palms-Down_Wrist_Curl
      Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl Seated_Palms-Down_Barbell_Wrist_Curl`) },
  { k: 'ante-pegada', g: 'antebraco', r: { 'ante-flex': 1, 'ante-ext': 0.5 },
    pq: 'Segurar peso com a mão fechada trabalha os flexores, que apertam a pegada; os extensores firmam o punho.',
    ids: ids('Farmers_Walk Rickshaw_Carry Plate_Pinch Standing_Olympic_Plate_Hand_Squeeze Bottoms-Up_Clean_From_The_Hang_Position') },
  { k: 'ante-rolo', g: 'antebraco', r: { 'ante-flex': 1, 'ante-ext': 1 },
    pq: 'Girar o punho para os dois lados contra o peso trabalha flexores e extensores por igual.',
    ids: ids('Wrist_Roller Wrist_Rotations_with_Straight_Bar') },
  { k: 'ante-pronacao', g: 'antebraco', r: { 'ante-flex': 1, braquiorradial: 0.5 },
    pq: 'Girar a palma para baixo contra o peso trabalha os pronadores, que ficam com os flexores, na parte de dentro do antebraço.',
    ids: ids('Dumbbell_Lying_Pronation') },
  { k: 'ante-supinacao', g: 'antebraco', r: { 'ante-ext': 1, braquiorradial: 0.5 },
    pq: 'Girar a palma para cima contra o peso trabalha o supinador, que fica com os extensores, na parte de fora do antebraço.',
    ids: ids('Dumbbell_Lying_Supination') },
  { k: 'ante-geral', g: 'antebraco', r: null, ids: ids('Kneeling_Forearm_Stretch Wrist_Circles') },

  /* ---------- abdômen (fase B, 05/12/2026) ---------- */
  { k: 'abd-enrolar-tronco', g: 'abdomen', r: { 'abd-sup': 1, 'abd-inf': 0.5 },
    pq: 'Enrolar o tronco, levando o peito na direção do quadril com as pernas paradas, trabalha mais a parte de cima do abdômen.',
    ids: ids(`3_4_Sit-Up Ab_Crunch_Machine Cable_Crunch Cable_Seated_Crunch Crunch_-_Hands_Overhead Crunch_-_Legs_On_Exercise_Ball
      Crunches Decline_Crunch Exercise_Ball_Crunch Frog_Sit-Ups Janda_Sit-Up Otis-Up Press_Sit-Up Rope_Crunch Sit-Up
      Standing_Rope_Crunch Toe_Touchers Tuck_Crunch Weighted_Crunches Weighted_Sit-Ups_-_With_Bands`) },
  { k: 'abd-arremesso', g: 'abdomen', r: { 'abd-sup': 1, 'abd-inf': 0.5 },
    pq: 'Arremessar a bola enrolando o tronco à frente trabalha mais a parte de cima do abdômen.',
    ids: ids('One-Arm_Medicine_Ball_Slam Supine_One-Arm_Overhead_Throw Supine_Two-Arm_Overhead_Throw') },
  { k: 'abd-elevar-pernas', g: 'abdomen', r: { 'abd-inf': 1, 'abd-sup': 0.5 },
    pq: 'Levar as pernas ou o quadril na direção do peito, com o tronco parado, trabalha mais a parte de baixo do abdômen.',
    ids: ids(`Bent-Knee_Hip_Raise Bottoms_Up Butt-Ups Cable_Reverse_Crunch Decline_Reverse_Crunch Exercise_Ball_Pull-In
      Flat_Bench_Leg_Pull-In Flat_Bench_Lying_Leg_Raise Gorilla_Chin_Crunch Hanging_Leg_Raise Hanging_Pike Knee_Hip_Raise_On_Parallel_Bars
      Leg_Pull-In Reverse_Crunch Smith_Machine_Hip_Raise Suspended_Reverse_Crunch Wind_Sprints
      extra-pes-na-barra extra-joelhos-ao-cotovelo`) },
  { k: 'abd-pernas-alternadas', g: 'abdomen', r: { 'abd-inf': 1, 'abd-sup': 0.5 },
    pq: 'Mexer as pernas com a lombar presa no chão obriga a parte de baixo do abdômen a segurar a bacia.',
    ids: ids('Dead_Bug Scissor_Kick') },
  { k: 'abd-canivete', g: 'abdomen', r: { 'abd-sup': 1, 'abd-inf': 1 },
    pq: 'Fechar o corpo pelas duas pontas, tronco e pernas ao mesmo tempo, trabalha a parte de cima e a de baixo do abdômen.',
    ids: ids('Cocoons Jackknife_Sit-Up Seated_Flat_Bench_Leg_Pull-In Seated_Leg_Tucks') },
  // prancha: o abdômen inteiro de propósito (null). Assim a troca da prancha continua pela estabilização, como antes das partes.
  { k: 'abd-prancha', g: 'abdomen', r: null,
    pq: 'Segurar o corpo reto, sem deixar a lombar afundar, trabalha o abdômen inteiro, de cima a baixo.',
    ids: ids('Plank extra-prancha-alta extra-prancha-joelhos') },
  { k: 'abd-prancha-sem-um-apoio', g: 'abdomen', r: { 'abd-sup': 1, 'abd-inf': 1, obliquos: 1 },
    pq: 'Tirar uma mão ou um pé da prancha obriga o tronco a não girar: além do abdômen inteiro, entram os oblíquos.',
    ids: ids('extra-prancha-toque-ombro extra-prancha-elevacao-perna') },
  { k: 'abd-rollout', g: 'abdomen', r: { 'abd-sup': 1, 'abd-inf': 1, obliquos: 0.5 },
    pq: 'Esticar o corpo à frente e voltar sem deixar a lombar afundar trabalha o abdômen inteiro, de cima a baixo.',
    ids: ids('Ab_Roller Barbell_Ab_Rollout Barbell_Ab_Rollout_-_On_Knees Barbell_Rollout_from_Bench Suspended_Fallout') },
  { k: 'abd-cotovelo-no-joelho', g: 'abdomen', r: { obliquos: 1, 'abd-sup': 0.5 },
    pq: 'Girar o tronco enquanto enrola, levando o cotovelo na direção do joelho do outro lado, trabalha os oblíquos.',
    ids: ids('Air_Bike Cross-Body_Crunch Decline_Oblique_Crunch Elbow_to_Knee Oblique_Crunches Oblique_Crunches_-_On_The_Floor') },
  { k: 'abd-enrolar-e-girar', g: 'abdomen', r: { 'abd-sup': 1, obliquos: 1 },
    pq: 'Alternar o abdominal com a rotação ou a inclinação para os lados trabalha a parte de cima do abdômen e os oblíquos.',
    ids: ids('Bosu_Ball_Cable_Crunch_With_Side_Bends Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists') },
  { k: 'abd-rotacao', g: 'abdomen', r: { obliquos: 1 },
    pq: 'Girar o tronco contra a carga trabalha os oblíquos, na lateral da cintura.',
    ids: ids(`Cable_Judo_Flip Cable_Russian_Twists Landmine_180s Medicine_Ball_Full_Twist Pallof_Press_With_Rotation Plate_Twist
      Russian_Twist Seated_Barbell_Twist Sledgehammer_Swings Spell_Caster Standing_Cable_Lift Standing_Cable_Wood_Chop Torso_Rotation`) },
  { k: 'abd-antirrotacao', g: 'abdomen', r: { obliquos: 1 },
    pq: 'Segurar o tronco para ele não girar enquanto o peso puxa ou passa de um lado para o outro trabalha os oblíquos.',
    ids: ids('Pallof_Press Kettlebell_Figure_8 Kettlebell_Pass_Between_The_Legs') },
  { k: 'abd-flexao-lateral', g: 'abdomen', r: { obliquos: 1 },
    pq: 'Dobrar o tronco para o lado trabalha os oblíquos.',
    ids: ids('Alternate_Heel_Touchers Barbell_Side_Bend Dumbbell_Side_Bend One-Arm_High-Pulley_Cable_Side_Bends Weighted_Ball_Side_Bend') },
  { k: 'abd-moinho', g: 'abdomen', r: { obliquos: 1 },
    pq: 'Descer de lado com o peso acima da cabeça dobra e segura o tronco de lado: oblíquos.',
    ids: ids('Advanced_Kettlebell_Windmill Bent_Press Double_Kettlebell_Windmill Kettlebell_Windmill') },
  { k: 'abd-prancha-lateral', g: 'abdomen', r: { obliquos: 1 },
    pq: 'Apoiado de lado, o corpo tende a cair no meio; quem segura são os oblíquos.',
    ids: ids('Side_Bridge Side_Jackknife extra-prancha-lateral') },
  { k: 'abd-joelho-para-fora', g: 'abdomen', r: { obliquos: 1, 'abd-inf': 0.5 },
    pq: 'Na prancha, levar o joelho por fora até o cotovelo do mesmo lado dobra o tronco de lado: oblíquos, com ajuda da parte de baixo.',
    ids: ids('Spider_Crawl') },
  { k: 'abd-alongamento-lateral', g: 'abdomen', r: { obliquos: 1 },
    pq: 'Inclinar o tronco para o lado estica os oblíquos do lado oposto.',
    ids: ids('Standing_Lateral_Stretch') },
  { k: 'abd-geral', g: 'abdomen', r: null, ids: ids('Lower_Back_Curl Overhead_Stretch Seated_Overhead_Stretch Stomach_Vacuum') },
  /* ---------- glúteos (fase B, pernas, 06/12/2026) ---------- */
  { k: 'glu-ponte', g: 'gluteos', r: { 'gl-maximo': 1 },
    pq: 'Empurrar o quadril para cima com os joelhos dobrados concentra o esforço no glúteo máximo.',
    ids: ids(`Barbell_Glute_Bridge Barbell_Hip_Thrust Butt_Lift_Bridge Hip_Lift_with_Band Physioball_Hip_Bridge`) },
  { k: 'glu-ponte-unilateral', g: 'gluteos', r: { 'gl-maximo': 1, 'gl-medio': 0.5 },
    pq: 'Com um pé só, o glúteo máximo empurra e o médio segura a bacia para ela não cair de lado.',
    ids: ids('Single_Leg_Glute_Bridge') },
  { k: 'glu-coice', g: 'gluteos', r: { 'gl-maximo': 1 },
    pq: 'Levar a perna para trás, esticando o quadril, é o trabalho principal do glúteo máximo.',
    ids: ids(`Glute_Kickback One-Legged_Cable_Kickback Hip_Extension_with_Bands Leg_Lift Flutter_Kicks Downward_Facing_Balance`) },
  { k: 'glu-quadril-a-frente', g: 'gluteos', r: { 'gl-maximo': 1 },
    pq: 'Levar o quadril para a frente até ficar em pé (ou de joelhos) com o tronco reto é trabalho do glúteo máximo.',
    ids: ids('Pull_Through Kneeling_Squat Kneeling_Jump_Squat') },
  { k: 'glu-subida', g: 'gluteos', r: { 'gl-maximo': 1, 'gl-medio': 0.5 },
    pq: 'Subir no banco com uma perna: o glúteo máximo leva o corpo para cima e o médio segura a bacia.',
    ids: ids('Step-up_with_Knee_Raise') },
  { k: 'glu-alongamento-cruzado', g: 'gluteos', r: { 'gl-medio': 1, 'gl-maximo': 0.5 },
    pq: 'Cruzar a perna sobre a outra estica a parte de cima e de fora do glúteo (o médio) e os rotadores fundos, como o piriforme.',
    ids: ids('Ankle_On_The_Knee Knee_Across_The_Body Lying_Glute Seated_Glute Piriformis-SMR') },
  { k: 'glu-joelho-ao-peito', g: 'gluteos', r: { 'gl-maximo': 1 },
    pq: 'Puxar o joelho para o peito estica o glúteo máximo.',
    ids: ids('One_Knee_To_Chest') },
  /* ---------- panturrilha (fase B, pernas, 06/12/2026) ---------- */
  { k: 'pant-joelho-esticado', g: 'panturrilha', r: { gastrocnemio: 1, soleo: 0.5 },
    pq: 'Com o joelho esticado, o gastrocnêmio (a parte mais saliente da panturrilha) faz a maior parte; o sóleo, por baixo, ajuda.',
    ids: ids(`Calf_Press Calf_Press_On_The_Leg_Press_Machine Calf_Raise_On_A_Dumbbell Calf_Raises_-_With_Bands Donkey_Calf_Raises
      Smith_Machine_Calf_Raise Standing_Barbell_Calf_Raise Standing_Calf_Raises Standing_Dumbbell_Calf_Raise`) },
  { k: 'pant-balanco', g: 'panturrilha', r: { gastrocnemio: 1, tibial: 1, soleo: 0.5 },
    pq: 'Subir na ponta dos pés com o joelho esticado trabalha o gastrocnêmio; levantar a ponta dos pés na volta, o tibial anterior.',
    ids: ids('Rocking_Standing_Calf_Raise') },
  { k: 'pant-joelho-dobrado', g: 'panturrilha', r: { soleo: 1, gastrocnemio: 0.5 },
    pq: 'Com o joelho dobrado, o gastrocnêmio fica frouxo e quem faz a maior parte é o sóleo, por baixo dele.',
    ids: ids('Barbell_Seated_Calf_Raise Dumbbell_Seated_One-Leg_Calf_Raise Seated_Calf_Raise') },
  { k: 'pant-tibial', g: 'panturrilha', r: { tibial: 1 },
    pq: 'Levantar a ponta do pé trabalha o tibial anterior, na frente da canela.',
    ids: ids(`Smith_Machine_Reverse_Calf_Raises extra-dorsiflexao-tibial-caneleira-sentado extra-dorsiflexao-tibial-caneleira-em-pe
      extra-dorsiflexao-tibial-halter-sentado extra-dorsiflexao-tibial-halter-em-pe Anterior_Tibialis-SMR`) },
  { k: 'pant-alongamento-joelho-esticado', g: 'panturrilha', r: { gastrocnemio: 1, soleo: 0.5 },
    pq: 'Com o joelho esticado, o alongamento pega mais o gastrocnêmio.',
    ids: ids(`Calf_Stretch_Elbows_Against_Wall Calf_Stretch_Hands_Against_Wall Standing_Gastrocnemius_Calf_Stretch Seated_Calf_Stretch`) },
  { k: 'pant-alongamento-joelho-dobrado', g: 'panturrilha', r: { soleo: 1 },
    pq: 'Com o joelho dobrado, o alongamento passa para o sóleo e o tendão de Aquiles.',
    ids: ids('Standing_Soleus_And_Achilles_Stretch') },
  { k: 'pant-geral', g: 'panturrilha', r: null,
    ids: ids(`Ankle_Circles Balance_Board Calves-SMR Foot-SMR Knee_Circles Peroneals-SMR Peroneals_Stretch Posterior_Tibialis_Stretch`) },
  /* ---------- quadríceps (fase B, pernas, 06/12/2026) ---------- */
  { k: 'quad-extensora', g: 'quadriceps', r: { 'reto-femoral': 1, vastos: 1 },
    pq: 'Na cadeira extensora só o joelho se mexe: o reto femoral trabalha junto com os vastos, o que no agachamento quase não acontece.',
    ids: ids('Leg_Extensions Single-Leg_Leg_Extension') },
  { k: 'quad-sissy', g: 'quadriceps', r: { 'reto-femoral': 1, vastos: 1 },
    pq: 'Joelhos à frente e quadril esticado deixam o reto femoral alongado: ele trabalha junto com os vastos.',
    ids: ids('Weighted_Sissy_Squat') },
  { k: 'quad-flexao-quadril', g: 'quadriceps', r: { 'reto-femoral': 1 },
    pq: 'Levantar o joelho à frente é trabalho do reto femoral, o único do quadríceps que também dobra o quadril.',
    ids: ids('Hip_Flexion_with_Band') },
  { k: 'quad-correr', g: 'quadriceps', r: { 'reto-femoral': 1, vastos: 1 },
    pq: 'Correr e pedalar levam a perna à frente a cada passo: o reto femoral, que dobra o quadril, trabalha junto com os vastos.',
    ids: ids(`Running_Treadmill Jogging_Treadmill extra-corrida-rua Fast_Skipping Single-Cone_Sprint_Drill Mountain_Climbers Bicycling
      Bicycling_Stationary Recumbent_Bike Trail_Running_Walking`) },
  { k: 'quad-agachar', g: 'quadriceps', r: { vastos: 1, 'reto-femoral': 0.5 },
    pq: 'Agachar, avançar, saltar e empurrar o chão trabalham mais os vastos; o reto femoral, que também dobra o quadril, ajuda menos.',
    ids: ids(`Alternate_Leg_Diagonal_Bound Backward_Drag Barbell_Full_Squat Barbell_Hack_Squat Barbell_Lunge Barbell_Side_Split_Squat
      Barbell_Squat Barbell_Squat_To_A_Bench Barbell_Step_Ups Barbell_Walking_Lunge Bear_Crawl_Sled_Drags Bench_Jump
      Bench_Sprint Bodyweight_Squat Bodyweight_Walking_Lunge Box_Squat Box_Squat_with_Bands Box_Squat_with_Chains
      Cable_Deadlifts Car_Deadlift Chair_Squat Clean_Pull Clean_from_Blocks Conans_Wheel Depth_Jump_Leap Double_Leg_Butt_Kick
      Dumbbell_Lunges Dumbbell_Rear_Lunge Dumbbell_Seated_Box_Jump Dumbbell_Squat Dumbbell_Squat_To_A_Bench Dumbbell_Step_Ups
      Elevated_Back_Lunge Elliptical_Trainer Frankenstein_Squat Freehand_Jump_Squat Frog_Hops Front_Barbell_Squat
      Front_Barbell_Squat_To_A_Bench Front_Cone_Hops_or_hurdle_hops Front_Squat_Clean_Grip Front_Squats_With_Two_Kettlebells
      Goblet_Squat Hack_Squat Hang_Clean Hang_Clean_-_Below_the_Knees Heaving_Snatch_Balance Jefferson_Squats Jerk_Dip_Squat
      Kettlebell_Pistol_Squat Leg_Press Leverage_Deadlift Linear_Depth_Jump Lunge_Sprint Lying_Machine_Squat
      Narrow_Stance_Hack_Squats Narrow_Stance_Leg_Press Narrow_Stance_Squats Olympic_Squat One-Arm_Overhead_Kettlebell_Squats
      One-Arm_Side_Deadlift One_Leg_Barbell_Squat Overhead_Squat Plie_Dumbbell_Squat Power_Jerk Power_Snatch_from_Blocks
      Quick_Leap Reverse_Band_Box_Squat Reverse_Band_Power_Squat Rickshaw_Deadlift Rocket_Jump Rope_Jumping Rowing_Stationary
      Sandbag_Load Scissors_Jump Side_Hop-Sprint Side_Standing_Long_Jump Side_to_Side_Box_Shuffle Single-Leg_High_Box_Squat
      Single-Leg_Hop_Progression Single-Leg_Lateral_Hop Single-Leg_Stride_Jump Single_Leg_Butt_Kick Single_Leg_Push-off
      Sit_Squats Skating Sled_Drag_-_Harness Sled_Push Smith_Machine_Leg_Press Smith_Machine_Pistol_Squat Smith_Machine_Squat
      Smith_Single-Leg_Split_Squat Snatch Snatch_Balance Snatch_from_Blocks Speed_Box_Squat Speed_Squats Split_Clean
      Split_Jerk Split_Jump Split_Squat_with_Dumbbells Squat_Jerk Squat_with_Bands Squat_with_Chains Squat_with_Plate_Movers
      Squats_-_With_Bands Stairmaster Standing_Long_Jump Star_Jump Step_Mill Stride_Jump_Crossover Suspended_Split_Squat
      Tire_Flip Trap_Bar_Deadlift Walking_Treadmill Weighted_Jump_Squat Weighted_Squat
      Wide_Stance_Barbell_Squat Yoke_Walk Zercher_Squats extra-burpee extra-wall-ball extra-thruster-barra
      extra-thruster-halteres extra-hang-power-clean`) },
  { k: 'quad-alongamento', g: 'quadriceps', r: { 'reto-femoral': 1, vastos: 0.5 },
    pq: 'Dobrar o joelho com o quadril esticado para trás alonga mais o reto femoral, que cruza o quadril e o joelho.',
    ids: ids(`All_Fours_Quad_Stretch Intermediate_Hip_Flexor_and_Quad_Stretch Kneeling_Hip_Flexor Standing_Hip_Flexors
      Lying_Prone_Quadriceps On-Your-Back_Quad_Stretch On_Your_Side_Quad_Stretch Quad_Stretch Standing_Elevated_Quad_Stretch
      One_Half_Locust Looking_At_Ceiling`) },
  { k: 'quad-geral', g: 'quadriceps', r: null,
    ids: ids('Quadriceps-SMR Iron_Crosses_stretch Rear_Leg_Raises') },
];
