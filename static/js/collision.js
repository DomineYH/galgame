/**
 * Collision Detection Module
 * Handles all collision detection between game entities
 */

class CollisionSystem {
    constructor(game) {
        this.game = game;
        this.collisionEvents = [];
    }

    /**
     * Rectangle collision detection
     * @param {Object} a - First entity with x, y, width, height
     * @param {Object} b - Second entity with x, y, width, height
     * @returns {boolean} - Whether collision occurred
     */
    rectCollision(a, b) {
        const aLeft = a.x - (a.width || 0) / 2;
        const aRight = a.x + (a.width || 0) / 2;
        const aTop = a.y - (a.height || 0) / 2;
        const aBottom = a.y + (a.height || 0) / 2;

        const bLeft = b.x - (b.width || 0) / 2;
        const bRight = b.x + (b.width || 0) / 2;
        const bTop = b.y - (b.height || 0) / 2;
        const bBottom = b.y + (b.height || 0) / 2;

        return aLeft < bRight && aRight > bLeft && aTop < bBottom && aBottom > bTop;
    }

    /**
     * Circle collision detection
     * @param {Object} a - First entity with x, y, radius
     * @param {Object} b - Second entity with x, y, radius
     * @returns {boolean} - Whether collision occurred
     */
    circleCollision(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return dist < (a.radius || 0) + (b.radius || 0);
    }

    /**
     * Point in rectangle check
     * @param {number} x - Point X
     * @param {number} y - Point Y
     * @param {Object} rect - Rectangle with x, y, width, height
     * @returns {boolean} - Whether point is inside rectangle
     */
    pointInRect(x, y, rect) {
        const left = rect.x - rect.width / 2;
        const right = rect.x + rect.width / 2;
        const top = rect.y - rect.height / 2;
        const bottom = rect.y + rect.height / 2;

        return x >= left && x <= right && y >= top && y <= bottom;
    }

    /**
     * Point in circle check
     * @param {number} x - Point X
     * @param {number} y - Point Y
     * @param {Object} circle - Circle with x, y, radius
     * @returns {boolean} - Whether point is inside circle
     */
    pointInCircle(x, y, circle) {
        const dx = x - circle.x;
        const dy = y - circle.y;
        return Math.sqrt(dx * dx + dy * dy) <= circle.radius;
    }

    /**
     * Check player bullet vs enemy collisions
     * @param {Array} bullets - Player bullets array
     * @param {Array} enemies - Enemies array
     * @returns {Array} - Array of collision events {bullet, enemy, index}
     */
    checkBulletEnemyCollisions(bullets, enemies) {
        const collisions = [];

        for (let i = bullets.length - 1; i >= 0; i--) {
            const bullet = bullets[i];

            for (let j = enemies.length - 1; j >= 0; j--) {
                const enemy = enemies[j];

                if (this.rectCollision(bullet, enemy)) {
                    collisions.push({
                        bullet: bullet,
                        enemy: enemy,
                        bulletIndex: i,
                        enemyIndex: j
                    });
                    break; // Bullet can only hit one enemy
                }
            }
        }

        return collisions;
    }

    /**
     * Check enemy bullet vs player collisions
     * @param {Array} bullets - Enemy bullets array
     * @param {Object} player - Player object
     * @returns {Array} - Array of bullets that hit the player
     */
    checkEnemyBulletPlayerCollisions(bullets, player) {
        if (!player || player.invincibleTime > 0) {
            return [];
        }

        const hits = [];

        for (let i = bullets.length - 1; i >= 0; i--) {
            const bullet = bullets[i];

            if (this.rectCollision(bullet, player)) {
                hits.push({
                    bullet: bullet,
                    index: i
                });
            }
        }

        return hits;
    }

    /**
     * Check player vs enemy collisions
     * @param {Object} player - Player object
     * @param {Array} enemies - Enemies array
     * @returns {Array} - Array of enemies that collided with player
     */
    checkPlayerEnemyCollisions(player, enemies) {
        if (!player || player.invincibleTime > 0) {
            return [];
        }

        const collisions = [];

        for (let i = enemies.length - 1; i >= 0; i--) {
            const enemy = enemies[i];

            if (this.rectCollision(player, enemy)) {
                collisions.push({
                    enemy: enemy,
                    index: i
                });
            }
        }

        return collisions;
    }

    /**
     * Check player vs powerup collisions
     * @param {Object} player - Player object
     * @param {Array} powerups - Powerups array
     * @returns {Array} - Array of powerups collected
     */
    checkPlayerPowerupCollisions(player, powerups) {
        if (!player) return [];

        const collected = [];

        for (let i = powerups.length - 1; i >= 0; i--) {
            const powerup = powerups[i];

            if (this.rectCollision(player, powerup)) {
                collected.push({
                    powerup: powerup,
                    index: i
                });
            }
        }

        return collected;
    }

    /**
     * Check all game collisions
     * @param {Object} gameState - Current game state
     * @returns {Object} - All collision results
     */
    checkAllCollisions(gameState) {
        const results = {
            bulletEnemy: [],
            enemyBulletPlayer: [],
            playerEnemy: [],
            playerPowerup: []
        };

        // Player bullets vs enemies
        results.bulletEnemy = this.checkBulletEnemyCollisions(
            gameState.playerBullets || [],
            gameState.enemies || []
        );

        // Enemy bullets vs player
        results.enemyBulletPlayer = this.checkEnemyBulletPlayerCollisions(
            gameState.enemyBullets || [],
            gameState.player
        );

        // Player vs enemies
        results.playerEnemy = this.checkPlayerEnemyCollisions(
            gameState.player,
            gameState.enemies || []
        );

        // Player vs powerups
        results.playerPowerup = this.checkPlayerPowerupCollisions(
            gameState.player,
            gameState.powerups || []
        );

        return results;
    }

    /**
     * Get collision rectangle from entity
     * @param {Object} entity - Entity with x, y, width, height
     * @returns {Object} - Collision rectangle
     */
    getCollisionRect(entity) {
        return {
            left: entity.x - (entity.width || 0) / 2,
            right: entity.x + (entity.width || 0) / 2,
            top: entity.y - (entity.height || 0) / 2,
            bottom: entity.y + (entity.height || 0) / 2,
            x: entity.x,
            y: entity.y,
            width: entity.width || 0,
            height: entity.height || 0
        };
    }

    /**
     * Check if entity is off screen
     * @param {Object} entity - Entity with x, y
     * @param {number} margin - Margin outside screen
     * @returns {boolean} - Whether entity is off screen
     */
    isOffScreen(entity, margin = 50) {
        const canvas = this.game.canvas;
        return entity.y < -margin ||
               entity.y > canvas.height + margin ||
               entity.x < -margin ||
               entity.x > canvas.width + margin;
    }

    /**
     * Line segment intersection test
     * @param {Object} line1 - First line {x1, y1, x2, y2}
     * @param {Object} line2 - Second line {x1, y1, x2, y2}
     * @returns {Object|null} - Intersection point or null
     */
    lineIntersection(line1, line2) {
        const x1 = line1.x1, y1 = line1.y1, x2 = line1.x2, y2 = line1.y2;
        const x3 = line2.x1, y3 = line2.y1, x4 = line2.x2, y4 = line2.y2;

        const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
        if (denom === 0) return null; // Parallel lines

        const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
        const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;

        if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
            return {
                x: x1 + ua * (x2 - x1),
                y: y1 + ua * (y2 - y1)
            };
        }

        return null;
    }

    /**
     * Ray vs rectangle collision
     * @param {Object} ray - Ray {x, y, dx, dy}
     * @param {Object} rect - Rectangle {x, y, width, height}
     * @returns {Object|null} - Collision info or null
     */
    rayRectCollision(ray, rect) {
        const rLeft = rect.x - rect.width / 2;
        const rRight = rect.x + rect.width / 2;
        const rTop = rect.y - rect.height / 2;
        const rBottom = rect.y + rect.height / 2;

        // Check intersection with each side
        const sides = [
            { x1: rLeft, y1: rTop, x2: rRight, y2: rTop },     // Top
            { x1: rRight, y1: rTop, x2: rRight, y2: rBottom }, // Right
            { x1: rRight, y1: rBottom, x2: rLeft, y2: rBottom }, // Bottom
            { x1: rLeft, y1: rBottom, x2: rLeft, y2: rTop }    // Left
        ];

        let closest = null;
        let closestDist = Infinity;

        for (const side of sides) {
            const intersection = this.lineIntersection(
                { x1: ray.x, y1: ray.y, x2: ray.x + ray.dx * 1000, y2: ray.y + ray.dy * 1000 },
                side
            );

            if (intersection) {
                const dist = Math.sqrt(
                    Math.pow(intersection.x - ray.x, 2) +
                    Math.pow(intersection.y - ray.y, 2)
                );

                if (dist < closestDist) {
                    closestDist = dist;
                    closest = { point: intersection, distance: dist };
                }
            }
        }

        return closest;
    }

    /**
     * Calculate distance between two points
     * @param {number} x1 - First point X
     * @param {number} y1 - First point Y
     * @param {number} x2 - Second point X
     * @param {number} y2 - Second point Y
     * @returns {number} - Distance
     */
    distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Find closest entity to point
     * @param {number} x - Point X
     * @param {number} y - Point Y
     * @param {Array} entities - Array of entities with x, y
     * @returns {Object|null} - Closest entity or null
     */
    findClosest(x, y, entities) {
        let closest = null;
        let closestDist = Infinity;

        for (const entity of entities) {
            const dist = this.distance(x, y, entity.x, entity.y);
            if (dist < closestDist) {
                closestDist = dist;
                closest = entity;
            }
        }

        return closest;
    }

    /**
     * Broad phase collision detection (AABB)
     * Quickly filter out non-colliding pairs
     * @param {Array} groupA - First group of entities
     * @param {Array} groupB - Second group of entities
     * @returns {Array} - Potentially colliding pairs
     */
    broadPhaseCollision(groupA, groupB) {
        const pairs = [];

        for (const a of groupA) {
            for (const b of groupB) {
                if (this.rectCollision(a, b)) {
                    pairs.push({ a, b });
                }
            }
        }

        return pairs;
    }

    /**
     * Create hitbox with offset from entity center
     * @param {Object} entity - Source entity
     * @param {number} offsetX - X offset
     * @param {number} offsetY - Y offset
     * @param {number} width - Hitbox width
     * @param {number} height - Hitbox height
     * @returns {Object} - Hitbox rectangle
     */
    createHitbox(entity, offsetX = 0, offsetY = 0, width, height) {
        return {
            x: entity.x + offsetX,
            y: entity.y + offsetY,
            width: width || entity.width,
            height: height || entity.height
        };
    }

    /**
     * Check if entity collides with any in array
     * @param {Object} entity - Entity to check
     * @param {Array} entities - Array of entities
     * @returns {boolean} - Whether collision occurred
     */
    collidesWithAny(entity, entities) {
        for (const other of entities) {
            if (this.rectCollision(entity, other)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Get all entities colliding with entity
     * @param {Object} entity - Entity to check
     * @param {Array} entities - Array of entities
     * @returns {Array} - Array of colliding entities
     */
    getCollidingEntities(entity, entities) {
        return entities.filter(other => this.rectCollision(entity, other));
    }

    /**
     * Separating Axis Theorem collision for oriented rectangles
     * @param {Object} a - First rectangle with x, y, width, height, rotation
     * @param {Object} b - Second rectangle with x, y, width, height, rotation
     * @returns {boolean} - Whether collision occurred
     */
    satCollision(a, b) {
        const aRotation = a.rotation || 0;
        const bRotation = b.rotation || 0;

        // Get axes for both rectangles
        const axes = [
            { x: Math.cos(aRotation), y: Math.sin(aRotation) },
            { x: Math.cos(aRotation + Math.PI / 2), y: Math.sin(aRotation + Math.PI / 2) },
            { x: Math.cos(bRotation), y: Math.sin(bRotation) },
            { x: Math.cos(bRotation + Math.PI / 2), y: Math.sin(bRotation + Math.PI / 2) }
        ];

        // Get corners of both rectangles
        const aCorners = this.getRotatedRectCorners(a);
        const bCorners = this.getRotatedRectCorners(b);

        // Check each axis
        for (const axis of axes) {
            const aProj = this.projectOnAxis(aCorners, axis);
            const bProj = this.projectOnAxis(bCorners, axis);

            if (!this.overlap(aProj, bProj)) {
                return false; // Separating axis found
            }
        }

        return true; // No separating axis found
    }

    /**
     * Get corners of rotated rectangle
     * @param {Object} rect - Rectangle with x, y, width, height, rotation
     * @returns {Array} - Array of corner points
     */
    getRotatedRectCorners(rect) {
        const hw = rect.width / 2;
        const hh = rect.height / 2;
        const cos = Math.cos(rect.rotation || 0);
        const sin = Math.sin(rect.rotation || 0);

        return [
            { x: rect.x + hw * cos - hh * sin, y: rect.y + hw * sin + hh * cos },
            { x: rect.x - hw * cos - hh * sin, y: rect.y - hw * sin + hh * cos },
            { x: rect.x - hw * cos + hh * sin, y: rect.y - hw * sin - hh * cos },
            { x: rect.x + hw * cos + hh * sin, y: rect.y + hw * sin - hh * cos }
        ];
    }

    /**
     * Project points onto axis
     * @param {Array} points - Array of points
     * @param {Object} axis - Axis {x, y}
     * @returns {Object} - Min and max projection
     */
    projectOnAxis(points, axis) {
        let min = Infinity;
        let max = -Infinity;

        for (const point of points) {
            const proj = point.x * axis.x + point.y * axis.y;
            min = Math.min(min, proj);
            max = Math.max(max, proj);
        }

        return { min, max };
    }

    /**
     * Check if two projections overlap
     * @param {Object} a - First projection {min, max}
     * @param {Object} b - Second projection {min, max}
     * @returns {boolean} - Whether projections overlap
     */
    overlap(a, b) {
        return a.min <= b.max && a.max >= b.min;
    }

    /**
     * Register collision event callback
     * @param {string} eventType - Event type
     * @param {Function} callback - Callback function
     */
    onCollision(eventType, callback) {
        if (!this.collisionEvents[eventType]) {
            this.collisionEvents[eventType] = [];
        }
        this.collisionEvents[eventType].push(callback);
    }

    /**
     * Trigger collision event
     * @param {string} eventType - Event type
     * @param {Object} data - Event data
     */
    triggerEvent(eventType, data) {
        if (this.collisionEvents[eventType]) {
            for (const callback of this.collisionEvents[eventType]) {
                callback(data);
            }
        }
    }

    /**
     * Debug draw collision rectangles
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Array} entities - Entities to draw
     */
    debugDraw(ctx, entities) {
        ctx.save();
        ctx.strokeStyle = '#0f0';
        ctx.lineWidth = 1;

        for (const entity of entities) {
            const rect = this.getCollisionRect(entity);
            ctx.strokeRect(
                rect.left,
                rect.top,
                rect.width,
                rect.height
            );
        }

        ctx.restore();
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CollisionSystem };
}
