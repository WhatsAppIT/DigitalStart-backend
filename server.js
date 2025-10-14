require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require("cookie-parser");
const { reqLogger, errorLogger } = require("./middlewares/logger.js");
const routerSendEmail = require("./routes/send-email.js");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, '../DigitalStart/dist')));

app.use(reqLogger);

// Маршруты

app.post('/send-email', routerSendEmail);
// website
app.get('/website', (req, res) => {
    res.sendFile(path.join(__dirname, '../DigitalStart/dist/websait.html'));
});
// context
app.get('/context', (req, res) => {
    res.sendFile(path.join(__dirname, '../DigitalStart/dist/context.html'));
});
// target
app.get('/target', (req, res) => {
    res.sendFile(path.join(__dirname, '../DigitalStart/dist/target.html'));
});
// smm
app.get('/smm', (req, res) => {
    res.sendFile(path.join(__dirname, '../DigitalStart/dist/smm.html'));
});
// 404
app.use((req, res, next) => {
    res.status(404).sendFile(path.join(__dirname, '../DigitalStart/dist/404.html'));
});
// 500 НЕ РАБОТАЕТ
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).sendFile(path.join(__dirname, '../DigitalStart/dist/500.html'));
});

app.use(errorLogger);

// Запуск сервера
app.listen(PORT, () => {
    console.log('🚀 Сервер запущен на порту:', PORT);
});