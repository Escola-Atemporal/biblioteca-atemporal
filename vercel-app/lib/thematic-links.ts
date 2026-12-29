// Published editions use the original URL to identify a reading. Resolve only
// exact matches after checking publication and access, without editing that edition.
const destinations = new Map<string, string>([
  [
    "https://dash.harvard.edu/entities/publication/13a7b031-0fdd-45ec-a7e0-2b80e2bc679f",
    "https://web.mit.edu/curhan/www/docs/Articles/15341_Readings/Leadership/Edmondson_1999_Psychological_safety.pdf",
  ],
  [
    "https://repositorio.enap.gov.br/jspui/bitstream/1/7659/1/Apostila%20Autoconhecimento%20e%20Motiva%C3%A7%C3%A3o.pdf",
    "https://repositorio.enap.gov.br/handle/1/7659",
  ],
  [
    "https://doi.org/10.1037/0033-2909.119.2.254",
    "https://mrbartonmaths.com/resourcesnew/8.%20Research/Marking%20and%20Feedback/The%20effects%20of%20feedback%20interventions.pdf",
  ],
  [
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC5234826/",
    "https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0169604",
  ],
  [
    "https://www.nature.com/articles/s44159-022-00081-9",
    "https://pmc-oa-opendata.s3.amazonaws.com/PMC9244574.1/PMC9244574.1.pdf",
  ],
  [
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC8397507/",
    "https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.629354/full",
  ],
  [
    "https://unesdoc.unesco.org/ark:/48223/pf0000381137_por",
    "https://www.consorciosthem.com/wp-content/uploads/2025/02/sthem-ia-17-unesco-recomendacoes-sobre-a-etica-da-ia-2021.pdf",
  ],
]);

export function thematicLink(url: string): string {
  return destinations.get(url) ?? url;
}
