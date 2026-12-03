
const { init, GameLoop, Sprite, initKeys, keyPressed, collides } = kontra;
const { canvas } = init('gameCanvas');

initKeys();

// Estados
const STATE_MENU = 'MENU';
const STATE_PLAYING = 'PLAYING';
const STATE_CREDITS = 'CREDITS';
const STATE_GAME_OVER = 'GAME_OVER';

// Constantes
const TUX_WIDTH = 96;
const TUX_HEIGHT = 117;
const TUX_START_X = 100;
const TUX_START_Y = 550;
const VIDAS_INICIALES = 3;

const ANIMATION1_TIME = 0.2;
const ANIMATION2_TIME = 0.2;
const ANIMATION3_TIME = 0.3;

const ITEM_SIZE = 64;
const ITEM_START_Y = 0;

const BG_X = -40;
const BG_Y = 0;

const FLOOR_WIDTH = 768;
const FLOOR_HEIGHT = 128;
const FLOOR_X = 0;
const FLOOR_Y = 650;

const ASSETS_PATH = 'assets/';
const IMGS_PATH = 'img/';
const GAME_FONT = '"Press Start 2P", monospace';

const FOOD_ASSETS = ['burger.png', 'crab.png', 'Pizza.png', 'shrimp.png'];
const POISON_ASSETS = ['bug.png', 'virus.png', 'windows.png'];
const BOOST_ASSETS = ['soda.png', 'shield.png'];
const STAR_ASSET = ['star.png'];
const BOMB_ASSET = ['bomb.png'];

const TYPE_FOOD = 'FOOD';
const TYPE_POISON = 'POISON';
const TYPE_BOOST = 'BOOST';
const TYPE_STAR = 'STAR';
const TYPE_BOMB = 'BOMB';

const FOOD_PERCENT = 0.45;
const BOOST_PERCENT = 0.025;
const STAR_PERCENT = 0.01;
const BOMB_PERCENT = 0.03;

const SPEED_INCREMENT = 18;
const SPEED_INTERVAL = 10;

const BASE_SPAWN_INTERVAL = 2;
const MIN_SPAWN_INTERVAL = 0.8;
const SPAWN_INTERVAL_DECREASE = 0.12;

const MAX_ITEMS_PER_SPAWN = 3;
const MAX_OBJECT_SPEED = 360;

const HAZARD_HITBOX_WIDTH = 0.7;
const HAZARD_HITBOX_HEIGHT = 0.4;
const HAZARD_MIN_OVERLAP = 16;

// Variables
let gameState = STATE_MENU;

let TUX_SPEED = 480;
let VIDAS = VIDAS_INICIALES;
let OBJECT_SPEED = 128;
let POINTS = 0;

let PIZZA_POINTS = 25;
let BURGER_POINTS = 30;
let SHRIMP_POINTS = 5;
let CRAB_POINTS = 15;
let SODA_POINTS = 20;

let spawnTimer = 0;
let gameOver = false;

// Componentes
let player;
let background;
let floor;
let tuxImages;
let menuImage;
let gameoverImage;

let eatingAnimation = null;
let damageAnimation = null;

let difficultyTimer = 0;
let nivel = 1;

const itemImages = {};
const fallingObjects = [];

// Carga de recursos
function loadImage(fileName, ruta = ASSETS_PATH) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);

    image.onerror = () => reject(
      new Error(`No se pudo cargar la imagen: ${ruta}${fileName}`)
    );

    image.src = ruta + fileName;
  });
}

async function loadItemImages() {
  const allAssets = FOOD_ASSETS.concat(
    POISON_ASSETS,
    BOOST_ASSETS,
    STAR_ASSET,
    BOMB_ASSET
  );

  for (const asset of allAssets) {
    itemImages[asset] = await loadImage(asset);
  }
}

// Creación de sprites
function createPlayer(image) {
  return Sprite({
    x: TUX_START_X,
    y: TUX_START_Y,
    width: TUX_WIDTH,
    height: TUX_HEIGHT,
    image
  });
}

function createBackground(image) {
  return Sprite({
    x: BG_X,
    y: BG_Y,
    image
  });
}

function createFloor(image) {
  return Sprite({
    x: FLOOR_X,
    y: FLOOR_Y,
    width: FLOOR_WIDTH,
    height: FLOOR_HEIGHT,
    image
  });
}

function createFallingObject(type, asset) {
  return Sprite({
    x: Math.random() * (canvas.width - ITEM_SIZE),
    y: ITEM_START_Y,
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    image: itemImages[asset],
    type,
    asset
  });
}

// Lógica del jugador
function movePlayer(dt) {
  if (keyPressed('arrowleft') || keyPressed('a')) {
    player.x -= TUX_SPEED * dt;
  }

  if (keyPressed('arrowright') || keyPressed('d')) {
    player.x += TUX_SPEED * dt;
  }
}

function limits() {
  const rightLimit = canvas.width - player.width;

  if (player.x < 0) {
    player.x = 0;
  }

  if (player.x > rightLimit) {
    player.x = rightLimit;
  }
}

function updatePlayer(dt) {
  movePlayer(dt);
  limits();
}

// Generación de objetos
function randomItemType() {
  const roll = Math.random();

  if (roll < FOOD_PERCENT) {
    return TYPE_FOOD;
  }

  if (roll < FOOD_PERCENT + BOOST_PERCENT) {
    return TYPE_BOOST;
  }

  if (roll < FOOD_PERCENT + BOOST_PERCENT + STAR_PERCENT) {
    return TYPE_STAR;
  }

  if (roll < FOOD_PERCENT + BOOST_PERCENT + STAR_PERCENT + BOMB_PERCENT) {
    return TYPE_BOMB;
  }

  return TYPE_POISON;
}

function randomAssetFor(type) {
  let assets;

  switch (type) {
    case TYPE_FOOD:
      assets = FOOD_ASSETS;
      break;

    case TYPE_BOOST:
      assets = BOOST_ASSETS;
      break;

    case TYPE_STAR:
      assets = STAR_ASSET;
      break;

    case TYPE_BOMB:
      assets = BOMB_ASSET;
      break;

    default:
      assets = POISON_ASSETS;
  }

  const index = Math.floor(Math.random() * assets.length);
  return assets[index];
}

function spawnFallingObject() {
  const type = randomItemType();
  const asset = randomAssetFor(type);

  fallingObjects.push(createFallingObject(type, asset));
}

function updateSpawner(dt) {
  spawnTimer += dt;

  const spawnInterval = Math.max(
    MIN_SPAWN_INTERVAL,
    BASE_SPAWN_INTERVAL - (nivel - 1) * SPAWN_INTERVAL_DECREASE
  );

  if (spawnTimer >= spawnInterval) {
    const itemsToSpawn = Math.min(
      MAX_ITEMS_PER_SPAWN,
      1 + Math.floor((nivel - 1) / 2)
    );

    for (let i = 0; i < itemsToSpawn; i += 1) {
      spawnFallingObject();
    }

    spawnTimer -= spawnInterval;
  }
}

// Dificultad
function updateDifficulty(dt) {
  difficultyTimer += dt;

  while (difficultyTimer >= SPEED_INTERVAL) {
    OBJECT_SPEED = Math.min(
      MAX_OBJECT_SPEED,
      OBJECT_SPEED + SPEED_INCREMENT
    );

    difficultyTimer -= SPEED_INTERVAL;
    nivel += 1;

    updateHud();
  }
}

// Clasificación de objetos
function isConsumable(item) {
  return item.type === TYPE_FOOD
    || item.type === TYPE_BOOST
    || item.type === TYPE_STAR;
}

function isHazard(item) {
  return item.type === TYPE_POISON
    || item.type === TYPE_BOMB;
}

// Efectos de consumibles
function applyItemEffect(item) {
  switch (item.asset) {
    case 'burger.png':
      POINTS += BURGER_POINTS;
      break;

    case 'crab.png':
      POINTS += CRAB_POINTS;
      break;

    case 'Pizza.png':
      POINTS += PIZZA_POINTS;
      break;

    case 'shrimp.png':
      POINTS += SHRIMP_POINTS;
      break;

    case 'soda.png':
      POINTS += SODA_POINTS;
      break;

    case 'shield.png':
      VIDAS += 1;
      break;

    case 'star.png':
      // Aquí puedes implementar la inmunidad temporal.
      break;
  }
}

// Efectos de peligros
function applyHazardEffect(item) {
  switch (item.type) {
    case TYPE_POISON:
      VIDAS -= 1;
      startDamageAnimation();
      break;

    case TYPE_BOMB:
      VIDAS -= 2;
      startDamageAnimation();
      break;
  }

  if (VIDAS <= 0) {
    VIDAS = 0;
    gameOver = true;
    gameState = STATE_GAME_OVER;
  }
}

// Animaciones de Tux
function startEatingAnimation() {
  eatingAnimation = {
    frame: 1,
    elapsed: 0
  };

  player.image = tuxImages.eat1;
}

function startDamageAnimation() {
  eatingAnimation = null;

  damageAnimation = {
    elapsed: 0
  };

  player.image = tuxImages.damage;
}

// Colisión especial con peligros
function hitsHazardUpperArea(item) {
  const hitboxWidth = player.width * HAZARD_HITBOX_WIDTH;

  const hitbox = {
    x: player.x + (player.width - hitboxWidth) / 2,
    y: player.y,
    width: hitboxWidth,
    height: player.height * HAZARD_HITBOX_HEIGHT
  };

  const overlapX = Math.min(
    hitbox.x + hitbox.width,
    item.x + item.width
  ) - Math.max(hitbox.x, item.x);

  const overlapY = Math.min(
    hitbox.y + hitbox.height,
    item.y + item.height
  ) - Math.max(hitbox.y, item.y);

  return overlapX >= HAZARD_MIN_OVERLAP
    && overlapY >= HAZARD_MIN_OVERLAP;
}

// Actualización de objetos
function updateFallingObjects(dt) {
  for (let i = fallingObjects.length - 1; i >= 0; i -= 1) {
    const item = fallingObjects[i];

    item.y += OBJECT_SPEED * dt;

    if (isConsumable(item) && collides(player, item)) {
      applyItemEffect(item);
      updateHud();

      fallingObjects.splice(i, 1);

      if (!damageAnimation) {
        startEatingAnimation();
      }

      continue;
    }

    if (isHazard(item) && hitsHazardUpperArea(item)) {
      fallingObjects.splice(i, 1);

      applyHazardEffect(item);
      updateHud();

      continue;
    }

    if (item.y > canvas.height) {
      fallingObjects.splice(i, 1);
    }
  }
}

function isConsumableAbovePlayer(item) {
  return isConsumable(item)
    && item.y + item.height <= player.y
    && item.x < player.x + player.width
    && item.x + item.width > player.x;
}

// Actualización de animaciones
function updatePlayerImage(dt) {
  if (damageAnimation) {
    damageAnimation.elapsed += dt;

    if (damageAnimation.elapsed >= ANIMATION3_TIME) {
      damageAnimation = null;
      player.image = tuxImages.idle;
    }

    return;
  }

  if (eatingAnimation) {
    eatingAnimation.elapsed += dt;

    if (
      eatingAnimation.frame === 1
      && eatingAnimation.elapsed >= ANIMATION1_TIME
    ) {
      eatingAnimation.frame = 2;
      eatingAnimation.elapsed = 0;
      player.image = tuxImages.eat2;
    } else if (
      eatingAnimation.frame === 2
      && eatingAnimation.elapsed >= ANIMATION2_TIME
    ) {
      eatingAnimation = null;
      player.image = tuxImages.idle;
    }

    return;
  }

  const itemAbovePlayer = fallingObjects.some(isConsumableAbovePlayer);

  player.image = itemAbovePlayer
    ? tuxImages.above
    : tuxImages.idle;
}

// HUD
function updateHud() {
  const hud = document.getElementById('hud');

  if (hud) {
    hud.textContent = `NIVEL: ${nivel} | VIDAS: ${VIDAS} | PUNTOS: ${POINTS}`;
  }
}

// Renderizado del juego
function renderFallingObjects() {
  fallingObjects.forEach((item) => item.render());
}

function renderPlaying() {
  background.render();
  floor.render();
  renderFallingObjects();
  player.render();
}

// Pantalla de inicio
function renderMenu() {
  const ctx = canvas.getContext('2d');

  ctx.drawImage(menuImage, 0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0525a2';
  ctx.fillRect((canvas.width/2)-150, 60, 300,40)
  ctx.fillStyle = '#f9ec00';
  ctx.font = `bold 36px ${GAME_FONT}`;
  ctx.fillText('TUX_DROP', canvas.width / 2, 100);

  ctx.fillStyle = '#ff0000';
  ctx.fillRect(canvas.width / 2 - 150, 150, 300, 50);
  ctx.fillStyle = '#fafafa';
  ctx.font = `bold 20px ${GAME_FONT}`;
  ctx.fillText('INICIAR', canvas.width / 2, 180);

  ctx.fillStyle = '#000000';
  ctx.fillRect(canvas.width / 2 - 150, 220, 300, 50);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 20px ${GAME_FONT}`;
  ctx.fillText('CREDITOS', canvas.width / 2, 250);
}

// Pantalla de créditos
function renderCredits() {
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#101820';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';

  ctx.font = `bold 36px ${GAME_FONT}`;
  ctx.fillText('CREDITOS', canvas.width / 2, 150);

  ctx.font = `16px ${GAME_FONT}`;
  ctx.fillText('Desarrollado por:', canvas.width / 2, 250);
  ctx.fillText('Kiran Isaac Hernández Flores', canvas.width / 2, 300);

  ctx.fillStyle = '#00ff88';
  ctx.font = `16px ${GAME_FONT}`;
  ctx.fillText('VOLVER', canvas.width / 2, 450);
}

// Pantalla de GAME OVER
function renderGameOver() {
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#101820';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';

  ctx.fillStyle = '#ff4444';
  ctx.font = `bold 40px ${GAME_FONT}`;
  ctx.fillText('GAME OVER', canvas.width / 2, 200);

  ctx.fillStyle = '#ffffff';
  ctx.font = `18px ${GAME_FONT}`;
  ctx.fillText(`PUNTOS: ${POINTS}`, canvas.width / 2, 280);

  ctx.fillStyle = '#00ff88';
  ctx.font = `bold 18px ${GAME_FONT}`;
  ctx.fillText('VOLVER AL MENU', canvas.width / 2, 400);

  ctx.drawImage(gameoverImage, (canvas.width/2) - 183, canvas.height - 250)
}

// Renderizado según estado
function renderGame() {
  const hud = document.getElementById('hud');

  if (hud) {
    hud.style.display = gameState === STATE_PLAYING ? 'block' : 'none';
  }

  switch (gameState) {
    case STATE_MENU:
      renderMenu();
      break;

    case STATE_PLAYING:
      renderPlaying();
      break;

    case STATE_CREDITS:
      renderCredits();
      break;

    case STATE_GAME_OVER:
      renderGameOver();
      break;
  }
}

// Reiniciar partida
function restartGame() {
  VIDAS = VIDAS_INICIALES;
  POINTS = 0;

  gameOver = false;

  OBJECT_SPEED = 128;
  spawnTimer = 0;
  difficultyTimer = 0;
  nivel = 1;

  player.x = TUX_START_X;
  player.y = TUX_START_Y;
  player.image = tuxImages.idle;

  fallingObjects.length = 0;

  eatingAnimation = null;
  damageAnimation = null;

  gameState = STATE_PLAYING;

  updateHud();
}

// Interacción con el menú
canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();

  const mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
  const mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);

  if (gameState === STATE_MENU) {
    const buttonLeft = canvas.width / 2 - 150;
    const buttonRight = canvas.width / 2 + 150;

    if (mouseX >= buttonLeft && mouseX <= buttonRight && mouseY >= 150 && mouseY <= 200) {
      restartGame();
    } else if (mouseX >= buttonLeft && mouseX <= buttonRight && mouseY >= 220 && mouseY <= 270) {
      gameState = STATE_CREDITS;
    }
  } else if (gameState === STATE_CREDITS) {
    if (mouseY >= 420 && mouseY <= 475) {
      gameState = STATE_MENU;
    }
  } else if (gameState === STATE_GAME_OVER) {
    if (mouseY >= 365 && mouseY <= 430) {
      gameState = STATE_MENU;
    }
  }
});

// GameLoop
const loop = GameLoop({
  update(dt) {
    if (gameState !== STATE_PLAYING) {
      return;
    }

    updatePlayer(dt);
    updateSpawner(dt);
    updateFallingObjects(dt);

    if (gameState !== STATE_PLAYING) {
      return;
    }

    updatePlayerImage(dt);
    updateDifficulty(dt);
  },

  render() {
    renderGame();
  }
});

// Inicio del juego
async function startGame() {
  await document.fonts.load(`16px ${GAME_FONT}`);
  menuImage = await loadImage('menu_bg.png', IMGS_PATH);
  gameoverImage = await loadImage('TUX_gameover.png');
  tuxImages = {
    idle: await loadImage('TUX_1.png'),
    above: await loadImage('TUX_2.png'),
    eat1: await loadImage('TUX_EAT1.png'),
    eat2: await loadImage('TUX_EAT2.png'),
    damage: await loadImage('TUX_DAMAGE.png')
  };

  const bgImage = await loadImage('game_bg.png');
  const floorImage = await loadImage('floor.jpg');

  await loadItemImages();

  player = createPlayer(tuxImages.idle);
  background = createBackground(bgImage);
  floor = createFloor(floorImage);

  updateHud();

  // El loop inicia una sola vez.
  // Las pantallas se controlan mediante gameState.
  loop.start();
}

startGame().catch((error) => {
  console.error('Error al iniciar el juego:', error);
});
