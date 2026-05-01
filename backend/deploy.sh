#!/bin/bash

# Скрипт деплоя для сервера Маселко Backend

echo "🚀 Начало развертывания Маселко Backend на сервере..."

# Установка Node.js (если не установлен)
if ! command -v node &> /dev/null; then
    echo "📦 Установка Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

# Установка PM2 (для управления процессом)
if ! command -v pm2 &> /dev/null; then
    echo "📦 Установка PM2..."
    sudo npm install -g pm2
fi

# Переход в директорию проекта
cd ~/maselko-backend || exit

# Установка зависимостей
echo "📦 Установка зависимостей..."
npm install

# Создание .env файла, если его нет
if [ ! -f .env ]; then
    echo "📝 Создание .env файла..."
    cat > .env << EOF
PORT=3000
NODE_ENV=production
JWT_SECRET=$(openssl rand -base64 32)
DB_PATH=./database/maselko.db
EOF
fi

# Инициализация базы данных
echo "🗄️ Инициализация базы данных..."
npm run init-db

# Остановка старого процесса
pm2 stop maselko-api || true
pm2 delete maselko-api || true

# Запуск приложения через PM2
echo "🚀 Запуск приложения..."
pm2 start src/index.js --name maselko-api
pm2 save
pm2 startup

echo "✅ Развертывание завершено!"
echo "🌐 API доступен по адресу: http://$(curl -s ifconfig.me):3000"
echo "📊 Проверить статус: pm2 status"
echo "📝 Посмотреть логи: pm2 logs maselko-api"
