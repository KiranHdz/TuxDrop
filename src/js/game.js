const { init, GameLoop, Sprite, initKeys, keyPressed } = kontra;
const { canvas } = init('gameCanvas');

initKeys();

// Constantes
const TUX_WIDTH = 96;
const TUX_HEIGHT = 117;
const TUX_START_X = 100;
const TUX_START_Y = 550;

const ITEM_SIZE = 64;
const ITEM_START_Y = 0;

const BG_X = -40;
const BG_Y = 0;

const FLOOR_WIDTH = 768;
const FLOOR_HEIGHT = 128;
const FLOOR_X = 0;
const FLOOR_Y = 650;

const ASSETS_PATH = 'assets/';
const FOOD_ASSETS = ['burger.png', 'crab.png', 'Pizza.png', 'shrimp.png'];
const POISON_ASSETS = ['bug.png', 'virus.png', 'windows.png'];

const TYPE_FOOD = 'FOOD';
const TYPE_POISON = 'POISON';

// Variables
let TUX_SPEED = 8;
let OBJECT_SPEED = 128;
let FOOD_PERCENT = 0.7;
let SPAWN_INTERVAL = 1;
let spawnTimer = 0;

// Estado del juego
let player;
let background;
let floor;
const itemImages = {};
const fallingObjects = [];

// Carga de recursos
function loadImage(fileName) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.src = ASSETS_PATH + fileName;
  });
}

async function loadItemImages() {
  const allAssets = FOOD_ASSETS.concat(POISON_ASSETS);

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
    type
  });
}

// Lógica del jugador
function movePlayer() {
  if (keyPressed('arrowleft')) {
    player.x -= TUX_SPEED;
  }

  if (keyPressed('arrowright')) {
    player.x += TUX_SPEED;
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

function updatePlayer() {
  movePlayer();
  limits();
}

// Lógica de objetos que caen
function randomItemType() {
  if (Math.random() < FOOD_PERCENT) {
    return TYPE_FOOD;
  }
  return TYPE_POISON;
}

function randomAssetFor(type) {
  let assets;

  if (type === TYPE_FOOD) {
    assets = FOOD_ASSETS;
  } else {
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

  if (spawnTimer >= SPAWN_INTERVAL) {
    spawnFallingObject();
    spawnTimer = 0;
  }
}

function updateFallingObjects(dt) {
  for (let i = fallingObjects.length - 1; i >= 0; i -= 1) {
    const item = fallingObjects[i];
    item.y += OBJECT_SPEED * dt;

    if (item.y > canvas.height) {
      fallingObjects.splice(i, 1);
    }
  }
}

// Render
function renderFallingObjects() {
  fallingObjects.forEach((item) => item.render());
}

function renderGame() {
  background.render();
  floor.render();
  renderFallingObjects();
  player.render();
}

// Game loop: solo llama funciones, sin lógica propia
const loop = GameLoop({
  update(dt) {
    updatePlayer();
    updateSpawner(dt);
    updateFallingObjects(dt);
  },

  render() {
    renderGame();
  }
});

// Inicio: se espera a que carguen todas las imágenes antes de arrancar
async function startGame() {
  const tuxImage = await loadImage('TUX_1.png');
  const bgImage = await loadImage('game_bg.png');
  const floorImage = await loadImage('floor.jpg');
  await loadItemImages();

  player = createPlayer(tuxImage);
  background = createBackground(bgImage);
  floor = createFloor(floorImage);

  loop.start();
}

startGame();