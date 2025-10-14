require('dotenv').config();
const router = require('express').Router();
const nodemailer = require('nodemailer');

// Создание транспортера для Mail почты
let transporter;
async function createTransporter() {
    try {
        transporter = nodemailer.createTransport({
            host: 'smtp.mail.ru',
            port: 465,
            secure: true, // true для 465, false для других портов
            auth: {
                user: process.env.MAIL_EMAIL, 
                pass: process.env.MAIL_PASSWORD,
            },
            debug: true,
            logger: true
        });
        // Проверяем соединение
        await transporter.verify();
    } catch (error) {
        console.error('❌ Ошибка подключения к Mail SMTP:', error.message);
    }
}

// Инициализируем транспортер
createTransporter();

router.post('/send-email', async (req, res) => {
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

module.exports = router;