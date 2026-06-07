/**
 * Normalise un numéro de téléphone ivoirien (8 ou 10 chiffres, local ou international)
 * au format pivot international E.164 (+225XXXXXXXXXX)
 */
export const normalizeIvoryCoastPhone = (rawPhone: string): string => {
  // 1. Nettoyage des caractères non numériques (conserve le + initial s'il existe)
  let cleaned = rawPhone.replace(/[^\d+]/g, '');

  // 2. Si le numéro commence par +225 ou 225
  if (cleaned.startsWith('+225')) {
    cleaned = cleaned.substring(4);
  } else if (cleaned.startsWith('225') && cleaned.length > 8) {
    cleaned = cleaned.substring(3);
  }

  // Enlever tout 0 initial local (ex: 0707... ou 0544...)
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    cleaned = cleaned.substring(1);
  }

  // 3. Gestion de la conversion 8 chiffres ➔ 10 chiffres (sans le premier 0 de l'opérateur)
  if (cleaned.length === 8) {
    const prefix2 = cleaned.substring(0, 2);
    
    // Détermination de l'opérateur selon l'ancien préfixe de 8 chiffres
    const isOrange = ['07','08','09','47','48','49','67','68','69','77','78','79','87','88','89','97','98'].includes(prefix2);
    const isMtn = ['04','05','06','44','45','46','64','65','66','74','75','76','84','85','86','94','95','96','40','50','60','70','80','90'].includes(prefix2);
    const isMoov = ['01','02','03','41','42','43','61','62','63','71','72','73','81','82','83','91','92'].includes(prefix2);

    if (isOrange) {
      cleaned = '07' + cleaned; // Ajout préfixe Orange 10 chiffres
    } else if (isMtn) {
      cleaned = '05' + cleaned; // Ajout préfixe MTN 10 chiffres
    } else if (isMoov) {
      cleaned = '01' + cleaned; // Ajout préfixe Moov 10 chiffres
    }
  }

  // Si le numéro a maintenant 10 chiffres locaux (ex: 0747123456)
  if (cleaned.length === 10 && cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1); // Enlever le 0 pour le format international
  }

  // 4. Reconstruction du format E.164 international
  return `+225${cleaned}`;
};
