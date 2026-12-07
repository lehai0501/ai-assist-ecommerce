export type ProductSource = {id: string; title: string; url: string; text: string; retrievedAt: string; kind?: "router_search"};
export type ShopExample = {id: string; name: string; description: string; details: string};
export type ProductResearch = {sources: ProductSource[]; examples: ShopExample[]; warnings: string[]};
