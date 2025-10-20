/**
 * DevOps.JSON Viewer - TODO Comment Scanner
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

export interface TodoComment {
    file: string;
    line: number;
    text: string;
}

export class TodoScanner {
    private static readonly TODO_PATTERN = /\/\/\s*TODO:\s*(.+)/gi;

    public static async scanWorkspace(): Promise<TodoComment[]> {
        const todos: TodoComment[] = [];
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (!workspaceFolders) {
            return todos;
        }

        // Define file patterns to search
        const includePattern = '**/*.{ts,js,tsx,jsx,cs,java,py,go,rs,cpp,c,h,hpp,php,rb,swift,kt}';
        const excludePattern = '**/node_modules/**';

        // Find all files matching the pattern
        const files = await vscode.workspace.findFiles(includePattern, excludePattern);

        // Process each file
        for (const file of files) {
            try {
                const document = await vscode.workspace.openTextDocument(file);
                const text = document.getText();
                const lines = text.split('\n');

                // Search for TODO comments in each line
                lines.forEach((line, index) => {
                    const matches = [...line.matchAll(this.TODO_PATTERN)];

                    matches.forEach(match => {
                        const relativePath = vscode.workspace.asRelativePath(file);
                        todos.push({
                            file: relativePath,
                            line: index + 1,
                            text: match[1].trim()
                        });
                    });
                });
            } catch (error) {
                // Skip files that can't be read
                console.error(`Error reading file ${file.fsPath}:`, error);
            }
        }

        return todos;
    }
}
