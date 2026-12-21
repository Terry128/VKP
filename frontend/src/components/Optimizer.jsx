import { useState } from 'react';
import { Link } from 'react-router-dom';
import { optimizationAPI } from '../services/api';
import controlCase from '../data/control-case.json';

function editableRows(items, skillsKey) {
    return items.map(item => ({ ...item, [skillsKey]: item[skillsKey].join(', ') }));
}

function payloadRows(rows, hoursKey, skillsKey) {
    return rows.map(row => ({
        id: row.id,
        name: row.name.trim(),
        [hoursKey]: Number(row[hoursKey]),
        [skillsKey]: row[skillsKey].split(',').map(skill => skill.trim().toLowerCase()).filter(Boolean)
    }));
}

function RowEditor({ title, rows, setRows, hoursKey, hoursLabel, skillsKey }) {
    const update = (id, key, value) => {
        setRows(current => current.map(row => row.id === id ? { ...row, [key]: value } : row));
    };

    const add = () => {
        setRows(current => [
            ...current,
            { id: Math.max(0, ...current.map(row => row.id)) + 1, name: '', [hoursKey]: '', [skillsKey]: '' }
        ]);
    };

    return (
        <section className="section table-wrapper">
            <h3>{title}</h3>
            <table>
                <thead><tr><th>Название</th><th>{hoursLabel}</th><th>Навыки</th><th>Действие</th></tr></thead>
                <tbody>
                    {rows.map((row, index) => (
                        <tr key={row.id}>
                            <td><input aria-label={`Название, строка ${index + 1}`} required value={row.name}
                                onChange={event => update(row.id, 'name', event.target.value)} /></td>
                            <td><input aria-label={`${hoursLabel}, строка ${index + 1}`} required type="number"
                                min="1" value={row[hoursKey]}
                                onChange={event => update(row.id, hoursKey, event.target.value)} /></td>
                            <td><input aria-label={`Навыки, строка ${index + 1}`} value={row[skillsKey]}
                                onChange={event => update(row.id, skillsKey, event.target.value)} /></td>
                            <td><button className="secondary-btn" type="button"
                                onClick={() => setRows(current => current.filter(item => item.id !== row.id))}>
                                Удалить
                            </button></td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <button className="secondary-btn" type="button" onClick={add}>Добавить строку</button>
        </section>
    );
}

export default function Optimizer() {
    const [project, setProject] = useState('');
    const [tasks, setTasks] = useState([]);
    const [developers, setDevelopers] = useState([]);
    const [run, setRun] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    function loadExample() {
        setProject(controlCase.project_name);
        setTasks(editableRows(controlCase.tasks, 'required_skills'));
        setDevelopers(editableRows(controlCase.developers, 'skills'));
        setError('');
        setRun(null);
    }

    async function optimize(event) {
        event.preventDefault();
        const taskData = payloadRows(tasks, 'hours', 'required_skills');
        const developerData = payloadRows(developers, 'available_hours', 'skills');
        if (!project.trim() || !taskData.length || !developerData.length) {
            setError('Укажите проект, хотя бы одну задачу и одного исполнителя.');
            return;
        }
        if ([...taskData, ...developerData].some(item => !item.name)) {
            setError('Заполните названия задач и имена исполнителей.');
            return;
        }
        if (new Set(developerData.map(item => item.name)).size !== developerData.length) {
            setError('Укажите разные имена исполнителей.');
            return;
        }

        setBusy(true);
        setError('');
        setRun(null);
        try {
            const { data } = await optimizationAPI.run({
                project_name: project.trim(),
                tasks: taskData,
                developers: developerData
            });
            setRun({ ...data, limits: Object.fromEntries(developerData.map(item => [item.name, item.available_hours])) });
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Микросервис оптимизации недоступен.');
        } finally {
            setBusy(false);
        }
    }

    const result = run?.result;

    return (
        <main className="panel">
            <div className="panel-header">
                <div><h2>Распределение задач</h2><p className="muted">Укажите навыки через запятую.</p></div>
                <button className="secondary-btn" type="button" disabled={busy} onClick={loadExample}>
                    Загрузить контрольный пример
                </button>
            </div>
            <form onSubmit={optimize}>
                <label>Проект<input value={project} onChange={event => setProject(event.target.value)} required /></label>
                <RowEditor title="Задачи" rows={tasks} setRows={setTasks} hoursKey="hours"
                    hoursLabel="Трудоёмкость, ч" skillsKey="required_skills" />
                <RowEditor title="Исполнители" rows={developers} setRows={setDevelopers} hoursKey="available_hours"
                    hoursLabel="Доступно, ч" skillsKey="skills" />
                <div className="action-panel">
                    <button className="primary-btn" type="submit" disabled={busy}>
                        {busy ? 'Выполняется расчёт…' : 'Запустить оптимизацию'}
                    </button>
                </div>
            </form>
            {error && <p className="error-box" role="alert">{error}</p>}
            {result && (
                <section className="section" aria-labelledby="optimization-result">
                    <h3 id="optimization-result">Результат оптимизации</h3>
                    <p>Расчёт № {run.optimization_id}. Сохранён в <Link to="/history">истории</Link>.</p>
                    <div className="metric-card">
                        <span className="metric-value">{result.makespan} ч</span>
                        Максимальная загрузка одного исполнителя
                    </div>
                    <div className="schedule-grid">
                        {Object.entries(result.developer_loads).map(([name, load]) => (
                            <article key={name} className={`developer-card${load > run.limits[name] ? ' overloaded' : ''}`}>
                                <h4>{name}</h4>
                                <p>{load} ч из {run.limits[name]} ч{load > run.limits[name] && ' · Перегрузка'}</p>
                                <ul>{(result.schedule[name] || []).map((task, index) => <li key={index}>{task}</li>)}</ul>
                            </article>
                        ))}
                    </div>
                </section>
            )}
        </main>
    );
}
