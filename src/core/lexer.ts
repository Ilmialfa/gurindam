import { Diagnostic } from "./diagnostics.js";
import { KEYWORDS, Token, TokenType } from "./tokens.js";

export interface LexResult {
  tokens: Token[];
  diagnostics: Diagnostic[];
}

export class Lexer {
  private readonly src: string;
  private readonly file?: string;
  private start = 0;
  private current = 0;
  private line = 1;
  private column = 1;
  private startLine = 1;
  private startColumn = 1;
  private readonly tokens: Token[] = [];
  private readonly diagnostics: Diagnostic[] = [];
  private readonly templateBraceStack: number[] = [];

  constructor(source: string, file?: string) {
    this.src = source;
    this.file = file;
  }

  tokenize(): LexResult {
    while (!this.isAtEnd()) {
      this.skipWhitespaceAndComments();
      if (this.isAtEnd()) break;

      this.start = this.current;
      this.startLine = this.line;
      this.startColumn = this.column;
      this.scanToken();
    }

    this.tokens.push({
      type: TokenType.EOF,
      lexeme: "",
      line: this.line,
      column: this.column,
      endLine: this.line,
      endColumn: this.column,
      offset: this.current,
      length: 0,
    });

    return { tokens: this.tokens, diagnostics: this.diagnostics };
  }

  private isAtEnd(): boolean {
    return this.current >= this.src.length;
  }

  private peek(offset = 0): string {
    const idx = this.current + offset;
    return idx >= this.src.length ? "\0" : this.src[idx];
  }

  private advance(): string {
    const ch = this.src[this.current++];
    if (ch === "\n") {
      this.line++;
      this.column = 1;
    } else {
      this.column++;
    }
    return ch;
  }

  private match(expected: string): boolean {
    if (this.isAtEnd() || this.src[this.current] !== expected) return false;
    this.advance();
    return true;
  }

  private addToken(type: TokenType, literal?: string | number | boolean | null): void {
    const lexeme = this.src.slice(this.start, this.current);
    this.tokens.push({
      type,
      lexeme,
      literal,
      line: this.startLine,
      column: this.startColumn,
      endLine: this.line,
      endColumn: this.column,
      offset: this.start,
      length: this.current - this.start,
    });
  }

  private error(code: string, message: string, mengapo?: string, saran?: string): void {
    this.diagnostics.push({
      code,
      severity: "galat",
      message,
      mengapo,
      saran,
      file: this.file,
      line: this.startLine,
      column: this.startColumn,
      endLine: this.line,
      endColumn: this.column,
    });
  }

  private skipWhitespaceAndComments(): void {
    while (!this.isAtEnd()) {
      const ch = this.peek();
      if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
        this.advance();
      } else if (ch === "#") {
        while (!this.isAtEnd() && this.peek() !== "\n") this.advance();
      } else if (ch === "/" && this.peek(1) === "/") {
        while (!this.isAtEnd() && this.peek() !== "\n") this.advance();
      } else if (ch === "/" && this.peek(1) === "*") {
        const openLine = this.line;
        const openCol = this.column;
        this.advance();
        this.advance();
        let closed = false;
        while (!this.isAtEnd()) {
          if (this.peek() === "*" && this.peek(1) === "/") {
            this.advance();
            this.advance();
            closed = true;
            break;
          }
          this.advance();
        }
        if (!closed) {
          this.diagnostics.push({
            code: "GRD-E002",
            severity: "galat",
            message: "Komentar blok `/* ... */` tak ditutup.",
            mengapo: "Mencapai akhir berkas sebelum menemui `*/`.",
            file: this.file,
            line: openLine,
            column: openCol,
          });
        }
      } else {
        break;
      }
    }
  }

  private scanToken(): void {
    const c = this.advance();

    switch (c) {
      case "(":
        this.addToken(TokenType.LPAREN);
        return;
      case ")":
        this.addToken(TokenType.RPAREN);
        return;
      case "[":
        this.addToken(TokenType.LBRACKET);
        return;
      case "]":
        this.addToken(TokenType.RBRACKET);
        return;
      case "{":
        if (this.templateBraceStack.length > 0) {
          this.templateBraceStack[this.templateBraceStack.length - 1]++;
        }
        this.addToken(TokenType.LBRACE);
        return;
      case "}":
        if (this.templateBraceStack.length > 0) {
          const top = this.templateBraceStack[this.templateBraceStack.length - 1];
          if (top === 0) {
            this.templateBraceStack.pop();
            this.scanTemplate(false);
            return;
          }
          this.templateBraceStack[this.templateBraceStack.length - 1] = top - 1;
        }
        this.addToken(TokenType.RBRACE);
        return;
      case ",":
        this.addToken(TokenType.COMMA);
        return;
      case ":":
        this.addToken(TokenType.COLON);
        return;
      case ";":
        this.addToken(TokenType.SEMICOLON);
        return;
      case "+":
        this.addToken(this.match("=") ? TokenType.PLUS_EQ : TokenType.PLUS);
        return;
      case "-":
        if (this.match(">")) this.addToken(TokenType.ARROW);
        else if (this.match("=")) this.addToken(TokenType.MINUS_EQ);
        else this.addToken(TokenType.MINUS);
        return;
      case "*":
        if (this.match("*")) this.addToken(TokenType.STAR_STAR);
        else if (this.match("=")) this.addToken(TokenType.STAR_EQ);
        else this.addToken(TokenType.STAR);
        return;
      case "/":
        this.addToken(this.match("=") ? TokenType.SLASH_EQ : TokenType.SLASH);
        return;
      case "%":
        this.addToken(this.match("=") ? TokenType.PERCENT_EQ : TokenType.PERCENT);
        return;
      case "=":
        if (this.match("=")) this.addToken(TokenType.EQ_EQ);
        else if (this.match(">")) this.addToken(TokenType.FAT_ARROW);
        else this.addToken(TokenType.EQ);
        return;
      case "!":
        this.addToken(this.match("=") ? TokenType.BANG_EQ : TokenType.BANG);
        return;
      case "<":
        this.addToken(this.match("=") ? TokenType.LT_EQ : TokenType.LT);
        return;
      case ">":
        this.addToken(this.match("=") ? TokenType.GT_EQ : TokenType.GT);
        return;
      case "&":
        if (this.match("&")) {
          this.addToken(TokenType.AND_AND);
        } else {
          this.error("GRD-E001", "Simbol `&` tunggal tak dikenal.", "Gunakan `dan` atau `&&` untok logika DAN.");
        }
        return;
      case "|":
        if (this.match("|")) this.addToken(TokenType.OR_OR);
        else if (this.match(">")) this.addToken(TokenType.PIPE_GT);
        else this.addToken(TokenType.PIPE);
        return;
      case "?":
        if (this.match("?")) this.addToken(TokenType.QUESTION_QUESTION);
        else if (this.match(".")) this.addToken(TokenType.QUESTION_DOT);
        else this.addToken(TokenType.QUESTION);
        return;
      case ".":
        if (this.match(".")) {
          this.addToken(this.match("=") ? TokenType.DOT_DOT_EQ : TokenType.DOT_DOT);
        } else {
          this.addToken(TokenType.DOT);
        }
        return;
      case '"':
      case "'":
        this.scanString(c);
        return;
      case "`":
        this.scanTemplate(true);
        return;
      default:
        if (this.isDigit(c)) {
          this.scanNumber(c);
          return;
        }
        if (this.isIdentStart(c)) {
          this.scanIdentifier();
          return;
        }
        this.error("GRD-E001", `Aksaro '${c}' tak dikenali oleh Gurindam.`);
    }
  }

  private scanString(quote: string): void {
    let value = "";
    while (!this.isAtEnd()) {
      const ch = this.peek();
      if (ch === quote) {
        this.advance();
        this.addToken(TokenType.STRING, value);
        return;
      }
      if (ch === "\n") {
        this.error("GRD-E002", "Literal teks tak ditutup sebelum ganti baris.", "Gunakan `` `...` `` untok teks multi-baris.");
        return;
      }
      if (ch === "\\") {
        this.advance();
        value += this.scanEscape();
      } else {
        value += this.advance();
      }
    }
    this.error("GRD-E002", "Literal teks tak ditutup sampai akhir berkas.");
  }

  private scanTemplate(isHead: boolean): void {
    let value = "";
    while (!this.isAtEnd()) {
      const ch = this.peek();
      if (ch === "`") {
        this.advance();
        this.addToken(isHead ? TokenType.TEMPLATE_SIMPLE : TokenType.TEMPLATE_TAIL, value);
        return;
      }
      if (ch === "$" && this.peek(1) === "{") {
        this.advance();
        this.advance();
        this.templateBraceStack.push(0);
        this.addToken(isHead ? TokenType.TEMPLATE_HEAD : TokenType.TEMPLATE_MIDDLE, value);
        return;
      }
      if (ch === "\\") {
        this.advance();
        if (this.peek() === "`" || this.peek() === "$") {
          value += this.advance();
        } else {
          value += this.scanEscape();
        }
      } else {
        value += this.advance();
      }
    }
    this.error("GRD-E002", "Teks templat `` `...` `` tak ditutup sampai akhir berkas.");
  }

  private scanEscape(): string {
    if (this.isAtEnd()) return "\\";
    const esc = this.advance();
    switch (esc) {
      case "n": return "\n";
      case "r": return "\r";
      case "t": return "\t";
      case "\\": return "\\";
      case '"': return '"';
      case "'": return "'";
      case "0": return "\0";
      case "u": {
        let hex = "";
        for (let i = 0; i < 4 && /[0-9a-fA-F]/.test(this.peek()); i++) {
          hex += this.advance();
        }
        return hex.length === 4 ? String.fromCharCode(parseInt(hex, 16)) : "\\u" + hex;
      }
      default: return esc;
    }
  }

  private scanNumber(first: string): void {
    if (first === "0" && (this.peek() === "x" || this.peek() === "X")) {
      this.advance();
      let hex = "";
      while (/[0-9a-fA-F_]/.test(this.peek())) {
        const ch = this.advance();
        if (ch !== "_") hex += ch;
      }
      if (!hex) {
        this.error("GRD-E001", "Angko heksadesimal tak lengkap selepas `0x`.");
        return;
      }
      this.addToken(TokenType.NUMBER, parseInt(hex, 16));
      return;
    }

    if (first === "0" && (this.peek() === "b" || this.peek() === "B")) {
      this.advance();
      let bin = "";
      while (/[01_]/.test(this.peek())) {
        const ch = this.advance();
        if (ch !== "_") bin += ch;
      }
      if (!bin) {
        this.error("GRD-E001", "Angko biner tak lengkap selepas `0b`.");
        return;
      }
      this.addToken(TokenType.NUMBER, parseInt(bin, 2));
      return;
    }

    let numStr = first;
    while (this.isDigit(this.peek()) || this.peek() === "_") {
      const ch = this.advance();
      if (ch !== "_") numStr += ch;
    }

    if (this.peek() === "." && this.isDigit(this.peek(1))) {
      numStr += this.advance(); // '.'
      while (this.isDigit(this.peek()) || this.peek() === "_") {
        const ch = this.advance();
        if (ch !== "_") numStr += ch;
      }
    }

    if ((this.peek() === "e" || this.peek() === "E") && (this.isDigit(this.peek(1)) || ((this.peek(1) === "+" || this.peek(1) === "-") && this.isDigit(this.peek(2))))) {
      numStr += this.advance();
      if (this.peek() === "+" || this.peek() === "-") {
        numStr += this.advance();
      }
      while (this.isDigit(this.peek()) || this.peek() === "_") {
        const ch = this.advance();
        if (ch !== "_") numStr += ch;
      }
    }

    this.addToken(TokenType.NUMBER, Number(numStr));
  }

  private scanIdentifier(): void {
    while (this.isIdentPart(this.peek())) {
      this.advance();
    }
    const text = this.src.slice(this.start, this.current);
    const kw = KEYWORDS[text];
    if (kw === TokenType.BETOL) {
      this.addToken(TokenType.BETOL, true);
    } else if (kw === TokenType.SALAH) {
      this.addToken(TokenType.SALAH, false);
    } else if (kw === TokenType.KOSONG) {
      this.addToken(TokenType.KOSONG, null);
    } else if (kw !== undefined) {
      this.addToken(kw);
    } else {
      this.addToken(TokenType.IDENTIFIER, text);
    }
  }

  private isDigit(ch: string): boolean {
    return ch >= "0" && ch <= "9";
  }

  private isIdentStart(ch: string): boolean {
    return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";
  }

  private isIdentPart(ch: string): boolean {
    return this.isIdentStart(ch) || this.isDigit(ch);
  }
}
