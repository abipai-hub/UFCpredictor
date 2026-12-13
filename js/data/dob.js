/* =====================================================================
   UFC Predictor — точные даты рождения
   Источник: ufcstats.com (профили бойцов, сверка 12 дек 2026). Возраст на
   ufc.com расходится с ними не больше чем на год (ufc.com обновляет возраст
   с задержкой). Где расхождение было больше, дата сверена по ESPN, Tapology
   и Википедии; для Этина Юинга ufcstats даёт 1996 год, а ESPN, Sofascore и
   ufc.com — 16.02.1998, взята последняя.
   Возраст считается от даты (engine.age), год рождения выравнивается.
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  UFC.DOB = {
    'alexandre-pantoja': '1990-04-16', 'tatsuro-taira': '2000-01-27', 'brandon-royval': '1992-08-16', 'joshua-van': '2001-10-10',
    'manel-kape': '1993-11-14', 'petr-yan': '1993-02-11', 'umar-nurmagomedov': '1996-01-03', 'merab-dvalishvili': '1991-01-10',
    'alexander-volkanovski': '1988-09-29', 'cory-sandhagen': '1992-04-20', 'diego-lopes': '1994-12-30', 'movsar-evloev': '1994-02-11',
    'max-holloway': '1991-12-04', 'jean-silva': '1996-12-13', 'ilia-topuria': '1997-01-21', 'arman-tsarukyan': '1996-10-11',
    'charles-oliveira': '1989-10-17', 'justin-gaethje': '1988-11-14', 'paddy-pimblett': '1995-01-03', 'islam-makhachev': '1991-10-27',
    'mauricio-ruffy': '1996-06-17', 'belal-muhammad': '1988-07-09', 'jack-della-maddalena': '1996-09-10', 'ian-machado-garry': '1997-11-17',
    'shavkat-rakhmonov': '1994-10-23', 'michael-morales': '1999-06-24', 'khamzat-chimaev': '1994-05-01', 'dricus-du-plessis': '1994-01-14',
    'nassourdine-imavov': '1996-03-01', 'sean-strickland': '1991-02-27', 'caio-borralho': '1993-01-16', 'paulo-costa': '1991-04-21',
    'magomed-ankalaev': '1992-06-02', 'alex-pereira': '1987-07-07', 'carlos-ulberg': '1990-11-07', 'jiri-prochazka': '1992-10-14',
    'tom-aspinall': '1993-04-11', 'dominick-reyes': '1989-12-26', 'ciryl-gane': '1990-04-12', 'alexander-volkov': '1988-10-24',
    'sergei-pavlovich': '1992-05-13', 'curtis-blaydes': '1991-02-18', 'brandon-moreno': '1993-12-07', 'kai-kara-france': '1993-03-26',
    'mario-bautista': '1993-07-01', 'lerone-murphy': '1991-07-22', 'song-yadong': '1997-12-02', 'aljamain-sterling': '1989-07-31',
    'carlos-prates': '1993-08-17', 'mateusz-gamrot': '1990-12-11', 'renato-moicano': '1989-05-21', 'leon-edwards': '1991-08-25',
    'reinier-de-ridder': '1990-09-07', 'robert-whittaker': '1990-12-20', 'jamahal-hill': '1991-05-19', 'khalil-rountree': '1990-02-26',
    'jailton-almeida': '1991-06-26', 'loneer-kavanagh': '1999-06-09', 'kyoji-horiguchi': '1990-10-12', 'asu-almabayev': '1994-01-25',
    'tim-elliott': '1986-12-24', 'amir-albazi': '1993-10-27', 'ramazan-temirov': '1997-01-31', 'steve-erceg': '1995-07-27',
    'charles-johnson': '1991-01-10', 'tagir-ulanbekov': '1991-08-07', 'sumudaerji': '1996-01-20', 'payton-talbott': '1998-09-09',
    'aiemann-zahabi': '1987-11-19', 'david-martinez': '1998-08-03', 'marlon-vera': '1992-12-02', 'raul-rosas-jr': '2004-10-08',
    'marcus-mcghee': '1990-05-07', 'raoni-barcelos': '1987-05-01', 'deiveson-figueiredo': '1987-12-18', 'bryce-mitchell': '1994-10-04',
    'kevin-vallejos': '2001-12-08', 'youssef-zalal': '1996-09-04', 'arnold-allen': '1994-01-22', 'steve-garcia': '1992-05-22',
    'yair-rodriguez': '1992-10-06', 'aaron-pico': '1996-09-23', 'patricio-pitbull': '1987-07-07', 'pat-sabatini': '1990-11-09',
    'david-onama': '1994-06-07', 'benoit-saint-denis': '1995-12-18', 'josh-emmett': '1985-03-04', 'quillan-salkilld': '1999-12-28',
    'salahdine-parnasse': '1997-12-04', 'rafael-fiziev': '1993-03-05', 'tom-nolan': '2000-03-08', 'grant-dawson': '1994-02-20',
    'dan-hooker': '1990-02-13', 'gabriel-bonfim': '1997-08-20', 'sean-brady': '1992-11-23', 'kamaru-usman': '1987-05-11',
    'mike-malott': '1991-11-07', 'uros-medic': '1993-04-25', 'yaroslav-amosov': '1993-09-09', 'joaquin-buckley': '1994-04-27',
    'kevin-holland': '1992-11-05', 'daniel-rodriguez': '1986-12-31', 'joe-pyfer': '1996-09-17', 'brendan-allen': '1995-12-28',
    'gregory-rodrigues': '1992-02-17', 'anthony-hernandez': '1993-10-18', 'christian-leroy-duncan': '1995-07-24', 'israel-adesanya': '1989-07-22',
    'abus-magomedov': '1990-09-02', 'ikram-aliskerov': '1992-12-07', 'bo-nickal': '1996-01-14', 'roman-kopylov': '1992-05-04',
    'shara-magomedov': '1994-05-16', 'jared-cannonier': '1984-03-16', 'navajo-stirling': '1997-11-07', 'bogdan-guskov': '1992-09-12',
    'azamat-murzakanov': '1989-04-12', 'jan-blachowicz': '1983-02-24', 'abdul-rakhman-yakhyaev': '2001-01-03', 'josh-hokit': '1997-11-12',
    'alonzo-menifield': '1987-10-18', 'nikita-krylov': '1992-03-07', 'johnny-walker': '1992-03-30', 'vitor-petrino': '1997-08-28',
    'rizvan-kuniev': '1992-03-10', 'waldo-cortes-acosta': '1991-10-03', 'ante-delija': '1990-08-07', 'serghei-spivac': '1995-01-24',
    'valter-walker': '1997-12-14', 'tyrell-fortune': '1990-07-04', 'aleksandar-rakic': '1992-02-06', 'luke-riley': '1999-06-30',
    'derrick-lewis': '1985-02-07', 'gabriel-santos': '1996-11-28', 'mairon-santos': '2000-06-10', 'levan-chokheli': '1996-10-02',
    'islam-dulatov': '1998-08-02', 'akbar-abdullaev': '1997-09-21', 'magomed-tuchalov': '1999-12-30', 'uran-satybaldiev': '1994-08-10',
    'ivan-gnizditskiy': '1996-05-10', 'ion-cutelaba': '1993-12-14', 'abdul-hussein': '1997-08-02', 'hecher-sosa': '1995-08-25',
    'mateusz-rebecki': '1992-10-03', 'elves-brener': '1997-09-27', 'matthieu-duclos': '1995-04-04', 'modestino-rodrigues': '2003-10-09',
    'jafel-filho': '1993-05-05', 'bruno-silva': '1990-03-16', 'mahammadali-osmanli': '2004-08-05', 'pavel-andrusca': '2002-05-08',
    'junyong-park': '1991-02-27', 'marco-tulio': '1994-06-13', 'anvarbek-daniyalbekov': '1995-05-27', 'robert-bryczek': '1990-07-04',
    'damian-pinas': '2002-03-12', 'christopher-ewert': '1993-09-06', 'kyler-phillips': '1995-06-12', 'ethyn-ewing': '1998-02-16',
    'chase-hooper': '1999-09-13', 'chris-padilla': '1995-09-14', 'chris-gutierrez': '1991-04-22', 'cody-haddon': '1998-09-08',
    'lance-gibson-jr': '1995-02-02', 'jose-montanha': '1996-08-25', 'tanner-boser': '1991-08-02', 'michael-johnson': '1986-06-04',
    'marc-andre-barriault': '1990-02-18', 'tresean-gore': '1994-06-21', 'gable-steveson': '2000-05-31', 'terrance-chatman': '1997-05-05',
    'serhiy-sidey': '1996-07-04', 'louis-lee-scott': '2000-02-26', 'cam-nelson': '1998-07-28', 'sean-clancy-jr': '2002-11-25',
    'julien-leblanc': '1992-01-21', 'quentin-pasley': '2001-10-15', 'vlasto-cepo': '1995-01-25', 'jacqueline-cavalcanti': '1997-08-29',
    'michelle-montague': '1993-11-25', 'roque-conceicao': '1999-10-27', 'nilson-rojas': '1999-04-21', 'roberto-soldic': '1995-01-25',
    'chris-curtis': '1987-07-15', 'chidi-njokuani': '1988-12-31', 'ignacio-bahamondes': '1997-08-27', 'ryan-spann': '1991-08-24',
    'louie-sutherland': '1994-02-08', 'elisha-ellison': '1997-03-05', 'kennedy-nzechukwu': '1992-06-13', 'gilbert-urbina': '1996-04-05',
    'robert-valentin': '1995-03-31', 'alden-coria': '1998-04-24', 'michael-aljarouj': '1997-08-21', 'marquel-mederos': '1996-11-30',
    'magomed-zaynukov': '1995-01-02', 'diego-ferreira': '1985-01-18', 'piero-guaylupo': '2004-10-29', 'john-garza': '2002-10-30',
    'toshiomi-kazama': '1997-05-15', 'steven-asplund': '1998-07-16', 'gokhan-saricam': '1991-02-28', 'sam-hughes': '1992-06-28',
    'karolina-kowalkiewicz': '1985-10-15', 'daniil-donchenko': '2001-08-04', 'neil-magny': '1987-08-03', 'azamat-bekoev': '1995-12-30',
    'eric-mcconico': '1990-05-09', 'yadier-del-valle': '1996-07-29', 'ezra-elliot': '2000-05-18', 'trent-miller': '1995-10-31',
    'ramon-taveras': '1994-01-09', 'nick-klein': '1995-09-08', 'roman-puga': '1996-09-17', 'jamall-emmers': '1989-07-24',
    'ramiro-jimenez': '1999-01-16', 'anna-melisano': '1997-05-20', 'marina-spasic': '1994-07-11', 'christopher-alvidrez': '1996-12-27',
    'smilla-sundell': '2004-11-12', 'ty-miller': '2000-06-04', 'melissa-mullins': '1991-07-23', 'jonathan-micallef': '1999-03-05',
    'marwan-rahiki': '2002-05-10', 'sam-patterson': '1996-04-30', 'joosang-yoo': '1994-01-21', 'mitch-raposo': '1998-10-16',
    'joanderson-brito': '1995-02-11', 'kaan-ofli': '1993-06-19', 'marcos-degli': '2000-05-13', 'amanda-nunes': '1988-05-30',
    'kayla-harrison': '1990-07-02', 'brian-ortega': '1991-02-21', 'yousri-belgaroui': '1992-06-02', 'luis-gurule': '1993-11-16',
    'tatiana-suarez': '1990-12-19', 'bilal-hasan': '2001-07-16', 'virna-jandiroba': '1988-05-30', 'elijah-smith': '2002-09-05',
    'davey-grant': '1985-12-18', 'lucas-fernando': '1997-01-10', 'billy-elekana': '1995-05-28', 'nina-milosevic': '1996-08-08',
    'losene-keita': '1997-12-30', 'priscila-cachoeira': '1988-08-19', 'choi-doo-ho': '1991-04-10', 'sean-sharaf': '1993-07-11',
    'iwo-baraniewski': '1998-11-20', 'mackenzie-dern': '1993-03-24', 'gillian-robertson': '1995-05-17', 'jalin-turner': '1995-05-18',
    'kaue-fernandes': '1995-03-17', 'dustin-stoltzfus': '1991-11-15', 'esteban-ribovics': '1996-04-27', 'edson-barboza': '1986-01-21',
    'mansur-abdul-malik': '1997-10-07', 'christian-rodriguez': '1997-12-17', 'hyder-amil': '1990-05-28', 'murtazali-magomedov': '1999-08-26',
    'melsik-baghdasaryan': '1992-01-28', 'vinicius-oliveira': '1995-11-30', 'andre-fili': '1990-06-25', 'kyle-daukaus': '1993-02-27',
    'michael-chandler': '1986-04-24', 'fares-ziam': '1997-03-21', 'edmen-shahbazyan': '1997-11-20', 'santiago-luna': '2004-08-06',
    'junior-tafa': '1996-09-21', 'nate-landwehr': '1988-06-06', 'king-green': '1986-09-09', 'jeremy-stephens': '1986-05-25',
    'cub-swanson': '1983-11-02', 'alexa-grasso': '1993-08-09', 'maycee-barber': '1998-05-18', 'michael-chiesa': '1987-12-07',
    'niko-price': '1989-09-29', 'lerryan-douglas': '1995-04-27', 'julian-erosa': '1989-07-31', 'daniel-zellhuber': '1999-07-07',
    'edgar-chairez': '1996-01-27', 'felipe-bunes': '1989-10-29', 'imanol-rodriguez': '1999-11-15', 'kevin-borjas': '1997-12-06',
    'angel-pacheco': '1992-01-13', 'tallison-teixeira': '1999-12-07', 'natalia-silva': '1997-02-03', 'jamie-mullarkey': '1994-08-17',
    'tai-tuivasa': '1993-03-16', 'rose-namajunas': '1992-06-29', 'henry-cejudo': '1987-02-09', 'zhang-weili': '1989-08-13',
    'valentina-shevchenko': '1988-03-07', 'michael-page': '1987-04-07', 'kai-asakura': '1993-10-31', 'beneil-dariush': '1989-05-06',
    'geoff-neal': '1990-08-28', 'jared-gordon': '1988-09-06', 'felipe-lima': '1998-05-07', 'john-yannis': '1994-07-07',
    'malcolm-wellmaker': '1994-06-04', 'shanelle-dyer': '2001-04-23', 'carlos-vera': '1987-11-05', 'jovan-leka': '2002-03-15',
    'cody-garbrandt': '1991-07-07', 'angela-hill': '1985-01-12', 'thomas-petersen': '1995-03-30', 'taner-trembley': '1994-12-28',
    'manolo-zecchini': '1996-10-22', 'alex-perez': '1992-03-21', 'sean-king-iii': '2003-10-17', 'ryan-loder': '1991-06-05',
    'ollie-schmid': '2000-12-28', 'cezary-oleksiejczuk': '2000-01-06', 'sean-omalley': '1994-10-24',
    'jorge-masvidal': '1984-11-12', 'mike-perry': '1991-09-15'
  };
  (UFC.FIGHTERS || []).forEach((f) => {
    const d = UFC.DOB[f.id];
    if (!d) return;
    f.dob = d;
    f.born = +d.slice(0, 4);
  });
})();
