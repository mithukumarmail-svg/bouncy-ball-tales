// Ball transformation forms inspired by Bounce Tales
export const BALL_FORMS = {
  rubber: {
    id: 'rubber',
    name: 'Rubber',
    badge: '🔴 Rubber',
    radius: 20,
    gravity: 1280,
    moveAccel: 1750,
    airAccel: 1150,
    maxSpeed: 340,
    jumpSpeed: 540,
    restitution: 0.48,
    waterBuoyancy: 1750, // floats gently on water
    canSmash: false,
    friction: 0.88,
  },
  rock: {
    id: 'rock',
    name: 'Rock',
    badge: '🪨 Rock',
    radius: 22,
    gravity: 1850,
    moveAccel: 1500,
    airAccel: 850,
    maxSpeed: 280,
    jumpSpeed: 470,
    restitution: 0.12,
    waterBuoyancy: 450, // sinks in water
    canSmash: true,
    friction: 0.9,
  },
  beach: {
    id: 'beach',
    name: 'Beach',
    badge: '🏖️ Beach',
    radius: 23,
    gravity: 780,
    moveAccel: 1650,
    airAccel: 1350,
    maxSpeed: 320,
    jumpSpeed: 480,
    restitution: 0.72,
    waterBuoyancy: 2300, // pops right out of water
    canSmash: false,
    friction: 0.91,
  },
};
