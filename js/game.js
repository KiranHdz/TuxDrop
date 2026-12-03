const { init, GameLoop, Sprite, SpriteSheet, initKeys, keyPressed, collides } = kontra;
const { canvas } = init('gameCanvas');
const ctx = canvas.getContext('2d');

initKeys();

// Estados
const STATE_MENU = 'MENU';
const STATE_PLAYING = 'PLAYING';
const STATE_CREDITS = 'CREDITS';
const STATE_GAME_OVER = 'GAME_OVER';

// Constantes
const TUX_WIDTH = 96;
const TUX_HEIGHT = 144;

const TUX_START_X = 100;
const TUX_START_Y = 510;

const VIDAS_INICIALES = 3;

const TUX_FRAME_WIDTH = 64;
const TUX_FRAME_HEIGHT = 96;
const TUX_FRAME_STEP = 64;

const EATING_ANIMATION_TIME = 0.4;
const DAMAGE_ANIMATION_TIME = 0.3;

const BASE_TUX_SPEED = 390;


const STAR_BOOST_DURATION = 10;
const STAR_SPEED_MULTIPLIER = 2;
const STAR_POINTS = 500;

const BASE_OBJECT_SPEED = 128;
const ITEM_SIZE = 64;
const ITEM_START_Y = 0;

const BG_X = -40;
const BG_Y = 0;

const FLOOR_WIDTH = 768;
const FLOOR_HEIGHT = 128;
const FLOOR_X = 0;
const FLOOR_Y = 650;

const ASSETS_PATH = 'assets/sprites/';
const IMGS_PATH = 'img/';
const GAME_FONT = '"Press Start 2P", monospace';

const FOOD_ASSETS = ['burger.png', 'crab.png', 'Pizza.png', 'shrimp.png'];
const POISON_ASSETS = ['bug.png', 'virus.png', 'windows.png'];
const BOOST_ASSETS = ['soda.png', 'shield.png'];
const STAR_ASSETS = ['star.png'];
const BOMB_ASSETS = ['bomb.png'];

const TYPE_FOOD = 'FOOD';
const TYPE_POISON = 'POISON';
const TYPE_BOOST = 'BOOST';
const TYPE_STAR = 'STAR';
const TYPE_BOMB = 'BOMB';

const ASSETS_BY_TYPE = {
  [TYPE_FOOD]: FOOD_ASSETS,
  [TYPE_POISON]: POISON_ASSETS,
  [TYPE_BOOST]: BOOST_ASSETS,
  [TYPE_STAR]: STAR_ASSETS,
  [TYPE_BOMB]: BOMB_ASSETS
};

const ITEM_POINTS = {
  'burger.png': 30,
  'crab.png': 15,
  'Pizza.png': 25,
  'shrimp.png': 5,
  'soda.png': 20,
  'star.png': STAR_POINTS
};

const FOOD_PERCENT = 0.45;
const BOOST_PERCENT = 0.025;
const STAR_PERCENT = 0.01;
const BOMB_PERCENT = 0.03;

const SPEED_INCREMENT = 18;
const SPEED_INTERVAL = 15;

const BASE_SPAWN_INTERVAL = 2;
const MIN_SPAWN_INTERVAL = 0.5;
const SPAWN_INTERVAL_DECREASE = 0.12;

const MAX_ITEMS_PER_SPAWN = 4;
const MAX_OBJECT_SPEED = 360;

const HAZARD_HITBOX_WIDTH = 0.8;
const HAZARD_HITBOX_HEIGHT = 0.4;
const HAZARD_MIN_OVERLAP = 16;

// Variables
let gameState = STATE_MENU;

let TUX_SPEED = BASE_TUX_SPEED;
let VIDAS = VIDAS_INICIALES;
let OBJECT_SPEED = BASE_OBJECT_SPEED;
let POINTS = 0;

let spawnTimer = 0;

// Componentes
let player;
let background;
let floor;
let menuImage;
let gameoverImage;

let effectName = null;
let effectTimer = 0;
let starBoostTimer = 0;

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
    STAR_ASSETS,
    BOMB_ASSETS
  );

  for (const asset of allAssets) {
    itemImages[asset] = await loadImage(asset);
  }
}

// Creación de sprites
function createPlayer(spriteSheet) {
  const tux = Sprite({
    x: TUX_START_X,
    y: TUX_START_Y,
    width: TUX_WIDTH,
    height: TUX_HEIGHT,
    animations: spriteSheet.animations
  });

  tux.playAnimation('idle');
  return tux;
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
function updatePlayer(dt) {
  if (keyPressed('arrowleft') || keyPressed('a')) {
    player.x -= TUX_SPEED * dt;
  }

  if (keyPressed('arrowright') || keyPressed('d')) {
    player.x += TUX_SPEED * dt;
  }

  player.x = Math.max(0, Math.min(player.x, canvas.width - player.width));
}

// Generación de objetos
function randomItemType() {
  const dado = Math.random();

  if (dado < FOOD_PERCENT) {
    return TYPE_FOOD;
  }

  if (dado < FOOD_PERCENT + BOOST_PERCENT) {
    return TYPE_BOOST;
  }

  if (dado < FOOD_PERCENT + BOOST_PERCENT + STAR_PERCENT) {
    return TYPE_STAR;
  }

  if (dado < FOOD_PERCENT + BOOST_PERCENT + STAR_PERCENT + BOMB_PERCENT) {
    return TYPE_BOMB;
  }

  return TYPE_POISON;
}

function randomAssetFor(type) {
  const assets = ASSETS_BY_TYPE[type];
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
  return !isConsumable(item);
}

// Efectos de consumibles
function applyItemEffect(item) {
  if (item.asset === 'shield.png') {
    VIDAS += 1;
    return;
  }

  POINTS += ITEM_POINTS[item.asset];

  if (item.type === TYPE_STAR) {
    startStarBoost();
  }
}

function startStarBoost() {
  starBoostTimer = STAR_BOOST_DURATION;
  TUX_SPEED = BASE_TUX_SPEED * STAR_SPEED_MULTIPLIER;
  effectName = null;
  effectTimer = 0;
  player.playAnimation('star');
}

function updateStarBoost(dt) {
  if (starBoostTimer <= 0) {
    return;
  }

  starBoostTimer = Math.max(0, starBoostTimer - dt);

  if (starBoostTimer === 0) {
    TUX_SPEED = BASE_TUX_SPEED;
    updateHud();
  }
}

// Efectos de peligros
function applyHazardEffect(item) {
  if (item.type === TYPE_BOMB) {
    VIDAS -= 2;
  } else {
    VIDAS -= 1;
  }

  startEffect('damage', DAMAGE_ANIMATION_TIME);

  if (VIDAS <= 0) {
    VIDAS = 0;
    gameState = STATE_GAME_OVER;
  }
}

// Animaciones de Tux
function startEffect(name, duration) {
  effectName = name;
  effectTimer = duration;
  player.playAnimation(name);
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
      fallingObjects.splice(i, 1);
      applyItemEffect(item);

      if (starBoostTimer <= 0 && effectName !== 'damage') {
        startEffect('eat', EATING_ANIMATION_TIME);
      }

      updateHud();
      continue;
    }

    if (
      starBoostTimer <= 0
      && isHazard(item)
      && hitsHazardUpperArea(item)
    ) {
      fallingObjects.splice(i, 1);
      applyHazardEffect(item);
      updateHud();

      if (gameState === STATE_GAME_OVER) {
        return;
      }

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
  if (starBoostTimer > 0) {
    return;
  }

  if (effectTimer > 0) {
    effectTimer -= dt;

    if (effectTimer > 0) {
      return;
    }
  }

  effectName = null;

  if (fallingObjects.some(isConsumableAbovePlayer)) {
    player.playAnimation('above');
  } else {
    player.playAnimation('idle');
  }
}

// HUD
function updateHud() {
  const hud = document.getElementById('hud');

  if (!hud) {
    return;
  }

  hud.textContent = `NIVEL: ${nivel} | VIDAS: ${VIDAS} | PUNTOS: ${POINTS}`;

  if (starBoostTimer > 0) {
    hud.textContent += ' | ESTRELLA ACTIVA';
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

// Utilidades de dibujo
function drawRect(color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function drawText(text, y, color, font) {
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = `${font} ${GAME_FONT}`;
  ctx.fillText(text, canvas.width / 2, y);
}

// Pantalla de inicio
function renderMenu() {
  const buttonLeft = canvas.width / 2 - 150;

  ctx.drawImage(menuImage, 0, 0, canvas.width, canvas.height);

  drawRect('#0525a2', buttonLeft, 60, 300, 40);
  drawText('TUX_DROP', 100, '#f9ec00', 'bold 36px');

  drawRect('#ff0000', buttonLeft, 150, 300, 50);
  drawText('INICIAR', 180, '#fafafa', 'bold 20px');

  drawRect('#000000', buttonLeft, 220, 300, 50);
  drawText('CREDITOS', 250, '#ffffff', 'bold 20px');
}

// Pantalla de créditos
function renderCredits() {
  drawRect('#101820', 0, 0, canvas.width, canvas.height);

  drawText('CREDITOS', 150, '#ffffff', 'bold 36px');
  drawText('Desarrollado por:', 250, '#ffffff', '16px');
  drawText('Kiran Isaac Hernández Flores', 300, '#ffffff', '16px');
  drawText('VOLVER', 450, '#00ff88', '16px');
}

// Pantalla de GAME OVER
function renderGameOver() {
  drawRect('#101820', 0, 0, canvas.width, canvas.height);

  drawText('GAME OVER', 200, '#ff4444', 'bold 40px');
  drawText(`PUNTOS: ${POINTS}`, 280, '#ffffff', '18px');
  drawText('VOLVER AL MENU', 400, '#00ff88', 'bold 18px');

  ctx.drawImage(gameoverImage, canvas.width / 2 - 183, canvas.height - 250);
}

// Renderizado según estado
function renderGame() {
  const hud = document.getElementById('hud');

  if (hud) {
    if (gameState === STATE_PLAYING) {
      hud.style.display = 'block';
    } else {
      hud.style.display = 'none';
    }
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
  OBJECT_SPEED = BASE_OBJECT_SPEED;
  TUX_SPEED = BASE_TUX_SPEED;
  starBoostTimer = 0;
  spawnTimer = 0;
  difficultyTimer = 0;
  nivel = 1;

  player.x = TUX_START_X;
  player.playAnimation('idle');

  fallingObjects.length = 0;

  effectName = null;
  effectTimer = 0;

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
    updateStarBoost(dt);
    updateFallingObjects(dt);

    if (gameState !== STATE_PLAYING) {
      return;
    }

    updatePlayerImage(dt);
    player.update(dt);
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
  const tuxSprites = await loadImage('Sprites.png');
  const tuxSpriteSheet = SpriteSheet({
    image: tuxSprites,
    frameWidth: TUX_FRAME_WIDTH,
    frameHeight: TUX_FRAME_HEIGHT,
    spacing: (TUX_FRAME_STEP - TUX_FRAME_WIDTH) / 2,
    margin: -(TUX_FRAME_STEP - TUX_FRAME_WIDTH) / 2,
    animations: {
      idle: { frames: 0, frameRate: 1 },
      above: { frames: 1, frameRate: 1 },
      eat: { frames: [2, 3], frameRate: 5 },
      damage: { frames: 4, frameRate: 1 },
      star: { frames: 5, frameRate: 1 }
    }
  });

  const bgImage = await loadImage('game_bg.png');
  const floorImage = await loadImage('floor.jpg');

  await loadItemImages();

  player = createPlayer(tuxSpriteSheet);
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