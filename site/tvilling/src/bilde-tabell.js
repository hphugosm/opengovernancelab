/* ---- The picture and the table under it move together. What is pressed in the picture is found again in the table: a thing that is a row is marked and brought into view,
   and a thing that is not a row (a ministry, a school, a hospital) leaves the rows that belong to it. The rest of the picture keeps what it shows, so this is
   not a filter: it holds for the picture it was made in, stands in words over the table and is taken away there. ---- */
let PK = null;
const pkNow = () => (PK && PK.a === A.id && PK.v === S.view ? PK : null),
  /* The rows the table shows now */
  tabRows = () => {
    const p = pkNow();
    return p?.ids ? vis.filter((r) => p.ids.has(r.id)) : vis;
  },
  rowOn = (r) => (pkNow()?.mark ? PK.mark === r.id : sel === r);
/* While the timeline plays, the table under a pointer stands still. A press is an answer the reader waits for, so it is drawn all the same. */
function drawRows() {
  table.id = "";
  table();
}
function pkOff() {
  if (!PK) return;
  PK = null;
  shown = 60;
  pills();
  drawRows();
}
/* `rows`: what belongs to the thing that was pressed. With none of them in the table, the table stays as it is. */
function pkSet(w, rows) {
  const has = new Set(vis),
    L = rows.filter((r) => has.has(r));
  if (!L.length || L.length === vis.length) return pkOff();
  PK = { a: A.id, v: S.view, w, ids: new Set(L.map((r) => r.id)) };
  shown = 60;
  pills();
  drawRows();
  $("rows").scrollTop = 0;
}
/* The row is marked, and the table is moved to it when it is out of sight. The page itself does not move. */
function seeRow(r, mark) {
  const p = pkNow();
  if (p?.ids && !p.ids.has(r.id)) pkOff();
  if (!mark && PK) delete PK.mark;
  if (mark) {
    PK = { ...(pkNow() || { a: A.id, v: S.view }), mark: r.id };
    if (!PK.ids) pills();
  }
  const i = tabRows().indexOf(r);
  if (i < 0) return;
  if (i >= shown) {
    shown = i + 20;
    drawRows();
  }
  const R = $("rows"),
    T = [...R.querySelectorAll("tbody tr")];
  T.forEach((t) => t.classList.toggle("on", t.dataset.id === (mark ? r.id : sel?.id)));
  const t = T[i],
    top = R.querySelector("thead")?.offsetHeight || 0;
  if (!t) return;
  const y = t.offsetTop - R.scrollTop;
  if (y < top || y + t.offsetHeight > R.clientHeight) R.scrollTop = Math.max(0, t.offsetTop - top - 4);
}
/* The row a window is about, when the surface has it */
function rowOf(q) {
  if (!q) return null;
  const at = A.rows.find((r) => r === q || (q.id != null && r.id === q.id));
  if (at) return at;
  const s = specOf(q);
  if (s.t === "row" || s.k == null) return null;
  return A.rows.find((r) => {
    const x = specOf(r);
    return x.t === s.t && x.k === s.k;
  });
}
/* What people use, as a school or a hospital: the laws that hold it up */
function rowsOfUse(v) {
  const L = new Set((HOLDS[v.id] || []).map((l) => "l" + l));
  return A.rows.filter((r) => {
    const q = specOf(r);
    return q.t === "law" && L.has(q.k);
  });
}
/* A press on the picture that does not choose a row by itself */
function pkFrom(r) {
  if (!r) return;
  if (r.dep != null && r.ghost && String(r.id).startsWith("st"))
    return pkSet(
      depName(r.dep).replace(/departementet$/, "dep."),
      A.rows.filter((x) => x.dep === r.dep),
    );
  const v = r.lag?.k === "folk" && FOLK?.s.find((q) => q.n === r.lag.name);
  if (v) return pkSet(v.n, rowsOfUse(v));
  const x = rowOf(r.win || (r.ghost ? null : r));
  if (x) seeRow(x, 1);
  else if (pkNow()?.ids) pkOff(); // it has no row here, and the rows of what was pressed before are not its own
}
