"use client";

import { useRouter } from "next/navigation";
import { DetailLayout, HubTitle } from "@/components/brain/DetailLayout";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import books from "@/data/books.json";
import styles from "./books.module.css";

type Book = (typeof books)[number];
// Reading first, then liked (recent finishes first), unrated, unfinished.
// Keep list order within groups where no reading dates are available.
const filters = [
  ["all", "All"],
  ["reading", "Reading"],
  ["liked", "Liked"],
  ["read", "Read"],
  ["unfinished", "Didn't finish"],
] as const;

const defaults = { status: "all", genre: "", query: "" };
const genres = [...new Set(books.flatMap(book => book.genres))].sort();

function arrange(selection: Book[], capacity: number, compact: boolean) {
  const rows: { book: Book; center: number; thickness: number }[][] = [];
  let remaining = 0;
  for (const book of selection) {
    // Compress the range on phones so even slim books stay easy to tap.
    const thickness = compact ? (book.pages + 480) / 1200 : (book.pages + 160) / 560;
    if (remaining < thickness) {
      rows.push([]);
      remaining = capacity;
    }
    rows[rows.length - 1].push({ book, center: capacity - remaining + thickness / 2, thickness });
    remaining -= thickness;
  }
  return rows;
}

const marks = [
  <path key="star" d="M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1Z" />,
  <path key="leaf" d="M4 19C2 7 11 3 21 3C21 14 17 21 7 20L18 6Z" />,
  <path key="arch" fillRule="evenodd" d="M2 21V11a10 10 0 1 1 20 0v10H2Zm2-2h3v-8a5 5 0 0 1 10 0v8h3v-8a8 8 0 0 0-16 0Zm5 0h6v-8a3 3 0 0 0-6 0Z" />,
  <path key="diamond" fillRule="evenodd" d="M12 0 22 12 12 24 2 12Zm0 5-5 7 5 7 5-7Z" />,
  <path key="book" d="M2 4q6 0 9 4v13q-3-4-9-4ZM22 4q-6 0-9 4v13q3-4 9-4Z" />,
];

// Keep lettering and jacket details attached to the book when filtering.
function Spine({ book, index }: { book: Book; index: number }) {
  const title = book.title.split(":")[0];
  const author = book.author.split(" & ")[0];
  const style = index % 7;
  const caps = [0, 1, 3, 6].includes(style);
  const stacked = title.length > 17 || book.pages >= 480 || style === 1;
  const name = stacked ? book.author : author.split(" ").at(-1)!;
  const length = Math.min(stacked ? 209 : 141, title.length * (caps ? 15 : 12));
  return (
    <span className={styles.spine} data-jacket={book.cover} data-type={style}>
      <svg className={styles.lettering} viewBox="0 0 56 260" preserveAspectRatio="none">
        <g transform="translate(56 0) rotate(90)" textAnchor="middle" fill="currentColor">
          <text
            x={stacked ? 119 : 89} y={stacked ? 30 : 35}
            fontSize={stacked ? 19 : 22}
            textLength={length} lengthAdjust="spacingAndGlyphs"
          >
            {caps ? title.toUpperCase() : title}
          </text>
          <text
            className={styles.author}
            x={stacked ? 119 : 195} y={stacked ? 44 : 32}
            textLength={Math.min(stacked ? 182 : 56, name.length * 8)}
            lengthAdjust="spacingAndGlyphs"
          >
            {name.toUpperCase()}
          </text>
        </g>
      </svg>
      <svg className={styles.mark} viewBox="0 0 24 24" fill="currentColor">
        {marks[index % marks.length]}
      </svg>
      {book.status === "reading" && <span className={styles.ribbon} />}
    </span>
  );
}

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

export default function Bookshelf() {
  const router = useRouter();
  const [criteria, setCriteria] = useState(defaults);
  const { status, genre, query } = criteria;
  const [active, setActive] = useState<Book | null>(null);

  const shelves = useRef<HTMLDivElement>(null);
  const [{ capacity, compact }, setLayout] = useState({ capacity: 16, compact: false });

  // The sidebar moves above the books on narrow screens.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const compact = window.matchMedia("(max-width: 900px)").matches;
      const width = entry.contentRect.width;
      if (!width) return;
      // Fractional capacity keeps mobile spines the same size across phone widths.
      setLayout({ compact, capacity: compact ? width / 54 : Math.round(width / 66) });
    });
    observer.observe(shelves.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const search = normalize(query);
  const matches = books.filter(book =>
    (!genre || book.genres.includes(genre)) &&
    normalize(book.title + book.author).includes(search)
  );
  const statuses = filters
    .filter(([id]) => id !== "reading" || books.some((book) => book.status === "reading"))
    .map(([id, label]) => ({
      id, label,
      count: id === "all" ? matches.length : matches.filter(book => book.status === id).length,
    }));
  const selection = status === "all" ? matches : matches.filter(book => book.status === status);
  const filtered = !!query || !!genre || status !== "all";

  function updateFilters(changes: Partial<typeof defaults>) {
    setCriteria(current => ({ ...current, ...changes }));
    setActive(null);
    shelves.current?.parentElement?.scrollIntoView({ block: "start" });
  }

  function reset() {
    updateFilters(defaults);
  }

  return (
    <DetailLayout
      hubId="books"
      hubLabel="Bookshelf"
      hubRegion="Hippocampus"
      onBack={() => router.push("/")}
    >
      <main
        className={styles.library}
        onPointerDown={event => {
          if (!(event.target as Element).closest("button")) setActive(null);
        }}
      >
        <aside className={styles.sidebar} aria-label="Book filters">
          <HubTitle
            eyebrow={filtered ? selection.length + " of " + books.length + " books" : books.length + " books"}
            headline="Bookshelf."
          />
          <label className={styles.search}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="8" cy="8" r="6" /><path d="m13 13 5 5" />
            </svg>
            <input
              type="search" placeholder="search books" aria-label="Search by title or author"
              value={query} onChange={event => updateFilters({ query: event.target.value })}
            />
          </label>
          <label className={styles.dropdown}>
            <select aria-label="Genre" value={genre} onChange={event => updateFilters({ genre: event.target.value })}>
              <option value="">All genres</option>
              {genres.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className={styles.dropdown + " " + styles.mobileStatus}>
            <select aria-label="Reading status" value={status} onChange={event => updateFilters({ status: event.target.value })}>
              {statuses.map(({ id, label, count }) => (
                <option key={id} value={id}>{id === "all" ? "All statuses" : label} ({count})</option>
              ))}
            </select>
          </label>
          <div className={styles.statuses} role="group" aria-label="Reading status">
            {statuses.map(({ id, label, count }) => (
              <button key={id} aria-pressed={id === status} onClick={() => updateFilters({ status: id })}>
                {label}<span>{count}</span>
              </button>
            ))}
          </div>
          {filtered && <button className={styles.reset} onClick={reset}>clear filters</button>}
        </aside>
        <div ref={shelves} className={styles.shelves} style={{ "--capacity": capacity } as CSSProperties}>
          {arrange(selection, capacity, compact).map((row, r) => (
            <div className={styles.row} key={r}>
              {row.map(({ book, center, thickness }) => {
                const i = books.indexOf(book);
                const pulled = active === book;
                const statusLabel = filters.find(([id]) => id === book.status)?.[1];
                return (
                  <button
                    key={book.cover} className={styles.book}
                    aria-label={book.title + " by " + book.author + ", " + statusLabel}
                    aria-pressed={pulled}
                    style={{
                      "--thickness": thickness,
                      "--center-units": center,
                      "--aspect": book.cover === "pillsbury-best-of-the-bake-off-desserts" ? .89 : .66,
                      "--height": 4.1 + ((i * 23 + book.pages) % 8) / 10,
                      "--cloth": book.cloth,
                      "--ink": book.ink,
                    } as CSSProperties}
                    onPointerEnter={event => {
                      if (event.pointerType === "mouse") setActive(book);
                    }}
                    onPointerLeave={event => {
                      if (event.pointerType === "mouse") setActive(null);
                    }}
                    onFocus={event => {
                      if (event.currentTarget.matches(":focus-visible")) setActive(book);
                    }}
                    onBlur={() => setActive(null)}
                    onClick={() => setActive(pulled ? null : book)}
                  >
                    <span className={styles.binding} aria-hidden="true">
                      <Spine book={book} index={i} />
                      <span className={styles.cover}>
                        <Image src={"/books/" + book.cover + ".webp"} fill unoptimized alt="" />
                      </span>
                    </span>
                  </button>
                );
              })}
              {active && row.some(slot => slot.book === active) && (
                <div className={styles.caption}>
                  <em>{active.title}</em> · {active.author}
                  <span>{filters.find(([id]) => id === active.status)?.[1]}</span>
                </div>
              )}
            </div>
          ))}
          {!selection.length && (
            <p className={styles.empty}>
              No matching books. <button onClick={reset}>Show all</button>
            </p>
          )}
        </div>
      </main>
    </DetailLayout>
  );
}
