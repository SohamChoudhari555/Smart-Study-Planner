// Task Management Class
class TaskManager {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        // Initialize reminderCount for any existing tasks that don't have it
        this.tasks = this.tasks.map(task => ({
            ...task,
            reminderCount: task.reminderCount || 0
        }));
        this.setupEventListeners();
        this.updateDashboard();
        this.setupNotifications();
    }

    // Event Listeners Setup
    setupEventListeners() {
        // Add Task Button
        document.getElementById('addTaskBtn').addEventListener('click', () => this.openModal());

        // Modal Close Button
        document.querySelector('.close').addEventListener('click', () => this.closeModal());

        // Task Form Submit
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleTaskSubmit();
        });

        // Filter Buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.filterTasks(e.target.dataset.filter);
            });
        });

        // Window Click (Close Modal)
        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('taskModal')) {
                this.closeModal();
            }
        });
    }

    // Modal Management
    openModal(taskId = null) {
        const modal = document.getElementById('taskModal');
        const modalTitle = document.getElementById('modalTitle');
        const form = document.getElementById('taskForm');

        if (taskId) {
            const task = this.tasks.find(t => t.id === taskId);
            modalTitle.textContent = 'Edit Task';
            form.elements.taskName.value = task.name;
            form.elements.taskDescription.value = task.description;
            form.elements.dueDate.value = task.dueDate;
            form.elements.priority.value = task.priority;
            form.elements.reminderTime.value = task.reminder;
            form.dataset.editId = taskId;
        } else {
            modalTitle.textContent = 'Add New Task';
            form.reset();
            delete form.dataset.editId;
        }

        modal.style.display = 'block';
    }

    closeModal() {
        const modal = document.getElementById('taskModal');
        modal.style.display = 'none';
    }

    // Task Management
    handleTaskSubmit() {
        const form = document.getElementById('taskForm');
        const taskData = {
            name: form.elements.taskName.value,
            description: form.elements.taskDescription.value,
            dueDate: form.elements.dueDate.value,
            priority: form.elements.priority.value,
            reminder: form.elements.reminderTime.value,
            notificationsEnabled: form.elements.notificationSettings.value === 'on',
            reminderCount: 0,
            completed: false
        };

        if (form.dataset.editId) {
            this.updateTask(form.dataset.editId, taskData);
        } else {
            this.addTask(taskData);
        }

        this.closeModal();
        this.updateDashboard();
    }

    addTask(taskData) {
        const task = {
            id: Date.now().toString(),
            createdAt: new Date().toISOString(),
            ...taskData
        };

        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();
        this.scheduleReminder(task);
    }

    updateTask(taskId, taskData) {
        const index = this.tasks.findIndex(t => t.id === taskId);
        if (index !== -1) {
            this.tasks[index] = {
                ...this.tasks[index],
                ...taskData,
                updatedAt: new Date().toISOString()
            };
            this.saveTasks();
            this.renderTasks();
            this.scheduleReminder(this.tasks[index]);
        }
    }

    deleteTask(taskId) {
        this.tasks = this.tasks.filter(t => t.id !== taskId);
        this.saveTasks();
        this.renderTasks();
        this.updateDashboard();
    }

    toggleTaskStatus(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateDashboard();
        }
    }

    // Storage Management
    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    // UI Updates
    updateDashboard() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.completed).length;
        const pendingTasks = totalTasks - completedTasks;

        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('pendingTasks').textContent = pendingTasks;

        this.updateTimeline();
    }

    filterTasks(filter = 'all') {
        const tasks = this.tasks.filter(task => {
            if (filter === 'completed') return task.completed;
            if (filter === 'pending') return !task.completed;
            return true;
        });

        this.renderTasks(tasks);
    }

    renderTasks(tasksToRender = this.tasks) {
        const taskList = document.getElementById('taskList');
        taskList.innerHTML = '';

        tasksToRender.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .forEach(task => {
                const taskElement = this.createTaskElement(task);
                taskList.appendChild(taskElement);
            });
    }

    createTaskElement(task) {
        const div = document.createElement('div');
        div.className = `task-item ${task.completed ? 'completed' : ''}`;
        div.setAttribute('data-task-id', task.id);
        div.innerHTML = `
            <div class="task-info">
                <div class="task-title">${task.name}</div>
                <div class="task-meta">
                    <span class="priority-${task.priority}">${task.priority}</span> | 
                    Due: ${new Date(task.dueDate).toLocaleString()} |
                    <span class="notification-status ${task.notificationsEnabled ? 'enabled' : 'disabled'}">
                        <i class="fas ${task.notificationsEnabled ? 'fa-bell' : 'fa-bell-slash'}"></i>
                        ${task.reminderCount || 0}/2 reminders sent
                    </span>
                </div>
            </div>
            <div class="task-actions">
                <button onclick="taskManager.toggleTaskStatus('${task.id}')" class="btn-action">
                    <i class="fas ${task.completed ? 'fa-undo' : 'fa-check'}"></i>
                </button>
                <button onclick="taskManager.openModal('${task.id}')" class="btn-action">
                    <i class="fas fa-edit"></i>
                </button>
                <button onclick="taskManager.deleteTask('${task.id}')" class="btn-action">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        return div;
    }

    updateTimeline() {
        const timeline = document.getElementById('timeline');
        timeline.innerHTML = '';

        this.tasks
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .forEach(task => {
                const timelineItem = document.createElement('div');
                timelineItem.className = 'timeline-item';
                timelineItem.innerHTML = `
                    <div class="timeline-content">
                        <h3>${task.name}</h3>
                        <p>${task.description}</p>
                        <span class="timeline-date">Due: ${new Date(task.dueDate).toLocaleString()}</span>
                    </div>
                `;
                timeline.appendChild(timelineItem);
            });
    }

    // Notification System
    setupNotifications() {
        if ('Notification' in window) {
            Notification.requestPermission();
        }
        
        // Check for due tasks every minute
        setInterval(() => this.checkReminders(), 60000);
    }

    scheduleReminder(task) {
        if (task.reminder === 'none') return;

        const reminderTime = new Date(task.dueDate);
        reminderTime.setMinutes(reminderTime.getMinutes() - parseInt(task.reminder));

        const now = new Date();
        if (reminderTime > now) {
            setTimeout(() => {
                this.showNotification(task);
            }, reminderTime - now);
        }
    }

    checkReminders() {
        const now = new Date();
        this.tasks.forEach(task => {
            if (task.completed) return;

            const dueDate = new Date(task.dueDate);
            const reminderTime = new Date(task.dueDate);
            reminderTime.setMinutes(reminderTime.getMinutes() - parseInt(task.reminder));

            if (now >= reminderTime && now < dueDate) {
                this.showNotification(task);
            }
        });
    }

    showNotification(task) {
        // Check if notifications are enabled for this task and reminder count is less than 2
        if (task.notificationsEnabled && task.reminderCount < 2 &&
            'Notification' in window && Notification.permission === 'granted') {
            new Notification('Study Task Reminder', {
                body: `Task "${task.name}" is due ${new Date(task.dueDate).toLocaleString()}`,
                icon: '/favicon.ico'
            });
            
            // Increment reminder count and save to storage
            task.reminderCount++;
            this.saveTasks();
            
            // Update the task display in real-time
            this.updateTaskDisplay(task);
        }
    }

    // New method to update a single task's display
    updateTaskDisplay(task) {
        const taskElement = document.querySelector(`[data-task-id="${task.id}"]`);
        if (taskElement) {
            const notificationStatus = taskElement.querySelector('.notification-status');
            if (notificationStatus) {
                notificationStatus.innerHTML = `
                    <i class="fas ${task.notificationsEnabled ? 'fa-bell' : 'fa-bell-slash'}"></i>
                    ${task.reminderCount || 0}/2 reminders sent
                `;
            }
        }
    }
}

// Initialize Task Manager
const taskManager = new TaskManager();

// Initialize Tooltips and other UI enhancements
document.addEventListener('DOMContentLoaded', () => {
    taskManager.renderTasks();
});