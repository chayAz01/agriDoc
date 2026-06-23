import dns from "node:dns";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Domaines connus pour lesquels la résolution MX échoue parfois par lenteur réseau
// mais qu'on sait être valides — évite de bloquer des emails légitimes en cas de souci DNS transitoire.
const TRUSTED_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "yahoo.fr",
  "outlook.com",
  "hotmail.com",
  "hotmail.fr",
  "icloud.com",
  "live.com",
  "protonmail.com",
]);

function resolveMx(domain) {
  return new Promise((resolve) => {
    dns.resolveMx(domain, (err, addresses) => {
      if (err || !addresses || addresses.length === 0) {
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
}

/**
 * Vérifie qu'un email a un format valide ET que son domaine possède
 * un enregistrement MX (donc peut recevoir des emails). Ne vérifie pas
 * que la boîte mail précise existe (ça demanderait un vrai envoi de
 * confirmation), mais bloque déjà efficacement les domaines inventés.
 */
export async function isEmailDomainValid(email) {
  if (!EMAIL_REGEX.test(email)) {
    return { valid: false, reason: "FORMAT_INVALID" };
  }

  const domain = email.split("@")[1]?.toLowerCase().trim();
  if (!domain) {
    return { valid: false, reason: "FORMAT_INVALID" };
  }

  if (TRUSTED_DOMAINS.has(domain)) {
    return { valid: true };
  }

  const hasMx = await resolveMx(domain);
  if (!hasMx) {
    return { valid: false, reason: "DOMAIN_NOT_FOUND" };
  }

  return { valid: true };
}
