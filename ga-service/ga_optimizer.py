"""
Генетический алгоритм для оптимизации распределения задач
разработки ПО между сотрудниками (Версия 2.0: с жесткими ограничениями навыков).
Решает задачу Resource Allocation Problem (RAP).
"""

import random
from deap import base, creator, tools, algorithms
import numpy as np

creator.create('ScheduleFitness', base.Fitness, weights=(-1.0,))
creator.create('ScheduleIndividual', list, fitness=creator.ScheduleFitness)


class TaskSchedulerGA:
    """Класс генетического алгоритма для планирования задач."""

    def __init__(self, tasks, developers, population_size=100,
                 generations=200, crossover_prob=0.7, mutation_prob=0.2):
        self.tasks = tasks
        self.developers = developers
        self.num_tasks = len(tasks)
        self.num_developers = len(developers)

        self.population_size = population_size
        self.generations = generations
        self.crossover_prob = crossover_prob
        self.mutation_prob = mutation_prob

        # ПРЕДВАРИТЕЛЬНЫЙ РАСЧЕТ: для каждой задачи находим только подходящих разработчиков
        self.allowed_devs = []
        for task in self.tasks:
            req_skills = set(task['required_skills'])
            valid_indices = []
            for dev_idx, dev in enumerate(self.developers):
                if req_skills.issubset(set(dev['skills'])):
                    valid_indices.append(dev_idx)

            if not valid_indices:
                raise ValueError(f"КРИТИЧЕСКАЯ ОШИБКА: Нет разработчиков с навыками {req_skills} для задачи '{task['name']}'")
            self.allowed_devs.append(valid_indices)

        self._setup_deap()

    def _setup_deap(self):
        """Инициализация компонентов DEAP."""
        self.toolbox = base.Toolbox()

        # Генерация особи: ген i - это индекс в списке allowed_devs[i]
        for i in range(self.num_tasks):
            self.toolbox.register(f"attr_dev_{i}", random.randint, 0, len(self.allowed_devs[i]) - 1)

        # Создаем индивидуума как список таких индексов
        self.toolbox.register("individual", tools.initCycle, creator.ScheduleIndividual,
                              [getattr(self.toolbox, f"attr_dev_{i}") for i in range(self.num_tasks)], n=1)
        self.toolbox.register("population", tools.initRepeat, list, self.toolbox.individual)

        self.toolbox.register("mate", tools.cxTwoPoint)

        # Кастомная мутация: случайное изменение индекса в списке allowed_devs
        def mut_custom(individual, indpb):
            for i in range(len(individual)):
                if random.random() < indpb:
                    individual[i] = random.randint(0, len(self.allowed_devs[i]) - 1)
            return individual,

        self.toolbox.register("mutate", mut_custom, indpb=self.mutation_prob)
        self.toolbox.register("select", tools.selTournament, tournsize=3)
        self.toolbox.register("evaluate", self._fitness_function)

    def _fitness_function(self, individual):
        """Фитнес-функция. Минимизирует время проекта и штрафы за перегрузку."""
        developer_load = [0] * self.num_developers

        for task_idx, dev_allowed_idx in enumerate(individual):
            # Получаем реальный индекс разработчика из списка разрешенных
            dev_idx = self.allowed_devs[task_idx][dev_allowed_idx]
            task = self.tasks[task_idx]
            developer_load[dev_idx] += task['hours']

        # Штраф за перегрузку разработчиков
        penalty = 0
        for dev_idx, load in enumerate(developer_load):
            available = self.developers[dev_idx]['available_hours']
            if load > available:
                penalty += (load - available) * 100  # Сильный штраф за переработку

        makespan = max(developer_load) if developer_load else 0

        # Целевая функция: минимизируем makespan + штраф
        objective = makespan + penalty
        return (objective,)

    def optimize(self):
        """Запуск оптимизации. Возвращает лучшее решение."""
        population = self.toolbox.population(n=self.population_size)

        stats = tools.Statistics(lambda ind: ind.fitness.values[0])
        stats.register("avg", np.mean)
        stats.register("min", np.min)

        result_population, logbook = algorithms.eaSimple(
            population, self.toolbox,
            cxpb=self.crossover_prob if self.num_tasks > 1 else 0,
            mutpb=self.mutation_prob,
            ngen=self.generations,
            stats=stats,
            verbose=False
        )

        best = tools.selBest(population, 1)[0]
        return self._format_result(best), logbook

    def _format_result(self, individual):
        """Форматирование результата в читаемый вид."""
        schedule = {}
        makespan_per_dev = [0] * self.num_developers

        for task_idx, dev_allowed_idx in enumerate(individual):
            dev_idx = self.allowed_devs[task_idx][dev_allowed_idx]
            dev_name = self.developers[dev_idx]['name']
            task = self.tasks[task_idx]

            if dev_name not in schedule:
                schedule[dev_name] = []
            schedule[dev_name].append(task['name'])
            makespan_per_dev[dev_idx] += task['hours']

        return {
            'schedule': schedule,
            'makespan': max(makespan_per_dev),
            'developer_loads': {
                self.developers[i]['name']: makespan_per_dev[i]
                for i in range(self.num_developers)
            }
        }


# === ТЕСТОВЫЙ ЗАПУСК ===
if __name__ == "__main__":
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

    print("\n" + "="*70)
    print("РЕЗУЛЬТАТ ОПТИМИЗАЦИИ ГЕНЕТИЧЕСКИМ АЛГОРИТМОМ (ВЕРСИЯ 2.0)")
    print("="*70)
    print(f"\nОбщее время проекта (makespan): {result['makespan']} часов")
    print("\nРаспределение задач:")

    for dev, dev_tasks in result['schedule'].items():
        load = result['developer_loads'][dev]
        max_hours = next(d['available_hours'] for d in developers if d['name'] == dev)
        status = "⚠️ ПЕРЕГРУЗКА" if load > max_hours else "✅ В норме"
        print(f"\n  {dev} (загрузка: {load}ч / доступно: {max_hours}ч) [{status}]:")
        for task in dev_tasks:
            print(f"    - {task}")
    print("\n" + "="*70)