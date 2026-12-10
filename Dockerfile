FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
CMD ["sh", "-c", "npm run dev -- --address $SERVER_HOST --port $SERVER_PORT --dir $PHOTO_DIR"]
