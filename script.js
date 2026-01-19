// Получаем ссылку на форму ввода тренировки по id
const form = document.getElementById('workoutForm');

// Получаем тело таблицы, куда будут добавляться записи о тренировках
const tableBody = document.getElementById('tableBody');

// Элементы для отображения статистики: общее количество тренировок, калории, серия дней
const totalWorkoutsEl = document.getElementById('totalWorkouts');
const totalCaloriesEl = document.getElementById('totalCalories');
const streakEl = document.getElementById('streak');

// Элемент для отображения значков достижений
const badgesEl = document.getElementById('badges');

// Элемент для отображения рекомендаций по тренировкам
const recommendationEl = document.getElementById('recommendation');

// Кнопка для переключения темы (светлая/тёмная)
const themeToggle = document.getElementById('themeToggle');

// Кнопка для фильтрации тренировок по дате
const filterBtn = document.getElementById('filterBtn');

// Загружаем данные о тренировках из localStorage, если нет данных — создаём пустой массив
let workouts = JSON.parse(localStorage.getItem('workouts')) || [];

// Переменная для хранения графика Chart.js, чтобы можно было его обновлять
let chart;

// Обработчик отправки формы
form.addEventListener('submit', e => {
  e.preventDefault(); // предотвращаем стандартное поведение формы (перезагрузку страницы)

  // Добавляем новую тренировку в массив
  workouts.push({
    id: Date.now(),          // уникальный идентификатор по текущему времени
    date: date.value,        // дата тренировки из формы
    type: type.value,        // тип тренировки из формы
    duration: +duration.value, // длительность тренировки (преобразуем в число)
    calories: +calories.value  // калории (преобразуем в число)
  });

  save();         // сохраняем массив тренировок в localStorage
  render(workouts); // обновляем таблицу и статистику
  form.reset();    // очищаем форму после добавления
});

// Обработчик кнопки фильтрации по дате
filterBtn.addEventListener('click', () => {
  const from = fromDate.value; // дата начала фильтра
  const to = toDate.value;     // дата конца фильтра

  // Фильтруем тренировки по выбранным датам
  const filtered = workouts.filter(w =>
    (!from || w.date >= from) && // если from пустое, то не учитываем фильтр
    (!to || w.date <= to)        // если to пустое, то не учитываем фильтр
  );

  render(filtered); // отображаем только отфильтрованные тренировки
});

// Функция для сохранения массива тренировок в localStorage
function save() {
  localStorage.setItem('workouts', JSON.stringify(workouts));
}

// Функция для отображения данных на странице
function render(data) {
  tableBody.innerHTML = ''; // очищаем таблицу перед рендером
  let caloriesSum = 0;      // переменная для подсчета суммарных калорий
  const today = new Date().toISOString().split('T')[0]; // сегодняшняя дата в формате YYYY-MM-DD

  // Перебираем все тренировки и создаем строки таблицы
  data.forEach(w => {
    caloriesSum += w.calories; // суммируем калории
    tableBody.innerHTML += `
      <tr class="${w.date === today ? 'today' : ''}"> <!-- выделяем сегодняшнюю тренировку -->
        <td>${w.date}</td>
        <td>${w.type}</td>
        <td>${w.duration}</td>
        <td>${w.calories}</td>
        <td><button class="delete" onclick="removeWorkout(${w.id})">✖</button></td> <!-- кнопка удаления -->
      </tr>`;
  });

  // Анимированно обновляем статистику
  animate(totalWorkoutsEl, data.length);
  animate(totalCaloriesEl, caloriesSum);
  animate(streakEl, getStreak());

  updateBadges();          // обновляем значки достижений
  updateRecommendation();  // обновляем рекомендации
  updateChart(data);       // обновляем график
}

// Функция удаления тренировки по id
function removeWorkout(id) {
  workouts = workouts.filter(w => w.id !== id); // удаляем тренировку из массива
  save();         // сохраняем изменения
  render(workouts); // обновляем таблицу и статистику
}

// Функция для обновления графика с использованием Chart.js
function updateChart(data) {
  const ctx = document.getElementById('progressChart');
  if (chart) chart.destroy(); // если график уже есть, удаляем его перед созданием нового

  chart = new Chart(ctx, {
    data: {
      labels: data.map(w => w.date), // подписи по оси X — даты
      datasets: [
        {
          type: 'line',             // линия для калорий
          label: 'Калории',
          data: data.map(w => w.calories),
          borderColor: '#4CAF50',
          yAxisID: 'y'
        },
        {
          type: 'bar',             // столбцы для длительности
          label: 'Длительность (мин)',
          data: data.map(w => w.duration),
          backgroundColor: 'rgba(52,152,219,0.6)',
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      interaction: { mode: 'index' }, // показывать подсказки для всех графиков на одной дате
      scales: {
        y: { position: 'left' },        // левая ось для калорий
        y1: { position: 'right', grid: { drawOnChartArea: false } } // правая ось для длительности
      }
    }
  });
}

// Функция подсчета текущей серии (streak) по дням подряд
function getStreak() {
  const dates = workouts.map(w => w.date).sort().reverse(); // даты тренировок, сортируем по убыванию
  let streak = 0;

  for (let i = 0; i < dates.length; i++) {
    const d = new Date(dates[i]);
    const prev = new Date();
    prev.setDate(prev.getDate() - i); // вычисляем предыдущий день
    if (d.toDateString() === prev.toDateString()) streak++; // если есть совпадение — увеличиваем серию
    else break; // если день пропущен — прерываем серию
  }
  return streak;
}

// Функция для обновления значков достижений
function updateBadges() {
  const badges = [];
  if (workouts.length >= 5) badges.push('🔥 5 тренировок');
  if (workouts.length >= 10) badges.push('💪 10 тренировок');
  if (getStreak() >= 3) badges.push('📅 Серия 3 дня');

  badgesEl.innerHTML = badges.length
    ? badges.map(b => `<li>${b}</li>`).join('')
    : '<li>Пока нет достижений</li>'; // если нет достижений — выводим сообщение
}

// Функция для обновления рекомендаций
function updateRecommendation() {
  if (!workouts.length) {
    recommendationEl.textContent = 'Начните с первой тренировки 💪';
    return;
  }
  // среднее количество калорий за тренировку
  const avg = workouts.reduce((s, w) => s + w.calories, 0) / workouts.length;
  recommendationEl.textContent =
    avg < 200
      ? 'Попробуйте увеличить интенсивность тренировок'
      : 'Отличный темп, продолжайте!';
}

// Анимация числовых значений (например, счетчиков)
function animate(el, value) {
  let current = 0;
  const step = Math.ceil(value / 30); // шаг анимации
  const interval = setInterval(() => {
    current += step;
    if (current >= value) {
      el.textContent = value; // ставим окончательное значение
      clearInterval(interval);
    } else el.textContent = current;
  }, 20); // обновляем каждые 20 мс
}

// Функция экспорта данных в CSV
function exportCSV() {
  let csv = 'Дата,Тип,Мин,Ккал\n';
  workouts.forEach(w => {
    csv += `${w.date},${w.type},${w.duration},${w.calories}\n`;
  });

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'workouts.csv';
  a.click(); // инициируем скачивание
}

// Переключение темы сайта
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark'); // добавляем/убираем класс dark
});

// Первоначальный рендер всех тренировок
render(workouts);
