/* =====================================================================
   UFC Predictor — META-рейтинги ufc.com (блок «All Meta Rankings»)
   ---------------------------------------------------------------------
   Снимок со страницы ufc.com/rankings, обновление от 5 декабря 2026
   (после этого META не обновлялась; проверено 14 дек 2026).
   META — математическая модель UFC на данных боёв (не голосование
   журналистов): учитывает уровень соперников, способ победы и давность
   боя; старые бои теряют вес, долгий простой штрафуется.
   Сторонних копий META нет: единственный источник — ufc.com.

   divisions[DIV] = { champ: id, list: [[имя как на ufc.com, движение]] }
   движение: +N / −N — изменение места с прошлого обновления, 0 — без
   изменений, 'NR' — не был в рейтинге. Имя сопоставляется с ростером
   автоматически; бойцы вне ростера показываются без ссылки.
   ===================================================================== */
window.UFC = window.UFC || {};

UFC.META_RANKINGS = {
  source: 'https://www.ufc.com/rankings',
  updated: { ru: 'ufc.com, 5 декабря 2026', en: 'ufc.com, Dec 5, 2026' },
  about: {
    ru: 'META — математическая модель UFC на данных боёв, а не голосование медиа. Главное — кого ты победил, как и когда: старые бои теряют вес, долгий простой штрафуется, правила одинаковы для всех.',
    en: 'META is the UFC\'s mathematical model built on fight data, not a media vote. What matters most is who you beat, how and when: older fights lose weight, long layoffs are penalised, and the same rules apply to everyone.'
  },
  divisions: {
    FLW: { champ: 'joshua-van', list: [
      ['Manel Kape', 0], ['Alexandre Pantoja', 0], ['Brandon Royval', 0], ['Tatsuro Taira', 0], ["Lone'er Kavanagh", 0],
      ['Kyoji Horiguchi', 0], ['Amir Albazi', 0], ['Asu Almabayev', 0], ['Brandon Moreno', 0], ['Ramazan Temirov', 0],
      ['Sumudaerji', 0], ['Mitch Raposo', 0], ['Imanol Rodriguez', 0], ['Jafel Filho', 'NR'], ['Rei Tsuruya', -1]] },
    BW: { champ: 'petr-yan', list: [
      ['Merab Dvalishvili', 0], ['Song Yadong', 0], ["Sean O'Malley", 0], ['Mario Bautista', 0], ['Umar Nurmagomedov', 0],
      ['Cory Sandhagen', 0], ['David Martinez', 0], ['Raul Rosas Jr.', 0], ['Marcus McGhee', 0], ['Payton Talbott', 0],
      ['Montel Jackson', 0], ['Aiemann Zahabi', 0], ['Bryce Mitchell', 0], ['Marlon Vera', 0], ['Pavel Andrusca', 'NR']] },
    FW: { champ: 'alexander-volkanovski', list: [
      ['Movsar Evloev', 0], ['Diego Lopes', 0], ['Kevin Vallejos', 0], ['Lerone Murphy', 0], ['Jean Silva', 0],
      ['Aljamain Sterling', 0], ['Arnold Allen', 0], ['Pat Sabatini', 0], ['Youssef Zalal', 0], ['Aaron Pico', 0],
      ['Joanderson Brito', 0], ['Steve Garcia', 0], ['Jamall Emmers', 0], ['Patricio Pitbull', 0], ['Nathaniel Wood', 0]] },
    LW: { champ: 'justin-gaethje', list: [
      ['Ilia Topuria', 0], ['Arman Tsarukyan', 0], ['Charles Oliveira', 0], ['Max Holloway', 0], ['Paddy Pimblett', 0],
      ['Quillan Salkilld', 0], ['Tom Nolan', 0], ['Benoît Saint Denis', 0], ['Mateusz Gamrot', 0], ['Mauricio Ruffy', 0],
      ['Grant Dawson', 0], ['Tofiq Musayev', 0], ['Rafael Fiziev', 0], ['Renato Moicano', 0], ['Esteban Ribovics', 0]] },
    WW: { champ: 'islam-makhachev', list: [
      ['Carlos Prates', 0], ['Ian Machado Garry', 0], ['Michael Morales', 0], ['Jack Della Maddalena', 0], ['Sean Brady', 0],
      ['Gabriel Bonfim', 0], ['Belal Muhammad', 0], ['Mike Malott', 0], ['Uroš Medić', 0], ['Kevin Holland', 0],
      ['Leon Edwards', 0], ['Kamaru Usman', 0], ['Joaquin Buckley', 0], ['Jacobe Smith', 1], ['Yaroslav Amosov', -1]] },
    MW: { champ: 'sean-strickland', list: [
      ['Khamzat Chimaev', 0], ['Dricus Du Plessis', 0], ['Nassourdine Imavov', 0], ['Brendan Allen', 0], ['Caio Borralho', 0],
      ['Joe Pyfer', 0], ['Gregory Rodrigues', 0], ['Anthony Hernandez', 0], ['Ikram Aliskerov', 0], ['Roman Kopylov', 4],
      ['Abus Magomedov', -1], ['Christian Leroy Duncan', 0], ['Bo Nickal', 0], ['Israel Adesanya', -3], ['Shara Magomedov', 'NR']] },
    LHW: { champ: 'carlos-ulberg', list: [
      ['Alex Pereira', 0], ['Magomed Ankalaev', 0], ['Navajo Stirling', 0], ['Jiří Procházka', 0], ['Paulo Costa', 0],
      ['Dominick Reyes', 0], ['Khalil Rountree Jr.', 0], ['Reinier de Ridder', 0], ['Alonzo Menifield', 0], ['Bogdan Guskov', 0],
      ['Robert Whittaker', 0], ['Muhammad Saidov', 0], ['Abdul Rakhman Yakhyaev', 0], ['Azamat Murzakanov', 0], ['Modestas Bukauskas', 0]] },
    HW: { champ: 'ciryl-gane', list: [
      ['Tom Aspinall', 0], ['Alexander Volkov', 0], ['Alex Pereira', 0], ['Sergei Pavlovich', 0], ['Josh Hokit', 0],
      ['Rizvan Kuniev', 0], ['Curtis Blaydes', 0], ['Johnny Walker', 0], ['Vitor Petrino', 0], ['Mario Pinto', 0],
      ['Valter Walker', 0], ['Waldo Cortes Acosta', 0], ['Brando Peričić', 0], ['Serghei Spivac', 0], ['Tallison Teixeira', 0]] },
    WSW: { champ: 'mackenzie-dern', list: [
      ['Tatiana Suarez', 0], ['Zhang Weili', 0], ['Denise Gomes', 0], ['Gillian Robertson', 0], ['Fatima Kline', 0],
      ['Piera Rodriguez', 0], ['Iasmin Lucindo', 0], ['Alexia Thainara', 0], ['Loopy Godinez', 0], ['Mizuki', 1],
      ['Yan Xiaonan', -1], ['Tabatha Ricci', 0], ['Amanda Lemos', 0], ['Sam Hughes', 0], ['Talita Alencar', 0]] },
    WFLW: { champ: 'natalia-silva', list: [
      ['Valentina Shevchenko', 0], ['Alexa Grasso', 0], ['Jasmine Jasudavicius', 0], ['Manon Fiorot', 0], ['Erin Blanchfield', 0],
      ['Zhang Weili', 0], ['Rose Namajunas', 0], ['Wang Cong', 0], ['Maycee Barber', 0], ['Tracy Cortez', 0],
      ["Casey O'Neill", 0], ['Karine Silva', 0], ['Miranda Maverick', 0], ['Regina Tarin', 0], ['Carli Judice', 0]] },
    WBW: { champ: 'kayla-harrison', list: [
      ['Joselyne Edwards', 0], ['Ailin Perez', 0], ['Luana Santos', 0], ['Julianna Peña', 0], ['Bia Mesquita', 0],
      ['Jacqueline Cavalcanti', 0], ['Michelle Montague', 0], ['Yana Santos', 0], ['Chelsea Chandler', 0], ['Karol Rosa', 0],
      ['Alice Pereira', 0], ['Nora Cornolle', 0], ['Melissa Croden', 0], ['Nina Milošević', 0], ['Macy Chiasson', 0]] }
  }
};
