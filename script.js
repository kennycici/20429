
const canvas = document.querySelector('canvas');
const c = canvas.getContext('2d');

canvas.width = 1024;
canvas.height = 576;

c.fillRect(0, 0, canvas.width, canvas.height);

const gravity = 0.7;

// Game Status Display
const gameStatus = document.getElementById('game-status');

class Sprite {
    constructor({ position, velocity, imageSrc, color = 'red', last_key }) {
        this.position = position;
        this.velocity = velocity;
        this.width = 50;
        this.height = 150;
        this.last_key = last_key;
        
        this.image = null;
        if (imageSrc) {
            this.image = new Image();
            this.image.src = imageSrc;
        }
        this.color = color;

        this.attackBox = {
            position: {
                x: this.position.x,
                y: this.position.y
            },
            width: 100,
            height: 50
        };
        this.isAttacking;
        this.health = 100;
    }

    draw() {
        if (this.image) {
            c.drawImage(this.image, this.position.x, this.position.y, this.width, this.height);
        } else {
            c.fillStyle = this.color;
            c.fillRect(this.position.x, this.position.y, this.width, this.height);
        }

        // Attack box
        if (this.isAttacking) {
            c.fillStyle = 'rgba(0, 255, 0, 0.2)';
            c.fillRect(this.attackBox.position.x, this.attackBox.position.y, this.attackBox.width, this.attackBox.height);
        }
    }

    update() {
        this.draw();
        
        // Adjust attack box based on direction
        if (this.last_key === 'a' || this.last_key === 'ArrowLeft') { // Facing Left
            this.attackBox.position.x = this.position.x - 50;
        } else { // Facing Right
            this.attackBox.position.x = this.position.x;
        }
        this.attackBox.position.y = this.position.y + 25;


        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        // Horizontal boundaries
        if (this.position.x < 0) {
            this.position.x = 0;
        }
        if (this.position.x + this.width > canvas.width) {
            this.position.x = canvas.width - this.width;
        }

        // Vertical boundaries (gravity and floor)
        if (this.position.y + this.height >= canvas.height) {
            this.velocity.y = 0;
            this.position.y = canvas.height - this.height; // Clamp to floor
        } else {
            this.velocity.y += gravity;
        }
    }

    attack() {
        this.isAttacking = true;
        setTimeout(() => {
            this.isAttacking = false;
        }, 100);
    }
    
    specialAttack() {
        const direction = (this.last_key === 'd' || this.last_key === 'ArrowRight') ? 1 : -1;
        projectiles.push(new Projectile({
            position: {
                x: this.position.x + (direction > 0 ? this.width : -30),
                y: this.position.y + this.height / 2
            },
            velocity: {
                x: 15 * direction,
                y: 0
            }
        }));
    }
}

class Projectile {
    constructor({ position, velocity }) {
        this.position = position;
        this.velocity = velocity;
        this.width = 30;
        this.height = 30;
        this.power = 20; // Damage
    }

    draw() {
        c.fillStyle = 'white';
        c.beginPath();
        c.arc(this.position.x + this.width / 2, this.position.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
        c.fill();
    }

    update() {
        this.draw();
        this.position.x += this.velocity.x;
    }
}


const player = new Sprite({
    position: {
        x: 100,
        y: 0
    },
    velocity: {
        x: 0,
        y: 0
    },
    imageSrc: './player.avif', // Image for player 1
    last_key: 'd' // Default facing right
});

const enemy = new Sprite({
    position: {
        x: 800,
        y: 100
    },
    velocity: {
        x: 0,
        y: 0
    },
    imageSrc: './1436742-XXL.jpg', // Reverted to color for player 2
    last_key: 'ArrowLeft' // Default facing left
});

const projectiles = [];

const keys = {
    a: { pressed: false },
    d: { pressed: false },
    w: { pressed: false },
    ArrowRight: { pressed: false },
    ArrowLeft: { pressed: false },
    ArrowUp: { pressed: false }
};

function rectangularCollision({ rectangle1, rectangle2 }) {
    return (
        rectangle1.attackBox.position.x + rectangle1.attackBox.width >= rectangle2.position.x &&
        rectangle1.attackBox.position.x <= rectangle2.position.x + rectangle2.width &&
        rectangle1.attackBox.position.y + rectangle1.attackBox.height >= rectangle2.position.y &&
        rectangle1.attackBox.position.y <= rectangle2.position.y + rectangle2.height
    );
}

function determineWinner({player, enemy, timerId}) {
    clearTimeout(timerId);
    gameStatus.style.display = 'flex';
    if (player.health === enemy.health) {
        gameStatus.innerHTML = 'Tie';
    } else if (player.health > enemy.health) {
        gameStatus.innerHTML = 'Player 1 Wins';
    } else {
        gameStatus.innerHTML = 'Player 2 Wins';
    }
}

let timer = 60;
let timerId;
function decreaseTimer() {
    if (timer > 0) {
        timerId = setTimeout(decreaseTimer, 1000);
        timer--;
        document.getElementById('timer').innerHTML = timer;
    }

    if (timer === 0) {
        determineWinner({player, enemy, timerId});
    }
}

decreaseTimer();

function animate() {
    window.requestAnimationFrame(animate);
    c.fillStyle = '#4CAF50';
    c.fillRect(0, 0, canvas.width, canvas.height);

    // --- Update player and enemy velocities based on input ---
    player.velocity.x = 0;
    enemy.velocity.x = 0;

    // Player movement
    if (keys.a.pressed && player.last_key === 'a') {
        player.velocity.x = -5;
    } else if (keys.d.pressed && player.last_key === 'd') {
        player.velocity.x = 5;
    }

    // Enemy movement
    if (keys.ArrowLeft.pressed && enemy.last_key === 'ArrowLeft') {
        enemy.velocity.x = -5;
    } else if (keys.ArrowRight.pressed && enemy.last_key === 'ArrowRight') {
        enemy.velocity.x = 5;
    }

    // --- Update all game objects and render them ---
    player.update();
    enemy.update();
    
    projectiles.forEach(projectile => {
        projectile.update();
    });


    // --- Handle collisions and other game logic ---

    // Player attack collision
    if (rectangularCollision({ rectangle1: player, rectangle2: enemy }) && player.isAttacking) {
        player.isAttacking = false;
        enemy.health -= 10;
        document.getElementById('player2-health-bar-inner').style.width = enemy.health + '%';
    }

    // Enemy attack collision
    if (rectangularCollision({ rectangle1: enemy, rectangle2: player }) && enemy.isAttacking) {
        enemy.isAttacking = false;
        player.health -= 10;
        document.getElementById('player1-health-bar-inner').style.width = player.health + '%';
    }
    
    // Projectile collision
    projectiles.forEach((projectile, index) => {
        if (projectile.position.x < 0 || projectile.position.x > canvas.width) {
            setTimeout(() => {
                projectiles.splice(index, 1);
            }, 0);
        }

        // Determine target based on projectile direction
        let target = (projectile.velocity.x > 0) ? enemy : player;
        if (
            projectile.position.x + projectile.width >= target.position.x &&
            projectile.position.x <= target.position.x + target.width &&
            projectile.position.y + projectile.height >= target.position.y &&
            projectile.position.y <= target.position.y + target.height
        ) {
            target.health -= projectile.power;
            const targetHealthBar = (target === player) ? 'player1-health-bar-inner' : 'player2-health-bar-inner';
            document.getElementById(targetHealthBar).style.width = target.health + '%';
            // Remove projectile after hit
            setTimeout(() => {
                projectiles.splice(index, 1);
            }, 0);
        }
    });


    // End game based on health
    if (enemy.health <= 0 || player.health <= 0) {
        determineWinner({player, enemy, timerId});
    }
}

animate();

window.addEventListener('keydown', (event) => {
    switch (event.key) {
        case 'd':
            keys.d.pressed = true;
            player.last_key = 'd';
            break;
        case 'a':
            keys.a.pressed = true;
            player.last_key = 'a';
            break;
        case 'w':
            if (player.velocity.y === 0) player.velocity.y = -20;
            break;
        case ' ': // Player 1 Basic Attack
            player.attack();
            break;
        case 'Shift': // Player 1 Special Attack
            player.specialAttack();
            break;

        case 'ArrowRight':
            keys.ArrowRight.pressed = true;
            enemy.last_key = 'ArrowRight';
            break;
        case 'ArrowLeft':
            keys.ArrowLeft.pressed = true;
            enemy.last_key = 'ArrowLeft';
            break;
        case 'ArrowUp':
            if (enemy.velocity.y === 0) enemy.velocity.y = -20;
            break;
        case 'k':
            enemy.attack();
            break;
        case 'l':
            enemy.specialAttack();
            break;
    }
});

window.addEventListener('keyup', (event) => {
    switch (event.key) {
        case 'd':
            keys.d.pressed = false;
            break;
        case 'a':
            keys.a.pressed = false;
            break;
        
        // Enemy keys
        case 'ArrowRight':
            keys.ArrowRight.pressed = false;
            break;
        case 'ArrowLeft':
            keys.ArrowLeft.pressed = false;
            break;
    }
});
