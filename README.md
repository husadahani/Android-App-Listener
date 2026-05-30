# 📱 AppListener

Real-time Android notification listener & web dashboard via **Termux:API** + **Node.js** + **Socket.io**.

## Features
- 🔄 Real-time synchronization using WebSocket (Socket.io)
- 📊 Notification logs saved automatically to local `.jsonl` files (`logs/`)
- 🔍 Package filter configuration (e.g., Whatsapp, Telegram)
- 💻 Responsive web dashboard

## Prerequisites
1. **Android Device** with **Termux** & **Termux:API** app installed.
2. Grant notification access to **Termux:API**.
3. Install **Termux:API package** inside Termux:
   ```bash
   pkg install termux-api
   ```
4. **Node.js** installed inside Termux:
   ```bash
   pkg install nodejs
   ```

## Installation
1. Clone / copy the project files to your directory.
2. Install dependencies:
   ```bash
   npm install
   ```

## Configuration & Usage
Start the listener and dashboard:
```bash
npm start
```
Or for development with auto-reload:
```bash
npm run dev
```

### Environment Variables
You can customize options before running:
- `PORT`: Server port (default: `3030`)
- `POLL`: Interval checking for notifications in milliseconds (default: `2000`)
- `FILTER`: Comma-separated package names to listen to (e.g., `com.whatsapp,org.telegram.messenger`)

Example:
```bash
PORT=8080 POLL=1000 FILTER=com.whatsapp npm start
```

## Logs
Logs are kept in the `./logs/` directory, grouped hourly in `.jsonl` format.
