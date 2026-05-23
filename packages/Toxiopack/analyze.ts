// ============================================================
// RAT FRAMEWORK - Build Analyzer
// Parses page source via TypeScript AST to extract:
//   - Side-effect code → runs per-request (console.log, fetch, etc.)
//   - Component metadata → for build pipeline decisions
// ============================================================

import ts from "typescript"
import { readFileSync } from "fs"

export interface PageAnalysis {
  /** Extracted side-effect source code (statements to run per-request) */
  sideEffect: { code: string }
  /** Page has async operations */
  isAsync: boolean
  /** Page exports getServerProps */
  hasGetServerProps: boolean
  /** Page is CSR (export const csr = true) */
  isCSR: boolean
}

export function analyzePageSource(filePath: string): PageAnalysis {
  const sourceCode = readFileSync(filePath, "utf-8")
  const isTsx = filePath.endsWith(".tsx")
  const sourceFile = ts.createSourceFile(
    filePath, sourceCode,
    ts.ScriptTarget.Latest, true,
    isTsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )

  const result: PageAnalysis = {
    sideEffect: { code: "" },
    isAsync: false,
    hasGetServerProps: false,
    isCSR: false,
  }

  ts.forEachChild(sourceFile, (node) => {
    // export const csr = true
    if (isExportVariable(node, "csr")) {
      const decl = (node as ts.VariableStatement).declarationList.declarations[0]
      if (decl.initializer?.kind === ts.SyntaxKind.TrueKeyword) {
        result.isCSR = true
      }
      return
    }

    // export const getServerProps = async () => ...
    if (isExportVariable(node, "getServerProps")) {
      result.hasGetServerProps = true
      return
    }

    // export async function getServerProps
    if (ts.isFunctionDeclaration(node) &&
        hasModifier(node, ts.SyntaxKind.ExportKeyword) &&
        node.name?.text === "getServerProps") {
      result.hasGetServerProps = true
      if (hasModifier(node, ts.SyntaxKind.AsyncKeyword)) {
        result.isAsync = true
      }
      return
    }

    // export default function Page() { ... }
    if (ts.isFunctionDeclaration(node) &&
        hasModifier(node, ts.SyntaxKind.ExportKeyword) &&
        hasModifier(node, ts.SyntaxKind.DefaultKeyword)) {
      analyzeFnBody(node, sourceFile, result)
      if (hasModifier(node, ts.SyntaxKind.AsyncKeyword)) {
        result.isAsync = true
      }
      return
    }

    // export default Page (named function defined elsewhere)
    if (ts.isExportAssignment(node) && ts.isIdentifier(node.expression)) {
      const fnName = node.expression.text
      visitExportDefaultRef(sourceFile, fnName, result)
      return
    }
  })

  return result
}

function analyzeFnBody(
  fn: ts.FunctionDeclaration,
  sourceFile: ts.SourceFile,
  result: PageAnalysis,
): void {
  if (!fn.body || !ts.isBlock(fn.body)) return
  const effects: string[] = []

  for (const stmt of fn.body.statements) {
    if (isSideEffect(stmt, sourceFile)) {
      effects.push(stmt.getText(sourceFile))
    }
  }

  result.sideEffect.code = effects.join("\n")
}

function isSideEffect(
  node: ts.Statement,
  sourceFile: ts.SourceFile,
): boolean {
  // Return statement (JSX template) — not side effect
  if (ts.isReturnStatement(node)) return false
  // Inner function declaration — not side effect
  if (ts.isFunctionDeclaration(node)) return false

  // Variable declaration — side effect only if initializer has call/await
  if (ts.isVariableStatement(node)) {
    for (const decl of node.declarationList.declarations) {
      if (decl.initializer && treeHasCallOrAwait(decl.initializer)) return true
    }
    return false
  }

  // Expression statement — side effect if the expression has call/await
  if (ts.isExpressionStatement(node)) {
    return treeHasCallOrAwait(node.expression)
  }

  // If/else — recurse into branches
  if (ts.isIfStatement(node)) {
    return treeHasCallOrAwait(node.expression) ||
           blockHasSideEffect(node.thenStatement, sourceFile) ||
           (node.elseStatement != null && blockHasSideEffect(node.elseStatement, sourceFile))
  }

  // For/while/do loops
  if (ts.isForStatement(node)) {
    return (node.initializer != null && treeHasCallOrAwait(node.initializer)) ||
           (node.condition != null && treeHasCallOrAwait(node.condition)) ||
           (node.incrementor != null && treeHasCallOrAwait(node.incrementor)) ||
           blockHasSideEffect(node.statement, sourceFile)
  }
  if (ts.isForInStatement(node) || ts.isForOfStatement(node)) {
    return treeHasCallOrAwait(node.expression) ||
           blockHasSideEffect(node.statement, sourceFile)
  }
  if (ts.isWhileStatement(node) || ts.isDoStatement(node)) {
    return treeHasCallOrAwait(node.expression) ||
           blockHasSideEffect(node.statement, sourceFile)
  }

  // Switch
  if (ts.isSwitchStatement(node)) {
    return treeHasCallOrAwait(node.expression) ||
           node.caseBlock.clauses.some(c =>
             c.statements.some(s => isSideEffect(s, sourceFile))
           )
  }

  // Try/catch
  if (ts.isTryStatement(node)) {
    return node.tryBlock.statements.some(s => isSideEffect(s, sourceFile)) ||
           (node.catchClause?.block.statements.some(s => isSideEffect(s, sourceFile)) ?? false)
  }

  // Labeled
  if (ts.isLabeledStatement(node)) {
    return isSideEffect(node.statement, sourceFile)
  }

  return false
}

function blockHasSideEffect(
  node: ts.Statement,
  sourceFile: ts.SourceFile,
): boolean {
  if (ts.isBlock(node)) {
    return node.statements.some(s => isSideEffect(s, sourceFile))
  }
  return isSideEffect(node, sourceFile)
}

function treeHasCallOrAwait(node: ts.Node): boolean {
  let found = false
  function walk(n: ts.Node) {
    if (found) return
    if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
      found = true
      return
    }
    if (n.kind === ts.SyntaxKind.AwaitExpression) {
      found = true
      return
    }
    ts.forEachChild(n, walk)
  }
  walk(node)
  return found
}

function hasModifier(node: ts.HasModifiers, kind: ts.Modifier["kind"]): boolean {
  if (!ts.canHaveModifiers(node)) return false
  const modifiers = ts.getModifiers(node)
  return modifiers?.some(m => m.kind === kind) ?? false
}

function isExportVariable(node: ts.Node, name: string): boolean {
  if (!ts.isVariableStatement(node)) return false
  if (!hasModifier(node, ts.SyntaxKind.ExportKeyword)) return false
  const decl = node.declarationList.declarations[0]
  return ts.isIdentifier(decl.name) && decl.name.text === name
}

function visitExportDefaultRef(
  sourceFile: ts.SourceFile,
  fnName: string,
  result: PageAnalysis,
): void {
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === fnName) {
      analyzeFnBody(node, sourceFile, result)
      if (hasModifier(node, ts.SyntaxKind.AsyncKeyword)) {
        result.isAsync = true
      }
    }
  })
}
