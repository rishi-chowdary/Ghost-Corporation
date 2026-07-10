module.exports = {
  apps: [
    {
      name: "ghost-bot",
      script: "npm",
      args: "run dev:bot",
      cwd: "/home/rishichowdary/.gemini/antigravity-ide/scratch/ghost-corp",
      watch: false,
      autorestart: true,
      max_restarts: 10,
      env: {
        NODE_ENV: "development",
      }
    },
    {
      name: "ghost-dashboard",
      script: "npm",
      args: "run dev:dashboard",
      cwd: "/home/rishichowdary/.gemini/antigravity-ide/scratch/ghost-corp",
      watch: false,
      autorestart: true,
      max_restarts: 10,
      env: {
        NODE_ENV: "development",
      }
    },
    {
      name: "ghost-api",
      script: "npm",
      args: "run dev:api",
      cwd: "/home/rishichowdary/.gemini/antigravity-ide/scratch/ghost-corp",
      watch: false,
      autorestart: true,
      max_restarts: 10,
      env: {
        NODE_ENV: "development",
      }
    }
  ]
};
