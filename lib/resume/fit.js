// Browser only: keeps as many project skills as fit on the heading line. The
// order is the person's own, so the ones listed first stay.
const PX_PER_MM = 96 / 25.4;
const SIZE = "14px"; // 10.5pt

export function fitTech(name, skills, right) {
  const sheet = document.querySelector(".resume-sheet");
  if (!sheet) return skills;
  const context = document.createElement("canvas").getContext("2d");
  const family = getComputedStyle(sheet).fontFamily;
  const width = (text, style = "") => {
    context.font = `${style} ${SIZE} ${family}`;
    return context.measureText(text).width;
  };
  // Page width, less the indent, the links and a little slack.
  const room = 186 * PX_PER_MM - 12 - (right ? width(right) + 16 : 0) - 4;
  const used = width(name.replaceAll("**", ""), "bold") + width(" | ");

  let count = skills.length;
  while (count && used + width(skills.slice(0, count).join(", "), "italic") > room) count--;
  return skills.slice(0, count);
}
