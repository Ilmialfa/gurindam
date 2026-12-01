export enum TokenType {
  // Literals & Identifiers
  IDENTIFIER = "IDENTIFIER",
  NUMBER = "NUMBER",
  STRING = "STRING",
  TEMPLATE_SIMPLE = "TEMPLATE_SIMPLE",
  TEMPLATE_HEAD = "TEMPLATE_HEAD",
  TEMPLATE_MIDDLE = "TEMPLATE_MIDDLE",
  TEMPLATE_TAIL = "TEMPLATE_TAIL",

  // Melayu Siak Keywords
  TAGHUK = "TAGHUK",       // mutable variable
  TETAP = "TETAP",         // immutable constant
  BUAT = "BUAT",           // function
  BALEK = "BALEK",         // return
  KALAU = "KALAU",         // if
  LAIN = "LAIN",           // else
  PILIH = "PILIH",         // switch
  JIKOK = "JIKOK",         // case
  BAWAAN = "BAWAAN",       // default
  SELAMO = "SELAMO",       // while
  UNTOK = "UNTOK",         // for
  DALAM = "DALAM",         // in
  BEGHANTI = "BEGHANTI",   // break
  LANJUT = "LANJUT",       // continue
  BETOL = "BETOL",         // true
  SALAH = "SALAH",         // false
  KOSONG = "KOSONG",       // null
  DAN = "DAN",             // &&
  ATAU = "ATAU",           // ||
  TAK = "TAK",             // !
  GHUPO = "GHUPO",         // class
  WAGHIS = "WAGHIS",       // extends
  MULA = "MULA",           // constructor
  DIGHI = "DIGHI",         // this
  INDUK = "INDUK",         // super
  BAGHU = "BAGHU",         // new
  CUBO = "CUBO",           // try
  TANGKAP = "TANGKAP",     // catch
  SUDAHNYO = "SUDAHNYO",   // finally
  CAMPAK = "CAMPAK",       // throw
  MENGAPO = "MENGAPO",     // causal reason
  KENAPO = "KENAPO",       // causal inspector
  AMBIK = "AMBIK",         // import
  DAGHI = "DAGHI",         // from
  SEBAGAI = "SEBAGAI",     // as
  BAGIKAN = "BAGIKAN",     // export
  SERENTAK = "SERENTAK",   // async
  TUNGGU = "TUNGGU",       // await
  JENIS = "JENIS",         // type alias

  // Operators
  PLUS = "PLUS",                 // +
  MINUS = "MINUS",               // -
  STAR = "STAR",                 // *
  STAR_STAR = "STAR_STAR",       // **
  SLASH = "SLASH",               // /
  PERCENT = "PERCENT",           // %
  EQ = "EQ",                     // =
  PLUS_EQ = "PLUS_EQ",           // +=
  MINUS_EQ = "MINUS_EQ",         // -=
  STAR_EQ = "STAR_EQ",           // *=
  SLASH_EQ = "SLASH_EQ",         // /=
  PERCENT_EQ = "PERCENT_EQ",     // %=
  EQ_EQ = "EQ_EQ",               // ==
  BANG = "BANG",                 // !
  BANG_EQ = "BANG_EQ",           // !=
  LT = "LT",                     // <
  LT_EQ = "LT_EQ",               // <=
  GT = "GT",                     // >
  GT_EQ = "GT_EQ",               // >=
  AND_AND = "AND_AND",           // &&
  OR_OR = "OR_OR",               // ||
  QUESTION = "QUESTION",         // ?
  QUESTION_QUESTION = "QUESTION_QUESTION", // ??
  QUESTION_DOT = "QUESTION_DOT", // ?.
  PIPE_GT = "PIPE_GT",           // |>
  PIPE = "PIPE",                 // |
  ARROW = "ARROW",               // ->
  FAT_ARROW = "FAT_ARROW",       // =>
  DOT = "DOT",                   // .
  DOT_DOT = "DOT_DOT",           // ..
  DOT_DOT_EQ = "DOT_DOT_EQ",     // ..=

  // Delimiters
  LPAREN = "LPAREN",             // (
  RPAREN = "RPAREN",             // )
  LBRACE = "LBRACE",             // {
  RBRACE = "RBRACE",             // }
  LBRACKET = "LBRACKET",         // [
  RBRACKET = "RBRACKET",         // ]
  COMMA = "COMMA",               // ,
  COLON = "COLON",               // :
  SEMICOLON = "SEMICOLON",       // ;

  EOF = "EOF",
}

export interface SourceSpan {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  offset: number;
  length: number;
}

export interface Token {
  type: TokenType;
  lexeme: string;
  literal?: string | number | boolean | null;
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  offset: number;
  length: number;
}

export const KEYWORDS: Record<string, TokenType> = {
  taghuk: TokenType.TAGHUK,
  tetap: TokenType.TETAP,
  buat: TokenType.BUAT,
  balek: TokenType.BALEK,
  kalau: TokenType.KALAU,
  lain: TokenType.LAIN,
  pilih: TokenType.PILIH,
  jikok: TokenType.JIKOK,
  bawaan: TokenType.BAWAAN,
  selamo: TokenType.SELAMO,
  untok: TokenType.UNTOK,
  dalam: TokenType.DALAM,
  beghanti: TokenType.BEGHANTI,
  lanjut: TokenType.LANJUT,
  betol: TokenType.BETOL,
  salah: TokenType.SALAH,
  kosong: TokenType.KOSONG,
  dan: TokenType.DAN,
  atau: TokenType.ATAU,
  tak: TokenType.TAK,
  ghupo: TokenType.GHUPO,
  waghis: TokenType.WAGHIS,
  mula: TokenType.MULA,
  dighi: TokenType.DIGHI,
  induk: TokenType.INDUK,
  baghu: TokenType.BAGHU,
  cubo: TokenType.CUBO,
  tangkap: TokenType.TANGKAP,
  sudahnyo: TokenType.SUDAHNYO,
  campak: TokenType.CAMPAK,
  mengapo: TokenType.MENGAPO,
  kenapo: TokenType.KENAPO,
  ambik: TokenType.AMBIK,
  daghi: TokenType.DAGHI,
  sebagai: TokenType.SEBAGAI,
  bagikan: TokenType.BAGIKAN,
  serentak: TokenType.SERENTAK,
  tunggu: TokenType.TUNGGU,
  jenis: TokenType.JENIS,
};
