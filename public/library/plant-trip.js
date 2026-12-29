// One bar across the four plant pages. It carries the plant you picked from page to page
// in the address (?taxon=), so a link you copy opens on the same plant.
(() => {
  "use strict";
  const page = location.pathname.split("/").pop() || "plant-metabolites.html";
  const stops = [
    ["plant-metabolites.html", "#tree", "Tree"],
    ["plant-compounds.html", "#gallery", "Molecule pictures"],
    ["plant-polyphenols.html", "#gallery", "Polyphenols"],
    ["plant-metabolomics.html", "", "Inside roots & leaves"],
    ["plant-metabolites.html", "#pathways", "How plants build them"],
    ["plant-metabolites.html", "#curated", "Checked evidence"],
  ];
  const bar = document.createElement("div");
  bar.className = "trip";
  bar.innerHTML = '<div class="trip-in" role="navigation" aria-label="Plant pages"></div>';
  const row = bar.firstChild;
  document.querySelector("body > nav").after(bar);
  const plain = (t) => (/^[A-Z][a-z]+ [a-z]+$/.test(t || "") ? t : "");
  let plant = plain(new URLSearchParams(location.search).get("taxon"));
  function draw() {
    row.replaceChildren();
    for (const [file, hash, label] of stops) {
      const a = document.createElement("a");
      a.className = "stop";
      a.textContent = label;
      const same = file === page;
      const q = plant && !same ? "?taxon=" + encodeURIComponent(plant) : "";
      a.href = same && hash ? hash : file + q + hash;
      if (same && (hash === "#tree" || page !== "plant-metabolites.html")) a.setAttribute("aria-current", "page");
      row.append(a);
    }
    if (plant) {
      const w = document.createElement("span");
      w.className = "with";
      w.append("Carrying " + plant + " ");
      const b = document.createElement("button");
      b.type = "button"; b.textContent = "×"; b.setAttribute("aria-label", "Stop carrying " + plant);
      b.onclick = () => { set(""); window.dispatchEvent(new CustomEvent("plant-clear")); };
      w.append(b);
      row.append(w);
    }
  }
  function set(t) {
    plant = plain(t);
    const u = new URL(location.href);
    plant ? u.searchParams.set("taxon", plant) : u.searchParams.delete("taxon");
    try { history.replaceState(null, "", u); } catch {}
    draw();
  }
  window.plantTrip = { set };
  draw();
  const here = row.querySelector("[aria-current]");
  if (here) row.scrollLeft = here.offsetLeft - 20;
  const pick = document.getElementById("taxon");
  if (pick) {
    pick.addEventListener("change", () => set(pick.value));
    document.addEventListener("click", (e) => { if (e.target.closest("#taxgrid,#clear")) setTimeout(() => set(pick.value)); });
    window.addEventListener("plant-clear", () => { pick.value = ""; pick.dispatchEvent(new Event("change")); });
  }
})();
