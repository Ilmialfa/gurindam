import { SourceSpan } from "./tokens.js";

export type TypeNode =
  | { kind: "NamedType"; name: string; typeArgs?: TypeNode[]; span: SourceSpan }
  | { kind: "NullableType"; inner: TypeNode; span: SourceSpan }
  | { kind: "UnionType"; members: TypeNode[]; span: SourceSpan }
  | { kind: "FunctionType"; params: TypeNode[]; returnType: TypeNode; span: SourceSpan }
  | { kind: "ObjectType"; fields: { name: string; optional: boolean; typeNode: TypeNode }[]; span: SourceSpan };

export interface Parameter {
  name: string;
  typeAnnotation?: TypeNode;
  defaultValue?: Expr;
  span: SourceSpan;
}

export interface ImportSpecifier {
  imported: string;
  local: string;
}

export interface Program {
  kind: "Program";
  body: Stmt[];
}

export type Stmt =
  | VarDeclStmt
  | FuncDeclStmt
  | ClassDeclStmt
  | TypeAliasStmt
  | BlockStmt
  | IfStmt
  | SwitchStmt
  | WhileStmt
  | ForInStmt
  | ReturnStmt
  | BreakStmt
  | ContinueStmt
  | TryStmt
  | ThrowStmt
  | ImportStmt
  | ExportStmt
  | ExprStmt;

export interface VarDeclStmt {
  kind: "VarDecl";
  mutable: boolean; // true = taghuk, false = tetap
  name: string;
  typeAnnotation?: TypeNode;
  initializer?: Expr;
  span: SourceSpan;
}

export interface FuncDeclStmt {
  kind: "FuncDecl";
  name: string;
  isAsync: boolean;
  params: Parameter[];
  returnType?: TypeNode;
  body: BlockStmt;
  span: SourceSpan;
}

export interface ClassFieldDecl {
  name: string;
  mutable: boolean;
  typeAnnotation?: TypeNode;
  initializer?: Expr;
  span: SourceSpan;
}

export interface ClassMethodDecl {
  name: string;
  isAsync: boolean;
  params: Parameter[];
  returnType?: TypeNode;
  body: BlockStmt;
  span: SourceSpan;
}

export interface ClassDeclStmt {
  kind: "ClassDecl";
  name: string;
  superClass?: string;
  fields: ClassFieldDecl[];
  constructorDecl?: ClassMethodDecl;
  methods: ClassMethodDecl[];
  span: SourceSpan;
}

export interface TypeAliasStmt {
  kind: "TypeAlias";
  name: string;
  typeNode: TypeNode;
  span: SourceSpan;
}

export interface BlockStmt {
  kind: "Block";
  statements: Stmt[];
  span: SourceSpan;
}

export interface IfStmt {
  kind: "If";
  condition: Expr;
  consequent: BlockStmt;
  alternate?: IfStmt | BlockStmt;
  span: SourceSpan;
}

export interface SwitchCase {
  values: Expr[];
  body: BlockStmt;
  span: SourceSpan;
}

export interface SwitchStmt {
  kind: "Switch";
  discriminant: Expr;
  cases: SwitchCase[];
  defaultCase?: BlockStmt;
  span: SourceSpan;
}

export interface WhileStmt {
  kind: "While";
  condition: Expr;
  body: BlockStmt;
  span: SourceSpan;
}

export interface ForInStmt {
  kind: "ForIn";
  keyVar: string;
  valueVar?: string; // optional: untok k, v dalam kamus
  iterable: Expr;
  body: BlockStmt;
  span: SourceSpan;
}

export interface ReturnStmt {
  kind: "Return";
  value?: Expr;
  span: SourceSpan;
}

export interface BreakStmt {
  kind: "Break";
  span: SourceSpan;
}

export interface ContinueStmt {
  kind: "Continue";
  span: SourceSpan;
}

export interface TryStmt {
  kind: "Try";
  tryBlock: BlockStmt;
  catchParam?: string;
  catchBlock?: BlockStmt;
  finallyBlock?: BlockStmt;
  span: SourceSpan;
}

export interface ThrowStmt {
  kind: "Throw";
  value: Expr;
  mengapo?: Expr;
  span: SourceSpan;
}

export interface ImportStmt {
  kind: "Import";
  source: string;
  namespaceAlias?: string;
  specifiers: ImportSpecifier[];
  span: SourceSpan;
}

export interface ExportStmt {
  kind: "Export";
  declaration: VarDeclStmt | FuncDeclStmt | ClassDeclStmt | TypeAliasStmt;
  span: SourceSpan;
}

export interface ExprStmt {
  kind: "ExprStmt";
  expression: Expr;
  span: SourceSpan;
}

export type Expr =
  | LiteralExpr
  | IdentifierExpr
  | ThisExpr
  | SuperExpr
  | TemplateExpr
  | ArrayExpr
  | MapExpr
  | UnaryExpr
  | BinaryExpr
  | LogicalExpr
  | AssignExpr
  | CallExpr
  | NewExpr
  | MemberExpr
  | IndexExpr
  | PipeExpr
  | RangeExpr
  | LambdaExpr;

export interface LiteralExpr {
  kind: "Literal";
  value: number | string | boolean | null;
  rawType: "Angko" | "Teks" | "Logika" | "Kosong";
  span: SourceSpan;
}

export interface IdentifierExpr {
  kind: "Identifier";
  name: string;
  span: SourceSpan;
}

export interface ThisExpr {
  kind: "This";
  span: SourceSpan;
}

export interface SuperExpr {
  kind: "Super";
  span: SourceSpan;
}

export interface TemplateExpr {
  kind: "Template";
  quasis: string[];
  expressions: Expr[];
  span: SourceSpan;
}

export interface ArrayExpr {
  kind: "Array";
  elements: Expr[];
  span: SourceSpan;
}

export interface MapEntry {
  key: string;
  computedKey?: Expr;
  value: Expr;
}

export interface MapExpr {
  kind: "Map";
  entries: MapEntry[];
  span: SourceSpan;
}

export interface UnaryExpr {
  kind: "Unary";
  operator: "-" | "tak" | "!" | "tunggu" | "kenapo";
  operand: Expr;
  span: SourceSpan;
}

export interface BinaryExpr {
  kind: "Binary";
  operator: "+" | "-" | "*" | "/" | "%" | "**" | "==" | "!=" | "<" | "<=" | ">" | ">=" | "??";
  left: Expr;
  right: Expr;
  span: SourceSpan;
}

export interface LogicalExpr {
  kind: "Logical";
  operator: "dan" | "atau";
  left: Expr;
  right: Expr;
  span: SourceSpan;
}

export interface AssignExpr {
  kind: "Assign";
  operator: "=" | "+=" | "-=" | "*=" | "/=" | "%=";
  target: IdentifierExpr | MemberExpr | IndexExpr;
  value: Expr;
  span: SourceSpan;
}

export interface CallExpr {
  kind: "Call";
  callee: Expr;
  args: Expr[];
  span: SourceSpan;
}

export interface NewExpr {
  kind: "New";
  className: string;
  args: Expr[];
  span: SourceSpan;
}

export interface MemberExpr {
  kind: "Member";
  object: Expr;
  property: string;
  optional: boolean;
  span: SourceSpan;
}

export interface IndexExpr {
  kind: "Index";
  object: Expr;
  index: Expr;
  span: SourceSpan;
}

export interface PipeExpr {
  kind: "Pipe";
  left: Expr;
  right: Expr;
  span: SourceSpan;
}

export interface RangeExpr {
  kind: "Range";
  start: Expr;
  end: Expr;
  inclusive: boolean;
  span: SourceSpan;
}

export interface LambdaExpr {
  kind: "Lambda";
  isAsync: boolean;
  params: Parameter[];
  returnType?: TypeNode;
  body: BlockStmt | Expr;
  span: SourceSpan;
}
