import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getSupabase } from "./supabase-server";
import { payableAmount } from "./pricing";

const ONE_HOUR = 3600;
export const DEFAULT_CITY_NAME = "Bangalore";
export const CACHE_TAGS = ["products", "pricing", "partners", "cities"] as const;

export type Product = {
  productId: string;
  title: string;
  description: string;
  logo: string | null;
  image: string | null;
  duration: string;
  gst: number;
  tnc: string;
  priority: number | null;
  mrpPrice: number;
  sellingPrice: number;
  cityIds: string[] | null;
  inclPmEntities: string[] | null;
  exclPmEntities: string[] | null;
  partnerName: string;
  categoryName: string;
  successMsg: string;
};

export type PricedProduct = Product & {
  cityMrp: number;
  citySelling: number;
  payable: number;
};

export type City = { id: string; name: string; programCount: number };
export type Partner = { id: string; name: string; logo: string };

type PriceRow = {
  productId: string;
  cityIds: string[];
  mrp: number;
  selling: number;
};

function idList(value: unknown): string[] | null {
  if (value === null || value === undefined) return null;
  const ids = String(value)
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return ids.length > 0 ? ids : null;
}

function num(value: unknown, fallback = 0) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function str(value: unknown) {
  return value === null || value === undefined ? "" : String(value);
}

function fail(table: string, message: string): never {
  throw new Error(`Supabase ${table} query failed: ${message}`);
}

const loadProducts = unstable_cache(
  async (): Promise<Product[]> => {
    const { data, error } = await getSupabase()
      .from("healthverse_products")
      .select(
        "productId, title, description, logo, productimage, duration, gst, tnc, priority, MRPPrice, SellingPrice, CityList, ExclPMEntity, InclPMEntity, partnerName, categoryName, successMsg",
      )
      .eq("active", true);
    if (error) fail("healthverse_products", error.message);

    const products = (data ?? []).map((row): Product => {
      const priority = row.priority === null ? NaN : Number(row.priority);
      return {
        productId: str(row.productId),
        title: str(row.title),
        description: str(row.description),
        logo: row.logo ? str(row.logo) : null,
        image: row.productimage ? str(row.productimage) : null,
        duration: str(row.duration),
        gst: num(row.gst),
        tnc: str(row.tnc),
        priority: Number.isFinite(priority) ? priority : null,
        mrpPrice: num(row.MRPPrice),
        sellingPrice: num(row.SellingPrice),
        cityIds: idList(row.CityList),
        inclPmEntities: idList(row.InclPMEntity),
        exclPmEntities: idList(row.ExclPMEntity),
        partnerName: str(row.partnerName),
        categoryName: str(row.categoryName),
        successMsg: str(row.successMsg),
      };
    });

    return products.sort((a, b) => {
      if (a.priority === null && b.priority === null) return 0;
      if (a.priority === null) return 1;
      if (b.priority === null) return -1;
      return a.priority - b.priority;
    });
  },
  ["healthverse-products"],
  { revalidate: ONE_HOUR, tags: ["products"] },
);

const loadPricing = unstable_cache(
  async (): Promise<PriceRow[]> => {
    const { data, error } = await getSupabase()
      .from("healthverse_differential_pricings")
      .select("productID, CityId, MRPprice, SellingPrice");
    if (error) fail("healthverse_differential_pricings", error.message);
    return (data ?? []).map((row) => ({
      productId: str(row.productID),
      cityIds: idList(row.CityId) ?? [],
      mrp: num(row.MRPprice, NaN),
      selling: num(row.SellingPrice, NaN),
    }));
  },
  ["healthverse-pricing"],
  { revalidate: ONE_HOUR, tags: ["pricing"] },
);

const loadCityRows = unstable_cache(
  async (): Promise<{ id: string; name: string }[]> => {
    const { data, error } = await getSupabase()
      .from("healthverse_city_data")
      .select("CityId, CityName");
    if (error) fail("healthverse_city_data", error.message);
    return (data ?? [])
      .map((row) => ({ id: str(row.CityId), name: str(row.CityName).trim() }))
      .filter((city) => city.id && city.name);
  },
  ["healthverse-cities"],
  { revalidate: ONE_HOUR, tags: ["cities"] },
);

const loadPartners = unstable_cache(
  async (): Promise<Partner[]> => {
    const { data, error } = await getSupabase()
      .from("Healthverse_Partner_Data")
      .select("partnerID, partnerName, partnerLogo")
      .eq("active", "yes")
      .not("partnerLogo", "is", null)
      .order("partnerID", { ascending: true });
    if (error) fail("Healthverse_Partner_Data", error.message);
    return (data ?? [])
      .map((row) => ({
        id: str(row.partnerID),
        name: str(row.partnerName),
        logo: str(row.partnerLogo),
      }))
      .filter((partner) => partner.logo);
  },
  ["healthverse-partners"],
  { revalidate: ONE_HOUR, tags: ["partners"] },
);

const getProducts = cache(loadProducts);
const getPricing = cache(loadPricing);
const getCityRows = cache(loadCityRows);

function availableInCity(product: Product, cityId: string) {
  return !product.cityIds || product.cityIds.includes(cityId);
}

function visibleToEntity(product: Product, pmEntityId: string | null | undefined) {
  if (product.inclPmEntities) {
    if (!pmEntityId || !product.inclPmEntities.includes(pmEntityId)) return false;
  }
  if (product.exclPmEntities && pmEntityId) {
    if (product.exclPmEntities.includes(pmEntityId)) return false;
  }
  return true;
}

function priceFor(product: Product, cityId: string, pricing: PriceRow[]) {
  const row = pricing.find(
    (p) => p.productId === product.productId && p.cityIds.includes(cityId),
  );
  const mrp = row && Number.isFinite(row.mrp) ? row.mrp : product.mrpPrice;
  const selling =
    row && Number.isFinite(row.selling) ? row.selling : product.sellingPrice;
  return { mrp, selling };
}

function withPrice(product: Product, cityId: string, pricing: PriceRow[]): PricedProduct {
  const { mrp, selling } = priceFor(product, cityId, pricing);
  return {
    ...product,
    cityMrp: mrp,
    citySelling: selling,
    payable: payableAmount(selling, product.gst),
  };
}

export const getHealthverseCities = cache(async (): Promise<City[]> => {
  const [rows, products] = await Promise.all([getCityRows(), getProducts()]);
  return rows
    .map((city) => ({
      ...city,
      programCount: products.filter((p) => availableInCity(p, city.id)).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
});

/** Resolves the `hv_city` cookie value to a city, falling back to Bangalore. */
export async function resolveCity(cityId: string | undefined): Promise<City | null> {
  const cities = await getHealthverseCities();
  return (
    (cityId && cities.find((city) => city.id === cityId)) ||
    cities.find((city) => city.name.toLowerCase() === DEFAULT_CITY_NAME.toLowerCase()) ||
    cities[0] ||
    null
  );
}

export const getHealthversePartners = cache(() => loadPartners());

export const getAllHealthverseProducts = cache(
  async (cityId: string, pmEntityId: string | null | undefined): Promise<PricedProduct[]> => {
    const [products, pricing] = await Promise.all([getProducts(), getPricing()]);
    return products
      .filter((p) => availableInCity(p, cityId) && visibleToEntity(p, pmEntityId))
      .map((p) => withPrice(p, cityId, pricing));
  },
);

/** Featured list: the first four by priority. */
export async function getHealthverseProducts(
  cityId: string,
  pmEntityId: string | null | undefined,
) {
  return (await getAllHealthverseProducts(cityId, pmEntityId)).slice(0, 4);
}

export async function getHealthverseProductById(productId: string) {
  const products = await getProducts();
  return products.find((p) => p.productId === productId) ?? null;
}

export async function getProductPricesByCity(productId: string, cityId: string) {
  const [product, pricing] = await Promise.all([
    getHealthverseProductById(productId),
    getPricing(),
  ]);
  if (!product) return null;
  return priceFor(product, cityId, pricing);
}

export async function getPayableAmountForCity(productId: string, cityId: string) {
  const [product, pricing] = await Promise.all([
    getHealthverseProductById(productId),
    getPricing(),
  ]);
  if (!product) return null;
  return withPrice(product, cityId, pricing).payable;
}

export async function isProductAvailableInCity(
  productId: string,
  cityId: string,
  pmEntityId: string | null | undefined,
) {
  const product = await getHealthverseProductById(productId);
  return Boolean(
    product && availableInCity(product, cityId) && visibleToEntity(product, pmEntityId),
  );
}

export function isProductVisible(product: Product, pmEntityId: string | null | undefined) {
  return visibleToEntity(product, pmEntityId);
}

export async function getPricedProduct(productId: string, cityId: string) {
  const [product, pricing] = await Promise.all([
    getHealthverseProductById(productId),
    getPricing(),
  ]);
  return product ? withPrice(product, cityId, pricing) : null;
}

export async function getProductOrderDetails(productId: string, cityId: string) {
  const priced = await getPricedProduct(productId, cityId);
  if (!priced) return null;
  const cities = await getHealthverseCities();
  return {
    productId: priced.productId,
    title: priced.title,
    duration: priced.duration,
    partnerName: priced.partnerName,
    mrpPrice: priced.cityMrp,
    payable: priced.payable,
    successMsg: priced.successMsg,
    cityName: cities.find((c) => c.id === cityId)?.name ?? "",
  };
}
