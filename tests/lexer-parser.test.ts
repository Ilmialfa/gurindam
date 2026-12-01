import assert from "node:assert/strict";
import { test } from "node:test";
import { formatProgram } from "../src/core/formatter.js";
import { Lexer } from "../src/core/lexer.js";
import { Parser } from "../src/core/parser.js";
import { TokenType } from "../src/core/tokens.js";

test("Lexer mengenali kata kunci Melayu Siak dan angka underscore", () => {
  const src = `taghuk oghang = 1_000\ntetap namo = "Siak"\nkalau betol dan tak salah { balek kosong }`;
  const lex = new Lexer(src).tokenize();
  assert.equal(lex.diagnostics.length, 0);
  const types = lex.tokens.map((t) => t.type);
  assert.ok(types.includes(TokenType.TAGHUK));
  assert.ok(types.includes(TokenType.TETAP));
  assert.ok(types.includes(TokenType.KALAU));
  assert.ok(types.includes(TokenType.BETOL));
  assert.ok(types.includes(TokenType.DAN));
  assert.ok(types.includes(TokenType.TAK));
  assert.ok(types.includes(TokenType.SALAH));
  assert.ok(types.includes(TokenType.BALEK));
  assert.ok(types.includes(TokenType.KOSONG));
  const numTok = lex.tokens.find((t) => t.type === TokenType.NUMBER);
  assert.equal(numTok?.literal, 1000);
});

test("Lexer menangani templat bersarang `${...}` dengan tepat", () => {
  const src = 'tetap pesan = `Halo ${"Awang"}, hasil ${1 + (2 * 3)} dan ${`sub ${4}`}!`';
  const lex = new Lexer(src).tokenize();
  assert.equal(lex.diagnostics.length, 0);
  const parse = new Parser(lex.tokens).parse();
  assert.equal(parse.diagnostics.length, 0);
  assert.equal(parse.program.body[0].kind, "VarDecl");
});

test("Parser menjaga batas baris baru pada `balek` dan rantai metode multi-baris", () => {
  const src = `
buat f(x: Angko) {
    kalau x < 0 {
        balek
    }
    (x + 1)
    [1, 2, 3]
        .petakan(n => n * 2)
        .saring(n => n > 2)
}
`;
  const lex = new Lexer(src).tokenize();
  assert.equal(lex.diagnostics.length, 0);
  const parse = new Parser(lex.tokens).parse();
  assert.equal(parse.diagnostics.length, 0);
  const fn = parse.program.body[0];
  assert.equal(fn.kind, "FuncDecl");
  if (fn.kind === "FuncDecl") {
    assert.equal(fn.body.statements.length, 3);
  }
});

test("Formatter merapikan kode dan menghasilkan AST yang sah kembali", () => {
  const src = `buat tambah(a:Angko,b:Angko)->Angko{balek a+b}`;
  const lex = new Lexer(src).tokenize();
  const parse = new Parser(lex.tokens).parse();
  const formatted = formatProgram(parse.program);
  assert.match(formatted, /buat tambah\(a: Angko, b: Angko\) -> Angko \{/);
  const reparse = new Parser(new Lexer(formatted).tokenize().tokens).parse();
  assert.equal(reparse.diagnostics.length, 0);
});
