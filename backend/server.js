require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const { sequelize } = require('./models');
const { User, Exam, Question, Answer, Result, OptimizationTask } = require('./models');
const { authenticate, authorize } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3001;
const GA_SERVICE_URL = process.env.GA_SERVICE_URL || 'http://localhost:5000/api/optimize';

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ============================================
// АУТЕНТИФИКАЦИЯ
// ============================================

// Регистрация
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password, full_name } = req.body;

        if (!username || !password || !full_name) {
            return res.status(400).json({ error: 'Все поля обязательны' });
        }

        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.status(409).json({ error: 'Пользователь с таким логином уже существует' });
        }

        const user = await User.create({
            username,
            password_hash: password, // Хэш создаётся в хуке модели
            role: 'student',
            full_name
        });

        const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );

        res.status(201).json({
            status: 'success',
            token,
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Ошибка регистрации: ' + error.message });
    }
});

// Вход
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = await User.findOne({ where: { username } });
        if (!user) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }

        const isValidPassword = await user.checkPassword(password);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );

        res.json({
            status: 'success',
            token,
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Ошибка входа: ' + error.message });
    }
});

// Текущий пользователь
app.get('/api/auth/me', authenticate, async (req, res) => {
    res.json({ status: 'success', user: req.user.toJSON() });
});

// ============================================
// ЭКЗАМЕНЫ (CRUD)
// ============================================

// Получить все экзамены
app.get('/api/exams', authenticate, async (req, res) => {
    try {
        const exams = await Exam.findAll({
            include: [
                { model: User, as: 'author', attributes: ['id', 'username', 'full_name'] },
                {
                    model: Question,
                    as: 'questions',
                    attributes: req.user.role === 'student' ? { exclude: ['correct_answer_index'] } : undefined,
                    include: [{ model: Answer, as: 'answers' }]
                }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json({ status: 'success', data: exams });
    } catch (error) {
        console.error('Get exams error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Получить один экзамен
app.get('/api/exams/:id', authenticate, async (req, res) => {
    try {
        const exam = await Exam.findByPk(req.params.id, {
            include: [
                { model: User, as: 'author', attributes: ['id', 'username', 'full_name'] },
                {
                    model: Question,
                    as: 'questions',
                    attributes: req.user.role === 'student' ? { exclude: ['correct_answer_index'] } : undefined,
                    include: [{ model: Answer, as: 'answers' }]
                }
            ]
        });

        if (!exam) {
            return res.status(404).json({ error: 'Экзамен не найден' });
        }

        res.json({ status: 'success', data: exam });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Создать экзамен (только teacher, admin, manager)
app.post('/api/exams', authenticate, authorize('teacher', 'admin', 'manager'), async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const { title, duration_minutes, questions } = req.body;

        if (!title || !questions || !Array.isArray(questions) || questions.length === 0) {
            await transaction.rollback();
            return res.status(400).json({ error: 'Необходимо указать название и вопросы экзамена' });
        }

        // Создаём экзамен
        const exam = await Exam.create({
            title,
            duration_minutes: duration_minutes || 30,
            author_id: req.user.id
        }, { transaction });

        // Создаём вопросы и ответы
        for (const q of questions) {
            const question = await Question.create({
                exam_id: exam.id,
                text: q.text,
                correct_answer_index: q.correct_answer_index || 0
            }, { transaction });

            if (q.answers && Array.isArray(q.answers)) {
                for (let i = 0; i < q.answers.length; i++) {
                    await Answer.create({
                        question_id: question.id,
                        text: q.answers[i],
                        order_index: i
                    }, { transaction });
                }
            }
        }

        await transaction.commit();

        // Возвращаем полный экзамен с вопросами и ответами
        const fullExam = await Exam.findByPk(exam.id, {
            include: [
                { model: Question, as: 'questions', include: [{ model: Answer, as: 'answers' }] }
            ]
        });

        res.status(201).json({ status: 'success', data: fullExam });
    } catch (error) {
        await transaction.rollback();
        console.error('Create exam error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Обновить экзамен
app.put('/api/exams/:id', authenticate, authorize('teacher', 'admin', 'manager'), async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const exam = await Exam.findByPk(req.params.id);
        if (!exam) {
            await transaction.rollback();
            return res.status(404).json({ error: 'Экзамен не найден' });
        }

        if (exam.author_id !== req.user.id && req.user.role !== 'admin') {
            await transaction.rollback();
            return res.status(403).json({ error: 'Нет прав на редактирование' });
        }

        const { title, duration_minutes, questions } = req.body;

        await exam.update({ title, duration_minutes }, { transaction });

        // Удаляем старые вопросы и ответы (каскадно)
        await Question.destroy({ where: { exam_id: exam.id }, transaction });

        // Создаём новые
        if (questions && Array.isArray(questions)) {
            for (const q of questions) {
                const question = await Question.create({
                    exam_id: exam.id,
                    text: q.text,
                    correct_answer_index: q.correct_answer_index || 0
                }, { transaction });

                if (q.answers && Array.isArray(q.answers)) {
                    for (let i = 0; i < q.answers.length; i++) {
                        await Answer.create({
                            question_id: question.id,
                            text: q.answers[i],
                            order_index: i
                        }, { transaction });
                    }
                }
            }
        }

        await transaction.commit();

        const fullExam = await Exam.findByPk(exam.id, {
            include: [
                { model: Question, as: 'questions', include: [{ model: Answer, as: 'answers' }] }
            ]
        });

        res.json({ status: 'success', data: fullExam });
    } catch (error) {
        await transaction.rollback();
        console.error('Update exam error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Удалить экзамен
app.delete('/api/exams/:id', authenticate, authorize('teacher', 'admin', 'manager'), async (req, res) => {
    try {
        const exam = await Exam.findByPk(req.params.id);
        if (!exam) {
            return res.status(404).json({ error: 'Экзамен не найден' });
        }

        if (exam.author_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Нет прав на удаление' });
        }

        await exam.destroy();
        res.json({ status: 'success', message: 'Экзамен удалён' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// РЕЗУЛЬТАТЫ ЭКЗАМЕНОВ
// ============================================

// Пройти экзамен (сохранить результат)
app.post('/api/exams/:id/submit', authenticate, authorize('student'), async (req, res) => {
    try {
        const exam = await Exam.findByPk(req.params.id, {
            include: [{ model: Question, as: 'questions', include: [{ model: Answer, as: 'answers' }] }]
        });

        if (!exam) {
            return res.status(404).json({ error: 'Экзамен не найден' });
        }

        const { answers } = req.body; // { questionId: answerIndex, ... }

        let score = 0;
        const total = exam.questions.length;

        for (const question of exam.questions) {
            const userAnswer = answers[question.id];
            if (userAnswer === question.correct_answer_index) {
                score++;
            }
        }

        const result = await Result.create({
            exam_id: exam.id,
            student_id: req.user.id,
            score,
            total
        });

        const percentage = Math.round((score / total) * 100);
        let grade = 'неудовлетворительно';
        if (percentage >= 90) grade = 'отлично';
        else if (percentage >= 75) grade = 'хорошо';
        else if (percentage >= 60) grade = 'удовлетворительно';

        res.json({
            status: 'success',
            data: {
                id: result.id,
                score,
                total,
                percentage,
                grade,
                exam_title: exam.title
            }
        });
    } catch (error) {
        console.error('Submit exam error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Получить мои результаты (студент)
app.get('/api/results/my', authenticate, authorize('student'), async (req, res) => {
    try {
        const results = await Result.findAll({
            where: { student_id: req.user.id },
            include: [{ model: Exam, as: 'exam', attributes: ['id', 'title', 'duration_minutes'] }],
            order: [['createdAt', 'DESC']]
        });
        res.json({ status: 'success', data: results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Получить все результаты (преподаватель/админ)
app.get('/api/results', authenticate, authorize('teacher', 'admin', 'manager'), async (req, res) => {
    try {
        const results = await Result.findAll({
            include: [
                { model: Exam, as: 'exam', attributes: ['id', 'title'] },
                { model: User, as: 'student', attributes: ['id', 'username', 'full_name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json({ status: 'success', data: results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ОПТИМИЗАЦИЯ (ГА)
// ============================================

// Запустить оптимизацию и сохранить результат в БД
app.post('/api/optimize', authenticate, authorize('manager', 'admin', 'teacher'), async (req, res) => {
    try {
        const { project_name, tasks, developers, params } = req.body;

        if (!project_name || !tasks || !developers) {
            return res.status(400).json({ error: 'Необходимо указать project_name, tasks и developers' });
        }

        console.log('🔄 Запуск оптимизации для проекта:', project_name);

        // Запрос к Python микросервису
        const gaResponse = await axios.post(GA_SERVICE_URL, { tasks, developers, params });

        if (gaResponse.data.status !== 'success') {
            return res.status(500).json({ error: 'Ошибка в микросервисе ГА' });
        }

        // Сохраняем в БД
        const optimization = await OptimizationTask.create({
            project_name,
            tasks_json: tasks,
            developers_json: developers,
            result_json: gaResponse.data.result
        });

        console.log('✅ Оптимизация сохранена в БД, ID:', optimization.id);

        res.json({
            status: 'success',
            optimization_id: optimization.id,
            result: gaResponse.data.result,
            stats: gaResponse.data.stats
        });
    } catch (error) {
        console.error('Optimize error:', error.message);
        if (error.response?.status === 400) {
            res.status(400).json({ error: error.response.data?.error || 'Некорректные данные для расчёта' });
        } else if (error.response) {
            res.status(500).json({ error: 'Ошибка расчётного микросервиса' });
        } else {
            res.status(500).json({ error: 'Не удалось выполнить оптимизацию: ' + error.message });
        }
    }
});

// Получить историю оптимизаций
app.get('/api/optimizations', authenticate, authorize('manager', 'admin', 'teacher'), async (req, res) => {
    try {
        const optimizations = await OptimizationTask.findAll({
            order: [['createdAt', 'DESC']],
            limit: 50
        });
        res.json({ status: 'success', data: optimizations });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Получить одну оптимизацию
app.get('/api/optimizations/:id', authenticate, authorize('manager', 'admin', 'teacher'), async (req, res) => {
    try {
        const optimization = await OptimizationTask.findByPk(req.params.id);
        if (!optimization) {
            return res.status(404).json({ error: 'Оптимизация не найдена' });
        }
        res.json({ status: 'success', data: optimization });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Старый эндпоинт (для совместимости с frontend)
app.post('/api/optimize-schedule', authenticate, authorize('manager', 'admin', 'teacher'), async (req, res) => {
    try {
        const response = await axios.post(GA_SERVICE_URL, req.body);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: 'GA service unavailable' });
    }
});

// ============================================
// СТАТИСТИКА (для дашборда)
// ============================================
app.get('/api/stats', authenticate, async (req, res) => {
    try {
        const examsCount = await Exam.count();
        const questionsCount = await Question.count();
        const resultsCount = await Result.count();
        const optimizationsCount = await OptimizationTask.count();
        const usersCount = await User.count();

        res.json({
            status: 'success',
            data: {
                exams: examsCount,
                questions: questionsCount,
                results: resultsCount,
                optimizations: optimizationsCount,
                users: usersCount
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ЗАПУСК СЕРВЕРА
// ============================================
async function startServer() {
    try {
        if (!process.env.JWT_SECRET?.trim()) {
            throw new Error('Укажите JWT_SECRET в файле backend/.env');
        }
        await sequelize.authenticate();
        console.log('✅ Подключение к PostgreSQL установлено');

        // Синхронизация моделей (в продакшене лучше использовать миграции)
        await sequelize.sync({ alter: false });
        console.log('✅ Модели синхронизированы с БД');

        app.listen(PORT, () => {
            console.log('='.repeat(60));
            console.log(`🚀 Backend запущен на порту: ${PORT}`);
            console.log(`📡 API: http://localhost:${PORT}/api`);
            console.log(`🗄️  PostgreSQL: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);
            console.log('='.repeat(60));
        });
    } catch (error) {
        console.error('❌ Ошибка запуска сервера:', error);
        process.exit(1);
    }
}

startServer();