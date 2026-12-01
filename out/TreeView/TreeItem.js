"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.TreeItem = void 0;
const vscode = __importStar(require("vscode"));
class TreeItem extends vscode.TreeItem {
    formulaKey;
    constructor(options) {
        super(options.formulaName, vscode.TreeItemCollapsibleState.None);
        this.formulaKey = options.formulaKey;
        this.description = options.gradeLevelName;
        this.iconPath = new vscode.ThemeIcon(options.isSelected ? 'check' : 'circle-outline');
        this.contextValue = options.isSelected
            ? 'readingrainbow.formula.selected'
            : 'readingrainbow.formula';
        const score = options.rawScore === undefined
            ? ''
            : ` (raw score ${options.rawScore.toFixed(2)})`;
        this.tooltip = new vscode.MarkdownString(`**${options.formulaName}**: ${options.gradeLevelName}${score}` +
            (options.isSelected
                ? '\n\nThis is the formula shown in the status bar.'
                : '\n\nClick to use this formula in the status bar.'));
        this.command = {
            command: options.selectCommand,
            title: 'Use This Formula',
            arguments: [options.formulaKey],
        };
    }
}
exports.TreeItem = TreeItem;
//# sourceMappingURL=TreeItem.js.map