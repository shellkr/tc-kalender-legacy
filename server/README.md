# Calendar Backend Server

Simple Node.js/Express backend for storing encrypted user settings.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
node server/index.js
```

The server will run on port 3001 by default.

## Deployment

For nginx/podman deployment:

1. Build a container or copy files to your server
2. Ensure Node.js is installed
3. Run `node server/index.js`
4. Configure nginx to proxy requests to port 3001

Example nginx config:
```nginx
location /api/ {
    proxy_pass http://localhost:3001/api/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
}
```

## Storage

- User credentials: `server/storage/users/`
- Encrypted settings: `server/storage/settings/`
- Encryption key: `server/storage/.encryption_key` (generated on first run)

## Security

- Passwords are hashed with bcrypt
- Settings files are encrypted with AES-256-CBC
- Encryption key is generated once on installation
