module.exports = {
  apps: [
    {
      name: "AIService",
      cwd: "./backend_2/AIService",
      script: "server.js",
      interpreter: "node",
      watch: true,
      autorestart: true
    },
    {
      name: "APIGateway",
      cwd: "./backend_2/APIGateway",
      script: "server.js",
      interpreter: "node",
      watch: true,
      autorestart: true
    },
    {
      name: "ChallengeService",
      cwd: "./backend_2/ChallengeService",
      script: "server.js",
      interpreter: "node",
      watch: true,
      autorestart: true
    },
    {
      name: "JudgeService",
      cwd: "./backend_2/JudgeService",
      script: "server.js",
      interpreter: "node",
      watch: true,
      autorestart: true
    },
    {
      name: "SandBoxOrchestrator",
      cwd: "./backend_2/SandBoxOrchestrator",
      script: "server.js",
      interpreter: "node",
      watch: true,
      autorestart: true
    },
    {
      name: "UserService",
      cwd: "./backend_2/UserService",
      script: "server.js",
      interpreter: "node",
      watch: true,
      autorestart: true
    }
  ]
};