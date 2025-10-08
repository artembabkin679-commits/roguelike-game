// ====== Настройки ======
const MAP_W = 40, MAP_H = 24;
const ROOM_MIN = 3, ROOM_MAX = 8;
const ROOM_COUNT_MIN = 5, ROOM_COUNT_MAX = 10;
const V_CORRIDORS_MIN = 3, V_CORRIDORS_MAX = 5;
const H_CORRIDORS_MIN = 3, H_CORRIDORS_MAX = 5;
const SWORD_COUNT = 2, POTION_COUNT = 10, ENEMY_COUNT = 10;

// ====== Состояние ======
let map = []; 
let items = {}; 
let enemies = {}; 
let hero = {x:0,y:0,hp:100,maxhp:100,attack:10};
let enemyIdCounter = 1;

// Новая глобальная переменная: центры комнат (поможет при соединении и размещении героя)
let roomsCenters = [];

const $field = $('.field');

// ====== Утилиты ======
function idx(x,y){ return y*MAP_W + x; }
function inBounds(x,y){ return x>=0 && x<MAP_W && y>=0 && y<MAP_H }

function randInt(a,b){ return Math.floor(Math.random()*(b-a+1))+a }

// Функция, создающая L-образный коридор между двумя точками
function carveCorridor(x1,y1,x2,y2){
  if(randInt(0,1)===0){
    let x = x1;
    while(x !== x2){
      map[idx(x,y1)] = 'floor';
      x += (x2 > x) ? 1 : -1;
    }
    let y = y1;
    while(y !== y2){
      map[idx(x2,y)] = 'floor';
      y += (y2 > y) ? 1 : -1;
    }
  } else {
    let y = y1;
    while(y !== y2){
      map[idx(x1,y)] = 'floor';
      y += (y2 > y) ? 1 : -1;
    }
    let x = x1;
    while(x !== x2){
      map[idx(x,y2)] = 'floor';
      x += (x2 > x) ? 1 : -1;
    }
  }
}

// ====== Генерация карты ======
function newMap(){
  // инициализация всех стен
  map = new Array(MAP_W*MAP_H).fill('wall');

  // коридоры во всю ширину/высоту
  const vCount = randInt(V_CORRIDORS_MIN, V_CORRIDORS_MAX);
  const hCount = randInt(H_CORRIDORS_MIN, H_CORRIDORS_MAX);
  for(let i=0;i<vCount;i++){
    const x = randInt(1, MAP_W-2);
    for(let y=0;y<MAP_H;y++) map[idx(x,y)]='floor';
  }
  for(let i=0;i<hCount;i++){
    const y = randInt(1, MAP_H-2);
    for(let x=0;x<MAP_W;x++) map[idx(x,y)]='floor';
  }

  // случайные комнаты
  const roomCount = randInt(ROOM_COUNT_MIN, ROOM_COUNT_MAX);
  let attempts = 0;

  // очистим centers
  roomsCenters = [];

  for(let r=0;r<roomCount && attempts<500;r++){
    attempts++;
    const rw = randInt(ROOM_MIN, ROOM_MAX);
    const rh = randInt(ROOM_MIN, ROOM_MAX);
    const x = randInt(1, MAP_W-rw-1);
    const y = randInt(1, MAP_H-rh-1);
    
    // нарисуем комнату (пол)
    for(let yy=y;yy<y+rh;yy++) for(let xx=x;xx<x+rw;xx++) map[idx(xx,yy)]='floor';

    // запомним центр комнаты
    const cx = Math.floor(x + rw/2);
    const cy = Math.floor(y + rh/2);
    roomsCenters.push({x:cx, y:cy});
  }

  // Соединяем комнаты коридорами так, чтобы все они были достижимы
  if(roomsCenters.length>1){
    for(let i=1;i<roomsCenters.length;i++){
      const a = roomsCenters[i];
      let nearestIndex = 0;
      let nearestDist = Math.abs(a.x - roomsCenters[0].x) + Math.abs(a.y - roomsCenters[0].y);
      for(let j=1;j<i;j++){
        const d = Math.abs(a.x - roomsCenters[j].x) + Math.abs(a.y - roomsCenters[j].y);
        if(d < nearestDist){ nearestDist = d; nearestIndex = j; }
      }
      const b = roomsCenters[nearestIndex];
      carveCorridor(a.x, a.y, b.x, b.y);
    }
  }

  // Очистим объекты
  items = {};
  enemies = {};
  enemyIdCounter = 1;

  // размещаем предметы, героя, врагов
  placeRandomMultiple('sword', SWORD_COUNT);
  placeRandomMultiple('potion', POTION_COUNT);
  placeHeroRandom();
  placeEnemies(ENEMY_COUNT);

  render();
}

// ====== Размещение ======
function placeRandomMultiple(type, count){
  let placed=0, attempts=0;
  while(placed<count && attempts<2000){
    attempts++;
    const x=randInt(0,MAP_W-1), y=randInt(0,MAP_H-1);
    if(map[idx(x,y)]!=='floor') continue;
    const k = idx(x,y);
    if(items[k] || (hero.x===x && hero.y===y) ) continue;
    
    if(Object.values(enemies).some(e=>e.x===x && e.y===y)) continue;
    items[k] = {type}; placed++;
  }
}

// Если есть комнаты, ставим героя в центре случайной комнаты.
function placeHeroRandom(){
  if(roomsCenters && roomsCenters.length>0){
    const c = roomsCenters[randInt(0, roomsCenters.length-1)];
    hero.x = c.x; hero.y = c.y;
    return;
  }
  for(let i=0;i<10000;i++){
    const x=randInt(0,MAP_W-1), y=randInt(0,MAP_H-1);
    if(map[idx(x,y)]==='floor') { hero.x=x; hero.y=y; return; }
  }
}

function placeEnemies(n){
  let placed=0, attempts=0;
  while(placed<n && attempts<5000){
    attempts++;
    const x=randInt(0,MAP_W-1), y=randInt(0,MAP_H-1);
    if(map[idx(x,y)]!=='floor') continue;
    if(x===hero.x && y===hero.y) continue;
    const k = idx(x,y);
    if(items[k]) continue;
    if(Object.values(enemies).some(e=>e.x===x && e.y===y)) continue;
    const id = enemyIdCounter++;
    enemies[id] = {id,x,y,hp:20,maxhp:20,attack:6};
    placed++;
  }
}

// ====== Рендеринг ======
function render(){
  $field.empty();
  for(let y=0;y<MAP_H;y++){
    for(let x=0;x<MAP_W;x++){
      const $t = $('<div>').addClass('tile');
      const key = idx(x,y);
      const $img = $('<div>').addClass('img');
      if(map[key]==='wall'){
        $img.css('background-image','url("tile-W.png")');
      } else {
        
        $img.css('background-image','url("tile-.png")');
      }

      // предметы
      if(items[key]){
        if(items[key].type==='potion') $img.css('background-image','url("tile-HP.png")');
        if(items[key].type==='sword') $img.css('background-image','url("tile-SW.png")');
      }

      
      if(hero.x===x && hero.y===y){
        $img.css('background-image','url("tile-P.png")');
      }

      
      const enemyHere = Object.values(enemies).find(e=>e.x===x && e.y===y);
      if(enemyHere){
        $img.css('background-image','url("tile-E.png")');
      }

      $t.append($img);

      
      if(hero.x===x && hero.y===y){
        const $h = $('<div>').addClass('health').css('width', Math.max(0,(hero.hp/hero.maxhp*100))+'%');
        $t.append($h);
      } else if(enemyHere){
        const $h = $('<div>').addClass('health').css('width', Math.max(0,(enemyHere.hp/enemyHere.maxhp*100))+'%');
        $t.append($h);
      }

      $field.append($t);
    }
  }

  // Обновляем интерфейс при подборе предметов
  $('#hero-hp').text(hero.hp);
  $('#hero-maxhp').text(hero.maxhp);
  $('#hero-attack').text(hero.attack);
}

// ====== Логика игры ======
function tryMoveHero(dx,dy){
  const nx = hero.x + dx, ny = hero.y + dy;
  if(!inBounds(nx,ny)) return;
  if(map[idx(nx,ny)]!=='floor') return; // Упирается в стену
  
  const enemy = Object.values(enemies).find(e=>e.x===nx && e.y===ny);
  if(enemy){
    attackEnemy(enemy.id, hero.attack);
    
    enemiesAct();
    render();
    return;
  }
  // движение
  hero.x = nx; hero.y = ny;
  
  const k = idx(nx,ny);
  if(items[k]){
    if(items[k].type==='potion'){
      hero.hp = Math.min(hero.maxhp, hero.hp + 25);
    } else if(items[k].type==='sword'){
      hero.attack += 6;
    }
    delete items[k];
  }
  
  enemiesAct();
  render();
}

function attackEnemy(id, dmg){
  const e = enemies[id]; if(!e) return;
  e.hp -= dmg;
  if(e.hp<=0){ delete enemies[id]; }
}

function heroAttackAdjacent(){
  const adj = neighbors(hero.x, hero.y);
  let attacked=false;
  for(const p of adj){
    const enemy = Object.values(enemies).find(e=>e.x===p.x && e.y===p.y);
    if(enemy){ attackEnemy(enemy.id, hero.attack); attacked=true; }
  }
  if(attacked){ enemiesAct(); render(); }
}

function neighbors(x,y){ return [{x:x-1,y},{x:x+1,y},{x,y:y-1},{x,y:y+1}].filter(p=>inBounds(p.x,p.y)); }

function enemiesAct(){
  // Каждый враг либо атакует, если находится рядом, либо двигается случайным образом
  const enemyList = Object.values(enemies);
  for(const e of enemyList){
  
    if(!enemies[e.id]) continue;
    const dist = Math.abs(e.x-hero.x)+Math.abs(e.y-hero.y);
    if(dist===1){
      // Атака героя
      hero.hp -= e.attack;
      if(hero.hp<=0){ hero.hp=0; alert('Вы погибли. Нажмите "Новая карта" чтобы попробовать снова.'); break; }
      continue; 
    }
    
    const choice = randInt(0,3); 
    let dx=0,dy=0;
    if(choice===1) dx = randInt(-1,1); else if(choice===2) dy = randInt(-1,1); else if(choice===3){ dx = randInt(-1,1); dy = randInt(-1,1); }
    const nx = e.x + dx, ny = e.y + dy;
    if(!inBounds(nx,ny)) continue;
    if(map[idx(nx,ny)]!=='floor') continue;
    
    if(nx===hero.x && ny===hero.y) continue;
    if(Object.values(enemies).some(oe=>oe.x===nx && oe.y===ny)) continue;
    
    e.x = nx; e.y = ny;
  }
}

// ====== Передвижение ======
$(document).on('keydown', function(e){
  if(e.key==='w' || e.key==='W' || e.key==='ц' || e.key==='Ц' || e.key==='ArrowUp') { tryMoveHero(0,-1); e.preventDefault(); }
  else if(e.key==='s' || e.key==='S' || e.key==='ы' || e.key==='Ы' || e.key==='ArrowDown') { tryMoveHero(0,1); e.preventDefault(); }
  else if(e.key==='a' || e.key==='A' || e.key==='ф' || e.key==='Ф' || e.key==='ArrowLeft') { tryMoveHero(-1,0); e.preventDefault(); }
  else if(e.key==='d' || e.key==='D' || e.key==='в' || e.key==='В' || e.key==='ArrowRight') { tryMoveHero(1,0); e.preventDefault(); }
  else if(e.key===' '){ heroAttackAdjacent(); e.preventDefault(); }
});

$('#newmap').on('click', newMap);

// ====== Старт ======
newMap();
