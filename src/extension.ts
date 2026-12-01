import * as vscode from 'vscode';
import { TreeDataProvider } from './TreeView/TreeDataProvider';
import { TreeItem } from './TreeView/TreeItem';

const READABILITY_FORMULA_KEY = 'readingrainbow.readabilityFormula';
const DEFAULT_READABILITY_FORMULA_FUNCTION = 'colemanLiauIndex';

interface GradeLevelInfo {
  name: string;
  color: string;
}

const readabilityFormulas = {
  // More work needed to implement the range this represents
  //automatedReadabilityIndex: { function: 'automatedReadabilityIndex', name: 'Automated Readability Index' },
  colemanLiauIndex: {
    function: DEFAULT_READABILITY_FORMULA_FUNCTION,
    name: 'Coleman-Liau Index',
  },
  daleChallReadabilityScore: {
    function: 'daleChallReadabilityScore',
    name: 'Dale-Chall Readability Score',
  },
  fleschKincaidGrade: {
    function: 'fleschKincaidGrade',
    name: 'Flesch-Kincaid Grade Level',
  },
  gunningFog: {
    function: 'gunningFog',
    name: 'The Fog Scale (Gunning FOG Formula)',
  },
  linsearWriteFormula: {
    function: 'linsearWriteFormula',
    name: 'Linsear Write Formula',
  },
  // More work needed to implement, as this needs at least 3 sentences to return a result, and more than 30 sentences to be reliable
  //smogIndex: { function: 'smogIndex', name: 'Simple Measure of Gobbledygook' },
};

type ReadabilityFormulaKey = keyof typeof readabilityFormulas;

const GradeLevels: Record<string, GradeLevelInfo> = {
  Kindergarten: { name: 'Kindergarten', color: '#00ff00' },
  First: { name: 'First', color: '#40ff00' },
  Second: { name: 'Second', color: '#80ff00' },
  Third: { name: 'Third', color: '#bfff00' },
  Fourth: { name: 'Fourth', color: '#ffff00' },
  Fifth: { name: 'Fifth', color: '#ffe100' },
  Sixth: { name: 'Sixth', color: '#ffc300' },
  Seventh: { name: 'Seventh', color: '#ffa500' },
  Eighth: { name: 'Eighth', color: '#ff8400' },
  Ninth: { name: 'Ninth', color: '#ff6300' },
  Tenth: { name: 'Tenth', color: '#ff4200' },
  Eleventh: { name: 'Eleventh', color: '#ff2100' },
  Twelfth: { name: 'Twelfth', color: '#ff0000' },
  Undergrad: { name: 'Undergrad', color: '#aa0055' },
  Postgrad: { name: 'Postgrad', color: '#aa0055' },
  PhD: { name: 'PhD', color: '#800080' },
};

type GradeLevelKey = keyof typeof GradeLevels;

let statusBarItem: vscode.StatusBarItem;

function getGradeLevelInfo(rawIndex: number): GradeLevelInfo {
  switch (true) {
    case rawIndex < 1:
      return GradeLevels.Kindergarten;
    case rawIndex >= 13 && rawIndex < 17:
      return GradeLevels.Undergrad;
    case rawIndex >= 17 && rawIndex < 19:
      return GradeLevels.Postgrad;
    case rawIndex >= 19:
      return GradeLevels.PhD;
    default: {
      const gradeLevelKey = Object.keys(GradeLevels)[
        Math.floor(rawIndex)
      ] as GradeLevelKey;
      return {
        name: `${GradeLevels[gradeLevelKey].name} grade`,
        color: GradeLevels[gradeLevelKey].color,
      };
    }
  }
}

// Dale-Chall scores aren't grade numbers. They map to grade bands:
// https://en.wikipedia.org/wiki/Dale%E2%80%93Chall_readability_formula
// Each band uses the color of its highest grade.
function getDaleChallGradeLevelInfo(score: number): GradeLevelInfo {
  const band = (name: string, color: GradeLevelInfo['color']) => ({
    name,
    color,
  });
  switch (true) {
    case score < 5:
      return band('Fourth grade or below', GradeLevels.Fourth.color);
    case score < 6:
      return band('Fifth–Sixth grade', GradeLevels.Sixth.color);
    case score < 7:
      return band('Seventh–Eighth grade', GradeLevels.Eighth.color);
    case score < 8:
      return band('Ninth–Tenth grade', GradeLevels.Tenth.color);
    case score < 9:
      return band('Eleventh–Twelfth grade', GradeLevels.Twelfth.color);
    case score < 10:
      return GradeLevels.Undergrad;
    default:
      return GradeLevels.Postgrad;
  }
}

const NO_TEXT: GradeLevelInfo = { name: 'No text found', color: '#ffffff' };
const NOT_ENOUGH_TEXT: GradeLevelInfo = {
  name: 'Not enough text',
  color: '#ffffff',
};

interface Readability {
  gradeLevelInfo: GradeLevelInfo;
  rawScore?: number;
}

function isPlainTextEditor(
  editor: vscode.TextEditor | undefined
): editor is vscode.TextEditor {
  return editor?.document.languageId === 'plaintext';
}

async function calculateReadability(
  formula: ReadabilityFormulaKey,
  bodyText: string
): Promise<Readability> {
  // Check if bodyText is empty before getting the grade level info to avoid unecessary calculation
  // and because the text-readability library will return `NaN` for Coleman-Liau Index if `bodyText` is empty
  // Opened PR to fix here: https://github.com/clearnote01/readability/pull/16
  if (!bodyText.trim()) {
    return { gradeLevelInfo: NO_TEXT };
  }

  const readability = await import('text-readability');
  const rawScore = readability.default[formula](bodyText);

  // Some formulas return NaN or Infinity for very short text
  if (!Number.isFinite(rawScore)) {
    return { gradeLevelInfo: NOT_ENOUGH_TEXT };
  }

  const gradeLevelInfo =
    formula === 'daleChallReadabilityScore'
      ? getDaleChallGradeLevelInfo(rawScore)
      : getGradeLevelInfo(rawScore);
  return { gradeLevelInfo, rawScore };
}

async function updateStatusBarItem(
  formula: ReadabilityFormulaKey
): Promise<void> {
  try {
    const editor = vscode.window.activeTextEditor;
    if (!isPlainTextEditor(editor)) {
      statusBarItem.hide();
      return;
    }

    const readabilityFormula = readabilityFormulas[formula];
    const { gradeLevelInfo } = await calculateReadability(
      formula,
      editor.document.getText()
    );

    statusBarItem.text = gradeLevelInfo.name;
    statusBarItem.tooltip = new vscode.MarkdownString(
      gradeLevelInfo === NO_TEXT
        ? `Enter some text to see the readability of this document using the ${readabilityFormula.name}.`
        : gradeLevelInfo === NOT_ENOUGH_TEXT
          ? `Enter more text to see the readability of this document using the ${readabilityFormula.name}.`
          : `The document's readability is at the ${gradeLevelInfo.name} level using the ${readabilityFormula.name}.`
    );
    statusBarItem.color = gradeLevelInfo.color;
    statusBarItem.command = 'readingrainbow.quickPickAction';
    statusBarItem.show();
  } catch (error) {
    console.error('Error updating status bar item:', error);
  }
}

type TreeViewState = 'noEditor' | 'noText' | 'ready';

async function updateTreeView(
  treeDataProvider: TreeDataProvider,
  selectedFormula: ReadabilityFormulaKey
): Promise<void> {
  try {
    const editor = vscode.window.activeTextEditor;
    const bodyText = isPlainTextEditor(editor)
      ? editor.document.getText()
      : '';

    // The view's welcome text in package.json depends on this context key
    const state: TreeViewState = !isPlainTextEditor(editor)
      ? 'noEditor'
      : !bodyText.trim()
        ? 'noText'
        : 'ready';
    await vscode.commands.executeCommand(
      'setContext',
      'readingrainbow.treeViewState',
      state
    );

    if (state !== 'ready') {
      treeDataProvider.setItems([]);
      return;
    }

    const formulaKeys = Object.keys(
      readabilityFormulas
    ) as ReadabilityFormulaKey[];
    const items = await Promise.all(
      formulaKeys.map(async (formulaKey) => {
        const { gradeLevelInfo, rawScore } = await calculateReadability(
          formulaKey,
          bodyText
        );
        return new TreeItem({
          formulaKey,
          formulaName: readabilityFormulas[formulaKey].name,
          gradeLevelName: gradeLevelInfo.name,
          rawScore,
          isSelected: formulaKey === selectedFormula,
          selectCommand: 'readingrainbow.selectFormula',
        });
      })
    );
    treeDataProvider.setItems(items);
  } catch (error) {
    console.error('Error updating tree view:', error);
  }
}

export async function activate(context: vscode.ExtensionContext) {
  const getCurrentFormula = (): ReadabilityFormulaKey => {
    const stored = context.globalState.get<string>(READABILITY_FORMULA_KEY);
    return stored && stored in readabilityFormulas
      ? (stored as ReadabilityFormulaKey)
      : DEFAULT_READABILITY_FORMULA_FUNCTION;
  };

  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    200
  );

  const treeDataProvider = new TreeDataProvider();
  const treeViewRegistration = vscode.window.registerTreeDataProvider(
    'readingrainbow.treeView',
    treeDataProvider
  );

  const updateAll = async (): Promise<void> => {
    const formula = getCurrentFormula();
    await Promise.all([
      updateStatusBarItem(formula),
      updateTreeView(treeDataProvider, formula),
    ]);
  };

  const selectFormula = async (formula: ReadabilityFormulaKey) => {
    await context.globalState.update(READABILITY_FORMULA_KEY, formula);
    await updateAll();
  };

  const documentChangedEvent = vscode.workspace.onDidChangeTextDocument(
    async (event) => {
      if (event.document === vscode.window.activeTextEditor?.document) {
        await updateAll();
      }
    }
  );

  const activeEditorChangedEvent = vscode.window.onDidChangeActiveTextEditor(
    updateAll
  );

  const clickCommand = vscode.commands.registerCommand(
    'readingrainbow.quickPickAction',
    async () => {
      const selectedFormula = await vscode.window.showQuickPick(
        Object.values(readabilityFormulas).map((f) => f.name),
        {
          placeHolder: 'Select a formula with which to calculate readability',
        }
      );
      const formula = Object.values(readabilityFormulas).find(
        (f) => f.name === selectedFormula
      )?.function as ReadabilityFormulaKey | undefined;
      if (formula) {
        await selectFormula(formula);
      }
    }
  );

  const selectFormulaCommand = vscode.commands.registerCommand(
    'readingrainbow.selectFormula',
    async (formula: ReadabilityFormulaKey) => {
      if (formula in readabilityFormulas) {
        await selectFormula(formula);
      }
    }
  );

  const refreshTreeViewCommand = vscode.commands.registerCommand(
    'readingrainbow.refreshTreeView',
    updateAll
  );

  context.subscriptions.push(
    statusBarItem,
    documentChangedEvent,
    activeEditorChangedEvent,
    clickCommand,
    treeViewRegistration,
    treeDataProvider,
    selectFormulaCommand,
    refreshTreeViewCommand
  );

  await updateAll();
}

export function deactivate() {
  if (statusBarItem) {
    statusBarItem.dispose();
  }
}
