const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const targetSounds = Array.from({ length: 2 }, () => {
    let s = new Audio('targethit.mp3'); 
    s.volume = 0.5;
    return s;
});
let targetSoundIndex = 0;
function playTargetSound() {
    let s = targetSounds[targetSoundIndex];
    s.currentTime = 0;
    s.play().catch(() => {});
    targetSoundIndex = (targetSoundIndex + 1) % targetSounds.length;
}

const bombSounds = Array.from({ length: 3 }, () => {
    let s = new Audio('bombshot.mp3');
    s.volume = 0.8;
    return s;
});
let bombSoundIndex = 0;
function playBombSound() {
    let s = bombSounds[bombSoundIndex];
    s.currentTime = 0;
    s.play().catch(() => {});
    bombSoundIndex = (bombSoundIndex + 1) % bombSounds.length;
}

const shootSounds = Array.from({ length: 5 }, () => {
    let s = new Audio('bulletshot.mp3'); 
    s.volume = 0.5;
    return s;
});
let shootSoundIndex = 0;
function playShootSound() {
    let s = shootSounds[shootSoundIndex];
    s.currentTime = 0;
    s.play().catch(() => {});
    shootSoundIndex = (shootSoundIndex + 1) % shootSounds.length;
}

let score = 0;
let bullets = [];
let targets = [];
let spawnTimer = 0;
let isGameOver = false; 
let particles = [];
let spawnRate = 60;
let gameOverTimer = 0;
let triggeredGameOver = false;
let highScore = localStorage.getItem('highScore') || 0;

let player = {
  x: 100,
  y: 0,
  width: 50,
  height: 50,
  velocity: 0,
  gravity: 0.5,
  jumpStrength: -15,
  isOnGround: false
};

let ground = canvas.height - 20;
let keys = {};

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;

  if ((e.code === 'KeyW' || e.code === 'ArrowUp') && player.isOnGround) {
    player.velocity = player.jumpStrength;
    player.isOnGround = false;
  }

  if (e.code === 'Enter' || e.code === 'Space') {
    playShootSound();
    bullets.push({
      x: player.x + (player.width / 2) - 4,
      y: player.y - 20,
      width: 5,
      height: 30,
      speed: 7,
      active: true
    });
  }

  if (isGameOver && e.code === 'KeyR') {
    restartGame();
  } 
});

document.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    let mouseX = e.clientX - rect.left;
    player.x = mouseX - player.width / 2;

    if (player.x < 0) player.x = 0;
    if (player.x > canvas.width - player.width) player.x = canvas.width - player.width;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousedown', (e) => {
    e.preventDefault(); 
    e.stopPropagation();

    if (isGameOver) {
        restartGame();
        return;
    }

    if (e.button === 0) { // Left Click
        playShootSound();
        bullets.push({
            x: player.x + (player.width / 2) - 4,
            y: player.y - 20,
            width: 5,
            height: 30,
            speed: 7,
            active: true 
        });
    }

    if (e.button === 2 && player.isOnGround) { 
        player.velocity = player.jumpStrength;
        player.isOnGround = false;
    }
}, { passive: false });

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Game Over Logic
    if (triggeredGameOver) {
        gameOverTimer++;
        if (gameOverTimer > 60) isGameOver = true;
    }

    if (isGameOver) {
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('highScore', highScore);
        }
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)"; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "white";
        ctx.font = "bold 40px Arial";
        ctx.fillText("HAHA SUCH A NOOB !!", canvas.width / 2, canvas.height / 2 - 50);
        ctx.font = "24px Arial";
        ctx.fillText(`Final Score: ${score}`, canvas.width / 2, canvas.height / 2);
        ctx.fillStyle = "#00FF00"; // Let's make it Green so it stands out!
        ctx.fillText(`High Score: ${highScore}`, canvas.width / 2, canvas.height / 2 + 40);
        ctx.fillStyle = "yellow";
        ctx.font = "20px Arial";
        ctx.fillText("Press 'R' to Restart", canvas.width / 2, canvas.height / 2 + 90);
        return; 
    }
    if ((keys['ArrowRight'] || keys['KeyD']) && player.x < canvas.width - player.width) player.x += 5;
    if ((keys['ArrowLeft'] || keys['KeyA']) && player.x > 0) player.x -= 5;
    player.velocity += player.gravity;
    player.y += player.velocity;
    if (player.y + player.height >= ground) {
        player.y = ground - player.height;
        player.velocity = 0;
        player.isOnGround = true;
    }
    particles.forEach((p, index) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 60;
        ctx.fillRect(p.x, p.y, 4, 4);
        ctx.globalAlpha = 1;
        if (p.life <= 0) particles.splice(index, 1);
    });
    bullets.forEach(bullet => {
        bullet.y -= bullet.speed;
        if (bullet.y < -50) bullet.active = false;

        ctx.fillStyle = '#FFD700'; 
        ctx.beginPath();
        ctx.fillRect(bullet.x, bullet.y + 5, bullet.width, bullet.height - 5);
        ctx.arc(bullet.x + bullet.width / 2, bullet.y + 5, bullet.width / 2, Math.PI, 0);
        ctx.fill();
        ctx.closePath();
    });
    spawnTimer++;
    if (spawnTimer % 60 === 0) {
        let isBomb = Math.random() < 0.3;
        targets.push({
            x: Math.random() * (canvas.width - 30),
            y: -30,
            width: 30,
            height: 30,
            speed: 2 + Math.random() * 2,
            type: isBomb ? 'bomb' : 'target',
            dead: false
        });
    }
    targets.forEach(target => {
        target.y += target.speed;
        if (target.y > canvas.height) target.dead = true;

        if (target.type === 'target') {
            ctx.fillStyle = '#f19c5f';
            ctx.fillRect(target.x, target.y, target.width, target.height);
            ctx.strokeStyle = '#5D2906';
            ctx.lineWidth = 3;
            ctx.strokeRect(target.x + 2, target.y + 2, target.width - 4, target.height - 4);
            ctx.beginPath();
            ctx.moveTo(target.x, target.y);
            ctx.lineTo(target.x + target.width, target.y + target.height);
            ctx.moveTo(target.x + target.width, target.y);
            ctx.lineTo(target.x, target.y + target.height);
            ctx.stroke();
        } else {
            ctx.fillStyle = '#222';
            ctx.beginPath();
            ctx.arc(target.x + 15, target.y + 18, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#555';
            ctx.fillRect(target.x + 12, target.y + 2, 6, 5);
            ctx.fillStyle = Math.random() > 0.5 ? 'orange' : 'yellow';
            ctx.beginPath();
            ctx.arc(target.x + 15, target.y, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        bullets.forEach(bullet => {
            if (bullet.active !== false && !target.dead) {
                if (bullet.x < target.x + target.width &&
                    bullet.x + bullet.width > target.x &&
                    bullet.y < target.y + target.height &&
                    bullet.y + bullet.height > target.y) {
                    
                    if (target.type === 'bomb') {
                        playBombSound(); // Using the pooled sound
                        createExplosion(target.x + 15, target.y + 15, 'rgb(210, 19, 19)'); 
                        triggeredGameOver = true;
                    } else {
                        playTargetSound(); // Using the pooled sound
                        createExplosion(target.x + 15, target.y + 15, '#8B4513'); 
                        score += 10;
                    }
                    target.dead = true;
                    bullet.active = false;
                }
            }
        });
    });
    bullets = bullets.filter(b => b.active !== false);
    targets = targets.filter(t => !t.dead);

    ctx.fillStyle = 'black';
    ctx.fillRect(0, ground, canvas.width, 5);
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.fillStyle = '#ffffff'; 
    ctx.beginPath();
    ctx.moveTo(player.width / 2, 0); 
    ctx.lineTo(player.width, player.height); 
    ctx.lineTo(player.width / 2, player.height - 10); 
    ctx.lineTo(0, player.height); 
    ctx.fill();
    ctx.fillStyle = '#3498db'; 
    ctx.beginPath();
    ctx.ellipse(player.width / 2, player.height / 2, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'black';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`Score: ${score}`, 20, 20);

    requestAnimationFrame(animate);
}

function restartGame() {
  score = 0;
  bullets = [];
  targets = [];
  particles = [];
  spawnTimer = 0;
  isGameOver = false;
  triggeredGameOver = false;
  gameOverTimer = 0;

  player.x = 100;
  player.y = 0;
  player.velocity = 0;
  player.isOnGround = true;

  animate();
}

function createExplosion(x, y, color) {
  for (let i = 0; i < 10; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 6,
      life: 60, 
      color: color
    });
  }
}

animate();