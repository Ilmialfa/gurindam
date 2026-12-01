import {
  BlockStmt,
  Expr,
  Parameter,
  Program,
  Stmt,
  TypeNode,
} from "./ast.js";

export function formatProgram(program: Program): string {
  return program.body.map((s) => formatStmt(s, 0)).join("\n") + "\n";
}

function pad(indent: number): string {
  return "    ".repeat(indent);
}

function formatType(t: TypeNode): string {
  switch (t.kind) {
    case "NamedType":
      return t.typeArgs && t.typeArgs.length > 0
        ? `${t.name}<${t.typeArgs.map(formatType).join(", ")}>`
        : t.name;
    case "NullableType":
      return `${formatType(t.inner)}?`;
    case "UnionType":
      return t.members.map(formatType).join(" | ");
    case "FunctionType":
      return `(${t.params.map(formatType).join(", ")}) -> ${formatType(t.returnType)}`;
    case "ObjectType":
      return `{ ${t.fields.map((f) => `${f.name}${f.optional ? "?" : ""}: ${formatType(f.typeNode)}`).join(", ")} }`;
  }
}

function formatParams(params: Parameter[]): string {
  return params
    .map((p) => {
      let out = p.name;
      if (p.typeAnnotation) out += `: ${formatType(p.typeAnnotation)}`;
      if (p.defaultValue) out += ` = ${formatExpr(p.defaultValue)}`;
      return out;
    })
    .join(", ");
}

function formatBlock(block: BlockStmt, indent: number): string {
  if (block.statements.length === 0) return "{}";
  const inner = block.statements.map((s) => formatStmt(s, indent + 1)).join("\n");
  return `{\n${inner}\n${pad(indent)}}`;
}

function formatStmt(stmt: Stmt, indent: number): string {
  const p = pad(indent);
  switch (stmt.kind) {
    case "Import": {
      if (stmt.namespaceAlias) {
        return `${p}ambik ${stmt.namespaceAlias} daghi ${JSON.stringify(stmt.source)}`;
      }
      const specs = stmt.specifiers
        .map((s) => (s.imported === s.local ? s.imported : `${s.imported} sebagai ${s.local}`))
        .join(", ");
      return `${p}ambik { ${specs} } daghi ${JSON.stringify(stmt.source)}`;
    }
    case "Export":
      return `${p}bagikan ${formatStmt(stmt.declaration, 0)}`;
    case "TypeAlias":
      return `${p}jenis ${stmt.name} = ${formatType(stmt.typeNode)}`;
    case "VarDecl": {
      const kw = stmt.mutable ? "taghuk" : "tetap";
      const ann = stmt.typeAnnotation ? `: ${formatType(stmt.typeAnnotation)}` : "";
      const init = stmt.initializer ? ` = ${formatExpr(stmt.initializer)}` : "";
      return `${p}${kw} ${stmt.name}${ann}${init}`;
    }
    case "FuncDecl": {
      const asyncPrefix = stmt.isAsync ? "serentak " : "";
      const ret = stmt.returnType ? ` -> ${formatType(stmt.returnType)}` : "";
      return `${p}${asyncPrefix}buat ${stmt.name}(${formatParams(stmt.params)})${ret} ${formatBlock(stmt.body, indent)}`;
    }
    case "ClassDecl": {
      const waghis = stmt.superClass ? ` waghis ${stmt.superClass}` : "";
      const lines: string[] = [];
      for (const f of stmt.fields) {
        const kw = f.mutable ? "taghuk" : "tetap";
        const ann = f.typeAnnotation ? `: ${formatType(f.typeAnnotation)}` : "";
        const init = f.initializer ? ` = ${formatExpr(f.initializer)}` : "";
        lines.push(`${pad(indent + 1)}${kw} ${f.name}${ann}${init}`);
      }
      const allMethods = [...(stmt.constructorDecl ? [stmt.constructorDecl] : []), ...stmt.methods];
      for (const m of allMethods) {
        const asyncPrefix = m.isAsync ? "serentak " : "";
        const ret = m.returnType ? ` -> ${formatType(m.returnType)}` : "";
        lines.push(`${pad(indent + 1)}${asyncPrefix}buat ${m.name}(${formatParams(m.params)})${ret} ${formatBlock(m.body, indent + 1)}`);
      }
      if (lines.length === 0) return `${p}ghupo ${stmt.name}${waghis} {}`;
      return `${p}ghupo ${stmt.name}${waghis} {\n${lines.join("\n")}\n${p}}`;
    }
    case "Block":
      return `${p}${formatBlock(stmt, indent)}`;
    case "If": {
      let out = `${p}kalau ${formatExpr(stmt.condition)} ${formatBlock(stmt.consequent, indent)}`;
      if (stmt.alternate) {
        if (stmt.alternate.kind === "If") {
          out += ` lain ${formatStmt(stmt.alternate, indent).trimStart()}`;
        } else {
          out += ` lain ${formatBlock(stmt.alternate, indent)}`;
        }
      }
      return out;
    }
    case "Switch": {
      const lines: string[] = [];
      for (const c of stmt.cases) {
        lines.push(`${pad(indent + 1)}jikok ${c.values.map(formatExpr).join(", ")} ${formatBlock(c.body, indent + 1)}`);
      }
      if (stmt.defaultCase) {
        lines.push(`${pad(indent + 1)}bawaan ${formatBlock(stmt.defaultCase, indent + 1)}`);
      }
      return `${p}pilih ${formatExpr(stmt.discriminant)} {\n${lines.join("\n")}\n${p}}`;
    }
    case "While":
      return `${p}selamo ${formatExpr(stmt.condition)} ${formatBlock(stmt.body, indent)}`;
    case "ForIn": {
      const vars = stmt.valueVar ? `${stmt.keyVar}, ${stmt.valueVar}` : stmt.keyVar;
      return `${p}untok ${vars} dalam ${formatExpr(stmt.iterable)} ${formatBlock(stmt.body, indent)}`;
    }
    case "Return":
      return stmt.value ? `${p}balek ${formatExpr(stmt.value)}` : `${p}balek`;
    case "Break":
      return `${p}beghanti`;
    case "Continue":
      return `${p}lanjut`;
    case "Try": {
      let out = `${p}cubo ${formatBlock(stmt.tryBlock, indent)}`;
      if (stmt.catchBlock) {
        const param = stmt.catchParam ? ` (${stmt.catchParam})` : "";
        out += ` tangkap${param} ${formatBlock(stmt.catchBlock, indent)}`;
      }
      if (stmt.finallyBlock) {
        out += ` sudahnyo ${formatBlock(stmt.finallyBlock, indent)}`;
      }
      return out;
    }
    case "Throw":
      return stmt.mengapo
        ? `${p}campak ${formatExpr(stmt.value)} mengapo ${formatExpr(stmt.mengapo)}`
        : `${p}campak ${formatExpr(stmt.value)}`;
    case "ExprStmt":
      return `${p}${formatExpr(stmt.expression)}`;
  }
}

function formatExpr(expr: Expr): string {
  switch (expr.kind) {
    case "Literal":
      if (expr.rawType === "Kosong") return "kosong";
      if (expr.rawType === "Logika") return expr.value ? "betol" : "salah";
      if (expr.rawType === "Teks") return JSON.stringify(expr.value);
      return String(expr.value);
    case "Identifier":
      return expr.name;
    case "This":
      return "dighi";
    case "Super":
      return "induk";
    case "Template": {
      let out = "`";
      for (let i = 0; i < expr.quasis.length; i++) {
        out += expr.quasis[i].replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
        if (i < expr.expressions.length) {
          out += `\${${formatExpr(expr.expressions[i])}}`;
        }
      }
      return out + "`";
    }
    case "Array":
      return `[${expr.elements.map(formatExpr).join(", ")}]`;
    case "Map": {
      if (expr.entries.length === 0) return "{}";
      const items = expr.entries.map((e) => {
        if (e.computedKey) return `[${formatExpr(e.computedKey)}]: ${formatExpr(e.value)}`;
        const keyStr = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(e.key) ? e.key : JSON.stringify(e.key);
        return `${keyStr}: ${formatExpr(e.value)}`;
      });
      return `{ ${items.join(", ")} }`;
    }
    case "Unary":
      if (expr.operator === "tak" || expr.operator === "tunggu" || expr.operator === "kenapo") {
        return `${expr.operator} ${formatExpr(expr.operand)}`;
      }
      return `${expr.operator}${formatExpr(expr.operand)}`;
    case "Binary":
      return `${formatExpr(expr.left)} ${expr.operator} ${formatExpr(expr.right)}`;
    case "Logical":
      return `${formatExpr(expr.left)} ${expr.operator} ${formatExpr(expr.right)}`;
    case "Assign":
      return `${formatExpr(expr.target)} ${expr.operator} ${formatExpr(expr.value)}`;
    case "Call":
      return `${formatExpr(expr.callee)}(${expr.args.map(formatExpr).join(", ")})`;
    case "New":
      return `baghu ${expr.className}(${expr.args.map(formatExpr).join(", ")})`;
    case "Member":
      return `${formatExpr(expr.object)}${expr.optional ? "?." : "."}${expr.property}`;
    case "Index":
      return `${formatExpr(expr.object)}[${formatExpr(expr.index)}]`;
    case "Pipe":
      return `${formatExpr(expr.left)} |> ${formatExpr(expr.right)}`;
    case "Range":
      return `${formatExpr(expr.start)}${expr.inclusive ? "..=" : ".."}${formatExpr(expr.end)}`;
    case "Lambda": {
      const asyncPrefix = expr.isAsync ? "serentak " : "";
      const ret = expr.returnType ? ` -> ${formatType(expr.returnType)}` : "";
      const bodyStr = expr.body.kind === "Block" ? formatBlock(expr.body, 0) : formatExpr(expr.body);
      return `${asyncPrefix}(${formatParams(expr.params)})${ret} => ${bodyStr}`;
    }
  }
}
