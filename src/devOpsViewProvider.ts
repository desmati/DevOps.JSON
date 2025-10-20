/**
 * DevOps.JSON Viewer - Webview Provider
 *
 * Copyright (C) 2025 Mohammad Hossein Dokht Esmati (desmati@gmail.com)
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * IMPORTANT: Any use of this code requires your entire project to be
 * licensed under AGPL-3.0 or compatible copyleft license.
 * Commercial use requires written permission. Contact: desmati@gmail.com
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */

import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

interface DevOpsData {
    project: string;
    version: string;
    lastUpdated: string;
    lanes: string[];
    tasks: Task[];
    statistics: Statistics;
    notes: string[];
}

interface Task {
    id: string;
    title: string;
    description: string;
    status: string;
    priority: string;
    estimatedHours: number;
    tags: string[];
    subtasks: Subtask[];
    dependencies: string[];
    blockers: string[];
}

interface Subtask {
    id: string;
    title: string;
    description: string;
    completed: boolean;
}

interface Statistics {
    totalTasks: number;
    totalSubtasks: number;
    totalEstimatedHours: number;
    todoCount: number;
    doingCount: number;
    doneCount: number;
    completedSubtasks: number;
    progressPercentage: number;
    hoursInvested: number;
    hoursRemaining: number;
}

interface TodoComment {
    file: string;
    line: number;
    text: string;
}

export class DevOpsViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'devops-json-viewer.mainView';

    private _view?: vscode.WebviewView;
    private _devOpsData?: DevOpsData;
    private _todos: TodoComment[] = [];
    private _fileWatcher?: vscode.FileSystemWatcher;

    constructor(private readonly _extensionUri: vscode.Uri) {
        this.setupFileWatcher();
    }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        // Handle messages from the webview
        webviewView.webview.onDidReceiveMessage(async data => {
            switch (data.type) {
                case 'ready':
                    this.refresh();
                    break;
                case 'saveData':
                    await this.saveDevOpsData(data.data);
                    break;
                case 'openFile':
                    this.openFile(data.file, data.line);
                    break;
                case 'createSample':
                    await this.createSampleDevOpsFile();
                    break;
            }
        });

        this.refresh();
    }

    private setupFileWatcher() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders) {
            const pattern = new vscode.RelativePattern(
                workspaceFolders[0],
                '**/devops.json'
            );
            this._fileWatcher = vscode.workspace.createFileSystemWatcher(pattern);

            this._fileWatcher.onDidChange(() => {
                this.refresh();
            });

            this._fileWatcher.onDidCreate(() => {
                this.refresh();
            });

            this._fileWatcher.onDidDelete(() => {
                this.refresh();
            });
        }
    }

    public refresh() {
        this.loadDevOpsData();
        this.updateWebview();
    }

    public updateTodos(todos: TodoComment[]) {
        this._todos = todos;
        this.updateWebview();
    }

    private updateWebview() {
        if (this._view) {
            this._view.webview.postMessage({
                type: 'update',
                data: this._devOpsData,
                todos: this._todos
            });
        }
    }

    private loadDevOpsData() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            this._devOpsData = undefined;
            return;
        }

        const devOpsJsonPath = path.join(workspaceFolders[0].uri.fsPath, 'devops.json');

        if (fs.existsSync(devOpsJsonPath)) {
            try {
                const content = fs.readFileSync(devOpsJsonPath, 'utf8');
                this._devOpsData = JSON.parse(content);
            } catch (error) {
                vscode.window.showErrorMessage(`Error reading devops.json: ${error}`);
            }
        } else {
            this._devOpsData = undefined;
        }
    }

    private async saveDevOpsData(data: DevOpsData) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            return;
        }

        const devOpsJsonPath = path.join(workspaceFolders[0].uri.fsPath, 'devops.json');

        try {
            fs.writeFileSync(devOpsJsonPath, JSON.stringify(data, null, 2), 'utf8');
            vscode.window.showInformationMessage('DevOps.JSON saved successfully');
        } catch (error) {
            vscode.window.showErrorMessage(`Error saving devops.json: ${error}`);
        }
    }

    private async createSampleDevOpsFile() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            vscode.window.showErrorMessage('Please open a workspace folder first');
            return;
        }

        const devOpsJsonPath = path.join(workspaceFolders[0].uri.fsPath, 'devops.json');

        const sampleData: DevOpsData = {
            project: "Sample Project",
            version: "1.0.0",
            lastUpdated: new Date().toISOString().split('T')[0],
            lanes: ["TODO", "DOING", "DONE"],
            tasks: [
                {
                    id: "TASK-001",
                    title: "Setup Project Infrastructure",
                    description: "Initialize the project with necessary configuration and dependencies",
                    status: "DONE",
                    priority: "HIGH",
                    estimatedHours: 8,
                    tags: ["setup", "infrastructure"],
                    subtasks: [
                        {
                            id: "TASK-001-1",
                            title: "Create project structure",
                            description: "Setup folder structure and basic files",
                            completed: true
                        },
                        {
                            id: "TASK-001-2",
                            title: "Configure build system",
                            description: "Setup build tools and scripts",
                            completed: true
                        }
                    ],
                    dependencies: [],
                    blockers: []
                },
                {
                    id: "TASK-002",
                    title: "Implement Core Features",
                    description: "Develop the main functionality of the application",
                    status: "DOING",
                    priority: "CRITICAL",
                    estimatedHours: 24,
                    tags: ["development", "features"],
                    subtasks: [
                        {
                            id: "TASK-002-1",
                            title: "Design API",
                            description: "Create API specification",
                            completed: true
                        },
                        {
                            id: "TASK-002-2",
                            title: "Implement business logic",
                            description: "Code the core functionality",
                            completed: false
                        },
                        {
                            id: "TASK-002-3",
                            title: "Add error handling",
                            description: "Implement comprehensive error handling",
                            completed: false
                        }
                    ],
                    dependencies: ["TASK-001"],
                    blockers: []
                },
                {
                    id: "TASK-003",
                    title: "Write Documentation",
                    description: "Create user and developer documentation",
                    status: "TODO",
                    priority: "MEDIUM",
                    estimatedHours: 12,
                    tags: ["documentation"],
                    subtasks: [
                        {
                            id: "TASK-003-1",
                            title: "Write README",
                            description: "Create comprehensive README file",
                            completed: false
                        },
                        {
                            id: "TASK-003-2",
                            title: "Add API documentation",
                            description: "Document all API endpoints",
                            completed: false
                        }
                    ],
                    dependencies: ["TASK-002"],
                    blockers: []
                }
            ],
            statistics: {
                totalTasks: 3,
                totalSubtasks: 7,
                totalEstimatedHours: 44,
                todoCount: 1,
                doingCount: 1,
                doneCount: 1,
                completedSubtasks: 2,
                progressPercentage: 28.57,
                hoursInvested: 8,
                hoursRemaining: 36
            },
            notes: [
                "This is a sample DevOps.JSON file",
                "Edit tasks by modifying this file or using the UI",
                "Use lane filters to organize your work",
                "Track your progress with the statistics dashboard"
            ]
        };

        try {
            fs.writeFileSync(devOpsJsonPath, JSON.stringify(sampleData, null, 2), 'utf8');
            vscode.window.showInformationMessage('Sample devops.json file created successfully!');
            this.refresh();
        } catch (error) {
            vscode.window.showErrorMessage(`Error creating devops.json: ${error}`);
        }
    }

    private openFile(file: string, line: number) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            return;
        }

        const filePath = path.join(workspaceFolders[0].uri.fsPath, file);
        const uri = vscode.Uri.file(filePath);

        vscode.workspace.openTextDocument(uri).then(doc => {
            vscode.window.showTextDocument(doc).then(editor => {
                const position = new vscode.Position(line - 1, 0);
                editor.selection = new vscode.Selection(position, position);
                editor.revealRange(
                    new vscode.Range(position, position),
                    vscode.TextEditorRevealType.InCenter
                );
            });
        });
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>DevOps.JSON Viewer</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            font-family: var(--vscode-font-family);
            font-size: var(--vscode-font-size);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 16px;
        }

        .header {
            margin-bottom: 20px;
            padding-bottom: 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }

        .project-title {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 8px;
        }

        .project-info {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
        }

        .tabs {
            display: flex;
            gap: 8px;
            margin-bottom: 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }

        .tab {
            padding: 8px 16px;
            background: none;
            border: none;
            color: var(--vscode-foreground);
            cursor: pointer;
            border-bottom: 2px solid transparent;
            font-size: 14px;
        }

        .tab:hover {
            background-color: var(--vscode-toolbar-hoverBackground);
        }

        .tab.active {
            border-bottom-color: var(--vscode-focusBorder);
            color: var(--vscode-focusBorder);
        }

        .tab-content {
            display: none;
        }

        .tab-content.active {
            display: block;
        }

        .filter-buttons {
            display: flex;
            gap: 8px;
            margin-bottom: 16px;
            flex-wrap: wrap;
        }

        .filter-btn {
            padding: 6px 12px;
            background-color: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
        }

        .filter-btn:hover {
            background-color: var(--vscode-button-secondaryHoverBackground);
        }

        .filter-btn.active {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }

        .task-card {
            background-color: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            padding: 16px;
            margin-bottom: 12px;
            cursor: pointer;
            transition: all 0.2s;
        }

        .task-card:hover {
            border-color: var(--vscode-focusBorder);
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        }

        .task-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 8px;
        }

        .task-id {
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            font-weight: bold;
        }

        .task-title {
            font-size: 16px;
            font-weight: 600;
            margin: 4px 0;
        }

        .task-meta {
            display: flex;
            gap: 12px;
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            margin-top: 8px;
        }

        .status-badge {
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
        }

        .status-TODO {
            background-color: #3b82f6;
            color: white;
        }

        .status-DOING {
            background-color: #f59e0b;
            color: white;
        }

        .status-DONE {
            background-color: #10b981;
            color: white;
        }

        .priority-badge {
            padding: 2px 8px;
            border-radius: 4px;
            font-size: 10px;
            font-weight: 600;
        }

        .priority-CRITICAL {
            background-color: #dc2626;
            color: white;
        }

        .priority-HIGH {
            background-color: #f59e0b;
            color: white;
        }

        .priority-MEDIUM {
            background-color: #3b82f6;
            color: white;
        }

        .priority-LOW {
            background-color: #6b7280;
            color: white;
        }

        .task-tags {
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
            margin-top: 8px;
        }

        .tag {
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            padding: 2px 8px;
            border-radius: 4px;
            font-size: 10px;
        }

        .task-description {
            margin-top: 12px;
            font-size: 13px;
            color: var(--vscode-descriptionForeground);
            line-height: 1.5;
        }

        .task-details {
            display: none;
            margin-top: 16px;
            padding-top: 16px;
            border-top: 1px solid var(--vscode-panel-border);
        }

        .task-card.expanded .task-details {
            display: block;
        }

        .subtasks {
            margin-top: 12px;
        }

        .subtask-title {
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 8px;
        }

        .subtask-item {
            padding: 8px;
            margin-bottom: 6px;
            background-color: var(--vscode-input-background);
            border-radius: 4px;
            font-size: 12px;
        }

        .subtask-item.completed {
            opacity: 0.6;
            text-decoration: line-through;
        }

        .subtask-checkbox {
            margin-right: 8px;
        }

        .statistics {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 12px;
            margin-bottom: 16px;
        }

        .stat-card {
            background-color: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            padding: 12px;
        }

        .stat-value {
            font-size: 24px;
            font-weight: bold;
            color: var(--vscode-foreground);
        }

        .stat-label {
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            margin-top: 4px;
        }

        .progress-bar {
            width: 100%;
            height: 8px;
            background-color: var(--vscode-input-background);
            border-radius: 4px;
            overflow: hidden;
            margin-top: 8px;
        }

        .progress-fill {
            height: 100%;
            background-color: var(--vscode-progressBar-background);
            transition: width 0.3s;
        }

        .notes-list {
            list-style: none;
        }

        .note-item {
            padding: 12px;
            margin-bottom: 8px;
            background-color: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            font-size: 13px;
            line-height: 1.5;
            position: relative;
        }

        .note-item:before {
            content: "•";
            position: absolute;
            left: -8px;
            color: var(--vscode-focusBorder);
            font-weight: bold;
        }

        .note-item.editable {
            cursor: pointer;
        }

        .note-item.editable:hover {
            border-color: var(--vscode-focusBorder);
        }

        .note-editor {
            width: 100%;
            min-height: 60px;
            padding: 8px;
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            font-family: inherit;
            font-size: 13px;
            resize: vertical;
        }

        .note-actions {
            display: flex;
            gap: 8px;
            margin-top: 8px;
        }

        .btn {
            padding: 6px 12px;
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
        }

        .btn:hover {
            background-color: var(--vscode-button-hoverBackground);
        }

        .btn-secondary {
            background-color: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }

        .btn-secondary:hover {
            background-color: var(--vscode-button-secondaryHoverBackground);
        }

        .todo-comment {
            padding: 10px;
            margin-bottom: 8px;
            background-color: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
        }

        .todo-comment:hover {
            border-color: var(--vscode-focusBorder);
        }

        .todo-file {
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            margin-bottom: 4px;
        }

        .todo-text {
            font-size: 13px;
            color: var(--vscode-foreground);
        }

        .empty-state {
            text-align: center;
            padding: 40px;
            color: var(--vscode-descriptionForeground);
        }

        .search-box {
            width: 100%;
            padding: 8px 12px;
            margin-bottom: 16px;
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            font-family: inherit;
            font-size: 13px;
        }

        .search-box:focus {
            outline: none;
            border-color: var(--vscode-focusBorder);
        }

        .edit-mode-controls {
            margin-bottom: 16px;
            padding: 12px;
            background-color: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
        }

        .edit-field {
            margin-bottom: 12px;
        }

        .edit-field label {
            display: block;
            font-size: 12px;
            font-weight: 600;
            margin-bottom: 4px;
            color: var(--vscode-foreground);
        }

        .edit-field input,
        .edit-field select,
        .edit-field textarea {
            width: 100%;
            padding: 6px 10px;
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            font-family: inherit;
            font-size: 13px;
        }

        .edit-field textarea {
            min-height: 80px;
            resize: vertical;
        }
    </style>
</head>
<body>
    <div id="app">
        <div class="header">
            <div class="project-title">Loading...</div>
            <div class="project-info"></div>
        </div>

        <div class="tabs">
            <button class="tab active" data-tab="tasks">Tasks</button>
            <button class="tab" data-tab="statistics">Statistics</button>
            <button class="tab" data-tab="notes">Notes</button>
            <button class="tab" data-tab="todos">TODO Comments</button>
        </div>

        <div id="tasks-tab" class="tab-content active">
            <input type="text" id="search" class="search-box" placeholder="Search tasks...">
            <div class="filter-buttons">
                <button class="filter-btn active" data-filter="ALL">All</button>
                <button class="filter-btn" data-filter="TODO">TODO</button>
                <button class="filter-btn" data-filter="DOING">DOING</button>
                <button class="filter-btn" data-filter="DONE">DONE</button>
            </div>
            <div id="tasks-container"></div>
        </div>

        <div id="statistics-tab" class="tab-content">
            <div id="statistics-container"></div>
        </div>

        <div id="notes-tab" class="tab-content">
            <div id="notes-container"></div>
        </div>

        <div id="todos-tab" class="tab-content">
            <div id="todos-container"></div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        let devOpsData = null;
        let todosData = [];
        let currentFilter = 'ALL';
        let searchQuery = '';

        // Initialize
        vscode.postMessage({ type: 'ready' });

        // Handle messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            switch (message.type) {
                case 'update':
                    devOpsData = message.data;
                    todosData = message.todos || [];
                    render();
                    break;
            }
        });

        // Tab switching
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;

                document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

                tab.classList.add('active');
                document.getElementById(tabName + '-tab').classList.add('active');
            });
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentFilter = btn.dataset.filter;
                renderTasks();
            });
        });

        // Search
        document.getElementById('search').addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase();
            renderTasks();
        });

        function render() {
            if (!devOpsData) {
                // Show empty state with create button
                document.querySelector('.project-title').textContent = 'No devops.json found';
                document.querySelector('.project-info').textContent = 'Create a sample file to get started';

                const container = document.getElementById('tasks-container');
                container.innerHTML = \`
                    <div class="empty-state">
                        <h2 style="margin-bottom: 16px;">Welcome to DevOps.JSON Viewer</h2>
                        <p style="margin-bottom: 24px;">No devops.json file found in your workspace.</p>
                        <button class="btn" id="create-sample-btn" style="font-size: 14px; padding: 10px 20px;">
                            Create Sample devops.json File
                        </button>
                    </div>
                \`;

                document.getElementById('create-sample-btn').addEventListener('click', () => {
                    vscode.postMessage({ type: 'createSample' });
                });

                // Clear other tabs
                document.getElementById('statistics-container').innerHTML = '<div class="empty-state">No data available</div>';
                document.getElementById('notes-container').innerHTML = '<div class="empty-state">No data available</div>';
                return;
            }

            // Update header
            document.querySelector('.project-title').textContent = devOpsData.project;
            document.querySelector('.project-info').textContent =
                \`Version \${devOpsData.version} • Last updated: \${devOpsData.lastUpdated}\`;

            renderTasks();
            renderStatistics();
            renderNotes();
            renderTodos();
        }

        function renderTasks() {
            if (!devOpsData) {
                return;
            }

            const container = document.getElementById('tasks-container');
            let tasks = devOpsData.tasks;

            // Apply filter
            if (currentFilter !== 'ALL') {
                tasks = tasks.filter(task => task.status === currentFilter);
            }

            // Apply search
            if (searchQuery) {
                tasks = tasks.filter(task =>
                    task.title.toLowerCase().includes(searchQuery) ||
                    task.description.toLowerCase().includes(searchQuery) ||
                    task.id.toLowerCase().includes(searchQuery) ||
                    task.tags.some(tag => tag.toLowerCase().includes(searchQuery))
                );
            }

            if (tasks.length === 0) {
                container.innerHTML = '<div class="empty-state">No tasks found</div>';
                return;
            }

            container.innerHTML = tasks.map(task => \`
                <div class="task-card" data-task-id="\${task.id}">
                    <div class="task-header">
                        <div>
                            <div class="task-id">\${task.id}</div>
                            <div class="task-title">\${task.title}</div>
                        </div>
                        <span class="status-badge status-\${task.status}">\${task.status}</span>
                    </div>
                    <div class="task-description">\${task.description}</div>
                    <div class="task-meta">
                        <span class="priority-badge priority-\${task.priority}">\${task.priority}</span>
                        <span>\${task.estimatedHours}h estimated</span>
                        <span>\${task.subtasks.length} subtasks</span>
                        <span>\${task.subtasks.filter(st => st.completed).length}/\${task.subtasks.length} completed</span>
                    </div>
                    <div class="task-tags">
                        \${task.tags.map(tag => \`<span class="tag">\${tag}</span>\`).join('')}
                    </div>
                    <div class="task-details">
                        <div class="subtasks">
                            <div class="subtask-title">Subtasks:</div>
                            \${task.subtasks.map(subtask => \`
                                <div class="subtask-item \${subtask.completed ? 'completed' : ''}">
                                    <input type="checkbox" class="subtask-checkbox"
                                           \${subtask.completed ? 'checked' : ''}
                                           data-task-id="\${task.id}"
                                           data-subtask-id="\${subtask.id}">
                                    <strong>\${subtask.id}:</strong> \${subtask.title} - \${subtask.description}
                                </div>
                            \`).join('')}
                        </div>
                        \${task.dependencies.length > 0 ? \`
                            <div style="margin-top: 12px; font-size: 12px;">
                                <strong>Dependencies:</strong> \${task.dependencies.join(', ')}
                            </div>
                        \` : ''}
                        \${task.blockers.length > 0 ? \`
                            <div style="margin-top: 8px; font-size: 12px; color: #dc2626;">
                                <strong>Blockers:</strong> \${task.blockers.join(', ')}
                            </div>
                        \` : ''}
                    </div>
                </div>
            \`).join('');

            // Add click handlers
            container.querySelectorAll('.task-card').forEach(card => {
                card.addEventListener('click', (e) => {
                    if (e.target.classList.contains('subtask-checkbox')) {
                        return;
                    }
                    card.classList.toggle('expanded');
                });
            });

            // Add checkbox handlers
            container.querySelectorAll('.subtask-checkbox').forEach(checkbox => {
                checkbox.addEventListener('change', (e) => {
                    e.stopPropagation();
                    const taskId = checkbox.dataset.taskId;
                    const subtaskId = checkbox.dataset.subtaskId;
                    toggleSubtask(taskId, subtaskId, checkbox.checked);
                });
            });
        }

        function renderStatistics() {
            if (!devOpsData || !devOpsData.statistics) {
                return;
            }

            const stats = devOpsData.statistics;
            const container = document.getElementById('statistics-container');

            container.innerHTML = \`
                <div class="statistics">
                    <div class="stat-card">
                        <div class="stat-value">\${stats.totalTasks}</div>
                        <div class="stat-label">Total Tasks</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.totalSubtasks}</div>
                        <div class="stat-label">Total Subtasks</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.todoCount}</div>
                        <div class="stat-label">TODO</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.doingCount}</div>
                        <div class="stat-label">DOING</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.doneCount}</div>
                        <div class="stat-label">DONE</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.progressPercentage.toFixed(1)}%</div>
                        <div class="stat-label">Progress</div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: \${stats.progressPercentage}%"></div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.totalEstimatedHours}h</div>
                        <div class="stat-label">Total Estimated Hours</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.hoursInvested}h</div>
                        <div class="stat-label">Hours Invested</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.hoursRemaining}h</div>
                        <div class="stat-label">Hours Remaining</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">\${stats.completedSubtasks}/\${stats.totalSubtasks}</div>
                        <div class="stat-label">Completed Subtasks</div>
                    </div>
                </div>
            \`;
        }

        function renderNotes() {
            if (!devOpsData || !devOpsData.notes) {
                return;
            }

            const container = document.getElementById('notes-container');

            container.innerHTML = \`
                <ul class="notes-list">
                    \${devOpsData.notes.map((note, index) => \`
                        <li class="note-item editable" data-note-index="\${index}">
                            <span class="note-text">\${note}</span>
                        </li>
                    \`).join('')}
                </ul>
                <button class="btn" id="add-note-btn">Add Note</button>
            \`;

            // Add click handlers for editing
            container.querySelectorAll('.note-item').forEach(item => {
                item.addEventListener('click', () => {
                    const index = parseInt(item.dataset.noteIndex);
                    editNote(index, item);
                });
            });

            // Add note button
            document.getElementById('add-note-btn').addEventListener('click', () => {
                addNote();
            });
        }

        function renderTodos() {
            const container = document.getElementById('todos-container');

            if (!todosData || todosData.length === 0) {
                container.innerHTML = '<div class="empty-state">No TODO comments found in workspace</div>';
                return;
            }

            container.innerHTML = todosData.map(todo => \`
                <div class="todo-comment" data-file="\${todo.file}" data-line="\${todo.line}">
                    <div class="todo-file">\${todo.file}:\${todo.line}</div>
                    <div class="todo-text">\${todo.text}</div>
                </div>
            \`).join('');

            // Add click handlers
            container.querySelectorAll('.todo-comment').forEach(item => {
                item.addEventListener('click', () => {
                    vscode.postMessage({
                        type: 'openFile',
                        file: item.dataset.file,
                        line: parseInt(item.dataset.line)
                    });
                });
            });
        }

        function toggleSubtask(taskId, subtaskId, completed) {
            const task = devOpsData.tasks.find(t => t.id === taskId);
            if (task) {
                const subtask = task.subtasks.find(st => st.id === subtaskId);
                if (subtask) {
                    subtask.completed = completed;
                    saveData();
                    renderTasks();
                    renderStatistics();
                }
            }
        }

        function editNote(index, element) {
            const currentText = devOpsData.notes[index];

            element.innerHTML = \`
                <textarea class="note-editor">\${currentText}</textarea>
                <div class="note-actions">
                    <button class="btn btn-save">Save</button>
                    <button class="btn btn-secondary btn-cancel">Cancel</button>
                    <button class="btn btn-secondary btn-delete">Delete</button>
                </div>
            \`;

            const textarea = element.querySelector('.note-editor');
            const saveBtn = element.querySelector('.btn-save');
            const cancelBtn = element.querySelector('.btn-cancel');
            const deleteBtn = element.querySelector('.btn-delete');

            textarea.focus();

            saveBtn.addEventListener('click', () => {
                devOpsData.notes[index] = textarea.value;
                saveData();
                renderNotes();
            });

            cancelBtn.addEventListener('click', () => {
                renderNotes();
            });

            deleteBtn.addEventListener('click', () => {
                devOpsData.notes.splice(index, 1);
                saveData();
                renderNotes();
            });
        }

        function addNote() {
            devOpsData.notes.push('New note...');
            saveData();
            renderNotes();
        }

        function saveData() {
            vscode.postMessage({
                type: 'saveData',
                data: devOpsData
            });
        }
    </script>
</body>
</html>`;
    }
}
