module.exports = {
  apps: [
    {
      name: 'waimai-team',
      script: '.output/server/index.mjs',
      cwd: './',
      env: {
        NODE_ENV: 'production',
        PORT: 3218,
        NITRO_PORT: 3218,
        HOST: '127.0.0.1',
        DATABASE_URL: 'file:/www/wwwroot/waimai-team/data/prod.db',
      },
      max_memory_restart: '500M',
      autorestart: true,
      watch: false,
    },
  ],
}
