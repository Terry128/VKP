import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await login(username, password);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.error || 'Ошибка входа');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h1>Вход в систему</h1>
                <p className="auth-subtitle">Модуль онлайн-экзамена Университета «Синергия»</p>

                {error && <div className="error-box">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <label>
                        Логин
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            placeholder="admin / teacher / student / manager"
                        />
                    </label>

                    <label>
                        Пароль
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            placeholder="admin123 / teacher123 / student123 / manager123"
                        />
                    </label>

                    <button type="submit" className="primary-btn large" disabled={loading}>
                        {loading ? 'Вход...' : 'Войти'}
                    </button>
                </form>

                <p className="auth-footer">
                    Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
                </p>

               {/* <div className="demo-accounts">
                    <h4>Демо-аккаунты:</h4>
                    <div className="demo-list">
                        <div><strong>admin</strong> / admin123 – полный доступ</div>
                        <div><strong>teacher</strong> / teacher123 – создание экзаменов</div>
                        <div><strong>student</strong> / student123 – прохождение экзаменов</div>
                        <div><strong>manager</strong> / manager123 – ГА-оптимизация</div>
                    </div>
                </div>*/}
            </div>
        </div>
    );
}
