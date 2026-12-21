(() => {
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const source = params.get("from") === "santa" ? "santa" : "direct";

  let name = "";
  try { name = sessionStorage.getItem("santa_name") || ""; } catch {}
  if (name && source === "santa") $("hello").textContent = `${name}, Santa sent you.`;

  const form = $("wish-form"), msg = $("form-msg"), btn = $("wish-submit");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.textContent = "";
    const email = $("email").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      msg.textContent = "Please enter a valid email address.";
      $("email").focus();
      return;
    }
    if (!$("consent").checked) {
      msg.textContent = "Please tick the box to join.";
      return;
    }
    btn.disabled = true;
    btn.textContent = "Joining…";
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          luminary: $("luminary").value,
          consent: true,
          source,
          website: form.elements.website.value,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "save_failed");
      form.hidden = true;
      $("success").hidden = false;
    } catch (err) {
      msg.textContent = err.message === "invalid_email"
        ? "Please enter a valid email address."
        : "Sorry, we couldn't save that just now. Please try again in a moment.";
      btn.disabled = false;
      btn.textContent = "Join the wishlist";
    }
  });
})();
