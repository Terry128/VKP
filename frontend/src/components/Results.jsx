import { useEffect, useState } from 'react';
import { resultsAPI } from '../services/api';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

export default function Results({ personal = false }) {
    const [results, setResults] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        const load = personal ? resultsAPI.getMy : resultsAPI.getAll;
        load()
            .then(({ data }) => {
                if (active) setResults(data.data);
            })
            .catch(() => {
                if (active) setError('Не удалось загрузить результаты экзаменов.');
            });

        return () => { active = false; };
    }, [personal]);

    return (
        <section className="panel">
            <h2>{personal ? 'Мои результаты' : 'Результаты экзаменов'}</h2>
            {error && <p className="error-box" role="alert">{error}</p>}
            {!error && !results && <p className="loading">Загрузка результатов...</p>}
            {results?.length === 0 && <p className="empty-state">Результатов пока нет</p>}
            {results?.length > 0 && (
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Экзамен</th>
                                {!personal && <th>Студент</th>}
                                <th>Правильные ответы</th>
                                <th>Дата</th>
                            </tr>
                        </thead>
                        <tbody>
                            {results.map(result => (
                                <tr key={result.id}>
                                    <td>{result.exam?.title ?? 'Экзамен'}</td>
                                    {!personal && <td>{result.student?.full_name ?? 'Студент'}</td>}
                                    <td>{result.score} из {result.total}</td>
                                    <td>{dateFormat.format(new Date(result.createdAt))}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
