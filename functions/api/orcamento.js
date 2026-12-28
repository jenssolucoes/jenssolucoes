// Cloudflare Pages: configure CLOUDFLARE_ACCOUNT_ID and the EMAIL_API_TOKEN secret.
// Verify the sending domain and the JENS destination in Cloudflare Email Service.
const recipient = "jenssolucoes@gmail.com";
const services = new Map([
  ["eletrica", "Elétrica"],
  ["hidraulica", "Hidráulica"],
  ["reformas", "Reformas e Reparos"],
  ["seguranca", "Segurança Eletrônica"],
  ["automacao", "Automação Residencial"],
  ["outro", "Outro"],
]);

export async function onRequest({ request, env }) {
  function reply(status, message) {
    const html = request.headers.get("Accept")?.includes("text/html");
    // Only static messages are returned here. Never include submitted data.
    const body = html
      ? '<!doctype html><html lang="pt-BR"><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<title>Orçamento | JENS Soluções</title><p>' + message +
        '</p><a href="/contato/">Voltar ao contato</a></html>'
      : JSON.stringify({ ok: status === 200, message });
    return new Response(body, {
      status,
      headers: {
        "Content-Type": (html ? "text/html" : "application/json") + "; charset=utf-8",
        "Cache-Control": "no-store",
        ...(status === 405 ? { Allow: "POST" } : {}),
      },
    });
  }

  if (request.method !== "POST") return reply(405, "Use o formulário de contato.");
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return reply(403, "Envie o pedido pelo site da JENS.");
  }
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
    return reply(415, "Formato de envio inválido.");
  }
  const maxSize = 32768;
  if (Number(request.headers.get("Content-Length")) > maxSize) {
    return reply(413, "Reduza o tamanho da mensagem.");
  }
  const raw = await request.text();
  if (raw.length > maxSize) return reply(413, "Reduza o tamanho da mensagem.");
  const fields = new URLSearchParams(raw);
  const read = key => (fields.get(key) || "").trim();
  const name = read("nome");
  const phone = read("telefone");
  const email = read("email");
  const service = services.get(read("servico"));
  const message = read("mensagem");
  if (
    read("website") || name.length < 2 || name.length > 100 || /[\r\n]/.test(name) ||
    phone.length > 24 || !/^(?:\+?55\s*)?\(?\d{2}\)?[\s.-]*(?:\d\s*)?\d{4}[\s.-]*\d{4}$/.test(phone) ||
    /[\r\n]/.test(phone) || email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
    !service || !message || message.length > 2000
  ) {
    return reply(400, "Confira os dados, incluindo o DDD do telefone e a mensagem.");
  }

  const unavailable = "Não foi possível confirmar o envio. Tente novamente ou use o WhatsApp.";
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.EMAIL_API_TOKEN) return reply(503, unavailable);

  const text = [
    "Nome: " + name,
    "Telefone: " + phone,
    "E-mail: " + (email || "Não informado"),
    "Serviço: " + service,
    "",
    message,
  ].join("\n");

  try {
    const url = "https://api.cloudflare.com/client/v4/accounts/" +
      env.CLOUDFLARE_ACCOUNT_ID + "/email/sending/send";
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.EMAIL_API_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM || "orcamentos@jenssolucoes.com.br",
        to: recipient,
        subject: "Pedido de orçamento pelo site — " + service,
        text,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return reply(502, unavailable);
    const { success, result } = await response.json();
    if (!success || !(result?.delivered?.includes(recipient) || result?.queued?.includes(recipient))) {
      return reply(502, unavailable);
    }
    return reply(200, "Pedido de orçamento enviado. A JENS entrará em contato com você.");
  } catch {
    return reply(502, unavailable);
  }
}
