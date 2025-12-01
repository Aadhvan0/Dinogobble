let can = document.getElementById("gameCanvas");
let ctx = can.getContext("2d");
let shots = [];
let enemies = [];
let score = 0;
let shakeDuration = 0;
let shakeMagnitude = 5;
let lastShotTime = 0;
const shotCooldown = 500; // Cooldown time in milliseconds
let restartButton;
let explosions = []; // Array to store explosion effects
let introDisplay; // Add a variable for the introduction display
let gameStarted = false; // Add a variable to track if the game has started

const player = {
    x: can.width / 2,
    y: can.height / 2,
    width: 100,
    height: 100,
    color: 'blue',
    speed: 4,
    gravity: 0.5,
    jump: 50,
    imageSrc: 'PLR.png'
};

const playerImage = new Image();
playerImage.src = player.imageSrc;

const shootSound = new Audio('shoot.mp3');
const hitSound = new Audio('hit.mp3');
let flash = false;

let scoreDisplay;
let timerDisplay;
let finalScoreDisplay;
let gameDuration = 60; // Game duration in seconds
let remainingTime = gameDuration;

const backgroundImage = new Image();
backgroundImage.src = 'Background.png';

const enemyImage = new Image();
enemyImage.src = 'PLR.png'; // Path to the enemy image

function drawBackground() {
    if (backgroundImage.complete) {
        ctx.drawImage(backgroundImage, 0, 0, can.width, can.height);
    } else {
        backgroundImage.onload = () => {
            ctx.drawImage(backgroundImage, 0, 0, can.width, can.height);
        };
    }
}

function drawPlayer() {
    if (playerImage.complete) {
        const movingRight = keys['ArrowRight'] && !keys['ArrowLeft'];
        const movingLeft = keys['ArrowLeft'] && !keys['ArrowRight'];

        ctx.save(); // Save the current canvas state
        ctx.translate(player.x + player.width / 2, player.y + player.height / 2); // Move to the player's center

        // Flip horizontally if moving left
        if (movingLeft) {
            ctx.scale(-1, 1); // Flip horizontally
        }

        ctx.drawImage(
            playerImage,
            movingLeft ? -player.width / 2 : -player.width / 2, // Offset to center the image
            -player.height / 2, // Offset vertically
            player.width, player.height // Destination dimensions
        );
        ctx.restore(); // Restore the canvas state
    } else {
        playerImage.onload = () => {
            drawPlayer();
        };
    }
}

function applyShake() {
    if (shakeDuration > 0) {
        const dx = Math.random() * shakeMagnitude * 2 - shakeMagnitude;
        const dy = Math.random() * shakeMagnitude * 2 - shakeMagnitude;
        ctx.save(); // Save the current canvas state
        ctx.translate(dx, dy); // Apply shake effect
        shakeDuration--;
    } else {
        ctx.restore(); // Restore the canvas state when shake ends
    }
}

function drawVignette() {
    const gradient = ctx.createRadialGradient(
        player.x + player.width / 2, player.y + player.height / 2, 50,
        player.x + player.width / 2, player.y + player.height / 2, 300
    );
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.fillStyle = gradient; // Use the gradient for the vignette effect
    ctx.fillRect(0, 0, can.width, can.height);
}

function clearCanvas() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset any transformations
    ctx.clearRect(0, 0, can.width, can.height); // Clear the canvas
    drawBackground(); // Draw the background image
    if (flash) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillRect(0, 0, can.width, can.height);
        flash = false;
    }
    applyShake(); // Apply shake effect after clearing the canvas
    ctx.restore(); // Ensure canvas state is restored after shake
    drawVignette(); // Add vignette effect
}

const keys = {};
let eventListenersAdded = false;

function updatePlayerPosition() {
    if (!gameStarted) return; // Prevent player movement if the game hasn't started
    if (!eventListenersAdded) {
        document.addEventListener('keydown', (event) => {
            keys[event.key] = true;
        });

        document.addEventListener('keyup', (event) => {
            keys[event.key] = false;
        });
        eventListenersAdded = true;
    }

    if (keys['ArrowUp'] && player.y > 0) player.y -= player.speed;
    if (keys['ArrowDown'] && player.y + player.height < can.height) player.y += player.speed;
    if (keys['ArrowLeft'] && player.x > 0) player.x -= player.speed;
    if (keys['ArrowRight'] && player.x + player.width < can.width) player.x += player.speed;

    const currentTime = Date.now();
    if (keys[' '] && currentTime - lastShotTime >= shotCooldown) {
        player.x = Math.max(0, player.x - player.speed / 2); // Recoil effect
        flash = true; // Flashing effect
        shootSound.currentTime = 0; // Reset playback position
        shootSound.play(); // Play shooting sound
        shakeDuration = 10; // Set shake duration
        lastShotTime = currentTime; // Update last shot time
    }

    // Ensure player stays within canvas boundaries
    player.x = Math.max(0, Math.min(player.x, can.width - player.width));
    player.y = Math.max(0, Math.min(player.y, can.height - player.height));
}

function getRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

function createEnemy() {
    const enemyCanvas = document.createElement('canvas');
    const enemyCtx = enemyCanvas.getContext('2d');
    enemyCanvas.width = 100; // Set enemy width
    enemyCanvas.height = 100; // Set enemy height

    // Ensure the enemy image is loaded before drawing
    if (enemyImage.complete) {
        enemyCtx.drawImage(enemyImage, 0, 0, enemyCanvas.width, enemyCanvas.height);
    } else {
        enemyImage.onload = () => {
            enemyCtx.drawImage(enemyImage, 0, 0, enemyCanvas.width, enemyCanvas.height);
        };
    }

    // Apply a color overlay
    enemyCtx.globalCompositeOperation = 'source-atop';
    enemyCtx.fillStyle = getRandomColor(); // Assign random color
    enemyCtx.fillRect(0, 0, enemyCanvas.width, enemyCanvas.height);
    enemyCtx.globalCompositeOperation = 'source-over';

    const enemy = {
        x: Math.random() * (can.width - 50), // Ensure enemy spawns within canvas bounds
        y: Math.random() * (can.height - 50),
        width: 50,
        height: 50,
        speedX: Math.random() * 5 + 1, // Adjust speed to prevent extreme values
        speedY: Math.random() * 5 + 1,
        image: enemyCanvas, // Store the tinted canvas as the enemy image
    };
    enemies.push(enemy);
}

function drawEnemies() {
    ctx.save(); // Save the current canvas state

    // Define a circular clipping path for the vignette
    const vignetteRadius = 300; // Adjust the radius as needed
    ctx.beginPath();
    ctx.arc(
        player.x + player.width / 2, // Center X of the vignette
        player.y + player.height / 2, // Center Y of the vignette
        vignetteRadius, // Radius of the vignette
        0, Math.PI * 2 // Full circle
    );
    ctx.clip(); // Apply the clipping path

    // Draw enemies within the clipped area
    enemies.forEach(enemy => {
        const movingRight = enemy.speedX > 0;
        const movingLeft = enemy.speedX < 0;

        ctx.save(); // Save the current canvas state for each enemy
        ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2); // Move to the enemy's center

        // Flip horizontally if moving left
        if (movingLeft) {
            ctx.scale(-1, 1); // Flip horizontally
        }

        ctx.drawImage(
            enemy.image,
            -enemy.width / 2, -enemy.height / 2, // Offset to center the image
            enemy.width, enemy.height // Destination dimensions
        );
        ctx.restore(); // Restore the canvas state for the next enemy
    });

    ctx.restore(); // Restore the canvas state to remove the clipping path
}

function updateEnemies() {
    enemies.forEach(enemy => {
        enemy.x += enemy.speedX;
        enemy.y += enemy.speedY;

        // Ensure enemies stay within canvas boundaries
        if (enemy.x < 0 || enemy.x + enemy.width > can.width) {
            enemy.speedX *= -1; // Reverse direction on X-axis
        }
        if (enemy.y < 0 || enemy.y + enemy.height > can.height) {
            enemy.speedY *= -1; // Reverse direction on Y-axis
        }
    });
}

function respawnEnemy() {
    const enemy = {
        x: Math.random() * can.width,
        y: Math.random() * can.height,
        width: 50,
        height: 50,
        color: getRandomColor(), // Assign random color
        speedX: (Math.random()) * 10,
        speedY: (Math.random()) * 10,
    };
    enemies.push(enemy);
}

function updateScore() {
    scoreDisplay.textContent = `Score: ${score}`;
}

function createExplosion(x, y) {
    const explosion = {
        x: x,
        y: y,
        radius: 0,
        maxRadius: 50,
        alpha: 1
    };
    explosions.push(explosion);
}

function drawExplosions() {
    explosions.forEach((explosion, index) => {
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2, false);
        ctx.fillStyle = `rgba(255, 70, 0, ${explosion.alpha})`; // Orange color with alpha
        ctx.fill();
        explosion.radius += 2; // Increase radius
        explosion.alpha -= 0.02; // Decrease alpha
        if (explosion.alpha <= 0) {
            explosions.splice(index, 1); // Remove explosion when alpha is 0
        }
    });
}

function checkCollisions() {
    enemies = enemies.filter(enemy => {
        const colliding = player.x < enemy.x + enemy.width &&
                          player.x + player.width > enemy.x &&
                          player.y < enemy.y + enemy.height &&
                          player.y + player.height > enemy.y;

        if (colliding) {
            console.log(`Collision detected with enemy at (${enemy.x}, ${enemy.y})`);
        }

        if (colliding && keys[' ']) {
            console.log(`Enemy destroyed at (${enemy.x}, ${enemy.y})`);
            score++;
            updateScore(); // Update score display
            hitSound.currentTime = 0; // Reset playback position
            hitSound.play(); // Play hit sound
            createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2); // Create explosion effect
            setTimeout(() => createEnemy(), 100); // Respawn a new enemy after a short delay
            return false; // Remove the enemy from the array
        }
        return true; // Keep the enemy in the array
    });
}

function updateTimer() {
    timerDisplay.textContent = `Time: ${remainingTime}`;
    if (remainingTime > 0) {
        remainingTime--;
    } else {
        endGame();
    }
}

function showIntroduction() {
    introDisplay.style.display = 'block';
    introDisplay.innerHTML = `
        <h1>Welcome to Dino Devourer!</h1>
        <p>Use the arrow keys to move the player.</p>
        <p>Press space to shoot.</p>
        <p>Try to hit as many enemies as possible within the time limit.</p>
        <p>You have 60 seconds</p>
        <p><strong>When the time is up, press restart to play again </strong></p>
        <button id="startButton">Start Game</button>
    `;
    document.getElementById('startButton').addEventListener('click', startGame);
}

function startGame() {
    introDisplay.style.display = 'none';
    gameStarted = true; // Set gameStarted to true
    resetGame();
}

function resetGame() {
    score = 0;
    remainingTime = gameDuration;
    player.x = can.width / 2;
    player.y = can.height / 2;
    enemies = [];
    for (let i = 0; i < 10; i++) { // Increase initial enemies to 10
        createEnemy();
    }
    updateScore();
    updateTimer();
    finalScoreDisplay.style.display = 'none';
    restartButton.style.display = 'none';
    gameLoop(); // Start the game loop directly
}

function endGame() {
    cancelAnimationFrame(gameLoopId); // Stop the game loop
    finalScoreDisplay.textContent = `Final Score: ${score}`;
    finalScoreDisplay.style.display = 'block';
    finalScoreDisplay.style.animation = 'glideToCenter 1s ease-out'; // Add animation
    finalScoreDisplay.style.top = '50%'; // Center vertically
    finalScoreDisplay.style.left = '50%'; // Center horizontally
    finalScoreDisplay.style.transform = 'translate(-50%, -50%)'; // Adjust for centering
    restartButton.style.display = 'block'; // Show restart button
    restartButton.style.top = '60%'; // Center vertically below final score
    restartButton.style.left = '50%'; // Center horizontally
    restartButton.style.transform = 'translate(-50%, -50%)'; // Adjust for centering
}

function gameLoop() {
    if (!gameStarted) return; // Prevent game loop if the game hasn't started
    clearCanvas();
    updatePlayerPosition();
    updateEnemies();
    checkCollisions();
    drawEnemies(); // Draw enemies first
    drawPlayer();  // Draw player after enemies
    drawExplosions(); // Draw explosions last
    gameLoopId = requestAnimationFrame(gameLoop);
    console.log(`Player position: (${player.x}, ${player.y}), Score: ${score}, Enemies: ${enemies.length}`);
}

document.addEventListener('DOMContentLoaded', () => {
    scoreDisplay = document.getElementById("scoreDisplay"); // Initialize scoreDisplay
    timerDisplay = document.getElementById("timerDisplay"); // Initialize timerDisplay
    finalScoreDisplay = document.getElementById("finalScoreDisplay"); // Initialize finalScoreDisplay
    restartButton = document.getElementById("restartButton");
    restartButton.addEventListener('click', resetGame);
    introDisplay = document.getElementById("introDisplay"); // Initialize introDisplay
    showIntroduction(); // Show introduction at the beginning
    for (let i = 0; i < 5; i++) {
        createEnemy();
    }
    updateScore(); // Initialize score display
    updateTimer(); // Initialize timer display
    setInterval(updateTimer, 1000); // Update timer every second
    gameLoop();
});