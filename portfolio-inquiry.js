(() => {
  const SUPABASE_URL = "https://hdepnurbzytyktvnayve.supabase.co";
  const SUPABASE_KEY = "sb_publishable_G_H6xOe0tieN8cijkfafkg_nh1iXNMq";
  const parts = location.pathname.split("/").filter(Boolean);
  const portfolioIndex = parts.indexOf("portfolio");
  const siteSlug = portfolioIndex >= 0 ? (parts[portfolioIndex + 1] || "") : (parts[0] || "");
  if (!siteSlug) return;

  const selectionText = () => document.getElementById("studioInquirySelection")?.textContent?.trim() || "";
  const attach = (form, isBooking = false) => {
    if (!form) return;
    const submit = form.querySelector('button[type="submit"],button:not([type])');
    if (!submit) return;

    if (isBooking && !form.querySelector('[name="email"]')) {
      const field = document.createElement("div");
      field.className = "field";
      const label = document.createElement("label");
      label.htmlFor = "booking-email";
      label.textContent = "Email";
      const input = document.createElement("input");
      input.id = "booking-email";
      input.name = "email";
      input.type = "email";
      input.placeholder = "you@example.com";
      input.required = true;
      field.append(label, input);
      form.insertBefore(field, submit);
    }

    const originalLabel = submit.textContent.trim();
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.style.cssText = "font-size:13px;line-height:1.6;margin:8px 0 0";
    form.append(status);

    const honeypot = document.createElement("input");
    honeypot.type = "text";
    honeypot.name = "website";
    honeypot.autocomplete = "off";
    honeypot.tabIndex = -1;
    honeypot.setAttribute("aria-hidden", "true");
    honeypot.style.cssText = "position:absolute;left:-10000px;width:1px;height:1px;opacity:0";
    form.append(honeypot);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const value = (...keys) => {
        for (const key of keys) {
          const v = data.get(key);
          if (v != null && String(v).trim()) return String(v).trim();
        }
        return "";
      };
      const partyRaw = value("party", "guests", "people", "party_size");
      const party = partyRaw ? Number.parseInt(partyRaw, 10) : null;
      const selection = selectionText();
      const payload = {
        site_slug: siteSlug,
        name: value("name", "full_name"),
        email: value("email"),
        phone: value("phone"),
        selected_items: !isBooking && selection && !/no item selected|general enquiry/i.test(selection) ? selection : "",
        message: value("message", "details", "comment"),
        preferred_date: value("date", "preferred_date"),
        preferred_time: value("time", "preferred_time"),
        party_size: Number.isInteger(party) ? party : null,
        website: value("website")
      };

      submit.disabled = true;
      submit.textContent = "Sending…";
      status.style.color = "inherit";
      status.textContent = "Sending your request securely…";

      try {
        const response = await fetch(SUPABASE_URL + "/functions/v1/portfolio-inquiry", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY,
            "Authorization": "Bearer " + SUPABASE_KEY
          },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) throw new Error(result.error || "Could not send your request.");
        form.reset();
        if (result.notification === "sent") {
          status.style.color = "#9bd6ad";
          status.textContent = "Request saved and email notification sent successfully.";
        } else if (result.notification === "not_configured") {
          status.style.color = "#ffd38a";
          status.textContent = "Request saved, but email notifications are not configured yet.";
        } else {
          status.style.color = "#ffd38a";
          status.textContent = "Request saved, but the email notification could not be sent. Please use the contact details on the site.";
        }
        submit.textContent = "Sent ✓";
      } catch (error) {
        status.style.color = "#ffb1a8";
        status.textContent = error instanceof Error ? error.message : "Sending failed. Please try again.";
        submit.disabled = false;
        submit.textContent = originalLabel || "Send request";
      }
    }, true);
  };

  attach(document.getElementById("studioInquiryForm"));
  attach(document.getElementById("booking"), true);
})();