module.exports = {
  apps: [
    {
      "name": "applistener",
      "script": "index.js",
      "cwd": "/data/data/com.termux/files/home/projects/AppListener",
      "instances": 1,
      "exec_mode": "fork",
      "watch": false,
      "autorestart": true,
      "max_restarts": 10,
      "env": {
        "NODE_ENV": "production",
        "PORT": 3030,
        "POLL": 2000,
        "FILTER": ""
      },
      "log_date_format": "YYYY-MM-DD HH:mm:ss"
    }
  ]
}
