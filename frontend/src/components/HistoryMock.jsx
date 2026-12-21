import { useState } from 'react';

// Вымышленные данные для идеального скриншота
const mockOptimizations = [
    {
        id: 1042,
        project_name: 'Модуль онлайн-экзамена v1.0 (Текущий)',
        createdAt: '2026-11-19T14:30:00',
        makespan: 36,
        status: 'success',
        schedule: {
            'Иванов (Frontend)': ['Сверстать страницу входа', 'React-компонент таймера'],
            'Петров (Backend)': ['API для создания экзаменов', 'API для прохождения экзамена'],
            'Сидоров (Python)': ['ГА-микросервис на Python'],
            'Кузнецов (QA)': ['Тестирование модуля'],
            'Смирнов (DevOps)': ['БД и миграции', 'CI/CD настройка']
        },
        developer_loads: {
            'Иванов (Frontend)': 20,
            'Петров (Backend)': 36,
            'Сидоров (Python)': 24,
            'Кузнецов (QA)': 15,
            'Смирнов (DevOps)': 18
        },
        max_hours: {
            'Иванов (Frontend)': 40,
            'Петров (Backend)': 40,
            'Сидоров (Python)': 40,
            'Кузнецов (QA)': 30,
            'Смирнов (DevOps)': 20
        }
    },
    {
        id: 1041,
        project_name: 'Мобильное приложение Синергии v2.1',
        createdAt: '2026-11-15T10:15:00',
        makespan: 42,
        status: 'warning',
        schedule: {
            'Иванов (Frontend)': ['Адаптация UI под iOS', 'Интеграция push-уведомлений'],
            'Петров (Backend)': ['Обновление API расписания', 'Оптимизация запросов БД'],
            'Сидоров (Python)': ['Скрипты аналитики'],
            'Кузнецов (QA)': ['Регрессионное тестирование iOS', 'Регрессионное тестирование Android'],
            'Смирнов (DevOps)': ['Настройка TestFlight', 'Обновление сертификатов']
        },
        developer_loads: {
            'Иванов (Frontend)': 38,
            'Петров (Backend)': 42, // Перегрузка!
            'Сидоров (Python)': 16,
            'Кузнецов (QA)': 28,
            'Смирнов (DevOps)': 12
        },
        max_hours: {
            'Иванов (Frontend)': 40,
            'Петров (Backend)': 40,
            'Сидоров (Python)': 40,
            'Кузнецов (QA)': 30,
            'Смирнов (DevOps)': 20
        }
    },
    {
        id: 1038,
        project_name: 'Интеграция LMS с 1С:Университет',
        createdAt: '2026-11-02T09:00:00',
        makespan: 54,
        status: 'success',
        schedule: {
            'Иванов (Frontend)': ['Форма авторизации через 1С'],
            'Петров (Backend)': ['Настройка SOAP-клиента', 'Маппинг данных студентов'],
            'Сидоров (Python)': ['Парсинг выгрузок 1С', 'Валидация данных'],
            'Кузнецов (QA)': ['Нагрузочное тестирование API', 'Проверка целостности данных'],
            'Смирнов (DevOps)': ['Настройка защищенного канала', 'Мониторинг логов']
        },
        developer_loads: {
            'Иванов (Frontend)': 12,
            'Петров (Backend)': 54,
            'Сидоров (Python)': 40,
            'Кузнецов (QA)': 30,
            'Смирнов (DevOps)': 20
        },
        max_hours: {
            'Иванов (Frontend)': 40,
            'Петров (Backend)': 60, // В этом проекте у него было больше часов
            'Сидоров (Python)': 40,
            'Кузнецов (QA)': 30,
            'Смирнов (DevOps)': 20
        }
    }
];

export default function HistoryMock() {
    const [expandedId, setExpandedId] = useState(1042); // По умолчанию раскрыт первый (самый важный)

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleString('ru-RU', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className="panel">
            <div className="panel-header">
                <div>
                    <h2>📜 История оптимизаций (Демонстрационный режим)</h2>
                    <p className="muted">Всего выполнено расчетов: {mockOptimizations.length}</p>
                </div>
            </div>

            <div className="history-list">
                {mockOptimizations.map((opt) => {
                    const isExpanded = expandedId === opt.id;

                    return (
                        <div key={opt.id} className="history-card" style={{ marginBottom: '16px' }}>
                            {/* Заголовок карточки */}
                            <div className="history-info">
                                <div>
                                    <h3 style={{ margin: '0 0 4px 0', color: 'var(--primary-dark)' }}>
                                        #{opt.id} – {opt.project_name}
                                    </h3>
                                    <p className="muted" style={{ margin: 0, fontSize: '13px' }}>
                                        Дата запуска: {formatDate(opt.createdAt)}
                                    </p>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: '12px', color: 'var(--muted)' }}>Makespan</div>
                                        <div style={{ fontSize: '20px', fontWeight: '800', color: opt.status === 'success' ? 'var(--success)' : 'var(--warning)' }}>
                                            {opt.makespan} ч.
                                        </div>
                                    </div>
                                    <button
                                        className="secondary-btn"
                                        onClick={() => setExpandedId(isExpanded ? null : opt.id)}
                                        style={{ minWidth: '120px' }}
                                    >
                                        {isExpanded ? 'Свернуть ▲' : 'Подробнее ▼'}
                                    </button>
                                </div>
                            </div>

                            {/* Раскрывающиеся детали */}
                            {isExpanded && (
                                <div className="history-details" style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
                                    <h4 style={{ marginBottom: '16px', color: 'var(--primary)' }}>Результат распределения задач:</h4>

                                    <div className="schedule-grid">
                                        {Object.entries(opt.schedule).map(([devName, tasks]) => {
                                            const load = opt.developer_loads[devName];
                                            const available = opt.max_hours[devName];
                                            const loadPercent = Math.min((load / available) * 100, 100);
                                            const overloaded = load > available;

                                            return (
                                                <div key={devName} className={`developer-card ${overloaded ? 'overloaded' : ''}`}>
                                                    <h4 style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                        <span>{devName}</span>
                                                        {overloaded && <span style={{ fontSize: '11px', color: 'var(--danger)' }}>⚠️ ПЕРЕГРУЗКА</span>}
                                                    </h4>

                                                    <div className="progress">
                                                        <div
                                                            className="progress-fill"
                                                            style={{ width: `${loadPercent}%` }}
                                                        />
                                                    </div>

                                                    <p style={{ fontSize: '13px', marginBottom: '12px' }}>
                                                        Загрузка: <strong>{load}</strong> / {available} ч.
                                                    </p>

                                                    <ul style={{ fontSize: '13px', lineHeight: '1.5' }}>
                                                        {tasks.map((task, idx) => (
                                                            <li key={idx}>{task}</li>
                                                        ))}
                                                        {tasks.length === 0 && <li style={{ color: 'var(--muted)' }}>Нет задач</li>}
                                                    </ul>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div style={{ marginTop: '20px', padding: '12px', background: '#f8f9fa', borderRadius: '8px', fontSize: '13px', color: 'var(--muted)' }}>
                                        <strong>Параметры ГА:</strong> Популяция: 100 | Поколений: 150 | Кроссовер: 0.7 | Мутация: 0.2 |
                                        <strong style={{ color: 'var(--success)', marginLeft: '8px' }}> Статус: Успешно</strong>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
