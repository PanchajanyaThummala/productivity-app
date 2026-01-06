// ========================================
// DATA & STATE MANAGEMENT
// ========================================

const TASKS = [
    {
        id: 'interview-prep',
        name: 'Interview Preparation',
        icon: '🎯',
        time: '11:00-11:45 AM',
        startTime: { hour: 11, minute: 0 },
        duration: 45,
        color: '#3b82f6',
        type: 'interview'
    },
    {
        id: 'ai-course',
        name: 'AI Course + Lunch',
        icon: '🤖',
        time: '12:30-1:15 PM',
        startTime: { hour: 12, minute: 30 },
        duration: 45,
        color: '#8b5cf6',
        type: 'ai-course'
    },
    {
        id: 'jira',
        name: 'JIRA Stories',
        icon: '💼',
        time: '1:15-4:00 PM',
        startTime: { hour: 13, minute: 15 },
        duration: 165,
        color: '#10b981',
        type: 'jira'
    },
    {
        id: 'reading',
        name: 'Reading',
        icon: '📚',
        time: '10:00-10:30 PM',
        startTime: { hour: 22, minute: 0 },
        duration: 30,
        color: '#14b8a6',
        type: 'reading'
    },
    {
        id: 'screenplay',
        name: 'Screenplay Writing',
        icon: '🎬',
        time: '10:30-11:15 PM',
        startTime: { hour: 22, minute: 30 },
        duration: 45,
        color: '#f59e0b',
        type: 'screenplay'
    },
    {
        id: 'movie',
        name: 'Movie Time',
        icon: '🎬',
        time: '11:15 PM-12:45 AM',
        startTime: { hour: 23, minute: 15 },
        duration: 90,
        color: '#ec4899',
        type: 'movie'
    }
];

const TIMELINE_BLOCKS = [
    { time: '1:00-9:30 AM', activity: '😴 Sleep', duration: '8.5 hrs', type: 'sleep' },
    { time: '9:30-10:00 AM', activity: '🚿 Morning Routine', duration: '30 min', type: 'work' },
    { time: '10:00-10:30 AM', activity: '💼 Work Login', duration: '30 min', type: 'work' },
    { time: '10:30-11:00 AM', activity: '📞 Daily Meeting', duration: '30 min', type: 'work' },
    { time: '11:00-11:45 AM', activity: '🎯 Interview Prep', duration: '45 min', type: 'interview' },
    { time: '11:45 AM-12:00 PM', activity: '☕ Break', duration: '15 min', type: 'work' },
    { time: '12:00-12:30 PM', activity: '📞 Scrum', duration: '30 min', type: 'work' },
    { time: '12:30-1:15 PM', activity: '🤖 AI Course + Lunch', duration: '45 min', type: 'ai-course' },
    { time: '1:15-4:00 PM', activity: '💼 JIRA Stories', duration: '2.75 hrs', type: 'jira' },
    { time: '4:00-6:00 PM', activity: '💪 Gym', duration: '2 hrs', type: 'gym' },
    { time: '6:00-7:30 PM', activity: '🍕 Dinner + Friends', duration: '1.5 hrs', type: 'meal' },
    { time: '7:30-10:00 PM', activity: '👥 Friends/Outside', duration: '2.5 hrs', type: 'friends' },
    { time: '10:00-10:30 PM', activity: '📚 Reading', duration: '30 min', type: 'reading' },
    { time: '10:30-11:15 PM', activity: '🎬 Screenplay', duration: '45 min', type: 'screenplay' },
    { time: '11:15 PM-12:45 AM', activity: '🎬 Movie', duration: '1.5 hrs', type: 'movie' },
    { time: '12:45-1:00 AM', activity: '🧘 Wind Down', duration: '15 min', type: 'work' }
];

const QUOTES = [
    "Small daily progress beats motivation.",
    "Consistency is the key to achievement.",
    "Focus on progress, not perfection.",
    "Every minute counts towards your goals.",
    "Build the life you want, one hour at a time.",
    "Your future self will thank you.",
    "Discipline equals freedom.",
    "Make today count."
];

// Local storage keys
const STORAGE_KEYS = {
    TASKS: 'productivityApp_tasks',
    DAILY_LOG: 'productivityApp_dailyLog',
    SETTINGS: 'productivityApp_settings',
    WEEKLY_DATA: 'productivityApp_weeklyData'
};

// Application state
let appState = {
    tasks: [],
    settings: {
        notificationsEnabled: true,
        soundEnabled: true
    },
    currentFocusTask: null,
    focusTimer: null,
    focusTimeRemaining: 0,
    notificationTimers: []
};

// ========================================
// INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Firebase first
    initializeFirebase();

    // Check if user has a saved PIN
    const savedPin = localStorage.getItem('userSyncPin');
    if (savedPin) {
        setupFirebaseSync(savedPin);
        document.getElementById('pinModal').classList.remove('active');
    }

    initializeApp();
    setupEventListeners();
    setupPinModal();
    startClock();
    scheduleNotifications();
    checkCurrentActivity();
});

function initializeApp() {
    loadData();
    renderTimeline();
    renderTasks();
    updateAnalytics();
    updateProductivityScore();
    requestNotificationPermission();
}

function loadData() {
    // Load tasks from localStorage or initialize
    const storedTasks = localStorage.getItem(STORAGE_KEYS.TASKS);
    if (storedTasks) {
        appState.tasks = JSON.parse(storedTasks);
    } else {
        appState.tasks = TASKS.map(task => ({
            ...task,
            completed: false,
            timeSpent: 0,
            completedToday: false
        }));
        saveData();
    }

    // Load settings
    const storedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (storedSettings) {
        appState.settings = JSON.parse(storedSettings);
    }

    // Check if it's a new day
    checkNewDay();
}

function saveData() {
    saveDataLocally();

    // Also sync to Firebase if enabled
    if (syncEnabled) {
        const dailyLog = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_LOG) || '{}');
        syncToFirebase({
            tasks: appState.tasks,
            dailyLog: dailyLog
        });
    }
}

function saveDataLocally() {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(appState.tasks));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(appState.settings));
}

function checkNewDay() {
    const today = new Date().toDateString();
    const lastVisit = localStorage.getItem('lastVisit');

    if (lastVisit !== today) {
        // Reset daily progress
        appState.tasks.forEach(task => {
            task.completedToday = false;
            task.timeSpent = 0;
        });
        localStorage.setItem('lastVisit', today);
        saveData();
    }
}

// ========================================
// RENDERING FUNCTIONS
// ========================================

function renderTimeline() {
    const container = document.getElementById('timelineContainer');
    const grid = document.createElement('div');
    grid.className = 'timeline-grid';

    TIMELINE_BLOCKS.forEach(block => {
        const blockEl = document.createElement('div');
        blockEl.className = `timeline-block ${block.type}`;

        // Check if this block is a task and mark as completed
        const task = appState.tasks.find(t => t.type === block.type);
        if (task && task.completedToday) {
            blockEl.classList.add('completed');
        }

        blockEl.innerHTML = `
            <div class="block-time">${block.time}</div>
            <div class="block-activity">${block.activity}</div>
            <div class="block-duration">${block.duration}</div>
        `;

        grid.appendChild(blockEl);
    });

    container.innerHTML = '';
    container.appendChild(grid);
}

function renderTasks() {
    const container = document.getElementById('tasksGrid');
    container.innerHTML = '';

    appState.tasks.forEach(task => {
        const card = document.createElement('div');
        card.className = `task-card ${task.completedToday ? 'completed' : ''}`;
        card.style.setProperty('--task-color', task.color);

        const progress = (task.timeSpent / task.duration) * 100;

        card.innerHTML = `
            <div class="task-header">
                <div class="task-icon">${task.icon}</div>
                <div class="task-status ${task.completedToday ? 'completed' : ''}" 
                     data-task-id="${task.id}"></div>
            </div>
            <div class="task-name">${task.name}</div>
            <div class="task-time">${task.time}</div>
            <div class="task-progress">
                <div class="progress-label">
                    <span>Progress</span>
                    <span>${task.timeSpent}/${task.duration} min</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${progress}%"></div>
                </div>
            </div>
            <div class="task-actions">
                <button class="btn-primary" data-task-id="${task.id}" data-action="focus">
                    Focus
                </button>
                <button class="btn-secondary" data-task-id="${task.id}" data-action="complete">
                    ${task.completedToday ? 'Undo' : 'Mark Done'}
                </button>
            </div>
        `;

        container.appendChild(card);
    });
}

function updateAnalytics() {
    // Weekly streak
    const weeklyData = getWeeklyData();
    const daysCompleted = weeklyData.filter(day => day.completed).length;
    document.getElementById('weeklyStreak').textContent = daysCompleted;

    // Tasks completed
    const completedCount = appState.tasks.filter(t => t.completedToday).length;
    document.getElementById('tasksCompleted').textContent = `${completedCount}/${appState.tasks.length}`;

    // Total productive time
    const totalTime = appState.tasks.reduce((sum, task) => sum + task.timeSpent, 0);
    const hours = Math.floor(totalTime / 60);
    const minutes = totalTime % 60;
    document.getElementById('totalTime').textContent = `${hours}h ${minutes}m`;

    // Consistency percentage
    const consistency = Math.round((daysCompleted / 7) * 100);
    document.getElementById('consistency').textContent = `${consistency}%`;
}

function updateProductivityScore() {
    const completedCount = appState.tasks.filter(t => t.completedToday).length;
    const score = Math.round((completedCount / appState.tasks.length) * 100);
    document.getElementById('productivityScore').textContent = `${score}%`;
}

// ========================================
// CLOCK & TIME FUNCTIONS
// ========================================

function startClock() {
    updateClock();
    setInterval(updateClock, 1000);
}

function updateClock() {
    const now = new Date();

    // Update time
    const timeString = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    });
    document.getElementById('currentTime').textContent = timeString;

    // Update date
    const dateString = now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    document.getElementById('currentDate').textContent = dateString;
}

function checkCurrentActivity() {
    setInterval(() => {
        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();

        // Highlight current timeline block
        const blocks = document.querySelectorAll('.timeline-block');
        blocks.forEach(block => block.classList.remove('active'));

        // Find and highlight current activity (simplified)
        // In a full implementation, this would parse time ranges and match current time
    }, 60000); // Check every minute
}

// ========================================
// EVENT LISTENERS
// ========================================

function setupEventListeners() {
    // Task actions
    document.getElementById('tasksGrid').addEventListener('click', handleTaskAction);

    // Settings toggle
    document.getElementById('settingsToggle').addEventListener('click', toggleSettings);

    // Settings checkboxes
    document.getElementById('notificationsEnabled').addEventListener('change', (e) => {
        appState.settings.notificationsEnabled = e.target.checked;
        saveData();
    });

    document.getElementById('soundEnabled').addEventListener('change', (e) => {
        appState.settings.soundEnabled = e.target.checked;
        saveData();
    });

    // Reset buttons
    document.getElementById('resetDay').addEventListener('click', resetDay);
    document.getElementById('clearAllData').addEventListener('click', clearAllData);

    // Focus modal
    document.getElementById('focusClose').addEventListener('click', closeFocusMode);
    document.getElementById('focusStart').addEventListener('click', startFocusTimer);
    document.getElementById('focusPause').addEventListener('click', pauseFocusTimer);
    document.getElementById('focusStop').addEventListener('click', completeFocusMode);

    // Toast close
    document.getElementById('toastClose').addEventListener('click', hideNotification);
}

function handleTaskAction(e) {
    const button = e.target.closest('button');
    const statusBtn = e.target.closest('.task-status');

    if (button) {
        const taskId = button.dataset.taskId;
        const action = button.dataset.action;
        const task = appState.tasks.find(t => t.id === taskId);

        if (action === 'focus') {
            openFocusMode(task);
        } else if (action === 'complete') {
            toggleTaskCompletion(task);
        }
    } else if (statusBtn) {
        const taskId = statusBtn.dataset.taskId;
        const task = appState.tasks.find(t => t.id === taskId);
        toggleTaskCompletion(task);
    }
}

function toggleTaskCompletion(task) {
    task.completedToday = !task.completedToday;
    if (task.completedToday) {
        task.timeSpent = task.duration;
        showNotification('Task Completed! 🎉', `Great job completing ${task.name}!`);
    } else {
        task.timeSpent = 0;
    }

    saveData();
    logDailyProgress();
    renderTasks();
    renderTimeline();
    updateAnalytics();
    updateProductivityScore();
}

// ========================================
// FOCUS MODE
// ========================================

function openFocusMode(task) {
    appState.currentFocusTask = task;
    appState.focusTimeRemaining = task.duration * 60; // Convert to seconds

    document.getElementById('focusTaskName').textContent = task.name;
    document.getElementById('focusQuote').textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    updateFocusTimer();

    document.getElementById('focusModal').classList.add('active');
    document.getElementById('focusStart').style.display = 'inline-block';
    document.getElementById('focusPause').style.display = 'none';
    document.getElementById('focusStop').style.display = 'none';
}

function closeFocusMode() {
    if (appState.focusTimer) {
        clearInterval(appState.focusTimer);
        appState.focusTimer = null;
    }
    document.getElementById('focusModal').classList.remove('active');
}

function startFocusTimer() {
    document.getElementById('focusStart').style.display = 'none';
    document.getElementById('focusPause').style.display = 'inline-block';
    document.getElementById('focusStop').style.display = 'inline-block';

    appState.focusTimer = setInterval(() => {
        appState.focusTimeRemaining--;
        updateFocusTimer();

        // Update task time spent
        const task = appState.currentFocusTask;
        task.timeSpent = Math.min(task.duration, Math.floor((task.duration * 60 - appState.focusTimeRemaining) / 60));

        if (appState.focusTimeRemaining <= 0) {
            completeFocusMode();
        }
    }, 1000);
}

function pauseFocusTimer() {
    if (appState.focusTimer) {
        clearInterval(appState.focusTimer);
        appState.focusTimer = null;
        document.getElementById('focusStart').style.display = 'inline-block';
        document.getElementById('focusPause').style.display = 'none';
    }
}

function completeFocusMode() {
    const task = appState.currentFocusTask;
    task.completedToday = true;
    task.timeSpent = task.duration;

    saveData();
    logDailyProgress();
    renderTasks();
    renderTimeline();
    updateAnalytics();
    updateProductivityScore();

    showNotification('Focus Session Complete! 🎉', `Excellent work on ${task.name}!`);
    closeFocusMode();
}

function updateFocusTimer() {
    const minutes = Math.floor(appState.focusTimeRemaining / 60);
    const seconds = appState.focusTimeRemaining % 60;
    const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    document.getElementById('focusTimer').textContent = display;
}

// ========================================
// NOTIFICATIONS
// ========================================

function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

function scheduleNotifications() {
    // Clear existing timers
    appState.notificationTimers.forEach(timer => clearTimeout(timer));
    appState.notificationTimers = [];

    if (!appState.settings.notificationsEnabled) return;

    const now = new Date();

    // Schedule notifications 10 minutes before each task
    appState.tasks.forEach(task => {
        const notifyTime = new Date();
        notifyTime.setHours(task.startTime.hour, task.startTime.minute - 10, 0, 0);

        const timeUntilNotify = notifyTime.getTime() - now.getTime();

        if (timeUntilNotify > 0 && timeUntilNotify < 24 * 60 * 60 * 1000) { // Within 24 hours
            const timer = setTimeout(() => {
                showNotification(
                    `${task.name} in 10 minutes`,
                    `Get ready for your scheduled task at ${task.time}`
                );
                sendBrowserNotification(task.name, `Starting soon at ${task.time}`);
            }, timeUntilNotify);

            appState.notificationTimers.push(timer);
        }
    });
}

function sendBrowserNotification(title, message) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, {
            body: message,
            icon: '🎯',
            badge: '🎯'
        });
    }
}

function showNotification(title, message) {
    document.getElementById('toastTitle').textContent = title;
    document.getElementById('toastMessage').textContent = message;

    const toast = document.getElementById('notificationToast');
    toast.classList.add('active');

    setTimeout(() => {
        toast.classList.remove('active');
    }, 5000);
}

function hideNotification() {
    document.getElementById('notificationToast').classList.remove('active');
}

// ========================================
// SETTINGS
// ========================================

function toggleSettings() {
    const content = document.getElementById('settingsContent');
    content.classList.toggle('active');
}

function resetDay() {
    if (confirm('Reset all progress for today?')) {
        appState.tasks.forEach(task => {
            task.completedToday = false;
            task.timeSpent = 0;
        });

        // Save locally
        saveDataLocally();

        // Sync reset to Firebase
        if (syncEnabled) {
            const dailyLog = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_LOG) || '{}');
            syncToFirebase({
                tasks: appState.tasks,
                dailyLog: dailyLog
            });
        }

        renderTasks();
        renderTimeline();
        updateAnalytics();
        updateProductivityScore();
        showNotification('Day Reset ✨', 'Your progress for today has been reset.');
    }
}

function clearAllData() {
    if (confirm('⚠️ This will delete ALL your data including sync settings. Are you sure?')) {
        const savedPin = localStorage.getItem('userSyncPin');

        // Clear Firebase data if syncing
        if (syncEnabled && savedPin) {
            // Clear the user's data in Firebase
            const userRef = firebase.database().ref(`users/pin_${savedPin}`);
            userRef.remove().then(() => {
                console.log('Firebase data cleared');
            }).catch((error) => {
                console.error('Error clearing Firebase data:', error);
            });
        }

        // Clear all local storage
        localStorage.clear();

        // Reload to show PIN modal again
        setTimeout(() => {
            location.reload();
        }, 300);
    }
}

// ========================================
// WEEKLY DATA & LOGGING
// ========================================

function logDailyProgress() {
    const today = new Date().toDateString();
    const dailyLog = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_LOG) || '{}');

    const completedCount = appState.tasks.filter(t => t.completedToday).length;
    const totalTime = appState.tasks.reduce((sum, task) => sum + task.timeSpent, 0);

    dailyLog[today] = {
        tasksCompleted: completedCount,
        totalMinutes: totalTime,
        productivityScore: Math.round((completedCount / appState.tasks.length) * 100),
        completed: completedCount >= appState.tasks.length * 0.5 // 50% threshold
    };

    localStorage.setItem(STORAGE_KEYS.DAILY_LOG, JSON.stringify(dailyLog));
}

function getWeeklyData() {
    const dailyLog = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_LOG) || '{}');
    const weekData = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toDateString();

        weekData.push(dailyLog[dateStr] || {
            tasksCompleted: 0,
            totalMinutes: 0,
            productivityScore: 0,
            completed: false
        });
    }

    return weekData;
}

// ========================================
// PIN MODAL
// ========================================

function setupPinModal() {
    const pinInputs = [
        document.getElementById('pin1'),
        document.getElementById('pin2'),
        document.getElementById('pin3'),
        document.getElementById('pin4')
    ];

    // Auto-focus and move to next input
    pinInputs.forEach((input, index) => {
        input.addEventListener('input', (e) => {
            const value = e.target.value;

            // Only allow digits
            e.target.value = value.replace(/[^0-9]/g, '');

            // Move to next input
            if (e.target.value && index < 3) {
                pinInputs[index + 1].focus();
            }
        });

        // Handle backspace
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !e.target.value && index > 0) {
                pinInputs[index - 1].focus();
            }
        });
    });

    // Handle PIN submit
    document.getElementById('pinSubmit').addEventListener('click', () => {
        const pin = pinInputs.map(input => input.value).join('');

        if (pin.length !== 4) {
            showNotification('Invalid PIN', 'Please enter a 4-digit PIN');
            return;
        }

        // Save PIN and setup sync
        localStorage.setItem('userSyncPin', pin);
        setupFirebaseSync(pin);

        // Close modal
        document.getElementById('pinModal').classList.remove('active');
        showNotification('Cloud Sync Enabled! ☁️', 'Your data will now sync across all devices');
    });

    // Handle skip
    document.getElementById('pinSkip').addEventListener('click', () => {
        document.getElementById('pinModal').classList.remove('active');
        showNotification('Local Mode', 'Your data will be stored locally only');
    });

    // Focus first input
    setTimeout(() => {
        pinInputs[0].focus();
    }, 500);
}

// Initialize settings checkboxes
window.addEventListener('load', () => {
    document.getElementById('notificationsEnabled').checked = appState.settings.notificationsEnabled;
    document.getElementById('soundEnabled').checked = appState.settings.soundEnabled;
});
