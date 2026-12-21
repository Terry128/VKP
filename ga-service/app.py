"""
Flask REST API для микросервиса генетического алгоритма.
Принимает задачи и разработчиков, возвращает оптимальное распределение.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from ga_optimizer import TaskSchedulerGA

app = Flask(__name__)
CORS(app)  # Разрешаем CORS для доступа с React frontend


@app.route('/')
def index():
    """Главная страница – проверка работоспособности."""
    return jsonify({
        'status': 'ok',
        'message': 'Генетический алгоритм оптимизации задач разработки ПО',
        'version': '1.0'
    })


def validate_rows(rows, label, hours_key, skills_key):
    if not isinstance(rows, list) or not rows:
        raise ValueError(f'Передайте непустой список {label}')
    for item in rows:
        if not isinstance(item, dict) or not isinstance(item.get('name'), str) or not item['name'].strip():
            raise ValueError(f'Проверьте названия и имена в списке {label}')
        hours = item.get(hours_key)
        skills = item.get(skills_key)
        if type(hours) is not int or hours <= 0:
            raise ValueError(f'Укажите положительное число часов в списке {label}')
        if not isinstance(skills, list) or not all(isinstance(skill, str) for skill in skills):
            raise ValueError(f'Передайте навыки в списке {label} в виде массива строк')


@app.route('/api/optimize', methods=['POST'])
def optimize():
    """
    Эндпоинт для запуска оптимизации.

    Ожидает JSON вида:
    {
        "tasks": [
            {"id": 1, "name": "Задача 1", "hours": 10, "required_skills": ["python"]},
            ...
        ],
        "developers": [
            {"id": 1, "name": "Разработчик 1", "available_hours": 40, "skills": ["python"]},
            ...
        ],
        "params": {  # опционально
            "population_size": 100,
            "generations": 150,
            "crossover_prob": 0.7,
            "mutation_prob": 0.2
        }
    }

    Возвращает JSON с результатом оптимизации.
    """
    try:
        data = request.get_json(silent=True)

        # Валидация входных данных
        if not isinstance(data, dict) or 'tasks' not in data or 'developers' not in data:
            return jsonify({
                'error': 'Необходимо указать tasks и developers'
            }), 400

        tasks = data['tasks']
        developers = data['developers']
        validate_rows(tasks, 'задач', 'hours', 'required_skills')
        validate_rows(developers, 'исполнителей', 'available_hours', 'skills')
        names = {person['name'] for person in developers}
        if len(names) != len(developers):
            raise ValueError('Имена исполнителей должны различаться')

        # Параметры ГА (опционально)
        params = data.get('params', {})
        population_size = params.get('population_size', 100)
        generations = params.get('generations', 150)
        crossover_prob = params.get('crossover_prob', 0.7)
        mutation_prob = params.get('mutation_prob', 0.2)

        # Запуск генетического алгоритма
        ga = TaskSchedulerGA(
            tasks, developers,
            population_size=population_size,
            generations=generations,
            crossover_prob=crossover_prob,
            mutation_prob=mutation_prob
        )

        result, logbook = ga.optimize()

        # Формируем ответ
        response = {
            'status': 'success',
            'result': {
                'schedule': result['schedule'],
                'makespan': result['makespan'],
                'developer_loads': result['developer_loads']
            },
            'stats': {
                'population_size': population_size,
                'generations': generations,
                'best_fitness': logbook.select('min')[-1] if logbook else None
            }
        }

        return jsonify(response), 200

    except ValueError as e:
        # Ошибка валидации (например, нет разработчиков с нужными навыками)
        return jsonify({
            'error': str(e)
        }), 400

    except Exception as e:
        # Неожиданная ошибка
        return jsonify({
            'error': f'Внутренняя ошибка сервера: {str(e)}'
        }), 500


@app.route('/api/test', methods=['GET'])
def test():
    """
    Тестовый эндпоинт – запускает ГА с тестовыми данными.
    Удобно для проверки работоспособности без отправки POST-запроса.
    """
    tasks = [
        {'id': 1, 'name': 'Сверстать страницу входа', 'hours': 8, 'required_skills': ['html', 'css']},
        {'id': 2, 'name': 'React-компонент таймера', 'hours': 12, 'required_skills': ['react', 'js']},
        {'id': 3, 'name': 'API для создания экзаменов', 'hours': 16, 'required_skills': ['nodejs']},
        {'id': 4, 'name': 'API для прохождения экзамена', 'hours': 20, 'required_skills': ['nodejs']},
        {'id': 5, 'name': 'ГА-микросервис на Python', 'hours': 24, 'required_skills': ['python']},
        {'id': 6, 'name': 'БД и миграции', 'hours': 10, 'required_skills': ['sql']},
        {'id': 7, 'name': 'Тестирование модуля', 'hours': 15, 'required_skills': ['qa']},
        {'id': 8, 'name': 'CI/CD настройка', 'hours': 8, 'required_skills': ['devops']},
    ]

    developers = [
        {'id': 1, 'name': 'Иванов (Frontend)', 'available_hours': 40, 'skills': ['html', 'css', 'react', 'js']},
        {'id': 2, 'name': 'Петров (Backend)', 'available_hours': 40, 'skills': ['nodejs', 'sql']},
        {'id': 3, 'name': 'Сидоров (Python)', 'available_hours': 40, 'skills': ['python', 'sql']},
        {'id': 4, 'name': 'Кузнецов (QA)', 'available_hours': 30, 'skills': ['qa', 'js']},
        {'id': 5, 'name': 'Смирнов (DevOps)', 'available_hours': 20, 'skills': ['devops', 'sql']},
    ]

    ga = TaskSchedulerGA(tasks, developers, population_size=100, generations=150)
    result, logbook = ga.optimize()

    return jsonify({
        'status': 'success',
        'result': {
            'schedule': result['schedule'],
            'makespan': result['makespan'],
            'developer_loads': result['developer_loads']
        }
    })


if __name__ == '__main__':
    print("=" * 70)
    print("Запуск микросервиса генетического алгоритма...")
    print("API доступен по адресу: http://localhost:5000")
    print("Тестовый эндпоинт: http://localhost:5000/api/test")
    print("Основной эндпоинт: POST http://localhost:5000/api/optimize")
    print("=" * 70)

    app.run(host='0.0.0.0', port=5000, debug=True)