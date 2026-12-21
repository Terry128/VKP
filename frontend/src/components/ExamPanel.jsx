import { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { examsAPI } from '../services/api';

export default function ExamPanel() {
    const { user } = useAuth();
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mode, setMode] = useState('list'); // list, create, take, result
    const [currentExam, setCurrentExam] = useState(null);
    const [answers, setAnswers] = useState({});
    const [examResult, setExamResult] = useState(null);
    const [error, setError] = useState('');

    // Форма создания экзамена
    const [newExam, setNewExam] = useState({
        title: '',
        duration_minutes: 30,
        questions: []
    });

    const [newQuestion, setNewQuestion] = useState({
        text: '',
        answers: ['', '', '', ''],
        correct_answer_index: 0
    });

    const [listVersion, setListVersion] = useState(0);

    useEffect(() => {
        let active = true;
        examsAPI.getAll()
            .then(({ data }) => {
                if (active) {
                    setExams(data.data);
                    setError('');
                }
            })
            .catch(() => {
                if (active) setError('Ошибка загрузки экзаменов');
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [listVersion]);

    const addQuestion = () => {
        if (!newQuestion.text.trim()) {
            alert('Введите текст вопроса');
            return;
        }
        const validAnswers = newQuestion.answers
            .map((text, index) => ({ text: text.trim(), index }))
            .filter(answer => answer.text);
        const selectedIndex = validAnswers.findIndex(answer => answer.index === newQuestion.correct_answer_index);
        if (validAnswers.length < 2) {
            alert('Должно быть минимум 2 варианта ответа');
            return;
        }
        if (selectedIndex === -1) {
            alert('Номер правильного ответа вне диапазона');
            return;
        }

        setNewExam({
            ...newExam,
            questions: [...newExam.questions, {
                text: newQuestion.text,
                answers: validAnswers.map(answer => answer.text),
                correct_answer_index: selectedIndex
            }]
        });

        setNewQuestion({ text: '', answers: ['', '', '', ''], correct_answer_index: 0 });
    };

    const removeQuestion = (index) => {
        setNewExam({
            ...newExam,
            questions: newExam.questions.filter((_, i) => i !== index)
        });
    };

    const createExam = async () => {
        if (!newExam.title.trim() || newExam.questions.length === 0) {
            alert('Заполните название и добавьте хотя бы один вопрос');
            return;
        }

        try {
            await examsAPI.create(newExam);
            alert('Экзамен успешно создан!');
            setNewExam({ title: '', duration_minutes: 30, questions: [] });
            setMode('list');
            setListVersion(version => version + 1);
        } catch (err) {
            alert('Ошибка создания: ' + (err.response?.data?.error || err.message));
        }
    };

    const deleteExam = async (id) => {
        if (!confirm('Удалить экзамен?')) return;
        try {
            await examsAPI.delete(id);
            setListVersion(version => version + 1);
        } catch (err) {
            alert('Ошибка удаления: ' + (err.response?.data?.error || err.message));
        }
    };

    const startExam = (exam) => {
        setCurrentExam(exam);
        setAnswers({});
        setMode('take');
    };

    const submitExam = async () => {
        try {
            const response = await examsAPI.submit(currentExam.id, answers);
            setExamResult(response.data.data);
            setMode('result');
        } catch (err) {
            alert('Ошибка: ' + (err.response?.data?.error || err.message));
        }
    };

    // Режим создания (только teacher/admin/manager)
    const canCreate = ['teacher', 'admin', 'manager'].includes(user?.role);

    if (loading) return <div className="loading">Загрузка экзаменов...</div>;

    if (mode === 'create') {
        return (
            <div className="panel">
                <h2>Создание экзамена</h2>

                <div className="form-grid">
                    <label>
                        Название экзамена
                        <input
                            value={newExam.title}
                            onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                            placeholder="Основы веб-разработки"
                        />
                    </label>

                    <label>
                        Продолжительность, мин.
                        <input
                            type="number"
                            value={newExam.duration_minutes}
                            onChange={(e) => setNewExam({ ...newExam, duration_minutes: Number(e.target.value) })}
                        />
                    </label>
                </div>

                <h3>Добавить вопрос</h3>
                <div className="form-block">
                    <label>
                        Текст вопроса
                        <textarea
                            value={newQuestion.text}
                            onChange={(e) => setNewQuestion({ ...newQuestion, text: e.target.value })}
                            placeholder="Что такое REST API?"
                        />
                    </label>

                    <label>Варианты ответов:</label>
                    {newQuestion.answers.map((ans, idx) => (
                        <div key={idx} className="answer-row">
                            <input
                                value={ans}
                                onChange={(e) => {
                                    const newAnswers = [...newQuestion.answers];
                                    newAnswers[idx] = e.target.value;
                                    setNewQuestion({ ...newQuestion, answers: newAnswers });
                                }}
                                placeholder={`Вариант ${idx + 1}`}
                            />
                            <input
                                type="radio"
                                name="correct"
                                checked={newQuestion.correct_answer_index === idx}
                                onChange={() => setNewQuestion({ ...newQuestion, correct_answer_index: idx })}
                            />
                            <span className="correct-label">Правильный</span>
                        </div>
                    ))}

                    <button className="primary-btn" onClick={addQuestion}>
                        Добавить вопрос
                    </button>
                </div>

                {newExam.questions.length > 0 && (
                    <>
                        <h3>Добавленные вопросы ({newExam.questions.length})</h3>
                        {newExam.questions.map((q, idx) => (
                            <div key={idx} className="question-preview">
                                <strong>{idx + 1}. {q.text}</strong>
                                <ul>
                                    {q.answers.map((a, i) => (
                                        <li key={i} className={i === q.correct_answer_index ? 'correct-answer' : ''}>
                                            {a} {i === q.correct_answer_index && '✓'}
                                        </li>
                                    ))}
                                </ul>
                                <button className="secondary-btn" onClick={() => removeQuestion(idx)}>
                                    Удалить
                                </button>
                            </div>
                        ))}

                        <button className="primary-btn large" onClick={createExam}>
                            Создать экзамен
                        </button>
                    </>
                )}

                <button className="secondary-btn" onClick={() => setMode('list')}>
                    Отмена
                </button>
            </div>
        );
    }

    if (mode === 'take' && currentExam) {
        return (
            <div className="panel">
                <h2>{currentExam.title}</h2>
                <p className="muted">Продолжительность: {currentExam.duration_minutes} мин.</p>

                {currentExam.questions.map((question, index) => (
                    <div key={question.id} className="question-card">
                        <p><strong>{index + 1}. {question.text}</strong></p>
                        {[...question.answers].sort((a, b) => a.order_index - b.order_index).map(answer => (
                            <label key={answer.id} className="radio-row">
                                <input
                                    type="radio"
                                    name={`q-${question.id}`}
                                    checked={answers[question.id] === answer.order_index}
                                    onChange={() => setAnswers({ ...answers, [question.id]: answer.order_index })}
                                />
                                {answer.text}
                            </label>
                        ))}
                    </div>
                ))}

                <button className="primary-btn large" onClick={submitExam}>
                    Завершить экзамен
                </button>
                <button className="secondary-btn" onClick={() => setMode('list')}>
                    Отмена
                </button>
            </div>
        );
    }

    if (mode === 'result' && examResult) {
        return (
            <div className="panel">
                <h2>Результат экзамена: {examResult.exam_title}</h2>
                <div className="result-box">
                    <h3>Результат: {examResult.score} из {examResult.total}</h3>
                    <p>Процент выполнения: {examResult.percentage}%</p>
                    <p className="grade">Оценка: <strong>{examResult.grade}</strong></p>
                </div>
                <button className="primary-btn" onClick={() => { setMode('list'); setExamResult(null); }}>
                    К списку экзаменов
                </button>
            </div>
        );
    }

    // Режим списка
    return (
        <div className="panel">
            <div className="panel-header">
                <div>
                    <h2>Модуль онлайн-экзаменов</h2>
                    <p className="muted">Всего экзаменов: {exams.length}</p>
                </div>
                {canCreate && (
                    <button className="primary-btn" onClick={() => setMode('create')}>
                        + Создать экзамен
                    </button>
                )}
            </div>

            {error && <p className="error-box" role="alert">{error}</p>}
            {!error && (exams.length === 0 ? (
                <div className="empty-state">
                    <p>Экзамены ещё не созданы</p>
                </div>
            ) : (
                <div className="exam-list">
                    {exams.map((exam) => (
                        <div key={exam.id} className="exam-card">
                            <div className="exam-info">
                                <h3>{exam.title}</h3>
                                <p>Продолжительность: {exam.duration_minutes} мин.</p>
                                <p>Вопросов: {exam.questions?.length || 0}</p>
                                <p className="muted">Автор: {exam.author?.full_name}</p>
                            </div>
                            <div className="exam-actions">
                                {user?.role === 'student' && (
                                    <button className="primary-btn" onClick={() => startExam(exam)}>
                                        Пройти экзамен
                                    </button>
                                )}
                                {canCreate && (user.role === 'admin' || exam.author?.id === user.id) && (
                                    <button className="secondary-btn" onClick={() => deleteExam(exam.id)}>
                                        Удалить
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}
