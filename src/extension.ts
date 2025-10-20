/**
 * DevOps.JSON Viewer - VS Code Extension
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
import { DevOpsViewProvider } from './devOpsViewProvider';
import { TodoScanner } from './todoScanner';

export function activate(context: vscode.ExtensionContext) {
    console.log('DevOps.JSON Viewer extension is now active');

    // Create the webview provider
    const provider = new DevOpsViewProvider(context.extensionUri);

    // Register the webview provider
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            DevOpsViewProvider.viewType,
            provider,
            {
                webviewOptions: {
                    retainContextWhenHidden: true
                }
            }
        )
    );

    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('devops-json-viewer.openViewer', () => {
            vscode.commands.executeCommand('devops-json-viewer.mainView.focus');
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('devops-json-viewer.refresh', () => {
            provider.refresh();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('devops-json-viewer.scanTodos', async () => {
            const todos = await TodoScanner.scanWorkspace();
            provider.updateTodos(todos);
            vscode.window.showInformationMessage(`Found ${todos.length} TODO comments in workspace`);
        })
    );

    // Auto-scan TODOs on activation
    TodoScanner.scanWorkspace().then(todos => {
        provider.updateTodos(todos);
    });
}

export function deactivate() {}
