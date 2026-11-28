import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { FaArrowLeft, FaExternalLinkAlt, FaGithub, FaTimes } from "react-icons/fa";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import AllProjects from "../assests/projects.json";

gsap.registerPlugin(ScrollTrigger);
const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';
const BOOK = "(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";
const large = (src) => src.replace("w=800", "w=1600");
const Foil = motion.h1;
const Sheet = motion.div;
const Spine = motion.li;
const PlateImage = motion.img;

function useBook() {
  return useSyncExternalStore(
    (notify) => { const mq = window.matchMedia(BOOK); mq.addEventListener("change", notify); return () => mq.removeEventListener("change", notify); },
    () => window.matchMedia(BOOK).matches,
    () => false
  );
}

function Page({ title, folio, left, children }) {
  return (
    <div className="h-full w-full [container-type:inline-size] bg-[#FFFFFF] text-[#111111]" style={{ fontFamily: SERIF }}>
      <div className="relative flex h-full w-full flex-col p-[9cqw]">
        {left && title && <p className="mb-[4cqw] truncate text-[length:clamp(10px,2.6cqw,13px)] italic text-[#6B6B6B]">{title}</p>}
        <div className="min-h-0 flex-1">{children}</div>
        {folio && <span className={`absolute bottom-[4cqw] text-[length:clamp(10px,2.4cqw,12px)] text-[#6B6B6B] ${left ? "left-[9cqw]" : "right-[9cqw]"}`}>{folio}</span>}
      </div>
    </div>
  );
}

function Cover({ project }) {
  const book = useBook();
  return (
    <div className="h-full w-full [container-type:inline-size]">
      <div className="flex h-full w-full flex-col justify-between bg-[#DC2626] text-[#F7F7F5]" style={{ fontFamily: SERIF, backgroundImage: "repeating-linear-gradient(45deg, rgba(17,17,17,0.05) 0 1px, transparent 1px 5px)", boxShadow: "inset 0 0 0 2cqw #DC2626, inset 0 0 0 2.4cqw rgba(247,247,245,0.35)" }}>
        <div className="p-[9cqw]">
          <Foil initial={book ? { backgroundPosition: "100% 0%" } : false} animate={{ backgroundPosition: "0% 0%" }} transition={{ delay: 0.7, duration: 1.4, ease: "easeInOut" }} className="bg-clip-text text-[length:11cqw] leading-none break-words font-normal text-transparent" style={{ backgroundImage: "linear-gradient(110deg,#F7F7F5 40%,#FFD9D9 50%,#F7F7F5 60%)", backgroundSize: "250% 100%" }}>{project.title}</Foil>
          {project.category && <p className="mt-[6cqw] text-[length:clamp(12px,3cqw,18px)] italic">{project.category}</p>}
        </div>
        <p className="p-[9cqw] text-[length:clamp(10px,2.4cqw,12px)] italic opacity-70">A monograph</p>
      </div>
    </div>
  );
}

function buildFaces(project, next) {
  const faces = [];
  const add = (section, node, folio) => faces.push({ section, node, folio });
  const title = project.title;
  add("Cover", <Cover project={project} />, null);
  add("Frontispiece", <Page title={title} folio={2}><div className="h-full w-full bg-[#E4E2DD]">{project.thumbnail ? <img src={large(project.thumbnail)} alt={title} loading="lazy" className="h-full w-full object-cover" /> : null}</div></Page>, 2);
  const titleRows = [["role", project.role], ["type", project.type], ["category", project.category]].filter(([, value]) => value);
  add("Title", <Page title={title} folio={3}><div className="flex h-full flex-col justify-center"><h2 className="text-[length:8cqw] leading-tight">{title}</h2>{titleRows.length > 0 && <dl className="mt-[8cqw] text-[length:clamp(12px,3cqw,15px)]">{titleRows.map(([label, value]) => <div key={label} className="flex gap-[3cqw]"><dt className="italic text-[#6B6B6B]">{label}</dt><dd>{value}</dd></div>)}</dl>}{filterLinks(project.links).length > 0 && <div className="mt-[8cqw] flex flex-wrap gap-[3cqw] text-[length:clamp(12px,3cqw,15px)]">{filterLinks(project.links).map(([label, href]) => <a key={label} href={href} target="_blank" rel="noreferrer" className="underline decoration-[#DC2626] underline-offset-4 focus:outline focus:outline-2 focus:outline-[#DC2626]">{label === "Read the code" ? <FaGithub className="mr-2 inline" /> : <FaExternalLinkAlt className="mr-2 inline" />}{label}</a>)}</div>}</div></Page>, 3);
  if (project.description) {
    const long = project.description.length > 320;
    add("About", <Page title={title} folio={4} left><p className={`${long ? "text-[length:clamp(12px,3cqw,15px)]" : "text-[length:clamp(12px,3.6cqw,18px)]"} leading-relaxed first-letter:float-left first-letter:mr-2 first-letter:text-[3.6em] first-letter:leading-[0.9] first-letter:text-[#DC2626]`}>{project.description}</p></Page>, 4);
  }
  const features = Array.isArray(project.ui_features) ? project.ui_features : [];
  for (let i = 0; i < features.length; i += 4) {
    const folio = faces.length + 1;
    add("Features", <Page title={title} folio={folio} left={folio % 2 === 0}><ul className="space-y-[4cqw] text-[length:clamp(12px,3.6cqw,18px)] leading-relaxed">{features.slice(i, i + 4).map((feature, index) => <li key={index} className="flex gap-[2cqw]"><span className="text-[#DC2626]">❧</span><span>{feature}</span></li>)}</ul></Page>, folio);
  }
  const images = Array.isArray(project.images) ? project.images : [];
  images.forEach((src, index) => {
    const folio = faces.length + 1;
    add("Gallery", <Page title={title} folio={folio} left={folio % 2 === 0}><button type="button" data-plate={src} aria-label={`Enlarge plate ${index + 1}`} className="block h-full w-full bg-[#FFFFFF] p-[4cqw] focus:outline focus:outline-2 focus:outline-[#DC2626]"><span className="block aspect-[4/3] w-full"><img src={large(src)} alt={`${title} plate ${index + 1}`} loading="lazy" className="h-full w-full object-cover" /></span></button></Page>, folio);
  });
  const groups = techGroups(project.tech);
  if (groups.length) {
    const folio = faces.length + 1;
    add("Stack", <Page title={title} folio={folio} left={folio % 2 === 0}><div className="space-y-[4cqw] text-[length:clamp(12px,3.6cqw,18px)] leading-relaxed">{groups.map(([label, items]) => <p key={label}><span className="italic">{label}.</span> {items.join(", ")}.</p>)}</div></Page>, folio);
  }
  const lastFolio = faces.length + 1;
  add("Last", <Page title={title} folio={lastFolio} left={lastFolio % 2 === 0}><div className="flex h-full flex-col justify-between"><p className="italic text-[#6B6B6B]">The end.</p>{next && <Link to={`/project/${next.id}`} className="text-[length:6cqw] leading-tight focus:outline focus:outline-2 focus:outline-[#DC2626]">{next.title}</Link>}</div></Page>, lastFolio);
  if (faces.length % 2 === 0) faces.splice(faces.length - 1, 0, { section: "Blank", node: <div className="h-full w-full bg-[#E4E2DD]" />, folio: null });
  return faces;
}

function filterLinks(links) {
  return [["Visit the live site", links?.live], ["Read the code", links?.github]].filter(([, href]) => href);
}

function techGroups(tech) {
  return [["Frontend", tech?.frontend], ["Backend", tech?.backend], ["Services", tech?.services]].filter(([, items]) => Array.isArray(items) && items.length > 0);
}

function Plate({ plate, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    if (!plate) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    const onDismiss = () => onClose();
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onDismiss, { passive: true });
    window.addEventListener("touchmove", onDismiss, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onDismiss);
      window.removeEventListener("touchmove", onDismiss);
      plate.opener?.focus({ preventScroll: true });
    };
  }, [plate, onClose]);
  if (!plate) return null;
  return createPortal(
    <AnimatePresence>
      <Sheet key="plate" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-[200] flex items-center justify-center bg-[#111111]/95 p-6">
        <PlateImage src={large(plate.src)} alt="Enlarged plate" initial={{ x: plate.x, y: plate.y, scale: plate.scale, rotate: 0 }} animate={{ x: 0, y: 0, scale: 1, rotate: -1.5 }} exit={{ x: plate.x, y: plate.y, scale: plate.scale, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 28 }} className="w-[min(86vw,1000px)] max-h-[82vh] object-contain" onClick={(event) => event.stopPropagation()} />
        <button ref={closeRef} type="button" aria-label="Close plate" onClick={onClose} className="absolute right-6 top-6 text-[#F7F7F5] focus:outline focus:outline-2 focus:outline-[#DC2626]"><FaTimes /></button>
      </Sheet>
    </AnimatePresence>,
    document.body
  );
}

function Shelf({ projects, current }) {
  const rowRef = useRef(null);
  useEffect(() => {
    const row = rowRef.current;
    const active = row?.querySelector('[aria-current="page"]');
    if (row && active) row.scrollLeft = active.offsetLeft - row.clientWidth / 2 + active.clientWidth / 2;
  }, [current]);
  const colors = ["#DC2626", "#111111", "#E4E2DD"];
  return (
    <section className="bg-[#111111] px-4 py-12 text-[#F7F7F5]" style={{ fontFamily: SERIF }}>
      <p className="mb-5 text-[length:clamp(16px,2vw,22px)] italic">The shelf</p>
      <ul ref={rowRef} className="flex gap-3 overflow-x-auto border-b-4 border-[#DC2626] pb-4">
        {projects.map((item, index) => {
          const bg = colors[index % colors.length];
          return (
            <Spine key={item.id} whileHover={{ y: -18 }} transition={{ type: "spring", stiffness: 380, damping: 24 }} className="shrink-0 list-none">
              <Link to={`/project/${item.id}`} aria-current={item.id === current ? "page" : undefined} style={{ writingMode: "vertical-rl", height: 180 + Math.min(item.title.length, 28) * 3, width: 34 + Math.min(item.title.length, 20), backgroundColor: bg, color: bg === "#E4E2DD" ? "#111111" : "#F7F7F5" }} className={`block truncate rounded-sm px-1 text-xs focus:outline focus:outline-2 focus:outline-[#DC2626] ${item.id === current ? "-translate-y-4" : ""}`}>{item.title}</Link>
            </Spine>
          );
        })}
      </ul>
    </section>
  );
}

function ProjectView({ id }) {
  const book = useBook();
  const [spread, setSpread] = useState(0);
  const [plate, setPlate] = useState(null);
  const project = AllProjects.find((item) => item.id === id);
  const next = project ? AllProjects[(AllProjects.findIndex((item) => item.id === id) + 1) % AllProjects.length] : null;
  const faces = project ? buildFaces(project, next) : [];
  const turns = Math.max(0, (faces.length - 1) / 2);
  const root = useRef(null);
  const stage = useRef(null);
  const trigger = useRef(null);
  const closePlate = useCallback(() => setPlate(null), []);
  const openPlate = (event) => {
    const opener = event.target.closest("[data-plate]");
    if (!opener) return;
    const rect = opener.getBoundingClientRect();
    setPlate({ src: opener.dataset.plate, opener, x: rect.left + rect.width / 2 - window.innerWidth / 2, y: rect.top + rect.height / 2 - window.innerHeight / 2, scale: rect.width / Math.min(window.innerWidth * 0.86, 1000) });
  };
  const turnTo = useCallback((target) => {
    const st = trigger.current;
    if (!st) return;
    const step = Math.max(0, Math.min(turns, target)) / turns;
    window.scrollTo({ top: st.start + (st.end - st.start) * step, behavior: "smooth" });
  }, [turns]);

  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, [id]);
  useLayoutEffect(() => {
    if (!book || !project || turns < 1) return;
    const ctx = gsap.context((self) => {
      const q = self.selector;
      const step = turns > 8 ? 0.7 : 0.9;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: stage.current, start: "top top", end: () => `+=${turns * window.innerHeight * step}`, pin: true, scrub: 0.6, invalidateOnRefresh: true,
          snap: { snapTo: 1 / turns, inertia: false, directional: false, duration: { min: 0.2, max: 0.6 }, ease: "power2.inOut" },
          onUpdate: (st) => setSpread(Math.round(st.progress * turns)),
        },
      });
      tl.fromTo(q("[data-book]"), { xPercent: -25 }, { xPercent: 0, duration: 1 }, 0);
      q("[data-leaf]").forEach((leaf, i) => {
        tl.to(leaf, { rotationY: -180, duration: 1, ease: "power1.inOut" }, i)
          .set(leaf, { zIndex: i + 1 }, i + 0.5)
          .fromTo(leaf.querySelectorAll("[data-shade]"), { opacity: 0 }, { opacity: 1, duration: 0.5, repeat: 1, yoyo: true }, i);
      });
      trigger.current = tl.scrollTrigger;
    }, root);
    return () => { ctx.revert(); trigger.current = null; };
  }, [book, turns, project]);
  useEffect(() => {
    if (!root.current) return;
    root.current.querySelectorAll("[data-face]").forEach((element, index) => { element.inert = book && index !== spread * 2 && index !== spread * 2 - 1; });
  }, [book, spread]);
  useEffect(() => {
    if (!book || plate) return;
    const onKey = (event) => {
      const rect = stage.current?.getBoundingClientRect();
      if (!trigger.current || !rect || rect.bottom < 100 || rect.top > window.innerHeight - 100) return;
      if (event.key === "ArrowRight") { event.preventDefault(); turnTo(spread + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); turnTo(spread - 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [book, plate, spread, turnTo]);

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#F7F7F5] text-[#111111]" style={{ fontFamily: SERIF }}>
        <h2 className="text-3xl">Project not found</h2>
        <Link to="/recent-work" className="rounded-sm bg-[#DC2626] px-8 py-3 text-[#F7F7F5] focus:outline focus:outline-2 focus:outline-[#DC2626]">Back to recent-work</Link>
      </div>
    );
  }

  const tabs = ["Cover", "About", "Features", "Gallery", "Stack"].filter((section) => faces.some((face) => face.section === section)).map((section) => ({ section, spread: Math.ceil(faces.findIndex((face) => face.section === section) / 2) }));
  const activeTab = [...tabs].reverse().find((tab) => tab.spread <= spread)?.section;
  const base = faces[faces.length - 1];
  return (
    <div ref={root} onClick={openPlate} className="overflow-x-clip bg-[#F7F7F5] text-[#111111]">
      {book ? (
        <div>
          <div>
            <section ref={stage} className="relative flex h-[100svh] flex-col items-center justify-center pt-24">
              <Link to="/recent-work" className="absolute left-6 top-24 z-50 text-xs focus:outline focus:outline-2 focus:outline-[#DC2626]"><FaArrowLeft className="mr-2 inline" />Back to recent-work</Link>
              <Sheet initial={{ opacity: 0, y: 60, rotateX: 18 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} style={{ width: "min(92vw, calc((100svh - 11rem) * 1.5))", aspectRatio: "3 / 2", perspective: 2400, transformPerspective: 1600 }} className="relative">
                <div data-book className="relative h-full w-full">
                  {Array.from({ length: turns }, (_, index) => (
                    <div key={index} data-leaf className="absolute left-1/2 top-0 h-full w-1/2 origin-left [transform-style:preserve-3d]" style={{ zIndex: turns - index }}>
                      <div data-face className="absolute inset-0 overflow-hidden [backface-visibility:hidden] [-webkit-backface-visibility:hidden]">{faces[2 * index].node}<div data-shade className="pointer-events-none absolute inset-0 bg-gradient-to-l from-transparent to-[#111111]/40 opacity-0" /></div>
                      <div data-face className="absolute inset-0 overflow-hidden [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [transform:rotateY(180deg)]">{faces[2 * index + 1].node}<div data-shade className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent to-[#111111]/40 opacity-0" /></div>
                    </div>
                  ))}
                  <div data-face className="absolute right-0 top-0 h-full w-1/2 bg-[#FFFFFF]" style={{ zIndex: 0, boxShadow: "-2px 0 0 #E4E2DD, -4px 0 0 #FFFFFF" }}>{base.node}</div>
                </div>
              </Sheet>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs">
                {tabs.map((tab) => <button key={tab.section} type="button" aria-current={activeTab === tab.section ? "true" : undefined} onClick={() => turnTo(tab.spread)} className={`border-b-2 pb-1 focus:outline focus:outline-2 focus:outline-[#DC2626] ${activeTab === tab.section ? "border-[#DC2626] text-[#111111]" : "border-transparent text-[#6B6B6B]"}`}>{tab.section}</button>)}
                <span className="text-[#6B6B6B]">Spread {spread} of {turns}</span>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-md space-y-6 px-4 pb-16 pt-24">
          <Link to="/recent-work" className="inline-block text-xs focus:outline focus:outline-2 focus:outline-[#DC2626]"><FaArrowLeft className="mr-2 inline" />Back to recent-work</Link>
          {faces.filter((face) => face.section !== "Blank").map((face, index) => (
            <Sheet key={`${String(book)}-${index}`} initial={{ rotateX: -14, opacity: 0 }} whileInView={{ rotateX: 0, opacity: 1 }} viewport={{ once: true, amount: 0.2 }} style={{ transformOrigin: "top" }} className={`relative mx-auto w-full ${["About", "Features", "Stack"].includes(face.section) ? "min-h-[70svh]" : "aspect-[3/4]"}`}>
              <div data-face className="absolute inset-0 overflow-hidden border border-[#E4E2DD]">{face.node}</div>
            </Sheet>
          ))}
        </div>
      )}
      <Shelf projects={AllProjects} current={id} />
      <Plate plate={plate} onClose={closePlate} />
    </div>
  );
}

export default function Project() {
  const { id } = useParams();
  return <MotionConfig reducedMotion="user"><ProjectView key={id} id={id} /></MotionConfig>;
}
