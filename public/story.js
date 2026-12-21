// Chapter 1 as data. Every text is [English, Polish].
export const T = {
  story: ['Story', 'Fabuła'], cont: ['Continue', 'Kontynuuj'], options: ['Options', 'Opcje'], controls: ['Controls', 'Sterowanie'], credits: ['Credits', 'Twórcy'], back: ['Back', 'Wróć'], resume: ['Resume', 'Wróć do gry'], menu: ['Main menu', 'Menu główne'], paused: ['Paused', 'Pauza'],
  storyD: ['Your grandparents, one from Radom and one from Opoczno, have handed you their closed milk bar in Powiśle. Chapter 1 takes you there from Warszawa Centralna.', 'Dziadek z Radomia i babcia z Opoczna oddają ci swój zamknięty bar mleczny na Powiślu. Rozdział 1 prowadzi tam z Warszawy Centralnej.'],
  contD: ['Go on from your last objective.', 'Wróć do ostatniego zadania.'],
  skip: ['Skip', 'Pomiń'], loading: ['Building Warsaw', 'Budujemy Warszawę'], lang: ['Language', 'Język'], quality: ['Graphics', 'Grafika'], low: ['Low', 'Niska'], mid: ['Medium', 'Średnia'], high: ['High', 'Wysoka'], sens: ['Mouse speed', 'Szybkość myszy'],
  close: ['Close', 'Zamknij'], walk: ['Walk', 'Idź'], run: ['Run', 'Biegnij'], look: ['Look around', 'Rozejrzyj się'], use: ['Talk, read, use', 'Rozmawiaj, czytaj, użyj'], ride: ['Get on or off the scooter', 'Wsiądź na hulajnogę lub zsiądź'], jump: ['Jump', 'Skok'], pause: ['Pause', 'Pauza'],
  hWalk: ['Walk with W A S D. The mouse looks around.', 'Chodzisz klawiszami W A S D. Myszą się rozglądasz.'], hRun: ['Hold Shift to run.', 'Przytrzymaj Shift, żeby biec.'], hScoot: ['Press F for your scooter. Press it again to get off.', 'Naciśnij F, żeby wsiąść na hulajnogę. Naciśnij jeszcze raz, żeby zsiąść.'],
  chapter: ['Chapter 1', 'Rozdział 1'], chapterT: ['The keys to the bar', 'Klucze do baru'], done: ['Chapter 1 complete', 'Koniec rozdziału 1'],
  doneD: ['The lights are on, but the recipe book is gone, both the Radom half and the Opoczno half. Chapter 2 will lead to the Old Town. Until then, the city is yours to explore.', 'Światło już się pali, ale zniknął zeszyt z przepisami, i radomska połowa, i opoczyńska. Rozdział 2 zaprowadzi cię na Stare Miasto. Do tego czasu możesz zwiedzać miasto.'],
  roam: ['Explore the city', 'Zwiedzaj miasto'], tripped: ['The fuse blows. Read the note and start again.', 'Wybiło korki. Przeczytaj kartkę i zacznij od nowa.'], pc: ['This version needs a keyboard and a mouse.', 'Ta wersja wymaga klawiatury i myszy.'], error: ['The city could not be loaded. Reload the page to try again.', 'Nie udało się wczytać miasta. Odśwież stronę, aby spróbować ponownie.'],
};
export const PLACES = { start: [-705, 905], halina: [392, 520], bar: [654, -45] };

export const LETTER = [
  ['A letter from Grandpa Staszek', 'List od dziadka Staszka'],
  ['My dear,\n\nI am from Radom and your grandmother is from Opoczno. We met at a dance in Przysucha, because it was halfway. When your parents moved to Warsaw, we came after them and opened a milk bar, so that somebody would feed them.\n\nNow it is yours. Mrs Halina has the keys. She sells flowers near Nowy Świat and knows everything, so be polite.\n\nDo not look for us. We are at the sanatorium in Ciechocinek, and Hela is winning at bridge.\n\nGrandpa Staszek',
    'Kochanie,\n\nja jestem z Radomia, a babcia z Opoczna. Poznaliśmy się na zabawie w Przysusze, bo to w połowie drogi. Kiedy twoi rodzice przenieśli się do Warszawy, pojechaliśmy za nimi i otworzyliśmy bar mleczny, żeby ktoś ich karmił.\n\nTeraz jest twój. Klucze ma pani Halina. Sprzedaje kwiaty przy Nowym Świecie i wie wszystko, więc bądź uprzejmie.\n\nNie szukaj nas. Jesteśmy w sanatorium w Ciechocinku i Hela wygrywa w brydża.\n\nDziadek Staszek'],
];
export const NOTE = [
  ['The note on the counter', 'Kartka na ladzie'],
  ['Staszek did the wiring himself, the Radom way, so nobody else understands it. Switch it on in this order:\n\n1. The fridge first, because milk does not wait.\n2. Then the stove.\n3. Then the lights inside.\n4. The neon last. It likes to make an entrance.\n\nThe striped tablecloths are from my mother in Opoczno. Do not put hot pots on them.\n\nGrandma Hela',
    'Staszek sam kładł instalację, po radomsku, więc nikt inny jej nie rozumie. Włączaj w tej kolejności:\n\n1. Najpierw lodówka, bo mleko nie czeka.\n2. Potem kuchenka.\n3. Potem światło na sali.\n4. Neon na końcu. Lubi mieć wejście.\n\nObrusy w pasy są od mojej mamy z Opoczna. Nie stawiaj na nich gorących garnków.\n\nBabcia Hela'],
];
export const SWITCHES = [['Neon', 'Neon'], ['Stove', 'Kuchenka'], ['Fridge', 'Lodówka'], ['Lights', 'Światło']], ORDER = [2, 1, 3, 0];

export const HALINA = [
  ['Mrs Halina', ['Staszek’s nose and Hela’s stubborn look. You must be here for the keys.', 'Nos po Staszku, upór po Heli. Pewnie po klucze?']],
  ['Mrs Halina', ['Those two argued about soup for forty years. Radom or Opoczno. The whole street took sides.', 'Czterdzieści lat kłócili się o zupę. Radomska czy opoczyńska. Cała ulica była podzielona.']],
  ['Mrs Halina', ['Here. The big one is for the door, the small one is for show.', 'Proszę. Duży jest do drzwi, mały dla ozdoby.']],
  ['Mrs Halina', ['Go down the slope towards the river. And eat something, you look like a tourist.', 'Idź w dół skarpy, w stronę Wisły. I zjedz coś, wyglądasz jak turysta.']],
];

// say: the objective; more: the line under it; to: a place on the map; do: what the key does there
export const STEPS = [
  { id: 'letter', say: ['Read Grandpa’s letter', 'Przeczytaj list od dziadka'], more: ['Press E', 'Naciśnij E'], any: 'letter' },
  { id: 'keys', say: ['Get the keys from Mrs Halina', 'Odbierz klucze od pani Haliny'], more: ['Her flower stall is near Nowy Świat', 'Jej stragan z kwiatami jest przy Nowym Świecie'], to: 'halina', r: 3.4, key: ['Talk to Mrs Halina', 'Porozmawiaj z panią Haliną'], does: 'halina' },
  { id: 'bar', say: ['Go to the milk bar', 'Idź do baru mlecznego'], more: ['Down the slope in Powiśle', 'W dół skarpy, na Powiśle'], to: 'bar', r: 3.2, key: ['Unlock the door', 'Otwórz drzwi'], does: 'enter' },
  { id: 'note', say: ['Read the note on the counter', 'Przeczytaj kartkę na ladzie'], room: 'note', r: 1.9, key: ['Read the note', 'Przeczytaj kartkę'], does: 'note' },
  { id: 'power', say: ['Switch the power on', 'Włącz prąd'], more: ['The switchboard is on the wall to the right', 'Tablica jest na ścianie po prawej'], room: 'board', r: 1.9, key: ['Open the switchboard', 'Otwórz tablicę'], does: 'board' },
  { id: 'free', say: ['Explore Warsaw', 'Zwiedzaj Warszawę'], more: ['Chapter 2 is not built yet', 'Rozdział 2 jeszcze nie powstał'], free: true },
];

export const CREDITS = [
  [['Map and buildings', 'Mapa i budynki'], '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL), with Microsoft and Esri Community Maps building data, through <a href="https://overturemaps.org/" target="_blank" rel="noopener">Overture Maps Foundation</a>'],
  [['Terrain', 'Teren'], '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a> (Mapzen, Tilezen). Produced using Copernicus data and information funded by the European Union, EU-DEM layers'],
  [['People', 'Postacie'], '<a href="https://github.com/microsoft/Microsoft-Rocketbox" target="_blank" rel="noopener">Microsoft Rocketbox</a> (<a href="./models/LICENSE-rocketbox.txt" target="_blank">MIT</a>)'],
  [['Software', 'Oprogramowanie'], '<a href="https://threejs.org/" target="_blank" rel="noopener">three.js</a> (<a href="./lib/LICENSE.txt" target="_blank">MIT</a>)'],
  [['Font', 'Krój pisma'], '<a href="https://fonts.google.com/specimen/Barlow" target="_blank" rel="noopener">Barlow</a> (SIL OFL 1.1)'],
  [['Inspired by', 'Inspiracja'], '<a href="https://ruhrside.com/" target="_blank" rel="noopener">Ruhrside</a> by Felix Rieseberg. This game is not connected to it and uses none of its code.'],
];
