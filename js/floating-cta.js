/* Floating WhatsApp CTA — injected on every public page.
 * Brazilian retail customers default to WhatsApp for support/orders,
 * so this is the highest-leverage CTA on the site.
 *
 * Hidden on /admin.html and /admin-dashboard.html (ops UI, irrelevant).
 *
 * Phone: tries window.__WHATSAPP_NUMBER first (set per-page if you want
 * to override), otherwise uses the shop's primary number.
 */
(function () {
  var path = (window.location.pathname || "").toLowerCase();
  if (path.indexOf("admin") !== -1) return;

  var number = window.__WHATSAPP_NUMBER || "5519997848623"; // (19) 99784-8623
  var message = encodeURIComponent(
    "Olá! Tenho interesse em produtos do Lojão do Brás Campinas."
  );
  var href = "https://wa.me/" + number + "?text=" + message;

  var a = document.createElement("a");
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.setAttribute("aria-label", "Conversar no WhatsApp");
  a.style.cssText = [
    "position:fixed",
    "bottom:20px",
    "right:20px",
    "z-index:9999",
    "display:flex",
    "align-items:center",
    "gap:8px",
    "padding:12px 16px",
    "border-radius:999px",
    "background:#25D366",
    "color:#fff",
    "font-family:Montserrat,system-ui,sans-serif",
    "font-size:14px",
    "font-weight:600",
    "text-decoration:none",
    "box-shadow:0 8px 24px rgba(0,0,0,0.18)",
    "transition:transform .15s ease, background-color .15s ease",
    "padding-bottom:calc(12px + env(safe-area-inset-bottom))",
  ].join(";");

  a.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M20.52 3.48A11.93 11.93 0 0 0 12 0C5.37 0 0 5.37 0 12c0 2.12.55 4.18 1.6 6.01L0 24l6.16-1.61A11.95 11.95 0 0 0 12 24c6.63 0 12-5.37 12-12 0-3.2-1.25-6.21-3.48-8.52zM12 21.82a9.82 9.82 0 0 1-5-1.37l-.36-.22-3.66.96.98-3.56-.24-.37A9.82 9.82 0 1 1 21.82 12 9.83 9.83 0 0 1 12 21.82zm5.4-7.36c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.66.15-.2.3-.76.96-.93 1.16-.17.2-.34.22-.64.07-.3-.15-1.26-.46-2.4-1.48a9.04 9.04 0 0 1-1.67-2.08c-.17-.3 0-.46.13-.61.13-.13.3-.34.46-.51.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.66-1.59-.9-2.18-.24-.58-.48-.5-.66-.5h-.56c-.2 0-.5.07-.76.37-.27.3-1 1-1 2.43s1.02 2.82 1.16 3.02c.15.2 2.02 3.08 4.9 4.32 1.91.83 2.66.9 3.62.76.58-.09 1.78-.73 2.03-1.43.25-.7.25-1.31.17-1.43-.07-.13-.27-.2-.57-.35z"/>' +
    "</svg>" +
    '<span class="whatsapp-cta-label">WhatsApp</span>';

  a.addEventListener("mouseenter", function () {
    a.style.background = "#1ebe57";
    a.style.transform = "translateY(-1px)";
  });
  a.addEventListener("mouseleave", function () {
    a.style.background = "#25D366";
    a.style.transform = "translateY(0)";
  });

  // Hide label below 480px so it doesn't crowd the screen
  function syncLabel() {
    var lbl = a.querySelector(".whatsapp-cta-label");
    if (!lbl) return;
    lbl.style.display = window.innerWidth < 480 ? "none" : "inline";
  }
  syncLabel();
  window.addEventListener("resize", syncLabel);

  if (document.body) document.body.appendChild(a);
  else
    document.addEventListener("DOMContentLoaded", function () {
      document.body.appendChild(a);
    });
})();
