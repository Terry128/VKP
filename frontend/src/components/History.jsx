import { useState, useEffect } from 'react';
import { optimizationAPI } from '../services/api';

export default function History() {
    const [optimizations, setOptimizations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        async function loadHistory() {
            try {
                const response = await optimizationAPI.getAll();
                setOptimizations(response.data.data);
            } catch (err) {
                console.error('History error:', err);
            } finally {
                setLoading(false);
            }
        }
        loadHistory();
    }, []);

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleString('ru-RU');
    };

    if (loading) return <div className="loading">Загрузка истории...</div>;

    return (
        <div className="panel">
            <h2>История оптимизаций</h2>
            <p className="muted">Всего выполнено: {optimizations.length}</p>

            {optimizations.length === 0 ? (
                <div className="empty-state">
                    <p>Оптимизации ещё не выполнялись</p>
                </div>
            ) : (
                <div className="history-list">
                    {optimizations.map((opt) => (
                        <div key={opt.id} className="history-card">
                            <div className="history-info">
                                <h3>#{opt.id} – {opt.project_name}</h3>
                                <p className="muted">Дата: {formatDate(opt.createdAt)}</p>
                                {opt.result_json && (
                                    <p>Makespan: <strong>{opt.result_json.makespan} ч.</strong></p>
                                )}
                            </div>
                            <button
                                className="secondary-btn"
                                onClick={() => setSelected(selected?.id === opt.id ? null : opt)}
                            >
                                {selected?.id === opt.id ? 'Скрыть' : 'Подробнее'}
                            </button>

                            {selected?.id === opt.id && (
                                <div className="history-details">
                                    <h4>Результат:</h4>
                                    {opt.result_json && (
                                        <>
                                            <div className="schedule-grid">
                                                {Object.entries(opt.result_json.schedule).map(([dev, tasks]) => (
                                                    <div key={dev} className="developer-card">
                                                        <h4>{dev}</h4>
                                                        <p>Загрузка: {opt.result_json.developer_loads[dev]} ч.</p>
                                                        <ul>
                                                            {tasks.map((t, i) => <li key={i}>{t}</li>)}
                                                        </ul>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
