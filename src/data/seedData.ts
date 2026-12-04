import { LocalShopSpot, PizzaCategory } from '../types/pizzahub';

export const PIZZA_CATEGORIES: {
  name: PizzaCategory;
  shortDesc: string;
  itemCountLabel: string;
}[] = [
  {
    name: 'Classic Pizzas',
    shortDesc: 'San Marzano tomato, fresh mozzarella & hand-stretched thin crust.',
    itemCountLabel: 'Timeless favorites',
  },
  {
    name: 'Vegetarian Pizzas',
    shortDesc: 'Charred garden vegetables, wild arugula & aged parmesan.',
    itemCountLabel: 'Garden fresh',
  },
  {
    name: 'Meat Lovers',
    shortDesc: 'Beef pepperoni, smoky chicken sausage & slow-roasted meats.',
    itemCountLabel: 'Bold & savory',
  },
  {
    name: 'Specialty / Gourmet Pizzas',
    shortDesc: 'White truffle pies, smoky BBQ chicken & artisan cheeses.',
    itemCountLabel: 'Chef signatures',
  },
  {
    name: 'Sides & Appetizers',
    shortDesc: 'Wood-fired garlic parmesan knots, dips & warm breadsticks.',
    itemCountLabel: 'Fresh sides',
  },
  {
    name: 'Beverages & Desserts',
    shortDesc: 'Sweet ricotta bites, honey puffs & sparkling citrus craft sodas.',
    itemCountLabel: 'Sweet & cold',
  },
];

export const LOCATIONS_LIST = [
  'Dhanmondi, Dhaka',
  'Banani, Dhaka',
  'Uttara, Dhaka',
  'Gulshan, Dhaka',
  'GEC Circle, Chattogram',
  'Zindabazar, Sylhet',
];

export const LOCAL_SHOP_SPOTS: LocalShopSpot[] = [
  {
    id: 'dhanmondi-dhaka',
    area: 'Dhanmondi',
    city: 'Dhanmondi, Dhaka',
    shopName: 'Dhaka Woodfire Co.',
    address: 'House 42, Road 9/A, Dhanmondi, Dhaka 1209',
    hoursWeek: 'Sun–Thu 11:00am – 10:30pm',
    hoursWeekend: 'Fri–Sat 11:00am – 11:30pm',
    phone: '+880 1711-224488',
    deliveryEta: '20–30 mins',
    mapLabel: 'Dhanmondi 9/A Hub',
  },
  {
    id: 'banani-dhaka',
    area: 'Banani',
    city: 'Banani, Dhaka',
    shopName: 'Banani Crust Kitchen',
    address: 'Plot 74, Road 11, Block F, Banani, Dhaka 1213',
    hoursWeek: 'Sun–Thu 11:30am – 11:00pm',
    hoursWeekend: 'Fri–Sat 11:30am – 12:00am',
    phone: '+880 1819-335577',
    deliveryEta: '20–28 mins',
    mapLabel: 'Banani Road 11',
  },
  {
    id: 'uttara-dhaka',
    area: 'Uttara',
    city: 'Uttara, Dhaka',
    shopName: 'Uttara Stone Oven',
    address: 'Sector 7, Sonargaon Janapath Road, Uttara, Dhaka 1230',
    hoursWeek: 'Sun–Thu 11:00am – 10:30pm',
    hoursWeekend: 'Fri–Sat 11:00am – 11:30pm',
    phone: '+880 1912-667799',
    deliveryEta: '25–35 mins',
    mapLabel: 'Uttara Sector 7',
  },
  {
    id: 'gec-chattogram',
    area: 'Chattogram',
    city: 'GEC Circle, Chattogram',
    shopName: 'Chattogram Bakehouse',
    address: 'CDA Avenue, GEC Circle, Chattogram 4000',
    hoursWeek: 'Sun–Thu 11:30am – 10:30pm',
    hoursWeekend: 'Fri–Sat 11:30am – 11:30pm',
    phone: '+880 1755-889900',
    deliveryEta: '24–32 mins',
    mapLabel: 'GEC Circle Plaza',
  },
];

import heroMargheritaImg from '../assets/images/hero_artisan_pizza_1795961490227.jpg';
import blancoOverheadImg from '../assets/images/pizza_overhead_blanco_1796319561821.jpg';
import pepperoniOverheadImg from '../assets/images/pizza_overhead_pepperoni_1796319561945.jpg';
import tuscanyOverheadImg from '../assets/images/pizza_overhead_tuscany_1796319563196.jpg';
import bbqOverheadImg from '../assets/images/pizza_overhead_bbq_1796319564475.jpg';
import beefFeastOverheadImg from '../assets/images/pizza_overhead_beef_feast_1796319611505.jpg';
import truffleOverheadImg from '../assets/images/pizza_overhead_truffle_1796319612871.jpg';
import cheeseOverheadImg from '../assets/images/pizza_overhead_cheese_1796319614081.jpg';
import blancoImg from '../assets/images/pizza_the_blanco_1795961491086.jpg';
import meatLoversImg from '../assets/images/pizza_meat_lovers_1795961492458.jpg';
import tuscanyVeggieImg from '../assets/images/pizza_tuscany_veggie_1795961492344.jpg';
import bbqChickenImg from '../assets/images/pizza_bbq_chicken_1795962873164.jpg';
import chicagoCrustImg from '../assets/images/pizza_chicago_crust_1795962874060.jpg';
import sidesKnotsImg from '../assets/images/pizza_sides_knots_1795961492966.jpg';
import ovenEditorialImg from '../assets/images/editorial_pizzeria_oven_1795961494082.jpg';
import bikeMascotImg from '../assets/images/delivery_bike_mascot.png';
import cycleMascotImg from '../assets/images/delivery_cycle_mascot.png';

// Bundled Local Photography & Mascot Assets
export const IMG_HERO_MARGHERITA = heroMargheritaImg;
export const IMG_OVERHEAD_BLANCO = blancoOverheadImg;
export const IMG_OVERHEAD_PEPPERONI = pepperoniOverheadImg;
export const IMG_OVERHEAD_TUSCANY = tuscanyOverheadImg;
export const IMG_OVERHEAD_BBQ = bbqOverheadImg;
export const IMG_OVERHEAD_BEEF_FEAST = beefFeastOverheadImg;
export const IMG_OVERHEAD_TRUFFLE = truffleOverheadImg;
export const IMG_OVERHEAD_CHEESE = cheeseOverheadImg;
export const IMG_BLANCO = blancoImg;
export const IMG_MEAT_LOVERS = meatLoversImg;
export const IMG_TUSCANY_VEGGIE = tuscanyVeggieImg;
export const IMG_BBQ_CHICKEN = bbqChickenImg;
export const IMG_CHICAGO_CRUST = chicagoCrustImg;
export const IMG_SIDES_KNOTS = sidesKnotsImg;
export const IMG_OVEN_EDITORIAL = ovenEditorialImg;
export const IMG_PIZZA_BIKE_MASCOT = bikeMascotImg;
export const IMG_PIZZA_CYCLE_MASCOT = cycleMascotImg;

const OVERHEAD_SEEDED_BY_ID: Record<string, string> = {
  'item-margherita': heroMargheritaImg,
  'item-blanco': blancoOverheadImg,
  'item-hot-honey-pepperoni': pepperoniOverheadImg,
  'item-tuscany-veggie': tuscanyOverheadImg,
  'item-bbq-chicken': bbqOverheadImg,
  'item-sunday-sausage': beefFeastOverheadImg,
  'item-truffle-shroom': truffleOverheadImg,
  'item-classic-napoli': cheeseOverheadImg,
};

export function resolveDialPizzaImage(item: { id: string; images?: string[] }): string {
  const firstImg = item.images?.[0];
  if (!firstImg || firstImg.startsWith('/src/assets/images/')) {
    return OVERHEAD_SEEDED_BY_ID[item.id] || firstImg || heroMargheritaImg;
  }
  return firstImg;
}
