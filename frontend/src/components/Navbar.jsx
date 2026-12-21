import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function Navbar() {
    const { user, logout, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    if (!isAuthenticated) return null;

    const roleLabels = {
        admin: 'Администратор',
        teacher: 'Преподаватель',
        student: 'Студент',
        manager: 'Руководитель IT'
    };

    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <Link to="/">🎓 Синергия: Модуль онлайн-экзамена</Link>
            </div>

            <div className="navbar-menu">
                <Link to="/" className="nav-link">Дашборд</Link>
                <Link to="/exams" className="nav-link">Экзамены</Link>

                {(user?.role === 'manager' || user?.role === 'admin' || user?.role === 'teacher') && (
                    <>
                        <Link to="/optimizer" className="nav-link">ГА-оптимизация</Link>
                        <Link to="/history" className="nav-link">История расчётов</Link>
                        <Link to="/results" className="nav-link">Результаты экзаменов</Link>
                    </>
                )}

                {user?.role === 'student' && (
                    <Link to="/my-results" className="nav-link">Мои результаты</Link>
                )}
            </div>

            <div className="navbar-user">
                <div className="user-info">
                    <div className="user-name">{user?.full_name}</div>
                    <div className="user-role">{roleLabels[user?.role]}</div>
                </div>
                <button onClick={handleLogout} className="logout-btn">Выйти</button>
            </div>
        </nav>
    );
}
