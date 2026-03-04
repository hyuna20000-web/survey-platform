FROM node:20-slim

WORKDIR /app

# Prisma 엔진 구동에 필요한 openssl 설치 (slim 버전 기준)
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY . .

RUN npx prisma generate

EXPOSE 3001

CMD ["npm", "start"]