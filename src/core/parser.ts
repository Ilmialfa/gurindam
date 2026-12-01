import {
  ArrayExpr,
  AssignExpr,
  BlockStmt,
  ClassDeclStmt,
  ClassFieldDecl,
  ClassMethodDecl,
  Expr,
  ForInStmt,
  FuncDeclStmt,
  IdentifierExpr,
  IfStmt,
  ImportSpecifier,
  ImportStmt,
  LambdaExpr,
  MapEntry,
  Parameter,
  Program,
  Stmt,
  SwitchCase,
  SwitchStmt,
  TryStmt,
  TypeAliasStmt,
  TypeNode,
  VarDeclStmt,
} from "./ast.js";
import { Diagnostic } from "./diagnostics.js";
import { SourceSpan, Token, TokenType } from "./tokens.js";

export interface ParseResult {
  program: Program;
  diagnostics: Diagnostic[];
}

class ParseError extends Error {}

export class Parser {
  private readonly tokens: Token[];
  private readonly file?: string;
  private current = 0;
  readonly diagnostics: Diagnostic[] = [];

  constructor(tokens: Token[], file?: string) {
    this.tokens = tokens;
    this.file = file;
  }

  parse(): ParseResult {
    const body: Stmt[] = [];
    while (!this.isAtEnd()) {
      while (this.match(TokenType.SEMICOLON)) {
        // skip empty semicolons
      }
      if (this.isAtEnd()) break;
      try {
        body.push(this.parseDeclaration());
      } catch (err) {
        if (err instanceof ParseError) {
          this.synchronize();
        } else {
          throw err;
        }
      }
    }
    return {
      program: { kind: "Program", body },
      diagnostics: this.diagnostics,
    };
  }

  private spanFrom(start: Token, end: Token = this.previous()): SourceSpan {
    return {
      line: start.line,
      column: start.column,
      endLine: end.endLine,
      endColumn: end.endColumn,
      offset: start.offset,
      length: Math.max(1, end.offset + end.length - start.offset),
    };
  }

  private isAtEnd(): boolean {
    return this.peek().type === TokenType.EOF;
  }

  private peek(offset = 0): Token {
    const idx = Math.min(this.current + offset, this.tokens.length - 1);
    return this.tokens[idx];
  }

  private previous(): Token {
    return this.tokens[Math.max(0, this.current - 1)];
  }

  private advance(): Token {
    if (!this.isAtEnd()) this.current++;
    return this.previous();
  }

  private check(type: TokenType): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().type === type;
  }

  private match(...types: TokenType[]): boolean {
    for (const type of types) {
      if (this.check(type)) {
        this.advance();
        return true;
      }
    }
    return false;
  }

  private consume(type: TokenType, message: string, saran?: string): Token {
    if (this.check(type)) return this.advance();
    this.errorAt(this.peek(), message, saran);
    throw new ParseError(message);
  }

  private consumeIdentOrKeywordName(message: string): Token {
    const t = this.peek();
    if (t.type !== TokenType.EOF && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(t.lexeme)) {
      return this.advance();
    }
    this.errorAt(t, message);
    throw new ParseError(message);
  }

  private errorAt(token: Token, message: string, saran?: string): void {
    this.diagnostics.push({
      code: "GRD-E003",
      severity: "galat",
      message,
      saran,
      file: this.file,
      line: token.line,
      column: token.column,
      endLine: token.endLine,
      endColumn: token.endColumn,
    });
  }

  private synchronize(): void {
    this.advance();
    while (!this.isAtEnd()) {
      if (this.previous().type === TokenType.SEMICOLON) return;
      switch (this.peek().type) {
        case TokenType.TAGHUK:
        case TokenType.TETAP:
        case TokenType.BUAT:
        case TokenType.GHUPO:
        case TokenType.KALAU:
        case TokenType.PILIH:
        case TokenType.SELAMO:
        case TokenType.UNTOK:
        case TokenType.BALEK:
        case TokenType.CUBO:
        case TokenType.AMBIK:
        case TokenType.BAGIKAN:
        case TokenType.JENIS:
          return;
      }
      this.advance();
    }
  }

  private consumeOptionalSemicolon(): void {
    this.match(TokenType.SEMICOLON);
  }

  private parseDeclaration(): Stmt {
    if (this.match(TokenType.AMBIK)) return this.parseImport();
    if (this.match(TokenType.BAGIKAN)) return this.parseExport();
    if (this.match(TokenType.JENIS)) return this.parseTypeAlias();
    if (this.match(TokenType.GHUPO)) return this.parseClassDecl();
    if (this.check(TokenType.SERENTAK) && this.peek(1).type === TokenType.BUAT) {
      this.advance(); // serentak
      this.advance(); // buat
      return this.parseFuncDecl(true);
    }
    if (this.check(TokenType.BUAT) && (this.peek(1).type === TokenType.IDENTIFIER || this.peek(1).type === TokenType.MULA)) {
      this.advance();
      return this.parseFuncDecl(false);
    }
    if (this.match(TokenType.TAGHUK)) return this.parseVarDecl(true);
    if (this.match(TokenType.TETAP)) return this.parseVarDecl(false);
    return this.parseStatement();
  }

  private parseImport(): ImportStmt {
    const start = this.previous();
    const specifiers: ImportSpecifier[] = [];
    let namespaceAlias: string | undefined;

    if (this.match(TokenType.LBRACE)) {
      if (!this.check(TokenType.RBRACE)) {
        do {
          const impTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo simbol yang diambik dalam `{ ... }`.");
          let local = impTok.lexeme;
          if (this.match(TokenType.SEBAGAI)) {
            const aliasTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo alias selepas `sebagai`.");
            local = aliasTok.lexeme;
          }
          specifiers.push({ imported: impTok.lexeme, local });
        } while (this.match(TokenType.COMMA));
      }
      this.consume(TokenType.RBRACE, "Diharapkan `}` penutup senarai `ambik`.");
    } else {
      const nsTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo atau `{ ... }` selepas `ambik`.");
      namespaceAlias = nsTok.lexeme;
    }

    this.consume(TokenType.DAGHI, "Diharapkan kata kunci `daghi` selepas senarai `ambik`.");
    const srcTok = this.consume(TokenType.STRING, "Diharapkan teks jalur modul selepas `daghi`, misal `\"gurindam:web\"`.");
    this.consumeOptionalSemicolon();

    return {
      kind: "Import",
      source: String(srcTok.literal ?? ""),
      namespaceAlias,
      specifiers,
      span: this.spanFrom(start),
    };
  }

  private parseExport(): Stmt {
    const start = this.previous();
    let decl: VarDeclStmt | FuncDeclStmt | ClassDeclStmt | TypeAliasStmt;
    if (this.match(TokenType.TAGHUK)) decl = this.parseVarDecl(true);
    else if (this.match(TokenType.TETAP)) decl = this.parseVarDecl(false);
    else if (this.match(TokenType.JENIS)) decl = this.parseTypeAlias();
    else if (this.match(TokenType.GHUPO)) decl = this.parseClassDecl();
    else if (this.match(TokenType.SERENTAK)) {
      this.consume(TokenType.BUAT, "Diharapkan `buat` selepas `bagikan serentak`.");
      decl = this.parseFuncDecl(true);
    } else if (this.match(TokenType.BUAT)) {
      decl = this.parseFuncDecl(false);
    } else {
      this.errorAt(this.peek(), "Selepas `bagikan` harus diikuti deklarasi `buat`, `tetap`, `taghuk`, `ghupo`, atau `jenis`.");
      throw new ParseError("Invalid export");
    }
    return {
      kind: "Export",
      declaration: decl,
      span: this.spanFrom(start),
    };
  }

  private parseTypeAlias(): TypeAliasStmt {
    const start = this.previous();
    const nameTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo jenis selepas `jenis`.");
    this.consume(TokenType.EQ, "Diharapkan `=` selepas namo jenis.");
    const typeNode = this.parseType();
    this.consumeOptionalSemicolon();
    return {
      kind: "TypeAlias",
      name: nameTok.lexeme,
      typeNode,
      span: this.spanFrom(start),
    };
  }

  private parseVarDecl(mutable: boolean): VarDeclStmt {
    const start = this.previous();
    const nameTok = this.consume(TokenType.IDENTIFIER, `Diharapkan namo variabel selepas \`${mutable ? "taghuk" : "tetap"}\`.`);
    let typeAnnotation: TypeNode | undefined;
    if (this.match(TokenType.COLON)) {
      typeAnnotation = this.parseType();
    }
    let initializer: Expr | undefined;
    if (this.match(TokenType.EQ)) {
      initializer = this.parseExpression();
    } else if (!mutable) {
      this.errorAt(this.peek(), `Tetapan \`tetap ${nameTok.lexeme}\` wajib diberi nilai awal \`=\`.`);
    }
    this.consumeOptionalSemicolon();
    return {
      kind: "VarDecl",
      mutable,
      name: nameTok.lexeme,
      typeAnnotation,
      initializer,
      span: this.spanFrom(start),
    };
  }

  private parseFuncDecl(isAsync: boolean): FuncDeclStmt {
    const start = this.previous();
    const nameTok = this.consumeIdentOrKeywordName("Diharapkan namo fungsi selepas `buat`.");
    const params = this.parseParams();
    let returnType: TypeNode | undefined;
    if (this.match(TokenType.ARROW)) {
      returnType = this.parseType();
    }
    const body = this.parseBlock();
    return {
      kind: "FuncDecl",
      name: nameTok.lexeme,
      isAsync,
      params,
      returnType,
      body,
      span: this.spanFrom(start),
    };
  }

  private parseClassDecl(): ClassDeclStmt {
    const start = this.previous();
    const nameTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo ghupo selepas `ghupo`.");
    let superClass: string | undefined;
    if (this.match(TokenType.WAGHIS)) {
      const superTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo ghupo induk selepas `waghis`.");
      superClass = superTok.lexeme;
    }

    this.consume(TokenType.LBRACE, "Diharapkan `{` pembuka badan `ghupo`.");
    const fields: ClassFieldDecl[] = [];
    let constructorDecl: ClassMethodDecl | undefined;
    const methods: ClassMethodDecl[] = [];

    while (!this.check(TokenType.RBRACE) && !this.isAtEnd()) {
      if (this.match(TokenType.SEMICOLON)) continue;

      if (this.match(TokenType.TAGHUK) || this.match(TokenType.TETAP)) {
        const mutable = this.previous().type === TokenType.TAGHUK;
        const fieldDecl = this.parseVarDecl(mutable);
        fields.push({
          name: fieldDecl.name,
          mutable: fieldDecl.mutable,
          typeAnnotation: fieldDecl.typeAnnotation,
          initializer: fieldDecl.initializer,
          span: fieldDecl.span,
        });
      } else {
        const isAsync = this.match(TokenType.SERENTAK);
        this.consume(TokenType.BUAT, "Di dalam `ghupo` hanya boleh ado `taghuk`, `tetap`, atau `buat` metode.");
        const fn = this.parseFuncDecl(isAsync);
        const method: ClassMethodDecl = {
          name: fn.name,
          isAsync: fn.isAsync,
          params: fn.params,
          returnType: fn.returnType,
          body: fn.body,
          span: fn.span,
        };
        if (fn.name === "mula") {
          constructorDecl = method;
        } else {
          methods.push(method);
        }
      }
    }

    this.consume(TokenType.RBRACE, "Diharapkan `}` penutup `ghupo`.");
    return {
      kind: "ClassDecl",
      name: nameTok.lexeme,
      superClass,
      fields,
      constructorDecl,
      methods,
      span: this.spanFrom(start),
    };
  }

  private parseParams(): Parameter[] {
    this.consume(TokenType.LPAREN, "Diharapkan `(` pembuka parameter.");
    const params: Parameter[] = [];
    if (!this.check(TokenType.RPAREN)) {
      do {
        const start = this.peek();
        const nameTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo parameter.");
        let typeAnnotation: TypeNode | undefined;
        if (this.match(TokenType.COLON)) {
          typeAnnotation = this.parseType();
        }
        let defaultValue: Expr | undefined;
        if (this.match(TokenType.EQ)) {
          defaultValue = this.parseExpression();
        }
        params.push({
          name: nameTok.lexeme,
          typeAnnotation,
          defaultValue,
          span: this.spanFrom(start),
        });
      } while (this.match(TokenType.COMMA));
    }
    this.consume(TokenType.RPAREN, "Diharapkan `)` penutup parameter.");
    return params;
  }

  private parseStatement(): Stmt {
    if (this.match(TokenType.KALAU)) return this.parseIf();
    if (this.match(TokenType.PILIH)) return this.parseSwitch();
    if (this.match(TokenType.SELAMO)) return this.parseWhile();
    if (this.match(TokenType.UNTOK)) return this.parseForIn();
    if (this.match(TokenType.BALEK)) return this.parseReturn();
    if (this.match(TokenType.BEGHANTI)) {
      const start = this.previous();
      this.consumeOptionalSemicolon();
      return { kind: "Break", span: this.spanFrom(start) };
    }
    if (this.match(TokenType.LANJUT)) {
      const start = this.previous();
      this.consumeOptionalSemicolon();
      return { kind: "Continue", span: this.spanFrom(start) };
    }
    if (this.match(TokenType.CUBO)) return this.parseTry();
    if (this.match(TokenType.CAMPAK)) return this.parseThrow();
    if (this.check(TokenType.LBRACE)) {
      if (this.looksLikeBlockStmt()) {
        return this.parseBlock();
      }
    }

    const start = this.peek();
    const expr = this.parseExpression();
    this.consumeOptionalSemicolon();
    return {
      kind: "ExprStmt",
      expression: expr,
      span: this.spanFrom(start),
    };
  }

  private looksLikeBlockStmt(): boolean {
    if (this.peek().type !== TokenType.LBRACE) return false;
    const t1 = this.peek(1).type;
    if (t1 === TokenType.RBRACE) return true;
    if (t1 === TokenType.STRING && this.peek(2).type === TokenType.COLON) return false;
    if (t1 === TokenType.IDENTIFIER && this.peek(2).type === TokenType.COLON) return false;
    if (t1 === TokenType.LBRACKET) {
      // Ambiguous only if computed map key vs array expression statement; treat as block if statement keyword absent
      return false;
    }
    return true;
  }

  private parseBlock(): BlockStmt {
    const start = this.consume(TokenType.LBRACE, "Diharapkan `{` pembuka blok.");
    const statements: Stmt[] = [];
    while (!this.check(TokenType.RBRACE) && !this.isAtEnd()) {
      if (this.match(TokenType.SEMICOLON)) continue;
      statements.push(this.parseDeclaration());
    }
    this.consume(TokenType.RBRACE, "Diharapkan `}` penutup blok.");
    return {
      kind: "Block",
      statements,
      span: this.spanFrom(start),
    };
  }

  private parseIf(): IfStmt {
    const start = this.previous();
    const condition = this.parseExpression();
    const consequent = this.parseBlock();
    let alternate: IfStmt | BlockStmt | undefined;
    if (this.match(TokenType.LAIN)) {
      if (this.match(TokenType.KALAU)) {
        alternate = this.parseIf();
      } else {
        alternate = this.parseBlock();
      }
    }
    return {
      kind: "If",
      condition,
      consequent,
      alternate,
      span: this.spanFrom(start),
    };
  }

  private parseSwitch(): SwitchStmt {
    const start = this.previous();
    const discriminant = this.parseExpression();
    this.consume(TokenType.LBRACE, "Diharapkan `{` pembuka blok `pilih`.");
    const cases: SwitchCase[] = [];
    let defaultCase: BlockStmt | undefined;

    while (!this.check(TokenType.RBRACE) && !this.isAtEnd()) {
      if (this.match(TokenType.JIKOK)) {
        const caseStart = this.previous();
        const values: Expr[] = [this.parseExpression()];
        while (this.match(TokenType.COMMA)) {
          values.push(this.parseExpression());
        }
        const body = this.parseBlock();
        cases.push({ values, body, span: this.spanFrom(caseStart) });
      } else if (this.match(TokenType.BAWAAN)) {
        defaultCase = this.parseBlock();
      } else {
        this.errorAt(this.peek(), "Di dalam `pilih` hanya dibenarkan `jikok` atau `bawaan`.");
        throw new ParseError("Invalid switch");
      }
    }

    this.consume(TokenType.RBRACE, "Diharapkan `}` penutup blok `pilih`.");
    return {
      kind: "Switch",
      discriminant,
      cases,
      defaultCase,
      span: this.spanFrom(start),
    };
  }

  private parseWhile(): Stmt {
    const start = this.previous();
    const condition = this.parseExpression();
    const body = this.parseBlock();
    return {
      kind: "While",
      condition,
      body,
      span: this.spanFrom(start),
    };
  }

  private parseForIn(): ForInStmt {
    const start = this.previous();
    const firstVar = this.consume(TokenType.IDENTIFIER, "Diharapkan namo variabel iterasi selepas `untok`.");
    let valueVar: string | undefined;
    if (this.match(TokenType.COMMA)) {
      const secondVar = this.consume(TokenType.IDENTIFIER, "Diharapkan namo variabel nilai selepas `,`.");
      valueVar = secondVar.lexeme;
    }
    this.consume(TokenType.DALAM, "Diharapkan kata kunci `dalam` dalam gelung `untok`.");
    const iterable = this.parseExpression();
    const body = this.parseBlock();
    return {
      kind: "ForIn",
      keyVar: firstVar.lexeme,
      valueVar,
      iterable,
      body,
      span: this.spanFrom(start),
    };
  }

  private parseReturn(): Stmt {
    const start = this.previous();
    let value: Expr | undefined;
    const next = this.peek();
    if (
      next.type !== TokenType.RBRACE &&
      next.type !== TokenType.SEMICOLON &&
      next.type !== TokenType.EOF &&
      next.line === start.line
    ) {
      value = this.parseExpression();
    }
    this.consumeOptionalSemicolon();
    return {
      kind: "Return",
      value,
      span: this.spanFrom(start),
    };
  }

  private parseTry(): TryStmt {
    const start = this.previous();
    const tryBlock = this.parseBlock();
    let catchParam: string | undefined;
    let catchBlock: BlockStmt | undefined;
    let finallyBlock: BlockStmt | undefined;

    if (this.match(TokenType.TANGKAP)) {
      if (this.match(TokenType.LPAREN)) {
        const paramTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo parameter galat dalam `tangkap(...)`.");
        catchParam = paramTok.lexeme;
        this.consume(TokenType.RPAREN, "Diharapkan `)` selepas parameter `tangkap`.");
      }
      catchBlock = this.parseBlock();
    }

    if (this.match(TokenType.SUDAHNYO)) {
      finallyBlock = this.parseBlock();
    }

    if (!catchBlock && !finallyBlock) {
      this.errorAt(this.peek(), "Blok `cubo` sekurangnyo memerlukan `tangkap` atau `sudahnyo`.");
    }

    return {
      kind: "Try",
      tryBlock,
      catchParam,
      catchBlock,
      finallyBlock,
      span: this.spanFrom(start),
    };
  }

  private parseThrow(): Stmt {
    const start = this.previous();
    const value = this.parseExpression();
    let mengapo: Expr | undefined;
    if (this.match(TokenType.MENGAPO)) {
      mengapo = this.parseExpression();
    }
    this.consumeOptionalSemicolon();
    return {
      kind: "Throw",
      value,
      mengapo,
      span: this.spanFrom(start),
    };
  }

  // ---- Type Parsing ----

  private parseType(): TypeNode {
    const start = this.peek();
    const first = this.parseUnionMemberType();
    if (!this.check(TokenType.PIPE)) return first;
    const members: TypeNode[] = [first];
    while (this.match(TokenType.PIPE)) {
      members.push(this.parseUnionMemberType());
    }
    return { kind: "UnionType", members, span: this.spanFrom(start) };
  }

  private parseUnionMemberType(): TypeNode {
    let base = this.parsePrimaryType();
    if (this.match(TokenType.QUESTION)) {
      base = { kind: "NullableType", inner: base, span: this.spanFrom(this.previous()) };
    }
    return base;
  }

  private parsePrimaryType(): TypeNode {
    const start = this.peek();
    if (this.match(TokenType.LPAREN)) {
      const params: TypeNode[] = [];
      if (!this.check(TokenType.RPAREN)) {
        do {
          params.push(this.parseType());
        } while (this.match(TokenType.COMMA));
      }
      this.consume(TokenType.RPAREN, "Diharapkan `)` penutup tipe fungsi.");
      this.consume(TokenType.ARROW, "Diharapkan `->` selepas parameter tipe fungsi.");
      const returnType = this.parseType();
      return { kind: "FunctionType", params, returnType, span: this.spanFrom(start) };
    }

    if (this.match(TokenType.LBRACE)) {
      const fields: { name: string; optional: boolean; typeNode: TypeNode }[] = [];
      if (!this.check(TokenType.RBRACE)) {
        do {
          const fieldTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo bidang dalam tipe objek.");
          const optional = this.match(TokenType.QUESTION);
          this.consume(TokenType.COLON, "Diharapkan `:` selepas namo bidang tipe.");
          const typeNode = this.parseType();
          fields.push({ name: fieldTok.lexeme, optional, typeNode });
        } while (this.match(TokenType.COMMA) && !this.check(TokenType.RBRACE));
      }
      this.consume(TokenType.RBRACE, "Diharapkan `}` penutup tipe objek.");
      return { kind: "ObjectType", fields, span: this.spanFrom(start) };
    }

    const nameTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo tipe data.");
    let typeArgs: TypeNode[] | undefined;
    if (this.match(TokenType.LT)) {
      typeArgs = [];
      do {
        typeArgs.push(this.parseType());
      } while (this.match(TokenType.COMMA));
      this.consume(TokenType.GT, "Diharapkan `>` penutup parameter generik.");
    }
    return { kind: "NamedType", name: nameTok.lexeme, typeArgs, span: this.spanFrom(start) };
  }

  // ---- Expressions ----

  private parseExpression(): Expr {
    return this.parseAssignment();
  }

  private parseAssignment(): Expr {
    const expr = this.parsePipe();

    if (
      this.match(
        TokenType.EQ,
        TokenType.PLUS_EQ,
        TokenType.MINUS_EQ,
        TokenType.STAR_EQ,
        TokenType.SLASH_EQ,
        TokenType.PERCENT_EQ
      )
    ) {
      const opTok = this.previous();
      const value = this.parseAssignment();
      if (expr.kind === "Identifier" || expr.kind === "Member" || expr.kind === "Index") {
        return {
          kind: "Assign",
          operator: opTok.lexeme as AssignExpr["operator"],
          target: expr,
          value,
          span: this.spanFrom(opTok),
        };
      }
      this.errorAt(opTok, "Sasaran penugasan `=` tak sah.");
    }

    return expr;
  }

  private parsePipe(): Expr {
    let expr = this.parseNullish();
    while (this.match(TokenType.PIPE_GT)) {
      const opTok = this.previous();
      const right = this.parseNullish();
      expr = { kind: "Pipe", left: expr, right, span: this.spanFrom(opTok) };
    }
    return expr;
  }

  private parseNullish(): Expr {
    let expr = this.parseLogicalOr();
    while (this.match(TokenType.QUESTION_QUESTION)) {
      const opTok = this.previous();
      const right = this.parseLogicalOr();
      expr = { kind: "Binary", operator: "??", left: expr, right, span: this.spanFrom(opTok) };
    }
    return expr;
  }

  private parseLogicalOr(): Expr {
    let expr = this.parseLogicalAnd();
    while (this.match(TokenType.ATAU, TokenType.OR_OR)) {
      const opTok = this.previous();
      const right = this.parseLogicalAnd();
      expr = { kind: "Logical", operator: "atau", left: expr, right, span: this.spanFrom(opTok) };
    }
    return expr;
  }

  private parseLogicalAnd(): Expr {
    let expr = this.parseEquality();
    while (this.match(TokenType.DAN, TokenType.AND_AND)) {
      const opTok = this.previous();
      const right = this.parseEquality();
      expr = { kind: "Logical", operator: "dan", left: expr, right, span: this.spanFrom(opTok) };
    }
    return expr;
  }

  private parseEquality(): Expr {
    let expr = this.parseComparison();
    while (this.match(TokenType.EQ_EQ, TokenType.BANG_EQ)) {
      const opTok = this.previous();
      const right = this.parseComparison();
      expr = {
        kind: "Binary",
        operator: opTok.lexeme as "==" | "!=",
        left: expr,
        right,
        span: this.spanFrom(opTok),
      };
    }
    return expr;
  }

  private parseComparison(): Expr {
    let expr = this.parseRange();
    while (this.match(TokenType.LT, TokenType.LT_EQ, TokenType.GT, TokenType.GT_EQ)) {
      const opTok = this.previous();
      const right = this.parseRange();
      expr = {
        kind: "Binary",
        operator: opTok.lexeme as "<" | "<=" | ">" | ">=",
        left: expr,
        right,
        span: this.spanFrom(opTok),
      };
    }
    return expr;
  }

  private parseRange(): Expr {
    let expr = this.parseAdditive();
    if (this.match(TokenType.DOT_DOT, TokenType.DOT_DOT_EQ)) {
      const opTok = this.previous();
      const inclusive = opTok.type === TokenType.DOT_DOT_EQ;
      const end = this.parseAdditive();
      expr = { kind: "Range", start: expr, end, inclusive, span: this.spanFrom(opTok) };
    }
    return expr;
  }

  private parseAdditive(): Expr {
    let expr = this.parseMultiplicative();
    while (this.match(TokenType.PLUS, TokenType.MINUS)) {
      const opTok = this.previous();
      const right = this.parseMultiplicative();
      expr = {
        kind: "Binary",
        operator: opTok.lexeme as "+" | "-",
        left: expr,
        right,
        span: this.spanFrom(opTok),
      };
    }
    return expr;
  }

  private parseMultiplicative(): Expr {
    let expr = this.parsePower();
    while (this.match(TokenType.STAR, TokenType.SLASH, TokenType.PERCENT)) {
      const opTok = this.previous();
      const right = this.parsePower();
      expr = {
        kind: "Binary",
        operator: opTok.lexeme as "*" | "/" | "%",
        left: expr,
        right,
        span: this.spanFrom(opTok),
      };
    }
    return expr;
  }

  private parsePower(): Expr {
    const expr = this.parseUnary();
    if (this.match(TokenType.STAR_STAR)) {
      const opTok = this.previous();
      const right = this.parsePower();
      return { kind: "Binary", operator: "**", left: expr, right, span: this.spanFrom(opTok) };
    }
    return expr;
  }

  private parseUnary(): Expr {
    if (
      this.match(TokenType.MINUS, TokenType.TAK, TokenType.BANG, TokenType.TUNGGU) ||
      (this.check(TokenType.KENAPO) && this.peek(1).type !== TokenType.LPAREN && this.match(TokenType.KENAPO))
    ) {
      const opTok = this.previous();
      const operand = this.parseUnary();
      const operator = opTok.type === TokenType.TAK ? "tak" : (opTok.lexeme as "-" | "!" | "tunggu" | "kenapo");
      return { kind: "Unary", operator, operand, span: this.spanFrom(opTok) };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();

    while (true) {
      if (this.check(TokenType.LPAREN) && this.peek().line === this.previous().endLine) {
        this.advance();
        const args = this.parseArgList(TokenType.RPAREN);
        expr = { kind: "Call", callee: expr, args, span: this.spanFrom(this.previous()) };
      } else if (this.check(TokenType.LBRACKET) && this.peek().line === this.previous().endLine) {
        this.advance();
        const index = this.parseExpression();
        this.consume(TokenType.RBRACKET, "Diharapkan `]` penutup indeks.");
        expr = { kind: "Index", object: expr, index, span: this.spanFrom(this.previous()) };
      } else if (this.match(TokenType.DOT, TokenType.QUESTION_DOT)) {
        const optional = this.previous().type === TokenType.QUESTION_DOT;
        const propTok = this.consumeIdentOrKeywordName("Diharapkan namo properti selepas `.` atau `?.`.");
        expr = { kind: "Member", object: expr, property: propTok.lexeme, optional, span: this.spanFrom(propTok) };
      } else {
        break;
      }
    }

    return expr;
  }

  private parseArgList(closing: TokenType): Expr[] {
    const args: Expr[] = [];
    if (!this.check(closing)) {
      do {
        if (this.check(closing)) break;
        args.push(this.parseExpression());
      } while (this.match(TokenType.COMMA));
    }
    this.consume(closing, "Diharapkan `)` penutup argumen.");
    return args;
  }

  private parsePrimary(): Expr {
    const start = this.peek();

    if (this.match(TokenType.NUMBER)) {
      return { kind: "Literal", value: start.literal as number, rawType: "Angko", span: this.spanFrom(start) };
    }
    if (this.match(TokenType.STRING)) {
      return { kind: "Literal", value: start.literal as string, rawType: "Teks", span: this.spanFrom(start) };
    }
    if (this.match(TokenType.BETOL, TokenType.SALAH)) {
      return { kind: "Literal", value: start.literal as boolean, rawType: "Logika", span: this.spanFrom(start) };
    }
    if (this.match(TokenType.KOSONG)) {
      return { kind: "Literal", value: null, rawType: "Kosong", span: this.spanFrom(start) };
    }
    if (this.match(TokenType.DIGHI)) {
      return { kind: "This", span: this.spanFrom(start) };
    }
    if (this.match(TokenType.INDUK)) {
      return { kind: "Super", span: this.spanFrom(start) };
    }
    if (this.match(TokenType.TEMPLATE_SIMPLE)) {
      return {
        kind: "Template",
        quasis: [String(start.literal ?? "")],
        expressions: [],
        span: this.spanFrom(start),
      };
    }
    if (this.match(TokenType.TEMPLATE_HEAD)) {
      const quasis: string[] = [String(start.literal ?? "")];
      const expressions: Expr[] = [];
      expressions.push(this.parseExpression());
      while (this.match(TokenType.TEMPLATE_MIDDLE)) {
        quasis.push(String(this.previous().literal ?? ""));
        expressions.push(this.parseExpression());
      }
      const tail = this.consume(TokenType.TEMPLATE_TAIL, "Diharapkan penutup templat `` ` ``.");
      quasis.push(String(tail.literal ?? ""));
      return { kind: "Template", quasis, expressions, span: this.spanFrom(start) };
    }

    if (this.match(TokenType.BAGHU)) {
      const clsTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo `ghupo` selepas `baghu`.");
      this.consume(TokenType.LPAREN, "Diharapkan `(` selepas namo `ghupo` dalam `baghu`.");
      const args = this.parseArgList(TokenType.RPAREN);
      return { kind: "New", className: clsTok.lexeme, args, span: this.spanFrom(start) };
    }

    if (this.check(TokenType.KENAPO) && this.peek(1).type === TokenType.LPAREN) {
      this.advance(); // kenapo
      this.advance(); // (
      const operand = this.parseExpression();
      this.consume(TokenType.RPAREN, "Diharapkan `)` penutup `kenapo(...)`.");
      return { kind: "Unary", operator: "kenapo", operand, span: this.spanFrom(start) };
    }

    // serentak lambda
    if (this.check(TokenType.SERENTAK) && (this.peek(1).type === TokenType.LPAREN || this.peek(1).type === TokenType.BUAT || (this.peek(1).type === TokenType.IDENTIFIER && this.peek(2).type === TokenType.FAT_ARROW))) {
      this.advance();
      if (this.match(TokenType.BUAT)) {
        return this.parseAnonymousBuat(true, start);
      }
      if (this.check(TokenType.IDENTIFIER) && this.peek(1).type === TokenType.FAT_ARROW) {
        const paramTok = this.advance();
        this.advance(); // =>
        return this.parseLambdaBody(true, [{ name: paramTok.lexeme, span: this.spanFrom(paramTok) }], undefined, start);
      }
      return this.parseParenOrLambda(true, start);
    }

    // anonymous `buat(...) { ... }`
    if (this.match(TokenType.BUAT)) {
      return this.parseAnonymousBuat(false, start);
    }

    // single-param lambda `x => ...`
    if (this.check(TokenType.IDENTIFIER) && this.peek(1).type === TokenType.FAT_ARROW) {
      const paramTok = this.advance();
      this.advance(); // =>
      return this.parseLambdaBody(false, [{ name: paramTok.lexeme, span: this.spanFrom(paramTok) }], undefined, start);
    }

    if (this.match(TokenType.IDENTIFIER)) {
      return { kind: "Identifier", name: start.lexeme, span: this.spanFrom(start) };
    }

    if (this.match(TokenType.LPAREN)) {
      return this.parseParenAfterLParen(false, start);
    }

    if (this.match(TokenType.LBRACKET)) {
      return this.parseArrayLiteral(start);
    }

    if (this.match(TokenType.LBRACE)) {
      return this.parseMapLiteral(start);
    }

    this.errorAt(start, `Tak terdugo menjumpai '${start.lexeme || "akhir berkas"}' dalam ekspresi.`);
    throw new ParseError("Unexpected token");
  }

  private parseAnonymousBuat(isAsync: boolean, start: Token): LambdaExpr {
    const params = this.parseParams();
    let returnType: TypeNode | undefined;
    if (this.match(TokenType.ARROW)) {
      returnType = this.parseType();
    }
    const body = this.parseBlock();
    return {
      kind: "Lambda",
      isAsync,
      params,
      returnType,
      body,
      span: this.spanFrom(start),
    };
  }

  private parseParenOrLambda(isAsync: boolean, start: Token): Expr {
    this.consume(TokenType.LPAREN, "Diharapkan `(`.");
    return this.parseParenAfterLParen(isAsync, start);
  }

  private parseParenAfterLParen(isAsync: boolean, start: Token): Expr {
    // Check if this is definitely a lambda parameter list
    if (this.check(TokenType.RPAREN) && this.peek(1).type === TokenType.FAT_ARROW) {
      this.advance(); // )
      this.advance(); // =>
      return this.parseLambdaBody(isAsync, [], undefined, start);
    }

    if (this.looksLikeLambdaParams()) {
      const params: Parameter[] = [];
      do {
        const pStart = this.peek();
        const nameTok = this.consume(TokenType.IDENTIFIER, "Diharapkan namo parameter lambda.");
        let typeAnnotation: TypeNode | undefined;
        if (this.match(TokenType.COLON)) {
          typeAnnotation = this.parseType();
        }
        let defaultValue: Expr | undefined;
        if (this.match(TokenType.EQ)) {
          defaultValue = this.parseExpression();
        }
        params.push({ name: nameTok.lexeme, typeAnnotation, defaultValue, span: this.spanFrom(pStart) });
      } while (this.match(TokenType.COMMA));
      this.consume(TokenType.RPAREN, "Diharapkan `)` penutup parameter lambda.");
      let returnType: TypeNode | undefined;
      if (this.match(TokenType.ARROW)) {
        returnType = this.parseType();
      }
      this.consume(TokenType.FAT_ARROW, "Diharapkan `=>` selepas parameter lambda.");
      return this.parseLambdaBody(isAsync, params, returnType, start);
    }

    const expr = this.parseExpression();
    this.consume(TokenType.RPAREN, "Diharapkan `)` penutup ekspresi.");
    return expr;
  }

  private looksLikeLambdaParams(): boolean {
    let i = 0;
    if (this.peek(i).type !== TokenType.IDENTIFIER) return false;
    // Fast scan to matching RPAREN at depth 1
    let depth = 1;
    while (true) {
      const tok = this.peek(i);
      if (tok.type === TokenType.EOF) return false;
      if (tok.type === TokenType.LPAREN) depth++;
      else if (tok.type === TokenType.RPAREN) {
        depth--;
        if (depth === 0) {
          const after = this.peek(i + 1).type;
          return after === TokenType.FAT_ARROW || after === TokenType.ARROW;
        }
      }
      i++;
    }
  }

  private parseLambdaBody(isAsync: boolean, params: Parameter[], returnType: TypeNode | undefined, start: Token): LambdaExpr {
    const body = this.check(TokenType.LBRACE) && this.looksLikeBlockStmt() ? this.parseBlock() : this.parseExpression();
    return {
      kind: "Lambda",
      isAsync,
      params,
      returnType,
      body,
      span: this.spanFrom(start),
    };
  }

  private parseArrayLiteral(start: Token): ArrayExpr {
    const elements: Expr[] = [];
    if (!this.check(TokenType.RBRACKET)) {
      do {
        if (this.check(TokenType.RBRACKET)) break;
        elements.push(this.parseExpression());
      } while (this.match(TokenType.COMMA));
    }
    this.consume(TokenType.RBRACKET, "Diharapkan `]` penutup `Senaghai`.");
    return { kind: "Array", elements, span: this.spanFrom(start) };
  }

  private parseMapLiteral(start: Token): Expr {
    const entries: MapEntry[] = [];
    if (!this.check(TokenType.RBRACE)) {
      do {
        if (this.check(TokenType.RBRACE)) break;
        if (this.match(TokenType.LBRACKET)) {
          const computedKey = this.parseExpression();
          this.consume(TokenType.RBRACKET, "Diharapkan `]` penutup kunci dinamis kamus.");
          this.consume(TokenType.COLON, "Diharapkan `:` selepas kunci kamus.");
          const value = this.parseExpression();
          entries.push({ key: "", computedKey, value });
        } else if (this.match(TokenType.STRING)) {
          const key = String(this.previous().literal ?? "");
          this.consume(TokenType.COLON, "Diharapkan `:` selepas kunci teks kamus.");
          const value = this.parseExpression();
          entries.push({ key, value });
        } else {
          const keyTok = this.consumeIdentOrKeywordName("Diharapkan namo kunci kamus.");
          if (this.match(TokenType.COLON)) {
            const value = this.parseExpression();
            entries.push({ key: keyTok.lexeme, value });
          } else {
            // Shorthand `{ namo, umugh }`
            const idExpr: IdentifierExpr = { kind: "Identifier", name: keyTok.lexeme, span: this.spanFrom(keyTok) };
            entries.push({ key: keyTok.lexeme, value: idExpr });
          }
        }
      } while (this.match(TokenType.COMMA));
    }
    this.consume(TokenType.RBRACE, "Diharapkan `}` penutup `Kamus`.");
    return { kind: "Map", entries, span: this.spanFrom(start) };
  }
}
