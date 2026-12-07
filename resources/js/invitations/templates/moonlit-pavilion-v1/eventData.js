export const eventTypes = ["event", "nikah", "walima", "reception"];
export function eventRun(sections, id, ordered = true) {
  if (!ordered) {
    const all = sections.filter((s) => eventTypes.includes(s.type));
    return all[0]?.id === id ? all : [];
  }
  const start = sections.findIndex((s) => s.id === id);
  if (start < 0 || start > 0 && eventTypes.includes(sections[start - 1].type)) return [];
  const result = [];
  for (let i = start; i < sections.length && eventTypes.includes(sections[i].type); i++) result.push(sections[i]);
  return result;
}
export function directions(payload, place) {
  const raw = payload.map_url;
  if (typeof raw === "string" && raw) {
    try {
      const url = new URL(raw);
      if (url.protocol === "https:" && !url.username && !url.password && !url.port && (["maps.google.com", "maps.app.goo.gl"].includes(url.hostname) || ["google.com", "www.google.com"].includes(url.hostname) && /^\/maps(?:\/|$)/.test(url.pathname))) return url.href;
    } catch {
    }
  }
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(place);
}
export function mapEmbed(payload, place) {
  let query = place;
  try {
    const url = new URL(directions(payload, place));
    const pin = url.pathname.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    query = pin ? `${pin[1]},${pin[2]}` : url.searchParams.get("q") || url.searchParams.get("query") || place;
  } catch {
  }
  return "https://maps.google.com/maps?q=" + encodeURIComponent(query) + "&output=embed";
}
