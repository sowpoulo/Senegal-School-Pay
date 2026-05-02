import { format } from "date-fns";
import { fr } from "date-fns/locale";

export function formatCFA(amount: number) {
  return new Intl.NumberFormat("fr-SN", {
    style: "currency",
    currency: "XOF",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount).replace("XOF", "FCFA");
}

export function formatDate(dateStr: string | null | undefined, dateFormat = "dd MMM yyyy") {
  if (!dateStr) return "-";
  try {
    return format(new Date(dateStr), dateFormat, { locale: fr });
  } catch (e) {
    return dateStr;
  }
}
