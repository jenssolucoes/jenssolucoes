const form = document.getElementById("contact-form");
const submitButton = form.querySelector('[type="submit"]');
const formStatus = document.getElementById("form-status");
const fallback = document.getElementById("form-fallback");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  fallback.hidden = true;
  formStatus.textContent = "Enviando seu pedido…";
  submitButton.disabled = true;
  form.setAttribute("aria-busy", "true");

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new URLSearchParams(new FormData(form)),
      signal: AbortSignal.timeout(20000),
    });
    const data = await response.json();
    if (!response.ok || data.ok !== true) {
      if (response.status === 400 && data.message) {
        formStatus.textContent = data.message;
        return;
      }
      throw new Error("Pedido não confirmado");
    }

    form.reset();
    formStatus.textContent = data.message;
    form.dispatchEvent(new CustomEvent("form_submit_success", { bubbles: true }));
  } catch {
    formStatus.textContent = "Não foi possível confirmar o envio. Tente novamente ou use o WhatsApp.";
    fallback.hidden = false;
  } finally {
    submitButton.disabled = false;
    form.removeAttribute("aria-busy");
  }
});
