import { Brand } from "@/components/brand";
import { Chalk, ChalkEdge, Eraser, Float, Notebook, Ruler, StockCard } from "./supplies";

// Rolls along the bottom of the board: the kinds of thing the store sells.
const SHELF = ["Ballpens", "Pad paper", "Crayons", "Bond paper", "Notebooks", "Vellum board", "Markers", "Folders", "Glue", "Rulers"];

function ShelfList() {
  return (
    <ul className="flex shrink-0">
      {SHELF.map((name) => (
        <li key={name} className="flex items-center gap-5 pr-5">
          {name}
          <svg viewBox="0 0 12 12" className="size-2.5 fill-current opacity-60">
            <path d="M6 0l1.6 4.4L12 6 7.6 7.6 6 12 4.4 7.6 0 6l4.4-1.6Z" />
          </svg>
        </li>
      ))}
    </ul>
  );
}

/**
 * The chalkboard half of the sign-in page: the store's name, what the app is
 * for, and school supplies floating over chalk drawings. On a phone it is a
 * band across the top with fewer things on it.
 */
export function Board() {
  return (
    <div className="relative isolate flex flex-col justify-between gap-8 overflow-hidden bg-linear-160 from-[#255646] via-board to-board-deep px-6 pt-6 pb-12 text-white lg:rounded-l-[2rem] lg:px-11 lg:pt-10 lg:pb-22">
      <ChalkEdge />

      {/* Where the duster has been: two faint smears, lighter than the board. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_38%_at_68%_30%,rgb(255_255_255/0.07),transparent_70%),radial-gradient(48%_30%_at_18%_72%,rgb(255_255_255/0.05),transparent_70%)]" />

      <div aria-hidden className="absolute inset-0 -z-10">
        <Float className="top-[27%] right-[27%] w-9 text-[#f6d264]/90 lg:top-[55%] lg:right-auto lg:left-[5%] lg:w-13" turn={12} depth={8} delay={0.1} pace={6}>
          <Chalk drawing="star" />
        </Float>
        <Float className="top-[55%] right-[4%] hidden w-24 text-[#f0a9a9]/70 lg:block" turn={9} depth={7} delay={0.9} pace={8.5}>
          <Chalk drawing="setSquare" />
        </Float>

        <Float className="top-[30%] left-[9%] hidden w-44 lg:block" turn={-5} depth={20} delay={0.25} pace={8}>
          <StockCard />
        </Float>
        <Float className="top-[20%] right-[6%] w-16 lg:top-[31%] lg:right-[12%] lg:w-28" turn={9} depth={30} delay={0.45} pace={7}>
          <Notebook />
        </Float>
        <Float className="top-[57%] left-[22%] hidden w-64 lg:block" turn={-9} depth={14} delay={0.65} pace={9}>
          <Ruler />
        </Float>
        <Float className="top-[52%] right-[30%] w-11 lg:top-[17%] lg:right-auto lg:left-[12%] lg:w-20" turn={-18} depth={24} delay={0.85} pace={6.5}>
          <Eraser />
        </Float>
      </div>

      <Brand detail="Inventory" onDark />

      <p className="font-heading text-[1.5rem] leading-[1.1] font-bold tracking-tight lg:text-[clamp(1.9rem,2.9vw,2.4rem)] lg:leading-[1.08]">
        What came in.
        <br />
        What went out.
        <br />
        What’s still on the shelf.
      </p>

      <div aria-hidden className="absolute inset-x-0 bottom-0 hidden overflow-hidden bg-[#0f2620] py-2.5 font-heading text-sm font-bold text-pencil lg:block">
        <div className="signin-ribbon-track">
          <ShelfList />
          <ShelfList />
        </div>
      </div>
    </div>
  );
}
