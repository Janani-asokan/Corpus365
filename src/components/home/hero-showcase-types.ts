/** A marketplace listing as shown in the home page hero. */
export interface ShowcaseApp {
  name: string;
  publisher: string;
  category: string;
  price: string | null;
  logoUrl: string | null;
  monogram: string;
}
