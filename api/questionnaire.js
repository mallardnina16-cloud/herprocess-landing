// Reçoit le questionnaire de /decouverte.html :
// 1. enregistre les réponses dans Supabase (table discovery_responses)
// 2. envoie un email récapitulatif à Nina via Resend
//
// Variables d'environnement à ajouter dans Vercel → projet herprocess-landing → Settings → Environment Variables :
//   SUPABASE_SERVICE_ROLE_KEY — la même que dans le projet Processlab (Supabase → Settings → API → service_role)
//   RESEND_API_KEY            — la même que dans le projet Processlab

const SUPABASE_URL = "https://wetjzebxuyefzvulujxl.supabase.co";
const COACH_EMAIL = "mallardnina16@gmail.com";

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").map((x) => x.slice(0, 200)).slice(0, 10) : []);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  // Champ piège invisible : rempli uniquement par les robots.
  if (str(body.website, 200)) return res.status(200).json({ ok: true });

  const row = {
    first_name: str(body.first_name, 80),
    phone: str(body.phone, 30),
    priorities: list(body.priorities),
    priorities_other: str(body.priorities_other, 300),
    tried: list(body.tried),
    tried_other: str(body.tried_other, 300),
    tried_details: str(body.tried_details, 2000),
    needs: list(body.needs),
    start_when: str(body.start_when, 200),
    source: str(body.source, 100),
    source_other: str(body.source_other, 300),
    message: str(body.message, 2000),
  };
  if (!row.first_name || !row.priorities.length) {
    return res.status(400).json({ error: "Prénom et priorité requis" });
  }
  if (!/^[+0-9 .\-()]{9,30}$/.test(row.phone) || row.phone.replace(/\D/g, "").length < 9) {
    return res.status(400).json({ error: "Numéro de téléphone requis" });
  }

  const results = { saved: false, emailed: false };

  try {
    const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
    const headers = { apikey: key, "content-type": "application/json", prefer: "return=minimal" };
    // Ancienne clé service_role (JWT « eyJ… ») : aussi dans Authorization.
    // Nouvelle clé secrète (« sb_secret_… ») : uniquement dans apikey.
    if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/discovery_responses`, {
      method: "POST",
      headers,
      body: JSON.stringify(row),
    });
    results.saved = r.ok;
    if (!r.ok) {
      const t = await r.text();
      console.error("Supabase", r.status, t);
      results.supabase_status = r.status;
      try { results.supabase_code = JSON.parse(t).code || null; } catch { /* ignore */ }
    }
  } catch (e) {
    console.error("Supabase", e);
  }

  const line = (label, value) =>
    value && (!Array.isArray(value) || value.length)
      ? `<p style="margin:0 0 14px"><strong>${esc(label)}</strong><br>${Array.isArray(value) ? value.map(esc).join("<br>") : esc(value).replace(/\n/g, "<br>")}</p>`
      : "";
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#211B1B;line-height:1.5">
    <h2 style="color:#8A1019;margin:0 0 16px">Nouveau questionnaire : ${esc(row.first_name)}</h2>
    <p style="margin:0 0 14px"><strong>Téléphone</strong><br><a href="tel:${esc(row.phone.replace(/[^+0-9]/g, ""))}" style="color:#8A1019">${esc(row.phone)}</a></p>
    ${line("Priorités", row.priorities)}${line("Autre priorité", row.priorities_other)}
    ${line("Déjà essayé", row.tried)}${line("Autre chose essayée", row.tried_other)}${line("Ce qui a aidé ou manqué", row.tried_details)}
    ${line("Besoins", row.needs)}${line("Quand commencer", row.start_when)}${line("M'a connue par", row.source)}${line("Précision", row.source_other)}${line("Message", row.message)}
    <p style="color:#6B5A52;font-size:13px;margin-top:20px">Elle va maintenant choisir son créneau sur Calendly. Retrouve toutes les demandes dans ton espace coach, page « Demandes ».</p>
  </div>`;

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${(process.env.RESEND_API_KEY || "").trim()}` },
      body: JSON.stringify({
        from: "Her Process <onboarding@resend.dev>",
        to: [COACH_EMAIL],
        subject: `Questionnaire découverte : ${row.first_name}`,
        html,
      }),
    });
    results.emailed = r.ok;
    if (!r.ok) console.error("Resend", r.status, await r.text());
  } catch (e) {
    console.error("Resend", e);
  }

  return res.status(results.saved || results.emailed ? 200 : 502).json(results);
};
