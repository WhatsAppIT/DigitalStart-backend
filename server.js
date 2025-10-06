require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');
const cookieParser = require("cookie-parser");
const { reqLogger, errorLogger } = require("./middlewares/logger.js");
const NotFoundError = require("./errors/NotFoundError.js");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
// app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static('public'));

app.use(reqLogger);

// Создание транспортера для Mail почты
let transporter;

async function createTransporter() {
    try {
        transporter = nodemailer.createTransport({
            host: 'smtp.mail.ru',
            port: 465,
            secure: true, // true для 465, false для других портов
            auth: {
                user: process.env.MAIL_EMAIL, // digitalstart.agent@yandex.ru
                pass: process.env.MAIL_PASSWORD, // пароль приложения
            },
            debug: true,
            logger: true
        });

        // Проверяем соединение
        await transporter.verify();
        // console.log('✅ Подключение к Mail SMTP успешно установлено');
        
    } catch (error) {
        console.error('❌ Ошибка подключения к Mail SMTP:', error.message);
        // console.log('💡 Убедитесь что:');
        // console.log('   - Включена двухфакторная аутентификация');
        // console.log('   - Создан пароль приложения в настройках Mail ID');
        // console.log('   - Переменные MAIL_EMAIL и MAIL_PASSWORD установлены в .env');
    }
}

// Инициализируем транспортер
createTransporter();

// Маршруты
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// app.get('/test', (req, res) => {
//     res.json({ 
//         message: 'Сервер работает!', 
//         timestamp: new Date().toISOString(),
//         smtp_configured: !!transporter,
//         email_from: process.env.MAIL_EMAIL || 'не настроено'
//     });
// });

// app.get('/test-email', async (req, res) => {
//     if (!transporter) {
//         return res.status(500).json({ 
//             success: false, 
//             error: 'SMTP не настроен' 
//         });
//     }

//     try {
//         const info = await transporter.sendMail({
//             from: `"Digital Start" <${process.env.MAIL_EMAIL}>`,
//             to: process.env.MAIL_EMAIL, // отправляем на тот же адрес для теста
//             subject: '🧪 Тестовое письмо - проверка работы почты',
//             text: 'Если вы получили это письмо, значит настройка Mail почты прошла успешно!',
//             html: `
//                 <h2>✅ Тест успешен!</h2>
//                 <p>Если вы получили это письмо, значит настройка Mail почты прошла успешно!</p>
//                 <p><small>Отправлено: ${new Date().toLocaleString('ru-RU')}</small></p>
//             `
//         });

//         console.log('✅ Тестовое письмо отправлено:', info.messageId);

//         res.json({ 
//             success: true, 
//             messageId: info.messageId,
//             message: 'Тестовое письмо отправлено успешно!'
//         });
//     } catch (error) {
//         console.error('❌ Ошибка отправки тестового письма:', error);
//         res.status(500).json({           success: false, 
//             error: error.message 
//         });
//     }
// });

app.post('/send-email', async (req, res) => {
    if (!transporter) {
        return res.status(500).json({ 
            success: false, 
            error: 'SMTP не настроен. Проверьте подключение к Mail почте.' 
        });
    }

    const { name, email, phone, company, budget, services, message } = req.body;

    // Валидация обязательных полей
    if (!name || !phone) {
        return res.status(400).json({ 
            success: false, 
            error: 'Имя и телефон обязательны для заполнения' 
        });
    }

    try {
        // Формируем красивое HTML письмо
        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #007bff; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
                    .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
                    .field { margin-bottom: 15px; }
                    .label { font-weight: bold; color: #495057; }
                    .value { margin-left: 10px; }
                    .services { background: white; padding: 15px; border-radius: 5px; margin: 10px 0; }
                    .footer { text-align: center; margin-top: 20px; color: #6c757d; font-size: 12px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h2>🚀 Новая заявка с сайта Digital Start</h2>
                    </div>
                    <div class="content">
                        <div class="field">
                            <span class="label">👤 Имя:</span>
                            <span class="value">${name}</span>
                        </div>
                        
                        <div class="field">
                            <span class="label">📱 Телефон:</span>
                            <span class="value"><a href="tel:${phone}">${phone}</a></span>
                        </div>
                        
                        ${email ? `
                        <div class="field">
                            <span class="label">📧 Email:</span>
                            <span class="value"><a href="mailto:${email}">${email}</a></span>
                        </div>
                        ` : ''}
                        
                        ${company ? `
                        <div class="field">
                            <span class="label">🏢 Компания:</span>
                            <span class="value">${company}</span>
                        </div>
                        ` : ''}
                        
                        ${budget ? `
                        <div class="field">
                            <span class="label">💰 Бюджет:</span>
                            <span class="value">${budget}</span>
                        </div>
                        ` : ''}
                        
                        ${services && services.length > 0 ? `
                        <div class="field">
                            <span class="label">🛠 Интересующие услуги:</span>
                            <div class="services">
                                ${services.map(service => `<div>• ${service}</div>`).join('')}
                            </div>
                        </div>
                        ` : ''}
                        
                        ${message ? `
                        <div class="field">
                            <span class="label">💬 Сообщение:</span>
                            <div style="margin-top: 10px; padding: 15px; background: white; border-radius: 5px; border-left: 4px solid #007bff;">
                                ${message.replace(/\n/g, '<br>')}
                            </div>
                        </div>
                        ` : ''}
                        
                        <div class="footer">
                            <p>📅 Дата получения: ${new Date().toLocaleString('ru-RU')}</p>
                            <p>Заявка отправлена с сайта Digital Start</p>
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `;

        // Текстовая версия письма
        const textContent = `
🚀 НОВАЯ ЗАЯВКА С САЙТА DIGITAL START

👤 Имя: ${name}
📱 Телефон: ${phone}
${email ? `📧 Email: ${email}\n` : ''}
${company ? `🏢 Компания: ${company}\n` : ''}
${budget ? `💰 Бюджет: ${budget}\n` : ''}
${services && services.length > 0 ? `🛠 Услуги: ${services.join(', ')}\n` : ''}
${message ? `💬 Сообщение:\n${message}\n` : ''}

📅 Дата: ${new Date().toLocaleString('ru-RU')}
        `.trim();

        const info = await transporter.sendMail({
            from: `"Digital Start - Заявки" <${process.env.MAIL_EMAIL}>`,
            to: process.env.MAIL_EMAIL,
            subject: `🚀 Новая заявка от ${name} | Бюджет: ${budget || 'не указан'}`,
            text: textContent,
            html: htmlContent,
            replyTo: email || undefined
        });

        console.log('✅ Заявка отправлена успешно:', info.messageId);
        console.log('📋 Данные заявки:', { name, phone, company, budget, services });

        res.json({ 
            success: true, 
            messageId: info.messageId,
            message: 'Заявка успешно отправлена!' 
        });

    } catch (error) {
        console.error('❌ Ошибка отправки заявки:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Не удалось отправить заявку. Попробуйте позже.' 
        });
    }
});

// Обработка 404
app.use((req, res) => {
    res.status(404).json({ error: 'Страница не найдена' });
});
// app.use("*", (req, res, next) => 
//     next(new NotFoundError("Страница не найдена"))
// );

app.use(errorLogger);

// Запуск сервера
app.listen(PORT, () => {
    console.log('🚀 Сервер запущен на порту:', PORT);
    // console.log('🌐 Доступен по адресу: http://localhost:' + PORT);
    // console.log('📧 Используется Mail почта:', process.env.MAIL_EMAIL || 'не настроено');
    // console.log('🧪 Тест почты: http://localhost:' + PORT + '/test-email');
});