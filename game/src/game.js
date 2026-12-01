function mulberry32(seed) {
  let a = seed >>> 0;
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const canvas = document.getElementById('game') || document.createElement('canvas');
if (!canvas.parentNode) document.body.appendChild(canvas);
const ctx = canvas.getContext('2d');

let width = 1280;
let height = 720;
canvas.width = width;
canvas.height = height;

let seed = 1;
if (window.location.search.includes('seed=')) {
  const seedParam = window.location.search.split('seed=')[1].split('&')[0];
  seed = parseInt(seedParam);
}
const rng = mulberry32(seed);

let player = {
  x: 100,
  y: 100,
  dx: 0,
  dy: 0,
  speed: 2,
  inventory: [0, 0, 0, 0],
  selected: 0,
  health: 100,
  hunger: 100,
  time: 0,
  lanternAngle: 0,
  lanternRadius: 100
};

let windbreaks = [];
let hounds = [];

let resources = [];
let resourceTypes = ['peatFiber', 'emberMoss', 'riverStone'];

for (let i = 0; i < 10; i++) {
  resources.push({
    type: resourceTypes[Math.floor(rng() * resourceTypes.length)],
    x: rng() * width,
    y: rng() * height,
    collected: false
  });
}

// Spawn hounds
for (let i = 0; i < 5; i++) {
  hounds.push({
    x: rng() * width,
    y: rng() * height
  });
}

let resourcesToCollect = 10;

let timeOfDay = 'day';
let timeOfDayCycle = 10000;
let timeOfDayProgress = 0;

let shotMode = false;
let shotScene = '';

if (window.location.search.includes('?shot=')) {
  shotMode = true;
  shotScene = window.location.search.split('?shot=')[1].split('&')[0];
}

let lastTime = 0;

function update(time) {
  if (!lastTime) {
    lastTime = time;
  }
  let delta = time - lastTime;
  lastTime = time;
  player.x += player.dx;
  player.y += player.dy;
  player.x = Math.max(0, Math.min(1280, player.x));
  player.y = Math.max(0, Math.min(720, player.y));

  if (!shotMode) {
    timeOfDayProgress += delta;
    if (timeOfDayProgress >= timeOfDayCycle) {
      timeOfDayProgress -= timeOfDayCycle;
      timeOfDay = timeOfDay === 'day' ? 'dusk' : timeOfDay === 'dusk' ? 'night' : 'day';
    }
  }

  if (timeOfDay === 'night') {
    player.hunger -= delta * 0.01;
    if (player.hunger < 0) {
      player.hunger = 0;
      player.health -= 1;
    }
  }

  if (player.hunger < 0) {
    player.hunger = 0;
    player.health -= 1;
  }

  if (player.health <= 0) {
    return;
    return;
  }

  if (player.inventory[player.selected] > 0) {
    player.lanternAngle += delta * 0.01;
  }

  for (let i = 0; i < hounds.length; i++) {
    let hound = hounds[i];
    let dx = player.x - hound.x;
    let dy = player.y - hound.y;
    let dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 100) {
      hound.x += dx * 0.1;
      hound.y += dy * 0.1;
      player.health -= 1;
    }
  }

  for (let i = 0; i < windbreaks.length; i++) {
    let windbreak = windbreaks[i];
    for (let j = 0; j < hounds.length; j++) {
      let hound = hounds[j];
      let dx = windbreak.x - hound.x;
      let dy = windbreak.y - hound.y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 100) {
        hound.x += dx * 0.1;
        hound.y += dy * 0.1;
      }
    }
  }

  for (let i = 0; i < resources.length; i++) {
    let resource = resources[i];
    if (!resource.collected) {
      let dx = player.x - resource.x;
      let dy = player.y - resource.y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 10) {
        resource.collected = true;
        player.inventory[player.selected]++;
        resourcesToCollect--;
      }
    }
  }

  if (resourcesToCollect <= 0) {
    return;
    return;
  }

  if (player.inventory[player.selected] > 0) {
    player.lanternRadius = 100;
  } else {
    player.lanternRadius = 0;
  }

  draw();
}

function draw() {
  ctx.clearRect(0, 0, width, height);

  // Draw background based on time of day
  ctx.fillStyle = timeOfDay === 'day' ? '#87CEEB' : '#000033';
  ctx.fillRect(0, 0, width, height);

  // Draw moor with different color based on time of day
  ctx.fillStyle = timeOfDay === 'day' ? '#5C4033' : '#2F1F1F';
  ctx.fillRect(0, height / 2, width, height / 2);

  // Draw resources
  for (let i = 0; i < resources.length; i++) {
    let resource = resources[i];
    if (!resource.collected) {
      if (resource.type === 'peatFiber') {
        ctx.fillStyle = '#8B4513';
      } else if (resource.type === 'emberMoss') {
        ctx.fillStyle = '#8B0000';
      } else if (resource.type === 'riverStone') {
        ctx.fillStyle = '#808080';
      }
      ctx.beginPath();
      ctx.arc(resource.x, resource.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw windbreaks
  for (let i = 0; i < windbreaks.length; i++) {
    let windbreak = windbreaks[i];
    ctx.fillStyle = '#008080';
    ctx.fillRect(windbreak.x - 10, windbreak.y - 10, 20, 20);
  }

  // Draw hounds
  for (let i = 0; i < hounds.length; i++) {
    let hound = hounds[i];
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(hound.x, hound.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(hound.x, hound.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw lantern
  if (player.inventory[player.selected] > 0) {
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.lanternRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw player
  ctx.fillStyle = '#0000FF';
  ctx.beginPath();
  ctx.arc(player.x, player.y, 10, 0, Math.PI * 2);
  ctx.fill();

  // Draw HUD
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '20px Arial';
  ctx.fillText('Lantern Moor', 10, 30);
  ctx.fillText('Health: ' + player.health, 10, 60);
  ctx.fillText('Hunger: ' + player.hunger, 10, 90);
  ctx.fillText('Time: ' + timeOfDay, 10, 120);
  for (let i = 0; i < 4; i++) {
    ctx.fillText('Slot ' + (i + 1) + ': ' + player.inventory[i], 10, 150 + i * 30);
  }


}

function handleInput(event) {
  if (event.type === 'keydown') {
    if (event.key === 'ArrowUp' || event.key === 'w') {
      player.dy = -player.speed;
    } else if (event.key === 'ArrowDown' || event.key === 's') {
      player.dy = player.speed;
    } else if (event.key === 'ArrowLeft' || event.key === 'a') {
      player.dx = -player.speed;
    } else if (event.key === 'ArrowRight' || event.key === 'd') {
      player.dx = player.speed;
    } else if (event.key === 'e') {
      // Gather resource
      for (let i = 0; i < resources.length; i++) {
        let resource = resources[i];
        if (!resource.collected) {
          let dx = player.x - resource.x;
          let dy = player.y - resource.y;
          let dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 10) {
            resource.collected = true;
            player.inventory[player.selected]++;
            resourcesToCollect--;
          }
        }
      }
    } else if (event.key === '1') {
      player.selected = 0;
    } else if (event.key === '2') {
      player.selected = 1;
    } else if (event.key === '3') {
      player.selected = 2;
    } else if (event.key === '4') {
      player.selected = 3;
    } else if (event.key === 'c') {
      // Craft wind stake
      if (player.inventory[player.selected] >= 1 && player.inventory[player.selected + 1] >= 1) {
        player.inventory[player.selected] -= 1;
        player.inventory[player.selected + 1] -= 1;
        windbreaks.push({
          x: player.x,
          y: player.y
        });
      }
    } else if (event.key === 'f') {
      // Eat meal
      if (player.inventory[player.selected] >= 1) {
        player.inventory[player.selected] -= 1;
        player.hunger += 50;
        if (player.hunger > 100) {
          player.hunger = 100;
        }
      }
    }
  } else if (event.type === 'keyup') {
    if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(event.key)) {
      player.dy = 0;
    }
    if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(event.key)) {
      player.dx = 0;
    }
  } else if (event.type === 'mousemove') {
    player.lanternAngle = Math.atan2(event.clientY - player.y, event.clientX - player.x);
  } else if (event.type === 'click') {
    if (player.inventory[player.selected] > 0) {
      // Place windbreak
      windbreaks.push({
        x: event.clientX,
        y: event.clientY
      });
    } else {
      // Swing lantern
      let angle = player.lanternAngle;
      let radius = player.lanternRadius;
      let x = player.x + Math.cos(angle) * radius;
      let y = player.y + Math.sin(angle) * radius;
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

window.addEventListener('keydown', handleInput);
window.addEventListener('keyup', handleInput);
window.addEventListener('mousemove', handleInput);
window.addEventListener('click', handleInput);

window.addEventListener('resize', () => {
  // Keep canvas size fixed at 1280x720
  // width = window.innerWidth;
  // height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
});

function gameLoop(time) {
  if (!lastTime) {
    lastTime = time;
  }
  let delta = time - lastTime;
  lastTime = time;

  if (!shotMode) {
    update(time);
  } else {
    if (shotScene === 'day') {
      timeOfDay = 'day';
    } else if (shotScene === 'gather') {
      timeOfDay = 'day';
      player.x = resources[0].x;
      player.y = resources[0].y;
      player.inventory[player.selected] = 5;
    } else if (shotScene === 'night') {
      timeOfDay = 'night';
      player.lanternRadius = 100;
      player.inventory[player.selected] = 5;
    } else if (shotScene === 'build') {
      timeOfDay = 'day';
      windbreaks = [{ x: player.x + 10, y: player.y + 10 }];
    }
    draw();
    return;
    if (shotScene === 'day') {
      // Draw day scene
      ctx.fillStyle = '#004080';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#800000';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#8B4513';
      ctx.beginPath();
      ctx.arc(100, 100, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#008080';
      ctx.fillRect(200, 200, 20, 20);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(300, 300, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(300, 300, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (shotScene === 'gather') {
      // Draw gather scene
      ctx.fillStyle = '#004080';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#800000';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#8B4513';
      ctx.beginPath();
      ctx.arc(100, 100, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#008080';
      ctx.fillRect(200, 200, 20, 20);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(300, 300, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(300, 300, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (shotScene === 'night') {
      // Draw night scene
      ctx.fillStyle = '#004080';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#800000';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(100, 100, 100, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(200, 200, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(200, 200, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (shotScene === 'build') {
      // Draw build scene
      ctx.fillStyle = '#004080';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#800000';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#008080';
      ctx.fillRect(200, 200, 20, 20);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(300, 300, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(300, 300, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);