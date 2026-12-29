/* ---- What comes when it is opened. The journey is a third of the code of this page and few open it at once, so it is a file of its own (ogl_publish.portal.split): page.html
   says which parts, and the build writes their names here. LATER is empty where the page is joined whole: the part is here already. The name of a file holds a mark of what is
   in it, so a page that has stood open since before an update asks for a file that is gone, and says so. ---- */
const LATER = {};
const RSTYLE = [
  ["pyr", "Pyramiden"],
  ["rom", "Rommene"],
  ["sky", "Stjernene"],
  ["liv", "Livsreisen"],
];
let JOURNEY = false, // the part is here, with what it reads
  jAsked = null;
const isJourney = () => /^(reise|qol)$/.test(A?.views[S.view]?.[1] || "");
function fetchPart(name) {
  return Promise.all(
    (LATER[name] || []).map(
      (at) =>
        new Promise((done, lost) => {
          const e = at.endsWith(".css") ? el("link", { rel: "stylesheet", href: at }) : el("script", { src: at });
          e.addEventListener("load", done);
          e.addEventListener("error", () => {
            e.remove();
            lost(at);
          });
          document.head.append(e);
        }),
    ),
  );
}
/* The journey, with its data. Asked for once; after a fault it can be asked for again. */
function journey() {
  jAsked ||= fetchPart("reise")
    .then(() => readLife())
    .then(() => {
      if (LIFE && !surf("borgerreisen")) U.push(lifeSurface());
      JOURNEY = true;
    })
    .catch((e) => {
      jAsked = null;
      toast("Reisen kom ikke fram. Last siden på nytt.");
      throw e;
    });
  return jAsked;
}
/* A picture of the journey is chosen, and it is not here yet: it says so, and is drawn when it comes. When it does not come, the first picture of the surface stands there. */
function journeyWait() {
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.clearRect(0, 0, W, H);
  write("Henter reisen …", W / 2, H / 2, { al: "center", b: 1 });
  if (!jAsked)
    journey().then(paint, () => {
      S.view = Math.max(
        0,
        A.views.findIndex((v) => !/^(reise|qol)$/.test(v[1])),
      );
      paint();
    });
}
/* The way to the surface of the life events: its numbers are reckoned from the services, which are read with it. Something has to stand there meanwhile. */
async function lifeGate() {
  if (!A) open("tvillingen");
  await journey()
    .then(() => graph())
    .catch(() => {});
}
