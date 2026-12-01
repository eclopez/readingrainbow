import * as vscode from 'vscode';
import { TreeItem } from './TreeItem';

export class TreeDataProvider implements vscode.TreeDataProvider<TreeItem> {
  private readonly _onDidChangeTreeData = new vscode.EventEmitter<
    TreeItem | undefined | null | void
  >();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private items: TreeItem[] = [];

  getTreeItem(element: TreeItem): vscode.TreeItem {
    return element;
  }

  // The list is flat: formulas have no children.
  getChildren(element?: TreeItem): TreeItem[] {
    return element ? [] : this.items;
  }

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  setItems(items: TreeItem[]): void {
    this.items = items;
    this.refresh();
  }

  dispose(): void {
    this._onDidChangeTreeData.dispose();
  }
}
