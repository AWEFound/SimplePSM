export const fmtTime = (d: string | Date) =>
  new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
export const fmtDateTime = (d: string | Date) =>
  new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
export const fmtDate = (d: string | Date) =>
  new Date(d).toLocaleDateString([], { dateStyle: "medium" });
export const monthKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
