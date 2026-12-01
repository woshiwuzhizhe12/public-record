/** Local avatar files. Licenses are recorded in public/portraits/ATTRIBUTION.md. */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const portraits: Record<string, string> = {
  "elon-musk": `${base}/portraits/elon-musk.jpg`,
  "jensen-huang": `${base}/portraits/jensen-huang.jpg`,
  "joe-rogan": `${base}/portraits/joe-rogan.jpg`,
  "steve-jobs": `${base}/portraits/steve-jobs.jpg`,
  "lisa-su": `${base}/portraits/lisa-su.jpg`,
  "zhang-yiming": `${base}/portraits/zhang-yiming.jpg`,
  "naval-ravikant": `${base}/portraits/naval-ravikant.jpg`,
  "charlie-munger": `${base}/portraits/charlie-munger.jpg`,
  "warren-buffett": `${base}/portraits/warren-buffett.jpg`,
  "lex-fridman": `${base}/portraits/lex-fridman.jpg`,
  "justin-sun": `${base}/portraits/justin-sun.jpg`,
  "peter-thiel": `${base}/portraits/peter-thiel.jpg`,
};

