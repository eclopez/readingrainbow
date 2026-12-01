import * as vscode from 'vscode';

export interface FormulaTreeItemOptions {
  formulaKey: string;
  formulaName: string;
  gradeLevelName: string;
  rawScore?: number;
  isSelected: boolean;
  selectCommand: string;
}

export class TreeItem extends vscode.TreeItem {
  readonly formulaKey: string;

  constructor(options: FormulaTreeItemOptions) {
    super(options.formulaName, vscode.TreeItemCollapsibleState.None);
    this.formulaKey = options.formulaKey;
    this.description = options.gradeLevelName;
    this.iconPath = new vscode.ThemeIcon(
      options.isSelected ? 'check' : 'circle-outline'
    );
    this.contextValue = options.isSelected
      ? 'readingrainbow.formula.selected'
      : 'readingrainbow.formula';

    const score =
      options.rawScore === undefined
        ? ''
        : ` (raw score ${options.rawScore.toFixed(2)})`;
    this.tooltip = new vscode.MarkdownString(
      `**${options.formulaName}**: ${options.gradeLevelName}${score}` +
        (options.isSelected
          ? '\n\nThis is the formula shown in the status bar.'
          : '\n\nClick to use this formula in the status bar.')
    );

    this.command = {
      command: options.selectCommand,
      title: 'Use This Formula',
      arguments: [options.formulaKey],
    };
  }
}
