// Consulta SÓ LEITURA de vendas na e.Rede, usando as credenciais do servidor.
// Não imprime PV, token nem dados do cartão. Uso, no console do serviço:
//   node scripts/consulta-rede.mjs SB00020 SB00021
const env = process.env.REDE_ENV === "production" ? "production" : "sandbox";
const URLS = {
  sandbox: {
    token: ["https://rl7-sandbox-api.useredecloud.com.br/oauth2/token"],
    api: "https://sandbox-erede.useredecloud.com.br/v2/transactions",
  },
  production: {
    token: ["https://api.userede.com.br/redelabs/oauth2/token", "https://api.userede.com.br/erede/oauth2/token"],
    api: "https://api.userede.com.br/erede/v2/transactions",
  },
};
const tokenUrls = process.env.REDE_TOKEN_URL ? [process.env.REDE_TOKEN_URL] : URLS[env].token;
const api = process.env.REDE_API_URL || URLS[env].api;
const { REDE_PV: pv, REDE_TOKEN: secret } = process.env;
const refs = process.argv.slice(2);
if (!pv || !secret) { console.error("REDE_PV/REDE_TOKEN não configurados neste serviço."); process.exit(1); }
if (!refs.length) { console.error("Informe as referências, ex.: node scripts/consulta-rede.mjs SB00020"); process.exit(1); }

console.log(`Ambiente: ${env} (${new URL(api).host})\n`);
const basic = Buffer.from(`${pv}:${secret}`).toString("base64");
let access = "";
for (const url of tokenUrls) {
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const d = await r.json().catch(() => ({}));
  if (d.access_token) { access = d.access_token; break; }
}
if (!access) { console.error("A Rede recusou a autenticação com as credenciais deste serviço."); process.exit(1); }

const brl = (c) => (Number(c || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
for (const ref of refs) {
  const r = await fetch(`${api}?reference=${encodeURIComponent(ref)}`, {
    headers: { Authorization: `Bearer ${access}`, Accept: "application/json" },
  });
  const b = await r.json().catch(() => ({}));
  if (r.status === 404) { console.log(`${ref}: NÃO encontrada na Rede (HTTP 404)\n`); continue; }
  const a = b.authorization || b;
  const c = b.capture || {};
  console.log(`${ref}: HTTP ${r.status}`);
  console.log(`  status na Rede:  ${a.status || "-"}  (código ${a.returnCode ?? "-"} — ${a.returnMessage || ""})`);
  console.log(`  valor/parcelas:  ${brl(a.amount)} em ${a.installments || 1}x`);
  console.log(`  autorizada em:   ${a.dateTime || "-"}`);
  console.log(`  capturada:       ${c.dateTime ? `sim, em ${c.dateTime} (${brl(c.amount)})` : "NÃO consta captura"}`);
  console.log(`  TID / NSU:       ${a.tid || "-"} / ${a.nsu || "-"}`);
  console.log(`  PV da venda = PV configurado no site: ${a.affiliation ? (String(a.affiliation) === String(pv) ? "sim" : "NÃO") : "-"}\n`);
}
