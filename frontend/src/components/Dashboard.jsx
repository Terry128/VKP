import { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { statsAPI } from '../services/api';

export default function Dashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadStats() {
            try {
                const response = await statsAPI.get();
                setStats(response.data.data);
            } catch (err) {
                console.error('Stats error:', err);
            } finally {
                setLoading(false);
            }
        }
        loadStats();
    }, []);

    const roleLabels = {
        admin: 'Администратор',
        teacher: 'Преподаватель',
        student: 'Студент',
        manager: 'Руководитель IT'
    };

    if (loading) return <div className="loading">Загрузка...</div>;

    return (
        <div className="dashboard">
            <div className="welcome-card">
                <h1>Добро пожаловать, {user?.full_name}!</h1>
                <p>Роль: <strong>{roleLabels[user?.role]}</strong></p>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">📝</div>
                    <div className="stat-info">
                        <div className="stat-value">{stats?.exams || 0}</div>
                        <div className="stat-label">Экзаменов в системе</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">❓</div>
                    <div className="stat-info">
                        <div className="stat-value">{stats?.questions || 0}</div>
                        <div className="stat-label">Вопросов создано</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">✅</div>
                    <div className="stat-info">
                        <div className="stat-value">{stats?.results || 0}</div>
                        <div className="stat-label">Экзаменов пройдено</div>
                    </div>
                </div>

                {(user?.role === 'manager' || user?.role === 'admin' || user?.role === 'teacher') && (
                    <div className="stat-card highlight">
                        <div className="stat-icon">🧬</div>
                        <div className="stat-info">
                            <div className="stat-value">{stats?.optimizations || 0}</div>
                            <div className="stat-label">Оптимизаций выполнено</div>
                        </div>
                    </div>
                )}

                <div className="stat-card">
                    <div className="stat-icon">👥</div>
                    <div className="stat-info">
                        <div className="stat-value">{stats?.users || 0}</div>
                        <div className="stat-label">Пользователей в системе</div>
                    </div>
                </div>
            </div>

            <div className="features-grid">
                <div className="feature-card">
                    <h3>📝 Модуль онлайн-экзаменов</h3>
                    <p>Создание и прохождение экзаменов с автоматической проверкой результатов.</p>
                    <a href="/exams" className="feature-link">Перейти к экзаменам →</a>
                </div>

                {(user?.role === 'manager' || user?.role === 'admin' || user?.role === 'teacher') && (
                    <div className="feature-card highlight">
                        <h3>🧬 Генетический алгоритм</h3>
                        <p>Оптимизация распределения задач разработки ПО между исполнителями с учётом компетенций и загрузки.</p>
                        <a href="/optimizer" className="feature-link">Запустить оптимизацию →</a>
                    </div>
                )}

                <div className="feature-card">
                    <h3>📊 Результаты экзаменов</h3>
                    <p>Сохранённые оценки и количество правильных ответов.</p>
                    <a href={user?.role === 'student' ? '/my-results' : '/results'}
                        className="feature-link">Посмотреть результаты →</a>
                </div>
            </div>
        </div>
    );
}
