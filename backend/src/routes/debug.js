const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

let requestLogs = [];

// Middleware для логирования
const logRequest = (req, res, next) => {
  requestLogs.push({
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    body: req.body,
    headers: req.headers
  });

  // Храним только последние 50 запросов
  if (requestLogs.length > 50) {
    requestLogs = requestLogs.slice(-50);
  }

  next();
};

// Endpoint для просмотра логов
router.get('/logs', (req, res) => {
  res.json({
    logs: requestLogs,
    count: requestLogs.length
  });
});

// Endpoint для очистки логов
router.post('/logs/clear', (req, res) => {
  requestLogs = [];
  res.json({ message: 'Logs cleared' });
});

module.exports = { router, logRequest };
