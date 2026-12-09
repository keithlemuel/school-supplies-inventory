import {
  ClipboardList,
  History,
  Hourglass,
  LayoutDashboard,
  PackageMinus,
  PackagePlus,
  ReceiptText,
  Settings,
  Tags,
  type LucideIcon,
} from "lucide-react";

export type Destination = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** On a desktop: one of the two big everyday buttons at the top of the sidebar, or the list under them. */
  desktop: "action" | "list";
  /** On a phone: the tab bar within thumb reach, or the menu in the header. */
  phone: "tab" | "menu";
  /** Carries the count of old deliveries waiting to be cleared. */
  countsOldStock?: true;
};

/**
 * Every place the navigation can take you, in the order it is shown. The
 * sidebar, the phone tab bar and the phone menu are all cut from this one
 * list, so a page added here turns up on both the desktop and the phone.
 */
const DESTINATIONS: Destination[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard, desktop: "list", phone: "tab" },
  { href: "/items", label: "Items", icon: ClipboardList, desktop: "list", phone: "tab" },
  { href: "/stock-in", label: "Stock in", icon: PackagePlus, desktop: "action", phone: "tab" },
  { href: "/stock-out", label: "Stock out", icon: PackageMinus, desktop: "action", phone: "tab" },
  { href: "/orders", label: "Orders", icon: ReceiptText, desktop: "list", phone: "menu" },
  { href: "/old-stock", label: "Old stock", icon: Hourglass, desktop: "list", phone: "menu", countsOldStock: true },
  { href: "/price-list", label: "Price list", icon: Tags, desktop: "list", phone: "menu" },
  { href: "/history", label: "History", icon: History, desktop: "list", phone: "menu" },
  { href: "/settings", label: "Settings", icon: Settings, desktop: "list", phone: "menu" },
];

export const SIDEBAR_ACTIONS = DESTINATIONS.filter((destination) => destination.desktop === "action");
export const SIDEBAR_LIST = DESTINATIONS.filter((destination) => destination.desktop === "list");
export const PHONE_TABS = DESTINATIONS.filter((destination) => destination.phone === "tab");

const inMenu = DESTINATIONS.filter((destination) => destination.phone === "menu");
// The red dot on the menu button is about old stock, so that is the first thing the opened menu shows.
export const PHONE_MENU = [
  ...inMenu.filter((destination) => destination.countsOldStock),
  ...inMenu.filter((destination) => !destination.countsOldStock),
];

/** Whether `path` is this destination or a page inside it (an item's page counts as Items). */
export function isCurrent(destination: Destination, path: string) {
  // Overview is "/", which every address starts with, so only the exact page counts.
  return destination.href === "/" ? path === "/" : path.startsWith(destination.href);
}
